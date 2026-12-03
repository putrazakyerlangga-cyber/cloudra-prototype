<script lang="ts">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { tick, type Snippet } from 'svelte';
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import DashboardDialog from '#lib/components/molecules/DashboardDialog.svelte';
	import DashboardSidebar from '#lib/components/organisms/DashboardSidebar.svelte';
	import DashboardShell from '#lib/components/templates/DashboardShell.svelte';
	import { formatRupiah } from '#lib/format-rupiah.js';
	import { accountLinks, products, serviceLinks } from './dashboard-data';
	import { detailHref, frequencies, getPlanLimits, vmDate, vmDateTime, type VmDialogAction, type VmInstance, type VmProduct, type VmResource, type VmTab } from './vm-detail';
	import VmOverview from './VmOverview.svelte';
	import VmPerformance from './VmPerformance.svelte';
	import './dashboard.css';
	import './vm-detail.css';

	let { data, form, product, network }: {
		data: { account: { name: string; email: string }; vm: VmInstance; demo: boolean; now: number; requestId: string; tab: VmTab };
		form?: { notice?: string; password?: string; error?: string } | null;
		product: VmProduct;
		network?: Snippet;
	} = $props();
	const vm = $derived(data.vm);
	const suspended = $derived(vm.status === 'Suspended');
	const terminated = $derived(vm.status === 'Terminated');
	const running = $derived(vm.power === 'Running');
	const catalogHref = $derived(`${product.path}${data.demo ? '?view=demo' : ''}`);
	const upgrade = $derived(getPlanLimits(vm, product).upgrade);
	let sidebarOpen = $state(false);
	let actionDialog: HTMLDialogElement;
	let navDialog: HTMLDialogElement | undefined = $state();
	let navDetails = $state({ title: '', copy: '' });
	let selected = $state<{ kind: VmDialogAction; resource?: VmResource } | null>(null);
	let submitting = $state(false);
	let actionError = $state(false);

	const dialogs = $derived({
		start: { title: 'Start VM', copy: 'Start this demo virtual machine.', confirm: 'Start VM' },
		shutdown: { title: 'Shutdown VM', copy: 'Stop this demo virtual machine. You can start it again from this page.', confirm: 'Shutdown' },
		reboot: { title: 'Reboot VM', copy: 'Restart this demo virtual machine with its current image.', confirm: 'Reboot' },
		reinstall: { title: 'Reinstall VM', copy: 'Choose the operating system for this demo VM.', confirm: 'Reinstall' },
		password: { title: 'Reset Password', copy: 'Generate a temporary password for the demo.', confirm: 'Generate Password' },
		terminate: { title: 'Request Termination', copy: 'Schedule this demo VM for termination in 7 days. You can continue to use it and cancel the request until then.', confirm: 'Request Terminate' },
		cancelTermination: { title: 'Cancel Termination Request', copy: 'This will cancel the scheduled termination for this virtual machine. Your VM will remain active and continue using the current package.', confirm: 'Cancel Termination' },
		renew: { title: 'Renew Package', copy: 'Reactivate the demo VM with its current package.', confirm: 'Renew Package' },
		upgrade: { title: 'Upgrade Package', copy: `Switch to ${upgrade?.name ?? vm.plan} in this demo.`, confirm: 'Upgrade Package' },
		billingCycle: { title: 'Billing Cycle', copy: 'Choose a billing cycle for this demo VM.', confirm: 'Save Billing Cycle' },
		backup: { title: 'Create Backup', copy: 'Choose a backup schedule and retention. Schedule times use WIB.', confirm: 'Create Backup' },
		toggleBackup: { title: 'Update Backup Schedule', copy: '', confirm: 'Update' },
		deleteBackup: { title: 'Delete Backup Schedule', copy: 'Remove this scheduled backup from the demo VM.', confirm: 'Delete Schedule' },
		snapshot: { title: 'Create Snapshot', copy: 'Save a restore point for the current demo VM image.', confirm: 'Create Snapshot' },
		rollback: { title: 'Rollback Snapshot', copy: 'Restore the demo VM image saved in this snapshot.', confirm: 'Rollback' },
		deleteSnapshot: { title: 'Delete Snapshot', copy: 'Remove this restore point from the demo VM.', confirm: 'Delete Snapshot' },
		addOn: { title: 'Buy Add on', copy: `${product.addOn.name} adds two backup slots at ${formatRupiah(product.addOn.price)}/month in the demo.`, confirm: 'Add to Demo VM' },
		terminateAddOn: { title: 'Request Add-on Termination', copy: 'Schedule this add-on to end in 7 days. Its backup slots will stop accepting new schedules immediately.', confirm: 'Request Terminate' },
		history: { title: 'Backup History', copy: '', confirm: '' },
		console: { title: 'Console', copy: 'Read-only console output for this demo VM.', confirm: '' }
	} satisfies Record<VmDialogAction, { title: string; copy: string; confirm: string }>);
	const dialogContent = $derived(selected ? dialogs[selected.kind] : null);

	function closeSidebar() { sidebarOpen = false; }
	function showDetails(title: string, copy: string) {
		navDetails = { title, copy };
		closeSidebar();
		navDialog?.showModal();
	}
	function showProduct(name: string) {
		const product = products.find((entry) => entry.name === name);
		showDetails(name, product ? `${product.count} ${product.count === 1 ? 'service' : 'services'}` : 'Service details are available in the Cloudra portal.');
	}
	async function openAction(kind: VmDialogAction, resource?: VmResource) {
		selected = { kind, resource };
		actionError = false;
		await tick();
		if (!actionDialog.open) actionDialog.showModal();
	}

	const submit: SubmitFunction = ({ cancel }) => {
		if (submitting) { cancel(); return; }
		submitting = true;
		return async ({ result, update }) => {
			try {
				actionError = result.type === 'failure' && actionDialog.open;
				if (result.type === 'success' || result.type === 'redirect') actionDialog.close();
				await update({ reset: false });
			} finally {
				submitting = false;
			}
		};
	};
