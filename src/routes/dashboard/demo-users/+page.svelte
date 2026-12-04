<script lang="ts">
	import { browser } from '$app/env';
	import { createQuery } from '@tanstack/svelte-query';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import { fetchDemoUsers, type DemoUser } from '#lib/demo-users.js';
	import { accountLinks, demoUsersPath, products, serviceLinks } from '../dashboard-data';
	import type { PageProps } from './$types';
	import '../dashboard.css';

	let { data }: PageProps = $props();
	let sidebarOpen = $state(false);
	let detailsDialog: HTMLDialogElement | undefined = $state();
	let details = $state({ title: '', copy: '' });

	const endpoint = '/api/demo-users';
	const users = createQuery(() => ({
		queryKey: ['demo-users'],
		enabled: browser,
		staleTime: 60_000,
		retry: 1,
		queryFn: async ({ signal }) => {
			try {
				return { rows: await fetchDemoUsers(fetch, signal), snapshot: false };
			} catch {
				signal.throwIfAborted();
				const response = await fetch(endpoint, { signal });
				if (!response.ok) throw new Error('Could not load demo users. Try again.');
				const rows: DemoUser[] = await response.json();
				return { rows, snapshot: response.headers.get('x-demo-users-source') === 'snapshot' };
			}
		}
	}));

	function closeSidebar() {
		sidebarOpen = false;
	}

	function showDetails(title: string, copy: string) {
		details = { title, copy };
		closeSidebar();
		detailsDialog?.showModal();
	}

	function showProduct(name: string) {
		const product = products.find((item) => item.name === name);
		showDetails(name, product ? `${product.count} ${product.count === 1 ? 'service' : 'services'}` : 'Service details are available in the Cloudra portal.');
	}
</script>

<svelte:head><title>Demo Users | Cloudra</title></svelte:head>

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar}>
	{#snippet sidebar()}
		<DashboardSidebar account={data.account} {sidebarOpen} {serviceLinks} {accountLinks}
			onClose={closeSidebar} {showProduct} {showDetails} activeHref={demoUsersPath} />
	{/snippet}

	<header class="dashboard-header">
		<div class="heading-group">
			<button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="dashboard-navigation"
				aria-expanded={sidebarOpen} onclick={() => (sidebarOpen = !sidebarOpen)}><Icon name="menu" size={21} /></button>
			<h1>Demo Users</h1>
		</div>
	</header>

	<section class="panel" aria-labelledby="demo-users-heading">
		<div class="panel-title">
			<div>
				<h2 id="demo-users-heading">Fake Store API</h2>
				<p>Sample user records for testing.</p>
			</div>
			<div class="actions">
				<a class="text-action" href={endpoint} target="_blank" rel="noopener">View JSON <Icon name="external" size={14} /></a>
				<button class="text-action" type="button" disabled={users.isFetching} onclick={() => void users.refetch()}>
					<Icon name="refresh" size={15} /> {users.isError ? 'Retry' : 'Refresh'}
				</button>
			</div>
		</div>

		{#if users.isError}
			<p class="status error" role="alert">{users.error.message}</p>
		{:else if users.isPending}
			<p class="status" role="status">Loading demo users…</p>
		{:else if users.data?.rows.length === 0}
			<p class="status" role="status">No demo users found.</p>
		{/if}
		{#if users.data?.snapshot}
			<p class="status" role="status">Showing a saved copy. Live data is temporarily unavailable.</p>
		{/if}

		{#if users.data?.rows.length}
			<div class="table-wrap">
				<table aria-label="Demo users">
					<thead><tr><th scope="col">Name</th><th scope="col">Username</th><th scope="col">Email</th></tr></thead>
					<tbody>
						{#each users.data.rows as user (user.id)}
							<tr><th scope="row">{user.name}</th><td>{user.username}</td><td>{user.email}</td></tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>

	{#snippet dialog()}
		<DashboardDialog content={details} bind:element={detailsDialog} />
	{/snippet}
</DashboardShell>

<style>
	.panel-title { flex-wrap: wrap; }
	h2 { margin: 0; font-size: 18px; font-weight: 650; }
	p { margin: 4px 0 0; color: var(--muted); }
	.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
	.text-action { display: inline-flex; align-items: center; gap: 5px; min-height: 32px; }
	.text-action:disabled { opacity: .55; }
	.status { margin-top: 20px; }
	.error { color: #a62517; }
	.table-wrap { margin-top: 18px; overflow-x: auto; }
	table { width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; }
	th, td { padding: 12px; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
	thead { background: #f5f7f5; }
	th { font-weight: 650; }
</style>
