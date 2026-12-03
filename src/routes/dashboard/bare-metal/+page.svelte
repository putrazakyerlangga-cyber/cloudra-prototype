<script lang="ts">
	import ServiceCatalog from '../ServiceCatalog.svelte';
	import { instanceNameHelp, instanceNamePattern } from '../catalog';
	import { bareMetal, bareMetalImages } from './servers';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<ServiceCatalog {data} options={bareMetal} error={form?.error}>
	{#snippet fields()}
		<label>
			Server name
			<input name="name" type="text" placeholder="metal-my-server" autocomplete="off" required maxlength="32"
				pattern={instanceNamePattern.source} aria-describedby="bare-metal-name-help" />
			<small id="bare-metal-name-help">{instanceNameHelp}</small>
		</label>
		<label>
			Operating system
			<select name="os">
				{#each bareMetalImages as image (image)}<option value={image}>{image}</option>{/each}
			</select>
		</label>
	{/snippet}
</ServiceCatalog>
