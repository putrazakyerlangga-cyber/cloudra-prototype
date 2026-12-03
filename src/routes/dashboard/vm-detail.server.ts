import { randomBytes } from 'node:crypto';
import { db } from '#lib/server/database.js';
import { addOnSlots, frequencies, getPlanLimits, terminationDelay, type VmInstance, type VmProduct, type VmState } from './vm-detail';

export function activeVmState<State extends VmState>(state: State, now: number): State {
	if (state.terminationAt !== null && state.terminationAt <= now) {
		state.status = 'Terminated';
		state.power = 'Stopped';
	}
	state.addOns = state.addOns.filter((addOn) => addOn.terminationAt === null || addOn.terminationAt > now);
	return state;
}

export function listVmStates(accountId: number, keyPrefix: string) {
	const rows = db().prepare('SELECT instance_key, state FROM virtual_machine_details WHERE account_id = ? AND instance_key LIKE ?')
		.all(accountId, `${keyPrefix}%`) as { instance_key: string; state: string }[];
	return new Map(rows.map((row) => [row.instance_key, row.state]));
}

export function readVmState(accountId: number, key: string) {
	const saved = db().prepare('SELECT state FROM virtual_machine_details WHERE account_id = ? AND instance_key = ?')
		.get(accountId, key) as { state: string } | undefined;
	return saved?.state;
}

export function writeVmState(accountId: number, key: string, state: VmState) {
	db().prepare(`INSERT INTO virtual_machine_details (account_id, instance_key, state) VALUES (?, ?, ?)
		ON CONFLICT (account_id, instance_key) DO UPDATE SET state = excluded.state`)
		.run(accountId, key, JSON.stringify(state));
}

export function vmField(fields: FormData, name: string) {
	const value = fields.get(name);
	return typeof value === 'string' ? value.trim() : '';
}

type Mutation = { error: string } | { notice: string; password?: string };

