import { statusFilters, type CatalogOptions, type CatalogRow } from '../catalog';
import { detailHref, type VmProduct, type VmTab } from '../vm-detail';

export const packages = ['Premium Package', 'Max Package'] as const;
export const monthlyPrices = { 'Premium Package': 300_000, 'Max Package': 600_000 } as const;
export const billingTerms = {
	Triennially: { months: 36, discount: 40 },
	Biennially: { months: 24, discount: 20 },
	Annually: { months: 12, discount: 15 },
	'Semi-annually': { months: 6, discount: 0 },
	Quarterly: { months: 3, discount: 0 },
	Monthly: { months: 1, discount: 0 }
} as const;
export const billingCycles = Object.keys(billingTerms) as (keyof typeof billingTerms)[];

export const vpsPremium = {
	path: '/dashboard/vps-premium',
	title: 'VPS Premium',
	items: 'instances',
	columnHeading: 'Instances',
	addressHeading: 'IP Address',
	icon: 'server',
	action: 'Create VM',
	submit: 'Create Demo VM',
	note: 'Demo VM. No charges or server provisioning.',
	emptyHeading: 'Launch Your First VPS',
	emptyCopy: 'Set up a virtual machine for your website, application, or business workload with flexible resources and secure access.',
	art: '/cloudra-virtual-machine.png',
	packages,
	billingCycles,
	filters: [...statusFilters, 'Terminated'],
	packageDetails: {
		'Premium Package': [
			{ label: 'CPU', value: '8 Cores', icon: 'settings' },
			{ label: 'RAM', value: '8 GB', icon: 'server' },
			{ label: 'Storage', value: '256 GB', icon: 'storage' },
			{ label: 'Backup', value: '3 Remaining', icon: 'refresh' },
			{ label: 'Snapshot', value: '4 Remaining', icon: 'copy' }
		],
		'Max Package': [
			{ label: 'CPU', value: '16 Cores', icon: 'settings' },
			{ label: 'RAM', value: '32 GB', icon: 'server' },
			{ label: 'Storage', value: '512 GB', icon: 'storage' },
			{ label: 'Backup', value: '6 Remaining', icon: 'refresh' },
			{ label: 'Snapshot', value: '8 Remaining', icon: 'copy' }
		]
	}
} satisfies CatalogOptions;

export const operatingSystems = ['Ubuntu 24.04 LTS', 'Ubuntu 22.04 LTS', 'Debian 13', 'Debian 11', 'Alpine 3.22'] as const;

export const premiumProduct = {
	title: vpsPremium.title,
	path: vpsPremium.path,
	images: operatingSystems,
	plans: packages.map((name, index) => ({
		name, price: monthlyPrices[name], backups: index === 0 ? 3 : 6, snapshots: index === 0 ? 4 : 8,
		specs: vpsPremium.packageDetails[name]
	})),
	addOn: { name: 'Additional Backup (S)', price: 17_000 }
} satisfies VmProduct;

export function vmHref(id: string, demo: boolean, tab: VmTab = 'overview') {
	return detailHref(vpsPremium.path, id, demo, tab);
}
const examples: readonly [
	name: string, os: string, state: 'Running' | 'Stopped', address: number,
	plan: (typeof packages)[number], cycle: (typeof billingCycles)[number], status: CatalogRow['status']
][] = [
	['production-vm', 'Ubuntu 24.04 LTS', 'Running', 30, 'Premium Package', 'Monthly', 'Active'],
	['staging-vm', 'Ubuntu 22.04 LTS', 'Running', 31, 'Premium Package', 'Quarterly', 'Active'],
	['development-vm', 'Ubuntu 20.04 LTS', 'Stopped', 32, 'Premium Package', 'Annually', 'Active'],
	['test-vm', 'Ubuntu 18.04 LTS', 'Running', 33, 'Max Package', 'Semi-annually', 'Suspended'],
	['prod-db', 'Ubuntu 20.04 LTS', 'Running', 34, 'Premium Package', 'Monthly', 'Suspended'],
	['staging-app', 'Debian 10', 'Stopped', 35, 'Premium Package', 'Monthly', 'Terminated'],
	['backup-vm', 'CentOS 7', 'Stopped', 36, 'Premium Package', 'Quarterly', 'Terminated'],
	['dev-server', 'Fedora 33', 'Running', 39, 'Premium Package', 'Quarterly', 'Active'],
	['qa-env', 'Ubuntu 22.04 LTS', 'Stopped', 37, 'Premium Package', 'Monthly', 'Active'],
	['monitoring-vm', 'Alpine 3.14', 'Running', 38, 'Premium Package', 'Monthly', 'Active']
];

export const sampleInstances: readonly CatalogRow[] = examples.map(([name, os, state, address, plan, cycle, status]) => ({
	id: name, label: name, description: os, state, address: `10.10.1.${address}`, package: plan, billingCycle: cycle, status
}));
