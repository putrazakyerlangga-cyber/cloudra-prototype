<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import { accountLinks, products, serviceLinks } from './dashboard-data';
	import { statusFilters, type CatalogData, type CatalogOptions, type CatalogRow, type StatusFilter } from './catalog';
	import './dashboard.css';

	let { data, error, options, fields }: {
		data: CatalogData;
		error?: string;
		options: CatalogOptions;
		fields?: Snippet;
	} = $props();

	let sidebarOpen = $state(false);
	let detailsDialog: HTMLDialogElement | undefined = $state();
	let orderDialog: HTMLDialogElement;
	let submitting = $state(false);
	let detail = $state({ title: '', copy: '' });

	function closeSidebar() {
		sidebarOpen = false;
	}

	function showDetails(title: string, copy: string) {
		detail = { title, copy };
		closeSidebar();
		detailsDialog?.showModal();
	}

	function showProduct(name: string) {
		const product = products.find((item) => item.name === name);
		const count = product?.count ?? 0;
		showDetails(name, product ? `${count} ${count === 1 ? 'service' : 'services'}` : 'Service details are available in the Cloudra portal.');
	}

	function showEntry(row: CatalogRow) {
		const description = row.description === row.state ? null : row.description;
		const detailFields = [description, row.state, row.address, row.package, row.billingCycle, row.status];
		showDetails(row.id, detailFields.filter(Boolean).join(' · '));
	}

	function filterHref(status: StatusFilter) {
		const params = new URLSearchParams();
		if (data.demo) params.set('view', 'demo');
		if (status !== 'All') params.set('status', status.toLowerCase());
		const query = params.toString();
		return query ? `${options.path}?${query}` : options.path;
	}

	const submit: SubmitFunction = ({ cancel }) => {
		if (submitting) {
			cancel();
			return;
		}
		submitting = true;
		return async ({ result, update }) => {
			try {
				if (result.type === 'redirect') orderDialog.close();
				await update();
			} finally {
				submitting = false;
			}
		};
	};
</script>

<svelte:head>
	<title>{options.title} | Cloudra</title>
	<meta name="description" content={`Manage your ${options.items} in the Cloudra dashboard.`} />
