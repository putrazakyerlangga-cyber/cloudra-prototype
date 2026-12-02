import { fail, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { getObjectStorage, saveObjectStorage } from './storage.server';
import { storagePath, storageTab } from './storage';
import type { Actions, PageServerLoad } from './$types';

export const load = (async ({ parent, url }) => {
	const { account } = await parent();
	return { storage: getObjectStorage(account.id), tab: storageTab(url) };
}) satisfies PageServerLoad;

export const actions = {
	default: async ({ cookies, request, url }) => {
		const session = getSession(cookies);
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');
		const fields = await request.formData();
		const intent = fields.get('intent');
		const result = saveObjectStorage(session.id, fields);
		if (result.error !== undefined) return fail(400, { error: result.error, capacity: intent === 'changeCapacity' });
		if (intent === 'createBucket' && storageTab(url) !== 'buckets') redirect(303, storagePath);
		return { notice: result.notice };
	}
} satisfies Actions;
