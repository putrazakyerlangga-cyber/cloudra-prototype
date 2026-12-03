<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { tick } from 'svelte';
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import CatalogEmptyState from '../CatalogEmptyState.svelte';
	import { accountLinks, keystorePath, products, serviceLinks } from '../dashboard-data';
	import { sshKeyHelp, sshKeyNamePattern, type StoredSshKey } from '../vm-checkout';
	import { vmDate } from '../vm-detail';
	import type { PageProps } from './$types';
	import '../dashboard.css';

	let { data, form }: PageProps = $props();
	let sidebarOpen = $state(false);
	let detailDialog: HTMLDialogElement | undefined = $state();
	let keyDialog: HTMLDialogElement | undefined = $state();
	let detail = $state({ title: '', copy: '' });
	let action = $state<'add' | 'remove' | null>(null);
	let selected = $state<StoredSshKey>();
	let submitting = $state(false);
	let actionError = $state('');
	let keyName = $state('');
	let publicKey = $state('');
	const canAdd = $derived(sshKeyNamePattern.test(keyName.trim()) && Boolean(publicKey.trim()));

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
	async function openKeyDialog(mode: 'add' | 'remove', key?: StoredSshKey) {
		if (keyDialog?.open) return;
		action = mode;
		selected = key;
		actionError = '';
		keyName = '';
		publicKey = '';
		await tick();
		if (!keyDialog?.open) keyDialog?.showModal();
	}
	function closeKeyDialog() {
		if (keyDialog?.open) return;
		action = null;
		selected = undefined;
		keyName = '';
		publicKey = '';
	}
	const submit: SubmitFunction<Record<string, never>, { error: string }> = ({ cancel }) => {
		if (submitting || (action === 'add' && !canAdd)) return cancel();
		submitting = true;
		actionError = '';
		return async ({ result, update }) => {
			try {
				if (result.type === 'failure') {
					actionError = result.data?.error ?? 'Could not save the change. Try again.';
					return;
				}
				if (result.type === 'error') {
					actionError = action === 'add' ? 'Could not add the SSH key. Try again.' : 'Could not remove the SSH key. Try again.';
					return;
				}
				if (result.type === 'redirect') keyDialog?.close();
				await update();
			} finally {
				submitting = false;
			}
		};
	};
</script>

