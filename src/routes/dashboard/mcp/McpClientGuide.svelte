<script lang="ts">
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import Icon from '#lib/components/atoms/Icon.svelte';
	import { claudeDirectory, mcpExampleUrl } from './mcp';

	const clients = ['Claude', 'Claude Code', 'Cursor', 'VS Code', 'Windsurf', 'Other'] as const;
	type Client = (typeof clients)[number];
	type Guide = { steps: readonly string[]; label: string; example: string };

	const guides: Record<Client, Guide> = {
		Claude: {
			steps: [
				'Open Customize → Connectors in Claude, then choose Add custom connector.',
				'Name the connector Cloudra and enter the remote MCP server URL.',
				'When your MCP server asks you to sign in, review the permissions before authorizing it.'
			],
			label: 'Remote MCP server URL',
			example: mcpExampleUrl
		},
		'Claude Code': {
			steps: [
				'Add the remote server from a terminal with the command below.',
				'In Claude Code, use /mcp to inspect the connection and authenticate if prompted.'
			],
			label: 'Terminal command',
			example: `claude mcp add --transport http cloudra ${mcpExampleUrl}`
		},
		Cursor: {
			steps: [
				'Open .cursor/mcp.json in your workspace.',
				'Add the cloudra entry under mcpServers, then check its connection in the MCP settings.'
			],
			label: '.cursor/mcp.json example',
			example: JSON.stringify({ mcpServers: { cloudra: { url: mcpExampleUrl } } }, null, 2)
		},
		'VS Code': {
			steps: [
				'Open .vscode/mcp.json in your workspace.',
				'Add cloudra under servers, then start it from MCP: List Servers.'
			],
			label: '.vscode/mcp.json example',
			example: JSON.stringify({ servers: { cloudra: { type: 'http', url: mcpExampleUrl } } }, null, 2)
		},
		Windsurf: {
			steps: [
				'Open the MCP settings in Cascade and edit mcp_config.json.',
				'Add cloudra under mcpServers, then refresh the list of MCP servers.'
			],
			label: 'mcp_config.json example',
			example: JSON.stringify({ mcpServers: { cloudra: { serverUrl: mcpExampleUrl } } }, null, 2)
		},
		Other: {
			steps: [
				'In your client’s MCP settings, add a remote server and select Streamable HTTP.',
				'Enter the server URL. Use your deployed server’s sign-in or token if authentication is required.'
			],
			label: 'Remote MCP server URL',
			example: mcpExampleUrl
		}
	};

	let client = $state<Client>('Claude');
	const guide = $derived(guides[client]);
</script>

<section class="mcp-setup" aria-labelledby="mcp-connect-heading">
	<h2 id="mcp-connect-heading">Connect your AI client</h2>
	<p class="mcp-description">Cloudra MCP URL <code>{mcpExampleUrl}</code> · Streamable HTTP</p>

	<a class="mcp-card mcp-directory" href={claudeDirectory} target="_blank" rel="noopener noreferrer">
		<span class="mcp-icon"><Icon name="sparkle" size={20} /></span>
		<span><strong>Claude connectors directory</strong><small>Browse connectors and custom MCP setup options.</small></span>
		<Icon name="external" size={15} />
	</a>

	<div class="mcp-card mcp-guide">
		<div class="mcp-clients" role="group" aria-label="AI clients">
			{#each clients as item (item)}
				<button type="button" aria-pressed={client === item} onclick={() => (client = item)}>{item}</button>
			{/each}
		</div>
		<div class="mcp-instructions">
			<ol>
				{#each guide.steps as step, index (step)}
					<li><span aria-hidden="true">{index + 1}</span><p>{step}</p></li>
				{/each}
			</ol>
			<div class="mcp-code-field">
				<span>{guide.label}</span>
				<pre><code>{guide.example}</code></pre>
				<CopyButton value={guide.example} label={`Copy ${guide.label}`} />
			</div>
			<p class="mcp-description">A live connection requires a deployed MCP server and its own sign-in. The URL and settings above are examples.</p>
		</div>
	</div>
</section>
