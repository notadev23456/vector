import {
  BoxRenderable,
  TextRenderable,
  type CliRenderer
} from '@opentui/core';

import { theme } from './theme';

export function createSidebar(renderer: CliRenderer) {
  const box = new BoxRenderable(renderer, {
    id: 'chat-sidebar',
    width: 32,
    height: '100%',
    backgroundColor: '#151515',
    flexDirection: 'column',
    padding: 1
  });

  const content = new TextRenderable(renderer, {
    id: 'sidebar-content',
    content: '',
    fg: theme.text,
    flexGrow: 1
  });

  const version = new TextRenderable(renderer, {
    id: 'sidebar-version',
    content: '● Vector 1.0.0',
    fg: theme.primary
  });

  box.add(content);
  box.add(version);

  function update(data: {
    name: string;
    model: string;
    mode: string;
    messages: number;
    busy: boolean;
    tasks?: {
      task: string;
      status: string;
    }[];
    files?: string[];
  }) {
    content.content = [
      data.name,
      '',
      'Context',
      `${data.messages} messages`,
      'Tokens: unavailable',
      'Cost: unavailable',
      '',
      'Model',
      data.model || 'Not selected',
      '',
      'Agent',
      data.mode,
      '',
      'Project',
      process.cwd(),
      '',
      'Files',
      ...(data.files?.length
        ? data.files.slice(-8)
        : ['No tracked changes']),
      '',
      'Tasks',
      ...(data.tasks?.length
        ? data.tasks.map(t =>
            (t.status === 'completed' ? '[x] ' :
             t.status === 'in_progress' ? '[~] ' :
             '[ ] ') + t.task
          )
        : ['No tasks']),
      '',
      'MCP',
      'No servers connected',
      '',
      'Status',
      data.busy ? '● Generating...' : '● Ready'
    ].join('\n');
  }

  return { box, update };
}
