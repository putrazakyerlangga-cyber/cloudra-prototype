<script lang="ts">
	import type { Snippet } from 'svelte';

	let { sidebarOpen, onCloseSidebar, sidebar, children, dialog }: {
		sidebarOpen: boolean;
		onCloseSidebar: () => void;
		sidebar: Snippet;
		children: Snippet;
		dialog: Snippet;
	} = $props();
</script>

<div class="cloudra" id="dashboard">
	<a class="skip-link" href="#dashboard-content">Skip to dashboard content</a>
	{#if sidebarOpen}
		<button class="sidebar-overlay" aria-label="Close navigation" onclick={onCloseSidebar}></button>
	{/if}

	{@render sidebar()}

	<main class="dashboard-main" id="dashboard-content">
		{@render children()}
	</main>

	{@render dialog()}
</div>
