<script lang="ts">
	import RegisterForm from '#lib/components/organisms/RegisterForm.svelte';
</script>

<svelte:head>
	<title>Register | Cloudra</title>
	<meta name="description" content="Create a Cloudra account." />
</svelte:head>

<main class="register-page">
	<div class="register-content">
		<RegisterForm />
	</div>

	<div class="register-visual">
		<img
			src="/Frame%204.png"
			width="771"
			height="1024"
			alt="Welcome to Cloudra. Access your VPS and servers with a secure, reliable cloud platform built for business."
			fetchpriority="high"
		/>
	</div>
</main>

<style>
	.register-page {
		display: grid;
		grid-template-columns: 46.46% minmax(0, 1fr);
		min-height: 100svh;
		color: #131613;
		font: 14px/1.4 Inter, "Segoe UI", sans-serif;
	}

	.register-content {
		display: grid;
		place-items: center;
		padding: 32px 24px;
		background: linear-gradient(180deg, #fff 68%, #fff8f4 82%, #ffddca);
	}

	.register-visual { position: relative; min-width: 0; background: #a8362c; }
	.register-visual img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: fill; }

	@media (max-width: 740px) {
		.register-page { grid-template-columns: minmax(0, 1fr); }
		.register-content { min-height: min(76svh, 560px); padding: 32px 20px; }
		.register-visual { aspect-ratio: 771 / 1024; }
	}
</style>
