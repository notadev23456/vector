#!/usr/bin/env bun
import {
  startMCP,
  stopMCP,
  connectMCP,
  disconnectMCP,
  getMCPStatus,
  getMCPTools
} from './mcp/manager.ts';
import {
  getSettings,
  saveSettings
} from './settings/index.ts';

import {
  getMCPConfig,
  initializeMCP,
  toggleMCPServer
} from './mcp/config.ts';
import { formatModelName, registerModelName } from './ai/model-names';

import { runAgent } from './ai/agent';
import {
  getPermissions,
  setPermission
} from './permissions';
import {
  todos,
  changedFiles,
  openBrowser
} from './tools/executor';
import { createChat } from './tui/chat.ts';

import { generate, listModels } from './ai/engine';
import { getCredentials, removeCredential } from './config';
import {
  createSession,
  getSessions,
  saveSession,
  deleteSession,
  forkSession
} from './sessions';
import { readdirSync } from 'node:fs';
import { setupKeyboard } from './tui/keyboard';
import { ModalManager } from './tui/modal';
import { providers } from './providers';

import {
  createCliRenderer,
  BoxRenderable,
  TextRenderable
} from '@opentui/core';

import { theme } from './tui/theme';
import { commands } from './commands';

const renderer = await createCliRenderer();

renderer.setBackgroundColor(theme.background);

const savedSettings = getSettings();

let mode = savedSettings.mode === 'Plan'
  ? 'Plan'
  : 'Build';

let selectedModel = getCredentials()['Google Gemini']
  ? savedSettings.selectedModel
  : '';

if (selectedModel && savedSettings.modelName) {
  registerModelName(
    selectedModel,
    savedSettings.modelName
  );
}

let session = getSessions().find(
  item => item.id === savedSettings.lastSessionId
) || createSession();
let busy = false;

const root = new BoxRenderable(renderer, {
  id: 'vector',
  width: '100%',
  height: '100%',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center'
});

const panel = new BoxRenderable(renderer, {
  id: 'panel',
  width: '90%',
  flexDirection: 'column'
});

const logo = new TextRenderable(renderer, {
  id: 'logo',
  fg: theme.primary,
  content: `
██╗   ██╗███████╗ ██████╗████████╗ ██████╗ ██████╗
██║   ██║██╔════╝██╔════╝╚══██╔══╝██╔═══██╗██╔══██╗
██║   ██║█████╗  ██║        ██║   ██║   ██║██████╔╝
╚██╗ ██╔╝██╔══╝  ██║        ██║   ██║   ██║██╔══██╗
 ╚████╔╝ ███████╗╚██████╗   ██║   ╚██████╔╝██║  ██║
  ╚═══╝  ╚══════╝ ╚═════╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝
`
});

const output = new TextRenderable(renderer, {
  id: 'output',
  content: 'AI Development Terminal — /help',
  fg: theme.text
});

const input = new TextRenderable(renderer, {
  id: 'prompt',
  width: '100%',
  content: '> Ask anything... ▏',
  fg: theme.text,
  bg: theme.surface
});

const footer = new TextRenderable(renderer, {
  id: 'footer',
  content: 'Build | No model connected | Ctrl+C',
  fg: theme.muted
});

root.add(logo);
panel.add(output);
panel.add(input);
panel.add(footer);
root.add(panel);
renderer.root.add(root);

const modal = new ModalManager(renderer);

const chat = createChat(renderer);
let chatActive = false;

function persistState() {
  saveSettings({
    selectedModel,
    modelName: selectedModel
      ? formatModelName(selectedModel)
      : '',
    mode,
    lastSessionId: session.id
  });
}

function refreshChat() {
  persistState();
  chat.updateModel(mode, formatModelName(selectedModel));

  chat.sidebar.update({
    name: session.name,
    model: formatModelName(selectedModel),
    mode,
    messages: session.messages.length,
    tasks: todos,
    files: [...changedFiles],
    busy
  });
}

function showChat() {
  if (!chatActive) {
    root.visible = false;
    chat.root.visible = true;
    chatActive = true;
  }

  refreshChat();
}

function showHome() {
  persistState();
  chat.root.visible = false;
  root.visible = true;
  chatActive = false;
}

