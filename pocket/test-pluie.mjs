import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {weather,resident} from './worlds/weather.js';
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
 const c=games[0];
 assert(c.stop);
 for(let seed=1;seed<=100;seed++){
  const g={...c,seed},t=9+seed%6;
  assert.equal(weather(t-1,g),0);assert.equal(weather(t+5,g),1);assert.equal(weather(t+12,g),0);
  for(let i=0;i<6;i++){
   assert.equal(resident(t-1,g,i).outside,1);assert.equal(resident(t+5,g,i).outside,0);assert.equal(resident(t+16,g,i).outside,1);
   const clear={...g,stop:{...g.stop,weather:'clear'}};
   assert.equal(resident(t+5,clear,i).outside,1);assert.equal(weather(t+5,clear),0);
  }
 }
 await click('go');
 await snap('depart');
 await play(Array(171).fill({x:1}));
 let frame=171;
 for(const [name,delay] of [['place',-2],['retour',1.8],['pluie',5],['sortie',13.7],['soleil',17]]){
  const to=Math.round((9+c.seed%6+delay)*60);
  await play(Array(to-frame).fill({}));frame=to;
  await snap(name);
 }
 console.log('Météo OK. 100 graines, six seuils, ciel clair et averses, cinq captures dans Chrome.');
}finally{await browser.close()}
