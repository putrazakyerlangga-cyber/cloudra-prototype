import { db } from '#lib/server/database.js';
import { getObjectStorage } from './object-storage/storage.server';
import type { PageServerLoad } from './$types';

export const load = (async ({ parent }) => {
	const { account } = await parent();
	const counts = db().prepare(`SELECT
		(SELECT COUNT(*) FROM vps_nat_orders WHERE account_id = ?) AS natCount,
		(SELECT COUNT(*) FROM vps_windows_orders WHERE account_id = ?) AS windowsCount,
		(SELECT COUNT(*) FROM managed_app_orders WHERE account_id = ?) AS managedAppCount,
		(SELECT COUNT(*) FROM bare_metal_orders WHERE account_id = ?) AS bareMetalCount
	`).get(account.id, account.id, account.id, account.id) as {
		natCount: number; windowsCount: number; managedAppCount: number; bareMetalCount: number;
	};
	return { bucketCount: getObjectStorage(account.id).buckets.length, ...counts };
}) satisfies PageServerLoad;
