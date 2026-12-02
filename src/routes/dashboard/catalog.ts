import type { IconName } from '#lib/components/atoms/Icon.svelte';

export const statusFilters = ['All', 'Active', 'Suspended'] as const;
export type StatusFilter = (typeof statusFilters)[number];

export type CatalogRow = {
	id: string;
	label: string;
	description: string;
	state: 'No app yet' | 'Running' | 'Stopped' | 'Online' | 'Offline';
	address: string | null;
	package: string;
	billingCycle: string;
	status: Exclude<StatusFilter, 'All'>;
};

export type CatalogOptions = {
	path: string;
	title: string;
	items: string;
	columnHeading: string;
	icon: IconName;
	action: string;
	submit: string;
	note: string;
	emptyHeading: string;
	emptyCopy: string;
	art: string;
	packages: readonly string[];
	billingCycles: readonly string[];
};

export type CatalogData = {
	account: { name: string; email: string };
	demo: boolean;
	status: StatusFilter;
	hasRows: boolean;
	rows: readonly CatalogRow[];
	orderId: string;
};
