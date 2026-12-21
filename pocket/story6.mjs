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
 await ready();
 const {games}=JSON.parse(await page.locator('#project').textContent());
 let total=0;
 for(const [i,c] of games.entries()){
   if(i){await page.reload();await ready()}
   assert.equal(await page.locator('#title').textContent(),c.title);
   assert.equal(await page.locator('#start').textContent(),'Jouer');
   assert(await page.locator('#nav').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await snap('chapitre-'+(i+1));
   const trait=i?games[i-1].routes[0].gift:c.trait;
   const {frames,won}=await pilot({...c,trait},{record:true,peace:!!c.alternate&&i!==3});assert(won);
   await click('go');
   if(c.stop){
     const n=1+frames.findIndex(f=>f.a);
     await play(frames.slice(0,n));assert(await show('talk'));await snap('dialogue-'+(i+1));
     if(!i){await page.reload();await ready();assert.equal(await page.locator('#start').textContent(),'Reprendre');await click('go');assert(await show('talk'))}
     await play(frames.slice(n,160));
   }else await play(frames.slice(0,160));
   await snap('jeu-'+(i+1));
   for(let j=160;j<frames.length;j+=900){
    await play(frames.slice(j,j+900));
   }
   assert(await show('result'));
   await snap('fin-'+(i+1));
   total+=frames.length;
   console.log(i+1,c.id,c.title,frames.length,'fin');
   if(i+1<games.length)await click('again');
   if(c.stop){
     await click('book');assert(await show('journal'));
     assert.equal(await page.locator('#souvenir').textContent(),c.stop.treasure);
     assert.equal(await page.locator('#excerpt').textContent(),c.stop.secret);
     await snap('carnet-'+(i+1));await click('shut');
   }
 }
 assert.match(await page.locator('#detail').textContent(),/Carnet complet/);
 console.log('Campagne OK',games.length,Math.round(total/60),'secondes du pilote.');
}finally{await browser.close()}
