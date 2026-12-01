<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import { isValidTopUp, maximumTopUp, minimumTopUp } from '#lib/credit-amount.js';
	import { formatRupiah } from '#lib/format-rupiah.js';

	let { balance, topUps, onPurchase }: {
		balance: number;
		topUps: readonly number[];
		onPurchase: (amount: number) => void;
	} = $props();

	const amountRange = `${formatRupiah(minimumTopUp)} – ${formatRupiah(maximumTopUp)}`;

	let dialog: HTMLDialogElement;
	let preset = $state<number>();
	let customAmount = $state<number>();
	let acceptedTerms = $state(false);
	let amount = $derived(preset ?? customAmount);
	let validAmount = $derived(isValidTopUp(amount) ? amount : undefined);
	let amountError = $derived(customAmount !== undefined && validAmount === undefined);

	export function open(initialAmount: number) {
		preset = topUps.includes(initialAmount) ? initialAmount : undefined;
		customAmount = preset === undefined ? initialAmount : undefined;
		acceptedTerms = false;
		dialog.showModal();
	}

	function selectPreset(nextAmount: number) {
		preset = nextAmount;
		customAmount = undefined;
	}

	function enterAmount() {
		preset = undefined;
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!dialog.open || !acceptedTerms || validAmount === undefined) return;
		dialog.close();
		onPurchase(validAmount);
	}
</script>

<dialog class="buy-credit-dialog" bind:this={dialog} aria-labelledby="buy-credit-heading">
	<header class="buy-credit-header">
		<h2 id="buy-credit-heading">Buy credit</h2>
		<button class="buy-credit-close" type="button" aria-label="Close buy credit" onclick={() => dialog.close()}>
			<Icon name="close" size={17} />
		</button>
	</header>

	<form class="buy-credit-form" onsubmit={submit}>
		<dl class="balance-summary" aria-live="polite">
			<div><dt>Current balance</dt><dd>{formatRupiah(balance)}</dd></div>
			<div><dt>Top-up</dt><dd>{validAmount === undefined ? '—' : formatRupiah(validAmount)}</dd></div>
			<div class="balance-total">
				<dt>Balance after top-up</dt>
				<dd>{validAmount === undefined ? '—' : formatRupiah(balance + validAmount)}</dd>
			</div>
		</dl>

		<fieldset class="preset-amounts">
			<legend>Choose an amount</legend>
			<div class="preset-grid" class:extra-presets={topUps.length > 4}>
				{#each topUps as option (option)}
					<button type="button" aria-pressed={preset === option} onclick={() => selectPreset(option)}>
						{formatRupiah(option)}
					</button>
				{/each}
			</div>
		</fieldset>

		<div class="custom-amount">
			<input
				type="number"
				inputmode="numeric"
				min={minimumTopUp}
				max={maximumTopUp}
				step="1"
				aria-label="Custom top-up amount in rupiah"
				aria-invalid={amountError}
				aria-describedby={amountError ? 'buy-credit-amount-error' : undefined}
				placeholder={`Or enter an amount (${amountRange})`}
				bind:value={customAmount}
				oninput={enterAmount}
			/>
			{#if amountError}
				<p class="amount-error" id="buy-credit-amount-error">Enter a whole amount between {amountRange}.</p>
			{/if}
		</div>

		<label class="credit-terms">
			<input type="checkbox" bind:checked={acceptedTerms} />
			<span>I agree to the Cloudra Credit terms: credit can only be used for Cloudra products and cannot be cashed out, refunded or transferred.</span>
		</label>

		<p class="payment-note">Demo top-up. No payment is processed.</p>

		<footer class="buy-credit-actions">
			<button class="cancel-credit" type="button" onclick={() => dialog.close()}>Cancel</button>
			<button class="submit-credit" type="submit" disabled={!acceptedTerms || validAmount === undefined}>
				{validAmount === undefined ? 'Buy credit' : `Buy ${formatRupiah(validAmount)} credit`}
			</button>
		</footer>
	</form>
</dialog>

<style>
	.buy-credit-dialog {
		position: fixed;
		inset: 0;
		margin: auto;
		width: min(544px, calc(100% - 32px));
		max-height: calc(100dvh - 32px);
		overflow: auto;
		padding: 24px;
		border: 1px solid #eceeec;
		border-radius: 12px;
		background: #fff;
		color: var(--ink);
		box-shadow: 0 12px 40px #181a1826;
	}

	.buy-credit-dialog::backdrop {
		background: #14161459;
		backdrop-filter: blur(4px);
	}

	.buy-credit-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.buy-credit-header h2 { font-size: 19px; }
	.buy-credit-close { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 6px; color: var(--muted); }
	.buy-credit-close:hover { background: #f2f3f2; }
	.buy-credit-form { display: grid; gap: 18px; margin-top: 18px; }

	.balance-summary { display: grid; gap: 8px; padding: 12px; border-radius: 8px; background: #f3f4f3; font-size: 12px; }
	.balance-summary > div { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
	.balance-summary dt { color: var(--muted); }
	.balance-summary dd { font-weight: 550; white-space: nowrap; }
	.balance-total { padding-top: 8px; border-top: 1px solid #e7e9e7; }
	.balance-total dt { color: var(--ink); font-weight: 600; }
	.balance-total dd { font-size: 19px; line-height: 1.3; letter-spacing: -.025em; }

	.preset-amounts { min-width: 0; }
	.preset-amounts legend { margin-bottom: 8px; color: var(--muted); font-size: 12px; }
	.preset-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
	.preset-grid.extra-presets { grid-template-columns: repeat(3, minmax(0, 1fr)); }
	.preset-grid button { min-height: 48px; padding: 6px; border: 1px solid #e6e8e6; border-radius: 8px; font-size: 14px; font-weight: 550; }
	.preset-grid button:hover { background: #fff8f4; }
	.preset-grid button[aria-pressed="true"] { border-color: var(--orange); color: var(--action); background: #fff3eb; }

	.custom-amount input { width: 100%; min-height: 44px; padding: 9px 12px; border: 1px solid #e6e8e6; border-radius: 8px; appearance: textfield; }
	.custom-amount input::-webkit-inner-spin-button, .custom-amount input::-webkit-outer-spin-button { appearance: none; margin: 0; }
	.custom-amount input::placeholder { color: #747a74; opacity: 1; }
	.custom-amount input[aria-invalid="true"] { border-color: #b63c25; }
	.amount-error { margin-top: 5px; color: #a63925; font-size: 12px; }

	.credit-terms { display: flex; align-items: flex-start; gap: 10px; font-size: 12px; cursor: pointer; }
	.credit-terms input { width: 18px; height: 18px; flex: none; accent-color: var(--orange); }
	.payment-note { color: var(--muted); font-size: 12px; }

	.buy-credit-actions { display: flex; justify-content: flex-end; gap: 12px; }
	.buy-credit-actions button { min-height: 40px; padding: 7px 14px; border-radius: 7px; font-size: 13px; font-weight: 650; }
	.cancel-credit { min-width: 108px; background: #f3f4f3; }
	.cancel-credit:hover { background: #e9ebe9; }
	.submit-credit { min-width: 190px; background: var(--orange); color: #fff; }
	.submit-credit:enabled:hover { background: #e94c00; }
	.submit-credit:disabled { background: #d3d6d3; color: #686e68; cursor: not-allowed; }

	@media (max-width: 480px) {
		.buy-credit-dialog { padding: 18px; }
		.preset-grid, .preset-grid.extra-presets { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		.buy-credit-actions button { min-width: 0; }
		.cancel-credit { flex: 1; }
		.submit-credit { flex: 2; }
	}
</style>
