import type { CatalogOptions, CatalogRow } from '../catalog';

export const appPlatform: CatalogOptions = {
	path: '/dashboard/app-platform',
	title: 'App Platform',
	items: 'app servers',
	columnHeading: 'Apps',
	icon: 'platform',
	action: 'Order App Server',
	submit: 'Create Demo Server',
	note: 'Demo order. No charges or server provisioning.',
	emptyHeading: 'Order Your First App Server',
	emptyCopy: 'Order an app server, then deploy your apps to it. Each app gets its own address on the server.',
	art: '/cloudra-app-platform.png',
	packages: ['Platform S1', 'Platform S2'],
	billingCycles: ['Monthly', 'Quarterly']
};

export const sampleServers: readonly CatalogRow[] = [
	{ id: 'srv-a0aa2e', label: 'srv-a0aa2e', description: 'No app yet', state: 'No app yet', address: null, package: 'Platform S1', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'srv-7c19b4', label: 'srv-7c19b4', description: 'company-api', state: 'Running', address: 'company-api.n1.cloudra.work', package: 'Platform S2', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'srv-3e82d0', label: 'srv-3e82d0', description: 'landing-page', state: 'Stopped', address: 'landing-page.n1.cloudra.work', package: 'Platform S1', billingCycle: 'Quarterly', status: 'Suspended' }
];
