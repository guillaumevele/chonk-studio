import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {copyFileSync as copy,mkdirSync,readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const client=new Client({name:'controle-mcp',version:'1'});
async function call(name,args={},fail=false){
 const res=await client.callTool({name,arguments:args},undefined,{timeout:120000});
 assert.equal(!!res.isError,fail,name+' '+res.content[0].text.slice(0,350));
 if(!fail)return JSON.parse(res.content[0].text);
}
import {engineIds} from './worlds/catalog.js';
async function challengeContract(){
 const project={name:'Atelier',mode:'library',missions:engineIds.map(id=>({id}))};
 const {draft,missions}=await call('world_create',{project});
 const plain=await call('world_playtest',{draft});
 assert.deepEqual(Object.keys(plain),['passed','runs']);
 await call('world_playtest',{draft,challenge:'true'},true);
 const {challenge,...report}=await call('world_playtest',{draft,challenge:true});
 assert.deepEqual(report,plain);
 assert.equal(challenge.cases.length,missions.length);
 for(const [i,c] of missions.entries()){
  const row=challenge.cases[i];
  assert.equal(row.mission,i+1);
  assert(row.tracked.length);
  assert.equal(row.trials.find(t=>t.pattern==='idle').won,false);
  assert.equal(row.trait,c.trait);
  assert.equal(row.pilotWins,plain.runs.filter(r=>r.mission===i+1&&r.won).length);
  assert.equal(row.trials.length,8);
  assert(row.advice.length);
  assert.deepEqual(row.shortcuts,row.trials.filter(t=>t.won).map(t=>t.pattern));
  for(const t of row.trials){
   assert(t.steps>0&&t.steps<=10800);
   assert.equal(t.won,t.status==='won'&&t.stages.length===3);
   assert(Object.values(t.effectFrames).every(n=>n>0&&n<=t.steps));
  }
  console.log(c.id,row.pilotWins,row.trials.map(t=>t.pattern+'='+t.stages.length+(t.won?'/'+t.ending:'')).join(' '));
  if(!['forge','pulse'].includes(c.id))continue;
  // Replay independently, so a future balance fix can remove a shortcut.
  const engine=await import('./worlds/'+c.id+'.js'),s=engine.create(c);
  const a=c.id==='forge',trial=row.trials.find(t=>t.pattern===(a?'tapA':'tapB'));
  let steps=0,active=0;
  const stages=[];
  while(steps<10800&&s.status==='playing'){
   const down=steps>0&&(steps-1)%18<6;
   engine.step(s,{x:0,y:0,a:a&&down,b:!a&&down},c);
   if(a?s.attack>0:s.guarding)active++;
   if(s.stage>stages.length)stages.push(steps+1);
   steps++;
  }
  assert(active>0&&active<steps);
  assert.equal(trial.effectFrames[a?'attack':'guarding'],active);
  assert.equal(trial.won,s.status==='won');
  assert.equal(trial.ending,s.status==='won'?s.fin:null);
  assert.deepEqual(trial.stages,stages);
  assert.equal(trial.steps,steps);
  console.log(c.id,trial);
 }
}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:resolve('mcp-local')}}));
 const tools=(await client.listTools()).tools.map(t=>t.name);
 console.log(tools);assert.deepEqual(tools.sort(),[
  'arcade_create','world_catalog','world_create','world_expand','world_export','world_optimize',
  'world_playtest','world_practice','world_preview','world_produce','world_revise'
 ]);
 await challengeContract();
 // The campaign must be available through stdio in both languages.
 for(const lang of ['fr','en']){
  const project={mode:'studio',adventure:'reef',lang};
  const {draft,missions}=await call('world_create',{project});
  assert.deepEqual(missions.map(c=>c.id),['swim','soar','bloom','village','escale']);
  assert.equal(missions[0].rules.rescue,'expedition');
  assert.equal(missions[0].title,lang==='fr'?'Le refuge des raies':'The Manta Nursery');
  assert.deepEqual(missions[0].routes.map(r=>[r.when,r.to]),[['main',2],['alt',3]]);
  const r=await call('world_playtest',{draft,challenge:true});
  assert(r.passed&&r.runs.every(g=>g.restored));
  assert.deepEqual(r.runs.filter(g=>g.id==='swim').map(g=>g.rescue.net),['drifting','secured']);
  for(const test of r.challenge.cases)assert.deepEqual(test.shortcuts,[]);
  console.log('Reef campaign',lang,r.runs.length,'routes, no fixed-input wins');
 }

