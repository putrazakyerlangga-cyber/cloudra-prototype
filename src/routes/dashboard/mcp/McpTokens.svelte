<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { tick } from 'svelte';
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import { mcpPermissions, type DemoMcpToken } from './mcp';

	let { tokens, requestId }: { tokens: DemoMcpToken[]; requestId: string } = $props();
	let dialog: HTMLDialogElement;
	let revoking = $state<DemoMcpToken>();
	let value = $state('');
	let error = $state('');
	let notice = $state('');
	let busy = $state(false);

	const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

	async function open(token?: DemoMcpToken) {
		if (busy) return;
		revoking = token;
		value = '';
		error = '';
		await tick();
		dialog.showModal();
	}

	const submit: SubmitFunction = ({ cancel }) => {
		if (busy) {
			cancel();
			return;
		}
		busy = true;
		error = '';
		return async ({ result, update }) => {
			try {
				if (result.type === 'failure') {
					error = typeof result.data?.error === 'string' ? result.data.error : 'The token action could not be completed.';
					return;
				}
				if (result.type === 'success') {
					if (typeof result.data?.token === 'string' && dialog.open) {
						value = result.data.token;
					} else {
						notice = typeof result.data?.notice === 'string' ? result.data.notice : 'Demo token saved.';
						dialog.close();
					}
					await invalidateAll();
					return;
				}
				await update();
			} finally {
				busy = false;
			}
		};
	};
</script>

<section class="mcp-token-section" aria-labelledby="mcp-tokens-heading">
	<div class="mcp-token-heading">
		<div>
			<h2 id="mcp-tokens-heading">MCP tokens</h2>
			<p class="mcp-description">Preview tokens for clients, scripts, and CI.</p>
		</div>
		<button class="deploy-button mcp-action" type="button" onclick={() => open()}><Icon name="plus" /> New token</button>
	</div>

	{#if notice}<p class="mcp-notice" role="status">{notice}</p>{/if}
	{#if tokens.length}
		<ul class="mcp-card mcp-token-list" aria-label="Demo MCP tokens">
			{#each tokens as token (token.id)}
				<li>
					<span class="mcp-icon"><Icon name="key" /></span>
					<div class="mcp-token-info">
						<strong>{token.name}</strong>
						<code>{token.previewId}…</code>
						<small>{mcpPermissions.filter(({ id }) => token.permissions.includes(id)).map(({ label }) => label).join(' · ')}</small>
						<small>Created {date.format(token.createdAt)}</small>
					</div>
					<button class="mcp-secondary" type="button" aria-label={`Revoke ${token.name}`} onclick={() => open(token)}>Revoke</button>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="mcp-card mcp-empty">
			<span class="mcp-icon"><Icon name="key" size={19} /></span>
			<p>No MCP tokens. Create a demo token to preview permissions and revocation.</p>
		</div>
	{/if}
</section>

<dialog class="dashboard-dialog mcp-dialog" bind:this={dialog} aria-labelledby="mcp-dialog-heading" onclose={() => (value = '')}>
	<div class="panel-title">
		<h2 id="mcp-dialog-heading">{value ? 'Demo token created' : revoking ? 'Revoke demo token' : 'New MCP token'}</h2>
		<button class="dialog-close" type="button" aria-label="Close dialog" onclick={() => dialog.close()}><Icon name="close" size={20} /></button>
	</div>

	{#if value}
		<p>This preview value is shown once. It is for the demo page only.</p>
		<div class="mcp-code-field mcp-created-value">
			<pre><code>{value}</code></pre>
			<CopyButton {value} label="Copy demo token" />
		</div>
		<div class="mcp-dialog-actions"><button class="deploy-button mcp-action" type="button" onclick={() => dialog.close()}>Done</button></div>
	{:else}
		{#key revoking?.id ?? requestId}
			<form class="mcp-form" method="POST" use:enhance={submit}>
				<input type="hidden" name="intent" value={revoking ? 'revoke' : 'create'} />
				<input type="hidden" name="id" value={revoking?.id ?? requestId} />
				{#if revoking}
					<p>Remove <strong>{revoking.name}</strong> from your demo tokens?</p>
				{:else}
					<label for="mcp-token-name">Token name</label>
					<input id="mcp-token-name" name="name" type="text" maxlength="60" placeholder="My AI client" required />
					<fieldset>
						<legend>Permissions</legend>
						{#each mcpPermissions as permission (permission.id)}
							<label><input type="checkbox" name="permission" value={permission.id} checked={permission.id === 'services'} /> {permission.label}</label>
						{/each}
					</fieldset>
					<p>Demo tokens let you preview the form and remain scoped to this dashboard account.</p>
				{/if}
				{#if error}<p class="mcp-error" role="alert">{error}</p>{/if}
				<div class="mcp-dialog-actions">
					<button class="mcp-secondary" type="button" onclick={() => dialog.close()}>Cancel</button>
					<button class="deploy-button mcp-action" class:mcp-revoke={Boolean(revoking)} type="submit" disabled={busy}>
						{busy ? 'Saving…' : revoking ? 'Revoke token' : 'Create demo token'}
					</button>
				</div>
			</form>
		{/key}
	{/if}
</dialog>
