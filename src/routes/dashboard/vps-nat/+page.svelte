<script lang="ts">
	import ServiceCatalog from '../ServiceCatalog.svelte';
	import VmCreateWizard from '../VmCreateWizard.svelte';
	import { natCheckout, natHref, vpsNat } from './instances';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<ServiceCatalog {data} options={vpsNat} error={form?.error} entryHref={natHref}>
	{#snippet orderContent(close, dialog)}
		<VmCreateWizard options={natCheckout} orderId={data.orderId} sshKeys={data.sshKeys} error={form?.error} {close} {dialog} />
	{/snippet}
</ServiceCatalog>
