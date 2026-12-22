import {
  createCliRenderer,
  TextRenderable
} from '@opentui/core';

const renderer = await createCliRenderer();

const text = new TextRenderable(renderer, {
  id: 'keyboard-test',
  content: 'Press Enter, Escape or arrow keys.',
  fg: '#66CEFA'
});

renderer.root.add(text);

renderer.keyInput.on('keypress', (key) => {
  text.content = JSON.stringify({
    name: key.name,
    sequence: key.sequence,
    ctrl: key.ctrl,
    shift: key.shift,
    meta: key.meta
  }, null, 2);
});
