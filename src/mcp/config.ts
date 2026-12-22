import {
  readData,
  writeData
} from '../settings/index.ts';

export type MCPServer = {
  command: string;
  args: string[];
  enabled: boolean;
};

export type MCPConfig = {
  mcpServers: Record<string, MCPServer>;
};

export function getMCPConfig(): MCPConfig {
  return readData<MCPConfig>(
    'mcp.json',
    { mcpServers: {} }
  );
}

export function saveMCPConfig(config: MCPConfig) {
  writeData('mcp.json', config);
}

export function initializeMCP() {
  saveMCPConfig(getMCPConfig());
}

export function toggleMCPServer(name: string) {
  const config = getMCPConfig();
  const server = config.mcpServers[name];

  if (!server) return;

  server.enabled = !server.enabled;

  saveMCPConfig(config);
}
