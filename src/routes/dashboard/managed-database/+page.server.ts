import { fail, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { db } from '#lib/server/database.js';
import type { CatalogRow } from '../catalog';
import { loadCatalog, readOrder } from '../catalog.server';
import { databaseNameHelp, databaseNamePattern, managedDatabase, postgresVersions, sampleDatabases } from './databases';
import type { Actions, PageServerLoad } from './$types';

export const load = (async ({ parent, url }) => {
	const { account } = await parent();
	return loadCatalog(url, sampleDatabases, () => db().prepare(`
		SELECT name AS id, name AS label, version AS description, 'Offline' AS state,
			NULL AS address, package, billing_cycle AS billingCycle, 'Active' AS status
		FROM managed_database_orders WHERE account_id = ?
		ORDER BY created_at DESC, order_id DESC
	`).all(account.id) as CatalogRow[]);
}) satisfies PageServerLoad;

export const actions = {
	default: async ({ cookies, request }) => {
		const session = getSession(cookies);
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');

		const fields = await request.formData();
		const name = fields.get('name');
		if (typeof name !== 'string' || !databaseNamePattern.test(name)) {
			return fail(400, { error: databaseNameHelp });
		}
		const version = postgresVersions.find((option) => option === fields.get('version'));
		const order = readOrder(fields, managedDatabase);
		if (!version || !order) {
			return fail(400, { error: 'Choose a PostgreSQL version, package, and billing cycle.' });
		}

		const connection = db();
		const inserted = connection.prepare(`
			INSERT INTO managed_database_orders (account_id, order_id, name, version, package, billing_cycle, created_at)
			VALUES (?, ?, ?, ?, ?, ?, ?)
			ON CONFLICT DO NOTHING
		`).run(session.id, order.orderId, name, version, order.plan, order.cycle, Date.now());

		if (!inserted.changes && !connection.prepare(`
			SELECT 1 FROM managed_database_orders WHERE account_id = ? AND order_id = ?
		`).get(session.id, order.orderId)) {
			return fail(400, { error: 'A database with this name already exists in your account.' });
		}

		redirect(303, managedDatabase.path);
	}
} satisfies Actions;
