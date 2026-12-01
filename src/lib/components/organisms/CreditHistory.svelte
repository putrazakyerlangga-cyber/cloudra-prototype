<script lang="ts">
	import { formatRupiah } from '#lib/format-rupiah.js';

	let { entries }: {
		entries: readonly { date: string; isoDate: string; activity: string; reference: string; amount: number }[];
	} = $props();
</script>

<section class="credit-history" id="credit-history" aria-labelledby="credit-history-heading">
	<h2 id="credit-history-heading">History</h2>

	<div class="history-table">
		<table aria-labelledby="credit-history-heading">
			<thead>
				<tr>
					<th scope="col">Date</th>
					<th scope="col">Activity</th>
					<th scope="col">Reference</th>
					<th scope="col">Amount</th>
				</tr>
			</thead>
			<tbody>
				{#each entries as entry (entry.reference)}
					<tr>
						<td><time datetime={entry.isoDate}>{entry.date}</time></td>
						<td>{entry.activity}</td>
						<td class="reference">{entry.reference}</td>
						<td class:positive={entry.amount > 0}>
							{entry.amount > 0 ? '+' : '−'}{formatRupiah(Math.abs(entry.amount))}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

<style>
	.credit-history { min-width: 0; margin-top: 32px; scroll-margin-top: 24px; }
	.history-table { margin-top: 12px; overflow-x: auto; border: 1px solid #e7e9e7; border-radius: 12px; background: #fff; box-shadow: 0 4px 13px #161b1610; }
	table { width: 100%; min-width: 500px; border-collapse: collapse; text-align: left; }
	thead { background: #f7f8f7; }
	th, td { padding: 0 20px; }
	th { height: 44px; color: var(--muted); font-size: 12px; font-weight: 500; }
	td { height: 54px; border-top: 1px solid var(--line); font-size: 14px; }
	th:first-child { width: 14%; }
	th:nth-child(2) { width: 47%; }
	th:last-child, td:last-child { text-align: right; white-space: nowrap; }
	time, .reference { font-size: 13px; white-space: nowrap; }
	.reference { color: var(--muted); }
	.positive { color: #067d40; }
</style>
