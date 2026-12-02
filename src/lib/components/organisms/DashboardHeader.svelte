<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DeployMenu from '#lib/components/molecules/DeployMenu.svelte';

	let { firstName, sidebarOpen, products, toggleSidebar, onDeploy, deployMenu = $bindable() }: {
		firstName: string;
		sidebarOpen: boolean;
		products: readonly { name: string }[];
		toggleSidebar: () => void;
		onDeploy: (name: string) => void;
		deployMenu?: HTMLDetailsElement;
	} = $props();
</script>

<header class="dashboard-header">
	<div class="heading-group">
		<button class="mobile-menu" aria-label="Open navigation" aria-controls="dashboard-navigation" aria-expanded={sidebarOpen} onclick={toggleSidebar}><Icon name="menu" size={21} /></button>
		<h1>Welcome back, {firstName}</h1>
	</div>
	<DeployMenu {products} {onDeploy} bind:element={deployMenu} />
</header>
