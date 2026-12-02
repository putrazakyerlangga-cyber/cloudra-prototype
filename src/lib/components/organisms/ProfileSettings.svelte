<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import { maxPasswordLength } from '#lib/password-rules.js';
	import ChangePasswordForm from './ChangePasswordForm.svelte';

	type Device = {
		id: string;
		device: string;
		browser: string;
		lastActive: number | null;
		current: boolean;
	};

	let { account }: { account: { name: string; email: string } } = $props();

	const devicesUrl = '/dashboard/settings/devices';
	const date = new Intl.DateTimeFormat('en-GB', {
		dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta'
	});
	let dialog: HTMLDialogElement;
	let passwordField: HTMLInputElement | undefined = $state();
	let devicesTab: HTMLButtonElement | undefined = $state();
	let resetTrigger: HTMLButtonElement | undefined = $state();
	let tab = $state<'profile' | 'devices'>('profile');
	let details = $state<{ phone: string; taxNumber: string; address: string } | null>(null);
	let loadingProfile = $state(false);
	let profileError = $state(false);
	let devices = $state<Device[]>([]);
	let removing = $state<Device>();
	let changingPassword = $state(false);
	let confirmationPassword = $state('');
	let loading = $state(false);
	let busy = $state(false);
	let error = $state('');
	let notice = $state('');
	const canRemoveDevice = $derived(devices.length > 1);

	export function open() {
		tab = 'profile';
		removing = undefined;
		changingPassword = false;
		confirmationPassword = '';
		error = '';
		notice = '';
		dialog.showModal();
		void loadProfile();
	}

	async function loadProfile() {
		if (loadingProfile) return;
		loadingProfile = true;
		profileError = false;
		try {
			const response = await fetch('/dashboard/settings/profile');
			if (response.status === 401) {
				window.location.assign('/login');
				return;
			}
			if (!response.ok) throw new Error('Unable to load profile.');
			details = await response.json();
		} catch {
			profileError = true;
		} finally {
			loadingProfile = false;
		}
	}

	async function loadDevices() {
		if (loading) return;
		loading = true;
		error = '';
		try {
			const response = await fetch(devicesUrl);
			if (response.status === 401) {
				window.location.assign('/login');
				return;
			}
			if (!response.ok) throw new Error('Unable to load devices.');
			const data: { devices: Device[] } = await response.json();
			devices = data.devices;
		} catch {
			error = 'Could not load your devices. Try again.';
		} finally {
			loading = false;
		}
	}

	function selectTab(selection: 'profile' | 'devices') {
		tab = selection;
		error = '';
		notice = '';
		if (selection === 'devices') void loadDevices();
	}

	async function confirm(device: Device) {
		if (!canRemoveDevice) return;
		removing = device;
		confirmationPassword = '';
		error = '';
		notice = '';
		await tick();
		passwordField?.focus();
	}

	async function cancelRemoval() {
		if (busy) return;
		removing = undefined;
		confirmationPassword = '';
		error = '';
		await tick();
		devicesTab?.focus();
	}

	async function remove(event: SubmitEvent) {
		event.preventDefault();
		if (busy || !removing || !confirmationPassword) return;
		const fields = new FormData(event.currentTarget as HTMLFormElement);
		busy = true;
		error = '';
		try {
			const response = await fetch(devicesUrl, { method: 'POST', body: fields });
			const result: { error?: string; current?: boolean } = await response.json();
			if (response.status === 401 || result.current) {
				window.location.assign('/login');
				return;
			}
			if (!response.ok) {
				confirmationPassword = '';
				if (response.status === 404 || response.status === 409) {
					removing = undefined;
					await loadDevices();
				}
				error = result.error ?? 'Could not remove device access.';
				passwordField?.focus();
				return;
			}
			devices = devices.filter((device) => device.id !== removing?.id);
			removing = undefined;
			confirmationPassword = '';
			notice = 'Device access removed.';
			busy = false;
			await tick();
			devicesTab?.focus();
		} catch {
			error = 'Could not remove device access. Try again.';
		} finally {
			busy = false;
		}
	}

	async function cancelPasswordChange() {
		if (busy) return;
		changingPassword = false;
		await tick();
		resetTrigger?.focus();
	}
