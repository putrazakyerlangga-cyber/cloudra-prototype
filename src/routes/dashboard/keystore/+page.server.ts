import { fail, redirect } from '@sveltejs/kit';
import { getSession } from '#lib/server/auth.js';
import { keystorePath } from '../dashboard-data';
import { listStoredSshKeys, removeSshKey, saveSshKey } from '../vm-checkout.server';
import type { StoredSshKey } from '../vm-checkout';
import type { Actions, PageServerLoad } from './$types';

const sampleKeys: readonly StoredSshKey[] = [
	'production-ssh', 'staging-ssh', 'development-ssh', 'deploy-web', 'deploy-api', 'backup-ssh', 'monitoring-ssh', 'office-ssh', 'lab-ssh'
].map((name, index) => ({
	id: `sample-${index}`,
	name,
	createdAt: Date.UTC(2026, 2, 10 + index),
	publicKey: 'ssh-ed25519 ' + Buffer.concat([
		Buffer.from([0, 0, 0, 11]), Buffer.from('ssh-ed25519'), Buffer.from([0, 0, 0, 32]), Buffer.alloc(32, index + 1)
	]).toString('base64')
}));

export const load = (async ({ parent, url }) => {
	const { account } = await parent();
	const demo = url.searchParams.get('view') === 'demo';
	return { demo, keys: demo ? sampleKeys : listStoredSshKeys(account.id) };
}) satisfies PageServerLoad;

export const actions = {
	default: async ({ cookies, request }) => {
		const session = getSession(cookies);
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');
		const fields = await request.formData();
		const intent = fields.get('intent');

		if (intent === 'add') {
			const result = saveSshKey(session.id, fields);
			if ('key' in result) redirect(303, keystorePath);
			return fail(result.status, { intent, error: result.data.keyError });
		}
		if (intent === 'remove') {
			const id = fields.get('keyId');
			if (typeof id !== 'string' || !removeSshKey(session.id, id)) return fail(404, { intent, error: 'SSH key not found.' });
			redirect(303, keystorePath);
		}
		return fail(400, { error: 'Choose an SSH key action.' });
	}
} satisfies Actions;
