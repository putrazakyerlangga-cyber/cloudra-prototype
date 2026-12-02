<script lang="ts">
	let { name, count, index, onSelect }: {
		name: string;
		count: number;
		index: number;
		onSelect: () => void;
	} = $props();
	const unit = $derived(name === 'Object Storage' ? 'bucket' : 'service');
</script>

<button class="product-card" onclick={onSelect}>
	<span class="product-copy">
		<span class="product-name">{name}</span>
		<span class="product-count" class:empty={count === 0}><strong>{count}</strong> <small>{count === 1 ? unit : `${unit}s`}</small></span>
		{#if count === 0}<span class="product-action">Create bucket</span>{/if}
	</span>
	<span class="product-art" style:--art-x={`${(index % 3) * 50}%`} style:--art-y={index < 3 ? '0%' : '100%'} aria-hidden="true"></span>
</button>
