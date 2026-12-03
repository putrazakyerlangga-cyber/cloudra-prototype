<script lang="ts">
	import PasswordChecklist from '#lib/components/atoms/PasswordChecklist.svelte';
	import PasswordField from '#lib/components/atoms/PasswordField.svelte';
	import ServiceCatalog from '../ServiceCatalog.svelte';
	import { instanceNameHelp, instanceNamePattern } from '../catalog';
	import { adminNameHelp, adminNamePattern, managedApp, managedApps } from './apps';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let password = $state('');
	let confirmation = $state('');
	const mismatch = $derived(Boolean(confirmation) && confirmation !== password);

	function clearPasswords() {
		password = '';
		confirmation = '';
	}
</script>

<ServiceCatalog {data} options={managedApp} error={form?.error} onOrderClose={clearPasswords}>
	{#snippet fields()}
		<label>
			Application
			<select name="app">
				{#each managedApps as app (app)}<option value={app}>{app}</option>{/each}
			</select>
		</label>
		<label>
			App name
			<input name="name" type="text" placeholder="my-app" autocomplete="off" maxlength="32" required
				pattern={instanceNamePattern.source} aria-describedby="managed-app-name-help" />
			<small id="managed-app-name-help">{instanceNameHelp}</small>
		</label>
		<label>
			Admin username
			<input name="username" type="text" placeholder="app-admin" autocomplete="off" maxlength="32" required
				pattern={adminNamePattern.source} aria-describedby="managed-app-admin-help" />
			<small id="managed-app-admin-help">{adminNameHelp}</small>
		</label>
		<PasswordField variant="auth" floatingLabel label="Admin password" name="password" bind:value={password} />
		<PasswordField variant="auth" floatingLabel label="Verify password" name="confirmation" bind:value={confirmation}
			invalid={mismatch} descriptionId={mismatch ? 'managed-app-password-match' : undefined} />
		{#if mismatch}<small id="managed-app-password-match" role="alert">Passwords must match.</small>{/if}
		<PasswordChecklist value={password} />
	{/snippet}
</ServiceCatalog>
