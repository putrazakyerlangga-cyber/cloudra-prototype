<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import { accountLinks, products, serviceLinks } from '../dashboard-data';
	import McpClientGuide from './McpClientGuide.svelte';
	import McpTokens from './McpTokens.svelte';
	import { mcpPath } from './mcp';
	import type { PageProps } from './$types';
	import '../dashboard.css';
	import './mcp.css';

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
	<title>MCP | Cloudra</title>
	<meta name="description" content="View Model Context Protocol client setup and manage demo tokens in the Cloudra dashboard." />
</svelte:head>

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar}>
	{#snippet sidebar()}
		<DashboardSidebar account={data.account} {sidebarOpen} {serviceLinks} {accountLinks}
			onClose={closeSidebar} {showProduct} {showDetails} activeHref={mcpPath} />
	{/snippet}

	<header class="mcp-header">
		<div class="heading-group">
			<button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="dashboard-navigation"
				aria-expanded={sidebarOpen} onclick={() => (sidebarOpen = !sidebarOpen)}>
				<Icon name="menu" size={21} />
			</button>
			<h1>MCP</h1>
		</div>
		<p>Set up an AI client such as Claude, Cursor, or VS Code for Cloudra through the Model Context Protocol (MCP). This preview shows how connection settings and token permissions work.</p>
	</header>

	<div class="mcp-layout">
		<McpClientGuide />
		<div class="mcp-account">
			<section aria-labelledby="mcp-apps-heading">
				<h2 id="mcp-apps-heading">Connected apps</h2>
				<p class="mcp-description">Apps you authorized with your Cloudra account.</p>
				<div class="mcp-card mcp-empty">
					<span class="mcp-icon"><Icon name="plug" size={19} /></span>
					<p>No connected apps yet. This preview shows where authorized apps would appear.</p>
				</div>
			</section>
			<McpTokens tokens={data.tokens} requestId={data.requestId} />
		</div>
	</div>

	{#snippet dialog()}
		<DashboardDialog content={details} bind:element={detailsDialog} />
	{/snippet}
</DashboardShell>
