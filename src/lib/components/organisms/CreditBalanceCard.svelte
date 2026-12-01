<script lang="ts">
	import CloudraMark from '#lib/components/atoms/CloudraMark.svelte';
	import { formatRupiah } from '#lib/format-rupiah.js';

	let { balance }: { balance: number } = $props();
	let autoPay = $state(true);
</script>

<section class="credit-panel credit-balance-card" aria-labelledby="credit-balance-heading">
	<div class="credit-heading">
		<h2 id="credit-balance-heading">Cloudra Credit</h2>
		<CloudraMark />
	</div>

	<div class="balance-details">
		<p class="credit-label">Your balance</p>
		<p class="balance" aria-live="polite">{formatRupiah(balance)}</p>
	</div>

	<label class="auto-pay">
		<input type="checkbox" bind:checked={autoPay} aria-describedby="auto-pay-description" />
		<span>
			<span class="auto-pay-label">Pay renewals automatically from credit</span>
			<small id="auto-pay-description">A renewal invoice is paid from your balance when it covers the full amount.</small>
		</span>
	</label>
</section>

<style>
	.credit-balance-card {
		display: flex;
		flex-direction: column;
		min-height: 330px;
		border-radius: 18px;
	}

	.credit-balance-card::before {
		content: '';
		position: absolute;
		right: -123px;
		bottom: -33px;
		z-index: -1;
		width: 245px;
		height: 265px;
		background: #ffe4cf28;
		clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%, 50% 0, 50% 23%, 22% 38%, 22% 63%, 50% 78%, 78% 63%, 78% 38%, 50% 23%);
	}

	.balance-details { margin: 22px 0 24px; }
	.balance-details .balance { margin-top: 8px; }

	.auto-pay {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		margin-top: auto;
		padding: 12px 14px;
		border: 1px solid #fff4e74a;
		border-radius: 10px;
		background: #fff1e223;
		cursor: pointer;
	}

	.auto-pay input { width: 16px; height: 16px; flex: none; accent-color: #fff; }
	.auto-pay-label { display: block; font-size: 12px; font-weight: 600; }
	.auto-pay small { display: block; margin-top: 2px; color: #ffddc7; font-size: 11px; line-height: 1.45; }

	@media (max-width: 620px) {
		.credit-balance-card { min-height: 260px; }
	}
</style>
