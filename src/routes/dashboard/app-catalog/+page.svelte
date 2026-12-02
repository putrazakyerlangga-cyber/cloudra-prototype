<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import { accountLinks, appCatalogPath, products, serviceLinks } from '../dashboard-data';
	import type { PageProps } from './$types';
	import '../dashboard.css';

	let { data }: PageProps = $props();
	let sidebarOpen = $state(false);
	let detailsDialog: HTMLDialogElement | undefined = $state();
	let details = $state({ title: '', copy: '' });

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

<svelte:head>
	<title>App Catalog | Cloudra</title>
	<meta name="description" content="The Cloudra App Catalog is coming soon." />
</svelte:head>

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar} mainClass="app-catalog-main">
	{#snippet sidebar()}
		<DashboardSidebar account={data.account} {sidebarOpen} {serviceLinks} {accountLinks}
			onClose={closeSidebar} {showProduct} {showDetails} activeHref={appCatalogPath} />
	{/snippet}

	<header class="heading-group">
		<button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="dashboard-navigation"
			aria-expanded={sidebarOpen} onclick={() => (sidebarOpen = !sidebarOpen)}>
			<Icon name="menu" size={21} />
		</button>
		<h1>App Catalog</h1>
	</header>

	<section class="catalog-status" aria-labelledby="catalog-coming-soon">
		<div>
			<img src="/cloudra-app-catalog.png" alt="" width="1254" height="1254" />
			<h2 id="catalog-coming-soon">Something New Is Coming</h2>
			<p>We’re building App Catalog to make it easier to discover and deploy apps from your Cloudra dashboard.</p>
		</div>
	</section>

	{#snippet dialog()}
		<DashboardDialog content={details} bind:element={detailsDialog} />
	{/snippet}
</DashboardShell>

<style>
	:global(.cloudra .app-catalog-main) {
		display: flex;
		flex-direction: column;
		background: linear-gradient(180deg, #fff 55%, #fffaf6 75%, #ffddcc 100%);
	}
	.catalog-status { display: grid; flex: 1; min-height: min(450px, 65svh); place-items: center; padding: 28px 12px; text-align: center; }
	.catalog-status img { display: block; width: clamp(150px, 17vw, 220px); height: auto; margin: 0 auto 8px; }
	.catalog-status h2 { color: #bc4800; font-size: clamp(23px, 2.3vw, 33px); font-weight: 600; letter-spacing: -.035em; }
	.catalog-status p { max-width: 470px; margin: 12px auto 0; color: #424841; font-size: 14px; line-height: 1.55; text-wrap: pretty; }
</style>
