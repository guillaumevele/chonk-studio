import {chromium} from 'playwright';
import {build} from 'esbuild';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {shell} from './console/shell.js';
import assert from 'node:assert/strict';

// Only the simulation clock is manual. Exercise the real control module and shell
// against the same events the game receives, including taps shorter than a tick.
const target=mkdtempSync(join(tmpdir(),'pocket-kart-input-'));
const js=await build({stdin:{contents:'import {controls} from "./worlds/control.js";window.input=controls(id=>document.getElementById(id));',resolveDir:resolve('.')},bundle:true,format:'iife',write:false});
const game='<!doctype html><html><head><meta charset="utf-8"><style>body{padding:80px}button,#stick{touch-action:none;width:100px;height:80px}</style></head><body>'+
 '<button id="go" hidden></button><button id="a">A</button><button id="b">B</button><div id="stick"><i></i></div>'+
 '<button type="button" id="kartUse">Objet</button><button type="button" id="kartRear">Vue arrière</button>'+
 '<script type="application/json" id="project">{"games":[{"id":"race"}]}</script>'+
 '<script>'+js.outputFiles[0].text+';window.prevented=[];document.addEventListener("keydown",e=>prevented.push(e.defaultPrevented))</script></body></html>';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
 for(const stick of [false,true]){
  const file=join(target,stick?'stick.html':'jeu.html');
  writeFileSync(file,stick?shell(game):game);
  const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1200,height:760},hasTouch:true}),errors=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  await p.addInitScript(()=>{
    window.pressed=[];
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:pressed.includes(i)}))}]});
  });
  await p.goto(pathToFileURL(file).href);
  const page=stick?p.frames().find(f=>f.parentFrame()):p;
  await page.waitForFunction(()=>window.input);
  if(stick)assert(!await p.locator('#kartHelp').evaluate(el=>el.hidden));
  const step=(driving=true)=>page.evaluate(d=>input.poll(d).u,driving);
  const buttons=ids=>page.evaluate(arr=>{window.pressed=arr},ids);
  const expect=async (y,a=false,driving=true)=>{
   const u=await step(driving);assert(u.x===0&&u.y===y&&u.a===a&&u.b===false,'expected '+[y,a,driving]+' vs '+JSON.stringify(u));
  };
  if(stick)await p.evaluate(()=>{window.prevented=[];document.addEventListener('keydown',e=>prevented.push(e.defaultPrevented))});
  const kb=p.keyboard;
  await expect(0,false,false);
  await kb.down('e');await kb.down('r');
  assert.deepEqual(await p.evaluate(()=>window.prevented.slice(-2)),[false,false]);
  await expect(0,false,false);await expect(0);await kb.up('e');await kb.up('r');
  await kb.down('e');await expect(1,true);await expect(0);await kb.up('e');
  await expect(0);await kb.press('e');await expect(1,true);await expect(0);
  await kb.down('a');await kb.down('r');await expect(-1,true);await expect(-1,true);
  await kb.up('r');await expect(0,true);
  await kb.down('ArrowDown');await expect(-1,true);await kb.up('ArrowDown');
  await kb.down('ArrowUp');await expect(1,true);await kb.up('ArrowUp');await kb.up('a');await expect(0);
  await kb.down('Control');await kb.press('e');await kb.up('Control');await expect(0);
  await kb.down('a');await kb.down('b');await kb.down('ArrowLeft');await kb.down('r');
  const drift=await step();
  assert(drift.a&&drift.b&&drift.x===-1&&drift.y===-1,'rear view keeps steering, brake and accelerator');
  for(const key of ['r','a','b','ArrowLeft'])await kb.up(key);
  await expect(0);
  await buttons([0]);await kb.down('r');await expect(-1,true);await kb.up('r');await buttons([]);await expect(0);
  await buttons([5]);await expect(1,true);await expect(0);await buttons([]);await expect(0);
  await buttons([4,0]);await expect(-1,true);await expect(-1,true);await buttons([]);await expect(0);
  await buttons([5]);await expect(0,false,false);await expect(0);await buttons([]);await expect(0);
  await buttons([0,12]);await expect(1,true,false);await expect(0,true);await buttons([]);await expect(0);
  const hold=async id=>{const box=await page.locator('#'+id).boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down()};
  await hold('kartUse');await expect(1,true);await expect(0);
  assert(await page.locator('#kartUse').evaluate(b=>b.classList.contains('down')),'held feedback');
  await p.mouse.up();await expect(0);
  assert(!await page.locator('#kartUse').evaluate(b=>b.classList.contains('down')),'release feedback');
  await page.locator('#kartUse').tap();await expect(1,true);await expect(0);
  await hold('kartRear');await expect(-1);await expect(-1);
  await page.evaluate(()=>input.reset());await expect(0);await p.mouse.up();await expect(0);
  await hold('kartUse');
  await page.locator('#kartUse').evaluate(el=>el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1})));
  await p.mouse.up();await expect(0);
  await hold('kartRear');await expect(-1);await expect(0,false,false);await expect(0);await p.mouse.up();await expect(0);
  await kb.down('a');await hold('kartRear');await expect(-1,true);await p.mouse.up();await expect(0,true);
  await kb.up('a');await expect(0);
  await kb.down('e');await expect(0,false,false);await kb.up('e');await expect(0);
  await page.locator('#kartUse').focus();await kb.press('Enter');await expect(1,true);await expect(0);
  if(stick){
   await page.locator('#kartUse').evaluate(el=>el.blur());
   await kb.down('r');await expect(-1);await kb.up('r');await expect(0);
   const axis=await p.locator('.axis').boundingBox();
   await kb.down('a');
   await p.mouse.move(axis.x+axis.width*.5,axis.y+axis.height*.15);await p.mouse.down();await expect(1,true);
   await p.mouse.move(axis.x+axis.width*.5,axis.y+axis.height*.85);await expect(-1,true);
   await p.mouse.up();await kb.up('a');await expect(0);
  }
  assert.deepEqual(errors,[]);
  console.log(stick?'Pocket Stick':'Standalone','keyboard, RB/LB, taps, cancel, release, pause, garage, steering OK');
  await p.close();
 }
 if(process.argv.includes('--export')){
  const {compile}=await import('./worlds/catalog.js');
  const {render}=await import('./worlds/render.js');
  const html=await render(compile({mode:'library',name:'Kart',missions:[{id:'race'}]}));
  for(const stick of [false,true]){
   const file=join(target,stick?'Pocket.html':'Kart.html');
   writeFileSync(file,stick?shell(html):html);
   const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1100,height:740},hasTouch:true}),errors=[];
   p.on('pageerror',e=>errors.push(String(e)));
   p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
   p.setDefaultTimeout(16000);
   // The game keeps its own clock and shows one frame in twenty. A software renderer
   // would otherwise slow the race down, and this check is about controls.
   await p.addInitScript(()=>{
    let n=0;
    const next=window.requestAnimationFrame.bind(window),gl=WebGL2RenderingContext.prototype;
    window.requestAnimationFrame=fn=>next(t=>{n++;fn(t)});
    for(const method of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced','clear']){
     const draw=gl[method];
     gl[method]=function(...args){if(n%20===0)return draw.apply(this,args)};
    }
   });
   await p.goto(pathToFileURL(file).href);
   const page=stick?p.frames().find(f=>f.parentFrame()):p;
   await p.locator(stick?'#start':'#go').click();
   await page.locator('#answera').waitFor();
   await p.keyboard.press('e');
   assert(await page.locator('#answera').isVisible());
   await page.locator('#answera').click();
   await page.locator('html[data-kart-input] #kartUse').waitFor();
   assert.equal(await page.locator('#kartRear span').textContent(),'Vue arrière');
   assert.equal(await page.locator('#kartRear span').getAttribute('data-hold'),'Maintenir');
   if(stick)assert.match(await p.locator('#rearKey').textContent(),/Vue arrière/);
   if(stick)assert.deepEqual(await p.evaluate(()=>['useKey','rearKey'].map(id=>document.getElementById(id).hidden)),[false,false]);
   const rear=state=>page.locator('#kartRear[aria-pressed="'+state+'"]').waitFor();
   await p.keyboard.down('r');await rear(true);
   await p.keyboard.up('r');await rear(false);
   await p.keyboard.down('a');
   await page.locator('#kartUse[data-item="boost"]').waitFor();
   await p.keyboard.press('e');await page.locator('#kartUse[data-item=""]').waitFor();
   await p.keyboard.up('a');
   const r=await page.locator('#kartRear').boundingBox();
   await p.mouse.move(r.x+r.width/2,r.y+r.height/2);
   await p.mouse.down();await rear(true);await p.mouse.up();await rear(false);
   await p.keyboard.press('p');await page.locator('#modal').waitFor();
   await p.keyboard.press('r');await p.keyboard.press('e');
   await p.keyboard.press('p');await page.locator('#kartHud').waitFor();await rear(false);
   assert.deepEqual(errors,[]);
   console.log(stick?'Pocket Stick':'Standalone','export offline OK: garage, keyboard + pointer rear camera, gas, collected boost, E, pause, recovery');
   await p.close();
  }
 }
} finally {await browser.close()}
