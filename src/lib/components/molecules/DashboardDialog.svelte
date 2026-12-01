<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';

	let { content, element = $bindable() }: {
		content: { title: string; copy: string };
		element?: HTMLDialogElement;
	} = $props();
</script>

<dialog class="dashboard-dialog" bind:this={element} aria-labelledby="dialog-heading">
	<div class="panel-title"><h2 id="dialog-heading">{content.title}</h2><form method="dialog"><button class="dialog-close" aria-label="Close details"><Icon name="close" size={20} /></button></form></div>
	<p>{content.copy}</p>
</dialog>
