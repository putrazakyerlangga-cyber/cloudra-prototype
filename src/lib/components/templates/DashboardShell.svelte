<script module lang="ts">
	import { createContext } from 'svelte';

	const [getDashboardLoading, setDashboardLoading] = createContext<() => boolean>();
	export { setDashboardLoading };
</script>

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
	const isLoading = getDashboardLoading();
	const loading = $derived(isLoading());
</script>

<div class="cloudra" id="dashboard">
	<a class="skip-link" href="#dashboard-content">Skip to dashboard content</a>
	{#if sidebarOpen}
		<button class="sidebar-overlay" aria-label="Close navigation" onclick={onCloseSidebar}></button>
	{/if}

	{@render sidebar()}

	<span class="sr-only" role="status">{loading ? 'Loading dashboard…' : ''}</span>
	<main class={`dashboard-main ${mainClass}`} id="dashboard-content" aria-busy={loading}>
		{#if loading}
			<div class="dashboard-skeleton" aria-hidden="true">
				<div class="dashboard-header skeleton-header"><span></span><span></span></div>
				<div class="skeleton-grid">
					{#each [1, 2, 3] as card (card)}
						<div class="skeleton-card"><span></span><span></span><span></span></div>
					{/each}
				</div>
			</div>
		{/if}
		<div class="dashboard-content" hidden={loading}>{@render children()}</div>
	</main>

	{@render dialog()}
</div>

<style>
	.dashboard-content:not([hidden]) { display: contents; }
	.skeleton-header span, .skeleton-card span {
		display: block;
		height: 12px;
		border-radius: 5px;
		background: #e1e5e1;
		animation: dashboard-pulse 1.4s ease-in-out infinite;
	}
	.skeleton-header span { width: min(48%, 220px); height: 36px; }
	.skeleton-header span + span { width: min(28%, 112px); }
	.skeleton-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
	.skeleton-card { display: grid; gap: 12px; padding: 20px; border: 1px solid var(--line); border-radius: 8px; }
	.skeleton-card span:first-child { width: 52%; height: 16px; }
	.skeleton-card span:last-child { width: 72%; }
	@keyframes dashboard-pulse { 50% { opacity: .65; } }
	@media (max-width: 700px) { .skeleton-grid { grid-template-columns: 1fr; } }
	@media (prefers-reduced-motion: reduce) { .skeleton-header span, .skeleton-card span { animation: none; } }
</style>
