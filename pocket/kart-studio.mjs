import assert from 'node:assert/strict';
import {compile,courseKey} from './worlds/catalog.js';
import {compose} from './worlds/compose.js';
import {render,saveKey,priorVillage} from './worlds/render.js';
import {progress} from './worlds/progress.js';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {readFileSync as read,mkdirSync,mkdtempSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const shape={mode:'library',name:'Garage',projectId:'test-kart-studio'};
const solo=(...missions)=>compile({...shape,missions});
const race={id:'race'},village={id:'village'},stop={id:'escale'};
const track=(circuit,turbo=2)=>({id:'race',rules:{turbo,circuit}});
const extract=html=>{
 const [,key,json]=html.match(/id="project" data-key="([^"]+)">([^<]+)<\/script>/);
 return {key,book:JSON.parse(json)};
};
async function migration(){
 // Captured from the unmodified VIII ZIP, not derived from the new implementation.
 // The village rules changed with the rebuilt hamlet: new key, and the old one is migrated.
 assert.equal(priorVillage(solo(village)),'9faa98646ae689586cf232ae7c25b3a7');
 assert.notEqual(saveKey(solo(village)),'9faa98646ae689586cf232ae7c25b3a7');
 assert.notEqual(saveKey(solo(race)),'a5670ddcb7a4c3f1e305b0458fab8294');
 assert.equal(saveKey(solo(race)),saveKey(solo(track(1))));
 const active=[[60601,9]];
 const source=JSON.stringify({index:1,levels:{
   0:{won:true,last:{fin:'alt'},history:active},1:{history:active},2:{won:true,paths:['main','alt'],keepsake:true,history:active}
 },alternates:{'0-1':active,'1-0':active,'2-1':active}});
 const {book,key}=extract(await render(solo(race,village,stop)));
 for(const [prior,resetStop] of [['ee99df7441b1078bbe24e9f48267e05e',false],['4d789669a22c04ac5e59574d9fe5328d',true]]){
  const mem=new Map([['pocket.u1.'+prior,source]]),notes=[];
  const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
  const load=()=>progress(book,key,t=>notes.push(t),storage);
  const a=load();assert.equal(a.initial,1);
  assert(a.get(0).won);assert.equal(a.get(0).last.fin,'alt');
  assert.deepEqual(a.get(0).history,[]);assert.deepEqual(a.get(1).history,[]);
  assert.deepEqual(a.get(2).history,resetStop?[]:active);
  assert(a.get(2).keepsake);assert.deepEqual(a.get(2).paths,['main','alt']);
  assert.equal(mem.get('pocket.u1.'+prior),source);
  const updated=JSON.parse(mem.get('pocket.u1.'+key));
  assert.deepEqual(updated.alternates,resetStop?{}:{'2-1':active});
  assert.equal(notes.length,1);load();assert.equal(notes.length,1);
 }
 const old=extract(await render(solo(track(1))));
 for(const prior of ['a5670ddcb7a4c3f1e305b0458fab8294','dea0dd1f120bfc195cc7359dc704e260']){
  const mem=new Map([['pocket.u1.'+prior,JSON.stringify({index:0,levels:{0:{won:true,last:{fin:'main'},history:active}}})]]);
  const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
  const p=progress(old.book,old.key,()=>{},storage);
  assert(p.get(0).won);assert.deepEqual(p.get(0).history,[]);
  const other=extract(await render(solo(track(2))));
  assert(!progress(other.book,other.key,()=>{},storage).get(0).won);
 }
 console.log('PASS VIII and VI save fixtures, migration once, race and village replays reset only, old source preserved');
}
function rules(){
 const tracks=[1,2,3].map(i=>track(i));
 assert.equal(solo(...tracks).games.length,3);
 assert.throws(()=>solo(race,track(1)),/Même parcours/);
 for(const bad of [0,4,1.5,'1'])assert.throws(()=>solo(track(bad)));
 assert.throws(()=>solo({id:'swim',rules:{circuit:2}}),/Règle incompatible/);
 assert.equal(new Set(tracks.map(m=>saveKey(solo(m)))).size,3);
 assert.equal(courseKey(solo(track(1)).games[0]),courseKey(solo(race).games[0]));
 assert.equal(compile(compose({mode:'studio',games:[track(2,1)]})).games[0].rules.circuit,2);
 console.log('PASS 3 circuits, implicit duplicate refused, invalid rules rejected');
}
if(!process.argv[2]||process.argv[2]==='rules')rules();
if(!process.argv[2]||process.argv[2]==='migration')await migration();

