<script lang="ts">
	import ProductCard from '#lib/components/molecules/ProductCard.svelte';

	let { products, onSelect }: {
		products: readonly { name: string; count: number }[];
		onSelect: (name: string, count: number) => void;
	} = $props();
</script>

<section class="panel products-panel" aria-labelledby="products-heading">
	<h2 id="products-heading">Your products</h2>
	<div class="product-grid">
		{#each products as product, index (product.name)}
			<ProductCard name={product.name} count={product.count} {index} onSelect={() => onSelect(product.name, product.count)} />
		{/each}
	</div>
</section>
