import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const url=pathToFileURL(resolve(process.argv[2])).href;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
try{
 for(const [width,height,touch] of [[1216,760,false],[844,390,true]]){
  const p=await browser.newPage({offline:true,viewport:{width,height},isMobile:touch,hasTouch:touch});
  p.setDefaultTimeout(13000);
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
  await p.goto(url);
  const game=p.frameLocator('iframe'),tap=sel=>touch?p.tap(sel):p.click(sel);
  await p.waitForSelector('#start:enabled');
  await game.locator('#book').waitFor();
  await p.screenshot({path:'stick-'+width+'.png'});
  await tap('.trigger.B');await game.locator('#journal').waitFor({timeout:4000});
  assert.equal(await p.getAttribute('#start','aria-label'),'Fermer le carnet');
  const chapter=game.locator('#chapter');
  if(touch){
    const box=await p.locator('.axis').boundingBox();
    await p.touchscreen.tap(box.x+box.width*.89,box.y+box.height*.5);
  }else await p.keyboard.press('ArrowRight');
  assert.match(await chapter.textContent(),/^Escale 2 /);
  await p.keyboard.press('ArrowLeft');assert.match(await chapter.textContent(),/^Escale 1 /);
  await tap('.trigger.B');await game.locator('#go').waitFor();
  if(!touch){
   await p.keyboard.press('b');await game.locator('#journal').waitFor();
   await p.keyboard.press('Escape');await game.locator('#go').waitFor();
  }
  await tap('#start');await game.locator('#hud').waitFor();
  await tap('#options');await game.locator('#modal').waitFor();
  await tap('[data-pos="trois"]');await tap('#close');
  await tap('#start');await game.locator('#hud').waitFor();
  await p.screenshot({path:'stick-3d-'+width+'.png'});
  await tap('#start');await game.locator('#modal').waitFor();
  assert.deepEqual(errors,[]);
  console.log('OK',width,'carnet, retour, jeu, interruption, angle et reprise');
  await p.close();
 }
}finally{await browser.close()}
