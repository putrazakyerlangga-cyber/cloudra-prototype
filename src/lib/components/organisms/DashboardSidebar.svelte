<script lang="ts">
	import Icon, { type IconName } from '#lib/components/atoms/Icon.svelte';
	import CloudraMark from '#lib/components/atoms/CloudraMark.svelte';
	import ProfileSettings from './ProfileSettings.svelte';

	type NavItem = { name: string; icon: IconName; href?: string; badge?: string };

	let { account, sidebarOpen, serviceLinks, accountLinks, onClose, showProduct, showDetails, activeHref = '/dashboard' }: {
		account: { name: string; email: string };
		sidebarOpen: boolean;
		serviceLinks: readonly NavItem[];
		accountLinks: readonly NavItem[];
		onClose: () => void;
		showProduct: (name: string) => void;
		showDetails: (title: string, copy: string) => void;
		activeHref?: string;
	} = $props();
	let settings: ReturnType<typeof ProfileSettings>;
	let profileMenu: HTMLDetailsElement;
	let profileTrigger: HTMLElement;

	function openSettings() {
		profileMenu.open = false;
		profileTrigger.focus();
		settings.open();
	}

	function closeOnOutsideClick(event: PointerEvent) {
		if (profileMenu?.open && event.target instanceof Node && !profileMenu.contains(event.target)) {
			profileMenu.open = false;
		}
	}

	function closeOnEscape(event: KeyboardEvent) {
		if (event.key === 'Escape' && profileMenu?.open) {
			event.preventDefault();
			profileMenu.open = false;
			profileTrigger.focus();
		}
	}
</script>

<svelte:window onpointerdown={closeOnOutsideClick} onkeydown={closeOnEscape} />

<aside class:sidebar-open={sidebarOpen} class="sidebar" id="dashboard-navigation" aria-label="Dashboard navigation">
	<a class="brand" href="/dashboard" aria-label="Cloudra home">
		<CloudraMark /><span>cloudra</span>
	</a>

	<nav aria-label="Main navigation">
		<a class="nav-item" class:current={activeHref === '/dashboard'} href="/dashboard" aria-current={activeHref === '/dashboard' ? 'page' : undefined}><Icon name="home" />Home</a>
		<h2 class="nav-label">Services</h2>
		{#each serviceLinks as item (item.name)}
			{#if item.href}
				{@render navLink(item, item.href)}
			{:else}
				<button class="nav-item" onclick={() => showProduct(item.name)}>
					{@render navContents(item)}
				</button>
			{/if}
		{/each}
		<h2 class="nav-label">Account</h2>
		{#each accountLinks as item (item.name)}
			{#if item.href}
				{@render navLink(item, item.href)}
			{:else}
				<button class="nav-item" onclick={() => showDetails(item.name, `${item.name} is available in the Cloudra portal.`)}>
					{@render navContents(item)}
				</button>
			{/if}
		{/each}
	</nav>

	<div class="profile">
		<details class="profile-menu" bind:this={profileMenu}>
			<summary class="profile-summary" aria-label="Open profile menu" bind:this={profileTrigger}>
				<span class="avatar" aria-hidden="true"></span>
				<span class="profile-name"><strong>{account.name}</strong><small>{account.email}</small></span>
				<span class="profile-chevron"><Icon name="up" size={15} /></span>
			</summary>
			<div class="profile-popover">
				<button type="button" aria-haspopup="dialog" onclick={openSettings}><Icon name="settings" /> Settings</button>
				<form method="POST" action="/logout">
					<button class="profile-sign-out" type="submit"><Icon name="logout" /> Sign out</button>
				</form>
			</div>
		</details>
	</div>
</aside>

<ProfileSettings {account} bind:this={settings} />

{#snippet navLink(item: NavItem, href: string)}
	<a class="nav-item" class:current={activeHref === href} {href} aria-current={activeHref === href ? 'page' : undefined} onclick={onClose}>
		{@render navContents(item)}
	</a>
{/snippet}

{#snippet navContents(item: NavItem)}
	<Icon name={item.icon} /><span class="nav-text">{item.name}</span>
	{#if item.badge}<span class="nav-badge">{item.badge}</span>{/if}
{/snippet}
