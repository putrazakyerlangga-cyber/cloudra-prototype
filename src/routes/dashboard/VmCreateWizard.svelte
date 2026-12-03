<script lang="ts" generics="Plan extends string, Cycle extends string">
	import { enhance, type SubmitFunction } from '$app/forms';
	import { tick } from 'svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import PasswordChecklist from '#lib/components/atoms/PasswordChecklist.svelte';
	import PasswordField from '#lib/components/atoms/PasswordField.svelte';
	import { formatRupiah } from '#lib/format-rupiah.js';
	import { isValidPassword } from '#lib/password-rules.js';
	import { instanceNameHelp, instanceNamePattern } from './catalog';
	import { applicationImages, paymentGroups, sshKeyHelp, sshKeyNamePattern, voucherDiscount, type SshKeyOption, type VmCheckoutOptions } from './vm-checkout';
	import './vm-create.css';

	let { options, orderId, sshKeys, error, close, dialog }: {
		options: VmCheckoutOptions<Plan, Cycle>;
		orderId: string;
		sshKeys: SshKeyOption[];
		error?: string;
		close: () => void;
		dialog?: HTMLDialogElement;
	} = $props();

	const formId = $props.id();
	const steps = ['Select Image', 'Select Package', 'Select Billing Cycle', 'Setup Information'] as const;
	const descriptions = [
		'Select an operating system or application template for your virtual machine.',
		'Choose a VPS package that fits your workload.',
		'Choose how long you want to subscribe to this package.',
		'Add your server identity and access credentials.'
	];
	type Screen = 0 | 1 | 2 | 3 | 'ssh' | 'payment';
	type PaymentMethod = (typeof paymentGroups)[number]['methods'][number];

	let screen = $state<Screen>(0);
	let imageType = $state<'os' | 'app'>('os');
	let images = $state<{ os?: string; app?: string }>({});
	let selectedPlan = $state<Plan>();
	let selectedTerm = $state<Cycle>();
	let hostname = $state('');
	let password = $state('');
	let confirmation = $state('');
	let sshKey = $state('');
	let keyName = $state('');
	let publicKey = $state('');
	let addedKeys = $state<SshKeyOption[]>([]);
	let keyError = $state('');
	let savingKey = $state(false);
	let payment = $state<PaymentMethod>('GoPay');
	let paymentGroup = $state('E-Wallet');
	let voucher = $state('');
	let checkedVoucher = $state(false);
	let appliedVoucher = $state('');
	let processing = $state(false);
	let orderError = $state('');
	const applications = $derived(options.applicationImages ?? applicationImages);
	const image = $derived(images[imageType] ?? (imageType === 'os' ? options.initialImage : applications[0]));
	const plan = $derived(selectedPlan ?? options.plans[0].name);
	const cycle = $derived(selectedTerm ?? options.defaultCycle);
	const quotedCycle = $derived(cycle ?? options.terms[0].name);
	const quote = $derived(options.quote(plan, quotedCycle, appliedVoucher));
	const keyOptions = $derived([...sshKeys.filter((key) => !addedKeys.some(({ id }) => key.id === id)), ...addedKeys]);
	const setupReady = $derived(instanceNamePattern.test(hostname) && isValidPassword(password) && password === confirmation);
	const title = $derived(processing ? 'Processing Payment' : screen === 'payment' ? 'Complete Payment' : screen === 'ssh' ? 'Create SSH Key' : steps[screen]);
	const invoice = $derived([
		'Cloudra Demo Invoice', `VM: ${hostname}`, `${plan} (${quotedCycle}): ${formatRupiah(quote.price)}`,
		quote.tax ? `Demo tax: ${formatRupiah(quote.tax)}` : '', quote.discount ? `Discount: -${formatRupiah(quote.discount)}` : '',
		`Total: ${formatRupiah(quote.total)}`, `Demo payment method: ${payment}`
	].filter(Boolean).join('\n'));

	async function show(next: Screen) {
		screen = next;
		await tick();
		dialog?.scrollTo(0, 0);
		dialog?.querySelector<HTMLElement>('#order-heading')?.focus({ preventScroll: true });
	}

	const saveKey: SubmitFunction<{ key: SshKeyOption }, { keyError: string }> = ({ cancel }) => {
		if (savingKey) return cancel();
		savingKey = true;
		keyError = '';
		return async ({ result, update }) => {
			try {
				if (result.type === 'success' && result.data?.key) {
					const key = result.data.key;
					if (!addedKeys.some(({ id }) => id === key.id)) addedKeys = [...addedKeys, key];
					sshKey = key.id;
					keyName = '';
					publicKey = '';
					await show(3);
				} else if (result.type === 'redirect') {
					await update();
				} else {
					keyError = result.type === 'failure' && result.data?.keyError || 'Could not save the SSH key. Try again.';
				}
			} finally {
				savingKey = false;
			}
		};
	};

	const pay: SubmitFunction<Record<string, never>, { error: string }> = ({ cancel, formData }) => {
		if (processing || !cycle || !setupReady) return cancel();
		formData.set('password', password);
		formData.set('confirmation', confirmation);
		orderError = '';
		processing = true;
		return async ({ result, update }) => {
			try {
				if (result.type === 'redirect') {
					close();
					await update();
				} else {
					orderError = result.type === 'failure' && result.data?.error || 'Could not complete the demo payment. Try again.';
				}
			} finally {
				processing = false;
			}
		};
	};
