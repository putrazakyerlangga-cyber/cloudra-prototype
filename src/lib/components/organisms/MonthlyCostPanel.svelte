<script lang="ts">
	import MonthlyCostChart, { type Cost } from '#lib/components/molecules/MonthlyCostChart.svelte';

	let { costs }: { costs: readonly Cost[] } = $props();
</script>

<section class="panel cost-panel" aria-labelledby="cost-heading">
	<h2 id="cost-heading">Monthly cost</h2>
	<MonthlyCostChart {costs} />
	<ul class="cost-list">
		{#each costs as cost (cost.name)}
			<li><span class="cost-item"><i style:--dot-color={cost.color}></i>{cost.name}</span><span class="cost-share">{cost.share}</span><span>{cost.price}</span></li>
		{/each}
	</ul>
	<p class="cost-note">Estimated from your active packages, shown per month.</p>
</section>
