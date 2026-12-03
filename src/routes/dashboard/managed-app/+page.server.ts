import { fail, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { db } from '#lib/server/database.js';
import { isValidPassword } from '#lib/password-rules.js';
import { instanceNameHelp, instanceNamePattern, type CatalogRow } from '../catalog';
import { loadCatalog, readOrder } from '../catalog.server';
import { adminNameHelp, adminNamePattern, demoAppDomain, managedApp, managedApps, sampleManagedApps } from './apps';
import type { Actions, PageServerLoad } from './$types';

export const load = (async ({ parent, url }) => {
	const { account } = await parent();
	return {
		...loadCatalog(url, sampleManagedApps, () => db().prepare(`
			SELECT name AS id, name AS label, app AS description, 'Running' AS state, name || '.' || ? AS address,
				package, billing_cycle AS billingCycle, 'Active' AS status
			FROM managed_app_orders WHERE account_id = ? ORDER BY created_at DESC, order_id DESC
		`).all(demoAppDomain, account.id) as CatalogRow[], managedApp.filters),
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
		const app = managedApps.find((option) => option === fields.get('app'));
		const order = readOrder(fields, managedApp);
		if (!app || !order) return fail(400, { error: 'Choose an app, package, and billing cycle.' });
		const username = fields.get('username');
		if (typeof username !== 'string' || !adminNamePattern.test(username)) return fail(400, { error: adminNameHelp });
		const password = fields.get('password');
		if (typeof password !== 'string' || !isValidPassword(password) || password !== fields.get('confirmation')) {
			return fail(400, { error: 'Enter a valid admin password and matching confirmation.' });
		}

		const connection = db();
		const inserted = connection.prepare(`
			INSERT INTO managed_app_orders (account_id, order_id, name, app, admin_username, package, billing_cycle, created_at)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
		`).run(session.id, order.orderId, name, app, username, order.plan, order.cycle, Date.now());
		if (!inserted.changes && !connection.prepare(`
			SELECT 1 FROM managed_app_orders WHERE account_id = ? AND order_id = ?
		`).get(session.id, order.orderId)) return fail(400, { error: 'An app with this name already exists in your account.' });
		redirect(303, managedApp.path);
	}
} satisfies Actions;
