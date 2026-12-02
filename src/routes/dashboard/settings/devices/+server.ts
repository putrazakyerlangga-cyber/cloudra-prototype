import { json } from '@sveltejs/kit';
import { maxPasswordLength } from '#lib/password-rules.js';
import { allowAttempt, clearSession, getSession, passwordMatches, recordDeviceActivity } from '#lib/server/auth.js';
import { listDevices, revokeDevice } from '#lib/server/devices.js';
import type { RequestHandler } from './$types';

const headers = { 'cache-control': 'no-store' };

export const GET: RequestHandler = ({ cookies, request }) => {
	const session = getSession(cookies);
	if (session?.kind !== 'login') return json({ error: 'Sign in to view your devices.' }, { status: 401, headers });
	recordDeviceActivity(session.token_hash, request.headers.get('user-agent') ?? '');
	return json({ devices: listDevices(session) }, { headers });
};

export const POST: RequestHandler = async ({ cookies, request, url }) => {
	if (request.headers.get('origin') !== url.origin) {
		return json({ error: 'Open Settings from your Cloudra dashboard.' }, { status: 403, headers });
	}
	const form = await request.formData().catch(() => null);
	if (!form) return json({ error: 'Enter your password to remove this device.' }, { status: 400, headers });
	const session = getSession(cookies);
	if (session?.kind !== 'login' || !session.password_hash) {
		return json({ error: 'Sign in to manage your devices.' }, { status: 401, headers });
	}
	const id = form.get('device');
	const password = form.get('password');
	if (typeof id !== 'string' || !/^[a-f\d]{64}$/.test(id)) {
		return json({ error: 'Select a device to remove.' }, { status: 400, headers });
	}
	if (!allowAttempt(`devices:${session.id}`, 10)) {
		return json({ error: 'Too many attempts. Try again later.' }, { status: 429, headers });
	}
	if (typeof password !== 'string' || !password || password.length > maxPasswordLength || !(await passwordMatches(password, session.password_hash))) {
		return json({ error: 'The password is incorrect.' }, { status: 400, headers });
	}

	const result = revokeDevice(session, id);
	if (result.status === 'signed-out') return json({ error: 'Sign in to manage your devices.' }, { status: 401, headers });
	if (result.status === 'missing') return json({ error: 'This device is no longer signed in.' }, { status: 404, headers });
	if (result.status === 'last-device') return json({ error: 'Use Sign out to end your last active session.' }, { status: 409, headers });
	if (result.current) clearSession(cookies);
	return json({ current: result.current }, { headers });
};
