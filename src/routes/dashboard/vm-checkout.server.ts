import { randomUUID } from 'node:crypto';
import { fail } from '@sveltejs/kit';
import { isValidPassword } from '#lib/password-rules.js';
import { db, transaction } from '#lib/server/database.js';
import { paymentGroups, sshKeyHelp, sshKeyNamePattern, voucherDiscount, type SshKeyOption, type StoredSshKey } from './vm-checkout';

export function listSshKeys(accountId: number) {
	return db().prepare('SELECT id, name FROM virtual_machine_ssh_keys WHERE account_id = ? ORDER BY name').all(accountId) as SshKeyOption[];
}

export function listStoredSshKeys(accountId: number) {
	return db().prepare(`SELECT id, name, public_key AS publicKey, created_at AS createdAt
		FROM virtual_machine_ssh_keys WHERE account_id = ? ORDER BY created_at DESC, name`)
		.all(accountId) as StoredSshKey[];
}

export function removeSshKey(accountId: number, keyId: string) {
	return transaction(() => {
		const connection = db();
		for (const table of ['virtual_machine_checkouts', 'vps_nat_checkouts', 'vps_windows_checkouts']) {
			connection.prepare(`UPDATE ${table} SET ssh_key_id = NULL WHERE account_id = ? AND ssh_key_id = ?`).run(accountId, keyId);
		}
		return connection.prepare('DELETE FROM virtual_machine_ssh_keys WHERE account_id = ? AND id = ?')
			.run(accountId, keyId).changes > 0;
	});
}

export function readCheckout(accountId: number, fields: FormData) {
	const password = fields.get('password');
	if (typeof password !== 'string' || !isValidPassword(password) || password !== fields.get('confirmation')) {
		return { error: 'Enter a valid password and matching confirmation.' } as const;
	}
	const payment = fields.get('paymentMethod');
	if (typeof payment !== 'string' || !paymentGroups.some(({ methods }) => methods.some((method) => method === payment))) {
		return { error: 'Choose a payment method.' } as const;
	}
	const voucher = fields.get('voucher');
	if (typeof voucher !== 'string' || (voucher !== '' && !voucherDiscount(voucher))) {
		return { error: 'This voucher code is invalid.' } as const;
	}
	const sshKey = fields.get('sshKeyId');
	if (typeof sshKey !== 'string' || (sshKey && !db().prepare(`
		SELECT 1 FROM virtual_machine_ssh_keys WHERE account_id = ? AND id = ?
	`).get(accountId, sshKey))) return { error: 'Choose an SSH key from your account.' } as const;
	return { payment, voucher, sshKey: sshKey || null };
}

export function saveSshKey(accountId: number, fields: FormData) {
	const name = fields.get('keyName');
	const publicKey = fields.get('publicKey');
	if (typeof name !== 'string' || !sshKeyNamePattern.test(name.trim())) {
		return fail(400, { keyError: 'Choose a key name using up to 64 letters, numbers, dots, underscores, or hyphens.' });
	}
	const key = typeof publicKey === 'string' ? readSshPublicKey(publicKey) : undefined;
	if (!key) return fail(400, { keyError: sshKeyHelp });

	const connection = db();
	const id = randomUUID();
	const keyName = name.trim();
	const inserted = connection.prepare(`
		INSERT INTO virtual_machine_ssh_keys (account_id, id, name, public_key, created_at) VALUES (?, ?, ?, ?, ?)
		ON CONFLICT(account_id, name) DO NOTHING
	`).run(accountId, id, keyName, key, Date.now());
	if (inserted.changes) return { key: { id, name: keyName } };
	const saved = connection.prepare(`
		SELECT id, name FROM virtual_machine_ssh_keys WHERE account_id = ? AND name = ? AND public_key = ?
	`).get(accountId, keyName, key) as SshKeyOption | undefined;
	return saved ? { key: saved } : fail(400, { keyError: 'An SSH key with this name already exists.' });
}

function readSshPublicKey(value: string) {
	if (value.length > 8192) return;
	const match = /^(ssh-ed25519|ssh-rsa)[ \t]+([A-Za-z\d+/]+={0,2})(?:[ \t]+[^\r\n]*)?$/.exec(value.trim());
	if (!match) return;
	const [, type, encoded] = match;
	const data = Buffer.from(encoded, 'base64');
	if (data.toString('base64').replace(/=+$/, '') !== encoded.replace(/=+$/, '')) return;

	let offset = 0;
	function readField() {
		if (data.length - offset < 4) return;
		const length = data.readUInt32BE(offset);
		offset += 4;
		if (!length || length > data.length - offset) return;
		const field = data.subarray(offset, offset + length);
		offset += length;
		return field;
	}
	if (readField()?.toString('ascii') !== type) return;
	const first = readField();
	const valid = type === 'ssh-ed25519' ? first?.length === 32 : first && readField();
	if (valid && offset === data.length) return `${type} ${data.toString('base64')}`;
}
