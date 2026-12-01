<script lang="ts">
	import Icon, { type IconName } from '#lib/components/atoms/Icon.svelte';

	let { attention, showDetails }: {
		attention: readonly { title: string; copy: string; action?: string; icon: IconName; tone: string }[];
		showDetails: (title: string, copy: string) => void;
	} = $props();
</script>

<section class="panel attention-panel" aria-labelledby="attention-heading">
	<div class="panel-title"><h2 id="attention-heading">Needs attention</h2><span class="count-badge">{attention.length}</span></div>
	<ul class="attention-list">
		{#each attention as item (item.title)}
			{@const { action } = item}
			<li>
				<span class="attention-icon {item.tone}"><Icon name={item.icon} size={20} /></span>
				<div><h3>{item.title}</h3><p>{item.copy}</p>
					{#if action}<button class="text-action" onclick={() => showDetails(action, item.copy)}>{action}</button>{/if}
				</div>
			</li>
		{/each}
	</ul>
</section>
