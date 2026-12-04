import { json } from '@sveltejs/kit';
import { fetchDemoUsers } from '#lib/demo-users.js';
import snapshot from '#lib/demo-users.json';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ fetch }) => {
	try {
		return json(await fetchDemoUsers(fetch), {
			headers: { 'cache-control': 'public, max-age=60, s-maxage=300', 'x-demo-users-source': 'live' }
		});
	} catch (error) {
		console.warn('Could not fetch live demo users:', error);
		return json(snapshot, {
			headers: { 'cache-control': 'public, max-age=0, s-maxage=60', 'x-demo-users-source': 'snapshot' }
		});
	}
};
