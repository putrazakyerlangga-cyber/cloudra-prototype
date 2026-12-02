import { fail, redirect } from '@sveltejs/kit';
import { randomBytes, randomUUID } from 'node:crypto';
import { getSession } from '#lib/server/auth.js';
import { db } from '#lib/server/database.js';
import { mcpPermissions, type DemoMcpToken } from './mcp';
import type { Actions, PageServerLoad } from './$types';

export const load = (async ({ parent }) => {
	const { account } = await parent();
	const rows = db().prepare(`
		SELECT id, name, permissions, preview_id AS previewId, created_at AS createdAt
		FROM mcp_demo_tokens WHERE account_id = ?
		ORDER BY created_at DESC, id DESC
	`).all(account.id) as (Omit<DemoMcpToken, 'permissions'> & { permissions: string })[];

	return {
		tokens: rows.map((row): DemoMcpToken => ({ ...row, permissions: JSON.parse(row.permissions) })),
		requestId: randomUUID()
	};
}) satisfies PageServerLoad;

export const actions = {
	default: async ({ cookies, request }) => {
		const fields = await request.formData();
		const session = getSession(cookies);
		if (session?.kind !== 'login' || !session.name) redirect(303, '/login');

		const id = fields.get('id');
		if (typeof id !== 'string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(id)) {
			return fail(400, { error: 'Refresh the page and try again.' });
		}
		const intent = fields.get('intent');
		if (intent === 'revoke') {
			const result = db().prepare('DELETE FROM mcp_demo_tokens WHERE account_id = ? AND id = ?').run(session.id, id);
			if (!result.changes) return fail(404, { error: 'This demo token is no longer available.' });
			return { notice: 'Demo token revoked.' };
		}

		if (intent !== 'create') return fail(400, { error: 'Choose a token action.' });
		const label = fields.get('name');
		const name = typeof label === 'string' ? label.trim() : '';
		if (!name || name.length > 60 || /[\x00-\x1f\x7f]/.test(name)) {
			return fail(400, { error: 'Enter a token name of up to 60 characters.' });
		}
		const requested = fields.getAll('permission');
		const permissions = mcpPermissions.filter((permission) => requested.includes(permission.id)).map((permission) => permission.id);
		if (!permissions.length) return fail(400, { error: 'Select at least one permission.' });

		const token = `cloudra_demo_${randomBytes(16).toString('hex')}`;
		const result = db().prepare(`
			INSERT INTO mcp_demo_tokens (account_id, id, name, permissions, preview_id, created_at)
			VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(account_id, id) DO NOTHING
		`).run(session.id, id, name, JSON.stringify(permissions), token.slice(0, 21), Date.now());

		return result.changes ? { token } : { notice: 'This demo token is already saved.' };
	}
} satisfies Actions;
