<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';

	let { value, label, showText = false }: { value: string; label: string; showText?: boolean } = $props();
	let status = $state('');

	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			status = 'Copied';
		} catch {
			status = 'Copy failed';
		}
	}

	$effect(() => {
		status = value ? '' : 'Nothing to copy';
	});
</script>

<button class="copy-button" class:caption={showText} class:copied={status === 'Copied'} type="button" aria-label={label} title={status || label} onclick={copy}>
	<Icon name={status === 'Copied' ? 'check' : 'copy'} size={14} />
	{#if showText}{status || 'Copy'}{/if}
</button>
<span class="sr-only" role="status">{status}</span>

<style>
	.copy-button { display: inline-grid; flex: none; width: 26px; height: 26px; place-items: center; border-radius: 4px; color: var(--muted); }
	.copy-button:hover { background: #f1f2f1; color: var(--ink); }
	.copy-button.caption { display: inline-flex; gap: 5px; width: auto; height: 29px; padding: 3px 8px; border: 1px solid #f7a276; color: var(--action); font-size: 11px; white-space: nowrap; }
	.copy-button.caption.copied { border-color: #81c4a0; color: #176845; }
</style>