</script>

<svelte:head><title>{vm.id} | {product.title} | Cloudra</title></svelte:head>

<DashboardShell {sidebarOpen} onCloseSidebar={closeSidebar} mainClass="vm-detail">
	{#snippet sidebar()}
		<DashboardSidebar account={data.account} {sidebarOpen} {serviceLinks} {accountLinks} onClose={closeSidebar}
			{showProduct} {showDetails} activeHref={product.path} />
	{/snippet}

	<header class="vm-header">
		<div class="vm-heading">
			<div class="heading-group">
				<button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="dashboard-navigation" aria-expanded={sidebarOpen} onclick={() => (sidebarOpen = !sidebarOpen)}><Icon name="menu" size={21} /></button>
				<h1>{vm.id}</h1><span class="vm-status" class:vm-running={running} class:vm-stopped={!running}>{vm.power}</span>
			</div>
			<nav class="vm-breadcrumb" aria-label="Breadcrumb">
				<a href="/dashboard" aria-label="Home"><Icon name="home" size={14} /></a><Icon name="right" size={12} />
				<a href={catalogHref}>{product.title}</a><Icon name="right" size={12} /><span aria-current="page">{vm.id}</span>
			</nav>
		</div>

		{#if !terminated}
			<div class="vm-header-actions" role="group" aria-label="Instance actions">
				<button type="button" class="vm-button vm-outline" disabled={suspended} onclick={() => openAction(running ? 'shutdown' : 'start')}><Icon name="trend" size={15} /> {running ? 'Shutdown' : 'Start'}</button>
				<button type="button" class="vm-button" disabled={suspended || !running} onclick={() => openAction('reboot')}><Icon name="refresh" size={15} /> Reboot</button>
				<button type="button" class="vm-button" disabled={suspended} onclick={() => openAction('console')}><Icon name="monitor" size={15} /> Console</button>
				<button type="button" class="vm-button" disabled={suspended} onclick={() => openAction('reinstall')}><Icon name="storage" size={15} /> Reinstall</button>
				{#if !suspended && vm.terminationAt === null}
					<details class="vm-more">
						<summary class="vm-button vm-icon-button" aria-label="More instance actions"><span aria-hidden="true">⋮</span></summary>
						<div><button type="button" onclick={(event) => { event.currentTarget.closest('details')?.removeAttribute('open'); void openAction('terminate'); }}>Request Terminate</button></div>
					</details>
				{/if}
			</div>
		{/if}
	</header>

	{#if terminated}
		<section class="vm-terminated" aria-labelledby="terminated-title">
			<img src="/cloudra-terminated-vm.png" alt="" width="184" height="184" />
			<h2 id="terminated-title">This VM has been terminated</h2>
			<p>This virtual machine can no longer be reactivated. Buy a new package to deploy another VM.</p>
			<a class="vm-button vm-primary" href={`${product.path}?create=1`}>Buy Package</a>
		</section>
	{:else}
		{#if suspended}
			<section class="vm-banner vm-expired" aria-labelledby="expired-title">
				<div><h2 id="expired-title">Your VM package has expired</h2><p>Renew or upgrade your package to restore access and continue using this virtual machine.</p></div>
				<div class="vm-buttons">
					{#if upgrade}<button type="button" class="vm-link" onclick={() => openAction('upgrade')}><Icon name="up" size={14} /> Upgrade Package</button>{/if}
					<button type="button" class="vm-button vm-primary" onclick={() => openAction('renew')}>Renew Package</button>
				</div>
			</section>
		{:else if vm.terminationAt !== null}
			<section class="vm-banner vm-scheduled" aria-labelledby="scheduled-title">
				<div><h2 id="scheduled-title">Termination request scheduled</h2><p>This VM is scheduled to be terminated on {vmDate(vm.terminationAt)}. You can still use it until then.</p></div>
				<button type="button" class="vm-button vm-solid" onclick={() => openAction('cancelTermination')}>Cancel Termination</button>
			</section>
		{/if}

		{#if form?.notice}
			<div class="vm-feedback" role="status">
				<span>{form.notice}</span>
				{#if form.password}<code>{form.password}</code><CopyButton value={form.password} label="Copy temporary demo password" />{/if}
			</div>
		{:else if form?.error && !actionError}
			<p class="vm-form-error" role="alert">{form.error}</p>
		{/if}

		<nav class="vm-tabs" aria-label="Instance views">
			<a href={detailHref(product.path, vm.id, data.demo)} aria-current={data.tab === 'overview' ? 'page' : undefined}>Overview</a>
			<a href={detailHref(product.path, vm.id, data.demo, 'performance')} aria-current={data.tab === 'performance' ? 'page' : undefined}>Performance</a>
			{#if network}<a href={detailHref(product.path, vm.id, data.demo, 'network')} aria-current={data.tab === 'network' ? 'page' : undefined}>Port &amp; Domain</a>{/if}
		</nav>
		{#if data.tab === 'overview'}
			<VmOverview {vm} {product} now={data.now} disabled={suspended} busy={submitting} onAction={openAction} {submit} />
		{:else if suspended}
			<p class="vm-inactive">Renew the package to {data.tab === 'network' ? 'manage ports and domains' : 'view performance'} for this VM.</p>
		{:else if data.tab === 'network' && network}
			{@render network()}
		{:else}
			<VmPerformance filters={Boolean(network)} />
		{/if}
	{/if}

	{#snippet dialog()}
		<DashboardDialog content={navDetails} bind:element={navDialog} />
		<dialog class="dashboard-dialog vm-action-dialog" bind:this={actionDialog} aria-labelledby="vm-dialog-title" onclose={() => (selected = null)}>
			{#if selected && dialogContent}
				<h2 id="vm-dialog-title">{dialogContent.title}</h2>
				{#if dialogContent.copy}<p>{dialogContent.copy}</p>{/if}
				{#if selected.resource}<p class="vm-dialog-resource">{selected.resource.label}</p>{/if}
				{#if selected.kind === 'history'}
					{#if vm.backupHistory.length}
						<ul class="vm-history">{#each vm.backupHistory as entry (entry.date)}<li><strong>{entry.name}</strong><time datetime={new Date(entry.date).toISOString()}>{vmDateTime(entry.date)}</time></li>{/each}</ul>
					{:else}<p>No completed backups yet.</p>{/if}
				{:else if selected.kind === 'console'}
					<pre class="vm-console">{`Cloudra demo console
${vm.id}  ${vm.os}
State: ${vm.power}
Last started: ${vm.startedAt === null ? '—' : vmDateTime(vm.startedAt)}`}</pre>
				{/if}

				{#if dialogContent.confirm}
					<form class="vm-form" method="POST" use:enhance={submit}>
						<input type="hidden" name="intent" value={selected.kind} />
						<input type="hidden" name="requestId" value={data.requestId} />
						{#if selected.resource}<input type="hidden" name="resourceId" value={selected.resource.id} />{/if}
						{#if selected.kind === 'reinstall'}
						<label>Operating system <select name="os">{#each product.images as os (os)}<option value={os} selected={os === vm.os}>{os}</option>{/each}</select></label>
					{:else if selected.kind === 'billingCycle'}
						<label>Billing cycle <select name="billingCycle">{#each product.billingCycles ?? [] as cycle (cycle)}<option value={cycle} selected={cycle === vm.billingCycle}>{cycle}</option>{/each}</select></label>
						{:else if selected.kind === 'backup'}
							<label>Schedule <select name="frequency">{#each frequencies as frequency (frequency)}<option value={frequency}>{frequency}</option>{/each}</select></label>
							<label>Time (WIB) <input name="time" type="time" value="02:00" required /></label>
							<label>Backups to keep <input name="retention" type="number" min="1" max="10" step="1" value="3" required /></label>
						{:else if selected.kind === 'snapshot'}
							<label>Snapshot name <input name="name" type="text" placeholder="snapshot-v1" maxlength="48" pattern="[A-Za-z0-9_.\-]+" required /></label>
							<label>Description <textarea name="description" rows="3" maxlength="240"></textarea></label>
						{/if}
						{#if actionError && form?.error}<p class="vm-form-error" role="alert">{form.error}</p>{/if}
						<div class="vm-dialog-actions">
							<button type="button" class="vm-button vm-muted" onclick={() => actionDialog.close()}>Cancel</button>
							<button type="submit" class="vm-button vm-solid" disabled={submitting}>{submitting ? 'Saving…' : dialogContent.confirm}</button>
						</div>
					</form>
				{:else}
					<form method="dialog" class="vm-dialog-actions"><button class="vm-button vm-solid">Close</button></form>
				{/if}
			{/if}
		</dialog>
	{/snippet}
</DashboardShell>
