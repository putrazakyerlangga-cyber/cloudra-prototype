<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import { formatRupiah } from '#lib/format-rupiah.js';

	let { topUps, selectedTopUp, onSelect, onContinue }: {
		topUps: readonly number[];
		selectedTopUp: number;
		onSelect: (amount: number) => void;
		onContinue: () => void;
	} = $props();
</script>

<div class="quick-top-up">
	<h3>Quick top-up</h3>
	<div class="amounts">
		{#each topUps as amount (amount)}
			<button aria-pressed={amount === selectedTopUp} onclick={() => onSelect(amount)}>{formatRupiah(amount)}</button>
		{/each}
		<button class="top-up-next" aria-label="Continue with selected top-up" onclick={onContinue}><Icon name="right" size={15} /></button>
	</div>
</div>
