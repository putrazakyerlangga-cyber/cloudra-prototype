import { statusFilters, type CatalogOptions, type CatalogRow } from '../catalog';

export const bareMetal = {
	path: '/dashboard/bare-metal',
	title: 'Bare Metal',
	items: 'servers',
	columnHeading: 'Instances',
	addressHeading: 'IP Addresses',
	addressLabel: 'IPv4',
	icon: 'metal',
	action: 'Order server',
	submit: 'Order Demo Server',
	note: 'Creates a demo server order in your account.',
	emptyHeading: 'Launch Your First Bare Metal Server',
	emptyCopy: 'Choose a package and operating system to preview how a dedicated server is set up.',
	emptyAccent: true,
	art: '/cloudra-bare-metal.png',
	packages: ['Metal M1', 'Metal M2'],
	billingCycles: ['Monthly', 'Quarterly'],
	filters: [...statusFilters, 'Terminated']
} satisfies CatalogOptions;

export const bareMetalImages = ['Proxmox VE 8', 'Ubuntu 24.04 LTS', 'Debian 13'] as const;

export const sampleBareMetalServers: readonly CatalogRow[] = [
	{ id: 'metal-db', label: 'metal-db', description: bareMetalImages[0], state: 'Installing', address: '203.0.113.14',
		package: 'Metal M1', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'metal-render', label: 'metal-render', description: bareMetalImages[1], state: 'Running', address: '203.0.113.22',
		package: 'Metal M2', billingCycle: 'Quarterly', status: 'Active' },
	{ id: 'metal-backup', label: 'metal-backup', description: bareMetalImages[2], state: 'Stopped', address: '203.0.113.31',
		package: 'Metal M1', billingCycle: 'Monthly', status: 'Suspended' }
];
