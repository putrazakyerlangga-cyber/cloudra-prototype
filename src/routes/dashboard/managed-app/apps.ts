import { statusFilters, type CatalogOptions, type CatalogRow } from '../catalog';

export const managedApp = {
	path: '/dashboard/managed-app',
	title: 'Managed App',
	items: 'apps',
	columnHeading: 'Apps',
	icon: 'app',
	action: 'Deploy App',
	submit: 'Deploy Demo App',
	note: 'Creates a demo app entry in your account.',
	emptyHeading: 'Deploy Your First App',
	emptyCopy: 'Choose an app and set its admin credentials to preview a deployment with a sample HTTPS address.',
	emptyAccent: true,
	art: '/cloudra-managed-app.png',
	packages: ['App S1', 'App S2'],
	billingCycles: ['Monthly', 'Yearly'],
	filters: [...statusFilters, 'Terminated']
} satisfies CatalogOptions;

export const managedApps = ['n8n', 'WordPress', 'Uptime Kuma'] as const;
export const adminNamePattern = /^[a-zA-Z0-9][a-zA-Z0-9_.\-]{2,31}$/;
export const adminNameHelp = 'Use 3–32 letters, digits, dots, underscores, or hyphens. Start with a letter or digit.';
export const demoAppDomain = 'n1.cloudra.example';

export const sampleManagedApps: readonly CatalogRow[] = [
	{ id: 'n8n-otomasi', label: 'n8n-otomasi', description: 'n8n', state: 'Running', address: `n8n-otomasi.${demoAppDomain}`,
		package: 'App S1', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'wp-company', label: 'wp-company', description: 'WordPress', state: 'Running', address: `wp-company.${demoAppDomain}`,
		package: 'App S2', billingCycle: 'Yearly', status: 'Active' },
	{ id: 'uptime-kuma', label: 'uptime-kuma', description: 'Uptime Kuma', state: 'Stopped', address: `uptime-kuma.${demoAppDomain}`,
		package: 'App S1', billingCycle: 'Monthly', status: 'Suspended' }
];
