import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {compile,adventures} from './worlds/catalog.js';
import {compose} from './worlds/compose.js';
import {saveKey} from './worlds/render.js';
const ids=[...Object.keys(adventures),'crossing'];
const sample=JSON.parse(readFileSync('worlds/sky-run.json','utf8'));
const same={mode:'studio',games:ids,projectId:'two-languages'};
const fr=compile(compose(same)),en=compile(compose({...same,lang:'en'}));
assert.equal(saveKey(fr),saveKey(en));
assert.throws(()=>compose({...same,lang:'not-a-locale'}));
for(const [i,g] of en.games.entries()){
 const orig=fr.games[i];
 assert.equal(g.lang,'en');assert.equal(g.id,orig.id);
 for(const key of ['title','place','story','ending','chapters','gear',...(orig.alternate?['alternate']:[])]){
  assert.notDeepEqual(g[key],orig[key],g.id+' '+key);
  assert(!/\{(hero|companion)\}/.test(String(g[key])));
 }
}
const client=new Client({name:'pocket-language-test',version:'1'});
const output=mkdtempSync(join(tmpdir(),'pocket-locale-'));
async function call(name,args){
 const res=await client.callTool({name,arguments:args},undefined,{timeout:150000});
 assert(!res.isError,res.content[0].text.slice(0,320));
 return JSON.parse(res.content[0].text);
}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:output}}));
 const {draft}=await call('world_create',{project:{lang:'en',mode:'studio',games:[{id:'soar',title:'Jouer',hero:'Kai',story:'An original by {hero}.'},{id:'watch',rules:{horde:2}}]}});
 const result=await call('world_export',{draft,split:true,gift:{to:'Lou',lang:'fr',message:'Pour toi.'}});
 assert(result.report.passed&&result.report.runs.length===4&&result.report.runs.every(r=>r.won&&r.restored));
 const text=f=>readFileSync(f,'utf8');
 const game=f=>JSON.parse(text(f).match(/id="project" data-key="[^"]+">([^<]+)<\/script>/)[1]);
 assert.equal(game(result.page).games[0].title,'Jouer');
 assert.equal(game(result.page).games[0].story,'An original by Kai.');
 assert.equal(game(result.page).games[1].title,'Last Tram');
 for(const page of [result.gift,result.page,...result.cartridges.map(c=>c.page)])assert.equal(game(page).lang,'en');
 assert(text(result.gift).includes('id="present" lang="fr"'));
 assert(!text(result.project).includes('Pour toi.'));
 console.log('EN/FR templates',ids.length,'MCP export 2 games, split, author text, independent French card OK');
}finally{await client.close()}
if(process.argv.includes('--browser')){
 const {chromium}=await import('playwright');
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
 try{
  for(const [w,h] of [[390,844],[1280,900]]){
   const p=await b.newPage({offline:true,serviceWorkers:'block',viewport:{width:w,height:h},isMobile:w<600,hasTouch:w<600});
   const errors=[];
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   p.on('pageerror',e=>errors.push(String(e)));
   const app=pathToFileURL(resolve(process.argv[3]||'.','Pocket-Studio.html')).href;
   await p.goto(app+'?lang=en&remix=sky');
   const fr=p.frameLocator('#preview'),field=id=>p.locator('#'+id);
   await fr.locator('#go:enabled').waitFor();
   assert.equal(await fr.locator('html').getAttribute('lang'),'en');
   assert.equal(await field('hero').inputValue(),'Lou');
   const sizes=await p.locator('#gallery path').evaluateAll(all=>all.map(x=>x.getTotalLength()));
   assert.equal(sizes.length,ids.length);assert(sizes.every(n=>n>1));
   const recipe=async()=>{
    const [download]=await Promise.all([p.waitForEvent('download'),field('recipe').click()]);
    return JSON.parse(readFileSync(await download.path(),'utf8'));
   };
   const first=await recipe();
   assert.notEqual(first.projectId,sample.projectId);
   assert.deepEqual(first.missions,sample.missions);
   await field('language').selectOption('fr');
   assert.deepEqual(await recipe(),first);
   await field('gameLang').selectOption('fr');
   await fr.locator('#start').filter({hasText:'Jouer'}).waitFor();
   assert.equal((await recipe()).missions[0].story,sample.missions[0].story);
   await p.locator('[data-id=watch]').click();
   await fr.locator('#title').filter({hasText:'Le dernier tram'}).waitFor();
   await field('gameLang').selectOption('en');
   await fr.locator('#title').filter({hasText:'Last Tram'}).waitFor();
   assert.equal(await field('value').inputValue(),'2');
   assert.equal((await recipe()).lang,'en');
   await p.locator('[data-id=soar]').click();
   await fr.locator('#title').filter({hasText:sample.name}).waitFor();
   assert.equal(await field('gameLang').inputValue(),'fr');
   assert.equal(await field('hero').inputValue(),'Lou');
   assert.deepEqual(errors,[]);
   console.log(w,'offline remix, icons, UI and cartridge languages, draft restoration OK');await p.close();
  }
 }finally{await b.close()}
}