// An optional Forge technique. A lock opens only if the fist misses.
{
 const {draft}=await call('world_create',{project:{name:'Défis',mode:'library',missions:[{id:'forge'},{id:'pulse'}]}});
 const dodge=await call('world_revise',{draft,number:1,remix:{rules:{style:'dodge'}}});
 const hard=await call('world_revise',{draft:dodge.draft,number:2,remix:{difficulty:3}});
 const report=await call('world_playtest',{draft:hard.draft,challenge:true});
 assert(report.passed);
 assert.equal(report.challenge.cases.length,2);
 for(const row of report.challenge.cases){
  assert.deepEqual(row.shortcuts,[]);
  console.log('remix',row.id,row.pilotWins,row.shortcuts);
 }
 const original=await call('world_playtest',{draft,challenge:true});
 assert.deepEqual(original.challenge.cases.map(c=>c.id),['forge','pulse']);
 assert(!original.challenge.cases[0].trials.find(x=>x.pattern==='idle').won);
 const forge=await import('./worlds/forge.js'),c=dodge.missions[0];
 // Deliberately miss one dodge. Reload while the fist is still on the
 // ground, then reach the next window using only the recorded inputs.
 const {progress}=await import('./worlds/progress.js');
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const reopen=()=>progress({mode:'library',games:[c]},'dodge',m=>{throw Error(m)},storage).setup(0,forge);
 const live=reopen();
 for(let n=0;n<10800&&!live.state.sealed;n++){
  const u=live.state.stage===0?forge.solve(live.state,c):{};
  const keys={x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b};
  forge.step(live.state,keys,c);live.append(keys);
 }
 assert.equal(live.state.sealed,true);
 live.checkpoint();
 const back=reopen();
 assert(back.resumed);
 assert.deepEqual(back.state,live.state);
 for(let n=0;n<200&&back.state.sealed;n++){
  const keys={x:0,y:0,a:true,b:false};
  forge.step(back.state,keys,c);forge.step(live.state,keys,c);
 }
 assert.deepEqual(back.state,live.state);
 assert.equal(back.state.sealed,false);
 assert.equal(back.state.locks,0);
 console.log('Forge persisted miss, next window OK');
 for(const [x,closed] of [[2.34,true],[2.36,false]]){
  const s={...forge.create(c),x,z:0,stage:1,mode:'locks',style:'dodge',clock:99};
  forge.step(s,{x:0,y:0,a:false,b:false},c);
  assert.equal(s.sealed,closed);
  for(let i=0;i<93;i++)forge.step(s,{x:s.x>1?-1:0,y:0,a:true,b:false},c);
  assert.equal(s.locks,closed?0:1);
  while(s.clock!==1)forge.step(s,{x:0,y:0,a:false,b:false},c);
  assert.equal(s.sealed,false);
 }
}

 if(!process.argv.includes('--challenge-only')){
 const compact=await call('world_create',{project:{mode:'studio',games:[1,3].map(turbo=>({id:'race',seed:533,difficulty:2,rules:{turbo}}))}});
 const combo=await call('world_export',{draft:compact.draft});
 assert.deepEqual(JSON.parse(read(combo.project)).missions.map(m=>m.rules.turbo),[1,3]);
 console.log('MCP OK, les deux variantes de course ont été exportées');
 const cat=await call('world_catalog');
 assert.equal(cat.switches.race[0],'turbo');
 // The first README example is a shooter collection. Select by intent so
 // rearranging the guide cannot accidentally apply a turbo rule to Pulse.
 const examples=Array.from(read('README.md','utf8').matchAll(/\x60{3}json\s+([^\x60]+)\x60{3}/g),m=>JSON.parse(m[1]));
 const shooter=examples.find(e=>e.project?.games?.includes('pulse'));
 const example=examples.find(e=>e.project?.format==='branches'&&e.project.games?.[1]?.id==='race');
 assert(shooter&&example);
 const first=await call('world_create',shooter);
 assert((await call('world_playtest',{draft:first.draft})).passed);
 await call('world_revise',{draft:first.draft,number:2,remix:{rules:{turbo:1}}},true);
 const {draft}=await call('world_create',example);
 const report=await call('world_playtest',{draft});assert(report.passed);
 console.log('README',report.runs.length,'routes');
 for(const number of [1,2,3]){
  const res=await client.callTool({name:'world_preview',arguments:{draft,number}});
  assert(!res.isError,res.content[0].text);
  const screens=res.content.filter(m=>m.type==='image');
  assert(screens.length>=2);
  console.log('preview',number,screens.length);
 }
 const edited=await call('world_revise',{draft,number:2,remix:{rules:{turbo:1}}});
 assert.equal(edited.missions[1].rules.turbo,1);
 await call('world_revise',{draft,number:2,remix:{rules:{climate:1}}},true);
 const {job}=await call('world_produce',{draft:edited.draft,prepareOnly:true,batch:3,passes:1});
 let state;
 for(let i=0;i<4;i++){state=await call('world_produce',{job});if(state.done)break}
 assert(state.done);assert(existsSync(state.output.console));console.log('Production OK',state.runs);
 const rpg=await call('world_create',{project:{mode:'rpg',biome:'harbor'}});
 const sample=await call('world_export',{draft:rpg.draft});
 assert(sample.report.passed);console.log('RPG OK',sample.report.runs.length);
 }
}finally{await client.close()}