</script>

<dialog class="account-settings" class:confirm-removal={Boolean(removing)} class:password-change={changingPassword} bind:this={dialog}
	aria-labelledby={changingPassword ? 'change-password-heading' : removing ? 'remove-device-heading' : 'account-settings-heading'}
	oncancel={(event) => {
		if (changingPassword || removing || busy) {
			event.preventDefault();
			if (changingPassword) void cancelPasswordChange();
			if (removing) void cancelRemoval();
		}
	}}>
	{#if changingPassword}
		<ChangePasswordForm bind:busy onCancel={cancelPasswordChange} />
	{:else if removing}
		<form class="remove-device-form" method="POST" action={devicesUrl} onsubmit={remove}>
			<h2 id="remove-device-heading">Remove Device Access</h2>
			<p>{removing.current ? 'This browser will be signed out of Cloudra.' : `${removing.device} · ${removing.browser} will be signed out of Cloudra.`} You can sign in again anytime.</p>
			<input type="hidden" name="device" value={removing.id} />
			<label>
				{#if confirmationPassword}<span aria-hidden="true">Confirm Password</span>{/if}
				<input type="password" name="password" aria-label="Confirm Password" placeholder="Confirm Password"
					maxlength={maxPasswordLength} required autocomplete="current-password"
					bind:value={confirmationPassword} bind:this={passwordField} />
			</label>
			{#if error}<p class="settings-error" role="alert">{error}</p>{/if}
			<div class="remove-device-actions">
				<button class="settings-button" type="button" disabled={busy} onclick={cancelRemoval}>Cancel</button>
				<button class="settings-button dark" type="submit" disabled={busy || !confirmationPassword}>{busy ? 'Removing…' : 'Remove Access'}</button>
			</div>
		</form>
	{:else}
		<div class="settings-grid">
			<aside class="settings-navigation">
				<h2 id="account-settings-heading">Settings</h2>
				<div class="settings-tabs" role="group" aria-label="Settings sections">
					<button type="button" aria-pressed={tab === 'profile'} disabled={busy} onclick={() => selectTab('profile')}><Icon name="profile" /> Profile</button>
					<button type="button" bind:this={devicesTab} aria-pressed={tab === 'devices'} disabled={busy} onclick={() => selectTab('devices')}><Icon name="devices" /> Devices</button>
				</div>
				<form method="POST" action="/logout" class="settings-sign-out">
					<button type="submit"><Icon name="logout" /> Sign out</button>
				</form>
			</aside>

			<section class="settings-content" aria-labelledby="settings-section-heading">
				<header>
					<h3 id="settings-section-heading">{tab === 'profile' ? 'Profile' : 'Devices'}</h3>
					<button class="settings-close" type="button" aria-label="Close settings" disabled={busy} onclick={() => dialog.close()}><Icon name="close" size={18} /></button>
				</header>
				{#if tab === 'profile'}
					<h4>Personal Information</h4>
					{#if profileError}<p role="status">Could not load your profile details.</p>{/if}
					<dl class="profile-fields">
						<div><dt>Email</dt><dd>{account.email}</dd></div>
						{@render personalField('Phone Number', details?.phone)}
						{@render personalField('Tax Number', details?.taxNumber)}
						{@render personalField('Address', details?.address)}
					</dl>
					<div class="settings-password">
						<div><h4>Password</h4><p>Create a new password for your Cloudra account.</p></div>
						<button class="settings-button" type="button" bind:this={resetTrigger} onclick={() => (changingPassword = true)}>Reset Password</button>
					</div>
				{:else}
					<p class="devices-description">Manage devices that are signed in to your Cloudra account.</p>
					{#if loading}
						<p class="devices-description" role="status">Loading devices…</p>
					{:else}
						<ul class="settings-devices">
							{#each devices as device (device.id)}
								<li>
									<span class="device-icon"><Icon name="monitor" size={25} /></span>
									<div class="device-information">
										<div><strong>{device.device}</strong>{#if device.current}<span class="current-device">This device</span>{/if}</div>
										<small>{device.browser}</small>
										<small>{device.lastActive === null ? 'Last active unavailable' : `Last active ${date.format(device.lastActive)}`}</small>
									</div>
									<button class="settings-button outline" type="button" aria-label={`Remove ${device.current ? 'this device' : `${device.device} device`}`}
										disabled={!canRemoveDevice} aria-describedby={!canRemoveDevice ? 'last-device-help' : undefined}
										onclick={() => confirm(device)}>Remove Device</button>
								</li>
							{/each}
						</ul>
						{#if devices.length === 1}
							<p id="last-device-help" class="devices-description">Use Sign out to end your last active session.</p>
						{/if}
					{/if}
				{/if}
				{#if error}<p class="settings-error" role="alert">{error}</p>{/if}
				{#if notice}<p class="settings-notice" role="status">{notice}</p>{/if}
			</section>
		</div>
	{/if}
</dialog>

{#snippet personalField(label: string, value?: string)}
	<div>
		<dt>{label}</dt>
		<dd aria-label={!value ? (loadingProfile ? 'Loading' : 'Not provided') : undefined}>{value || '–'}</dd>
	</div>
{/snippet}

<style>
	.account-settings { position: fixed; inset: 0; margin: auto; width: min(620px, calc(100% - 28px)); max-height: calc(100dvh - 28px); padding: 0; overflow: auto; border: 1px solid #e8eae8; border-radius: 12px; background: #fff; color: var(--ink); box-shadow: 0 12px 50px #16181625; }
	.account-settings::backdrop { background: #181a1869; backdrop-filter: blur(4px); }
	.account-settings h2, .account-settings h3, .account-settings h4 { color: var(--ink); }
	.settings-grid { display: grid; grid-template-columns: minmax(150px, 28%) minmax(0, 1fr); min-height: 440px; }
	.settings-navigation { display: flex; min-width: 0; flex-direction: column; padding: 20px 0; border-right: 1px solid #ebedeb; background: #f8f9f8; }
	.settings-navigation h2 { padding: 0 22px; font-size: 20px; }
	.settings-tabs { display: grid; gap: 2px; margin-top: 18px; }
	.settings-tabs button, .settings-sign-out button { display: flex; min-height: 38px; align-items: center; gap: 9px; padding-inline: 16px; font-size: 13px; text-align: left; }
	.settings-tabs button[aria-pressed='true'], .settings-tabs button:hover { border-radius: 6px; background: #feede2; color: #b33d00; }
	.settings-tabs button[aria-pressed='true'] { font-weight: 650; }
	.settings-sign-out { margin-top: auto; padding-top: 12px; color: #a52d24; }
	.settings-sign-out button:hover { text-decoration: underline; }
	.settings-content { min-width: 0; padding: 16px 21px 24px; }
	.settings-content header { display: flex; justify-content: space-between; align-items: center; }
	.settings-content h3 { font-size: 16px; }
	.settings-close { display: grid; width: 32px; height: 32px; place-items: center; border-radius: 6px; color: #626a62; }
	.settings-close:hover { background: #f2f3f2; }
	.settings-content > h4 { margin: 15px 0 5px; color: #596459; font-size: 12px; font-weight: 550; }
	.profile-fields > div { display: flex; min-height: 42px; align-items: center; justify-content: space-between; gap: 14px; font-size: 12px; }
	.profile-fields dt { flex: none; color: #475047; }
	.profile-fields dd { min-width: 0; overflow-wrap: anywhere; text-align: right; white-space: pre-line; }
	.settings-password { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-top: 16px; }
	.settings-password h4 { font-size: 12px; font-weight: 650; }
	.settings-password p, .devices-description { margin-top: 4px; color: #596459; font-size: 12px; line-height: 1.4; }
	.settings-button { display: inline-flex; min-height: 34px; justify-content: center; align-items: center; padding: 5px 10px; border: 1px solid #eceeec; border-radius: 4px; background: #f3f5f3; font-size: 12px; font-weight: 650; white-space: nowrap; }
	.settings-button:enabled:hover { background: #e9ece9; }
	.settings-button:disabled, .settings-close:disabled { opacity: .65; cursor: wait; }
	.settings-button.outline { border-color: #e3a29f; background: #fff; color: #a52d24; }
	.settings-button.outline:enabled:hover { background: #fff5f4; }
	.settings-button.outline:disabled { border-color: #f1d4d2; color: #9c716c; opacity: 1; cursor: not-allowed; }
	.settings-button.dark { border-color: #252825; background: #252825; color: #fff; }
	.settings-button.dark:enabled:hover { background: #404640; }
	.settings-button.dark:disabled { border-color: #e1e4e1; background: #e1e4e1; color: #606960; opacity: 1; cursor: not-allowed; }
	.settings-content .settings-devices { display: grid; gap: 8px; margin-top: 14px; }
	.settings-devices li { display: flex; flex-wrap: wrap; min-height: 72px; align-items: center; gap: 10px; padding: 10px; border: 1px solid #e7eae7; border-radius: 8px; }
	.device-icon { display: grid; width: 35px; height: 38px; place-items: center; color: #363e36; }
	.device-information { flex: 1; min-width: 130px; font-size: 12px; }
	.device-information > div { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
	.device-information small { display: block; margin-top: 2px; color: #596459; font-size: 11px; }
	.current-device { padding: 1px 6px; border-radius: 50px; background: #eef7f0; color: #256040; font-size: 10px; }
	.settings-error, .settings-notice { margin-top: 12px; color: #aa2e25; font-size: 12px; }
	.settings-notice { color: #246846; }
	.confirm-removal { width: min(490px, calc(100% - 28px)); }
	.password-change { width: min(560px, calc(100% - 28px)); }
	.remove-device-form { padding: 22px; }
	.remove-device-form h2 { font-size: 20px; }
	.remove-device-form > p { margin-top: 9px; color: #596459; font-size: 12px; line-height: 1.45; }
	.remove-device-form label { position: relative; display: block; margin-top: 20px; }
	.remove-device-form label span { position: absolute; top: -8px; left: 8px; padding-inline: 3px; background: #fff; color: #596459; font-size: 11px; }
	.remove-device-form input[type='password'] { width: 100%; min-height: 40px; padding: 8px 10px; border: 1px solid #b6bcb6; border-radius: 5px; }
	.remove-device-form input[type='password']::placeholder { color: #687068; }
	.remove-device-form .settings-error { color: #aa2e25; }
	.remove-device-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-top: 16px; }
	.remove-device-actions button { min-width: 92px; }

	@media (max-width: 530px) {
		.settings-grid { grid-template-columns: minmax(0, 1fr); min-height: 0; }
		.settings-navigation { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; padding: 12px 14px 0; border-right: 0; border-bottom: 1px solid #ebedeb; }
		.settings-navigation h2 { padding: 0; }
		.settings-tabs { grid-column: 1 / -1; grid-row: 2; grid-template-columns: 1fr 1fr; margin-top: 8px; }
		.settings-sign-out { grid-column: 2; grid-row: 1; margin: 0; padding: 0; }
		.settings-sign-out button { padding-inline: 6px; }
		.settings-content { padding-inline: 14px; }
		.settings-devices li > button { margin-left: auto; }
	}
</style>
