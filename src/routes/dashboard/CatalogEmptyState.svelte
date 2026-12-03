<script lang="ts">
	let { heading, description, art, action, onAction, accent = false, compact = false }: {
		heading: string;
		description: string;
		art: string;
		action: string;
		onAction: () => void;
		accent?: boolean;
		compact?: boolean;
	} = $props();
	const headingId = $props.id();
</script>

<section class="empty-platform" class:empty-accent={accent || compact} class:compact aria-labelledby={headingId}>
	<div>
		<h2 id={headingId}>{heading}</h2>
		<p>{description}</p>
		<button type="button" class="deploy-button order-button" onclick={onAction}>{action}</button>
	</div>
	<img src={art} alt="" width="1254" height="1254" />
</section>

<style>
	.empty-platform {
		display: flex;
		min-height: 378px;
		align-items: center;
		justify-content: space-between;
		gap: 22px;
		padding: 24px 36px 24px 32px;
		border: 1px solid #ffb084;
		border-radius: 13px;
		background: linear-gradient(180deg, #fff 70%, #ffe0ce);
		box-shadow: 0 11px 24px #bb4d2120;
	}
	.empty-platform h2 { font-size: clamp(24px, 2.55vw, 36px); font-weight: 600; letter-spacing: -.04em; }
	.empty-platform p { max-width: 400px; margin: 16px 0 13px; color: var(--muted); line-height: 1.45; }
	.empty-platform img { display: block; flex: none; width: clamp(170px, 26vw, 318px); max-width: 40%; height: auto; object-fit: contain; }
	.empty-platform .order-button { width: max-content; max-width: 100%; padding-inline: 24px; font-size: 13px; }
	.empty-accent { border-color: var(--orange); box-shadow: 0 9px 16px #bd421f30; }
	.compact { min-height: clamp(290px, 25vw, 378px); }
	.compact p { margin-block: 12px; }
	.compact img { width: clamp(148px, 22vw, 276px); }
	.compact .order-button { min-width: 112px; }

	@media (max-width: 760px) {
		.empty-platform { min-height: 290px; padding: 24px; }
	}
	@media (max-width: 480px) {
		.empty-platform { flex-direction: column-reverse; align-items: flex-start; gap: 4px; }
		.empty-platform img { align-self: center; width: 148px; max-width: 75%; }
		.empty-platform p { margin: 10px 0 16px; }
		.compact img { width: clamp(148px, 22vw, 276px); }
		.compact p { margin-block: 12px; }
	}
</style>
