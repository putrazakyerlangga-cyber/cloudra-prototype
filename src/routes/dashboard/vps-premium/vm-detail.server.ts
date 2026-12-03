import { db } from '#lib/server/database.js';
import type { CatalogRow } from '../catalog';
import type { VmInstance, VmState } from '../vm-detail';
import { activeVmState, listVmStates, readVmState, writeVmState } from '../vm-detail.server';
import { packages, sampleInstances } from './instances';

type VmRow = CatalogRow & { createdAt: number };
const exampleCreatedAt = Date.UTC(2025, 11, 12, 1, 14, 35);
const examplesWithContent = new Set(['production-vm', 'test-vm', 'prod-db']);
const columns = `name AS id, name AS label, os AS description, 'Stopped' AS state, NULL AS address,
	package, billing_cycle AS billingCycle, 'Active' AS status, created_at AS createdAt`;

function key(id: string, demo: boolean) {
	return `${demo ? 'demo' : 'instance'}:${id}`;
}

function instance(row: VmRow, demo: boolean, saved: string | undefined, now: number): VmInstance {
	const hasExamples = demo && examplesWithContent.has(row.id);
	const state: VmState = saved ? JSON.parse(saved) : {
		power: row.state === 'Running' ? 'Running' : 'Stopped',
		status: row.status,
		os: row.description,
		plan: packages.find((plan) => plan === row.package) ?? packages[0],
		startedAt: row.state === 'Running' ? row.createdAt : null,
		terminationAt: null,
		backups: hasExamples ? [
			{ id: 'weekly', frequency: 'Weekly', time: '02:00', retention: 2, enabled: false },
			{ id: 'daily', frequency: 'Daily', time: '02:00', retention: 3, enabled: true },
			...(row.status === 'Suspended' ? [
				{ id: 'monthly', frequency: 'Monthly' as const, time: '02:00', retention: 1, enabled: true },
				{ id: 'yearly', frequency: 'Yearly' as const, time: '02:00', retention: 1, enabled: true }
			] : [])
		] : [],
		snapshots: hasExamples ? ['1.0', '1.1'].map((version) => ({
			id: `example-${version}`, name: `snapshot-v${version}`, description: `Snapshot for v${version}`,
			createdAt: Date.UTC(2026, 2, 10, 2), os: row.description
		})) : [],
		addOns: hasExamples ? ['example-1', 'example-2'].map((id) => ({ id, terminationAt: null })) : []
	};
	return {
		...activeVmState(state, now),
		id: row.id, createdAt: row.createdAt, address: row.address,
		ipv6: row.address ? `2001:db8::${row.address.split('.').at(-1)}` : null,
		billingCycle: row.billingCycle,
		backupHistory: hasExamples ? [{ name: 'Daily backup', date: Date.UTC(2026, 2, 10, 19) }] : []
	};
}

export function listVms(accountId: number, demo: boolean, now = Date.now()): CatalogRow[] {
	const connection = db();
	const rows = demo ? sampleInstances.map((row) => ({ ...row, createdAt: exampleCreatedAt })) : connection.prepare(`
		SELECT ${columns} FROM virtual_machine_orders WHERE account_id = ? ORDER BY created_at DESC, order_id DESC
	`).all(accountId) as VmRow[];
	const states = listVmStates(accountId, key('', demo));
	return rows.map((row) => {
		const vm = instance(row, demo, states.get(key(row.id, demo)), now);
		return { ...row, description: vm.os, package: vm.plan, state: vm.power, status: vm.status };
	});
}

export function findVm(accountId: number, id: string, demo: boolean, now: number) {
	const connection = db();
	const sample = demo ? sampleInstances.find((row) => row.id === id) : undefined;
	const row = demo ? (sample && { ...sample, createdAt: exampleCreatedAt }) : connection.prepare(`
		SELECT ${columns} FROM virtual_machine_orders WHERE account_id = ? AND name = ?
	`).get(accountId, id) as VmRow | undefined;
	if (!row) return;
	return instance(row, demo, readVmState(accountId, key(id, demo)), now);
}

export function saveVm(accountId: number, demo: boolean, vm: VmInstance) {
	const { power, status, os, plan, startedAt, terminationAt, backups, snapshots, addOns } = vm;
	const state: VmState = { power, status, os, plan, startedAt, terminationAt, backups, snapshots, addOns };
	writeVmState(accountId, key(vm.id, demo), state);
}
