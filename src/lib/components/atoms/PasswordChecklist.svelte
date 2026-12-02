<script lang="ts">
	import { passwordRules } from '#lib/password-rules.js';

	let { value }: { value: string } = $props();
</script>

<ul class="password-rules" aria-label="Password requirements">
	{#each passwordRules as rule (rule.label)}
		{@const met = Boolean(value) && rule.matches(value)}
		<li class:met>
			<span aria-hidden="true">{met ? '✓' : '×'}</span>
			<span class="sr-only">{met ? 'Met: ' : 'Required: '}</span>{rule.label}
		</li>
	{/each}
</ul>

<style>
	.password-rules { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 8px; color: #59635c; font-size: 11px; }
	.password-rules li { display: flex; gap: 5px; align-items: baseline; }
	.password-rules .met { color: #237444; }
</style>
