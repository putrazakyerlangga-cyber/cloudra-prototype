import { createHash } from 'node:crypto';
import type { Session } from './auth.js';
import { db, transaction } from './database.js';

type DeviceSession = { token_hash: string; user_agent: string | null; last_active: number | null };
const deviceId = (tokenHash: string) => createHash('sha256').update(`device:${tokenHash}`).digest('hex');

function activeSessions(accountId: number) {
	return db().prepare(`
		SELECT sessions.token_hash, session_devices.user_agent, session_devices.last_active
		FROM sessions LEFT JOIN session_devices ON session_devices.token_hash = sessions.token_hash
		WHERE sessions.account_id = ? AND sessions.kind = 'login' AND sessions.expires_at > ?
		ORDER BY session_devices.last_active DESC, sessions.expires_at DESC
	`).all(accountId, Date.now()) as DeviceSession[];
}

function describeBrowser(agent: string) {
	const versions = [
		[/Edg(?:A|iOS)?\/(\d+)/i, 'Edge'],
		[/OPR\/(\d+)/i, 'Opera'],
		[/(?:Chrome|CriOS)\/(\d+)/i, 'Chrome'],
		[/(?:Firefox|FxiOS)\/(\d+)/i, 'Firefox'],
		[/Version\/(\d+).*Safari/i, 'Safari']
	] as const;
	for (const [pattern, name] of versions) {
		const match = pattern.exec(agent);
		if (match) return `${name} ${match[1]}`;
	}
	return 'Browser details unavailable';
}

function describeDevice(agent: string) {
	if (/iPhone/i.test(agent)) return 'iPhone';
	if (/iPad/i.test(agent)) return 'iPad';
	if (/Android/i.test(agent)) return 'Android';
	if (/Windows/i.test(agent)) return 'Windows';
	if (/Macintosh/i.test(agent)) return 'macOS';
	if (/CrOS/i.test(agent)) return 'ChromeOS';
	if (/Linux/i.test(agent)) return 'Linux';
	return 'Unknown device';
}

export function listDevices(session: Session) {
	return activeSessions(session.id).map((row) => ({
		id: deviceId(row.token_hash),
		device: describeDevice(row.user_agent ?? ''),
		browser: describeBrowser(row.user_agent ?? ''),
		lastActive: row.last_active,
		current: row.token_hash === session.token_hash
	})).sort((first, second) => Number(second.current) - Number(first.current));
}

export function revokeDevice(session: Session, id: string) {
	return transaction(() => {
		const sessions = activeSessions(session.id);
		const account = db().prepare('SELECT password_hash FROM accounts WHERE id = ?').get(session.id);
		if (account?.password_hash !== session.password_hash || !sessions.some((row) => row.token_hash === session.token_hash)) {
			return { status: 'signed-out' } as const;
		}
		const target = sessions.find((row) => deviceId(row.token_hash) === id);
		if (!target) return { status: 'missing' } as const;
		if (sessions.length === 1) return { status: 'last-device' } as const;
		db().prepare('DELETE FROM sessions WHERE account_id = ? AND token_hash = ?').run(session.id, target.token_hash);
		return { status: 'removed', current: target.token_hash === session.token_hash } as const;
	});
}
