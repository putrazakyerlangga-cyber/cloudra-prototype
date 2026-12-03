import { error, redirect } from '@sveltejs/kit';
import { getSession, recordDeviceActivity } from '#lib/server/auth.js';
import { AccountDatabaseUnavailable } from '#lib/server/database.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies, request, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store' });
	try {
		const session = getSession(cookies);
		if (session?.kind === 'setup' && !session.name) redirect(303, session.password_hash ? '/setup-profile' : '/setup-password');
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');
		recordDeviceActivity(session.token_hash, request.headers.get('user-agent') ?? '');
		return { account: { id: session.id, name: session.name, email: session.email } };
	} catch (cause) {
		if (!(cause instanceof AccountDatabaseUnavailable)) throw cause;
		console.error(cause.message, cause.cause);
		error(503, 'The account service is temporarily unavailable. Please try again later.');
	}
};
