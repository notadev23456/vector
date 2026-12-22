import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

import { getMCPConfig } from './config.ts';

type Connection = {
  client: Client;
  tools: Awaited<ReturnType<Client['listTools']>>['tools'];
};

const connections = new Map<string, Connection>();
const errors = new Map<string, string>();

export async function connectMCP(name: string) {
  const config = getMCPConfig();
  const server = config.mcpServers[name];

  if (!server?.enabled) return;
  if (connections.has(name)) return;

  errors.delete(name);

  const client = new Client({
    name: 'Vector',
    version: '1.0.0'
  });

  try {
    const transport = new StdioClientTransport({
      command: server.command,
      args: server.args || [],
      stderr: 'ignore'
    });

    await client.connect(transport, {
      timeout: 30000
    });

    const tools: Connection['tools'] = [];
    let cursor: string | undefined;

    do {
      const result = await client.listTools(
        cursor ? { cursor } : undefined,
        { timeout: 30000 }
      );

      tools.push(...result.tools);
      cursor = result.nextCursor;
    } while (cursor);

    connections.set(name, { client, tools });

    client.onclose = () => {
      if (connections.get(name)?.client === client) {
        connections.delete(name);
      }
    };

  } catch (error) {
    errors.set(name, String(error));
    await client.close().catch(() => {});
  }
}

export async function disconnectMCP(name: string) {
  const connection = connections.get(name);

  connections.delete(name);

  if (connection) {
    await connection.client.close();
  }
}

export async function startMCP() {
  const config = getMCPConfig();

  await Promise.allSettled(
    Object.entries(config.mcpServers)
      .filter(([, server]) => server.enabled)
      .map(([name]) => connectMCP(name))
  );
}

export async function stopMCP() {
  await Promise.allSettled(
    [...connections.keys()].map(disconnectMCP)
  );
}

export function getMCPStatus() {
  const config = getMCPConfig();

  return Object.entries(config.mcpServers)
    .map(([name, server]) => ({
      name,
      enabled: server.enabled,
      connected: connections.has(name),
      tools: connections.get(name)?.tools.length || 0,
      error: errors.get(name) || ''
    }));
}

export function getMCPTools() {
  return [...connections.entries()].flatMap(
    ([server, connection]) =>
      connection.tools.map(tool => ({
        server,
        name: tool.name,
        description: tool.description || '',
        inputSchema: tool.inputSchema
      }))
  );
}

export async function callMCPTool(
  server: string,
  name: string,
  args: Record<string, unknown>
) {
  const connection = connections.get(server);

  if (!connection) {
    throw new Error('MCP server is not connected.');
  }

  if (!connection.tools.some(tool => tool.name === name)) {
    throw new Error('Unknown MCP tool.');
  }

  const result = await connection.client.callTool(
    { name, arguments: args },
    undefined,
    { timeout: 120000 }
  );

  return JSON.stringify(result);
}
