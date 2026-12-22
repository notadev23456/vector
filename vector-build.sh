#!/usr/bin/env bash
set -eu
[ -f package.json ] && [ -d src/tui ] || { echo 'Exécute ce script dans le dépôt Vector.'; exit 1; }
mkdir -p src/commands
cat > src/commands/index.ts <<'EOF'
export const commands = {
  help: 'Afficher les commandes', settings: 'Paramètres', status: 'État de Vector', version: 'Version', discord: 'Serveur Discord', clear: 'Effacer l’écran', exit: 'Quitter',
  connect: 'Connecter un fournisseur', disconnect: 'Déconnecter un fournisseur', providers: 'Fournisseurs IA', models: 'Modèles IA', agents: 'Agents', mode: 'Mode Plan ou Build', mcp: 'Serveurs MCP',
  new: 'Nouvelle conversation', sessions: 'Sessions', rename: 'Renommer', delete: 'Supprimer une session', retry: 'Réessayer', fork: 'Dupliquer une session',
  init: 'Initialiser un projet', projects: 'Projets', files: 'Fichiers', plan: 'Mode Plan', build: 'Mode Build', debug: 'Déboguer', review: 'Revue de code', test: 'Tests', redo: 'Rétablir', undo: 'Annuler', diff: 'Différences', keybinds: 'Raccourcis', permissions: 'Autorisations',
} as const;
EOF
cp src/index.ts src/index.ts.previous
cat > src/index.ts <<'EOF'
#!/usr/bin/env bun
import { createCliRenderer, BoxRenderable, TextRenderable, InputRenderable, InputRenderableEvents } from '@opentui/core';
import { theme } from './tui/theme';
import { commands } from './commands';
const renderer = await createCliRenderer();
renderer.setBackgroundColor(theme.background);
let mode = 'Build';
const root = new BoxRenderable(renderer, { id:'vector', width:'100%', height:'100%', flexDirection:'column', justifyContent:'center', alignItems:'center' });
const panel = new BoxRenderable(renderer, { id:'panel', width:'90%', flexDirection:'column' });
const logo = new TextRenderable(renderer,{id:'logo',fg:theme.primary,content:`██╗   ██╗███████╗ ██████╗████████╗ ██████╗ ██████╗
██║   ██║██╔════╝██╔════╝╚══██╔══╝██╔═══██╗██╔══██╗
██║   ██║█████╗  ██║        ██║   ██║   ██║██████╔╝
╚██╗ ██╔╝██╔══╝  ██║        ██║   ██║   ██║██╔══██╗
 ╚████╔╝ ███████╗╚██████╗   ██║   ╚██████╔╝██║  ██║
  ╚═══╝  ╚══════╝ ╚═════╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝`});
const output = new TextRenderable(renderer,{id:'output',content:'AI Development Terminal — /help pour commencer',fg:theme.text});
const input = new InputRenderable(renderer,{id:'prompt',width:'100%',placeholder:'> Demande quelque chose ou tape /help',textColor:theme.text,backgroundColor:theme.surface,focusedBackgroundColor:theme.surface});
const footer = new TextRenderable(renderer,{id:'footer',content:'Build | Aucun modèle connecté | Ctrl+C : quitter',fg:theme.muted});
root.add(logo); panel.add(output); panel.add(input); panel.add(footer); root.add(panel); renderer.root.add(root); input.focus();
const setMode = (next:string) => { mode=next; footer.content=`${mode} | Aucun modèle connecté | Ctrl+C : quitter`; output.content=`Mode ${mode} activé (interface uniquement).`; };
input.on(InputRenderableEvents.ENTER, () => {
 const value=input.value.trim(); input.value=''; if(!value)return;