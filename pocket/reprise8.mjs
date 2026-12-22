import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';

const root=mkdtempSync(resolve(process.argv[2]||'mcp8-test-'));
const read=f=>readFileSync(f,'utf8'),parse=f=>JSON.parse(read(f));
const exportsCount=()=>readdirSync(root).filter(n=>n.startsWith('pocket-')).length;
const entry=fileURLToPath(new URL('./src/univers.js',import.meta.url));
let client;
async function connect(){
 client=new Client({name:'reprise',version:'1'});
 await client.connect(new StdioClientTransport({command:process.execPath,args:[entry],env:{CHONK_OUTPUT:root}}));
 assert.deepEqual((await client.listTools()).tools.map(t=>t.name).sort(),[
  'arcade_create','world_catalog','world_create','world_expand','world_export','world_optimize',
  'world_playtest','world_practice','world_preview','world_produce','world_revise'
 ]);
}
async function call(name,args,refusal=false){
 const r=await client.callTool({name,arguments:args},undefined,{timeout:120000});
 const data=JSON.parse(r.content[0].text);
 assert.equal(!!r.isError,refusal,JSON.stringify({name,args,error:data.error,stable:data.stable,probes:data.probes}));
 if(refusal)assert.match(data.error,/original.json/);
 return data;
}
const produce='world_produce',optimize='world_optimize';
async function start(seed,tool=produce){
 const {draft}=await call('world_create',{project:{mode:'studio',games:['race','brawl'],seed}});
 const {job,dir}=await call(tool,{draft,batch:1,passes:1,prepareOnly:true});
 const first=await call(tool,{job});
 assert.equal(first.chapters,1);assert(!first.done);
 return {job,dir,file:join(dir,'chapitre-1.json')};
}
try{
 await connect();
 assert.match((await call('world_catalog',{})).production.recovery,/reprise-v4/);
 const a=await start(101),b=await start(102),first=read(a.file);
 await client.close();await connect();
 async function reject(path,text,job=a.job,tool=produce){
   const old=read(path),count=exportsCount();
   writeFileSync(path,text);
   try{
     await call(tool,{job},true);
     assert.equal(exportsCount(),count);
     assert.equal(read(path),text);
   }finally{writeFileSync(path,old)}
 }
 {
   const stop=parse(new URL('./roman-long.json',import.meta.url)).missions[0];
   const project={name:'Souvenirs',mode:'campaign',missions:[stop,{id:'race',seed:82}]};
   const {draft}=await call('world_create',{project});
   const {job,dir}=await call(produce,{draft,batch:1,passes:2,prepareOnly:true});
   await call(produce,{job});
   const file=join(dir,'chapitre-1.json'),saved=parse(file);
   assert.equal(saved.before.routes.length,4);
   for(const mutate of [
     r=>r[0].trait=r[0].trait==='steady'?'swift':'steady',r=>r[0].ending='alt',r=>r[0].keepsake=true,
     r=>r.reverse(),r=>r[2]=r[3],r=>r[0].steps=0,r=>r[0].checkpoints=1,
     r=>r[0].tests.reverse(),r=>r[0].tests[1].phase=0,r=>r[0].tests[0].steps=10801,
     r=>r[0].tests[0].lapses=-1,r=>r[1].tests.push(r[0].tests.pop())
   ]){
     const {seal,...body}=structuredClone(saved);
     mutate(body.before.routes);
     body.seal=createHash('sha256').update(JSON.stringify([parse(join(dir,'travail.json')).seal,body])).digest('hex');
     await reject(file,JSON.stringify(body),job);
   }
   assert((await call(produce,{job})).done);
   console.log('Production sans variantes : 12 incohérences de parcours refusées, reprise saine après restauration.');
 }
 for(const rules of [{},{grip:3}]){
   const project={name:'Brume',mode:'library',missions:[{id:'fog',seed:1843,difficulty:1,rules},{id:'race',seed:83}]};
   const {draft}=await call('world_create',{project});
   const {job,dir}=await call(optimize,{draft,passes:3,batch:1,prepareOnly:true});
   await call(optimize,{job});
   const file=join(dir,'chapitre-1.json'),saved=parse(file);
   const corrupt=async mutate=>{
     const {seal,...body}=structuredClone(saved);
     mutate(body);
     body.seal=createHash('sha256').update(JSON.stringify([parse(join(dir,'travail.json')).seal,body])).digest('hex');
     await reject(file,JSON.stringify(body),job,optimize);
   };
   if(rules.grip===undefined){
     assert.equal(saved.selected,0);assert.deepEqual(saved.attempts[0].change,{grip:7});
     await corrupt(x=>x.attempts[x.selected].change={seed:x.before.seed});
     await corrupt(x=>x.attempts[x.selected].change.grip=5);
     await corrupt(x=>x.attempts[x.selected].change.seed=975);
     await corrupt(x=>x.selected=-1);
   }else{
     assert.equal(saved.attempts.length,3);
     await corrupt(x=>x.attempts[1].change.seed=x.before.seed);
     await corrupt(x=>x.attempts[2].seed=x.attempts[2].change.seed=99);
     await corrupt(x=>x.attempts[0].change={grip:7});
     await corrupt(x=>x.attempts.reverse());
     await corrupt(x=>x.attempts.pop());
     await corrupt(x=>x.attempts[0].routes[0].tests[0].phase=99);
   }
   const resume=await call(optimize,{job});
   assert(resume.done);assert.equal(parse(resume.output.project).missions[0].rules.grip,rules.grip??7);
 }
 console.log('Variantes : sélection, graine, règle, ordre, limite et phase refusés après réencodage. Reprises saines exportées.');
 const bad=parse(a.file);bad.before.wins=999;
 await reject(a.file,JSON.stringify(bad));
 // Independent recount also rejects a malformed counter serialized by a faulty writer.
 const {seal,...body}=bad;
 bad.seal=createHash('sha256').update(JSON.stringify([parse(join(a.dir,'travail.json')).seal,body])).digest('hex');
 await reject(a.file,JSON.stringify(bad));
 await reject(a.file,read(b.file));
 await reject(a.file,'{"truncated":');
 await reject(join(a.dir,'original.json'),read(join(b.dir,'original.json')));
 await reject(join(a.dir,'travail.json'),read(join(b.dir,'travail.json')));
 const settings=parse(join(a.dir,'travail.json'));settings.passes=2;
 await reject(join(a.dir,'travail.json'),JSON.stringify(settings));
 console.log('Refus sans écrasement ni export : compteur, autre lot, troncature, recette, état, paramètres.');
 writeFileSync(join(a.dir,'chapitre-2.json.'+randomUUID()),'{"interrompu":');
 const final=await call(produce,{job:a.job});
 assert(final.done&&final.stable<=final.probes&&existsSync(final.output.console));
 assert.equal(read(a.file),first);
 const replay=await call(produce,{job:a.job});
 assert.equal(replay.probes,final.probes);assert.equal(replay.stable,final.stable);
 await reject(join(a.dir,'chapitre-2.json'),first);
 const repeated=await call(produce,{job:a.job});
 assert(repeated.done&&repeated.probes===final.probes);
 console.log('Reprise après redémarrage, temporaire ignoré, preuve du chapitre conservée, aucun double comptage.');
 const v3=await start(104,optimize);
 const state=join(v3.dir,'travail.json');
 const {original,batch,passes}=parse(state);
 writeFileSync(state,JSON.stringify({format:3,optimize:true,batch,passes,original}));
 const old=parse(v3.file);delete old.seal;
 writeFileSync(v3.file,JSON.stringify(old));
 const preserved=[read(state),read(v3.file)];
 const migration=await call(optimize,{job:v3.job});
 assert.equal(migration.chapters,1);assert(!migration.done);assert.equal(migration.migratedFrom,3);
 assert.notEqual(migration.dir,v3.dir);
 await client.close();await connect();
 const migrated=await call(optimize,{job:v3.job});
 assert(migrated.done&&migrated.probes>=8&&existsSync(migrated.output.page));
 assert.deepEqual([read(state),read(v3.file)],preserved);
 console.log('v3 : recalcul borné et reprise après redémarrage, originaux intacts, export vérifié.');
}finally{await client.close()}
