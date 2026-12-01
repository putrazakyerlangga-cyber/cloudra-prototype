<script lang="ts">
	import type { Snippet } from 'svelte';
	import DashboardShell from './DashboardShell.svelte';

	let { sidebarOpen, onCloseSidebar, sidebar, header, primary, secondary, dialog }: {
		sidebarOpen: boolean;
		onCloseSidebar: () => void;
		sidebar: Snippet;
		header: Snippet;
		primary: Snippet;
		secondary: Snippet;
		dialog: Snippet;
	} = $props();
</script>

<DashboardShell {sidebarOpen} {onCloseSidebar} {sidebar} {dialog}>
	{@render header()}

	<div class="dashboard-grid">
		<div class="dashboard-column primary-column">
			{@render primary()}
		</div>

		<div class="dashboard-column secondary-column">
			{@render secondary()}
		</div>
	</div>
</DashboardShell>
