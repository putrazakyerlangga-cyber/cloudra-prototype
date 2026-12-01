<script lang="ts">
	import Icon, { type IconName } from '#lib/components/atoms/Icon.svelte';
	import CloudraMark from '#lib/components/atoms/CloudraMark.svelte';

	type NavItem = { name: string; icon: IconName; href?: string; badge?: string };

	let { sidebarOpen, serviceLinks, accountLinks, onClose, showProduct, showDetails, activeHref = '/dashboard' }: {
		sidebarOpen: boolean;
		serviceLinks: readonly NavItem[];
		accountLinks: readonly NavItem[];
		onClose: () => void;
		showProduct: (name: string) => void;
		showDetails: (title: string, copy: string) => void;
		activeHref?: string;
	} = $props();
</script>

<aside class:sidebar-open={sidebarOpen} class="sidebar" id="dashboard-navigation" aria-label="Dashboard navigation">
	<a class="brand" href="/dashboard" aria-label="Cloudra home">
		<CloudraMark /><span>cloudra</span>
	</a>

	<nav aria-label="Main navigation">
		<a class="nav-item" class:current={activeHref === '/dashboard'} href="/dashboard" aria-current={activeHref === '/dashboard' ? 'page' : undefined}><Icon name="home" />Home</a>
		<h2 class="nav-label">Services</h2>
		{#each serviceLinks as item (item.name)}
			<button class="nav-item" onclick={() => showProduct(item.name)}>
				<Icon name={item.icon} /><span class="nav-text">{item.name}</span>
				{#if item.badge}<span class="nav-badge">{item.badge}</span>{/if}
			</button>
		{/each}
		<h2 class="nav-label">Account</h2>
		{#each accountLinks as item (item.name)}
			{#if item.href}
				<a class="nav-item" class:current={activeHref === item.href} href={item.href} aria-current={activeHref === item.href ? 'page' : undefined} onclick={onClose}>
					<Icon name={item.icon} /><span class="nav-text">{item.name}</span>
					{#if item.badge}<span class="nav-badge">{item.badge}</span>{/if}
				</a>
			{:else}
				<button class="nav-item" onclick={() => showDetails(item.name, `${item.name} is available in the Cloudra portal.`)}>
					<Icon name={item.icon} /><span class="nav-text">{item.name}</span>
				</button>
			{/if}
		{/each}
	</nav>

	<details class="profile">
		<summary class="profile-summary">
			<span class="avatar" aria-hidden="true"></span>
			<span class="profile-name"><strong>Fazza Riandy</strong><small>fazza@gaswebuild</small></span>
			<Icon name="up" size={15} />
		</summary>
		<div class="profile-popover"><strong>Fazza Riandy</strong><span>fazza@gaswebuild</span></div>
	</details>
</aside>
