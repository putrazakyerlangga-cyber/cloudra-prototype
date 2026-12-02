import { dev } from '$app/env';
import { AUTH_EMAIL_FROM, AUTH_ORIGIN, RESEND_API_KEY } from '$app/env/private';
import type { Cookies } from '@sveltejs/kit';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { SetupProfile } from '#lib/setup-profile.js';
import { db, transaction } from './database.js';

export type EmailPurpose = 'verify' | 'reset';
type SessionKind = 'setup' | 'login' | 'reset';
type Account = { id: number; email: string; name: string | null; password_hash: string | null };
export type Session = Account & { kind: SessionKind; token_hash: string };

const minute = 60_000;
const sessionCookie = 'cloudra_session';
const scryptAsync = promisify(scrypt);
const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const randomToken = () => randomBytes(32).toString('base64url');
const isToken = (value: string) => /^[\w-]{43}$/.test(value);
export function allowAttempt(bucket: string, limit: number) {
	const now = Date.now();
	db().prepare('DELETE FROM auth_limits WHERE expires_at <= ?').run(now);
	const result = db().prepare(`
		INSERT INTO auth_limits VALUES (?, 1, ?)
		ON CONFLICT(bucket) DO UPDATE SET attempts = attempts + 1 WHERE attempts < ?
	`).run(digest(bucket), now + 15 * minute, limit);
	return result.changes > 0;
}

export function normalizeEmail(input: string) {
	const email = input.trim().toLowerCase();
	return email.length <= 254 && /^[^\s@,:<>]+@[^\s@,:<>]+\.[^\s@,:<>]+$/.test(email) ? email : '';
}

export function findAccount(email: string) {
	return db().prepare('SELECT * FROM accounts WHERE email = ?').get(email) as Account | undefined;
}

export async function hashPassword(password: string) {
	const salt = randomBytes(16).toString('hex');
	return `${salt}:${(await scryptAsync(password, salt, 64) as Buffer).toString('hex')}`;
}

