import { fail, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { db } from '#lib/server/database.js';
import { instanceNameHelp, instanceNamePattern, type CatalogRow } from '../catalog';
import { loadCatalog, readOrder } from '../catalog.server';
import { bareMetal, bareMetalImages, sampleBareMetalServers } from './servers';
import type { Actions, PageServerLoad } from './$types';

export const load = (async ({ parent, url }) => {
	const { account } = await parent();
	return {
		...loadCatalog(url, sampleBareMetalServers, () => db().prepare(`
			SELECT name AS id, name AS label, os AS description, 'Installing' AS state, NULL AS address,
				package, billing_cycle AS billingCycle, 'Active' AS status
			FROM bare_metal_orders WHERE account_id = ? ORDER BY created_at DESC, order_id DESC
		`).all(account.id) as CatalogRow[], bareMetal.filters),
		startOrder: url.searchParams.get('create') === '1'
	};
}) satisfies PageServerLoad;

export const actions = {
	default: async ({ cookies, request }) => {
		const session = getSession(cookies);
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');

		const fields = await request.formData();
		const name = fields.get('name');
		if (typeof name !== 'string' || !instanceNamePattern.test(name)) return fail(400, { error: instanceNameHelp });
		const os = bareMetalImages.find((option) => option === fields.get('os'));
		const order = readOrder(fields, bareMetal);
		if (!os || !order) return fail(400, { error: 'Choose an operating system, package, and billing cycle.' });

		const connection = db();
		const inserted = connection.prepare(`
			INSERT INTO bare_metal_orders (account_id, order_id, name, os, package, billing_cycle, created_at)
			VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
		`).run(session.id, order.orderId, name, os, order.plan, order.cycle, Date.now());
		if (!inserted.changes && !connection.prepare(`
			SELECT 1 FROM bare_metal_orders WHERE account_id = ? AND order_id = ?
		`).get(session.id, order.orderId)) return fail(400, { error: 'A server with this name already exists in your account.' });
		redirect(303, bareMetal.path);
	}
} satisfies Actions;
