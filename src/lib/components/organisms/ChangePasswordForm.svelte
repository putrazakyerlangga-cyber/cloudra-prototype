<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import PasswordChecklist from '#lib/components/atoms/PasswordChecklist.svelte';
	import PasswordField from '#lib/components/atoms/PasswordField.svelte';
	import { isValidPassword } from '#lib/password-rules.js';

	let { onCancel, busy = $bindable(false) }: { onCancel: () => void; busy?: boolean } = $props();

	const endpoint = '/dashboard/settings/password';
	let newField: HTMLInputElement | undefined = $state();
	let currentField: HTMLInputElement | undefined = $state();
	let password = $state('');
	let confirmation = $state('');
	let currentPassword = $state('');
	let confirming = $state(false);
	let error = $state('');
	const matches = $derived(isValidPassword(password) && password === confirmation);

	onMount(() => { newField?.focus(); });

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !matches) return;
		error = '';

		if (!confirming) {
			confirming = true;
			await tick();
			currentField?.focus();
			return;
		}
		if (!currentPassword) return;

		const fields = new FormData(event.currentTarget as HTMLFormElement);
		busy = true;
		try {
			const response = await fetch(endpoint, { method: 'POST', body: fields });
			if (response.status === 401) {
				window.location.assign('/login');
				return;
			}
			if (response.ok) {
				window.location.assign('/login?reset=1');
				return;
			}
			const data: { error?: string } = await response.json();
			error = data.error ?? 'Could not change your password. Try again.';
		} catch {
			error = 'Could not change your password. Try again.';
		} finally {
			currentPassword = '';
			busy = false;
		}
		await tick();
		currentField?.focus();
	}
</script>

<form class="reset-password-form" action={endpoint} method="POST" onsubmit={submit}>
	<header>
		<h2 id="change-password-heading">Reset Password</h2>
		<button class="close" type="button" aria-label="Close reset password" disabled={busy} onclick={onCancel}><Icon name="close" size={18} /></button>
	</header>
	<p>Create a new password for your Cloudra account.</p>

	<div class="password-fields">
		<PasswordField label="New Password" name="password" disabled={busy} bind:value={password} bind:input={newField} />
		<PasswordChecklist value={password} />
		<PasswordField label="Re-enter Password" name="confirmation" disabled={busy} bind:value={confirmation}
			invalid={Boolean(confirmation && password !== confirmation)}
			descriptionId={confirmation && password !== confirmation ? 'new-password-mismatch' : undefined} />
		{#if confirmation && password !== confirmation}<p id="new-password-mismatch" class="form-error">Passwords do not match.</p>{/if}
		{#if confirming}
			<div class="current-password">
				<PasswordField label="Current Password" name="currentPassword" autocomplete="current-password"
					disabled={busy} bind:value={currentPassword} bind:input={currentField} descriptionId="current-password-help" />
			</div>
			<p id="current-password-help">Confirm your current password to save. This signs you out on all devices.</p>
		{/if}
	</div>

	{#if error}<p class="form-error" role="alert">{error}</p>{/if}
	<footer>
		<button type="button" disabled={busy} onclick={onCancel}>Cancel</button>
		<button class="change" type="submit" disabled={busy || !matches || (confirming && !currentPassword)}>
			{busy ? 'Changing…' : 'Change Password'}
		</button>
	</footer>
</form>

<style>
	.reset-password-form { padding: 22px; }
	header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
	header h2 { font-size: 20px; }
	.close { display: grid; width: 32px; height: 32px; place-items: center; border-radius: 5px; }
	.close:enabled:hover { background: #f2f3f2; }
	p { color: #596459; font-size: 12px; line-height: 1.45; }
	.password-fields { display: grid; gap: 12px; margin-top: 18px; }
	.current-password { margin-top: 6px; }
	.form-error { margin-top: 6px; color: #aa2e25; }
	footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 22px; }
	footer button { min-height: 36px; min-width: 92px; padding: 5px 12px; border-radius: 4px; background: #f1f3f1; font-size: 12px; font-weight: 650; }
	footer button:enabled:hover { background: #e7ebe7; }
	footer .change { background: #252825; color: #fff; }
	footer .change:enabled:hover { background: #404640; }
	footer .change:disabled { background: #d9ded9; color: #5f695f; cursor: not-allowed; }
</style>
