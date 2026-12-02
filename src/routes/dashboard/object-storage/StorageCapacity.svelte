<script lang="ts">
	import { enhance } from '$app/forms';
	import { untrack } from 'svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import {
		capacityFloor, formatStorageSize, maximumCapacity, minimumCapacity, totalUsage, type ObjectStorage
	} from './storage';

	let { storage, error }: { storage: ObjectStorage; error?: string } = $props();
	let draft = $state<number | undefined>(untrack(() => storage.capacity));
	const usage = $derived(totalUsage(storage.buckets));
	const floor = $derived(capacityFloor(usage.bytes));
	const progress = $derived(Math.min(100, Math.max(0, ((draft ?? minimumCapacity) - minimumCapacity) * 100 / (maximumCapacity - minimumCapacity))));
	const valid = $derived(draft !== undefined && Number.isInteger(draft) && draft >= floor && draft <= maximumCapacity);

	$effect(() => { draft = storage.capacity; });
</script>

<section class="panel storage-content" aria-labelledby="storage-capacity-heading">
	<h2 id="storage-capacity-heading">Change Capacity</h2>
	<p>Currently {storage.capacity} GB, {formatStorageSize(usage.bytes)} used.</p>
	<form class="capacity-form" method="POST" use:enhance>
		<input type="hidden" name="intent" value="changeCapacity" />
		<div class="capacity-controls">
			<input type="range" min={minimumCapacity} max={maximumCapacity} step="1" aria-label="Adjust capacity in GB"
				value={draft ?? storage.capacity} oninput={(event) => (draft = event.currentTarget.valueAsNumber)}
				style:--capacity-progress={`${progress}%`} />
			<label>
				<span>Capacity</span>
				<input type="number" name="capacity" min={floor} max={maximumCapacity} step="1" required bind:value={draft} />
			</label>
			<span>GB</span>
		</div>
		<div class="capacity-bounds"><span>{minimumCapacity} GB</span><span>{maximumCapacity} GB</span></div>
		<div class="capacity-note"><Icon name="info" /><span>Demo changes apply immediately. Capacity must be at least the amount of storage used.</span></div>
		{#if error}<p class="storage-error" role="alert">{error}</p>{/if}
		<button class="deploy-button storage-submit" type="submit" disabled={!valid || draft === storage.capacity}>Change Capacity</button>
	</form>
</section>