export function changeVm(vm: VmInstance, fields: FormData, now: number, product: VmProduct): Mutation {
	const intent = vmField(fields, 'intent');
	if (vm.status === 'Terminated') return { error: 'This instance has been terminated.' };
	if (vm.status === 'Suspended' && intent !== 'renew' && intent !== 'upgrade') {
		return { error: 'Renew or upgrade the package to manage this instance.' };
	}
	const id = vmField(fields, 'resourceId');
	const requestId = vmField(fields, 'requestId');
	const limits = getPlanLimits(vm, product);
	if (['backup', 'snapshot', 'addOn'].includes(intent) && !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(requestId)) {
		return { error: 'Reload the page and try again.' };
	}

	switch (intent) {
	case 'start':
		if (vm.power === 'Stopped') vm.startedAt = now;
		vm.power = 'Running';
		return { notice: 'Demo VM started.' };
	case 'shutdown':
		vm.power = 'Stopped';
		return { notice: 'Demo VM stopped.' };
	case 'reboot':
		if (vm.power !== 'Running') return { error: 'Start the instance before rebooting it.' };
		vm.startedAt = now;
		return { notice: 'Demo VM rebooted.' };
	case 'reinstall': {
		const os = product.images.find((option) => option === vmField(fields, 'os'));
		if (!os) return { error: 'Choose an operating system.' };
		vm.os = os;
		if (vm.power === 'Running') vm.startedAt = now;
		return { notice: 'The demo operating system was updated.' };
	}
	case 'password':
		return { notice: 'Temporary demo password generated.', password: randomBytes(18).toString('base64url') };
	case 'terminate':
		vm.terminationAt ??= now + terminationDelay;
		return { notice: 'Termination scheduled.' };
	case 'cancelTermination':
		vm.terminationAt = null;
		return { notice: 'Termination request canceled.' };
	case 'renew':
		vm.status = 'Active';
		return { notice: 'Demo package renewed.' };
	case 'upgrade':
		vm.plan = limits.upgrade?.name ?? vm.plan;
		vm.status = 'Active';
		return { notice: 'Demo package upgraded.' };
	case 'billingCycle': {
		const cycle = vmField(fields, 'billingCycle');
		if (!product.billingCycles?.includes(cycle)) return { error: 'Choose a valid billing cycle.' };
		vm.billingCycle = cycle;
		return { notice: 'Demo billing cycle updated.' };
	}
	case 'backup': {
		if (vm.backups.some((backup) => backup.id === requestId)) return { notice: 'Backup schedule created.' };
		if (vm.backups.length >= limits.backups) return { error: 'No backup slots are available.' };
		const frequency = frequencies.find((option) => option === vmField(fields, 'frequency'));
		const time = vmField(fields, 'time');
		const retention = Number(vmField(fields, 'retention'));
		if (!frequency || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isInteger(retention) || retention < 1 || retention > 10) {
			return { error: 'Choose a schedule, time, and retention between 1 and 10.' };
		}
		vm.backups.push({ id: requestId, frequency, time, retention, enabled: true });
		return { notice: 'Backup schedule created.' };
	}
	case 'toggleBackup': {
		const backup = vm.backups.find((entry) => entry.id === id);
		const enabled = vmField(fields, 'enabled');
		if (!backup || !['true', 'false'].includes(enabled)) return { error: 'Choose an existing backup schedule.' };
		backup.enabled = enabled === 'true';
		return { notice: backup.enabled ? 'Backup schedule enabled.' : 'Backup schedule paused.' };
	}
	case 'deleteBackup':
		vm.backups = vm.backups.filter((backup) => backup.id !== id);
		return { notice: 'Backup schedule removed.' };
	case 'snapshot': {
		if (vm.snapshots.some((snapshot) => snapshot.id === requestId)) return { notice: 'Snapshot created.' };
		if (vm.snapshots.length >= limits.snapshots) return { error: 'No snapshot slots are available.' };
		const name = vmField(fields, 'name');
		const description = vmField(fields, 'description');
		if (!/^[\w.-]{1,48}$/.test(name) || description.length > 240) return { error: 'Enter a valid snapshot name and description.' };
		if (vm.snapshots.some((snapshot) => snapshot.name === name)) return { error: 'A snapshot with this name already exists.' };
		vm.snapshots.push({ id: requestId, name, description, createdAt: now, os: vm.os });
		return { notice: 'Snapshot created.' };
	}
	case 'rollback': {
		const snapshot = vm.snapshots.find((entry) => entry.id === id);
		if (!snapshot) return { error: 'Choose an existing snapshot.' };
		vm.os = snapshot.os;
		if (vm.power === 'Running') vm.startedAt = now;
		return { notice: `Demo VM restored from ${snapshot.name}.` };
	}
	case 'deleteSnapshot':
		vm.snapshots = vm.snapshots.filter((snapshot) => snapshot.id !== id);
		return { notice: 'Snapshot removed.' };
	case 'addOn':
		if (vm.addOns.some((addOn) => addOn.id === requestId)) return { notice: `${product.addOn.name} added.` };
		if (vm.addOns.length >= 8) return { error: 'This demo supports up to eight add-ons per VM.' };
		vm.addOns.push({ id: requestId, terminationAt: null });
		return { notice: `${product.addOn.name} added.` };
	case 'terminateAddOn': {
		const addOn = vm.addOns.find((entry) => entry.id === id);
		if (!addOn) return { error: 'Choose an existing add-on.' };
		if (addOn.terminationAt === null && !addOn.pending && vm.backups.length > limits.backups - addOnSlots) {
			return { error: 'Remove backup schedules that use these slots first.' };
		}
		addOn.terminationAt ??= now + terminationDelay;
		return { notice: 'Add-on termination scheduled.' };
	}
	default:
		return { error: 'Choose a supported VM action.' };
	}
}
