<script lang="ts">
	import Icon from '#lib/components/atoms/Icon.svelte';
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import {
		accessKeyLimit, bucketBytes, bucketLimit, bucketUrl, formatStorageDate, formatStorageSize,
		type ObjectStorage, type StorageDialogRequest
	} from './storage';

	let { storage, showKeys, open }: {
		storage: ObjectStorage;
		showKeys: boolean;
		open: (request: StorageDialogRequest) => void;
	} = $props();
</script>

{#if showKeys}
	<div class="storage-list-intro">
		<p>{storage.keys.length} of {accessKeyLimit} access keys used. Demo keys show how apps would reach your buckets.</p>
		<button type="button" class="storage-outline" disabled={storage.keys.length >= accessKeyLimit} onclick={() => open({ intent: 'createKey' })}>
			<Icon name="plus" /> Create Access Key
		</button>
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to the horizontal scroll area) -->
	<div class="storage-table" role="region" aria-label="Access keys" tabindex="0">
		<table>
			<thead><tr>
				<th scope="col">Name</th><th scope="col">Access Key ID</th><th scope="col">Permission</th>
				<th scope="col">Buckets</th><th scope="col">Created</th><th scope="col">Actions</th>
			</tr></thead>
			<tbody>
				{#each storage.keys as key (key.id)}
					<tr>
						<th scope="row">{key.name}</th><td><code>{key.publicId}</code></td>
						<td><span class="storage-pill permission">{key.permission}</span></td>
						<td>{key.bucket ?? 'All buckets'}</td><td>{formatStorageDate(key.createdAt)}</td>
						<td>
							<div class="row-actions">
								<button class="storage-outline icon-button" aria-label={`Edit ${key.name}`} title="Edit access key" onclick={() => open({ intent: 'editKey', key })}><Icon name="edit" /></button>
								<button class="storage-outline icon-button" aria-label={`Rotate ${key.name}`} title="Rotate access key" onclick={() => open({ intent: 'rotateKey', key })}><Icon name="refresh" /></button>
								<button class="storage-outline icon-button" aria-label={`Delete key ${key.name}`} title="Delete access key" onclick={() => open({ intent: 'deleteKey', key })}><Icon name="trash" /></button>
							</div>
						</td>
					</tr>
				{:else}
					<tr><td colspan="6" class="storage-no-items">No access keys yet.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
{:else}
	<div class="storage-list-intro">
		<p>{storage.buckets.length} of {bucketLimit} buckets used. Choose a unique name for each bucket.</p>
	</div>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to the horizontal scroll area) -->
	<div class="storage-table" role="region" aria-label="Buckets" tabindex="0">
		<table>
			<thead><tr>
				<th scope="col">Bucket</th><th scope="col">Access</th><th scope="col">Size</th>
				<th scope="col">Objects</th><th scope="col">Created</th><th scope="col">Actions</th>
			</tr></thead>
			<tbody>
				{#each storage.buckets as bucket (bucket.name)}
					<tr>
						<th scope="row">
							<span class="bucket-name">{bucket.name}</span>
							<span class="bucket-address">
								<code>{bucketUrl(bucket.name)}</code><CopyButton value={bucketUrl(bucket.name)} label={`Copy ${bucket.name} URL`} />
							</span>
						</th>
						<td><span class="storage-pill">{#if bucket.access === 'Private'}<Icon name="lock" size={12} />{/if}{bucket.access}</span></td>
						<td>{formatStorageSize(bucketBytes(bucket))}</td><td>{bucket.objects.length}</td><td>{formatStorageDate(bucket.createdAt)}</td>
						<td>
							<div class="row-actions">
								<button class="storage-outline" aria-label={`Browse ${bucket.name}`} onclick={() => open({ intent: 'browseBucket', bucket })}><Icon name="folder" /> Browse</button>
								<button class="storage-outline" aria-label={`Settings for ${bucket.name}`} onclick={() => open({ intent: 'editBucket', bucket })}><Icon name="settings" /> Settings</button>
								<button class="storage-outline icon-button" aria-label={`Delete bucket ${bucket.name}`} title="Delete bucket" onclick={() => open({ intent: 'deleteBucket', bucket })}><Icon name="trash" /></button>
							</div>
						</td>
					</tr>
				{:else}
					<tr><td colspan="6" class="storage-no-items">No buckets yet. Use Create Bucket to get started.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