function loadChat() {
  chat.clear();

  for (const message of session.messages) {
    chat.addMessage(message.role, message.content);
  }

  showChat();
}

chat.root.visible = false;
renderer.root.add(chat.root);


function openModal(
  title: string,
  items: string[],
  callback?: (value: string) => void
) {
  modal.open(title, items, callback);
}

function updateFooter() {
  persistState();
  footer.content =
    `${mode} | ${formatModelName(selectedModel)} | Ctrl+C`;
}

function setMode(next: string) {
  mode = next;
  updateFooter();
  output.content = `Mode ${mode} activated.`;
  refreshChat();
}

async function selectModel() {
  output.content = 'Loading Gemini models...';

  try {
    const models = await listModels();

    if (!models.length) {
      output.content = 'No compatible models found.';
      return;
    }

    const choices = new Map<string, string>();

    for (const model of models) {
      const name = model.name
        .replace(/^models\//i, '');

      registerModelName(model.id, name);

      let label = name;
      let index = 2;

      while (choices.has(label)) {
        label = `${name} (${index++})`;
      }

      choices.set(label, model.id);
    }

    openModal(
      'Select Model - Google Gemini',
      [...choices.keys()],
      value => {
        selectedModel = choices.get(value)!;

        updateFooter();
        refreshChat();

        output.content = 'Model selected: ' + value;
      }
    );
  } catch (error) {
    output.content = String(error);
    console.error(error);
  }
}


function approveTool(
  name: string,
  args: any
): Promise<boolean> {
  return new Promise(resolve => {
    const detail =
      args.command ||
      args.path ||
      args.url ||
      name;

    chat.addMessage(
      'system',
      'Permission requested: ' + name + '\n' +
      JSON.stringify(args, null, 2)
    );

    openModal(
      name + ': ' + detail,
      ['Deny', 'Allow once'],
      value => resolve(value === 'Allow once')
    );

    const timer = setInterval(() => {
      if (!modal.active) {
        clearInterval(timer);
        resolve(false);
      }
    }, 100);
  });
}

function permissionSettings() {
  const permissions = getPermissions();

  openModal(
    'Permissions',
    Object.entries(permissions).map(
      ([name, value]) => name + ' | ' + value
    ),
    item => {
      const name = item.split(' | ')[0];

      openModal(
        'Permission: ' + name,
        ['ask', 'allow', 'deny'],
        value => {
          setPermission(
            name,
            value as 'ask' | 'allow' | 'deny'
          );

          permissionSettings();
        }
      );
    }
  );
}

async function ask(message: string) {
  if (!selectedModel) {
    output.content = 'Use /connect and /models first.';

    if (chatActive) {
      chat.addMessage(
        'error',
        'Use /connect and /models first.'
      );
    }

    return;
  }

  if (busy) return;

  busy = true;
  const current = session;

  if (current.name === 'New conversation') {
    current.name = message.slice(0, 40);
  }

  showChat();

  chat.addMessage('user', message);

  const response = chat.addMessage(
    'assistant',
    'Thinking...'
  );

  const messages = [
    ...current.messages,
    { role: 'user' as const, content: message }
  ];

  refreshChat();

  try {
    const answer = await runAgent(
      selectedModel,
      messages,
      mode,
      {
        approve: approveTool,
        onTool: (name, result) => {
          const summary = name === 'read_file'
            ? 'File read completed.'
            : result.slice(0, 1500);

          chat.addMessage(
            'system',
            name + '\\n' + summary
          );

          refreshChat();
        }
      }
    );

    current.messages = [
      ...messages,
      { role: 'assistant', content: answer }
    ];

    saveSession(current);

    response.content = answer;
  } catch (error) {
    response.content = 'Request failed.';
    chat.addMessage('error', String(error));
  } finally {
    busy = false;
    refreshChat();
  }
}

async function submit(value: string) {
  if (!value) return;

  if (busy && value !== '/exit') {
    output.content = 'Wait for the current request.';
    return;
  }

  if (!value.startsWith('/')) {
    await ask(value);
    return;
  }

  const [name, ...args] = value.slice(1).split(/\s+/);

  switch (name) {
    case 'connect':
      openModal('Connect provider', providers, provider => {
        modal.openApi(provider, saved => {
          output.content = saved
            ? provider + ' API key saved locally.'
            : 'Connection cancelled.';
        });
      });
      break;

    case 'disconnect': {
      const connected = Object.keys(getCredentials());

      if (!connected.length) {
        output.content = 'No saved credentials.';
        break;
      }

      openModal('Disconnect provider', connected, provider => {
        removeCredential(provider);

        if (provider === 'Google Gemini') {
          selectedModel = '';
          updateFooter();
          refreshChat();
        }

        output.content = provider + ' disconnected.';
      });
      break;
    }

    case 'providers': {
      const credentials = getCredentials();

      openModal(
        'AI Providers',
        providers.map(p =>
          p + (credentials[p] ? ' [Key saved]' : '')
        )
      );
      break;
    }

    case 'models':
      await selectModel();
      break;

    case 'help':
      openModal(
        'Vector Commands',
        Object.entries(commands).map(
          ([k, v]) => `/${k} - ${v}`
        )
      );
      break;

    case 'mode':
      if (args[0]?.toLowerCase() === 'plan') {
        setMode('Plan');
      } else if (args[0]?.toLowerCase() === 'build') {
        setMode('Build');
      } else {
        openModal('Select mode', ['Plan', 'Build'], setMode);
      }
      break;

    case 'plan':
      setMode('Plan');
      break;

    case 'build':
      setMode('Build');
      break;

    case 'new':
      session = createSession();
      chat.clear();
      showHome();
      output.content = 'New conversation created.';
      break;

    case 'sessions': {
      const sessions = getSessions();

      openModal(
        'Saved conversations',
        sessions.map(s => s.id + ' | ' + s.name),
        value => {
          const id = value.split(' | ')[0];
          const found = sessions.find(s => s.id === id);

          if (found) {
            session = found;
            loadChat();
          }
        }
      );
      break;
    }

    case 'rename':
      if (!args.length) {
        output.content = 'Usage: /rename <name>';
        break;
      }

      session.name = args.join(' ');
      saveSession(session);
      output.content = 'Renamed: ' + session.name;
      refreshChat();
      break;

    case 'delete':
      openModal(
        'Delete current conversation?',
        ['Cancel', 'Delete'],
        value => {
          if (value === 'Delete') {
            deleteSession(session.id);
            session = createSession();
            chat.clear();
            showHome();
            output.content = 'Conversation deleted.';
          }
        }
      );
      break;

    case 'fork':
      session = forkSession(session);
      loadChat();
      output.content = 'Conversation duplicated.';
      break;

    case 'retry': {
      const messages = session.messages;
      const last = messages.findLastIndex(
        m => m.role === 'user'
      );

      if (last < 0 || !selectedModel) {
        output.content = 'No message to retry or model selected.';
        break;
      }

      const previous = [...messages];
      const message = messages[last].content;
      session.messages = messages.slice(0, last);
      loadChat();

      await ask(message);

      if (session.messages.length === last) {
        session.messages = previous;
        loadChat();
      }
      break;
    }

    case 'files':
      openModal(
        'Project files',
        readdirSync(process.cwd(), {
          withFileTypes: true
        }).filter(f => f.name !== '.git')
          .map(f => f.isDirectory()
            ? '[DIR] ' + f.name
            : f.name)
      );
      break;

    case 'projects':
      openModal('Current project', [process.cwd()]);
      break;

    case 'status':
      output.content =
        `Mode: ${mode}\nProject: ${process.cwd()}\n` +
        `Model: ${formatModelName(selectedModel)}\n` +
        `Session: ${session.name}`;
      break;

    case 'settings':
      openModal('Vector Settings', [
        'Permissions',
        'Execution environment',
        'Appearance',
        'API credentials'
      ], value => {
        if (value === 'Permissions') {
          permissionSettings();
        } else if (value === 'API credentials') {
          openModal('Connect provider', providers, provider => {
            modal.openApi(provider, () => {});
          });
        } else if (value === 'Execution environment') {
          openModal('Execution environment', [
            'Current machine: Active',
            'Docker Sandbox: Not implemented',
            'Remote SSH: Not implemented'
          ]);
        } else {
          appearanceSettings();
        }
      });
      break;

    case 'permissions':
      permissionSettings();
      break;

    case 'agents':
      openModal('Agents', ['The Agency - Coming soon']);
      break;

    case 'mcp':
      mcpSettings();
      break;

    case 'keybinds':
      openModal('Keyboard shortcuts', [
        'Enter - Submit / Select',
        'Escape - Close / Cancel',
        'Up / Down - Navigate',
        'Ctrl+C - Exit'
      ]);
      break;

    case 'clear':
      output.content = '';
      if (chatActive) chat.clear();
      break;

    case 'version':
      output.content = 'Vector v1.0.0';
      break;

    case 'discord':
      if (chatActive) {
        chat.addMessage(
          'system',
          'https://discord.gg/nQRQDTnSMM'
        );
      } else {
        output.content = 'https://discord.gg/nQRQDTnSMM';
      }

      openBrowser('https://discord.gg/nQRQDTnSMM')
        .catch(() => {});
      break;

    case 'exit':
      renderer.destroy();
      break;

    default:
      output.content = Object.hasOwn(commands, name)
        ? `/${name}: Not implemented yet.`
        : `Unknown command: /${name}`;
  }
}

setupKeyboard(renderer, modal, (value) => {
  chat.setPrompt(value);
  input.content = value
    ? '> ' + value + ' ▏'
    : '> Ask anything... ▏';
}, submit);


renderer.keyInput.on('keypress', key => {
  if (!chatActive || modal.active) return;

  if (key.name === 'pageup') {
    chat.scroll(-1);
  }

  if (key.name === 'pagedown') {
    chat.scroll(1);
  }
});


function appearanceSettings() {
  const settings = getSettings();

  openModal('Appearance', [
    'Theme: Vector Dark',
    'Accent: #66CEFA',
    'Sidebar: ' + (
      settings.appearance.sidebar
        ? 'Visible'
        : 'Hidden'
    )
  ], value => {
    if (value.startsWith('Sidebar:')) {
      const visible = !settings.appearance.sidebar;

      saveSettings({
        appearance: {
          ...settings.appearance,
          sidebar: visible
        }
      });

      chat.sidebar.box.visible = visible;
    }

    appearanceSettings();
  });
}

function mcpSettings() {
  const servers = getMCPStatus();

  if (!servers.length) {
    openModal('MCP Servers', [
      'No servers configured',
      'Config: ~/.vector/mcp.json'
    ]);
    return;
  }

  const choices = new Map<string, string>();

  for (const server of servers) {
    const status = server.connected
      ? 'Connected'
      : server.error
        ? 'Error'
        : server.enabled
          ? 'Disconnected'
          : 'Disabled';

    choices.set(
      server.name + ' | ' + status +
      ' | ' + server.tools + ' tools',
      server.name
    );
  }

  openModal('MCP Servers', [...choices.keys()], value => {
    const name = choices.get(value);
    if (!name) return;

    const server = getMCPStatus().find(s => s.name === name);
    if (!server) return;

    openModal(name, [
      server.enabled ? 'Disable' : 'Enable',
      'Reconnect',
      'View tools',
      'View status',
      'Back'
    ], async action => {
      try {
        if (action === 'Disable') {
          toggleMCPServer(name);
          await disconnectMCP(name);
        } else if (action === 'Enable') {
          toggleMCPServer(name);
          await connectMCP(name);
        } else if (action === 'Reconnect') {
          await disconnectMCP(name);
          await connectMCP(name);
        } else if (action === 'View tools') {
          openModal(
            name + ' - Tools',
            getMCPTools()
              .filter(t => t.server === name)
              .map(t => t.name)
          );
          return;
        } else if (action === 'View status') {
          openModal(name, [
            server.connected ? 'Connected' : 'Disconnected',
            server.error || 'No recorded error'
          ]);
          return;
        }
      } catch (error) {
        chat.addMessage('error', String(error));
      }

      refreshChat();
      mcpSettings();
    });
  });
}

initializeMCP();

startMCP().then(() => refreshChat()).catch(error => {
  console.error('MCP:', error);
});

process.once('beforeExit', () => {
  void stopMCP();
});

chat.sidebar.box.visible =
  savedSettings.appearance.sidebar;

updateFooter();

if (session.messages.length > 0) {
  loadChat();
} else {
  refreshChat();
}
