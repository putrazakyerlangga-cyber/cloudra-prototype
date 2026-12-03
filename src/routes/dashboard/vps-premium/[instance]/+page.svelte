<script lang="ts">
	import VmDetailView from '../../VmDetailView.svelte';
	import { premiumProduct } from '../instances';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<VmDetailView {data} {form} product={premiumProduct} />
