import { homedir } from 'node:os';
import { join } from 'node:path';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs';

export type Permission = 'allow' | 'ask' | 'deny';

export const defaults: Record<string, Permission> = {
  read_file: 'allow',
  list_files: 'allow',
  write_file: 'ask',
  edit_file: 'ask',
  delete_file: 'ask',
  terminal: 'ask',
  open_browser: 'ask',
  todo_write: 'allow'
};

const directory = join(homedir(), '.vector');
const file = join(directory, 'permissions.json');

export function getPermissions() {
  if (!existsSync(file)) return { ...defaults };

  return {
    ...defaults,
    ...JSON.parse(readFileSync(file, 'utf8'))
  } as Record<string, Permission>;
}

export function setPermission(
  tool: string,
  permission: Permission
) {
  const permissions = getPermissions();

  permissions[tool] = permission;

  mkdirSync(directory, {
    recursive: true,
    mode: 0o700
  });

  writeFileSync(
    file,
    JSON.stringify(permissions, null, 2),
    { mode: 0o600 }
  );
}
