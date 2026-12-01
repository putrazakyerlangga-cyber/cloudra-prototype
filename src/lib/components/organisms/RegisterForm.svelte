<script lang="ts">
	import CloudraMark from '#lib/components/atoms/CloudraMark.svelte';

	let validEmail = $state(false);
	let status = $state('');

	function updateEmail(event: Event & { currentTarget: HTMLInputElement }) {
		validEmail = event.currentTarget.validity.valid;
		status = '';
	}

	function register(event: SubmitEvent) {
		event.preventDefault();
		status = 'Demo registration complete.';
	}
</script>

<section class="register-card" aria-labelledby="register-title">
	<div class="register-mark"><CloudraMark /></div>
	<h1 id="register-title">Create Cloudra Account</h1>

	<form onsubmit={register}>
		<label class="sr-only" for="register-email">Email address</label>
		<input
			id="register-email"
			name="email"
			type="email"
			autocomplete="email"
			placeholder="Enter your email"
			required
			oninput={updateEmail}
			onchange={updateEmail}
		/>
		<button class="register-submit" type="submit" disabled={!validEmail}>Register</button>
	</form>

	<p class="sign-in">Already have an account? <button type="button" onclick={() => (status = 'Sign in is unavailable in this preview.')}>Sign in</button></p>
	{#if status}<p class="register-status" role="status">{status}</p>{/if}
</section>

<style>
	.register-card {
		width: min(396px, 100%);
		padding: 22px;
		border: 1px solid #eceeec;
		border-radius: 12px;
		background: #fff;
		box-shadow: 0 5px 16px #22282212;
	}

	.register-mark {
		display: flex;
		--cloudra-mark-width: 42px;
		--cloudra-mark-background: linear-gradient(135deg, #ff9f0b, #f45135);
	}

	h1 { margin-top: 20px; font-size: 23px; font-weight: 650; line-height: 1.3; letter-spacing: -.035em; }
	form { display: grid; gap: 18px; margin-top: 20px; }

	input {
		width: 100%;
		min-height: 46px;
		padding: 8px;
		border: 1px solid #eceeec;
		border-radius: 5px;
		background: #fff;
		font-size: 14px;
	}

	input::placeholder { color: #6c746d; }

	.register-submit {
		min-height: 40px;
		padding: 7px 12px;
		border-radius: 4px;
		background: #ff5800;
		color: #fff;
		font-size: 13px;
		font-weight: 600;
		cursor: pointer;
	}

	.register-submit:enabled:hover { background: #e94c00; }
	.register-submit:disabled { background: #cdd0ce; color: #555d56; cursor: not-allowed; }
	.sign-in, .register-status { margin-top: 8px; color: #646d65; text-align: center; font-size: 12px; }
	.sign-in button { color: #b23b00; font-weight: 600; cursor: pointer; }
	.sign-in button:hover { text-decoration: underline; }
	:focus-visible { outline: 2px solid #c64700; outline-offset: 2px; }
</style>
