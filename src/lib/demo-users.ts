export type DemoUser = {
	id: number;
	name: string;
	username: string;
	email: string;
};

type StoreUser = {
	id?: unknown;
	username?: unknown;
	email?: unknown;
	name?: { firstname?: unknown; lastname?: unknown };
};

export async function fetchDemoUsers(fetch: typeof globalThis.fetch, signal?: AbortSignal) {
	const timeout = AbortSignal.timeout(8000);
	const response = await fetch('https://fakestoreapi.com/users', {
		credentials: 'omit',
		headers: { accept: 'application/json' },
		signal: signal ? AbortSignal.any([signal, timeout]) : timeout
	});
	if (!response.ok) throw new Error(`Fake Store API returned HTTP ${response.status}.`);

	const data: unknown = await response.json();
	if (!Array.isArray(data)) throw new Error('Expected an array of users.');

	return data.map((user: StoreUser | null): DemoUser => {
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
}
