<script lang="ts">
	import { enhance } from '$app/forms';
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import type { VmInstance } from '../../vm-detail';
	import { domainBackends, natNetworkLimits, type NatNetwork } from '../nat-network';

	let { vm, requestId }: {
		vm: VmInstance & NatNetwork & { address: string; nat: NonNullable<VmInstance['nat']> };
		requestId: string;
	} = $props();
	const limits = $derived(natNetworkLimits(vm.plan));
	const portsUsed = $derived(vm.forwards.length + 1);
</script>

{#snippet remove(intent: 'removePort' | 'removeDomain', id: string, label: string)}
	<form method="POST" use:enhance>
		<input type="hidden" name="intent" value={intent} />
		<input type="hidden" name="resourceId" value={id} />
		<button class="vm-button vm-icon-button remove-network" type="submit" aria-label={label} title={label}><Icon name="trash" size={14} /></button>
	</form>
{/snippet}

<div class="nat-network">
	<section class="panel vm-panel" aria-labelledby="nat-ports">
		<header class="vm-panel-heading">
			<div><h2 id="nat-ports">Port Forwarding</h2><p>Map demo TCP and UDP traffic from {vm.address} to a port on your VPS. The public port is assigned automatically.</p></div>
			<span class="vm-network-tag">{portsUsed} / {limits.ports} ports</span>
		</header>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to the horizontal scroll area) -->
		<div class="nat-table-scroll" role="region" aria-label="Port forwards" tabindex="0">
			<table>
				<thead><tr><th scope="col">Protocol</th><th scope="col">Public address</th><th scope="col">VPS port</th><th scope="col">Description</th><th scope="col">Actions</th></tr></thead>
				<tbody>
					<tr>
						<td>TCP + UDP</td>
						<td><span class="nat-address"><code>{vm.nat.remoteAddress}</code><CopyButton value={vm.nat.remoteAddress} label="Copy remote access address" /></span></td>
						<td>VPS:22</td><td><span class="vm-network-tag">Remote access</span> SSH</td><td></td>
					</tr>
					{#each vm.forwards as forward (forward.id)}
						{@const address = `${vm.address}:${forward.publicPort}`}
						<tr>
							<td>TCP + UDP</td><td><span class="nat-address"><code>{address}</code><CopyButton value={address} label={`Copy public address for port ${forward.port}`} /></span></td>
							<td>VPS:{forward.port}</td><td>{forward.description || '—'}</td>
							<td>{@render remove('removePort', forward.id, `Remove port ${forward.port}`)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<form class="nat-edit" method="POST" use:enhance>
			<input type="hidden" name="intent" value="addPort" /><input type="hidden" name="requestId" value={requestId} />
			<h3>Add port forward</h3>
			<div class="nat-fields ports">
				<label>VPS port<input name="port" type="number" min="1" max="65535" step="1" required placeholder="8080" /></label>
				<label>Description (optional)<input name="description" maxlength="100" placeholder="Web server" /></label>
				<button type="submit" class="vm-button vm-primary" disabled={portsUsed >= limits.ports}>Add Port</button>
			</div>
		</form>
	</section>

	<section class="panel vm-panel" aria-labelledby="nat-domains">
		<header class="vm-panel-heading">
			<div><h2 id="nat-domains">Domains</h2><p>Set up an HTTPS domain for the service on your VPS in this demo.</p></div>
			<span class="vm-network-tag">{vm.domains.length} / {limits.domains} domains</span>
		</header>
		<aside class="nat-dns">
			<h3>Point your domain at the NAT router first</h3>
			<div class="nat-address"><span>The example A record points to <code>{vm.address}</code>.</span><CopyButton value={vm.address} label="Copy demo router address" /></div>
			<p>DNS status and HTTPS routing are simulated here.</p>
		</aside>
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard access to the horizontal scroll area) -->
		<div class="nat-table-scroll" role="region" aria-label="Domains" tabindex="0">
			<table>
				<thead><tr><th scope="col">Domain</th><th scope="col">Forwards to</th><th scope="col">Backend</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
				<tbody>
					{#each vm.domains as domain (domain.id)}
						<tr>
							<th scope="row">{domain.name}</th><td>VPS:{domain.port}</td><td>{domain.backend}</td>
							<td><span class="vm-status" class:vm-running={domain.active}>{domain.active ? 'Active' : 'Waiting for DNS'}</span></td>
							<td>{@render remove('removeDomain', domain.id, `Remove ${domain.name}`)}</td>
						</tr>
					{:else}
						<tr><td class="nat-empty" colspan="5">No domains yet.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		<form class="nat-edit" method="POST" use:enhance>
			<input type="hidden" name="intent" value="addDomain" /><input type="hidden" name="requestId" value={requestId} />
			<h3>Add domain</h3>
			<div class="nat-fields domains">
				<label>Domain<input name="domain" autocomplete="off" spellcheck="false" required maxlength="253" placeholder="app.example.com" /></label>
				<label>VPS port<input name="port" type="number" min="1" max="65535" step="1" required value="80" /></label>
				<label>Backend<select name="backend">{#each domainBackends as option (option)}<option>{option}</option>{/each}</select></label>
				<button type="submit" class="vm-button vm-primary" disabled={vm.domains.length >= limits.domains}>Add Domain</button>
			</div>
			<p>Subdomains such as app.example.com are supported.</p>
		</form>
	</section>

	<section class="panel vm-panel" aria-labelledby="nat-outbound">
		<h2 id="nat-outbound">Outbound Ports</h2>
		<p>The demo lists the following outbound IPv4 restrictions. <code>UDP 19, TCP 23, TCP 25, TCP 135–139, UDP 137–138, UDP 389, port 445, UDP 1900, TCP 2323, UDP 3702, TCP 6660–6669, UDP 11211</code>.</p>
		<p>Need access to one of these ports? <a class="vm-link" href="/dashboard?panel=helpdesk">Open a support ticket</a></p>
	</section>
</div>

<style>
	.nat-network { display: grid; gap: 18px; min-width: 0; }
	.nat-network p { margin-top: 5px; color: var(--muted); font-size: 12px; }
	.nat-network .vm-panel-heading { align-items: flex-start; }
	.nat-network .vm-panel-heading > div { flex: 1; }
	.nat-network h3 { font-size: 13px; font-weight: 650; }
	.nat-table-scroll { overflow-x: auto; margin-top: 12px; border: 1px solid var(--line); border-radius: 8px; }
	table { width: 100%; min-width: 520px; border-collapse: collapse; font-size: 12px; text-align: left; }
	th, td { padding: 9px 12px; font-weight: 400; overflow-wrap: anywhere; }
	thead { background: #f6f7f6; color: var(--muted); }
	tbody tr { border-top: 1px solid var(--line); }
	tr > :last-child { text-align: right; }
	.nat-empty { height: 48px; color: var(--muted); text-align: center; }
	.nat-address { display: flex; align-items: center; gap: 6px; }
	.nat-address code { white-space: nowrap; }
	.nat-address :global(.copy-button), .remove-network { width: 25px; min-height: 25px; }
	.remove-network { border-color: transparent; color: var(--muted); }
	.remove-network:hover { background: #fff1f1; color: #ab282e; }
	.nat-edit { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--line); }
	.nat-fields { display: grid; align-items: end; gap: 8px; margin-top: 10px; }
	.nat-fields.ports { grid-template-columns: minmax(95px, 1fr) minmax(120px, 2fr) minmax(100px, .8fr); }
	.nat-fields.domains { grid-template-columns: minmax(140px, 2fr) repeat(2, minmax(78px, .55fr)) minmax(100px, .8fr); }
	.nat-fields label { display: grid; gap: 4px; color: var(--muted); font-size: 12px; }
	.nat-fields :is(input, select) { width: 100%; min-height: 38px; padding: 7px 9px; border: 1px solid #d9ded9; border-radius: 5px; background: white; color: var(--ink); }
	.nat-fields .vm-button { min-height: 38px; }
	.nat-dns { margin-top: 12px; padding: 12px; border-radius: 6px; background: #fff5ef; font-size: 12px; }
	.nat-dns .nat-address { flex-wrap: wrap; }
	@media (max-width: 640px) {
		.nat-fields.ports, .nat-fields.domains { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		.nat-fields label:has(input[name='domain']), .nat-fields button { grid-column: 1 / -1; }
	}
</style>
