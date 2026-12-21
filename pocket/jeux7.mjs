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
 for(const id of process.argv.slice(3)){
  const file=pathToFileURL(join(process.argv[2],'Jeux',id+'.html')).href;
  await page.goto(file);await ready();
  const c=JSON.parse(await page.locator('#project').textContent()).games[0];
  await snap(id+'-cover');
  for(const peace of [false,true]){
    if(peace){
      await page.evaluate(()=>localStorage.removeItem('pocket.u1.'+document.querySelector('#project').dataset.key));
      await page.reload();await ready();
    }
    const {won,frames}=await pilot(c,{record:true,peace});assert(won);
    await click('go');
    const m=await import('./worlds/'+id+'.js'),state=m.create(c);
    let at=0,inside=false;
    for(const [j,u] of frames.entries()){
      m.step(state,u,c);
      const indoor=state.room&&!inside&&!state.dialog;
      if(indoor||j===85||j===310||j===810||j===1380||j===frames.length-1||j-at>600){
        await play(frames.slice(at,j+1));at=j+1;
        if(!peace||indoor||j===310)await snap(id+'-'+Number(peace)+'-'+(indoor?'maison':j));
        if(indoor){
          inside=true;
          assert.equal(await page.locator('#task').textContent(),'Dans la maison');
          await page.reload();await ready();assert.equal(await page.locator('#start').textContent(),'Reprendre');await click('go');
          assert.equal(await page.locator('#task').textContent(),'Dans la maison');
        }
      }
    }
    if(id==='village')assert(inside);
    assert(await show('result'),id);
    const entry=await page.evaluate(()=>JSON.parse(localStorage.getItem('pocket.u1.'+document.querySelector('#project').dataset.key)).levels[0]);
    assert(entry.won);assert.equal(entry.last.fin,peace?'alt':'main');
    console.log(id,entry.last.fin,frames.length,'fin validée');
  }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