async function mcpProof(output){
 const client=new Client({name:'kart-editeur',version:'1'});
 const call=async(name,args={},fail=false)=>{
  const reply=await client.callTool({name,arguments:args},undefined,{timeout:120000});
  assert.equal(!!reply.isError,fail,name+' '+reply.content[0].text.slice(0,200));
  if(!fail)return JSON.parse(reply.content[0].text);
 };
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:output}}));
  const catalog=await call('world_catalog');
  assert.deepEqual(catalog.switches.race,['turbo','circuit','snow','pit','secret']);
  const example=catalog.studio.examples.find(e=>e.project.games?.every(m=>m.id==='race'));
  const all=await call('world_create',example);
  assert.deepEqual(all.missions.map(c=>c.rules.circuit),[1,2,3]);
  const game=await call('world_export',{draft:all.draft,split:true});
  assert(game.report.passed);assert.equal(game.report.runs.length,6);
  assert.deepEqual(JSON.parse(read(game.project)).missions.map(c=>c.rules.circuit),[1,2,3]);
  const book=extract(read(game.page,'utf8')).book;
  assert.deepEqual(book.games.map(c=>c.rules.circuit),[1,2,3]);
  assert.equal(book.raceUpgradeKeys,undefined);
  const old=await call('world_create',{project:{...shape,missions:[{id:'race',rules:{turbo:3}}]}});
  const revised=await call('world_revise',{draft:old.draft,remix:{rules:{circuit:2}}});
  assert.deepEqual(revised.missions[0].rules,{turbo:3,circuit:2});
  const reimported=await call('world_create',{project:revised.project});
  assert.deepEqual(reimported.project,revised.project);
  await call('world_revise',{draft:old.draft,remix:{rules:{circuit:4}}},true);
  const preserved=await call('world_export',{draft:old.draft});
  assert.deepEqual(JSON.parse(read(preserved.project)).missions[0].rules,{turbo:3});
  console.log('PASS stdio world_catalog, create, revise, reimport, six races + export, unmodified original',output);
 }finally{await client.close()}
}
if(!process.argv[2]||process.argv[2]==='mcp'){
 const path=resolve('preuves-kart');mkdirSync(path,{recursive:true});
 await mcpProof(mkdtempSync(join(path,'mcp-')));
}

