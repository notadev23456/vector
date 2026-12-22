import { homedir } from 'node:os';
import { join } from 'node:path';
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  chmodSync,
  existsSync
} from 'node:fs';

const directory = join(homedir(), '.vector');
const file = join(directory, 'credentials.json');

export function getCredentials(): Record<string, string> {
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function saveCredential(provider: string, key: string) {
  mkdirSync(directory, {
    recursive: true,
    mode: 0o700
  });

  chmodSync(directory, 0o700);

  const credentials = getCredentials();
  credentials[provider] = key;

  writeFileSync(
    file,
    JSON.stringify(credentials, null, 2),
    { mode: 0o600 }
  );

  chmodSync(file, 0o600);
}

export function removeCredential(provider: string) {
  const credentials = getCredentials();
  delete credentials[provider];

  if (existsSync(file)) {
    writeFileSync(
      file,
      JSON.stringify(credentials, null, 2),
      { mode: 0o600 }
    );
  }
}
