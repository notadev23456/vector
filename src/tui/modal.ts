import {
  BoxRenderable,
  TextRenderable,
  type CliRenderer
} from '@opentui/core';

import { theme } from './theme';
import { saveCredential } from '../config';

export class ModalManager {
  private box: BoxRenderable | null = null;
  private body: TextRenderable | null = null;
  private footer: TextRenderable | null = null;

  private items: string[] = [];
  private selected = 0;
  private secret = '';
  private provider = '';

  private kind: 'menu' | 'api' = 'menu';

  private callback?: (value: string) => void;
  private apiCallback?: (saved: boolean) => void;

  constructor(private renderer: CliRenderer) {}

  get active() {
    return this.box !== null;
  }

  private create(title: string) {
    this.close();

    this.box = new BoxRenderable(this.renderer, {
      id: 'vector-modal',
      position: 'absolute',
      top: '15%',
      left: '15%',
      width: '70%',
      height: '70%',
      zIndex: 100,
      border: true,
      borderColor: theme.primary,
      backgroundColor: theme.surface,
      flexDirection: 'column',
      padding: 1
    });

    const header = new TextRenderable(this.renderer, {
      id: 'modal-header',
      content: title,
      fg: theme.primary
    });

    this.body = new TextRenderable(this.renderer, {
      id: 'modal-body',
      content: '',
      fg: theme.text,
      flexGrow: 1
    });

    this.footer = new TextRenderable(this.renderer, {
      id: 'modal-footer',
      content: '',
      fg: theme.muted
    });

    this.box.add(header);
    this.box.add(this.body);
    this.box.add(this.footer);

    this.renderer.root.add(this.box);
  }

  open(
    title: string,
    items: string[],
    callback?: (value: string) => void
  ) {
    this.create(title);

    this.kind = 'menu';
    this.items = items;
    this.selected = 0;
    this.callback = callback;

    this.footer!.content =
      '↑ ↓ Navigate | Enter Select | Esc Close';

    this.render();
  }

  openApi(
    provider: string,
    callback: (saved: boolean) => void
  ) {
    this.create(`Connect ${provider}`);

    this.kind = 'api';
    this.provider = provider;
    this.secret = '';
    this.apiCallback = callback;

    this.footer!.content =
      'Enter Save | Backspace Delete | Esc Cancel';

    this.render();
  }

  private render() {
    if (!this.body) return;

    if (this.kind === 'api') {
      this.body.content =
        'API Key:\n\n' +
        this.secret +
        '▏\n\n' +
        'Enter your provider API key.';

      return;
    }

    const start = Math.max(0, this.selected - 5);

    this.body.content = this.items
      .slice(start, start + 7)
      .map((item, index) =>
        index + start === this.selected
          ? ` > ${item}`
          : `   ${item}`
      )
      .join('\n');
  }

  handlePaste(text: string) {
    if (!this.active || this.kind !== 'api') {
      return false;
    }

    this.secret += text.replace(/[\r\n]/g, '').trim();
    this.render();

    return true;
  }

  handleKey(key: any) {
    if (!this.active) return false;

    const name = key.name;

    if (name === 'escape') {
      const callback = this.apiCallback;
      this.close();
      callback?.(false);
      return true;
    }

    const enter = name === 'return' || name === 'enter';

    if (this.kind === 'api') {
      if (enter) {
        if (!this.secret.trim()) {
          this.footer!.content = 'API key required.';
          return true;
        }

        try {
          saveCredential(this.provider, this.secret.trim());
        } catch {
          this.footer!.content = 'Unable to save API key.';
          return true;
        }

        const callback = this.apiCallback;
        this.close();
        callback?.(true);
        return true;
      }

      if (name === 'backspace') {
        this.secret = this.secret.slice(0, -1);
      } else if (
        !key.ctrl &&
        !key.meta &&
        /^[\x20-\x7E]+$/.test(key.sequence || '')
      ) {
        this.secret += key.sequence;
      }

      this.render();
      return true;
    }

    if (name === 'up') {
      this.selected = Math.max(0, this.selected - 1);
    }

    if (name === 'down' || name === 'tab') {
      this.selected = Math.min(
        Math.max(0, this.items.length - 1),
        this.selected + 1
      );
    }

    if (enter) {
      const value = this.items[this.selected];
      const callback = this.callback;

      this.close();

      if (value !== undefined) {
        callback?.(value);
      }

      return true;
    }

    this.render();
    return true;
  }

  close() {
    if (this.box) {
      this.box.destroy();
    }

    this.box = null;
    this.body = null;
    this.footer = null;
    this.callback = undefined;
    this.apiCallback = undefined;
    this.secret = '';
  }
}
