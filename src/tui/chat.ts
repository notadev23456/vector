import {
  BoxRenderable,
  TextRenderable,
  ScrollBoxRenderable,
  type CliRenderer
} from '@opentui/core';

import { theme } from './theme';
import { createSidebar } from './sidebar.ts';

export function createChat(renderer: CliRenderer) {
  let counter = 0;

  const root = new BoxRenderable(renderer, {
    id: 'chat-view',
    width: '100%',
    height: '100%',
    flexDirection: 'row'
  });

  const main = new BoxRenderable(renderer, {
    id: 'chat-main',
    flexGrow: 1,
    flexBasis: 0,
    height: '100%',
    flexDirection: 'column',
    padding: 1
  });

  const history = new ScrollBoxRenderable(renderer, {
    id: 'chat-history',
    flexGrow: 1,
    width: '100%',
    stickyScroll: true,
    stickyStart: 'bottom'
  });

  const promptBox = new BoxRenderable(renderer, {
    id: 'chat-prompt-box',
    width: '100%',
    minHeight: 4,
    backgroundColor: '#202020',
    flexDirection: 'column',
    padding: 1,
    border: ['left'],
    borderColor: theme.primary
  });

  const prompt = new TextRenderable(renderer, {
    id: 'chat-prompt',
    content: '▏',
    fg: theme.text
  });

  const modelInfo = new TextRenderable(renderer, {
    id: 'chat-model-info',
    content: 'Build | No model selected',
    fg: theme.primary
  });

  const shortcuts = new TextRenderable(renderer, {
    id: 'chat-shortcuts',
    content: 'Ctrl+P commands | PgUp/PgDn scroll',
    fg: theme.muted
  });

  const sidebar = createSidebar(renderer);

  promptBox.add(prompt);
  promptBox.add(modelInfo);

  main.add(history);
  main.add(promptBox);
  main.add(shortcuts);

  root.add(main);
  root.add(sidebar.box);

  const entries: BoxRenderable[] = [];

  function addMessage(
    role: 'user' | 'assistant' | 'error' | 'system',
    content: string
  ) {
    const id = `message-${counter++}`;

    const color =
      role === 'error'
        ? theme.error
        : role === 'user'
          ? theme.primary
          : theme.border;

    const card = new BoxRenderable(renderer, {
      id,
      width: '100%',
      flexShrink: 0,
      flexDirection: 'column',
      backgroundColor:
        role === 'assistant' ? theme.background : '#181818',
      border: ['left'],
      borderColor: color,
      padding: 1,
      marginBottom: 1
    });

    const label = new TextRenderable(renderer, {
      id: `${id}-label`,
      content:
        role === 'user' ? 'You' :
        role === 'assistant' ? 'Vector' :
        role === 'error' ? 'Error' : 'System',
      fg: role === 'error' ? theme.error : theme.primary
    });

    const text = new TextRenderable(renderer, {
      id: `${id}-content`,
      content,
      fg: theme.text,
      width: '100%',
      wrapMode: 'word'
    });

    card.add(label);
    card.add(text);

    history.add(card);
    entries.push(card);

    return text;
  }

  function clear() {
    for (const entry of entries) {
      entry.destroy();
    }

    entries.length = 0;
  }

  function setPrompt(value: string) {
    prompt.content = value + '▏';
  }

  function updateModel(mode: string, model: string) {
    modelInfo.content =
      `${mode} · ${model || 'No model selected'}`;
  }

  function scroll(direction: number) {
    history.scrollBy(direction * 5);
  }

  return {
    root,
    history,
    sidebar,
    addMessage,
    clear,
    setPrompt,
    updateModel,
    scroll
  };
}
