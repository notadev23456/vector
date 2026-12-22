import type { CliRenderer } from '@opentui/core';
import type { ModalManager } from './modal';

export function setupKeyboard(
  renderer: CliRenderer,
  modal: ModalManager,
  onChange: (value: string) => void,
  onSubmit: (value: string) => void
) {
  let value = '';

  renderer.keyInput.on('paste', (event: any) => {
    const raw = event.text ?? event.bytes ?? event;
    const text = typeof raw === 'string'
      ? raw
      : raw instanceof Uint8Array
        ? new TextDecoder().decode(raw)
        : '';

    if (!text) return;

    if (modal.active) {
      modal.handlePaste(text);
      return;
    }

    value += text;
    onChange(value);
  });

  renderer.keyInput.on('keypress', (key) => {
    if (key.ctrl && key.name === 'c') {
      renderer.destroy();
      return;
    }

    if (modal.active) {
      modal.handleKey(key);
      return;
    }

    if (key.ctrl && key.name === 'p') {
      onSubmit('/help');
      return;
    }

    switch (key.name) {
      case 'return':
      case 'enter': {
        const message = value.trim();

        value = '';
        onChange(value);

        if (message) {
          onSubmit(message);
        }

        return;
      }

      case 'backspace':
        value = value.slice(0, -1);
        break;

      case 'escape':
        value = '';
        break;

      default:
        if (
          !key.ctrl &&
          !key.meta &&
          /^[\x20-\x7E]+$/.test(key.sequence || '')
        ) {
          value += key.sequence;
        }
    }

    onChange(value);
  });
}
