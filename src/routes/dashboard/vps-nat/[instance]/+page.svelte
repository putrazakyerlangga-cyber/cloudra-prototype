<script lang="ts">
	import VmDetailView from '../../VmDetailView.svelte';
	import { natProduct } from '../instances';
	import NatNetwork from './NatNetwork.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<VmDetailView {data} {form} product={natProduct}>
	{#snippet network()}
		<NatNetwork vm={data.vm} requestId={data.requestId} />
	{/snippet}
</VmDetailView>
