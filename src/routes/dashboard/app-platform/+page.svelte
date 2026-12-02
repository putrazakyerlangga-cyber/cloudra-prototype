<script lang="ts">
	import ServiceCatalog from '../ServiceCatalog.svelte';
	import { appPlatform } from './app-servers';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<ServiceCatalog {data} options={appPlatform} error={form?.error} />
