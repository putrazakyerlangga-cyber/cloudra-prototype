<script lang="ts">
	import ServiceCatalog from '../ServiceCatalog.svelte';
	import VmCreateWizard from '../VmCreateWizard.svelte';
	import { vpsWindows, windowsCheckout } from './instances';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<ServiceCatalog {data} options={vpsWindows} error={form?.error}>
	{#snippet orderContent(close, dialog)}
		<VmCreateWizard options={windowsCheckout} orderId={data.orderId} sshKeys={data.sshKeys} error={form?.error} {close} {dialog} />
	{/snippet}
</ServiceCatalog>
