import { json } from '@sveltejs/kit';
import type { DemoUser } from '#lib/demo-users.js';
import type { RequestHandler } from './$types';

type StoreUser = {
	id?: unknown;
	username?: unknown;
	email?: unknown;
	name?: { firstname?: unknown; lastname?: unknown };
};

export const GET: RequestHandler = async ({ fetch }) => {
	try {
		const response = await fetch('https://fakestoreapi.com/users', {
			credentials: 'omit',
			headers: { accept: 'application/json' },
			signal: AbortSignal.timeout(8000)
		});
		if (!response.ok) throw new Error('Fake Store API returned an error.');

		const data: unknown = await response.json();
		if (!Array.isArray(data)) throw new Error('Expected an array of users.');

		const users = data.map((user: StoreUser | null): DemoUser => {
			if (typeof user?.id !== 'number' || typeof user.email !== 'string' || typeof user.username !== 'string' ||
				typeof user.name?.firstname !== 'string' || typeof user.name.lastname !== 'string') {
				throw new Error('Invalid user in Fake Store API response.');
			}

			return {
				id: user.id,
				name: `${user.name.firstname} ${user.name.lastname}`.trim(),
				username: user.username,
				email: user.email
			};
		});

		return json(users, { headers: { 'cache-control': 'public, max-age=60, s-maxage=300' } });
	} catch {
		return json({ message: 'Demo users are temporarily unavailable.' }, { status: 502 });
	}
};
