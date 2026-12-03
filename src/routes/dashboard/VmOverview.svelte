<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import { formatRupiah } from '#lib/format-rupiah.js';
	import {
		getPlanLimits, nextSchedule, scheduleNames, vmDate, vmDateTime,
		type VmDialogAction, type VmInstance, type VmProduct, type VmResource
	} from './vm-detail';

	let { vm, product, now, disabled, busy, onAction, submit }: {
		vm: VmInstance;
		product: VmProduct;
		now: number;
		disabled: boolean;
		busy: boolean;
		onAction: (action: VmDialogAction, resource?: VmResource) => void;
		submit: SubmitFunction;
	} = $props();
	const limits = $derived(getPlanLimits(vm, product));
	const systemImage = $derived(vm.os.split(' on ').at(-1) ?? vm.os);
	const remoteAccess = $derived(vm.nat && `ssh -p ${vm.nat.remotePort} ${vm.nat.username}@${vm.address}`);
	const details = $derived<{ label: string; value?: string; copy?: string | null; tag?: string; action?: boolean }[]>([
		{ label: 'Hostname', value: vm.id }, { label: 'Image', value: vm.os },
		{ label: 'Created At', value: vm.nat ? vmDate(vm.createdAt) : vmDateTime(vm.createdAt) },
		vm.nat ? { label: 'Next Invoice', value: vmDate(vm.nat.nextInvoiceAt) }
			: { label: 'Last Started At', value: vm.startedAt === null ? '—' : vmDateTime(vm.startedAt) },
		{ label: 'Username', value: vm.nat?.username ?? systemImage.split(' ')[0].toLowerCase() }, { label: 'Password', action: true },
		{ label: vm.nat ? 'Access Address' : 'IPv4 Address', value: vm.address ?? '—', copy: vm.address, tag: vm.nat ? 'NAT' : undefined },
		...(vm.nat ? [
			{ label: 'Private IPv4', value: vm.nat.privateAddress, copy: vm.nat.privateAddress },
			{ label: 'Remote Access', value: remoteAccess, copy: remoteAccess }
		] : []),
		{ label: 'IPv6 Address', value: vm.ipv6 ?? '—', copy: vm.ipv6 }
	]);
</script>

