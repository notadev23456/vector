import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync
} from 'node:fs';

import type { Message } from '../ai/engine';

export type Session = {
  id: string;
  name: string;
  createdAt: string;
  messages: Message[];
};

const directory = join(homedir(), '.vector');
const file = join(directory, 'sessions.json');

export function getSessions(): Session[] {
  if (!existsSync(file)) return [];

  return JSON.parse(readFileSync(file, 'utf8'));
}

function writeSessions(sessions: Session[]) {
  mkdirSync(directory, {
    recursive: true,
    mode: 0o700
  });

  writeFileSync(
    file,
    JSON.stringify(sessions, null, 2),
    { mode: 0o600 }
  );
}

export function createSession(
  name = 'New conversation'
): Session {
  const session: Session = {
    id: randomUUID(),
    name,
    createdAt: new Date().toISOString(),
    messages: []
  };

  saveSession(session);
  return session;
}

export function saveSession(session: Session) {
  const sessions = getSessions();

  const index = sessions.findIndex(
    item => item.id === session.id
  );

  if (index === -1) {
    sessions.push(session);
  } else {
    sessions[index] = session;
  }

  writeSessions(sessions);
}

export function deleteSession(id: string) {
  writeSessions(
    getSessions().filter(item => item.id !== id)
  );
}

export function forkSession(session: Session): Session {
  const copy = createSession(session.name + ' (fork)');

  copy.messages = structuredClone(session.messages);

  saveSession(copy);
  return copy;
}
