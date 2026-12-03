<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import AnnouncementsPanel from '#lib/components/organisms/AnnouncementsPanel.svelte';
	import AttentionPanel from '#lib/components/organisms/AttentionPanel.svelte';
	import CreditPanel from '#lib/components/organisms/CreditPanel.svelte';
	import DashboardHeader from '#lib/components/organisms/DashboardHeader.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import MonthlyCostPanel from '#lib/components/organisms/MonthlyCostPanel.svelte';
	import ProductsPanel from '#lib/components/organisms/ProductsPanel.svelte';
	import RecentServicesPanel from '#lib/components/organisms/RecentServicesPanel.svelte';
	import DashboardTemplate from '#lib/components/templates/DashboardTemplate.svelte';
	import type { PageProps } from './$types';
	import { getCreditAccount } from './credit-account';
	import { bareMetal } from './bare-metal/servers';
	import { accountLinks, announcements, attention, costs, products as baseProducts, recent, serviceLinks, topUps } from './dashboard-data';
	import { managedApp } from './managed-app/apps';
	import { storagePath } from './object-storage/storage';
	import { vpsNat } from './vps-nat/instances';
	import { vpsWindows } from './vps-windows/instances';
	import './dashboard.css';

	const productRoutes = new Map<string, { catalog: string; deploy: string }>([
		[vpsNat.title, { catalog: vpsNat.path, deploy: `${vpsNat.path}?create=1` }],
		[vpsWindows.title, { catalog: vpsWindows.path, deploy: `${vpsWindows.path}?create=1` }],
		[managedApp.title, { catalog: managedApp.path, deploy: `${managedApp.path}?create=1` }],
		[bareMetal.title, { catalog: bareMetal.path, deploy: `${bareMetal.path}?create=1` }],
		['Object Storage', { catalog: storagePath, deploy: storagePath }]
	]);
	let { data }: PageProps = $props();
	const { state: credit, buy } = getCreditAccount();
	const products = $derived(baseProducts.map((item) => {
		if (item.name === 'Object Storage') return { ...item, count: data.bucketCount };
		if (item.name === vpsNat.title) return { ...item, count: data.natCount };
		if (item.name === vpsWindows.title) return { ...item, count: data.windowsCount };
		if (item.name === managedApp.title) return { ...item, count: data.managedAppCount };
		if (item.name === bareMetal.title) return { ...item, count: data.bareMetalCount };
		return item;
	}));

	let sidebarOpen = $state(false);
	let dialogElement: HTMLDialogElement | undefined = $state();
	let dialogContent = $state({ title: '', copy: '' });
	let deployMenu: HTMLDetailsElement | undefined = $state();

	onMount(() => {
		if (new URL(window.location.href).searchParams.get('panel') === 'helpdesk') {
			showDetails('Helpdesk', 'Helpdesk is available in the Cloudra portal.');
		}
	});

	function closeSidebar() {
		sidebarOpen = false;
	}

	function showDetails(title: string, copy: string) {
		dialogContent = { title, copy };
		closeSidebar();
		if (deployMenu) deployMenu.open = false;
		dialogElement?.showModal();
	}

	function showProduct(name: string) {
		const product = products.find((entry) => entry.name === name);
		showDetails(name, product ? `${product.count} ${product.count === 1 ? 'service' : 'services'}` : 'Service details are available in the Cloudra portal.');
	}

	function showProductCard(name: string) {
		const route = productRoutes.get(name);
		if (route) {
			void goto(route.catalog);
			return;
		}
		showProduct(name);
	}

	function deploy(name: string) {
		const route = productRoutes.get(name);
		if (route) {
			if (deployMenu) deployMenu.open = false;
			void goto(route.deploy);
			return;
		}
		showDetails(`Deploy ${name}`, 'Deployment is unavailable in this dashboard preview.');
	}
</script>

<svelte:head>
	<title>Dashboard | Cloudra</title>
	<meta name="description" content="Cloudra dashboard for your services, credit and monthly costs." />
</svelte:head>

<DashboardTemplate {sidebarOpen} onCloseSidebar={closeSidebar}>
	{#snippet sidebar()}
		<DashboardSidebar account={data.account} {sidebarOpen} {serviceLinks} {accountLinks} onClose={closeSidebar} {showProduct} {showDetails} />
	{/snippet}

	{#snippet header()}
		<DashboardHeader
			firstName={data.account.name.split(/\s+/)[0]}
			{sidebarOpen}
			{products}
			toggleSidebar={() => (sidebarOpen = !sidebarOpen)}
			onDeploy={deploy}
			bind:deployMenu
		/>
	{/snippet}

	{#snippet primary()}
		<CreditPanel balance={$credit.balance} lastTopUp={$credit.lastTopUp} {topUps} onPurchase={buy} />
		<ProductsPanel {products} onSelect={showProductCard} />
		<RecentServicesPanel {recent} {showDetails} />
	{/snippet}

	{#snippet secondary()}
		<AttentionPanel {attention} {showDetails} />
		<MonthlyCostPanel {costs} />
		<AnnouncementsPanel {announcements} />
	{/snippet}

	{#snippet dialog()}
		<DashboardDialog content={dialogContent} bind:element={dialogElement} />
	{/snippet}
</DashboardTemplate>
