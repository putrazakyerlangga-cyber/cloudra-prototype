import type { CatalogOptions, CatalogRow } from '../catalog';

export const managedDatabase: CatalogOptions = {
	path: '/dashboard/managed-database',
	title: 'Managed Database',
	items: 'databases',
	columnHeading: 'Databases',
	icon: 'storage',
	action: 'Create Database',
	submit: 'Create Demo Database',
	note: 'Demo database. No charges or database provisioning.',
	emptyHeading: 'Create Your First Database',
	emptyCopy: 'A managed PostgreSQL database with its own address. We set up and run the server, so you can focus on your app.',
	art: '/cloudra-managed-database.png',
	packages: ['DB S1', 'DB S2'],
	billingCycles: ['Monthly', 'Yearly']
};

export const postgresVersions = ['PostgreSQL 18', 'PostgreSQL 17'] as const;
export const databaseNamePattern = /^[a-z][a-z0-9\-]{1,30}[a-z0-9]$/;
export const databaseNameHelp = 'Use 3–32 lowercase letters, digits, or hyphens. Start with a letter and end with a letter or digit.';

export const sampleDatabases: readonly CatalogRow[] = [
	{ id: 'pg-main', label: 'pg-main', description: 'PostgreSQL 18', state: 'Offline', address: 'pg-main.n1.cloudra.work:17406', package: 'DB S1', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'pg-shop', label: 'pg-shop', description: 'PostgreSQL 18', state: 'Online', address: 'pg-shop.n1.cloudra.work:17617', package: 'DB S2', billingCycle: 'Monthly', status: 'Active' },
	{ id: 'pg-analytics', label: 'pg-analytics', description: 'PostgreSQL 17', state: 'Online', address: 'pg-analytics.n1.cloudra.work:17626', package: 'DB S1', billingCycle: 'Yearly', status: 'Active' }
];
