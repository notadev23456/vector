# Vector

**The AI-powered development terminal.**

Build, debug, and explore your codebase without leaving your terminal.

[GitHub](https://github.com/notadev23456/vector) · [Discord](https://discord.gg/nQRQDTnSMM)

---

![Version](https://img.shields.io/badge/version-1.0.0-66CEFA?style=flat-square)
![Status](https://img.shields.io/badge/status-development-orange?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-14151A?style=flat-square&logo=bun&logoColor=white)

## Overview

Vector is a terminal-based AI coding assistant designed to simplify software development through a clean and interactive interface.

Explore projects, generate code, edit files, execute commands, and manage development tasks directly from your terminal.

## Features

- **Terminal UI** — A clean, keyboard-driven interface powered by OpenTUI.
- **AI integration** — Connect your Google Gemini API key and select a model.
- **Plan mode** — Explore your codebase and plan changes before implementation.
- **Build mode** — Create, edit, and manage project files.
- **Terminal execution** — Execute shell commands with user approval.
- **Task management** — Track development progress with a built-in to-do list.
- **Sessions** — Save, resume, rename, and fork conversations.
- **Permissions** — Control which actions the AI is allowed to perform.
- **Persistent settings** — Keep your configuration between sessions.

## Installation

### Requirements

- [Bun](https://bun.sh/)
- [Git](https://git-scm.com/)
- A Google Gemini API key

### Install from source

```bash
git clone https://github.com/notadev23456/vector.git
cd vector
bun install
```

### Start Vector

```bash
bun run dev
```

## Getting started

Once Vector is running:

1. Run `/connect` to configure your API key.
2. Run `/models` to select an AI model.
3. Choose between Plan and Build mode.
4. Start your conversation.

Example prompts:

```text
Explain the structure of this project.
```

```text
Create a Discord bot using Python.
```

```text
Find and fix errors in my codebase.
```

## Modes

| Mode | Description |
| --- | --- |
| Plan | Analyze your project and prepare an implementation plan. |
| Build | Implement changes, manage files, and execute approved commands. |

Switch between modes using `/plan`, `/build`, or `/mode`.

## Commands

| Command | Description |
| --- | --- |
| `/help` | Display available commands. |
| `/settings` | Manage Vector settings. |
| `/status` | Display the current environment status. |
| `/version` | Display the Vector version. |
| `/connect` | Configure an AI provider. |
| `/disconnect` | Remove provider credentials. |
| `/providers` | View AI providers. |
| `/models` | Select an AI model. |
| `/mode` | Switch development modes. |
| `/plan` | Activate Plan mode. |
| `/build` | Activate Build mode. |
| `/new` | Start a new conversation. |
| `/sessions` | Browse saved conversations. |
| `/rename` | Rename the current session. |
| `/delete` | Delete a session. |
| `/retry` | Retry the previous request. |
| `/fork` | Duplicate a conversation. |
| `/projects` | Display the current project. |
| `/files` | Browse project files. |
| `/permissions` | Manage tool permissions. |
| `/keybinds` | Display keyboard shortcuts. |
| `/clear` | Clear the home output. |
| `/discord` | Display the community Discord link. |
| `/exit` | Exit Vector. |

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Enter | Submit a prompt or confirm a selection. |
| Esc | Close a menu or clear the current input. |
| ↑ / ↓ | Navigate menu items. |
| Ctrl + P | Open the command menu. |
| Page Up / Page Down | Scroll through the conversation. |
| Ctrl + C | Exit Vector. |

## AI providers

Google Gemini is currently the implemented AI provider.

Additional providers are planned for future releases.

Get your Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

## Configuration

Vector stores its local configuration in:

```text
~/.vector/
```

This directory contains your credentials, settings, permissions, saved conversations, and task data.

## Security

Vector can interact with your local development environment.

Review terminal commands and file modifications before approving them.

API credentials are stored locally without encryption. Never share your credentials or commit them to a public repository.

Vector is not an isolated execution sandbox. Approved shell commands run with the permissions of your user account.

## Built with

- [TypeScript](https://www.typescriptlang.org/)
- [Bun](https://bun.sh/)
- [OpenTUI](https://github.com/sst/opentui)
- [Google Gemini](https://ai.google.dev/)

## Roadmap

- [x] Interactive terminal interface
- [x] Google Gemini integration
- [x] Plan and Build modes
- [x] Conversation management
- [x] File management
- [x] Terminal execution
- [x] Task management
- [x] Permission management
- [ ] Additional AI providers
- [ ] Specialized AI agents
- [ ] Improved context management
- [ ] Streaming responses
- [ ] Isolated execution environments
- [ ] Cross-platform validation
- [ ] Global npm installation
- [ ] Graphical development environment

## Development status

Vector is currently in active development.

Some features may be incomplete, experimental, or subject to change. Windows compatibility has not yet been fully validated.

## Community

Have an idea, found a bug, or want to follow the development of Vector?

- [Join our Discord](https://discord.gg/nQRQDTnSMM)
- [Report an issue](https://github.com/notadev23456/vector/issues)
- [View the source code](https://github.com/notadev23456/vector)

---

**Vector — Your terminal. Your AI. Your workflow.**

Developed by [notadev23456](https://github.com/notadev23456).