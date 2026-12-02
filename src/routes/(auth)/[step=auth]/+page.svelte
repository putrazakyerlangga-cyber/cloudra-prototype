<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import CloudraMark from '#lib/components/atoms/CloudraMark.svelte';
	import PasswordChecklist from '#lib/components/atoms/PasswordChecklist.svelte';
	import SetupProfileForm from '#lib/components/organisms/SetupProfileForm.svelte';
	import WelcomeScreen from '#lib/components/templates/WelcomeScreen.svelte';
	import { isValidPassword, maxPasswordLength } from '#lib/password-rules.js';
	import type { SetupProfile } from '#lib/setup-profile.js';
	import { untrack } from 'svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const titles = {
		login: 'Sign in',
		register: 'Create Cloudra Account',
		'check-email': 'Check Your Email',
		'verify-email': 'Verify Your Email',
		'account-verified': 'Account Verified!',
		'setup-password': 'Set Up Your Password',
		'setup-profile': 'Complete Your Account Information',
		welcome: 'Welcome to Cloudra',
		'forgot-password': 'Forgot Your Password?',
		'reset-password': 'Reset Your Password'
	};
	const emailVisual = ['check-email', 'verify-email', 'account-verified', 'forgot-password'];
	const verifiedCopy = 'Your email has been successfully verified. Let’s finish setting up your Cloudra account.';

	let email = $state('');
	let password = $state('');
	let confirmation = $state('');
	const emptyProfile: SetupProfile = {
		firstName: '', lastName: '', taxNumber: '', phone: '',
		province: '', city: '', district: '', address: ''
	};
	let profile = $state<SetupProfile>(untrack(() => form && 'profile' in form && form.profile
		? form.profile as SetupProfile : { ...emptyProfile }));
	let showPassword = $state(false);
	let busy = $state(false);
	let interactive = $state(false);

	const step = $derived(data.step);
	const registering = $derived(step === 'register');
	const signingIn = $derived(step === 'login');
	const resetting = $derived(step === 'reset-password');
	const requestedReset = $derived(data.emailPurpose === 'reset');
	const progress = $derived(step === 'setup-password' || step === 'setup-profile');
	const singleColumn = $derived(progress || (resetting && !data.followingLink));
	const emailArt = $derived(emailVisual.includes(step) || resetting);
	const validEmail = $derived(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));
	const validPassword = $derived(isValidPassword(password) && password === confirmation);

	$effect(() => {
		email = untrack(() => form && 'email' in form && typeof form.email === 'string' ? form.email : '');
		password = '';
		confirmation = '';
		if (data.step !== 'setup-password' && data.step !== 'setup-profile') profile = { ...emptyProfile };
		showPassword = false;
		interactive = Boolean(data.step);
	});

	const submit: SubmitFunction = () => {
		busy = true;
		return async ({ update }) => {
			try {
				await update({ reset: false });
			} finally {
				busy = false;
			}
		};
	};
</script>

<svelte:head>
	<title>{titles[step]} | Cloudra</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

