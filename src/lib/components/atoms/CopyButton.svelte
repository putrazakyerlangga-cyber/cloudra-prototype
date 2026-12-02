<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';

	let { value, label }: { value: string; label: string } = $props();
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

<button class="copy-button" type="button" aria-label={label} title={status || label} onclick={copy}>
	<Icon name={status === 'Copied' ? 'check' : 'copy'} size={14} />
</button>
<span class="sr-only" role="status">{status}</span>

<style>
	.copy-button { display: inline-grid; flex: none; width: 26px; height: 26px; place-items: center; border-radius: 4px; color: var(--muted); }
	.copy-button:hover { background: #f1f2f1; color: var(--ink); }
</style>
