import { randomUUID } from 'node:crypto';
import { error, fail, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { transaction } from '#lib/server/database.js';
import { readVmTab } from '../../vm-detail';
import { changeVm } from '../../vm-detail.server';
import { premiumProduct } from '../instances';
import { findVm, saveVm } from '../vm-detail.server';
import type { Actions, PageServerLoad } from './$types';

export const load = (async ({ parent, params, url }) => {
	const { account } = await parent();
	const demo = url.searchParams.get('view') === 'demo';
	const now = Date.now();
	const vm = findVm(account.id, params.instance, demo, now);
	if (!vm) error(404, 'Instance not found');
	return {
		vm, demo, now, requestId: randomUUID(),
		tab: readVmTab(url.searchParams.get('tab'))
	};
}) satisfies PageServerLoad;

export const actions = {
	default: async ({ cookies, params, request, url }) => {
		const session = getSession(cookies);
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');
		const fields = await request.formData();
		const demo = url.searchParams.get('view') === 'demo';
		const now = Date.now();
		const result = transaction(() => {
			const vm = findVm(session.id, params.instance, demo, now);
			if (!vm) error(404, 'Instance not found');
			const result = changeVm(vm, fields, now, premiumProduct);
			if ('notice' in result && !result.password) saveVm(session.id, demo, vm);
			return result;
		});
		if ('error' in result) return fail(400, result);
		if (fields.get('intent') === 'terminate') return { notice: undefined };
		return result;
	}
} satisfies Actions;