</script>

<input type="hidden" name="orderId" value={orderId} form={formId} />

{#snippet paymentSummary()}
	<dl class="vm-order-totals">
		<div><dt>{plan} ({quotedCycle})</dt><dd>{formatRupiah(quote.price)}</dd></div>
		{#if quote.tax}<div><dt>Demo tax</dt><dd>{formatRupiah(quote.tax)}</dd></div>{/if}
		{#if quote.discount}<div class="vm-order-discount"><dt>Discount</dt><dd>−{formatRupiah(quote.discount)}</dd></div>{/if}
		<div class="vm-order-total"><dt>Total</dt><dd>{formatRupiah(quote.total)}</dd></div>
	</dl>
{/snippet}

{#if processing}
	<section class="vm-wizard vm-checkout-loading" aria-busy="true" aria-live="polite">
		<span class="vm-order-spinner" aria-hidden="true"></span>
		<h2 id="order-heading">{title}</h2>
		<p>Please wait while we complete your demo payment.</p>
	</section>
{:else if screen === 'payment'}
	<div class="vm-wizard vm-checkout">
		<div class="vm-order-main">
			<header class="vm-order-header">
				<div>
					<h2 id="order-heading" tabindex="-1"><button type="button" class="vm-order-back-icon" aria-label="Back to setup" onclick={() => show(3)}><Icon name="right" size={15} /></button>{title}</h2>
					<p>Select a demo payment method to complete your VM order.</p>
				</div>
				<button class="vm-order-close" type="button" aria-label="Close checkout" onclick={close}><Icon name="close" size={20} /></button>
			</header>
			<fieldset class="vm-order-methods">
				<legend>Choose Payment Method</legend>
				{#each paymentGroups as group (group.label)}
					<div class="vm-order-method">
						<button type="button" aria-expanded={paymentGroup === group.label}
							onclick={() => (paymentGroup = paymentGroup === group.label ? '' : group.label)}>
						<span>{group.label}{#if paymentGroup !== group.label && group.methods.some((method) => method === payment)} <small>· {payment}</small>{/if}</span>
						<Icon name={paymentGroup === group.label ? 'up' : 'down'} size={15} />
						</button>
						{#if paymentGroup === group.label}
							{#each group.methods as method (method)}
								<label><span>{method}</span><input type="radio" name="method" bind:group={payment} value={method} /></label>
							{/each}
						{/if}
					</div>
				{/each}
			</fieldset>
		</div>
		<aside class="vm-order-payment-summary">
			<h3>Summary</h3>
			{@render paymentSummary()}
			<a class="vm-order-link vm-order-invoice" href={`data:text/plain;charset=utf-8,${encodeURIComponent(invoice)}`}
				download={`cloudra-${hostname}-demo-invoice.txt`}>Download Invoice</a>
			<form class="vm-order-voucher" onsubmit={(event) => {
				event.preventDefault();
				checkedVoucher = true;
				appliedVoucher = voucherDiscount(voucher) ? voucher.trim().toUpperCase() : '';
			}}>
				<div>
					<input aria-label="Voucher code" placeholder="Enter voucher code" maxlength="64" bind:value={voucher}
						aria-invalid={checkedVoucher && !appliedVoucher || undefined}
						oninput={() => { checkedVoucher = false; appliedVoucher = ''; }} />
					<button type="submit" class="vm-order-link" disabled={!voucher.trim() || Boolean(appliedVoucher)}>Redeem</button>
				</div>
				{#if checkedVoucher}
					<p role="status" class:vm-order-error={!appliedVoucher} class:vm-order-discount={appliedVoucher}>
						{appliedVoucher ? 'Voucher applied successfully.' : 'Code is invalid. Try another voucher.'}
					</p>
				{/if}
			</form>
			<form id={formId} method="POST" use:enhance={pay}>
				<input type="hidden" name="intent" value="checkout" />
				<input type="hidden" name="name" value={hostname} />
				<input type="hidden" name="os" value={image} />
				<input type="hidden" name="package" value={plan} />
				<input type="hidden" name="billingCycle" value={cycle} />
				<input type="hidden" name="sshKeyId" value={sshKey} />
				<input type="hidden" name="paymentMethod" value={payment} />
				<input type="hidden" name="voucher" value={appliedVoucher} />
				{#if orderError}<p class="vm-order-error" role="alert">{orderError}</p>{/if}
				<button type="submit" class="vm-order-button vm-order-pay">Pay Now</button>
				<p class="vm-order-note">{options.note}</p>
			</form>
		</aside>
	</div>
{:else}
	<div class="vm-wizard vm-order-layout">
		<aside class="vm-order-sidebar">
			<h3>{screen === 'ssh' ? 'Add SSH Key' : options.title}</h3>
			<p>{screen === 'ssh' ? 'Save a public key to use with your virtual machines.' : 'Configure your VPS details before deployment.'}</p>
			{#if screen !== 'ssh'}
				<ol class="vm-order-steps" aria-label={`${options.title} steps`}>
					{#each steps as step, index (step)}
						<li aria-current={screen === index ? 'step' : undefined} class:complete={index < screen}>
							<span><Icon name="check" size={11} /></span>{step}
						</li>
					{/each}
				</ol>
			{/if}
			<img src={options.art} alt="" width="256" height="256" />
		</aside>

		<section class="vm-order-main">
			<header class="vm-order-header">
				<div><h2 id="order-heading" tabindex="-1">{title}</h2><p>{screen === 'ssh' ? sshKeyHelp : descriptions[screen]}</p></div>
				<button type="button" class="vm-order-close" aria-label={screen === 'ssh' ? 'Close SSH key form' : `Close ${options.title}`}
					disabled={savingKey} onclick={() => screen === 'ssh' ? show(3) : close()}><Icon name="close" size={20} /></button>
			</header>
			{#if error && screen === 0}<p class="vm-order-error" role="alert">{error}</p>{/if}

			{#if screen === 0}
				<div class="vm-order-switch" role="group" aria-label="Image type">
					<button type="button" aria-pressed={imageType === 'os'} onclick={() => (imageType = 'os')}>Operating System</button>
					<button type="button" aria-pressed={imageType === 'app'} disabled={!applications.length} onclick={() => (imageType = 'app')}>Application</button>
				</div>
				<div class="vm-order-images">
					{#if imageType === 'os'}
						{#each options.imageGroups as group (group.name)}
							{@const selected = group.versions.includes(image)}
							{@const prefix = (group.versionPrefix ?? group.name).length + 1}
							<div class="vm-order-image" class:selected>
								<button type="button" aria-pressed={selected} onclick={() => { if (!selected) images.os = group.versions[0]; }}>
									<span class="vm-order-image-icon" data-image={group.name}><Icon name={group.icon ?? 'server'} size={17} /></span>{group.name}
									{#if selected}<span class="vm-order-image-check"><Icon name="check" size={12} /></span>{/if}
								</button>
								{#if group.versions.length > 1}
									<select aria-label={`${group.name} version`} value={selected ? image : group.versions[0]}
										onchange={(event) => (images.os = event.currentTarget.value)}>
										{#each group.versions as version (version)}<option value={version}>{version.slice(prefix)}</option>{/each}
									</select>
								{:else}
									<small>{group.versions[0].slice(prefix)}</small>
								{/if}
							</div>
						{/each}
					{:else}
						{#each applications as app (app)}
							<div class="vm-order-image" class:selected={image === app}>
								<button type="button" aria-pressed={image === app} onclick={() => (images.app = app)}>
									<span class="vm-order-image-icon"><Icon name="app" size={17} /></span>{app.split(' on ')[0]}
									{#if image === app}<span class="vm-order-image-check"><Icon name="check" size={12} /></span>{/if}
								</button>
								<small>{app.split(' on ')[1]}</small>
							</div>
						{/each}
					{/if}
				</div>
				<footer class="vm-order-actions"><button type="button" class="vm-order-button secondary" onclick={close}>Cancel</button><button type="button" class="vm-order-button" onclick={() => show(1)}>Continue</button></footer>
			{:else if screen === 1}
				<table class="vm-order-plans">
					<thead><tr><th scope="col">Package</th><th scope="col">Specification</th><th scope="col">{options.showMonthlyRate ? 'Price from' : 'Price'}</th><th scope="col"><span class="sr-only">Select</span></th></tr></thead>
					<tbody>
						{#each options.plans as item (item.name)}
							<tr>
								<th scope="row">{item.name}{#if item.tag} <span class="vm-order-plan-tag">{item.tag}</span>{/if}{#if item.note}<small>{item.note}</small>{/if}</th>
								<td><div>{#each item.specs as spec (spec.label)}<span><Icon name={spec.icon} size={14} />{spec.value}{spec.label === 'CPU' ? ' CPU' : spec.label === 'RAM' ? ' RAM' : ''}</span>{/each}</div></td>
								<td>{formatRupiah(item.price)} <small>/month</small></td>
								<td><button type="button" class="vm-order-button" aria-label={`Select ${item.name}`} onclick={() => { selectedPlan = item.name; void show(2); }}>Select</button></td>
							</tr>
						{/each}
					</tbody>
				</table>
				<footer class="vm-order-actions"><button type="button" class="vm-order-button secondary" onclick={() => show(0)}>Back</button></footer>
			{:else if screen === 2}
				<fieldset class="vm-order-cycles">
					<legend class="sr-only">Billing cycle</legend>
					{#each options.terms as { name, months } (name)}
						{@const cost = options.quote(plan, name)}
						{@const discount = Math.round(100 * (cost.fullPrice - cost.price) / cost.fullPrice)}
						{@const monthly = formatRupiah(Math.round(cost.price / months))}
						<label class:selected={cycle === name}>
							<input type="radio" name="cycle" checked={cycle === name} value={name} onchange={() => (selectedTerm = name)} />
							<span><strong>{name}</strong>{#if discount}<span class="vm-order-savings">Save {discount}%</span>{/if}<small>Active for {months} {months === 1 ? 'month' : 'months'}</small></span>
							<span class="vm-order-cycle-price">
								{#if options.showMonthlyRate}
									<strong>{monthly}</strong> <span class="vm-order-rate-unit">per month</span>
									{#if months > 1}<small>Billed {formatRupiah(cost.price)} {name.toLowerCase()}</small>{/if}
								{:else}
									<strong>{formatRupiah(cost.price)}</strong>{#if discount}<s>{formatRupiah(cost.fullPrice)}</s><small>{monthly} per month</small>{/if}
								{/if}
							</span>
						</label>
					{/each}
				</fieldset>
				<footer class="vm-order-actions"><button type="button" class="vm-order-button secondary" onclick={() => show(1)}>Back</button><button type="button" class="vm-order-button" disabled={!cycle} onclick={() => show(3)}>Continue</button></footer>
			{:else if screen === 3}
				<form class="vm-order-setup" method="POST" onsubmit={(event) => { event.preventDefault(); if (setupReady) void show('payment'); }}>
					<fieldset>
						<legend>Security &amp; Identity</legend>
						<label class="vm-order-field">Hostname<input bind:value={hostname} required pattern={instanceNamePattern.source}
							maxlength="32" autocomplete="off" spellcheck={false} aria-describedby="vm-hostname-help" placeholder="server-production" /></label>
						<small id="vm-hostname-help">{instanceNameHelp}</small>
						{#if options.username}
							<label class="vm-order-field">Username<input value={options.username} readonly aria-describedby={options.usernameHelp ? 'vm-username-help' : undefined} /></label>
							{#if options.usernameHelp}<small id="vm-username-help">{options.usernameHelp}</small>{/if}
						{/if}
						<div class="vm-order-passwords">
							<PasswordField variant="auth" floatingLabel label={options.passwordLabel ?? 'Root Password'} name="rootPassword" bind:value={password} />
							<PasswordField variant="auth" floatingLabel label="Verify Password" name="verifyPassword" bind:value={confirmation}
								invalid={Boolean(confirmation) && confirmation !== password} descriptionId={confirmation && confirmation !== password ? 'vm-password-match' : undefined} />
						</div>
						<PasswordChecklist value={password} />
						{#if confirmation && confirmation !== password}<p id="vm-password-match" class="vm-order-error">Passwords must match.</p>{/if}
						<label class="vm-order-field">SSH Key (optional)
							<select bind:value={sshKey}><option value="">Select key</option>{#each keyOptions as key (key.id)}<option value={key.id}>{key.name}</option>{/each}</select>
						</label>
						<button type="button" class="vm-order-link" onclick={() => show('ssh')}>Create Key</button>
					</fieldset>
					<section class="vm-order-summary"><h3>Payment Summary</h3>{@render paymentSummary()}</section>
					<footer class="vm-order-actions"><button type="button" class="vm-order-button secondary" onclick={() => show(2)}>Back</button><button type="submit" class="vm-order-button" disabled={!setupReady}>Choose Payment Method</button></footer>
				</form>
			{:else}
				<form class="vm-order-ssh" method="POST" use:enhance={saveKey} aria-busy={savingKey}>
					<input type="hidden" name="intent" value="sshKey" />
					<label class="vm-order-field">Key Name<input name="keyName" bind:value={keyName} required maxlength="64" autocomplete="off" /></label>
					<label class="vm-order-field">Public Key<textarea name="publicKey" bind:value={publicKey} required maxlength="8192" rows="6" spellcheck={false}></textarea></label>
					{#if keyError}<p class="vm-order-error" role="alert">{keyError}</p>{/if}
					<footer class="vm-order-actions"><button type="button" class="vm-order-button secondary" disabled={savingKey} onclick={() => show(3)}>Back</button><button type="submit" class="vm-order-button" disabled={savingKey || !sshKeyNamePattern.test(keyName.trim()) || !publicKey.trim()}>{savingKey ? 'Saving…' : 'Add Key'}</button></footer>
				</form>
			{/if}
		</section>
	</div>
{/if}
