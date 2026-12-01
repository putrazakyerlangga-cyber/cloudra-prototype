<script lang="ts">
	import { isValidTopUp, maximumTopUp, minimumTopUp } from '#lib/credit-amount.js';
	import { formatRupiah } from '#lib/format-rupiah.js';

	let { topUps, onBuy }: {
		topUps: readonly [number, number, ...number[]];
		onBuy: (amount: number) => void;
	} = $props();

	const amountRange = `${formatRupiah(minimumTopUp, ' ')} – ${formatRupiah(maximumTopUp, ' ')}`;
	let chosenPreset = $state<number>();
	let customAmount = $state<number>();
	let usingCustomAmount = $state(false);
	let preset = $derived(usingCustomAmount ? undefined : chosenPreset ?? topUps[1]);
	let amount = $derived(preset ?? customAmount);
	let validAmount = $derived(isValidTopUp(amount) ? amount : undefined);
	let amountError = $derived(customAmount !== undefined && validAmount === undefined);

	function selectPreset(option: number) {
		chosenPreset = option;
		usingCustomAmount = false;
		customAmount = undefined;
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (validAmount !== undefined) onBuy(validAmount);
	}
</script>

<section class="panel credit-purchase-panel" aria-labelledby="credit-purchase-heading">
	<h2 id="credit-purchase-heading">Buy credit</h2>

	<form onsubmit={submit}>
		<fieldset>
			<legend class="sr-only">Choose a preset top-up amount</legend>
			<div class="page-preset-grid">
				{#each topUps as option (option)}
					<button type="button" aria-pressed={preset === option} onclick={() => selectPreset(option)}>
						{formatRupiah(option, ' ')}
					</button>
				{/each}
			</div>
		</fieldset>

		<div class="page-custom-amount">
			<label for="credit-custom-amount">Or enter an amount</label>
			<input
				id="credit-custom-amount"
				type="number"
				inputmode="numeric"
				min={minimumTopUp}
				max={maximumTopUp}
				step="1"
				placeholder={amountRange}
				aria-invalid={amountError}
				aria-describedby={amountError ? 'credit-custom-error' : undefined}
				bind:value={customAmount}
				oninput={() => (usingCustomAmount = true)}
			/>
			{#if amountError}
				<p id="credit-custom-error">Enter a whole amount between {amountRange}.</p>
			{/if}
		</div>

		<button class="purchase-submit" type="submit" aria-haspopup="dialog" disabled={validAmount === undefined}>
			{validAmount === undefined ? 'Buy credit' : `Buy ${formatRupiah(validAmount, ' ')} Credit`}
		</button>
	</form>
</section>

<style>
	section.credit-purchase-panel { background: #fff; box-shadow: 0 4px 13px #161b1610; }
	form { margin-top: 17px; }
	fieldset { min-width: 0; }
	.page-preset-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
	.page-preset-grid button { min-height: 42px; padding: 5px; border: 1px solid #e4e7e4; border-radius: 8px; background: #fdfdfd; font-size: 13px; font-weight: 550; }
	.page-preset-grid button:hover { background: #fff7f2; }
	.page-preset-grid button[aria-pressed="true"] { border-color: var(--orange); color: var(--action); background: #fff0e6; }

	.page-custom-amount { margin-top: 16px; }
	.page-custom-amount label { display: block; margin-bottom: 5px; color: var(--muted); font-size: 12px; }
	.page-custom-amount input { width: 100%; min-height: 44px; padding: 8px; border: 1px solid var(--line); border-radius: 5px; background: #fdfdfd; appearance: textfield; }
	.page-custom-amount input::-webkit-inner-spin-button, .page-custom-amount input::-webkit-outer-spin-button { appearance: none; margin: 0; }
	.page-custom-amount input::placeholder { color: #7e837e; opacity: 1; }
	.page-custom-amount input[aria-invalid="true"] { border-color: #b63c25; }
	.page-custom-amount p { margin-top: 5px; color: #a63925; font-size: 12px; }

	.purchase-submit { width: 100%; min-height: 44px; margin-top: 16px; padding: 6px 10px; border-radius: 5px; background: var(--orange); color: #fff; font-weight: 650; }
	.purchase-submit:enabled:hover { background: #e94c00; }
	.purchase-submit:disabled { background: #e3e6e3; color: var(--muted); cursor: not-allowed; }
</style>
