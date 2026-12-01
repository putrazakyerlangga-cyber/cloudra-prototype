<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';

	let { products, onDeploy, element = $bindable() }: {
		products: readonly { name: string }[];
		onDeploy: (name: string) => void;
		element?: HTMLDetailsElement;
	} = $props();
</script>

<details class="deploy" bind:this={element}>
	<summary class="deploy-button"><Icon name="plus" />Deploy<Icon name="down" size={15} /></summary>
	<div class="deploy-menu">
		{#each products as product (product.name)}
			<button onclick={() => onDeploy(product.name)}>{product.name}</button>
		{/each}
	</div>
</details>
