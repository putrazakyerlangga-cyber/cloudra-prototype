import { statusFilters, type CatalogOptions, type CatalogRow } from '../catalog';
import { voucherDiscount, type VmCheckoutOptions } from '../vm-checkout';
import { detailHref, type VmProduct, type VmTab } from '../vm-detail';

export const natPlans = {
	'NAT S1': { price: 10_000, cpu: 2, ram: 2, storage: 30, ports: 10, domains: 3 },
	'NAT S2': { price: 25_000, cpu: 2, ram: 4, storage: 40, ports: 15, domains: 5 },
	'NAT S3': { price: 50_000, cpu: 4, ram: 6, storage: 50, ports: 20, domains: 10 },
	'NAT S4': { price: 85_000, cpu: 4, ram: 8, storage: 60, ports: 25, domains: 15 }
} as const;

export const natTerms = {
	Annually: { months: 12, monthlyMultiplier: 1 },
	'Semi-annually': { months: 6, monthlyMultiplier: 1.5 },
	Quarterly: { months: 3, monthlyMultiplier: 2.5 },
	Monthly: { months: 1, monthlyMultiplier: 3 }
} as const;

export type NatPlan = keyof typeof natPlans;
export type NatCycle = keyof typeof natTerms;

export const vpsNat = {
	path: '/dashboard/vps-nat',
	title: 'VPS NAT',
	items: 'instances',
	columnHeading: 'Instances',
	addressHeading: 'IP Address',
	icon: 'network',
	action: 'Create VPS NAT',
	submit: 'Create Demo VPS NAT',
	note: 'Demo instance. No charges or server provisioning.',
	emptyHeading: 'Launch Your First VPS NAT',
	emptyCopy: 'An affordable VPS behind NAT with a public IPv4 for port forwarding and its own private network address.',
	emptyAccent: true,
	art: '/cloudra-vps-nat.png',
	packages: Object.keys(natPlans) as NatPlan[],
	billingCycles: Object.keys(natTerms) as NatCycle[],
	filters: [...statusFilters, 'Terminated']
} satisfies CatalogOptions;

const natImageGroups = [
	{ name: 'AlmaLinux', versions: ['AlmaLinux 8', 'AlmaLinux 9'] },
	{ name: 'CentOS', versions: ['CentOS Stream 9', 'CentOS Stream 10'] },
	{ name: 'Debian', versions: ['Debian 11', 'Debian 13'] },
	{ name: 'FreeBSD', versions: ['FreeBSD 14'] },
	{ name: 'RHEL', versions: ['RHEL 8', 'RHEL 9'] },
	{ name: 'Ubuntu', versions: ['Ubuntu 22.04 LTS', 'Ubuntu 24.04 LTS'] }
] as const;

export const natImages = natImageGroups.flatMap<string>(({ versions }) => versions);

export function quoteNat(plan: NatPlan, cycle: NatCycle, voucher = '') {
	const { months, monthlyMultiplier } = natTerms[cycle];
	const annualMonthlyPrice = natPlans[plan].price;
	const price = annualMonthlyPrice * monthlyMultiplier * months;
	const fullPrice = annualMonthlyPrice * natTerms.Monthly.monthlyMultiplier * months;
	const discount = Math.min(price, voucherDiscount(voucher));
	return { price, fullPrice, tax: 0, discount, total: price - discount };
}

export const natCheckout = {
	title: vpsNat.action,
	note: vpsNat.note,
	art: '/cloudra-virtual-machine.png',
	imageGroups: natImageGroups,
	initialImage: 'AlmaLinux 8',
	plans: vpsNat.packages.map((name) => {
		const { cpu, ram, storage, ports, domains, price } = natPlans[name];
		return {
			name, price, tag: 'NAT', note: `Shared IPv4 · ${ports} ports · ${domains} domains`,
			specs: [
				{ label: 'CPU', value: `${cpu} Cores`, icon: 'settings' as const },
				{ label: 'RAM', value: `${ram} GB`, icon: 'server' as const },
				{ label: 'Storage', value: `${storage} GB NVMe`, icon: 'storage' as const }
			]
		};
	}),
	terms: vpsNat.billingCycles.map((name) => ({ name, months: natTerms[name].months })),
	defaultCycle: 'Annually',
	username: 'root',
	showMonthlyRate: true,
	quote: quoteNat
} satisfies VmCheckoutOptions<NatPlan, NatCycle>;

export const natProduct = {
	title: vpsNat.title,
	path: vpsNat.path,
	images: natImages,
	plans: natCheckout.plans.map(({ name, price, specs }) => ({
		name, price, backups: 0, snapshots: 0,
		specs: [...specs, { label: 'Backup', value: '', icon: 'refresh' as const }, { label: 'Snapshot', value: '', icon: 'copy' as const }]
	})),
	addOn: { name: 'Backup Lite', price: 10_000 },
	billingCycles: vpsNat.billingCycles
} satisfies VmProduct;

export function natHref(id: string, demo: boolean, tab: VmTab = 'overview') {
	return detailHref(vpsNat.path, id, demo, tab);
}

export const sampleNatInstances: readonly CatalogRow[] = [
	{ id: 'nat-demo', label: 'nat-demo', description: 'Ubuntu 24.04 LTS', state: 'Running', address: '203.0.113.24:2201',
		privateAddress: '10.11.1.40', package: 'NAT S3', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'nat-testing-vm', label: 'nat-testing-vm', description: 'Debian 13', state: 'Running', address: '198.51.100.42:2202',
		privateAddress: '10.11.1.57', package: 'NAT S1', billingCycle: 'Quarterly', status: 'Active' },
	{ id: 'nat-worker', label: 'nat-worker', description: 'Ubuntu 22.04 LTS', state: 'Stopped', address: '192.0.2.56:2203',
		privateAddress: '10.11.1.89', package: 'NAT S2', billingCycle: 'Monthly', status: 'Suspended' }
];
