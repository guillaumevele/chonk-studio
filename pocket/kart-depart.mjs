// Offline cartridge, real keyboard and audio graph. Only advance the display clock
// by hand, so a busy GPU cannot skip a frame at either side of the starting light.
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {compile} from './worlds/catalog.js';
import {render} from './worlds/render.js';

mkdirSync(resolve('../preuves'),{recursive:true});
const dir=mkdtempSync(join(resolve('../preuves'),'depart-'));
const path=join(dir,'depart.html');
writeFileSync(path,await render(compile({mode:'library',name:'Départ',missions:[{id:'race'}]})));
console.log(dir);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const coupe of [false,true]){
  const p=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:coupe?'reduce':'no-preference',hasTouch:coupe,
   viewport:coupe?{width:390,height:844}:{width:1152,height:720}});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.addInitScript(()=>{
   const next=[];let elapsed=60;
   window.requestAnimationFrame=fn=>next.push(fn);
   window.advance=frames=>{
    do{
     const n=Math.min(10,frames);elapsed+=n;frames-=n;
     for(const fn of next.splice(0))fn(elapsed*1000/60);
    }while(frames>0);
   };
   // Every tick runs, every frame is composed, but only the captured ones are rasterized:
   // a software renderer takes about a second for each view of the circuit.
   window.paint=false;
   const gl=WebGL2RenderingContext.prototype;
   for(const method of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced','clear']){
    const draw=gl[method];
    gl[method]=function(...args){if(window.paint)return draw.apply(this,args)};
   }
   window.notes=[];
   const play=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){
    notes.push(Math.round(this.frequency.value));return play.apply(this,args);
   };
  });
  const click=id=>p.evaluate(id=>document.getElementById(id).click(),id);
  const advance=n=>p.evaluate(n=>window.advance(n),n);
  const snapshot=()=>p.evaluate(()=>{
   const el=id=>document.getElementById(id),grid=el('kartStart');
   const save=JSON.parse(localStorage.getItem('pocket.u1.'+el('project').dataset.key));
   const history=save.levels[0]?.history||[];
   return {count:grid&&!grid.hidden?grid.dataset.count:null,label:el('kartCount')?.textContent,
    playing:el('modal').hidden,active:document.documentElement.hasAttribute('data-kart-input'),hint:el('hint').textContent,
    marker:el('kartMap').innerHTML,speed:el('stat').textContent,held:el('kartUse').dataset.item,
    colors:[...document.querySelectorAll('#kartStart i')].map(e=>getComputedStyle(e).backgroundColor),
    frames:history.reduce((sum,[,n])=>sum+n,0),notes:[...notes],choice:Math.floor(history[0]?.[0]/40401)};
  });
  const capture=async name=>{
   // No time passes here: the same instant is composed again, this time with its pixels.
   await p.evaluate(()=>{window.paint=true;window.advance(0);window.paint=false});
   await p.screenshot({path:join(dir,(coupe?'coupe':'kart')+'-'+name+'.png')});
  };
  const checkGeometry=async()=>{
   const overlaps=await p.evaluate(()=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    const signal=rect('kartStart');
    return ['stat','kartUse','kartRear','kartMap','kartAlert'].filter(id=>{
     const r=rect(id);
     return Math.min(signal.bottom,r.bottom)>Math.max(signal.top,r.top)&&
      Math.min(signal.right,r.right)>Math.max(signal.left,r.left);
    });
   });
   assert.deepEqual(overlaps,[],'Signal covers another HUD element: '+overlaps);
  };
  await p.goto(pathToFileURL(path).href);await advance(0);
  await click('go');
  if(coupe)await click('sound');
  const gas=coupe?'a':'Space'; // Exercise the advertised key and its legacy alias.
  await p.keyboard.down(coupe?'b':gas);await advance(1);
  if(coupe){await p.keyboard.up('b');await p.keyboard.down(gas)}
  const first=await snapshot();
  assert.equal(first.count,'3','Missing starting lights after vehicle choice');
  assert.equal(first.choice,coupe?2:1);
  const red=async (n,touch=false)=>{
   const f=await snapshot();
   assert.equal(f.count,String(n));assert.equal(f.label,String(n));
   assert(!f.active&&f.playing);assert.equal(f.frames,1);
   assert.equal(f.hint,touch?'Maintiens A pour partir au vert.':'Maintiens Espace pour partir au vert.');
   assert.equal(f.colors.filter(c=>c==='rgb(255, 98, 102)').length,4-n);
   assert.equal(f.marker,first.marker);assert.equal(f.held,'');assert.match(f.speed,/· 0 km\/h$/);
  };
  await red(3);await capture('3');await checkGeometry();
  await advance(59);await red(3);await advance(1);await red(2);
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await advance(120);
  const pause=await snapshot();assert(!pause.playing&&!pause.count);assert.equal(pause.frames,1);
  await p.keyboard.up(gas);
  if(coupe){await click('again');await p.keyboard.down(gas)}
  else{await p.keyboard.down(gas);await advance(1)}
  await red(2);
  await advance(59);await red(2);await advance(1);await red(1);await advance(59);await red(1);
  await advance(1);
  const go=await snapshot();
  assert.equal(go.count,'go');assert.equal(go.label,'Partez !');assert(go.active);
  assert.deepEqual(go.colors,Array(3).fill('rgb(104, 239, 193)'));
  assert.notEqual(go.hint,first.hint);
  assert.match(go.speed,/· 1 km\/h$/);await capture('go');await checkGeometry();
  if(coupe)assert.deepEqual(go.notes,[]);
  else assert.deepEqual(go.notes.slice(0,4),[440,440,440,880]);
  // The lower-acceleration coupe is at 36.47 m on frame 154. The crate is at 38 m.
  await advance(164);assert.equal((await snapshot()).held,'boost');
  assert.equal((await snapshot()).count,null);
  await p.keyboard.up(gas);await click('pause');assert.equal((await snapshot()).frames,166);
  await p.reload();await advance(0);await click('go');await advance(1);
  const drive=await snapshot();assert(!drive.count&&drive.active);assert.equal(drive.held,'boost');
  await click('pause');await click('redo');
  // The last physical input selects the hint, even on a touch-capable screen.
  if(coupe){
   const box=await p.locator('#answera').boundingBox();
   assert(box&&box.width>0&&box.height>0);
   await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  }else await click('answera');
  await advance(1);await red(3,coupe);
  await click('pause');await click('back');await click('go');await red(3,coupe);
  assert.deepEqual(errors,[]);
  console.log(coupe?'Coupé':'Kart','3, 2, 1, Partez ! Ctrl 179/180, audio, interruption, gaz, HUD, reprise et réinitialisation OK.');
  await p.close();
 }
}finally{await browser.close()}
