import { randomUUID } from 'node:crypto';
import { statusFilters, type CatalogRow, type StatusFilter } from './catalog';

export function loadCatalog(url: URL, samples: readonly CatalogRow[], loadRows: () => CatalogRow[],
	filters: readonly StatusFilter[] = statusFilters) {
	const demo = url.searchParams.get('view') === 'demo';
	const selected = url.searchParams.get('status');
	const status = filters.find((option) => option.toLowerCase() === selected) ?? 'All';
	const rows = demo ? samples : loadRows();

	return {
		demo,
		status,
		hasRows: rows.length > 0,
		rows: status === 'All' ? rows : rows.filter((row) => row.status === status),
		orderId: randomUUID()
	};
}

export function readOrder<Plan extends string, Cycle extends string>(fields: FormData, options: {
	packages: readonly Plan[];
	billingCycles: readonly Cycle[];
}) {
	const orderId = fields.get('orderId');
	const plan = options.packages.find((option) => option === fields.get('package'));
	const cycle = options.billingCycles.find((option) => option === fields.get('billingCycle'));
	if (plan && cycle && typeof orderId === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(orderId)) {
		return { orderId, plan, cycle };
	}
}
