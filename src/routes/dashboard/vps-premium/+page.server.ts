import { fail, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { db, transaction } from '#lib/server/database.js';
import { instanceNameHelp, instanceNamePattern } from '../catalog';
import { loadCatalog, readOrder } from '../catalog.server';
import { applicationImages } from '../vm-checkout';
import { listSshKeys, readCheckout, saveSshKey } from '../vm-checkout.server';
import { operatingSystems, vpsPremium } from './instances';
import { quoteVm } from './vm-checkout';
import { listVms } from './vm-detail.server';
import type { Actions, PageServerLoad } from './$types';

export const load = (async ({ parent, url }) => {
	const { account } = await parent();
	const samples = url.searchParams.get('view') === 'demo' ? listVms(account.id, true) : [];
	return {
		...loadCatalog(url, samples, () => listVms(account.id, false), vpsPremium.filters),
		sshKeys: listSshKeys(account.id),
		startOrder: url.searchParams.get('create') === '1'
	};
}) satisfies PageServerLoad;

export const actions = {
	default: async ({ cookies, request }) => {
		const session = getSession(cookies);
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');

		const fields = await request.formData();
		const intent = fields.get('intent');
		if (intent === 'sshKey') return saveSshKey(session.id, fields);
		if (intent !== null && intent !== 'checkout') return fail(400, { error: 'Invalid VM action.' });

		const name = fields.get('name');
		if (typeof name !== 'string' || !instanceNamePattern.test(name)) {
			return fail(400, { error: instanceNameHelp });
		}
		const image = [...operatingSystems, ...applicationImages].find((option) => option === fields.get('os'));
		const order = readOrder(fields, vpsPremium);
		if (!image || !order) {
			return fail(400, { error: 'Choose an image, package, and billing cycle.' });
		}
		const { plan, cycle } = order;

		const created = transaction(() => {
			const checkout = intent === 'checkout' ? readCheckout(session.id, fields) : undefined;
			if (checkout && 'error' in checkout) return { error: checkout.error };
			const connection = db();
			const inserted = connection.prepare(`
				INSERT INTO virtual_machine_orders (account_id, order_id, name, os, package, billing_cycle, created_at)
				VALUES (?, ?, ?, ?, ?, ?, ?)
				ON CONFLICT(account_id, order_id) DO NOTHING
				ON CONFLICT(account_id, name) DO NOTHING
			`).run(session.id, order.orderId, name, image, plan, cycle, Date.now());
			if (!inserted.changes) return Boolean(connection.prepare(`
				SELECT 1 FROM virtual_machine_orders WHERE account_id = ? AND order_id = ?
			`).get(session.id, order.orderId));
			if (checkout) {
				const quote = quoteVm(plan, cycle, checkout.voucher);
				connection.prepare(`
					INSERT INTO virtual_machine_checkouts (account_id, order_id, ssh_key_id, payment_method, total, voucher_discount)
					VALUES (?, ?, ?, ?, ?, ?)
				`).run(session.id, order.orderId, checkout.sshKey, checkout.payment, quote.total, quote.discount);
			}
			return true;
		});
		if (typeof created === 'object') return fail(400, created);
		if (!created) {
			return fail(400, { error: 'An instance with this name already exists in your account.' });
		}

		redirect(303, vpsPremium.path);
	}
} satisfies Actions;