export async function passwordMatches(password: string, stored?: string | null) {
	const [salt, hash] = (stored || `${'00'.repeat(16)}:${'00'.repeat(64)}`).split(':');
	const candidate = await scryptAsync(password, salt, 64) as Buffer;
	return Boolean(stored) && timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

export function getSession(cookies: Cookies) {
	const token = cookies.get(sessionCookie);
	if (!token || !isToken(token)) return;
	return db().prepare(`
		SELECT accounts.*, sessions.kind, sessions.token_hash FROM sessions
		JOIN accounts ON accounts.id = sessions.account_id
		WHERE token_hash = ? AND expires_at > ?
	`).get(digest(token), Date.now()) as Session | undefined;
}

export function clearSession(cookies: Cookies) {
	const token = cookies.get(sessionCookie);
	if (token && isToken(token)) {
		db().prepare('DELETE FROM sessions WHERE token_hash = ?').run(digest(token));
	}
	cookies.delete(sessionCookie, { path: '/' });
}

export function startSession(
	cookies: Cookies, accountId: number, kind: SessionKind, passwordHash?: string, userAgent = ''
) {
	const token = randomToken();
	const maxAge = (kind === 'login' ? 60 * 24 * 7 : 30) * 60;
	const now = Date.now();
	const tokenHash = digest(token);
	const started = transaction(() => {
		db().prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
		const result = db().prepare(`
			INSERT INTO sessions (token_hash, account_id, kind, expires_at)
			SELECT ?, id, ?, ? FROM accounts WHERE id = ? AND (? IS NULL OR password_hash = ?)
		`).run(tokenHash, kind, now + maxAge * 1000, accountId, passwordHash ?? null, passwordHash ?? null);
		if (!result.changes) return false;
		if (kind === 'login') recordDeviceActivity(tokenHash, userAgent, now);
		return true;
	});
	if (!started) return false;
	clearSession(cookies);
	cookies.set(sessionCookie, token, { path: '/', maxAge, sameSite: 'lax', httpOnly: true });
	return true;
}

export function recordDeviceActivity(tokenHash: string, userAgent: string, now = Date.now()) {
	db().prepare(`
		INSERT INTO session_devices (token_hash, user_agent, last_active)
		SELECT token_hash, ?, ? FROM sessions WHERE token_hash = ? AND kind = 'login' AND expires_at > ?
		ON CONFLICT(token_hash) DO UPDATE SET
			user_agent = CASE WHEN session_devices.user_agent = '' THEN excluded.user_agent ELSE session_devices.user_agent END,
			last_active = excluded.last_active
		WHERE session_devices.last_active < excluded.last_active - ? OR session_devices.user_agent = ''
	`).run(userAgent.slice(0, 512), now, tokenHash, now, minute);
}

export function savePassword(session: Session, passwordHash: string) {
	return transaction(() => {
		const now = Date.now();
		const result = db().prepare(`
			UPDATE accounts SET password_hash = ? WHERE id = ?
			AND (? = 'reset' OR (name IS NULL AND password_hash IS ?))
			AND EXISTS (
				SELECT 1 FROM sessions WHERE account_id = accounts.id
				AND token_hash = ? AND kind = ? AND expires_at > ?
			)
		`).run(passwordHash, session.id, session.kind, session.password_hash, session.token_hash, session.kind, now);
		if (result.changes && session.kind === 'reset') revokePasswordSessions(session);
		return result.changes > 0;
	});
}

export function changeLoginPassword(session: Session, passwordHash: string) {
	return transaction(() => {
		const result = db().prepare(`
			UPDATE accounts SET password_hash = ? WHERE id = ? AND password_hash = ?
			AND EXISTS (
				SELECT 1 FROM sessions WHERE account_id = accounts.id
				AND token_hash = ? AND kind = 'login' AND expires_at > ?
			)
		`).run(passwordHash, session.id, session.password_hash, session.token_hash, Date.now());
		if (result.changes) revokePasswordSessions(session);
		return result.changes > 0;
	});
}

function revokePasswordSessions(session: Session) {
	db().prepare('DELETE FROM sessions WHERE account_id = ?').run(session.id);
	db().prepare("DELETE FROM email_links WHERE email = ? AND purpose = 'reset'").run(session.email);
}

export function saveProfile(session: Session, profile: SetupProfile) {
	const { firstName, lastName, taxNumber, phone, province, city, district, address } = profile;
	const name = [firstName, lastName].filter(Boolean).join(' ');
	return transaction(() => {
		const result = db().prepare(`
			UPDATE accounts SET name = ? WHERE id = ? AND password_hash = ? AND name IS NULL
			AND EXISTS (
				SELECT 1 FROM sessions WHERE account_id = accounts.id
				AND token_hash = ? AND kind = 'setup' AND expires_at > ?
			)
		`).run(name, session.id, session.password_hash, session.token_hash, Date.now());
		if (!result.changes) return false;
		db().prepare(`
			INSERT INTO account_profiles (account_id, first_name, last_name, tax_number, phone, province, city, district, address)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		`).run(session.id, firstName, lastName, taxNumber, phone, province, city, district, address);
		return true;
	});
}

export function findEmailLink(token: string, purpose: EmailPurpose) {
	if (!isToken(token)) return;
	return db().prepare('SELECT email FROM email_links WHERE token_hash = ? AND purpose = ? AND expires_at > ?')
		.get(digest(token), purpose, Date.now()) as { email: string } | undefined;
}

export function consumeEmailLink(token: string, purpose: EmailPurpose) {
	return transaction(() => {
		const link = findEmailLink(token, purpose);
		if (!link) return;
		db().prepare('DELETE FROM email_links WHERE email = ? AND purpose = ?').run(link.email, purpose);
		if (purpose === 'verify') {
			db().prepare('INSERT OR IGNORE INTO accounts (email) VALUES (?)').run(link.email);
		}
		const account = findAccount(link.email);
		if (!account || (purpose === 'verify' ? account.name : !account.password_hash)) return;
		return account;
	});
}

export function canPreviewEmail(url: URL, address: string) {
	return dev && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
		&& ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address)
		&& !RESEND_API_KEY && !AUTH_EMAIL_FROM;
}

export async function sendAuthEmail(email: string, purpose: EmailPurpose, url: URL, address: string) {
	const preview = canPreviewEmail(url, address);
	if (!preview && (!RESEND_API_KEY || !AUTH_EMAIL_FROM || !AUTH_ORIGIN)) {
		throw new Error('Cloudra email configuration is incomplete.');
	}
	const account = findAccount(email);
	if (purpose === 'verify' ? account?.name : !account?.password_hash) return;

	const token = randomToken();
	const tokenHash = digest(token);
	const now = Date.now();
	const link = new URL(purpose === 'verify' ? '/verify-email' : '/reset-password', preview ? url.origin : AUTH_ORIGIN);
	link.searchParams.set('token', token);
	db().prepare('DELETE FROM email_links WHERE expires_at <= ?').run(now);
	const result = db().prepare(`
		INSERT INTO email_links SELECT ?, ?, ?, ?, ?
		WHERE NOT EXISTS (
			SELECT 1 FROM email_links WHERE email = ? AND purpose = ? AND created_at > ?
		)
	`).run(tokenHash, email, purpose, now, now + 30 * minute, email, purpose, now - minute);
	if (!result.changes) return;
	if (preview) return token;

	const subject = purpose === 'verify' ? 'Verify your Cloudra account' : 'Reset your Cloudra password';
	try {
		const response = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${RESEND_API_KEY}`,
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				from: AUTH_EMAIL_FROM,
				to: [email],
				subject,
				text: `${subject} using the link below. The link expires in 30 minutes.\n\n${link.href}\n\nIf you did not make this request, you can ignore this email.`
			}),
			signal: AbortSignal.timeout(10_000)
		});
		if (!response.ok) throw new Error(`Email provider returned HTTP ${response.status}.`);
	} catch (error) {
		db().prepare('DELETE FROM email_links WHERE token_hash = ?').run(tokenHash);
		throw error;
	}
}
