#!/usr/bin/env node
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {registerWorlds} from './worlds.js';
import {outputRoot} from './output.js';

const server=new McpServer({name:'pocket-studio',version:'1.0.0'},{instructions:'Call world_catalog and choose an original premise. Create with world_create, add interactive chapters via world_expand, then world_playtest and world_export. Use world_optimize for a bounded local production run.'});
registerWorlds(server,outputRoot(process.env.CHONK_OUTPUT,'sorties'));
await server.connect(new StdioServerTransport(process.stdin,process.stdout,{maxBufferSize:20*1024*1024}));
