<script lang="ts">
	import { page } from '$app/state';

	const notFound = $derived(page.status === 404);
	const title = $derived(notFound ? 'Page Not Found' : 'Something Went Wrong');
</script>

<svelte:head>
	<title>{page.status} · {title} | Cloudra</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="error-page">
	<section aria-labelledby="error-title">
		{#if notFound}
			<img src="/cloudra-404.png" alt="" width="1816" height="866" />
		{:else}
			<p class="error-status">{page.status}</p>
		{/if}
		<h1 id="error-title">{title}</h1>
		<p class="error-message">
			{notFound ? 'The page you’re looking for doesn’t exist or may have been moved.' : page.error?.message ?? 'An unexpected error occurred.'}
		</p>
		<a href="/dashboard">Back to Dashboard</a>
	</section>
</main>

<style>
	.error-page {
		display: grid;
		min-height: 100svh;
		place-items: center;
		padding: 32px 20px;
		background: linear-gradient(180deg, #fff 62%, #fff8f4 79%, #ffddcc 100%);
		color: #292b29;
		font-family: Inter, 'Segoe UI', sans-serif;
		text-align: center;
	}

	section { width: min(100%, 1120px); }
	img { display: block; width: min(100%, clamp(285px, 35.5vw, 1120px)); height: auto; margin: 0 auto 10px; filter: drop-shadow(0 12px 16px #dd6f432c); }
	h1 {
		display: inline-block;
		margin: 0;
		background: linear-gradient(100deg, #c66a00, #c64338);
		background-clip: text;
		color: transparent;
		font-size: clamp(30px, 2.48vw, 70px);
		font-weight: 650;
		line-height: 1.12;
		letter-spacing: -.035em;
	}

	.error-status { margin-bottom: 8px; color: #a34d10; font-size: 17px; font-weight: 650; }
	.error-message { margin: clamp(12px, 1.4vw, 34px) auto 0; font-size: clamp(15px, 1.12vw, 32px); line-height: 1.45; text-wrap: pretty; }
	a {
		display: inline-flex;
		min-height: 44px;
		align-items: center;
		justify-content: center;
		margin-top: clamp(14px, 1vw, 28px);
		padding: clamp(9px, .85vw, 24px) clamp(20px, 1.6vw, 48px);
		border-radius: 6px;
		background: #cc4500;
		color: #fff;
		box-shadow: 0 10px 25px #d65a3435;
		font-size: clamp(14px, .99vw, 27px);
		font-weight: 650;
	}

	a:hover { background: #ad3900; }
	a:focus-visible { outline: 2px solid #a43600; outline-offset: 4px; }
	@media (forced-colors: active) {
		h1 { background: none; color: CanvasText; }
		a { border: 1px solid LinkText; }
	}
</style>
