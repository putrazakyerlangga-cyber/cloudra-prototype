<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import BuyCreditDialog from '#lib/components/organisms/BuyCreditDialog.svelte';
	import CreditBalanceCard from '#lib/components/organisms/CreditBalanceCard.svelte';
	import CreditHistory from '#lib/components/organisms/CreditHistory.svelte';
	import CreditPurchasePanel from '#lib/components/organisms/CreditPurchasePanel.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import type { PageProps } from './$types';
	import { getCreditAccount } from '../credit-account';
	import { accountLinks, creditTopUps, products, serviceLinks } from '../dashboard-data';
	import '../dashboard.css';

	let { data }: PageProps = $props();
	const { state: credit, buy } = getCreditAccount();

	let sidebarOpen = $state(false);
	let dialogElement: HTMLDialogElement | undefined = $state();
	let detail = $state({ title: '', copy: '' });
	let buyCreditDialog: ReturnType<typeof BuyCreditDialog>;

	function closeSidebar() {
		sidebarOpen = false;
	}

	function showDetails(title: string, copy: string) {
		detail = { title, copy };
		closeSidebar();
		dialogElement?.showModal();
	}

	function showProduct(name: string) {
		const product = products.find((entry) => entry.name === name);
		showDetails(name, product ? `${product.count} ${product.count === 1 ? 'service' : 'services'}` : 'Service details are available in the Cloudra portal.');
	}
</script>

<svelte:head>
	<title>Cloudra Credit | Cloudra</title>
	<meta name="description" content="View your Cloudra Credit balance, buy credit and review your transaction history." />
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
			activeHref="/dashboard/cloudra-credit"
		/>
	{/snippet}

	<header class="credit-intro">
		<div class="heading-group">
			<button
				class="mobile-menu"
				type="button"
				aria-label="Open navigation"
				aria-controls="dashboard-navigation"
				aria-expanded={sidebarOpen}
				onclick={() => (sidebarOpen = !sidebarOpen)}
			><Icon name="menu" size={21} /></button>
			<h1>Cloudra Credit</h1>
		</div>
		<p>Buy credit and use it to pay for any Cloudra product. Cloudra Credit can only be spent on Cloudra. It cannot be cashed out, refunded to a bank account or moved to another account.</p>
	</header>

	<div class="credit-page-grid">
		<CreditBalanceCard balance={$credit.balance} />
		<CreditPurchasePanel topUps={creditTopUps} onBuy={(amount) => buyCreditDialog.open(amount)} />
	</div>

	<CreditHistory entries={$credit.history} />

	{#snippet dialog()}
		<BuyCreditDialog balance={$credit.balance} topUps={creditTopUps} onPurchase={buy} bind:this={buyCreditDialog} />
		<DashboardDialog content={detail} bind:element={dialogElement} />
	{/snippet}
</DashboardShell>

<style>
	.credit-intro { margin-bottom: 32px; }
	.credit-intro p { max-width: 740px; margin-top: 14px; color: var(--muted); line-height: 1.5; }
	.credit-page-grid { display: grid; grid-template-columns: minmax(0, 1.53fr) minmax(290px, 1fr); gap: 16px; }

	@media (max-width: 920px) {
		.credit-page-grid { grid-template-columns: minmax(0, 1fr); }
	}

	@media (max-width: 760px) {
		.credit-intro { margin-bottom: 24px; }
	}
</style>
