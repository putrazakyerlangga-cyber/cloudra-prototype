<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import CatalogEmptyState from './CatalogEmptyState.svelte';
	import { accountLinks, products, serviceLinks } from './dashboard-data';
	import { statusFilters, type CatalogData, type CatalogOptions, type CatalogRow, type StatusFilter } from './catalog';
	import './dashboard.css';

	let { data, error, options, fields, entryHref, orderContent, onOrderClose }: {
		data: CatalogData;
		error?: string;
		options: CatalogOptions;
		fields?: Snippet;
		entryHref?: (id: string, demo: boolean) => string;
		orderContent?: Snippet<[() => void, HTMLDialogElement | undefined]>;
		onOrderClose?: () => void;
	} = $props();

	let sidebarOpen = $state(false);
	let detailsDialog: HTMLDialogElement | undefined = $state();
	let orderDialog: HTMLDialogElement | undefined = $state();
	let orderSession = $state(0);
	let submitting = $state(false);
	let detail = $state({ title: '', copy: '' });

	$effect(() => {
		if (data.startOrder) orderDialog?.showModal();
	});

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
		const addressLabel = row.privateAddress ? 'Public' : row.ipv6 ? 'IPv4' : options.addressLabel;
		const address = row.address && addressLabel ? `${addressLabel} ${row.address}` : row.address;
		const extraAddress = row.privateAddress ? `Private ${row.privateAddress}` : row.ipv6 && `IPv6 ${row.ipv6}`;
		const detailFields = [description, row.state, address, extraAddress, row.package, row.billingCycle, row.status];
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
				if (result.type === 'redirect') orderDialog?.close();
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

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar} mainClass={options.packageDetails ? 'vm-catalog' : ''}>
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
			<button type="button" class="deploy-button order-button" onclick={() => orderDialog?.showModal()}>
				{#if !options.packageDetails}<Icon name="plus" size={16} />{/if}
				{options.action}
			</button>
		{/if}
	</header>

	{#if data.hasRows}
		<nav class="server-filters" aria-label={`Filter ${options.items}`}>
			{#each options.filters ?? statusFilters as status (status)}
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
						<th scope="col">{options.addressHeading ?? 'Address'}</th>
						<th scope="col">Package</th>
						<th scope="col">Billing Cycle</th>
						<th scope="col">Status</th>
					</tr>
				</thead>
				<tbody>
					{#each data.rows as row (row.id)}
						{@const specs = options.packageDetails?.[row.package]}
						{@const packageId = `package-${row.id}`}
						<tr>
							<th scope="row">
								<div class="app-name">
									<span class="app-icon"><Icon name={options.icon} /></span>
									<div>
									{#if entryHref}
										<a class="server-id" href={entryHref(row.id, data.demo)}>{row.label}</a>
									{:else}
										<button class="server-id" type="button" title={row.id} onclick={() => showEntry(row)}>{row.label}</button>
									{/if}
										<span class="app-label">{row.description}</span>
									</div>
								</div>
							</th>
							<td>
								<span class="server-badge" class:running={row.state === 'Running' || row.state === 'Online'}
									class:installing={row.state === 'Installing'}
									class:stopped={row.state === 'Stopped' || row.state === 'Offline'}>{row.state}</span>
							</td>
							<td class="server-address">
								{#if row.privateAddress}
									<span class="address-kind">Public</span> {row.address ?? '–'} <span class="address-tag">NAT</span>
									<span class="app-label"><span class="address-kind">Private</span> {row.privateAddress}</span>
								{:else if row.ipv6}
									<span class="address-kind">IPv4</span> {row.address ?? '–'}
									<span class="app-label"><span class="address-kind">IPv6</span> {row.ipv6}</span>
								{:else if row.address && options.addressLabel}
									<span class="address-kind">{options.addressLabel}</span> {row.address}
								{:else}
									{row.address ?? '–'}
								{/if}
							</td>
							<td>
								{#if specs}
									<button class="package-label package-trigger" type="button" popovertarget={packageId}
										aria-label={`${row.package} details for ${row.label}`}>
										{row.package}<Icon name="down" size={13} />
									</button>
									<div class="package-popover" id={packageId} popover="auto" role="region" aria-labelledby={`${packageId}-title`}>
										<h2 id={`${packageId}-title`}>{row.package}</h2>
										<dl>
											{#each specs as spec (spec.label)}
												<div>
													<dt><span class="spec-icon"><Icon name={spec.icon} size={13} /></span>{spec.label}</dt>
													<dd>{spec.value}</dd>
												</div>
											{/each}
										</dl>
									</div>
								{:else}
									<span class="package-label">{row.package}</span>
								{/if}
							</td>
							<td>{row.billingCycle}</td>
							<td><span class="server-badge" class:active={row.status === 'Active'}
								class:terminated={row.status === 'Terminated'}>{row.status}</span></td>
						</tr>
					{:else}
						<tr>
							<td class="no-matches" colspan="6">
								No {data.status.toLowerCase()} {options.items}.
								{#if data.status !== 'All'}<a href={filterHref('All')}>Clear filter</a>{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<CatalogEmptyState heading={options.emptyHeading} description={options.emptyCopy} art={options.art} action={options.action}
			accent={options.emptyAccent} compact={Boolean(options.packageDetails)} onAction={() => orderDialog?.showModal()} />
	{/if}

	{#snippet dialog()}
		<DashboardDialog content={detail} bind:element={detailsDialog} />

		<dialog class="dashboard-dialog order-dialog" class:custom-order={orderContent} bind:this={orderDialog}
			aria-labelledby="order-heading" onclose={() => { if (orderContent) orderSession += 1; onOrderClose?.(); }}
			oncancel={(event) => { if (orderDialog?.querySelector('[aria-busy="true"]')) event.preventDefault(); }}>
			{#if orderContent}
				{#key orderSession}
					{@render orderContent(() => orderDialog?.close(), orderDialog)}
				{/key}
			{:else}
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
			{/if}
		</dialog>
	{/snippet}
</DashboardShell>

<style>
	.platform-header { margin-bottom: 36px; }
	.order-button { width: max-content; max-width: 100%; padding-inline: 24px; font-size: 13px; }
	.platform-header .order-button { min-width: 198px; }
	.order-button:disabled { opacity: .65; cursor: wait; }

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
	.no-matches a { display: inline-block; margin-left: 6px; color: var(--action); text-decoration: underline; }

	.app-name { display: flex; align-items: center; gap: 10px; }
	.app-icon { display: grid; width: 28px; height: 28px; flex: none; place-items: center; border-radius: 7px; background: #ffede3; color: var(--action); }
	.server-id { max-width: 100%; overflow-wrap: anywhere; color: var(--action); font-weight: 650; text-align: left; }
	.server-id:hover { text-decoration: underline; }
	.app-label { display: block; margin-top: 2px; color: var(--muted); font-size: 11px; }
	.server-address { font-family: ui-monospace, 'Cascadia Code', monospace; white-space: nowrap; }
	.address-kind, .address-tag { font: 500 11px/1.4 Inter, 'Segoe UI', sans-serif; }
	.address-kind { color: var(--muted); }
	.address-tag { padding: 1px 5px; border-radius: 4px; background: #ffede3; color: #a93900; }
	.package-label, .server-badge { display: inline-block; border-radius: 999px; white-space: nowrap; font-size: 11px; }
	.package-label { padding: 3px 10px; background: #ffede3; color: #a93900; font-weight: 550; }
	.server-badge { padding: 2px 7px; border: 1px solid #d96122; color: #a63800; background: #fff8f3; }
	.server-badge.running { border-color: #43986b; color: #176845; background: #f1fbf5; }
	.server-badge.stopped { border-color: #de5459; color: #b4232b; background: #fff4f4; }
	.server-badge:is(.active, .installing) { border-color: #6578ec; color: #344bc4; background: #f5f7ff; }
	.server-badge.terminated { border-color: #a5aba5; color: #494f49; background: #f7f8f7; }

	:global(.vm-catalog) .order-button { min-width: 112px; }
	:global(.vm-catalog) .server-filters { margin-bottom: 12px; }
	:global(.vm-catalog) .server-list { box-shadow: none; }
	:global(.vm-catalog) thead th { background: transparent; color: var(--ink); font-weight: 600; }
	:global(.vm-catalog) thead th:nth-child(1) { width: 22%; }
	:global(.vm-catalog) thead th:nth-child(2) { width: 12%; }
	:global(.vm-catalog) thead th:nth-child(3) { width: 16%; }
	:global(.vm-catalog) thead th:nth-child(4) { width: 18%; }
	:global(.vm-catalog) tr > :is(:nth-child(2), :last-child) { text-align: center; }
	:global(.vm-catalog) tbody th, :global(.vm-catalog) td { border-top-color: transparent; }
	:global(.vm-catalog) tbody tr:first-child > * { border-top-color: var(--line); }
	:global(.vm-catalog) .app-icon { border-radius: 50%; }

	.package-trigger { display: inline-flex; align-items: center; gap: 6px; }
	.package-trigger:hover { background: #ffdfcb; }
	.package-popover { width: min(340px, calc(100vw - 28px)); margin: auto; padding: 14px;
		border: 1px solid var(--line); border-radius: 12px; background: #fff; color: var(--ink); box-shadow: 0 12px 28px #25282520; }
	.package-popover h2 { margin-bottom: 12px; font-size: 14px; }
	.package-popover dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
	.package-popover dl > div { position: relative; padding-inline-start: 28px; }
	.package-popover dt { color: var(--muted); font-size: 11px; }
	.package-popover dd { margin: 0; font-weight: 600; }
	.spec-icon { position: absolute; inset-inline-start: 0; top: 50%; transform: translateY(-50%); display: grid;
		width: 22px; height: 22px; place-items: center; border-radius: 50%; background: #ffede3; color: var(--action); }

	@supports (position-area: bottom span-left) {
		.package-popover { inset: auto; margin: 8px 0; position-area: bottom span-left; justify-self: end;
			position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline; }
	}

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
	}

	@media (max-width: 480px) {
		.platform-header .order-button { font-size: 12px; }
		:global(.vm-catalog) .server-filters a { padding-inline: 8px; }
	}
</style>
