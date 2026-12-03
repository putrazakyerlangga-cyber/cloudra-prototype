<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import { accountLinks, products, serviceLinks } from './dashboard-data';
	import type { LayoutData } from './$types';
	import './dashboard.css';

	let sidebarOpen = $state(false);
	let detailDialog: HTMLDialogElement | undefined = $state();
	let detail = $state({ title: '', copy: '' });
	const account: LayoutData['account'] = $derived(page.data.account);
	const notFound = $derived(page.status === 404);
	const canRetry = $derived(page.status >= 500);
	const title = $derived(notFound ? 'Page Not Found' : 'Could Not Load This Page');
	const activeHref = $derived(serviceLinks.find(({ href }) =>
		href && (page.url.pathname === href || page.url.pathname.startsWith(`${href}/`)))?.href ?? '');

	function closeSidebar() { sidebarOpen = false; }
	function showDetails(title: string, copy: string) {
		detail = { title, copy };
		closeSidebar();
		detailDialog?.showModal();
	}
	function showProduct(name: string) {
		const product = products.find((item) => item.name === name);
		showDetails(name, product ? `${product.count} ${product.count === 1 ? 'service' : 'services'}` : 'Service details are available in the Cloudra portal.');
	}
</script>

<svelte:head>
	<title>{page.status} · {title} | Cloudra</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar}>
	{#snippet sidebar()}
		<DashboardSidebar {account} {sidebarOpen} {serviceLinks} {accountLinks}
			onClose={closeSidebar} {showProduct} {showDetails} {activeHref} />
	{/snippet}
	<header class="error-header">
		<button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="dashboard-navigation"
			aria-expanded={sidebarOpen} onclick={() => (sidebarOpen = !sidebarOpen)}><Icon name="menu" size={21} /></button>
	</header>
	<section class="dashboard-error" aria-labelledby="dashboard-error-title">
		<span class="error-icon" aria-hidden="true"><Icon name="warning" size={26} /></span>
		<h1 id="dashboard-error-title">{title}</h1>
		<p>
			{#if notFound}{page.error?.message ?? 'This dashboard page could not be found.'}
			{:else if canRetry}Try loading this page again.
			{:else}Return to the dashboard to continue.{/if}
		</p>
		<div class="error-actions">
			{#if canRetry}
				<a class="deploy-button" href={page.url.href} data-sveltekit-reload>Try again</a>
			{/if}
			<a class="error-home" href="/dashboard">Back to Dashboard</a>
		</div>
	</section>
	{#snippet dialog()}
		<DashboardDialog content={detail} bind:element={detailDialog} />
	{/snippet}
</DashboardShell>

<style>
	.error-header { display: none; }
	.dashboard-error {
		display: grid;
		min-height: 300px;
		justify-items: center;
		align-content: center;
		gap: 12px;
		padding: 26px 18px;
		border: 1px solid var(--line);
		border-radius: 12px;
		text-align: center;
	}
	.error-icon { display: grid; width: 52px; height: 52px; place-items: center; border-radius: 50%; background: #fff0e6; color: var(--action); }
	.dashboard-error h1 { font-size: clamp(24px, 3vw, 36px); }
	.dashboard-error p { color: var(--muted); }
	.error-actions { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 12px; margin-top: 4px; }
	.error-home { padding: 8px 12px; color: var(--action); text-decoration: underline; }
	@media (max-width: 760px) { .error-header { display: block; margin-bottom: 12px; } }
</style>
