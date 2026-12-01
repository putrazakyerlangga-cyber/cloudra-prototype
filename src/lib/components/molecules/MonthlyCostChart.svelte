<script module lang="ts">
	import type { IconName } from '#lib/components/atoms/Icon.svelte';

	export type Cost = {
		name: string;
		share: string;
		price: string;
		color: string;
		arc: readonly [number, number];
	} & ({ icon: IconName; angle: number } | { icon?: never; angle?: never });
</script>

<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';

	let { costs }: { costs: readonly Cost[] } = $props();
</script>

<div class="cost-chart">
	{#each costs as cost (cost.name)}
		<div class="cost-arc" style:--chart-color={cost.color} style:--start={`${cost.arc[0]}deg`} style:--end={`${cost.arc[1]}deg`} aria-hidden="true">
			<i></i>
			{#if cost.icon}<span class="chart-badge" class:gold={cost.name === 'VPS NAT'} style:--angle={`${cost.angle}deg`}><Icon name={cost.icon} size={15} /></span>{/if}
		</div>
	{/each}
	<div class="cost-total"><span>Per month</span><strong>Rp766.000</strong><small><Icon name="trend" size={12} />8% vs last month</small></div>
</div>
