import { json } from '@sveltejs/kit';
import { isValidPassword, maxPasswordLength } from '#lib/password-rules.js';
import { allowAttempt, changeLoginPassword, clearSession, getSession, hashPassword, passwordMatches } from '#lib/server/auth.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'no-store' };

export const POST: RequestHandler = async ({ request, cookies, url }) => {
	if (request.headers.get('origin') !== url.origin) {
		return json({ error: 'Open Settings from your Cloudra dashboard.' }, { status: 403, headers });
	}
	const fields = await request.formData().catch(() => null);
	const session = getSession(cookies);
	if (session?.kind !== 'login' || !session.password_hash) {
		return json({ error: 'Sign in again to change your password.' }, { status: 401, headers });
	}

	const password = fields?.get('password');
	const current = fields?.get('currentPassword');
	if (typeof password !== 'string' || !isValidPassword(password)) {
		return json({ error: 'Your new password must meet all the requirements.' }, { status: 400, headers });
	}
	if (password !== fields?.get('confirmation')) {
		return json({ error: 'The new passwords do not match.' }, { status: 400, headers });
	}
	if (typeof current !== 'string' || !current || current.length > maxPasswordLength) {
		return json({ error: 'Enter your current password.' }, { status: 400, headers });
	}
	if (!allowAttempt(`password-change:${session.id}`, 10)) {
		return json({ error: 'Too many attempts. Try again later.' }, { status: 429, headers });
	}
	if (!(await passwordMatches(current, session.password_hash))) {
		return json({ error: 'The current password is incorrect.' }, { status: 400, headers });
	}
	if (!changeLoginPassword(session, await hashPassword(password))) {
		return json({ error: 'Your session has changed. Sign in again.' }, { status: 401, headers });
	}

	clearSession(cookies);
	return json({ changed: true }, { headers });
};
