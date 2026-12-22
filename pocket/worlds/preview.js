// Preview a single recipe on the local machine. Never navigate to an author-supplied URL.
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {render} from './render.js';
import {makeParry} from './parry.js';
import {variants} from './prove.js';
export async function inspectWorld(config,index,trait,scene='walk',stage,art){
  if(!config.games[index])throw Error('No mission with this number.');
  const possible=variants(config,index);
  if(trait&&!possible.includes(trait))throw Error('This ability cannot be reached in this chapter.');
  const c={...config.games[index],trait:trait||possible[0],routes:[]};
  if(scene!=='walk'&&scene!=='action'&&!c.saga)throw Error('This scene needs an RPG.');
  if(scene==='bench'&&!c.saga?.workbench)throw Error('Turn on workbench for this preview.');
  if(stage!=null&&scene!=='sprites')throw Error('stage is only for sprites.');
  const sprites=scene==='sprites',effects=scene==='spells';
  if(art&&(scene==='parry'||sprites||effects))throw Error('art applies to in-game scenes, not to sprite sheets.');
  const html=scene==='parry'||sprites||effects?null:await render({name:config.name,mode:'library',lang:config.lang,games:[c]},{art});
  const options={headless:true,chromiumSandbox:process.platform==='darwin',args:scene==='action'?['--mute-audio','--use-angle=swiftshader']:sprites?['--mute-audio','--disable-accelerated-2d-canvas','--use-angle=swiftshader','--enable-unsafe-swiftshader']:scene==='parry'||effects?['--mute-audio','--disable-accelerated-2d-canvas']:['--mute-audio']};
  const browser=await chromium.launch({...options,channel:'chrome'}).catch(()=>chromium.launch(options));
  try{
    const page=await browser.newPage({viewport:{width:960,height:600},serviceWorkers:'block',reducedMotion:scene==='gestures'?'reduce':'no-preference'});
    const errors=[];
    page.setDefaultTimeout(7500);
    page.on('pageerror',e=>errors.push(e.message));
    if(effects){
      await page.context().setOffline(true);
      const bundle=await build({entryPoints:[fileURLToPath(new URL('./effects-sheet.js',import.meta.url))],platform:'browser',format:'iife',globalName:'PocketFX',bundle:true,write:false,minify:true});
      await page.addScriptTag({content:bundle.outputFiles[0].text});
      const {atlas,data}=await page.evaluate(accent=>PocketFX.paintEffects(accent),c.accent);
      if(errors.length)throw Error(errors.join(' ').slice(0,350));
      return {content:[{type:'text',text:JSON.stringify(atlas)},{type:'image',mimeType:'image/png',data}]};
    }
    if(sprites){
      await page.context().setOffline(true);
      const bundle=await build({entryPoints:[fileURLToPath(new URL('./sprites.js',import.meta.url))],platform:'browser',format:'iife',globalName:'PocketFrames',bundle:true,write:false,minify:true});
      await page.addScriptTag({content:bundle.outputFiles[0].text});
      const {kind,color,gear,hero}=c;
      const medal=config.mode==='campaign'&&index>0?c.trait:null;
      const {atlas,data}=await page.evaluate(opts=>PocketFrames.paint(opts),{kind,color,gear,hero,medal,stage:stage??0});
      if(errors.length)throw Error(errors.join(' ').slice(0,350));
      return {content:[{type:'text',text:JSON.stringify(atlas)},{type:'image',mimeType:'image/png',data}]};
    }
    if(scene==='parry'){
      await page.context().setOffline(true);
      const chart=await page.evaluateHandle(makeParry,c.accent);
      const {atlas,data}=await chart.evaluate(({canvas,atlas})=>{
        const ctx=canvas.getContext('2d'),frame=atlas.frames[atlas.impactFrame];
        if(ctx.isContextLost?.()||!ctx.getImageData(frame.x+atlas.pivot.x,frame.y+atlas.pivot.y,1,1).data[3])
          throw Error('The parry preview is unavailable. Run the render again.');
        return {atlas,data:canvas.toDataURL('image/png').split(',')[1]};
      });
      await chart.dispose();
      return {content:[{type:'text',text:JSON.stringify(atlas)},{type:'image',mimeType:'image/png',data}]};
    }
    await page.route('**/*',route=>route.request().url()==='https://pocket.invalid/'?route.fulfill({contentType:'text/html; charset=utf-8',body:html}):route.abort());
    if(scene==='action'){
      const {actionPreview}=await import('./action-preview.js');
      return await actionPreview(page,c,errors,art);
    }
    await page.goto('https://pocket.invalid/');
    await page.evaluate(()=>document.fonts.ready);
    const image=async()=>({type:'image',mimeType:'image/jpeg',data:(await page.screenshot({type:'jpeg',quality:90})).toString('base64')});
    await page.waitForFunction(()=>document.querySelector('#title').textContent&&!document.querySelector('#go').disabled);
    const cover=await image();
    if(scene==='gestures'){
      const frames=[cover];
      for(const pose of ['walk','guard','glad']){
        await page.locator('#gesture').click();
        await page.locator('#gesture[data-pose="'+pose+'"]').waitFor();
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
        frames.push(await image());
      }
      if(errors.length)throw Error(errors.join(' ').slice(0,350));
      return {content:[{type:'text',text:JSON.stringify({title:c.title,hero:c.hero,trait:c.trait,scene,poses:['Repos','Marche','Garde','Joie']})},...frames]};
    }
    await page.locator('#go').click();
    await page.locator('#hud').waitFor({state:'visible'});
    const hit=id=>page.locator('#'+id).click(),wait=id=>page.locator('#'+id).waitFor({state:'visible'});
    if(scene==='talk'){await hit('npc0');await wait('sayA')}
    if(scene==='bag'){await hit('journal');await wait('pouch')}
    if(scene==='bench'||scene==='duel'){
      for(const [i,f] of c.saga.friends.entries()){
        await hit('npc'+i);await wait('sayA');await hit(f.helpButton==='B'?'sayB':'sayA');await wait('gain');await hit('sayA');
      }
      await hit('npc2');await wait('sayA');await hit('sayA');
      if(c.saga.workbench&&scene==='duel'){
        await wait('bench');
        const {board,roll,steer}=await import('./marble.js');
        const p=board(c.seed),moves=[];
        for(let i=0;i<1200&&!p.done;i++){
          const u=steer(p);roll(p,u);moves.push([u.x,-u.y]);
        }
        await page.evaluate(axes=>void Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>axes.length?[{id:'USB',axes:axes.shift(),buttons:[]}]:[]}),moves);
      }
      await wait(scene==='bench'?'bench':'fight');
    }
    const play=await image();
    if(errors.length)throw Error(errors.join(' ').slice(0,350));
    return {content:[{type:'text',text:JSON.stringify({title:c.title,trait:c.trait,scene,preview:'Isolated preview of the mission. Check that the scenery and the instructions are readable.'})},cover,play]};
  }finally{await browser.close()}
}
