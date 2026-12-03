<script lang="ts">
	import ServiceCatalog from '../ServiceCatalog.svelte';
	import VmCreateWizard from '../VmCreateWizard.svelte';
	import { vmHref, vpsPremium } from './instances';
	import { premiumCheckout } from './vm-checkout';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<ServiceCatalog {data} options={vpsPremium} error={form?.error} entryHref={vmHref}>
	{#snippet orderContent(close, dialog)}
		<VmCreateWizard options={premiumCheckout} orderId={data.orderId} sshKeys={data.sshKeys} error={form?.error} {close} {dialog} />
	{/snippet}
</ServiceCatalog>
