import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {mkdtempSync,readdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {pilot} from './worlds/prove.js';
import {compile} from './worlds/catalog.js';
const client=new Client({name:'practice',version:'1'});
const root=mkdtempSync(join(tmpdir(),'pocket-practice-'));
const paths=[];
async function call(name,args){
 const r=await client.callTool({name,arguments:args});
 if(r.isError)throw Error(r.content[0].text);
 return JSON.parse(r.content[0].text);
}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:root}}));
 for(const lang of ['fr','en']){
  const project={name:'Alpes',mode:'library',lang,projectId:'practice-test',missions:[{id:'watch'},{id:'race',seed:247,difficulty:2,rules:{snow:'tracks',circuit:2,turbo:1}}]};
  const {draft}=await call('world_create',{project});
  const base=readdirSync(root);
  for(const [number,stage] of [[1,2],[2,1],[2,4],[3,3]])await assert.rejects(call('world_practice',{draft,number,stage}));
  assert.deepEqual(readdirSync(root),base);
  const number=2,stage=lang==='fr'?2:3,vehicle=lang==='fr'?'kart':'coupe';
  const r=await call('world_practice',{draft,number,stage,vehicle});
  assert.equal(r.stage,stage);
  assert.equal(r.ranked,false);
  assert(r.packedCells>0);
  const original=await call('world_export',{draft});
  assert.deepEqual(JSON.parse(readFileSync(original.project)),project);
  assert(!readFileSync(original.page,'utf8').includes('"practice":{"checkpoint"'));
  const pilotRun=await pilot(compile(project).games[1],{record:true,peace:vehicle==='coupe'});
  assert.equal(r.steps,pilotRun.stages[stage-2]);
  paths.push({...r,lang,rest:pilotRun.frames.slice(r.steps)});
  console.log(lang,r.page,stage,r.steps,r.packedCells);
 }
}finally{await client.close()}
const opts={headless:true,args:['--disable-background-networking','--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
const browser=await chromium.launch({...opts,channel:'chrome'}).catch(()=>chromium.launch(opts));
try{
 for(const r of paths){
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:r.lang==='fr'?{width:390,height:844}:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  await page.addInitScript(()=>{
   localStorage.setItem('proof','preserved');
   const blocked=()=>{throw Error('Persistent storage must not be used')};
   Storage.prototype.setItem=Storage.prototype.removeItem=Storage.prototype.clear=blocked;
   const pending=[];
   window.requestAnimationFrame=f=>pending.push(f);
   let now=1,capture=true,feed=[];
   Object.defineProperty(navigator,'getGamepads',{value:()=>{
    const u=feed.shift()||{};
    return [{axes:[u.x||0,-u.y||0],buttons:{0:{pressed:!!u.a},1:{pressed:!!u.b}}}];
   }});
   const gl=WebGL2RenderingContext.prototype;
   for(const name of ['clear','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const submit=gl[name];
    gl[name]=function(...args){if(capture)return submit.apply(this,args)};
   }
   window.stepPractice=(inputs=[])=>{
    feed=inputs;
    let n=inputs.length;
    do{
     now+=Math.min(n,10)*1000/60;n-=Math.min(n,10);capture=n===0;
     for(const f of pending.splice(0))f(now);
    }while(n>0);
   };
  });
  await page.goto(pathToFileURL(r.page).href);
  await page.evaluate(async()=>{await document.fonts.ready;stepPractice()});
  const click=id=>page.evaluate(id=>document.getElementById(id).click(),id);
  const stat=()=>page.locator('#stat').textContent();
  assert.equal(await page.locator('#records').isVisible(),false);
  await click('go');
  const start=await stat();
  assert(start.includes(r.stage+'/3')&&start.includes(r.speedKmh+' km/h')&&start.includes(r.rank+'/5'),start);
  await page.evaluate(()=>stepPractice(Array(40).fill({})));
  assert.notEqual(await stat(),start);
  await click('pause');await click('redo');assert.equal(await stat(),start);
  await click('pause');await click('back');await click('go');assert.equal(await stat(),start);
  await page.evaluate(inputs=>stepPractice(inputs),r.rest);
  assert(await page.locator('#modal').isVisible());
  assert.equal(await page.locator('#scores').isVisible(),false);
  assert.equal(await page.locator('#summary').textContent(),await page.evaluate(alt=>{
    const c=JSON.parse(document.querySelector('#project').textContent).games[0];
    return alt?c.alternate:c.ending;
  },r.vehicle==='coupe'));
  await click('again');assert.equal(await stat(),start);
  assert.deepEqual(await page.evaluate(()=>Object.entries(localStorage)),[['proof','preserved']]);
  assert.deepEqual(errors,[]);
  console.log(r.lang,start,'restart, return, ending, isolated replay OK');
  await page.close();
 }
}finally{await browser.close()}