<div class="vm-overview" class:vm-dimmed={disabled} inert={disabled}>
	<div class="vm-column">
		<section class="panel vm-panel" aria-labelledby="instance-details">
			<h2 id="instance-details">Details</h2>
			<dl class="vm-details">
				{#each details as detail (detail.label)}
					<div>
						<dt>{detail.label}</dt>
						<dd>
							{#if detail.action}
								<button class="vm-link" type="button" onclick={() => onAction('password')}>Reset Password</button>
							{:else}
								{#if detail.tag}<span class="vm-network-tag">{detail.tag}</span>{/if}
								<span title={detail.value}>{detail.value}</span>
								{#if detail.copy}<CopyButton value={detail.copy} label={`Copy ${detail.label}`} />{/if}
							{/if}
						</dd>
					</div>
				{/each}
			</dl>
		</section>

		<section class="panel vm-panel" aria-labelledby="instance-backup">
			<div class="vm-panel-heading">
				<h2 id="instance-backup">Backup</h2>
				<div class="vm-buttons">
					<button class="vm-link" type="button" onclick={() => onAction('history')}>View Backup History</button>
					<button class="vm-button vm-outline" type="button" onclick={() => onAction('backup')} disabled={vm.backups.length >= limits.backups}><Icon name="plus" size={14} /> {vm.nat ? 'Create Schedule' : 'Create Backup'}</button>
				</div>
			</div>
			{#if vm.backups.length}
				<div class="vm-resource-grid">
					{#each vm.backups as backup (backup.id)}
						<article class="vm-resource">
							<div class="vm-resource-heading">
								<h3><span class="vm-icon"><Icon name="refresh" size={13} /></span>{backup.frequency}</h3>
								<button type="button" class="vm-button vm-danger vm-icon-button" aria-label={`Delete ${backup.frequency} backup schedule`} onclick={() => onAction('deleteBackup', { id: backup.id, label: backup.frequency })}><Icon name="trash" size={13} /></button>
							</div>
							<dl class="vm-resource-fields">
								<div><dt>Schedule</dt><dd>{scheduleNames[backup.frequency]} at {backup.time}</dd></div>
								<div><dt>Next Schedule</dt><dd>{nextSchedule(backup, now)}</dd></div>
								<div><dt>Retention</dt><dd>Keep last {backup.retention} {backup.retention === 1 ? 'backup' : 'backups'}</dd></div>
								<div><dt>Status</dt><dd>
									<form method="POST" use:enhance={submit}>
										<input type="hidden" name="intent" value="toggleBackup" />
										<input type="hidden" name="resourceId" value={backup.id} />
										<input type="hidden" name="enabled" value={String(!backup.enabled)} />
										<button class="vm-switch" class:vm-enabled={backup.enabled} type="submit" aria-label={`${backup.frequency} backup`} aria-pressed={backup.enabled} disabled={busy}>
											<span aria-hidden="true"></span>{backup.enabled ? 'Active' : 'Inactive'}
										</button>
									</form>
								</dd></div>
							</dl>
						</article>
					{/each}
				</div>
			{:else}
				<div class="vm-empty"><Icon name="refresh" size={24} /><p>No Backup Created</p><small>{vm.nat ? 'Backup files appear here after a scheduled backup completes.' : 'Set up a schedule to keep regular backups.'}</small></div>
			{/if}
		</section>

		<section class="panel vm-panel" aria-labelledby="instance-snapshot">
			<div class="vm-panel-heading">
				<h2 id="instance-snapshot">Snapshot</h2>
				<button class="vm-button vm-outline" type="button" onclick={() => onAction('snapshot')} disabled={vm.snapshots.length >= limits.snapshots}><Icon name="plus" size={14} /> Create Snapshot</button>
			</div>
			{#if vm.snapshots.length}
				<div class="vm-resource-grid">
					{#each vm.snapshots as snapshot (snapshot.id)}
						<article class="vm-resource vm-snapshot">
							<div class="vm-resource-heading">
								<span class="vm-icon"><Icon name="copy" size={13} /></span>
								<div><h3>{snapshot.name}</h3><small>Created at {vmDate(snapshot.createdAt)}</small></div>
							</div>
							<dl class="vm-resource-fields"><div><dt>Description</dt><dd>{snapshot.description || '—'}</dd></div></dl>
							<div class="vm-resource-actions">
								<button type="button" class="vm-button vm-outline" onclick={() => onAction('rollback', { id: snapshot.id, label: snapshot.name })}>Rollback</button>
								<details class="vm-more">
									<summary aria-label={`Options for ${snapshot.name}`} class="vm-button vm-icon-button"><span aria-hidden="true">⋮</span></summary>
									<div><button type="button" onclick={(event) => { event.currentTarget.closest('details')?.removeAttribute('open'); onAction('deleteSnapshot', { id: snapshot.id, label: snapshot.name }); }}>Delete Snapshot</button></div>
								</details>
							</div>
						</article>
					{/each}
				</div>
			{:else}
				<div class="vm-empty"><Icon name="copy" size={24} /><p>No Snapshot Created</p><small>{vm.nat ? 'Snapshots appear here after you create a restore point.' : 'Create a snapshot to save a restore point.'}</small></div>
			{/if}
		</section>
	</div>

	<div class="vm-column">
		<section class="panel vm-panel" aria-labelledby="instance-package">
			<div class="vm-package-heading">
				<div><span>Your Package</span><h2 id="instance-package">{vm.plan}</h2></div>
			<div><strong>{formatRupiah(limits.price)}</strong><span>{vm.nat ? 'Starting monthly rate' : '/month'}</span></div>
			</div>
			<dl class="vm-specs">
				{#each limits.specs as spec (spec.label)}
					<div>
						<dt><span class="vm-icon"><Icon name={spec.icon} size={14} /></span>{spec.label}</dt>
						<dd>{spec.label === 'Backup' ? `${Math.max(0, limits.backups - vm.backups.length)}/${limits.backups} available`
							: spec.label === 'Snapshot' ? `${Math.max(0, limits.snapshots - vm.snapshots.length)}/${limits.snapshots} available` : spec.value}</dd>
					</div>
				{/each}
			</dl>
			<div class="vm-plan-actions">
				{#if product.billingCycles}<button class="vm-button" type="button" onclick={() => onAction('billingCycle')}><Icon name="refresh" size={15} /> Billing Cycle</button>{/if}
				<button class="vm-button vm-primary" type="button" onclick={() => onAction('upgrade')} disabled={!limits.upgrade}><Icon name="up" size={15} /> {limits.upgrade ? 'Upgrade' : 'Highest Package'}</button>
			</div>
		</section>

		{#if !disabled}
			<section class="panel vm-panel" aria-labelledby="instance-addons">
				<div class="vm-panel-heading">
					<h2 id="instance-addons">Add On</h2>
					{#if vm.addOns.length}<button class="vm-button vm-solid" type="button" onclick={() => onAction('addOn')}><Icon name="catalog" size={13} /> Buy Add on</button>{/if}
				</div>
				{#if vm.addOns.length}
					<div class="vm-addons">
						{#each vm.addOns as addOn (addOn.id)}
							<article class="vm-resource">
								<div class="vm-resource-heading"><span class="vm-icon"><Icon name="catalog" size={13} /></span><span class="vm-status" class:vm-running={addOn.terminationAt === null && !addOn.pending}>{addOn.terminationAt !== null ? 'Ending' : addOn.pending ? 'Pending Payment' : 'Active'}</span></div>
								<div class="vm-addon-description"><div><h3>{product.addOn.name}</h3><small>{addOn.terminationAt === null ? 'Adds 2 more slots' : `Ends ${vmDate(addOn.terminationAt)}`}</small></div><span>{formatRupiah(product.addOn.price)}<small>/month</small></span></div>
								{#if addOn.terminationAt === null}
									<div class="vm-resource-actions"><button class="vm-button vm-danger" type="button" onclick={() => onAction('terminateAddOn', { id: addOn.id, label: product.addOn.name })}><Icon name="trash" size={13} /> Request Terminate</button></div>
								{/if}
							</article>
						{/each}
					</div>
				{:else}
					<div class="vm-empty"><Icon name="catalog" size={24} /><p>No Add-on Yet</p><small>Add more backup slots for this instance.</small><button class="vm-button vm-solid vm-full" type="button" onclick={() => onAction('addOn')}><Icon name="catalog" size={13} /> Buy Add on</button></div>
				{/if}
			</section>
		{/if}
	</div>
</div>
