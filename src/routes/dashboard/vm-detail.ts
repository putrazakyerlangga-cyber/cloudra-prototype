import type { IconName } from '#lib/components/atoms/Icon.svelte';
import type { CatalogRow } from './catalog';

export type VmStatus = CatalogRow['status'];
export const frequencies = ['Daily', 'Weekly', 'Monthly', 'Yearly'] as const;
export type BackupFrequency = (typeof frequencies)[number];

export type BackupSchedule = {
	id: string;
	frequency: BackupFrequency;
	time: string;
	retention: number;
	enabled: boolean;
};

export type Snapshot = { id: string; name: string; description: string; createdAt: number; os: string };
export type VmState = {
	power: 'Running' | 'Stopped';
	status: VmStatus;
	os: string;
	plan: string;
	billingCycle?: string;
	startedAt: number | null;
	terminationAt: number | null;
	backups: BackupSchedule[];
	snapshots: Snapshot[];
	addOns: { id: string; terminationAt: number | null; pending?: boolean }[];
};

export type VmInstance = VmState & {
	id: string;
	createdAt: number;
	address: string | null;
	ipv6: string | null;
	billingCycle: string;
	backupHistory: { name: string; date: number }[];
	nat?: { privateAddress: string; remoteAddress: string; remotePort: number; nextInvoiceAt: number; username: string };
};

export type VmIntent = 'start' | 'shutdown' | 'reboot' | 'reinstall' | 'password' | 'terminate' | 'cancelTermination'
	| 'renew' | 'upgrade' | 'backup' | 'toggleBackup' | 'deleteBackup' | 'snapshot' | 'rollback' | 'deleteSnapshot'
	| 'addOn' | 'terminateAddOn' | 'billingCycle';
export type VmDialogAction = VmIntent | 'history' | 'console';
export type VmResource = { id: string; label: string };

export const addOnSlots = 2;

export type VmProduct = {
	title: string;
	path: string;
	images: readonly string[];
	plans: readonly {
		name: string;
		price: number;
		backups: number;
		snapshots: number;
		specs: readonly { label: string; value: string; icon: IconName }[];
	}[];
	addOn: { name: string; price: number };
	billingCycles?: readonly string[];
};

export type VmTab = 'overview' | 'performance' | 'network';

export function readVmTab(tab: string | null, hasNetwork = false): VmTab {
	if (tab === 'performance' || (hasNetwork && tab === 'network')) return tab;
	return 'overview';
}

export function detailHref(path: string, id: string, demo: boolean, tab: VmTab = 'overview') {
	const params = new URLSearchParams();
	if (demo) params.set('view', 'demo');
	if (tab !== 'overview') params.set('tab', tab);
	const query = params.toString();
	return `${path}/${encodeURIComponent(id)}${query ? `?${query}` : ''}`;
}

export function getPlanLimits(vm: VmInstance, product: VmProduct) {
	const index = Math.max(0, product.plans.findIndex((plan) => plan.name === vm.plan));
	const limits = product.plans[index];
	const paidAddOns = vm.addOns.filter((addOn) => addOn.terminationAt === null && !addOn.pending).length;
	return { ...limits, upgrade: product.plans[index + 1], backups: limits.backups + paidAddOns * addOnSlots };
}

const days = 24 * 60 * 60 * 1000;
export const terminationDelay = 7 * days;

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Jakarta' });
const scheduleFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

export function vmDate(value: number) { return dateFormat.format(value); }
export function vmDateTime(value: number) { return `${vmDate(value)} ${timeFormat.format(value)}`; }

export const scheduleNames: Record<BackupFrequency, string> = {
	Daily: 'Every day', Weekly: 'Every Monday', Monthly: 'First Monday of each month', Yearly: '1 January each year'
};

export function nextSchedule(schedule: BackupSchedule, now: number) {
	if (!schedule.enabled) return '—';

	const offset = 7 * 60 * 60 * 1000;
	const [hour, minute] = schedule.time.split(':').map(Number);
	const local = new Date(now + offset);
	local.setUTCHours(hour, minute, 0, 0);
	for (let day = 0; day <= 366; day += 1) {
		const monday = local.getUTCDay() === 1;
		const date = local.getUTCDate();
		const matches = schedule.frequency === 'Daily'
			|| (schedule.frequency === 'Weekly' && monday)
			|| (schedule.frequency === 'Monthly' && monday && date <= 7)
			|| (schedule.frequency === 'Yearly' && local.getUTCMonth() === 0 && date === 1);
		if (matches && +local - offset > now) return scheduleFormat.format(+local - offset);
		local.setUTCDate(date + 1);
	}
	return '—';
}
