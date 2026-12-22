import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
import {checkArcade} from './arcade-progress.mjs';
import {mkdtempSync,readFileSync,readdirSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,isAbsolute,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=mkdtempSync(join(tmpdir(),'pocket-arcade-'));
const entry=fileURLToPath(new URL('./src/univers.js',import.meta.url));
const read=file=>readFileSync(file,'utf8');
const client=new Client({name:'arcade-test',version:'1'});
const defaults={game:'midnight',lang:'fr',level:1,seed:37};
async function call(name,args){
  const result=await client.callTool({name,arguments:args});
  assert(!result.isError,result.content[0].text.slice(0,200));
  return JSON.parse(result.content[0].text);
}
async function create(args){
  const out=await call('arcade_create',args);
  assert.deepEqual(out.recipe,{...defaults,...args});
  const folder=dirname(out.page);
  assert.equal(dirname(folder),root);
  assert.deepEqual(readdirSync(folder).sort(),['jeu.html','projet.json','rapport.json']);
  for(const [field,file] of [['page','jeu.html'],['project','projet.json'],['proof','rapport.json']]){
    assert(isAbsolute(out[field]));
    assert.equal(out[field],join(folder,file));
  }
  assert.deepEqual(JSON.parse(read(out.project)),out.recipe);
  assert.deepEqual(JSON.parse(read(out.proof)),out.report);
  assert.equal(out.report.passed,true);
  assert.match(read(out.page),/<html\b/i);
  return out;
}
try{
  checkArcade();
  await client.connect(new StdioClientTransport({command:process.execPath,args:[entry],env:{CHONK_OUTPUT:root}}));
  const catalog=await call('world_catalog',{});
  assert.equal(catalog.arcade.tool,'arcade_create');
  assert.deepEqual(catalog.arcade.example,defaults);
  assert.deepEqual(['fox','bank','claw','ray'].map(id=>catalog.arcade.games[id]),
    ['Le facteur de minuit','Dernière bande','Sous la patte','Nacre']);
  for(const args of [{game:'../bank'},{lang:'es'},{level:0},{seed:1.5},{level:4},{seed:0},{seed:2147483648},{seed:'2'},{folder:'here'},{recipe:defaults}]){
    const result=await client.callTool({name:'arcade_create',arguments:args});
    assert.equal(result.isError,true,JSON.stringify(args));
  }
  assert.deepEqual(readdirSync(root),[]);
  for(const args of [{game:'claw',cushion:'gold'},{game:'trio',recipient:'Lou'},{cushion:'broken'},{recipient:'</script>'},{recipient:'A'.repeat(17)}]){
    const rejected=await client.callTool({name:'arcade_create',arguments:args});
    assert.equal(rejected.isError,true,JSON.stringify(args))
  }
  assert.deepEqual(readdirSync(root),[]);
  const original=await create({});
  const saved=[original.page,original.project,original.proof].map(read);
  const recipe=JSON.parse(saved[1]);
  const replay=await create(recipe);
  assert.notEqual(replay.page,original.page);
  const pages=new Set([original.page,replay.page]);
  assert.deepEqual(original.report.trials.map(t=>t.id),['fox','bank','claw']);
  const {repeated,pilot}=original.report.trials[0];
  assert.equal(pilot.goals,3);
  assert(repeated.tested>0&&repeated.maxDelivered>0&&repeated.maxDelivered<5);
  for(const [game,level,seed] of [['trio',1,37],['fox',2,37],['ray',1,1],['bank',2,37],['claw',3,2147483647]]){
    const changed=await create({...recipe,game,lang:'en',level,seed});
    assert.deepEqual(changed.report.trials.map(t=>t.id),game==='trio'?['ray','bank','claw']:[game]);
    pages.add(changed.page);
    assert.notEqual(read(changed.page),saved[0]);
  }
  assert.equal(pages.size,7);
  assert.equal(readdirSync(root).length,7);
  assert.deepEqual([original.page,original.project,original.proof].map(read),saved);
  const gift=await create(catalog.arcade.gift);
  assert.equal(gift.recipe.cushion,'gold');
  assert.equal(gift.recipe.recipient,'Lou');
  for(const t of gift.report.trials)assert(t.pilot.firstClear>0&&t.pilot.firstMastery>0);
  const button=gift.report.trials.find(t=>t.id==='bank').button;
  assert(button.cleared&&button.usedGold&&button.holds.length===2);
  assert.notEqual(read(gift.page),saved[0]);
  console.log('arcade_create OK. 15 invalid requests, 8 exports, original unchanged.',root);
  if(process.argv.includes('--browser')){
    const dir=mkdtempSync(join(tmpdir(),'pocket-play-'));
    for(const lang of ['fr','en'])for(const game of ['trio','ray','bank','claw','fox','midnight']){
      const {page}=await create({lang,game});
      copyFileSync(page,join(dir,(game==='trio'?'arcade':game)+'-'+lang+'.html'));
    }
    await (await import('./arcade-browser.cjs')).default(dir);
    const {playRelay}=await import('./arcade-relay.mjs');
    await playRelay(dir);
    await playRelay(dir,'midnight');
    for(const lang of ['fr','en']){
      const {page}=await create({...gift.recipe,lang});
      copyFileSync(page,join(dir,'gold-'+lang+'.html'))
    }
    await playRelay(dir,'midnight','gold',{cushion:'gold',recipient:'Lou'});
  }
}finally{
  await client.close();
}