<svelte:head><title>Keystore | Cloudra</title></svelte:head>

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar}>
	{#snippet sidebar()}
		<DashboardSidebar account={data.account} {sidebarOpen} {serviceLinks} {accountLinks} onClose={closeSidebar}
			{showProduct} {showDetails} activeHref={keystorePath} />
	{/snippet}
	<header class="dashboard-header key-header">
		<div class="heading-group">
			<button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="dashboard-navigation"
				aria-expanded={sidebarOpen} onclick={() => (sidebarOpen = !sidebarOpen)}><Icon name="menu" size={21} /></button>
			<h1>Keystore</h1>
		</div>
		{#if data.keys.length}<button type="button" class="deploy-button key-add" onclick={() => openKeyDialog('add')}>Add Key</button>{/if}
	</header>
	{#if form?.error && !action}<p class="key-error" role="alert">{form.error}</p>{/if}

	{#if data.keys.length}
		<div class="key-grid">
			{#each data.keys as key (key.id)}
				<article class="key-card" aria-label={key.name}>
					<header>
						<div class="key-info">
							<span class="key-icon"><Icon name="key" size={15} /></span>
							<div>
								<h2>{key.name}</h2>
								{#if key.createdAt !== null}<time datetime={new Date(key.createdAt).toISOString()}>Created at {vmDate(key.createdAt)}</time>{/if}
							</div>
						</div>
						<div class="key-actions">
							<CopyButton value={key.publicKey} label={`Copy ${key.name}`} showText />
							<button type="button" class="key-remove" aria-label={`Remove ${key.name}`} title={data.demo ? 'Sample SSH key' : 'Remove key'}
								disabled={data.demo} onclick={() => openKeyDialog('remove', key)}><Icon name="trash" size={14} /></button>
						</div>
					</header>
					<p>SSH Key</p>
					<code>{key.publicKey}</code>
				</article>
			{/each}
		</div>
	{:else}
		<CatalogEmptyState heading="Add Your Key" description="Store public SSH keys to use when creating virtual machines."
			art="/cloudra-keystore.png" action="Add Key" accent onAction={() => openKeyDialog('add')} />
	{/if}

	{#snippet dialog()}
		<DashboardDialog content={detail} bind:element={detailDialog} />
		<dialog class="dashboard-dialog key-dialog" class:key-create={action === 'add'} bind:this={keyDialog} aria-labelledby="keystore-dialog-title"
			onclose={closeKeyDialog} oncancel={(event) => { if (submitting) event.preventDefault(); }}>
			{#if action}
				{#if action === 'add'}
					<aside class="key-create-sidebar">
						<h2 id="keystore-dialog-title">Add SSH Key</h2>
						<p>Give the key a name you’ll recognize when setting up a virtual machine.</p>
						<img src="/cloudra-add-ssh-key.png" alt="" width="256" height="256" />
					</aside>
				{/if}
				<div class="key-dialog-content">
					<div class="panel-title">
						{#if action === 'add'}
							<div>
								<h3>Key Information</h3>
								<p id="keystore-key-help">{sshKeyHelp}</p>
							</div>
						{:else}
							<h2 id="keystore-dialog-title">Remove SSH Key</h2>
						{/if}
						<button type="button" class="dialog-close" aria-label="Close" disabled={submitting} onclick={() => keyDialog?.close()}><Icon name="close" size={20} /></button>
					</div>
					<form class="key-form" method="POST" use:enhance={submit} aria-busy={submitting}>
						<input type="hidden" name="intent" value={action} />
						{#if action === 'add'}
							<label class="key-entry">
								<span class:sr-only={!keyName}>Key name</span>
								<input name="keyName" bind:value={keyName} readonly={submitting} autocomplete="off" required maxlength="64" placeholder="Key name" />
							</label>
							<label class="key-entry">
								<span class:sr-only={!publicKey}>Public key</span>
								<textarea name="publicKey" bind:value={publicKey} readonly={submitting} rows="5" required maxlength="8192" spellcheck={false}
									placeholder="Public key" aria-describedby="keystore-key-help"></textarea>
							</label>
						{:else if selected}
							<input type="hidden" name="keyId" value={selected.id} />
							<p>Remove <strong>{selected.name}</strong> from your Keystore? It will be removed from the SSH key choices and demo checkout records.</p>
						{/if}
						{#if actionError}<p class="key-error" role="alert">{actionError}</p>{/if}
						<div class="key-form-actions">
							<button type="button" class="key-cancel" disabled={submitting} onclick={() => keyDialog?.close()}>Cancel</button>
							<button type="submit" class="deploy-button key-submit" class:danger={action === 'remove'}
								disabled={submitting || (action === 'add' && !canAdd)}>
								{#if submitting}{action === 'add' ? 'Adding…' : 'Removing…'}{:else}{action === 'add' ? 'Add Key' : 'Remove Key'}{/if}
							</button>
						</div>
					</form>
				</div>
			{/if}
		</dialog>
	{/snippet}
</DashboardShell>

<style>
	.key-header { margin-bottom: 36px; gap: 12px; }
	.key-add, .key-submit { min-width: 100px; }
	.key-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
	.key-card { min-width: 0; padding: 12px; border: 1px solid var(--line); border-radius: 7px; background: white; }
	.key-card header, .key-info, .key-actions { display: flex; align-items: flex-start; gap: 8px; }
	.key-card header { justify-content: space-between; flex-wrap: wrap; }
	.key-info { min-width: 0; flex: 1; }
	.key-actions { flex: none; align-items: center; gap: 5px; }
	.key-icon { display: grid; width: 25px; height: 25px; flex: none; place-items: center; border-radius: 50%; background: #ffede3; color: var(--action); }
	.key-card h2 { font-size: 13px; font-weight: 650; overflow-wrap: anywhere; }
	.key-card :is(time, p) { color: var(--muted); font-size: 11px; }
	.key-card p { margin-top: 12px; }
	.key-card code { display: -webkit-box; overflow: hidden; margin-top: 3px; font-size: 11px; line-height: 1.45;
		overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 3; line-clamp: 3; }
	.key-remove { display: grid; width: 27px; height: 29px; place-items: center; border-radius: 4px; color: #ad292e; }
	.key-remove:enabled:hover { background: #fff0f0; }
	.key-remove:disabled { cursor: default; opacity: .55; }
	:global(.cloudra) .key-dialog { max-height: calc(100dvh - 32px); overflow: auto; }
	:global(.cloudra) .key-create { width: min(860px, calc(100% - 32px)); padding: 0; }
	.key-create[open] { display: grid; min-height: min(510px, calc(100dvh - 32px)); grid-template-columns: minmax(190px, 31.5%) minmax(0, 1fr); }
	.key-create::backdrop { backdrop-filter: blur(4px); }
	.key-create-sidebar { display: flex; flex-direction: column; padding: 22px 18px 0; border-right: 1px solid var(--line);
		background: linear-gradient(#fff 54%, #ffece0); }
	.key-create-sidebar h2 { color: var(--action); font-size: 19px; }
	:global(.cloudra) .key-create-sidebar p, :global(.cloudra) .key-dialog-content .panel-title p { margin-top: 6px; font-size: 12px; }
	.key-create-sidebar img { width: 100%; max-height: 256px; margin-top: auto; object-fit: contain; object-position: bottom; }
	.key-create .key-dialog-content { display: flex; min-width: 0; flex-direction: column; padding: 22px; }
	.key-create .panel-title { align-items: flex-start; gap: 8px; }
	.key-create .panel-title h3 { font-size: 16px; font-weight: 650; }
	.key-form { display: grid; gap: 13px; margin-top: 15px; }
	.key-create .key-form { display: flex; flex: 1; flex-direction: column; gap: 15px; margin-top: 20px; }
	.key-form label { display: grid; gap: 5px; font-size: 13px; font-weight: 600; }
	.key-form :is(input:not([type='hidden']), textarea) { width: 100%; padding: 8px; border: 1px solid #d7ddd7; border-radius: 5px; font: inherit; font-weight: 400; }
	.key-form textarea { resize: vertical; }
	.key-entry { position: relative; }
	.key-entry span { position: absolute; top: -7px; left: 9px; padding-inline: 3px; background: white; color: var(--muted); font-size: 11px; font-weight: 500; }
	.key-form-actions { display: flex; justify-content: flex-end; gap: 8px; }
	.key-create .key-form-actions { margin-top: auto; padding-top: 12px; }
	.key-cancel { padding: 8px 14px; border-radius: 5px; background: #f0f2f0; font-size: 13px; }
	.key-create .key-submit { min-height: 38px; background: #262926; }
	.key-create .key-submit:enabled:hover { background: #3d423d; }
	.key-create .key-submit:disabled { background: #e2e5e2; color: #596159; opacity: 1; cursor: default; }
	.key-submit.danger { background: #a92430; }
	.key-submit:disabled { opacity: .6; }
	:global(.cloudra) .key-error { margin: 0 0 12px; padding: 9px 12px; border: 1px solid #f3c0c3; border-radius: 5px; background: #fff2f3; color: #a92430; font-size: 13px; }
	@media (max-width: 1000px) { .key-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
	@media (max-width: 580px) {
		.key-grid { grid-template-columns: 1fr; }
		.key-header { margin-bottom: 22px; }
		.key-create[open] { min-height: 0; grid-template-columns: minmax(0, 1fr); }
		.key-create-sidebar { padding: 15px 16px; border-right: 0; border-bottom: 1px solid var(--line); }
		.key-create-sidebar img { display: none; }
		.key-create .key-dialog-content { padding: 16px; }
	}
</style>
