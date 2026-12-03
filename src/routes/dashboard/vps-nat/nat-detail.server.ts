import { db } from '#lib/server/database.js';
import type { CatalogRow } from '../catalog';
import type { VmInstance, VmState } from '../vm-detail';
import { activeVmState, changeVm, listVmStates, readVmState, vmField, writeVmState } from '../vm-detail.server';
import { natProduct, natTerms, sampleNatInstances, type NatCycle } from './instances';
import { domainBackends, natNetworkLimits, type NatNetwork } from './nat-network';

type NatRow = CatalogRow & { createdAt: number; serial: number };
type NatState = VmState & NatNetwork;
type NatInstance = VmInstance & NatNetwork & { address: string; nat: NonNullable<VmInstance['nat']> };
const columns = `rowid AS serial, name AS id, name AS label, os AS description, 'Stopped' AS state, NULL AS address,
	package, billing_cycle AS billingCycle, 'Active' AS status, created_at AS createdAt`;
const samples = sampleNatInstances.map((row, index) => ({ ...row, serial: index + 1, createdAt: Date.UTC(2026, 10, 29, 8) }));
const networkActions = ['addPort', 'removePort', 'addDomain', 'removeDomain'];

function key(id: string, demo: boolean) {
	return `nat:${demo ? 'demo' : 'instance'}:${id}`;
}

function nextInvoice(createdAt: number, billingCycle: string, now: number) {
	const offset = 7 * 60 * 60 * 1000;
	const start = new Date(createdAt + offset);
	const current = new Date(now + offset);
	const term = (natTerms[billingCycle as NatCycle] ?? natTerms.Monthly).months;
	const months = (current.getUTCFullYear() - start.getUTCFullYear()) * 12 + current.getUTCMonth() - start.getUTCMonth();
	function invoiceAt(monthsFromStart: number) {
		const date = new Date(start);
		const month = date.getUTCMonth() + monthsFromStart;
		const lastDay = new Date(Date.UTC(date.getUTCFullYear(), month + 1, 0)).getUTCDate();
		date.setUTCMonth(month, Math.min(start.getUTCDate(), lastDay));
		return +date - offset;
	}
	const elapsed = Math.max(1, Math.floor(months / term)) * term;
	const invoice = invoiceAt(elapsed);
	return invoice >= now ? invoice : invoiceAt(elapsed + term);
}

function instance(row: NatRow, saved: string | undefined, now: number): NatInstance {
	const demoAddress = row.address?.split(':');
	const address = demoAddress?.[0] ?? `192.0.2.${1 + (row.serial - 1) % 250}`;
	const remotePort = demoAddress ? Number(demoAddress[1]) : 20_000 + Math.floor((row.serial - 1) / 250) % 1_000 * 40;
	const filled = row.id === 'nat-testing-vm' && Boolean(demoAddress);
	const state: NatState = saved ? JSON.parse(saved) : {
		power: row.state === 'Running' ? 'Running' : 'Stopped',
		status: row.status,
		os: row.description,
		plan: row.package,
		startedAt: row.state === 'Running' ? row.createdAt : null,
		terminationAt: null,
		backups: [],
		snapshots: [],
		addOns: row.id === 'nat-demo' && demoAddress ? [{ id: 'backup-lite-sample', terminationAt: null, pending: true }] : [],
		forwards: filled ? [
			{ id: 'demo-web-port', publicPort: remotePort + 1, port: 8080, description: 'Web server' },
			{ id: 'demo-api-port', publicPort: remotePort + 2, port: 3000, description: 'API' }
		] : [],
		domains: filled ? [
			{ id: 'demo-web-domain', name: 'app.example.com', port: 80, backend: 'HTTP', active: true },
			{ id: 'demo-api-domain', name: 'api.example.com', port: 3000, backend: 'HTTP', active: false }
		] : []
	};
	const billingCycle = state.billingCycle ?? row.billingCycle;
	return {
		...activeVmState(state, now),
		id: row.id, createdAt: row.createdAt, address, billingCycle, backupHistory: [],
		ipv6: `2001:db8:${demoAddress ? 1 : 2}::${row.serial.toString(16)}`,
		nat: {
			privateAddress: row.privateAddress ?? `10.11.${Math.floor((row.serial - 1) / 254) % 256}.${1 + (row.serial - 1) % 254}`,
			remoteAddress: `${address}:${remotePort}`, remotePort,
			nextInvoiceAt: nextInvoice(row.createdAt, billingCycle, now), username: 'root'
		}
	};
}