{#if step === 'welcome'}
	<WelcomeScreen />
{:else}
	<main class="auth-page" class:single-column={singleColumn}>
		<div class="auth-content">
			{#key step}
				{@render authCard()}
			{/key}
		</div>

		{#if !singleColumn}
			{#if registering}
				<div class="register-art" aria-hidden="true"></div>
			{:else}
				<aside class="auth-visual" aria-hidden="true">
					<img src={emailArt ? '/cloudra-email.png' : '/cloudra-login.png'} alt="" fetchpriority="high" />
					<div class="visual-mark"><CloudraMark /></div>
					<div class="visual-copy">
						{#if step === 'forgot-password' || resetting || (step === 'check-email' && requestedReset)}
							<h2>Get Back Into Your Account</h2>
							<p>Follow the link in your email to reset your Cloudra password.</p>
						{:else if emailArt}
							<h2>Complete Your Verification</h2>
							<p>Click the verification link in your email to activate your Cloudra account.</p>
						{:else}
							<h2>Your Reliable Cloud Hosting</h2>
							<p>Access your VPS and cloud services through a secure, reliable platform built for your business needs.</p>
						{/if}
					</div>
				</aside>
			{/if}
		{/if}
	</main>
{/if}

{#snippet authCard()}
	<section class="auth-card" class:profile-card={step === 'setup-profile'} aria-labelledby="auth-title">
		<div class="auth-mark"><CloudraMark /></div>
		{#if progress}
			<div class="progress" role="img" aria-label={step === 'setup-profile' ? 'Step 2 of 2' : 'Step 1 of 2'}>
				<span class="active"></span><span class:active={step === 'setup-profile'}></span>
			</div>
		{/if}
		<h1 id="auth-title">{titles[step]}</h1>

		{#if signingIn || registering || step === 'forgot-password'}
			{#if data.passwordChanged}<p class="notice" role="status">Password updated. Sign in with your new password.</p>{/if}
			{#if step === 'forgot-password'}
				<p>Enter your email address to receive a password reset link.</p>
			{/if}
			<form method="POST" use:enhance={submit}>
				<label class="sr-only" for="auth-email">Email address</label>
				<input id="auth-email" name="email" type="email" autocomplete={signingIn ? 'username' : 'email'}
					placeholder="Enter your email" maxlength="254" required bind:value={email} />

				{#if signingIn}
					<div class="password-field">
						<label class="sr-only" for="auth-password">Password</label>
						<input id="auth-password" name="password" type={showPassword ? 'text' : 'password'}
							autocomplete="current-password" placeholder="Enter password" maxlength={maxPasswordLength}
							required bind:value={password} />
						<button type="button" class="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'}
							onclick={() => (showPassword = !showPassword)}>{showPassword ? 'Hide' : 'Show'}</button>
					</div>
					<a class="forgot-link" href="/forgot-password">Forgot password?</a>
				{/if}
				<button class="submit" type="submit" disabled={busy || (interactive && (!validEmail || (signingIn && !password)))}>
					{signingIn ? 'Sign in' : registering ? 'Register' : 'Send Reset Link'}
				</button>
			</form>
			{#if signingIn}
				<p class="footnote">Don’t have an account? <a href="/register">Create account</a></p>
			{:else if registering}
				<p class="footnote">Already have an account? <a href="/login">Sign in</a></p>
			{:else}
				<p class="footnote"><a href="/login">Back to sign in</a></p>
			{/if}
		{:else if step === 'check-email'}
			{#if requestedReset}
				<p>If a Cloudra account uses <strong>{data.email}</strong>, you’ll receive a link to reset your password.</p>
			{:else}
				<p>Check <strong>{data.email}</strong> for a verification link. Open it to continue setting up your account.</p>
			{/if}
			<form class="resend" method="POST" use:enhance={submit}>
				<span>Didn’t get the email?</span>
				<button type="submit" disabled={busy}>Resend email</button>
			</form>
			{#if data.previewLink}<p class="notice"><a href={data.previewLink}>Open local email preview</a></p>{/if}
			<p class="footnote left"><a href={requestedReset ? '/forgot-password' : '/register'}>Use a different email</a></p>
		{:else if data.followingLink}
			{#if data.linkToken}
				<p>{resetting ? 'Continue to choose a new password for your Cloudra account.' : 'Confirm your email to continue setting up your Cloudra account.'}</p>
				<form method="POST" use:enhance={submit}>
					<input type="hidden" name="token" value={data.linkToken} />
					<button class="submit" type="submit" disabled={busy}>{resetting ? 'Continue' : 'Verify Email'}</button>
				</form>
			{:else}
				<p>{data.linkError}</p>
				<a class="submit action-link" href={resetting ? '/forgot-password' : '/register'}>Request a New Link</a>
			{/if}
		{:else if step === 'account-verified'}
			<p>{verifiedCopy}</p>
			<a class="submit action-link" href="/setup-password">Setup Password</a>
		{:else if step === 'setup-password' || resetting}
			<p>{resetting ? 'Choose a new password for your Cloudra account.' : verifiedCopy}</p>
			<form method="POST" use:enhance={submit}>
				<label class="sr-only" for="new-password">New password</label>
				<input id="new-password" name="password" type="password" autocomplete="new-password"
					placeholder="Enter your new password" maxlength={maxPasswordLength} required bind:value={password} />
				<label class="sr-only" for="confirmation">Confirm password</label>
				<input id="confirmation" name="confirmation" type="password" autocomplete="new-password"
					placeholder="Re-enter your password" maxlength={maxPasswordLength} required bind:value={confirmation} />
				<PasswordChecklist value={password} />
				{#if confirmation && password !== confirmation}<p class="error">Passwords do not match.</p>{/if}
				<button class="submit" type="submit" disabled={busy || (interactive && !validPassword)}>{resetting ? 'Reset Password' : 'Setup Profile'}</button>
			</form>
		{:else if step === 'setup-profile' && data.regions}
			<p>Add your details to finish setting up your Cloudra account.</p>
			<SetupProfileForm bind:profile regions={data.regions} {submit} {busy} {interactive} />
		{/if}
		{#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
		{#if form?.notice}<p class="notice" role="status">{form.notice}</p>{/if}
	</section>
{/snippet}

<style>
	.auth-page {
		display: grid;
		grid-template-columns: 46.46% minmax(0, 1fr);
		min-height: 100svh;
		color: #202522;
		font: 14px/1.45 Inter, 'Segoe UI', sans-serif;
	}

	.single-column { grid-template-columns: minmax(0, 1fr); }
	.auth-content {
		display: grid;
		place-items: center;
		padding: 36px 24px;
		background: linear-gradient(180deg, #fff 66%, #fffaef 81%, #ffecc8);
	}

	.auth-card {
		width: min(396px, 100%);
		padding: 22px;
		border: 1px solid #eceeec;
		border-radius: 12px;
		background: #fff;
		box-shadow: 0 5px 16px #22282212;
		overflow-wrap: anywhere;
	}

	.auth-mark { display: flex; --cloudra-mark-width: 42px; --cloudra-mark-background: linear-gradient(135deg, #ff9f0b, #f45135); }
	.profile-card { width: min(568px, 100%); }
	h1 { margin-top: 18px; font-size: 23px; font-weight: 650; line-height: 1.25; letter-spacing: -.035em; }
	p { margin-top: 10px; color: #59635c; }
	strong { color: #303733; font-weight: 650; }
	form { display: grid; gap: 12px; margin-top: 19px; }

	input:not([type='hidden']) {
		width: 100%;
		min-height: 45px;
		padding: 9px 11px;
		border: 1px solid #dde1dd;
		border-radius: 5px;
		background: #fff;
		font-size: 14px;
	}

	input::placeholder { color: #6e7871; }
	.password-field { position: relative; }
	.password-field input { padding-right: 60px; }
	.password-toggle { position: absolute; top: 0; right: 4px; height: 100%; padding: 0 8px; color: #59635c; font-size: 12px; cursor: pointer; }
	a, .resend button { color: #ad3d00; font-weight: 650; }
	a:hover, .resend button:enabled:hover, .password-toggle:hover { text-decoration: underline; }
	.forgot-link { justify-self: end; margin-top: -5px; font-size: 12px; }

	.submit {
		display: grid;
		place-items: center;
		width: 100%;
		min-height: 41px;
		padding: 8px 12px;
		border-radius: 4px;
		background: #d94900;
		color: #fff;
		font-size: 13px;
		font-weight: 650;
		cursor: pointer;
	}

	.submit:enabled:hover, .action-link:hover { background: #bc4000; text-decoration: none; }
	.submit:disabled { background: #cdd0ce; color: #4b554d; cursor: not-allowed; }
	.action-link { margin-top: 18px; }
	.footnote { margin-top: 10px; text-align: center; font-size: 12px; }
	.footnote.left { text-align: left; }
	.resend { display: flex; align-items: baseline; gap: 5px; flex-wrap: wrap; margin-top: 13px; color: #59635c; font-size: 12px; }
	.resend button { cursor: pointer; }
	.resend button:disabled { opacity: .65; cursor: wait; }
	.error, .notice { font-size: 13px; }
	.error { color: #a72017; }
	.notice { color: #424b44; }
	:focus-visible { outline: 2px solid #c64700; outline-offset: 2px; }

	.progress { display: flex; gap: 8px; margin-top: 20px; }
	.progress + h1 { margin-top: 14px; }
	.progress span { flex: 1; height: 4px; border-radius: 2px; background: #e3e6e3; }
	.progress .active { background: #ffbe52; }
	:global(.password-rules) + .submit { margin-top: 5px; }

	.auth-visual, .register-art { position: relative; min-width: 0; min-height: 500px; background: #9a3c2e; }
	.register-art { background: #9a3c2e url('/Frame%204.png') center / 100% 100% no-repeat; }
	.auth-visual { display: flex; flex-direction: column; justify-content: space-between; isolation: isolate; padding: clamp(26px, 3vw, 58px); }
	.auth-visual img, .auth-visual::after { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; }
	.auth-visual img { object-fit: cover; }
	.auth-visual::after { content: ''; background: linear-gradient(180deg, transparent 49%, #3b110b25 63%, #3b110bde 100%); }
	.visual-mark { --cloudra-mark-width: 52px; --cloudra-mark-background: white; }
	.visual-copy { color: #fff; }
	.visual-copy h2 { font-size: clamp(27px, 3.1vw, 48px); line-height: 1.12; letter-spacing: -.04em; font-weight: 650; text-wrap: balance; }
	.visual-copy p { max-width: 620px; margin-top: 14px; color: #fff; font-size: clamp(15px, 1.35vw, 21px); }

	@media (max-width: 740px) {
		.auth-page { grid-template-columns: minmax(0, 1fr); }
		.auth-content { min-height: min(76svh, 620px); padding: 28px 18px; }
		.single-column .auth-content { min-height: 100svh; }
		.auth-visual, .register-art { min-height: 0; aspect-ratio: 4 / 5; }
		.register-art { background-size: cover; background-position: center bottom; }
	}
</style>
