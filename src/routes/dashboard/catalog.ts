import type { IconName } from '#lib/components/atoms/Icon.svelte';

export const statusFilters = ['All', 'Active', 'Suspended'] as const;
export type StatusFilter = (typeof statusFilters)[number] | 'Terminated';
export const instanceNamePattern = /^[a-z][a-z0-9\-]{1,30}[a-z0-9]$/;
export const instanceNameHelp = 'Use 3–32 lowercase letters, digits, or hyphens. Start with a letter and end with a letter or digit.';

export type CatalogRow = {
	id: string;
	label: string;
	description: string;
	state: 'No app yet' | 'Installing' | 'Running' | 'Stopped' | 'Online' | 'Offline';
	address: string | null;
	privateAddress?: string;
	ipv6?: string;
	package: string;
	billingCycle: string;
	status: Exclude<StatusFilter, 'All'>;
};

export type CatalogOptions = {
	path: string;
	title: string;
	items: string;
	columnHeading: string;
	addressHeading?: string;
	addressLabel?: string;
	icon: IconName;
	action: string;
	submit: string;
	note: string;
	emptyHeading: string;
	emptyCopy: string;
	emptyAccent?: boolean;
	art: string;
	packages: readonly string[];
	billingCycles: readonly string[];
	filters?: readonly StatusFilter[];
	packageDetails?: Record<string, readonly { label: string; value: string; icon: IconName }[]>;
};

export type CatalogData = {
	account: { name: string; email: string };
	demo: boolean;
	status: StatusFilter;
	hasRows: boolean;
	rows: readonly CatalogRow[];
	orderId: string;
	startOrder?: boolean;
};
