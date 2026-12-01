<script lang="ts">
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
	import { getCreditAccount } from './credit-account';
	import { accountLinks, announcements, attention, costs, products, recent, serviceLinks, topUps } from './dashboard-data';
	import './dashboard.css';

	const { state: credit, buy } = getCreditAccount();

	let sidebarOpen = $state(false);
	let dialogElement: HTMLDialogElement | undefined = $state();
	let dialogContent = $state({ title: '', copy: '' });
	let deployMenu: HTMLDetailsElement | undefined = $state();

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

	function showProductCard(name: string, count: number) {
		if (count === 0) {
			showDetails('Create bucket', 'Bucket creation is unavailable in this dashboard preview.');
			return;
		}
		showProduct(name);
	}
</script>

<svelte:head>
	<title>Dashboard | Cloudra</title>
	<meta name="description" content="Cloudra dashboard for your services, credit and monthly costs." />
</svelte:head>

<DashboardTemplate {sidebarOpen} onCloseSidebar={closeSidebar}>
	{#snippet sidebar()}
		<DashboardSidebar {sidebarOpen} {serviceLinks} {accountLinks} onClose={closeSidebar} {showProduct} {showDetails} />
	{/snippet}

	{#snippet header()}
		<DashboardHeader
			{sidebarOpen}
			{products}
			toggleSidebar={() => (sidebarOpen = !sidebarOpen)}
			onDeploy={(name) => showDetails(`Deploy ${name}`, 'Deployment is unavailable in this dashboard preview.')}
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
