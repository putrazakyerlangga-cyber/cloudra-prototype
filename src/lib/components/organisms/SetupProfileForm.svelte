<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { profileLimits, type RegionGroups, type SetupProfile } from '#lib/setup-profile.js';

	let { profile = $bindable(), regions, submit, busy, interactive }: {
		profile: SetupProfile;
		regions: RegionGroups;
		submit: SubmitFunction;
		busy: boolean;
		interactive: boolean;
	} = $props();
</script>

<form method="POST" use:enhance={submit}>
	{#snippet textField(key: 'firstName' | 'lastName' | 'taxNumber' | 'phone', label: string, autocomplete?: 'given-name' | 'family-name' | 'tel')}
		<label class="field">
			<span>{label}</span>
			<input name={key} type={key === 'phone' ? 'tel' : 'text'} {autocomplete}
				placeholder={label} maxlength={profileLimits[key]} required={key === 'firstName'}
				bind:value={profile[key]} />
		</label>
	{/snippet}
	{#snippet locationField(key: 'province' | 'city' | 'district', label: string, parent: string, disabled = false)}
		<label class="field outlined">
			<span>{label}</span>
			<select name={key} {disabled} bind:value={profile[key]} onchange={() => {
				if (key === 'province') profile.city = '';
				if (key !== 'district') profile.district = '';
			}}>
				<option value="">Select {label.toLowerCase()}</option>
				{#each regions[parent] ?? [] as [code, place] (code)}
					<option value={code}>{place}</option>
				{/each}
			</select>
		</label>
	{/snippet}

	{@render textField('firstName', 'First Name', 'given-name')}
	{@render textField('lastName', 'Last Name', 'family-name')}
	{@render textField('taxNumber', 'Tax Number')}
	{@render textField('phone', 'Phone Number', 'tel')}
	<label class="field outlined">
		<span>Country</span>
		<select name="country" autocomplete="country">
			<option value="ID">Indonesia</option>
		</select>
	</label>
	{@render locationField('province', 'Province', '')}
	{@render locationField('city', 'City', profile.province, !profile.province)}
	{@render locationField('district', 'District', profile.city, !profile.city)}
	<label class="field address">
		<span>Address</span>
		<textarea name="address" autocomplete="street-address" placeholder="Address"
			maxlength={profileLimits.address} bind:value={profile.address}></textarea>
	</label>
	<div class="actions">
		<a href="/setup-password?edit=1">Back</a>
		<button type="submit" disabled={busy || (interactive && !profile.firstName.trim())}>Setup Profile</button>
	</div>
</form>

<style>
	form {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 11px 10px;
		margin-top: 19px;
	}

	.field { position: relative; display: block; min-width: 0; }
	.field span {
		position: absolute;
		z-index: 1;
		top: 0;
		left: 8px;
		padding: 0 4px;
		background: #fff;
		color: #59635c;
		font-size: 11px;
		line-height: 1;
		opacity: 0;
		transform: translateY(-50%);
		pointer-events: none;
	}

	.field:focus-within span,
	.field:has(:not(:placeholder-shown):is(input, textarea)) span,
	.outlined span { opacity: 1; }

	input, select, textarea {
		display: block;
		width: 100%;
		min-height: 44px;
		padding: 9px 11px;
		border: 1px solid #dde1dd;
		border-radius: 5px;
		background-color: #fff;
		color: #202522;
		font-size: 14px;
	}

	select {
		appearance: auto;
		padding-right: 14px;
		border-color: #bfc5bf;
		text-overflow: ellipsis;
	}

	select:disabled { color: #59635c; background-color: #fafbfa; }
	input::placeholder, textarea::placeholder { color: #6e7871; }
	:focus-within > :is(input, textarea)::placeholder { opacity: 0; }
	:focus-visible { outline: 2px solid #c64700; outline-offset: 2px; }
	.address, .actions { grid-column: 1 / -1; }
	textarea { min-height: 116px; resize: vertical; }
	.actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 9px; margin-top: 6px; }
	.actions :is(a, button) {
		display: grid;
		place-items: center;
		min-height: 40px;
		min-width: 98px;
		padding: 8px 15px;
		border-radius: 4px;
		font-size: 13px;
		font-weight: 650;
	}

	.actions a { background: #f1f3f1; color: #202522; }
	.actions a:hover { background: #e5e8e5; }
	.actions button { background: #d94900; color: white; cursor: pointer; }
	.actions button:enabled:hover { background: #bc4000; }
	.actions button:disabled { background: #cdd0ce; color: #4b554d; cursor: not-allowed; }

	@media (max-width: 430px) {
		form { grid-template-columns: minmax(0, 1fr); row-gap: 9px; }
		textarea { min-height: 96px; }
	}
</style>
