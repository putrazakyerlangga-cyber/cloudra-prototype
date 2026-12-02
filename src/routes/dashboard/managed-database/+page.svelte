<script lang="ts">
	import ServiceCatalog from '../ServiceCatalog.svelte';
	import { databaseNameHelp, databaseNamePattern, managedDatabase, postgresVersions } from './databases';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<ServiceCatalog {data} options={managedDatabase} error={form?.error}>
	{#snippet fields()}
		<label>
			Database name
			<input name="name" type="text" placeholder="pg-my-app" autocomplete="off" required maxlength="32"
				pattern={databaseNamePattern.source} aria-describedby="database-name-help" />
			<small id="database-name-help">{databaseNameHelp}</small>
		</label>
		<label>
			PostgreSQL version
			<select name="version">
				{#each postgresVersions as version (version)}<option value={version}>{version}</option>{/each}
			</select>
		</label>
	{/snippet}
</ServiceCatalog>
