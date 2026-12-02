<script lang="ts">
	import { formatRupiah } from '#lib/format-rupiah.js';
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import {
		activeSince, bucketLimit, endpoint, formatStorageDate, formatStorageSize, formatStorageUpdate,
		nextInvoice, region, storageHref, storagePrice, totalUsage, usagePercent, type ObjectStorage
	} from './storage';

	let { storage, changeCycle }: { storage: ObjectStorage; changeCycle: () => void } = $props();

	const usage = $derived(totalUsage(storage.buckets));
	const percentage = $derived(usagePercent(usage.bytes, storage.capacity));
</script>

<div class="storage-overview">
	<section class="panel storage-details" aria-labelledby="storage-details-heading">
		<h2 id="storage-details-heading">Details</h2>
		<dl class="storage-facts">
			<div class="storage-endpoint">
				<dt>Endpoint</dt>
				<dd><code>{endpoint}</code><CopyButton value={endpoint} label="Copy endpoint" /></dd>
			</div>
			<div><dt>Region</dt><dd>{region}<CopyButton value={region} label="Copy region" /></dd></div>
			<div><dt>Capacity</dt><dd>{storage.capacity} GB</dd></div>
			<div><dt>Buckets</dt><dd>{storage.buckets.length} / {bucketLimit}</dd></div>
			<div><dt>Objects</dt><dd>{usage.count}</dd></div>
			<div><dt>Billing Cycle</dt><dd>{storage.cycle}</dd></div>
			<div><dt>Price</dt><dd>{formatRupiah(storagePrice(storage.capacity, storage.cycle), ' ')} <span>/{storage.cycle === 'Yearly' ? 'year' : 'month'}</span></dd></div>
			<div><dt>Next Invoice</dt><dd>{formatStorageDate(nextInvoice(storage.billingStartedAt, storage.cycle))}</dd></div>
			<div><dt>Active Since</dt><dd>{formatStorageDate(activeSince)}</dd></div>
		</dl>
	</section>

	<section class="panel storage-usage" aria-labelledby="storage-usage-heading">
		<div class="panel-title">
			<h2 id="storage-usage-heading">Usage</h2>
			<p>Updated {formatStorageUpdate(storage.updatedAt)}</p>
		</div>
		<div class="storage-usage-label"><span>Storage</span><strong>{formatStorageSize(usage.bytes)} / {storage.capacity} GB · {Math.round(percentage)}%</strong></div>
		<div class="storage-meter" role="meter" aria-label="Storage usage" aria-valuemin={0} aria-valuemax={100}
			aria-valuenow={percentage} aria-valuetext={`${formatStorageSize(usage.bytes)} of ${storage.capacity} GB`}>
			<span style:width={percentage > 0 ? `max(4px, ${percentage}%)` : '0'}></span>
		</div>
		<a class="storage-outline" href={storageHref('capacity')}>Change Capacity</a>
		<button class="storage-outline" type="button" onclick={changeCycle}>Change Billing Cycle</button>
	</section>
</div>
