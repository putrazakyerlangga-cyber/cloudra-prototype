<main class="welcome" aria-labelledby="welcome-title">
	<div class="welcome-content">
		<h1 id="welcome-title">Welcome to Cloudra</h1>
		<div class="welcome-details">
			<p>Your account setup is complete. You can now access your dashboard and start managing your VPS and servers.</p>
			<a href="/dashboard">Go To Dashboard</a>
		</div>
	</div>
</main>

<style>
	.welcome {
		display: grid;
		place-items: center;
		min-height: 100svh;
		padding: 28px 20px;
		background: #262626;
		color: #fff;
		font: 16px/1.5 Inter, 'Segoe UI', sans-serif;
		text-align: center;
	}

	.welcome-content {
		position: relative;
		display: grid;
		justify-items: center;
		gap: 16px;
		--intro-offset: 51px;
	}

	h1 {
		width: fit-content;
		background: linear-gradient(90deg, #ffac09, #ff7056);
		background-clip: text;
		color: transparent;
		font-size: clamp(34px, 4.45vw, 64px);
		font-weight: 500;
		line-height: 1.12;
		letter-spacing: -.035em;
		text-wrap: balance;
	}

	.welcome-details { display: grid; justify-items: center; gap: 20px; }
	p { max-width: 60rem; text-wrap: pretty; }
	a {
		display: grid;
		place-items: center;
		min-width: 168px;
		min-height: 42px;
		padding: 8px 18px;
		border-radius: 4px;
		background: #fff;
		color: #202522;
		font-size: 13px;
		font-weight: 650;
	}

	a:hover { background: #ffede0; }
	a:focus-visible { outline: 2px solid #ffb237; outline-offset: 4px; }

	@media (prefers-reduced-motion: no-preference) {
		.welcome { animation: darken 1.65s ease-out both; }
		h1 { animation: reveal-title 1.65s ease-out both; }
		.welcome-details { animation: reveal-details 350ms ease-out 1.65s both; }
		.welcome:focus-within,
		.welcome:focus-within :is(h1, .welcome-details) { animation: none; }
	}

	@keyframes darken {
		0%, 56% { background-color: white; }
		100% { background-color: #262626; }
	}

	@keyframes reveal-title {
		0%, 10% { opacity: 0; color: #202522; transform: translateY(calc(var(--intro-offset) + 8px)); }
		29%, 37% { opacity: 1; color: #202522; transform: translateY(var(--intro-offset)); }
		56% { opacity: 1; color: #d94900; transform: translateY(var(--intro-offset)); }
		100% { opacity: 1; color: transparent; transform: translateY(0); }
	}

	@keyframes reveal-details {
		from { opacity: 0; transform: translateY(8px); }
		to { opacity: 1; transform: translateY(0); }
	}

	@media (forced-colors: active) {
		.welcome, h1, .welcome-details { animation: none; }
		h1 { color: CanvasText; }
	}

	@media (max-width: 430px) {
		.welcome-content { --intro-offset: 75px; }
	}
</style>
