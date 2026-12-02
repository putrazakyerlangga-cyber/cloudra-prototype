export const mcpPath = '/dashboard/mcp';
export const mcpExampleUrl = 'https://mcp.cloudra.id';
export const claudeDirectory = 'https://claude.com/marketplace/connectors-plugins';
export const mcpPermissions = [
	{ id: 'services', label: 'Read services' },
	{ id: 'usage', label: 'Read usage' },
	{ id: 'billing', label: 'Read billing' }
] as const;

export type McpPermission = (typeof mcpPermissions)[number]['id'];
export type DemoMcpToken = { id: string; name: string; permissions: McpPermission[]; previewId: string; createdAt: number };
