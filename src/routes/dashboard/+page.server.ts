import { getObjectStorage } from './object-storage/storage.server';
import type { PageServerLoad } from './$types';

export const load = (async ({ parent }) => {
	const { account } = await parent();
	return { bucketCount: getObjectStorage(account.id).buckets.length };
}) satisfies PageServerLoad;
