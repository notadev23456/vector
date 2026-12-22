import {
  BoxRenderable,
  TextRenderable,
  type CliRenderer
} from '@opentui/core';

import { theme } from './theme';
import { saveCredential } from '../config';

export function openApiModal(
  renderer: CliRenderer,
  provider: string,
  onClose: (saved: boolean) => void
) {
  let key = '';

  const box = new BoxRenderable(renderer, {
    id: 'api-modal',
    position: 'absolute',
    top: '25%',
    left: '15%',
    width: '70%',
    height: '50%',
    zIndex: 200,
    border: true,
    borderColor: theme.primary,
    backgroundColor: theme.surface,
    flexDirection: 'column',
    padding: 1
  });

  const title = new TextRenderable(renderer, {
    id: 'api-title',
    content: `Connect ${provider}`,
    fg: theme.primary
  });

  const field = new TextRenderable(renderer, {
    id: 'api-field',
    content: 'API Key: ',
    fg: theme.text
  });

  const status = new TextRenderable(renderer, {
    id: 'api-status',
    content: 'Enter: Save | Esc: Cancel',
    fg: theme.muted
  });

  box.add(title);
  box.add(field);
  box.add(status);

  function close(saved: boolean) {
    renderer.keyInput.off('keypress', handler);
    renderer.root.remove('api-modal');
    box.destroy();
    key = '';
    onClose(saved);
  }

  function handler(event: any) {
    if (event.name === 'escape') {
      close(false);
      return;
    }

    if (event.name === 'return' || event.name === 'enter') {
      if (!key.trim()) {
        status.content = 'API key required.';
        return;
      }

      try {
        saveCredential(provider, key.trim());
        close(true);
      } catch {
        status.content = 'Unable to save credentials.';
      }

      return;
    }

    if (event.name === 'backspace') {
      key = key.slice(0, -1);
    } else if (
      !event.ctrl &&
      !event.meta &&
      event.sequence &&
      /^[\x20-\x7E]+$/.test(event.sequence)
    ) {
      key += event.sequence;
    }

    field.content = 'API Key: ' + '•'.repeat(key.length);
  }

  renderer.root.add(box);
  renderer.keyInput.on('keypress', handler);
}
