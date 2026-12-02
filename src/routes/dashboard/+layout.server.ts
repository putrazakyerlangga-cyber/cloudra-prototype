import { redirect } from '@sveltejs/kit';
import { getSession, recordDeviceActivity } from '#lib/server/auth.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies, request, setHeaders }) => {
	const session = getSession(cookies);
	if (session?.kind === 'setup' && !session.name) redirect(303, session.password_hash ? '/setup-profile' : '/setup-password');
	if (session?.kind !== 'login' || !session.name) redirect(303, '/login');
	recordDeviceActivity(session.token_hash, request.headers.get('user-agent') ?? '');
	setHeaders({ 'cache-control': 'no-store' });
	return { account: { id: session.id, name: session.name, email: session.email } };
};
