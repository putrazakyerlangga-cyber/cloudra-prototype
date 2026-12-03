<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import { maxPasswordLength } from '#lib/password-rules.js';

	let {
		label, name, placeholder = label, variant = 'settings',
		value = $bindable(''), input = $bindable<HTMLInputElement | undefined>(),
		autocomplete = 'new-password', disabled = false, invalid = false, descriptionId, floatingLabel = false
	}: {
		label: string;
		name: string;
		placeholder?: string;
		variant?: 'settings' | 'auth';
		value: string;
		input?: HTMLInputElement;
		autocomplete?: 'new-password' | 'current-password';
		disabled?: boolean;
		invalid?: boolean;
		descriptionId?: string;
		floatingLabel?: boolean;
	} = $props();

	const id = $props.id();
	let visible = $state(false);
	const toggleLabel = $derived(`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`);
</script>

<div class="password-field" class:auth={variant === 'auth'}>
	<label for={id} class:sr-only={!value || (variant === 'auth' && !floatingLabel)}>{label}</label>
	<input {id} {name} type={visible ? 'text' : 'password'} {autocomplete} {placeholder}
		spellcheck={false} autocapitalize="off" maxlength={maxPasswordLength} required {disabled}
		aria-invalid={invalid || undefined} aria-describedby={descriptionId} bind:value bind:this={input} />
	<button class="password-visibility" type="button" aria-label={toggleLabel} title={toggleLabel}
		aria-controls={id} {disabled} onclick={() => (visible = !visible)}>
		<Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
	</button>
</div>

<style>
	.password-field { position: relative; }
	label { position: absolute; top: -8px; left: 42px; padding-inline: 3px; background: #fff; color: #596459; font-size: 11px; }
	input { width: 100%; min-height: 42px; padding: 8px 10px 8px 46px; border: 1px solid #c4c9c4; border-radius: 5px; font-size: 13px; }
	input::placeholder { color: #687068; }
	input::-ms-reveal { display: none; }
	.password-visibility { position: absolute; inset: 3px auto 3px 3px; display: grid; width: 38px; place-items: center; border-radius: 4px; color: #596459; }
	.password-visibility:enabled:hover { background: #f2f3f2; color: #252825; }
	.password-visibility:disabled { opacity: .6; }
	.auth input { min-height: 45px; padding: 9px 46px 9px 11px; border-color: #dde1dd; background: #fff; font-size: 14px; }
	.auth input::placeholder { color: #6e7871; }
	.auth label { left: 9px; }
	.auth .password-visibility { inset: 3px 3px 3px auto; cursor: pointer; }
	.auth :focus-visible { outline: 2px solid #c64700; outline-offset: 2px; }
</style>
