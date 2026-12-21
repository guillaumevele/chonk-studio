import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {pilot} from './worlds/prove.js';
import {join} from 'node:path';
assert.equal(process.platform,'win32');
function manette(){
  let now=100,pending=[],feed=[],index=0;
  // Only rasterize sampled frames under software rendering. Keep every input, tick and camera update.
  let sample=true;
  const gl=WebGL2RenderingContext.prototype;
  for(const name of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced','clear']){
    const fn=gl[name];gl[name]=function(...args){if(sample)return fn.apply(this,args)};
  }
  window.requestAnimationFrame=cb=>pending.push(cb);
  Object.defineProperty(navigator,'getGamepads',{value:()=>{
    const u=feed[index++] || {};
    return [{id:'USB test',axes:[u.x||0,-u.y||0],buttons:{
      0:{pressed:!!u.a},1:{pressed:!!u.b},9:{pressed:!!u.p}
    }}];
  }});
  window.playFrames=inputs=>{
    feed=inputs;
    index=0;
    // Au chargement, la première animation initialise l’horloge sans entrée.
    let remaining=inputs.length || 1;
    while(remaining){
      const n=Math.min(remaining,10);
      remaining-=n;sample=!remaining;
      now+=n*1000/60;
      const batch=pending;
      pending=[];
      for(const cb of batch)cb(now);
    }
    if(index!==inputs.length)throw Error('Entrées lues '+index+' / '+inputs.length);
  };
}

const browser=await chromium.launch({channel:'chrome',headless:true,
  args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});

const page=await browser.newPage({viewport:{width:960,height:600},offline:true,serviceWorkers:'block'});
const errors=[];
page.on('pageerror',err=>{errors.push(err.message);console.error(err)});
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
await page.addInitScript(manette);
const play=inputs=>page.evaluate(inputs=>window.playFrames(inputs),inputs);
const show=id=>page.locator('#'+id).isVisible();
const click=id=>page.locator('#'+id).evaluate(b=>b.click());
const ready=async()=>{await page.evaluate(async()=>{await document.fonts.ready});await play([]);assert(await show('cover'));assert(await page.locator('#go').isEnabled())};
const snap=async label=>{await page.screenshot({path:'histoire-'+label+'.png'});assert.deepEqual(errors,[])};
try{

 await page.goto(pathToFileURL(process.argv[2]).href);
 await ready();await click('go');
 const inputs=JSON.parse(read(process.argv[3]));
 const c=JSON.parse(await page.locator('#project').textContent()).games[0];
 const m=await import('./worlds/escale.js'),s=m.create(c);
 let last=0,count=0;
 for(const [i,u] of inputs.entries()){
  const talking=s.smallTalk,indoors=!!s.room;
  m.step(s,u,c);
  if(!talking&&s.smallTalk||!!s.room!==indoors||i===inputs.length-1||s.neighbor===0&&s.door===0&&!count){
   await play(inputs.slice(last,i+1));last=i+1;
   await snap('perron-'+(++count));
   if(s.dialog)assert.equal(await page.locator('#line').textContent(),s.dialog.text);
   if(s.room){
    assert.equal(await page.locator('#task').textContent(),'Dans la maison');
    if(!indoors){
      await page.reload();await ready();assert.equal(await page.locator('#start').textContent(),'Reprendre');await click('go');
      assert.equal(await page.locator('#task').textContent(),'Dans la maison');
    }
   }else assert.notEqual(await page.locator('#task').textContent(),'Dans la maison');
  }
 }
 assert(count>=9);console.log('OK Chrome, perron, voisin, entrée, dialogue, cuisine, établi, lit, reprise et sorties',count);
}finally{await browser.close()}
