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