async function studioProof(){
 const target=resolve(process.argv[4]||'.','Pocket-Studio.html'),browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const path=resolve('preuves-kart');mkdirSync(path,{recursive:true});
 const out=mkdtempSync(join(path,'atelier-'));
 try{
  const views=[[320,760],[390,844],[1280,920]].filter(([w])=>!process.argv[3]||w===Number(process.argv[3]));
  assert(views.length,'Expected an editor width of 320, 390 or 1280');
  for(const [width,height] of views){
   const page=await browser.newPage({offline:true,viewport:{width,height},isMobile:width<600,hasTouch:width<600,serviceWorkers:'block'});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
   const by=id=>page.locator('#'+id);
   const get=async id=>{
    const [download]=await Promise.all([page.waitForEvent('download'),by(id).click()]);
    return read(await download.path(),'utf8');
   };
   const recipe=async()=>JSON.parse(await get('recipe'));
   const importFile=async project=>{
    await by('saves').click();
    await by('upload').setInputFiles({name:'race.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
    await by('library').waitFor({state:'hidden'});
   };
   const ready=async()=>await page.frameLocator('#preview').locator('#go:enabled').waitFor();
   await page.goto(pathToFileURL(target).href+'#race');await ready();
   assert.equal(await by('circuit').inputValue(),'1');
   if(width===1280){
    const reopenCopy=async()=>{
     await by('save').click();await by('saves').click();
     await by('shelf').locator('button').first().click();
     await by('library').waitFor({state:'hidden'});
    };
    const coast=await recipe();
    await reopenCopy();await by('circuit').selectOption('2');
    assert.equal(await by('title').inputValue(),'Col des sapins','Automatic title after reopening the coast');
    const pass=await recipe();
    await importFile(pass);await by('circuit').selectOption('3');
    assert.equal(await by('title').inputValue(),'Baie des néons','Automatic title after JSON import');
    // A name matching another track is still custom on this track.
    await by('title').fill('Col des sapins');
    await reopenCopy();await by('circuit').selectOption('1');
    assert.equal(await by('title').inputValue(),'Col des sapins','Keep a custom title after reopening');
    delete coast.missions[0].rules.circuit;
    await importFile(coast);await by('circuit').selectOption('3');
    assert.equal(await by('title').inputValue(),'Baie des néons','Implicit coast from an older JSON');
    await by('circuit').selectOption('1');
    assert.deepEqual(await recipe(),coast);
   }
   await by('value').selectOption('3');await by('circuit').selectOption('2');
   assert.equal(await by('title').inputValue(),'Col des sapins');
   await by('title').fill('La nuit de Mina');
   await by('circuit').selectOption('3');
   assert.equal(await by('title').inputValue(),'La nuit de Mina');
   await by('apply').click();await ready();
   await by('language').selectOption('en');
   assert.equal(await by('circuit').locator('option:checked').innerText(),'Neon Bay');
   assert.equal(await by('value').inputValue(),'3');
   const p=await recipe();
   assert.deepEqual(p.missions[0].rules,{turbo:3,circuit:3,secret:'on'});
   const download=extract(await get('download'));
   assert.equal(download.key,saveKey(compile(p)));
   assert.deepEqual(download.book.games[0].rules,p.missions[0].rules);
   assert.equal(download.book.games[0].title,'La nuit de Mina');
   assert.equal(download.book.games[0].place,'Le Grand Prix de minuit');
   await page.screenshot({path:join(out,'circuit-'+width+'.png'),fullPage:true});
   const dimensions=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
   assert.equal(dimensions[0],dimensions[1]);
   if(width===320){
    await by('language').selectOption('fr');
    await by('circuit').selectOption('1');await by('seed').fill('2147483647');
    await by('title').fill('Les traversées de la côte ouest');
    await by('save').click();await by('saves').click();
    await by('shelf').locator('button').first().waitFor();
    await page.screenshot({path:join(out,'rayon-320.png')});
    const shelf=await by('library').evaluate(d=>({w:d.clientWidth,content:d.scrollWidth,title:d.querySelector('#shelf span').offsetWidth}));
    assert(shelf.content<=shelf.w&&shelf.title>90,JSON.stringify(shelf));
   }
   if(width===390){
    await by('save').click();
    await by('circuit').selectOption('2');await by('save').click();
    await page.locator('[data-id="brawl"]').click();
    assert(!(await by('circuit').isVisible()));
    await page.locator('[data-id="race"]').click();
    assert.equal(await by('circuit').inputValue(),'2');
    assert.equal(await by('value').inputValue(),'3');
    await by('saves').click();
    const pack=extract(await get('pack'));
    assert.deepEqual(pack.book.games.map(g=>g.rules.circuit),[2,3]);
    const old=structuredClone(p);old.missions[0].rules={turbo:3}; // Written before circuits and secrets.
    await importFile(old);
    assert.deepEqual(await recipe(),old);
    const oldHtml=extract(await get('download'));
    assert.equal(oldHtml.key,saveKey(compile(old)));
    assert.deepEqual(oldHtml.book.raceUpgradeKeys,extract(await render(compile(old))).book.raceUpgradeKeys);
    await importFile(p);await by('language').selectOption('fr');
    assert.deepEqual(await recipe(),p);
    assert.equal(await by('circuit').locator('option:checked').innerText(),'Baie des néons');
    await by('circuit').selectOption('1');
    assert.equal(await by('title').inputValue(),'La nuit de Mina','Keep a custom title after JSON import');
   }
   assert.deepEqual(errors,[]);await page.close();
   console.log('PASS',width,'title, language, turbo + track, editor export, save key',out);
  }
 }finally{await browser.close()}
}
if(process.argv[2]==='browser')await studioProof();