</svelte:head>

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar}>
	{#snippet sidebar()}
		<DashboardSidebar
			account={data.account}
			{sidebarOpen}
			{serviceLinks}
			{accountLinks}
			onClose={closeSidebar}
			{showProduct}
			{showDetails}
			activeHref={options.path}
		/>
	{/snippet}

	<header class="dashboard-header platform-header">
		<div class="heading-group">
			<button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="dashboard-navigation"
				aria-expanded={sidebarOpen} onclick={() => (sidebarOpen = !sidebarOpen)}>
				<Icon name="menu" size={21} />
			</button>
			<h1>{options.title}</h1>
		</div>
		{#if data.hasRows}
			<button type="button" class="deploy-button order-button" onclick={() => orderDialog.showModal()}>
				<Icon name="plus" size={16} /> {options.action}
			</button>
		{/if}
	</header>

	{#if data.hasRows}
		<nav class="server-filters" aria-label={`Filter ${options.items}`}>
			{#each statusFilters as status (status)}
				<a href={filterHref(status)} aria-current={data.status === status ? 'true' : undefined}>{status}</a>
			{/each}
		</nav>

		<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to the horizontal scroll area) -->
		<div class="server-list" role="region" aria-label={data.demo ? `Example ${options.items}` : options.columnHeading} tabindex="0">
			<table>
				<thead>
					<tr>
						<th scope="col">{options.columnHeading}</th>
						<th scope="col">State</th>
						<th scope="col">Address</th>
						<th scope="col">Package</th>
						<th scope="col">Billing Cycle</th>
						<th scope="col">Status</th>
					</tr>
				</thead>
				<tbody>
					{#each data.rows as row (row.id)}
						<tr>
							<th scope="row">
								<div class="app-name">
									<span class="app-icon"><Icon name={options.icon} /></span>
									<div>
										<button class="server-id" type="button" title={row.id} onclick={() => showEntry(row)}>{row.label}</button>
										<span class="app-label">{row.description}</span>
									</div>
								</div>
							</th>
							<td>
								<span class="server-badge" class:running={row.state === 'Running' || row.state === 'Online'}
									class:stopped={row.state === 'Stopped' || row.state === 'Offline'}>{row.state}</span>
							</td>
							<td class="server-address">{row.address ?? '–'}</td>
							<td><span class="package-label">{row.package}</span></td>
							<td>{row.billingCycle}</td>
							<td><span class="server-badge" class:active={row.status === 'Active'}>{row.status}</span></td>
						</tr>
					{:else}
						<tr><td class="no-matches" colspan="6">No {data.status.toLowerCase()} {options.items}.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<section class="empty-platform" aria-labelledby="empty-platform-heading">
			<div>
				<h2 id="empty-platform-heading">{options.emptyHeading}</h2>
				<p>{options.emptyCopy}</p>
				<button type="button" class="deploy-button order-button" onclick={() => orderDialog.showModal()}>{options.action}</button>
			</div>
			<img src={options.art} alt="" width="1254" height="1254" />
		</section>
	{/if}

	{#snippet dialog()}
		<DashboardDialog content={detail} bind:element={detailsDialog} />

		<dialog class="dashboard-dialog order-dialog" bind:this={orderDialog} aria-labelledby="order-heading">
			<div class="panel-title">
				<h2 id="order-heading">{options.action}</h2>
				<form method="dialog">
					<button class="dialog-close" aria-label="Close form"><Icon name="close" size={20} /></button>
				</form>
			</div>
			<form class="order-form" method="POST" use:enhance={submit}>
				<input type="hidden" name="orderId" value={data.orderId} />
				{@render fields?.()}
				<label>
					Package
					<select name="package">
						{#each options.packages as plan (plan)}<option value={plan}>{plan}</option>{/each}
					</select>
				</label>
				<label>
					Billing Cycle
					<select name="billingCycle">
						{#each options.billingCycles as cycle (cycle)}<option value={cycle}>{cycle}</option>{/each}
					</select>
				</label>
				<p class="order-note">{options.note}</p>
				{#if error}<p class="order-error" role="alert">{error}</p>{/if}
				<button class="deploy-button order-button" type="submit" disabled={submitting}>
					{submitting ? 'Creating…' : options.submit}
				</button>
			</form>
		</dialog>
	{/snippet}
</DashboardShell>

<style>
	.platform-header { margin-bottom: 36px; }
	.order-button { width: max-content; max-width: 100%; padding-inline: 24px; font-size: 13px; }
	.platform-header .order-button { min-width: 198px; }
	.order-button:disabled { opacity: .65; cursor: wait; }

	.empty-platform {
		display: flex;
		min-height: 378px;
		align-items: center;
		justify-content: space-between;
		gap: 22px;
		padding: 24px 36px 24px 32px;
		border: 1px solid #ffb084;
		border-radius: 13px;
		background: linear-gradient(180deg, #fff 70%, #ffe0ce);
		box-shadow: 0 11px 24px #bb4d2120;
	}

	.empty-platform h2 { font-size: clamp(24px, 2.55vw, 36px); font-weight: 600; letter-spacing: -.04em; }
	.empty-platform p { max-width: 400px; margin: 16px 0 13px; color: var(--muted); line-height: 1.45; }
	.empty-platform img { display: block; flex: none; width: clamp(170px, 26vw, 318px); max-width: 40%; height: auto; object-fit: contain; }

	.server-filters {
		display: flex;
		width: max-content;
		max-width: 100%;
		gap: 4px;
		margin: 0 0 24px auto;
		padding: 4px;
		border-radius: 8px;
		background: #f0f1f0;
	}

	.server-filters a { display: grid; min-height: 30px; place-items: center; padding: 4px 15px; border-radius: 6px; color: var(--muted); font-size: 12px; }
	.server-filters a:hover { color: var(--ink); }
	.server-filters a[aria-current] { background: white; color: var(--ink); box-shadow: 0 1px 3px #25282515; font-weight: 650; }

	.server-list { overflow-x: auto; border: 1px solid #e5e8e5; border-radius: 13px; box-shadow: 0 3px 12px #25282511; }
	table { width: 100%; min-width: 670px; font-size: 12px; }
	th, td { padding: 14px clamp(12px, 1.4vw, 20px); text-align: left; }
	thead th { padding-block: 13px; background: #f7f8f7; color: var(--muted); font-weight: 500; white-space: nowrap; }
	thead th:nth-child(1) { width: 25%; }
	thead th:nth-child(2) { width: 12%; }
	thead th:nth-child(3) { width: 24.5%; }
	thead th:nth-child(4) { width: 13%; }
	tbody th, td { height: 66px; border-top: 1px solid var(--line); }
	tbody th { min-width: 145px; font-weight: 400; }
	tr > :last-child { text-align: right; }
	tbody tr:hover { background: #fffcfa; }
	td.no-matches { text-align: center; color: var(--muted); }

	.app-name { display: flex; align-items: center; gap: 10px; }
	.app-icon { display: grid; width: 28px; height: 28px; flex: none; place-items: center; border-radius: 7px; background: #ffede3; color: var(--action); }
	.server-id { max-width: 100%; overflow-wrap: anywhere; color: var(--action); font-weight: 650; text-align: left; }
	.server-id:hover { text-decoration: underline; }
	.app-label { display: block; margin-top: 2px; color: var(--muted); font-size: 11px; }
	.server-address { font-family: ui-monospace, 'Cascadia Code', monospace; white-space: nowrap; }
	.package-label, .server-badge { display: inline-block; border-radius: 999px; white-space: nowrap; font-size: 11px; }
	.package-label { padding: 3px 10px; background: #ffede3; color: #a93900; font-weight: 550; }
	.server-badge { padding: 2px 7px; border: 1px solid #d96122; color: #a63800; background: #fff8f3; }
	.server-badge.running { border-color: #43986b; color: #176845; background: #f1fbf5; }
	.server-badge.stopped { border-color: #de5459; color: #b4232b; background: #fff4f4; }
	.server-badge.active { border-color: #6578ec; color: #344bc4; background: #f5f7ff; }

	.order-form { display: grid; gap: 15px; margin-top: 16px; }
	.order-form :global(label) { display: grid; gap: 6px; font-size: 13px; font-weight: 600; }
	.order-form :global(:is(select, input[type='text'])) { min-height: 42px; padding: 8px; border: 1px solid #dce0dc; border-radius: 6px; background: white; font-weight: 400; }
	.order-form :global(small) { color: var(--muted); font-size: 12px; font-weight: 400; }
	.order-form .order-note, .order-form .order-error { margin: 0; font-size: 12px; }
	.order-form .order-error { color: #b4232b; }
	.order-form .order-button { width: 100%; }
	.order-dialog { max-height: calc(100dvh - 32px); overflow: auto; }

	@media (max-width: 760px) {
		.platform-header { flex-wrap: wrap; margin-bottom: 22px; }
		.platform-header .order-button { min-width: 0; margin-left: auto; padding-inline: 9px; }
		.server-filters { margin-bottom: 16px; }
		.empty-platform { min-height: 290px; padding: 24px; }
	}

	@media (max-width: 480px) {
		.empty-platform { flex-direction: column-reverse; align-items: flex-start; gap: 4px; }
		.empty-platform img { align-self: center; width: 148px; max-width: 75%; }
		.empty-platform p { margin: 10px 0 16px; }
		.platform-header .order-button { font-size: 12px; }
	}
</style>
