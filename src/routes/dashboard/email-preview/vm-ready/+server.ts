import { redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { renderVmReadyEmail } from '#lib/server/email/vm-ready.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ cookies, url }) => {
	const session = getSession(cookies);
	if (session?.kind !== 'login' || !session.name) redirect(303, '/login');

	const email = renderVmReadyEmail({
		recipient: session.name.split(/\s+/)[0],
		hostname: 'vm-production',
		image: 'Ubuntu 24.04 LTS',
		packageName: 'Starter Package',
		status: 'Running',
		createdAt: '25 June 2026, 10:30',
		logoUrl: new URL('/cloudra-email-mark.png', url).href,
		manageUrl: new URL('/dashboard#products-heading', url).href,
		supportUrl: new URL('/dashboard?panel=helpdesk', url).href
	});

	return new Response(email.html, {
		headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' }
	});
};
