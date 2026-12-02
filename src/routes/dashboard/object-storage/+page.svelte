<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import { accountLinks, products, serviceLinks } from '../dashboard-data';
	import StorageOverview from './StorageOverview.svelte';
	import StorageTables from './StorageTables.svelte';
	import StorageConnect from './StorageConnect.svelte';
	import StorageCapacity from './StorageCapacity.svelte';
	import StorageDialog from './StorageDialog.svelte';
	import { bucketLimit, storageHref, storagePath, storageTabs, type StorageDialogRequest } from './storage';
	import type { PageProps } from './$types';
	import '../dashboard.css';
	import './object-storage.css';

	let { data, form }: PageProps = $props();
	let sidebarOpen = $state(false);
	let detailsDialog: HTMLDialogElement | undefined = $state();
	let details = $state({ title: '', copy: '' });
	let storageDialog: ReturnType<typeof StorageDialog>;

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

	function open(request: StorageDialogRequest) {
		void storageDialog.open(request);
	}
</script>

<svelte:head>
	<title>Object Storage | Cloudra</title>
	<meta name="description" content="Manage Cloudra Object Storage buckets, access keys, connection options, and capacity." />
</svelte:head>

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar}>
	{#snippet sidebar()}
		<DashboardSidebar account={data.account} {sidebarOpen} {serviceLinks} {accountLinks}
			onClose={closeSidebar} {showProduct} {showDetails} activeHref={storagePath} />
	{/snippet}

	<div class="object-storage">
		<header class="dashboard-header storage-header">
			<div class="heading-group">
				<button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="dashboard-navigation"
					aria-expanded={sidebarOpen} onclick={() => (sidebarOpen = !sidebarOpen)}>
					<Icon name="menu" size={21} />
				</button>
				<div class="storage-heading">
					<h1>Object Storage</h1>
					<span class="storage-pill active">Active</span>
				</div>
			</div>
			<button class="deploy-button storage-submit" type="button" disabled={data.storage.buckets.length >= bucketLimit}
				onclick={() => open({ intent: 'createBucket' })}>
				<Icon name="plus" /> Create Bucket
			</button>
		</header>

		<StorageOverview storage={data.storage} changeCycle={() => open({ intent: 'changeCycle' })} />

		<nav class="storage-tabs" aria-label="Object Storage sections">
			{#each storageTabs as tab (tab.id)}
				<a href={storageHref(tab.id)} aria-current={data.tab === tab.id ? 'page' : undefined}>{tab.label}</a>
			{/each}
		</nav>

		{#if form?.notice}<p class="storage-notice" role="status">{form.notice}</p>{/if}

		{#if data.tab === 'buckets' || data.tab === 'access-keys'}
			<StorageTables storage={data.storage} showKeys={data.tab === 'access-keys'} {open} />
		{:else if data.tab === 'connect'}
			<StorageConnect />
		{:else}
			<StorageCapacity storage={data.storage} error={form?.capacity ? form.error : undefined} />
		{/if}
	</div>

	{#snippet dialog()}
		<StorageDialog storage={data.storage} bind:this={storageDialog} />
		<DashboardDialog content={details} bind:element={detailsDialog} />
	{/snippet}
</DashboardShell>
