import {
  readData,
  writeData
} from '../settings/index.ts';

import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  unlinkSync,
  realpathSync,
  statSync
} from 'node:fs';

import {
  resolve,
  relative,
  dirname,
  isAbsolute,
  sep
} from 'node:path';

import { spawn } from 'node:child_process';

const root = realpathSync(process.cwd());

export type Todo = {
  task: string;
  status: 'pending' | 'in_progress' | 'completed';
};

export const todos: Todo[] =
  readData<Record<string, Todo[]>>(
    'tasks.json', {}
  )[root] || [];

export function saveTasks() {
  const projects = readData<Record<string, Todo[]>>(
    'tasks.json', {}
  );

  projects[root] = todos;
  writeData('tasks.json', projects);
}
export const changedFiles = new Set<string>();

function insideRoot(path: string) {
  const rel = relative(root, path);

  return rel !== '..' &&
    !rel.startsWith('..' + sep) &&
    !isAbsolute(rel);
}

function safePath(value: string) {
  const path = resolve(root, value);

  if (!insideRoot(path)) {
    throw new Error('Access outside project denied.');
  }

  let parent = path;

  while (!existsSync(parent)) {
    parent = dirname(parent);
  }

  if (!insideRoot(realpathSync(parent))) {
    throw new Error('External symbolic link denied.');
  }

  const parts = relative(root, path).split(sep);

  if (parts.some(p =>
    p === '.git' ||
    p === '.vector' ||
    p === '.env' ||
    p.startsWith('.env.') ||
    p === 'credentials.json'
  )) {
    throw new Error('Protected path.');
  }

  return path;
}

export function runTerminal(
  command: string
): Promise<string> {
  return new Promise((resolveResult, reject) => {
    const env = { ...process.env };

    for (const key of Object.keys(env)) {
      if (/TOKEN|SECRET|PASSWORD|API_KEY/i.test(key)) {
        delete env[key];
      }
    }

    const child = spawn(command, {
      cwd: root,
      shell: true,
      env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let output = '';

    function append(data: Buffer) {
      output = (output + data.toString()).slice(-30000);
    }

    child.stdout.on('data', append);
    child.stderr.on('data', append);

    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('Command timed out.'));
    }, 120000);

    child.on('error', error => {
      clearTimeout(timer);
      reject(error);
    });

    child.on('close', code => {
      clearTimeout(timer);
      resolveResult(
        `Exit code: ${code}\n${output}`
      );
    });
  });
}

export async function openBrowser(url: string) {
  const parsed = new URL(url);

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only HTTP and HTTPS URLs allowed.');
  }

  const command =
    process.platform === 'win32' ? 'rundll32.exe' :
    process.platform === 'darwin' ? 'open' :
    'xdg-open';

  const args = process.platform === 'win32'
    ? ['url.dll,FileProtocolHandler', parsed.href]
    : [parsed.href];

  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      detached: true,
      stdio: 'ignore',
      shell: false
    });

    child.once('error', reject);

    child.once('spawn', () => {
      child.unref();
      resolve();
    });
  });

  return 'Browser launch requested.';
}

export async function executeTool(
  name: string,
  args: any
): Promise<string> {
  switch (name) {
    case 'list_files': {
      const path = safePath(args.path || '.');

      return readdirSync(path, {
        withFileTypes: true
      })
        .filter(f =>
          !f.name.startsWith('.env') &&
          f.name !== '.git' &&
          f.name !== 'node_modules'
        )
        .map(f =>
          f.isDirectory()
            ? '[DIR] ' + f.name
            : f.name
        )
        .slice(0, 500)
        .join('\n');
    }

    case 'read_file': {
      const path = safePath(args.path);

      if (statSync(path).size > 200000) {
        throw new Error('File too large.');
      }

      return readFileSync(path, 'utf8');
    }

    case 'write_file': {
      const path = safePath(args.path);

      mkdirSync(dirname(path), {
        recursive: true
      });

      writeFileSync(path, args.content, 'utf8');
      changedFiles.add(relative(root, path));

      return 'File written: ' + args.path;
    }

    case 'edit_file': {
      const path = safePath(args.path);
      const content = readFileSync(path, 'utf8');

      if (
        !args.oldText ||
        !content.includes(args.oldText)
      ) {
        throw new Error('Original text not found.');
      }

      if (content.split(args.oldText).length !== 2) {
        throw new Error('Original text is ambiguous.');
      }

      writeFileSync(
        path,
        content.replace(
          args.oldText,
          () => args.newText
        ),
        'utf8'
      );

      changedFiles.add(relative(root, path));

      return 'File edited: ' + args.path;
    }

    case 'delete_file': {
      const path = safePath(args.path);

      unlinkSync(path);
      changedFiles.add(relative(root, path));

      return 'File deleted: ' + args.path;
    }

    case 'terminal':
      return runTerminal(args.command);

    case 'open_browser':
      return openBrowser(args.url);

    case 'todo_write':
      if (!Array.isArray(args.tasks)) {
        throw new Error('Invalid tasks.');
      }

      todos.splice(0, todos.length, ...args.tasks);
      saveTasks();

      return 'Task list updated.';

    default:
      throw new Error('Unknown tool: ' + name);
  }
}
