<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import CloudraMark from '#lib/components/atoms/CloudraMark.svelte';
	import QuickTopUp from '#lib/components/molecules/QuickTopUp.svelte';
	import BuyCreditDialog from './BuyCreditDialog.svelte';
	import { formatRupiah } from '#lib/format-rupiah.js';

	let { balance, lastTopUp, topUps, onPurchase }: {
		balance: number;
		lastTopUp: string;
		topUps: readonly [number, number, ...number[]];
		onPurchase: (amount: number) => void;
	} = $props();

	let buyCreditDialog: ReturnType<typeof BuyCreditDialog>;
	let chosenTopUp = $state<number>();
	let selectedTopUp = $derived(chosenTopUp ?? topUps[1]);
</script>

<section class="credit-panel" id="cloudra-credit" aria-labelledby="credit-heading">
	<div class="credit-decoration" aria-hidden="true"><i></i><i></i><i></i></div>
	<div class="credit-heading"><h2 id="credit-heading">Cloudra Credit</h2><CloudraMark /></div>
	<div class="credit-overview">
		<div><p class="credit-label">Your balance</p><p class="balance" aria-live="polite">{formatRupiah(balance)}</p></div>
		<dl class="credit-metadata"><div><dt>Auto-pay</dt><dd>On</dd></div><div><dt>Last top-up</dt><dd>{lastTopUp}</dd></div></dl>
	</div>
	<div class="credit-actions">
		<a class="history-button" href="/dashboard/cloudra-credit#credit-history">View history</a>
		<button class="buy-button" type="button" aria-haspopup="dialog" onclick={() => buyCreditDialog.open(topUps[2] ?? selectedTopUp)}><Icon name="plus" />Buy credit</button>
	</div>
	<QuickTopUp {topUps} {selectedTopUp} onSelect={(amount) => (chosenTopUp = amount)} onContinue={() => buyCreditDialog.open(selectedTopUp)} />
</section>

<BuyCreditDialog {balance} {topUps} {onPurchase} bind:this={buyCreditDialog} />
