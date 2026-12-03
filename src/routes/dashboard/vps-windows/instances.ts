import { statusFilters, type CatalogOptions, type CatalogRow } from '../catalog';
import { voucherDiscount, type VmCheckoutOptions } from '../vm-checkout';

const windowsPlans = {
	'Cloudra W1': { rate: 49_000, cpu: 2, ram: 2, storage: 40 },
	'Cloudra W2': { rate: 82_000, cpu: 2, ram: 4, storage: 50 },
	'Cloudra W3': { rate: 117_000, cpu: 4, ram: 6, storage: 60 },
	'Cloudra W4': { rate: 149_000, cpu: 4, ram: 8, storage: 70 }
} as const;

const windowsTerms = {
	Annually: { months: 12, w1Total: 588_000 },
	'Semi-annually': { months: 6, w1Total: 349_000 },
	Quarterly: { months: 3, w1Total: 199_000 },
	Monthly: { months: 1, w1Total: 75_000 }
} as const;

type WindowsPlan = keyof typeof windowsPlans;
type WindowsCycle = keyof typeof windowsTerms;

export const vpsWindows = {
	path: '/dashboard/vps-windows',
	title: 'VPS Windows',
	items: 'instances',
	columnHeading: 'Instances',
	addressHeading: 'IP Addresses',
	icon: 'windows',
	action: 'Create VPS Windows',
	submit: 'Create Demo VPS Windows',
	note: 'Demo instance. No charges or server provisioning.',
	emptyHeading: 'Launch Your First VPS Windows',
	emptyCopy: 'A Windows Server with a public IP. Choose a package for a VPS designed for Remote Desktop access.',
	emptyAccent: true,
	art: '/cloudra-vps-windows.png',
	packages: Object.keys(windowsPlans) as WindowsPlan[],
	billingCycles: Object.keys(windowsTerms) as WindowsCycle[],
	filters: [...statusFilters, 'Terminated']
} satisfies CatalogOptions;

export const windowsImages = ['Windows Server 2019', 'Windows Server 2022'] as const;

export function quoteWindows(plan: WindowsPlan, cycle: WindowsCycle, voucher = '') {
	const { months, w1Total } = windowsTerms[cycle];
	const rateRatio = windowsPlans[plan].rate / windowsPlans['Cloudra W1'].rate;
	const price = Math.round(w1Total * rateRatio / 1_000) * 1_000;
	const monthlyPrice = Math.round(windowsTerms.Monthly.w1Total * rateRatio / 1_000) * 1_000;
	const discount = Math.min(price, voucherDiscount(voucher));
	return { price, fullPrice: monthlyPrice * months, tax: 0, discount, total: price - discount };
}

export const windowsCheckout = {
	title: vpsWindows.action,
	note: vpsWindows.note,
	art: '/cloudra-virtual-machine.png',
	imageGroups: [{ name: 'Windows', versionPrefix: 'Windows Server', icon: 'windows', versions: windowsImages }],
	applicationImages: [],
	initialImage: windowsImages[0],
	plans: vpsWindows.packages.map((name) => {
		const { rate, cpu, ram, storage } = windowsPlans[name];
		return {
			name, price: rate,
			specs: [
				{ label: 'CPU', value: `${cpu} Cores`, icon: 'settings' as const },
				{ label: 'RAM', value: `${ram} GB`, icon: 'server' as const },
				{ label: 'Storage', value: `${storage} GB NVMe`, icon: 'storage' as const }
			]
		};
	}),
	terms: vpsWindows.billingCycles.map((name) => ({ name, months: windowsTerms[name].months })),
	defaultCycle: 'Annually',
	username: 'Administrator',
	usernameHelp: 'Windows images use the built-in Administrator account.',
	passwordLabel: 'Password',
	showMonthlyRate: true,
	quote: quoteWindows
} satisfies VmCheckoutOptions<WindowsPlan, WindowsCycle>;

export const sampleWindowsInstances: readonly CatalogRow[] = [
	{ id: 'root', label: 'root', description: windowsImages[0], state: 'Running', address: '203.0.113.118',
		ipv6: '2001:db8:1::342', package: 'Cloudra W1', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'mt5-trading', label: 'mt5-trading', description: windowsImages[1], state: 'Running', address: '203.0.113.121',
		ipv6: '2001:db8:1::351', package: 'Cloudra W2', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'rdp-office', label: 'rdp-office', description: windowsImages[0], state: 'Stopped', address: '203.0.113.130',
		ipv6: '2001:db8:1::36a', package: 'Cloudra W1', billingCycle: 'Quarterly', status: 'Suspended' }
];