export function listNatVms(accountId: number, demo: boolean, now = Date.now()): CatalogRow[] {
	const rows = demo ? samples : db().prepare(`SELECT ${columns} FROM vps_nat_orders WHERE account_id = ? ORDER BY created_at DESC, order_id DESC`)
		.all(accountId) as NatRow[];
	const saved = listVmStates(accountId, key('', demo));
	return rows.map((row) => {
		const vm = instance(row, saved.get(key(row.id, demo)), now);
		return { ...row, description: vm.os, state: vm.power, package: vm.plan, billingCycle: vm.billingCycle, status: vm.status,
			address: vm.nat.remoteAddress, privateAddress: vm.nat.privateAddress };
	});
}

export function findNatVm(accountId: number, id: string, demo: boolean, now: number) {
	const row = demo ? samples.find((sample) => sample.id === id) : db().prepare(`SELECT ${columns} FROM vps_nat_orders WHERE account_id = ? AND name = ?`)
		.get(accountId, id) as NatRow | undefined;
	return row && instance(row, readVmState(accountId, key(id, demo)), now);
}

export function saveNatVm(accountId: number, demo: boolean, vm: NatInstance) {
	const { power, status, os, plan, billingCycle, startedAt, terminationAt, backups, snapshots, addOns, forwards, domains } = vm;
	const state: NatState = { power, status, os, plan, billingCycle, startedAt, terminationAt, backups, snapshots, addOns, forwards, domains };
	writeVmState(accountId, key(vm.id, demo), state);
}

export function changeNatVm(vm: NatInstance, fields: FormData, now: number): { error: string } | { notice: string; password?: string } {
	const intent = vmField(fields, 'intent');
	if (!networkActions.includes(intent)) return changeVm(vm, fields, now, natProduct);
	if (vm.status !== 'Active') return { error: 'An active instance is required to manage ports and domains.' };
	const id = vmField(fields, 'resourceId');
	if (intent === 'removePort') {
		if (!vm.forwards.some((forward) => forward.id === id)) return { error: 'Choose an added port forward to remove.' };
		vm.forwards = vm.forwards.filter((forward) => forward.id !== id);
		return { notice: 'Demo port removed.' };
	}
	if (intent === 'removeDomain') {
		if (!vm.domains.some((domain) => domain.id === id)) return { error: 'Choose an existing domain to remove.' };
		vm.domains = vm.domains.filter((domain) => domain.id !== id);
		return { notice: 'Demo domain removed.' };
	}

	const requestId = vmField(fields, 'requestId');
	if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(requestId)) return { error: 'Reload the page and try again.' };
	const portValue = vmField(fields, 'port');
	const port = Number(portValue);
	if (!/^\d{1,5}$/.test(portValue) || port < 1 || port > 65535) return { error: 'Enter a VPS port between 1 and 65535.' };
	const limits = natNetworkLimits(vm.plan);

	if (intent === 'addPort') {
		if (vm.forwards.some((forward) => forward.id === requestId)) return { notice: 'Demo port added.' };
		if (port === 22 || vm.forwards.some((forward) => forward.port === port)) return { error: 'This VPS port already has a forward.' };
		const description = vmField(fields, 'description');
		if (description.length > 100) return { error: 'Use at most 100 characters for the description.' };
		const publicPort = Array.from({ length: limits.ports - 1 }, (_, index) => vm.nat.remotePort + index + 1)
			.find((candidate) => !vm.forwards.some((forward) => forward.publicPort === candidate));
		if (!publicPort) return { error: 'The port forwarding limit has been reached.' };
		vm.forwards.push({ id: requestId, port, publicPort, description });
		return { notice: 'Demo port added.' };
	}

	if (vm.domains.some((domain) => domain.id === requestId)) return { notice: 'Demo domain added.' };
	if (vm.domains.length >= limits.domains) return { error: 'The domain limit has been reached.' };
	const name = vmField(fields, 'domain').toLowerCase().replace(/\.$/, '');
	const labels = name.split('.');
	if (name.length > 253 || labels.length < 2 || !/[a-z]/.test(labels.at(-1) ?? '') ||
		!labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return { error: 'Enter a valid domain such as app.example.com.' };
	if (vm.domains.some((domain) => domain.name === name)) return { error: 'This domain is already listed.' };
	const backend = domainBackends.find((option) => option === vmField(fields, 'backend'));
	if (!backend) return { error: 'Choose HTTP or HTTPS for the backend.' };
	vm.domains.push({ id: requestId, name, port, backend, active: false });
	return { notice: 'Demo domain added. Waiting for DNS.' };
}
