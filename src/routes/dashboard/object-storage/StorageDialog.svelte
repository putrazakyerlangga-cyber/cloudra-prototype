<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { tick } from 'svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import {
		billingCycles, bucketAccess, bucketNamePattern, formatStorageSize, permissions,
		type ObjectStorage, type StorageDialogRequest
	} from './storage';

	let { storage }: { storage: ObjectStorage } = $props();
	let element: HTMLDialogElement;
	let selection = $state<StorageDialogRequest>();
	let error = $state('');
	let busy = $state(false);

	const titles = {
		createBucket: 'Create Bucket', browseBucket: 'Bucket Contents', editBucket: 'Bucket Settings',
		deleteBucket: 'Delete Bucket', createKey: 'Create Access Key', editKey: 'Edit Access Key',
		rotateKey: 'Rotate Access Key', deleteKey: 'Delete Access Key', changeCycle: 'Change Billing Cycle'
	};

	export async function open(request: StorageDialogRequest) {
		selection = request;
		error = '';
		await tick();
		element.showModal();
	}

	const submit: SubmitFunction = ({ cancel }) => {
		if (busy) {
			cancel();
			return;
		}
		busy = true;
		error = '';
		return async ({ result, update }) => {
			try {
				if (result.type === 'success' || result.type === 'redirect') element.close();
				if (result.type === 'failure' && typeof result.data?.error === 'string') error = result.data.error;
				await update();
			} finally {
				busy = false;
			}
		};
	};
</script>

<dialog class="dashboard-dialog storage-dialog" bind:this={element} aria-labelledby="storage-dialog-heading">
	{#if selection}
		{@const bucket = 'bucket' in selection ? selection.bucket : undefined}
		{@const key = 'key' in selection ? selection.key : undefined}
		{@const deleting = selection.intent === 'deleteBucket' || selection.intent === 'deleteKey'}
		<div class="panel-title">
			<h2 id="storage-dialog-heading">{titles[selection.intent]}</h2>
			<form method="dialog"><button class="dialog-close" aria-label="Close dialog" disabled={busy}><Icon name="close" size={20} /></button></form>
		</div>

		{#if selection.intent === 'browseBucket'}
			<p>Objects in <strong>{selection.bucket.name}</strong></p>
			{#if selection.bucket.objects.length}
				<ul class="storage-object-list">
					{#each selection.bucket.objects as object (object.name)}
						<li><code>{object.name}</code><span>{formatStorageSize(object.bytes)}</span></li>
					{/each}
				</ul>
			{:else}
				<p>This bucket is empty.</p>
			{/if}
		{:else}
			{#key selection}
				<form class="storage-dialog-form" method="POST" use:enhance={submit}>
					<input type="hidden" name="intent" value={selection.intent} />
					{#if bucket}<input type="hidden" name="bucket" value={bucket.name} />{/if}
					{#if key}<input type="hidden" name="keyId" value={key.id} />{/if}
					{#if selection.intent === 'createBucket'}
						<label>Bucket name
							<input type="text" name="name" placeholder="my-bucket" required maxlength="63"
								pattern={bucketNamePattern.source} aria-describedby="bucket-name-help" />
							<small id="bucket-name-help">Use 3–63 lowercase letters, digits, or hyphens. Start and end with a letter or digit.</small>
						</label>
					{:else if selection.intent === 'editBucket'}
						<p>Update access for <strong>{selection.bucket.name}</strong> in the demo.</p>
						<label>Access
							<select name="access" value={selection.bucket.access}>
								{#each bucketAccess as option (option)}<option value={option}>{option}</option>{/each}
							</select>
						</label>
					{:else if selection.intent === 'createKey' || selection.intent === 'editKey'}
						<label>Name<input type="text" name="name" placeholder="my-app" required maxlength="60" value={key?.name ?? ''} /></label>
						<label>Permission
							<select name="permission" value={key?.permission ?? permissions[0]}>
								{#each permissions as option (option)}<option value={option}>{option}</option>{/each}
							</select>
						</label>
						<label>Buckets
							<select name="scope" value={key?.bucket ?? ''}>
								<option value="">All buckets</option>
								{#each storage.buckets as option (option.name)}<option value={option.name}>{option.name}</option>{/each}
							</select>
						</label>
						<p>Demo access keys are for preview only.</p>
					{:else if selection.intent === 'rotateKey'}
						<p>Replace the demo access key ID for <strong>{selection.key.name}</strong>?</p>
					{:else if selection.intent === 'changeCycle'}
						<label>Billing cycle
							<select name="cycle" value={storage.cycle}>
								{#each billingCycles as option (option)}<option value={option}>{option}</option>{/each}
							</select>
						</label>
						<p>This change updates the demo invoice estimate.</p>
					{:else if deleting}
						<p>Remove <strong>{bucket?.name ?? key?.name}</strong>{bucket?.objects.length ? ' and its example objects' : ''} from this demo?</p>
					{/if}
					{#if error}<p class="storage-error" role="alert">{error}</p>{/if}
					<div class="storage-dialog-actions">
						<button class="storage-outline" type="button" onclick={() => element.close()} disabled={busy}>Cancel</button>
						<button class="deploy-button storage-submit" class:danger={deleting} type="submit" disabled={busy}>
							{busy ? 'Saving…' : selection.intent === 'editBucket' || selection.intent === 'editKey' ? 'Save Settings' : titles[selection.intent]}
						</button>
					</div>
				</form>
			{/key}
		{/if}
	{/if}
</dialog>
