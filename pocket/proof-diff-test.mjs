import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {mkdtempSync,readFileSync} from 'node:fs';
import {join,relative,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const output=mkdtempSync(join(tmpdir(),'pocket-diff-'));
const client=new Client({name:'proof-diff',version:'1'});
const read=file=>JSON.parse(readFileSync(file,'utf8'));
async function call(source,edition='remix',selection){
  const res=await client.callTool({name:'world_optimize',arguments:{edition,source,selection}},undefined,{timeout:180000});
  assert(!res.isError,res.content[0].text.slice(0,320));
  return JSON.parse(res.content[0].text);
}
const absent={absent:true};
async function check(source,expected,selection){
  const r=await call(source,'remix',selection);
  assert.equal(r.status,'complete');
  assert(r.variant);
  assert.deepEqual(r.diff,expected);
  assert.equal(r.restoreProject,r.compatible.project);
  const local=relative(output,r.restoreProject);
  assert(!isAbsolute(local)&&!local.startsWith('..'));
  assert.notEqual(r.restoreProject,r.variant.project);
  assert.deepEqual(read(r.restoreProject),source);
  const replay=await call(read(r.restoreProject),'refresh');
  assert.deepEqual(read(replay.compatible.project),source);
  assert.equal(replay.compatible.key,r.compatible.key);
  assert(!('diff' in replay)&&!('restoreProject' in replay));
  console.log(r.family,JSON.stringify(r.diff),'restore OK');
  return read(r.variant.project);
}
try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./src/univers.js',import.meta.url))],env:{CHONK_OUTPUT:output}}));
  const project={mode:'library',name:'Relief',projectId:'proof-diff-test',missions:[
    {id:'watch',rules:{horde:2},story:'Secret de la gare.'},
    {id:'race',seed:613,rules:{circuit:2,turbo:2}}
  ]};
  const snow=await check(project,[{path:'missions[1].rules.snow',before:absent,after:'tracks'}],[2]);
  assert.equal(snow.missions[1].rules.snow,'tracks');
  assert.deepEqual(snow.missions[0],project.missions[0]);
  const tram=await check(project,[
    {path:'missions[0].rules.arsenal',before:absent,after:'ladder'},
    {path:'missions[0].rules.station',before:absent,after:'hall'}
  ],[1]);
  assert.deepEqual(tram.missions[0].rules,{horde:2,arsenal:'ladder',station:'hall'});
  const fixed=await call({mode:'library',name:'Fixe',missions:[{id:'race',rules:{circuit:1,turbo:2,pit:'crew'}}]});
  assert.equal(fixed.status,'unchanged');
  assert(!('diff' in fixed)&&!('restoreProject' in fixed));
  const arcade=await check({game:'midnight',seed:37,lang:'fr',level:1,recipient:'Mila'},[
    {path:'seed',before:37,after:7956},{path:'cushion',before:absent,after:'gold'}
  ]);
  assert.equal(arcade.seed,7956);
  assert.equal(arcade.cushion,'gold');
  await check({game:'fox',seed:37,lang:'en',level:1},[
    {path:'seed',before:37,after:7956},{path:'level',before:1,after:2}
  ]);
}finally{await client.close()}
