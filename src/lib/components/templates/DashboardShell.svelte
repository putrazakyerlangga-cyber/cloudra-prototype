<script lang="ts">
	import type { Snippet } from 'svelte';

	let { sidebarOpen, onCloseSidebar, sidebar, children, dialog, mainClass = '' }: {
		sidebarOpen: boolean;
		onCloseSidebar: () => void;
		sidebar: Snippet;
		children: Snippet;
		dialog: Snippet;
		mainClass?: string;
	} = $props();
</script>

<div class="cloudra" id="dashboard">
	<a class="skip-link" href="#dashboard-content">Skip to dashboard content</a>
	{#if sidebarOpen}
		<button class="sidebar-overlay" aria-label="Close navigation" onclick={onCloseSidebar}></button>
	{/if}

	{@render sidebar()}

	<main class={`dashboard-main ${mainClass}`} id="dashboard-content">
		{@render children()}
	</main>

	{@render dialog()}
</div>
