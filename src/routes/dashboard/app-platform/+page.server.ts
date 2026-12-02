import { fail, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { db } from '#lib/server/database.js';
import type { CatalogRow } from '../catalog';
import { loadCatalog, readOrder } from '../catalog.server';
import { appPlatform, sampleServers } from './app-servers';
import type { Actions, PageServerLoad } from './$types';

export const load = (async ({ parent, url }) => {
	const { account } = await parent();
	return loadCatalog(url, sampleServers, () => db().prepare(`
		SELECT 'srv-' || order_id AS id, 'srv-' || substr(order_id, 1, 8) AS label,
			'No app yet' AS description, 'No app yet' AS state,
			NULL AS address, package, billing_cycle AS billingCycle, 'Active' AS status
		FROM app_server_orders WHERE account_id = ?
		ORDER BY created_at DESC, order_id DESC
	`).all(account.id) as CatalogRow[]);
}) satisfies PageServerLoad;

export const actions = {
	default: async ({ cookies, request }) => {
		const session = getSession(cookies);
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');

		const order = readOrder(await request.formData(), appPlatform);
		if (!order) {
			return fail(400, { error: 'Choose a package and billing cycle to continue.' });
		}

		db().prepare(`
			INSERT INTO app_server_orders (account_id, order_id, package, billing_cycle, created_at)
			VALUES (?, ?, ?, ?, ?)
			ON CONFLICT(account_id, order_id) DO NOTHING
		`).run(session.id, order.orderId, order.plan, order.cycle, Date.now());

		redirect(303, appPlatform.path);
	}
} satisfies Actions;
