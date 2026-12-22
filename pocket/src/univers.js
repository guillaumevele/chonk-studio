#!/usr/bin/env node
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {registerWorlds} from './worlds.js';
import {outputRoot} from './output.js';

const server=new McpServer({name:'pocket-studio',version:'1.0.0'},{instructions:'Call world_catalog and choose an original premise. For short score games use arcade_create to test and export directly. For adventures create with world_create, add interactive chapters via world_expand, then world_playtest and world_export. For an existing Pocket or Arcade recipe pass its JSON as source to world_optimize with edition refresh or remix. Inspect each world draft with world_preview scene action. Use world_optimize without edition for bounded robustness jobs.'});
registerWorlds(server,outputRoot(process.env.CHONK_OUTPUT,'sorties'));
await server.connect(new StdioServerTransport(process.stdin,process.stdout,{maxBufferSize:20*1024*1024}));
