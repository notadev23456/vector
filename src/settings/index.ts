import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync
} from 'node:fs';

import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const directory = join(homedir(), '.vector');

export function readData<T>(
  filename: string,
  fallback: T
): T {
  try {
    return JSON.parse(
      readFileSync(join(directory, filename), 'utf8')
    );
  } catch (error: any) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

export function writeData(
  filename: string,
  data: unknown
) {
  mkdirSync(directory, {
    recursive: true,
    mode: 0o700
  });

  const file = join(directory, filename);
  const temporary = file + '.' + randomUUID() + '.tmp';

  writeFileSync(
    temporary,
    JSON.stringify(data, null, 2),
    { mode: 0o600 }
  );

  renameSync(temporary, file);
}

const defaults = {
  selectedModel: '',
  modelName: '',
  mode: 'Build',
  lastSessionId: '',
  appearance: {
    theme: 'dark',
    accent: '#66CEFA',
    sidebar: true
  }
};

export type Settings = typeof defaults;

export function getSettings(): Settings {
  const saved = readData<Partial<Settings>>(
    'settings.json',
    {}
  );

  return {
    ...defaults,
    ...saved,
    appearance: {
      ...defaults.appearance,
      ...saved.appearance
    }
  };
}

export function saveSettings(
  changes: Partial<Settings>
) {
  const current = getSettings();

  writeData('settings.json', {
    ...current,
    ...changes,
    appearance: {
      ...current.appearance,
      ...changes.appearance
    }
  });
}
