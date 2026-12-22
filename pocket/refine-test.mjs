import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,relative,isAbsolute} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {engineIds,compile} from './worlds/catalog.js';
import {saveKey,priorPulse,priorRaces,stamp} from './worlds/render.js';

const output=mkdtempSync(join(tmpdir(),'pocket-refine-'));
const client=new Client({name:'pocket-refine-test',version:'1'});
const read=file=>readFileSync(file,'utf8');
const paths=new Set();
console.log('Output',output);
async function call(args,name='world_optimize',reject=false){
 const r=await client.callTool({name,arguments:args},undefined,{timeout:360000});
 const msg=r.content[0].text;
 if(reject){assert(r.isError,'Unexpected success '+JSON.stringify(args).slice(0,200));return}
 assert(!r.isError,msg.slice(0,400));
 return JSON.parse(msg);
}
function inspect(receipt,family){
 assert(receipt);
 for(const file of [receipt.page,receipt.project,receipt.proof]){
   const local=relative(output,file);
   assert(local&&!local.startsWith('..')&&!isAbsolute(local));
   assert(!paths.has(file),'Reused '+file);
   paths.add(file);
 }
 const project=JSON.parse(read(receipt.project)),proof=JSON.parse(read(receipt.proof));
 assert.equal(proof.passed,true);
 const page=read(receipt.page);
 const tag=page.match(/id="project"(?: data-key="([^"]+)")?>([^<]+)<\/script>/);
 assert(tag,'Missing recipe in HTML');
 const embedded=JSON.parse(tag[2]);
 if(family==='world'){
   const config=compile(project);
   assert.equal(tag[1],saveKey(config));
   assert.equal(embedded.projectId,project.projectId);
   assert.equal(embedded.upgradeKey,config.games.some(g=>g.stop)?saveKey(config,1,1):undefined);
   assert.deepEqual(embedded.pulseUpgradeKeys||[],priorPulse(config));
   assert.deepEqual(embedded.raceUpgradeKeys||[],priorRaces(config));
   const legacy=JSON.stringify({name:config.name,mode:config.mode,games:config.games});
   assert.equal(embedded.legacyKey,createHash('sha256').update('univers-v1:'+legacy).digest('hex').slice(0,32));
   assert.deepEqual(embedded.games,JSON.parse(JSON.stringify(config.games)));
   assert(proof.runs.length>=config.games.length&&proof.runs.every(r=>r.won&&r.restored));
 }else{
   assert.deepEqual(embedded,project);assert.deepEqual(proof.recipe,project);
   assert(proof.trials.length&&proof.trials.every(t=>t.ok));
 }
 return project;
}
async function run(args,source){
 const family=source.game?'arcade':'world';
 const result=await call(args);
 assert.equal(result.family,family);assert(Array.isArray(result.changes));
 const same=inspect(result.compatible,family);
 assert.deepEqual(same,source);
 if(family==='world')assert.equal(saveKey(compile(same)),saveKey(compile(source)));
 if(args.edition==='refresh'){
   assert(!result.variant);
   return same;
 }
 const next=inspect(result.variant,family);
 assert(result.changes.length);
 if(args.selection)assert.deepEqual(result.changes.map(c=>c.number),args.selection);
 assert.deepEqual(JSON.parse(read(result.compatible.project)),source);
 if(family==='world'){
   assert.notEqual(saveKey(compile(next)),saveKey(compile(source)));
   assert(next.projectId&&next.projectId!==source.projectId);
   assert.equal(next.lang,source.lang);
 }else{
   assert.equal(next.game,source.game);
   assert.equal(next.lang,source.lang);
   assert.notEqual(next.seed,source.seed);
 }
 return next;
}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:output}}));
 const tool=(await client.listTools()).tools.find(t=>t.name==='world_optimize');
 assert(tool?.inputSchema.properties.edition&&tool.inputSchema.properties.source,'MCP lacks edition and source');
 const draftId=randomUUID(),job=randomUUID(),source={name:'Station',mode:'library',missions:[{id:'watch'}]};
 for(const args of [{source:{}},{source,draft:draftId},{source,job},{source:{...source,mistake:1}},{source:{game:'ray',bad:true}},{source:{game:'typo'}},{source:{game:'fox',level:4}},{source:{...source,missions:[]}},{source,passes:2},{source,edition:'bad'},{source,selection:[1]},
   {source,edition:'remix',selection:[1,1]},{source,edition:'remix',selection:[2]},
   {source:{game:'ray'},edition:'remix',selection:[1]}]){
   await call({edition:'refresh',...args},'world_optimize',true);
 }
 assert.deepEqual(readdirSync(output),[]);
 console.log('Negative cases OK');
 const missions=engineIds.map(id=>({id,...(id==='rpg'?{episode:{biome:'grove',story:'Les lucioles de Mila.',hero:'Mila'}}:{})}));
 const atlas={mode:'library',lang:'fr',name:'Atlas',missions};
 const remix=await run({edition:'remix',source:atlas},atlas);
 assert.deepEqual(remix.missions.map(m=>m.id),engineIds);
 const a=compile(atlas).games,b=compile(remix).games;
 const changed=a.filter((g,i)=>stamp(g)!==stamp(b[i])).map(g=>g.id);
 assert(changed.length>engineIds.length/2,changed.join(','));
 assert.equal(b.find(g=>g.id==='rpg').story,'Les lucioles de Mila.');
 for(const [i,g] of a.entries())assert.equal(g.seed,b[i].seed);
 assert.equal(b.find(g=>g.id==='rpg').saga.workbench,true);
 console.log('Worlds',engineIds.length,'remixed',changed);
 await run({edition:'refresh',source:remix},remix);
 const tale={mode:'campaign',name:'Fjord',projectId:'fjord-night',lang:'en',missions:[
   {id:'race',rules:{circuit:2,turbo:3},hero:'Kai',title:'Night shift',story:'Meet at the old motel.',routes:[
     {to:2,when:'main',gift:'agile',label:'The old road'},{to:3,when:'alt',gift:'swift',label:'The bay'}]},
   {id:'watch',rules:{horde:2},routes:[]},{id:'swim',routes:[]}
 ]};
 const three={mode:'library',name:'Special',missions:[
   {id:'soar',hero:'Ana',seed:214},{id:'watch',rules:{horde:2},difficulty:2},{id:'race',rules:{turbo:1}}
 ]};
 const focused=await run({edition:'remix',source:three,selection:[2]},three);
 for(const i of [0,2])assert.deepEqual(focused.missions[i],three.missions[i]);
 const selected=focused.missions[1];
 assert.equal(selected.rules.horde,2);assert.equal(selected.difficulty,2);
 assert.notEqual(stamp(compile(focused).games[1]),stamp(compile(three).games[1]));
 console.log('selection [2], preserved neighbours, explicit rules and difficulty OK');
 const created=await call({project:tale},'world_create');
 const {draft}=created;
 const branch=await run({edition:'remix',draft},tale);
 assert.deepEqual(branch.missions.map(m=>m.routes),tale.missions.map(m=>m.routes));
 // The original track and turbo are locked. The only new option on the pass is snow.
 assert.deepEqual(branch.missions[0].rules,{...tale.missions[0].rules,snow:'tracks'});
 const unchanged=await run({edition:'remix',draft,selection:[2]},tale);
 assert.deepEqual(unchanged.missions[0],tale.missions[0]);
 assert.equal(branch.missions[1].rules.horde,2);
 for(const k of ['hero','title','story'])assert.equal(branch.missions[0][k],tale.missions[0][k]);
 await run({edition:'refresh',draft},tale);
 console.log('JSON reimport, explicit and implicit save keys, draft, authored text and routes OK');
 for(const game of ['fox','bank','claw','ray','midnight','trio']){
   const recipe={game,lang:'en',seed:37,level:1,...(game==='midnight'?{recipient:'Mila'}:{})};
   const variant=await run({edition:'remix',source:recipe},recipe);
   assert.equal(variant.recipient,recipe.recipient);
   await run({edition:'refresh',source:variant},variant);
   console.log('Arcade',game,'OK');
 }
 console.log('MCP world_optimize OK',paths.size,'distinct files');
}finally{await client.close()}
