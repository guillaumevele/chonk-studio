import {pilot} from './prove.js';
import * as race from './race.js';
import {pitting} from './pit.js';

// Only this isolated preview page receives the clock and a virtual controller.
// The cartridge still renders through its own scene, camera, shaders and HUD.
function controller(pressed){
  let queue=[],now=1000,feed=[],cursor=0;
  // Advance every simulation and camera update but rasterise only sampled
  // frames. The optional print pass uses its own multisample target.
  let capture=true;
  const gl=WebGL2RenderingContext.prototype;
  for(const name of ['clear','blitFramebuffer','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
    const submit=gl[name];
    gl[name]=function(...args){
      // Frames nobody looks at draw nothing, shadow maps included.
      if(capture)return submit.apply(this,args);
    };
  }
  window.requestAnimationFrame=callback=>queue.push(callback);
  Object.defineProperty(navigator,'getGamepads',{value:()=>{
    const u=feed[cursor++]||{};
    return [{id:'Pocket Studio Virtual',axes:[u.x||0,-u.y||0],
      buttons:{0:{pressed:!!u.a},1:{pressed:!!u.b},5:{pressed:!!u.loop}}}];
  }});
  window.playBatch=inputs=>{
    feed=inputs;cursor=0;
    let left=inputs.length;
    do{
      const amount=Math.min(left,10);
      left-=amount;now+=amount*1000/60;capture=left===0;
      const callbacks=queue;queue=[];
      for(const draw of callbacks)draw(now);
    }while(left);
    if(cursor!==inputs.length)throw Error('The input replay stopped early.');
    return {
      stage:document.querySelectorAll('#ticks .on').length,
      task:document.querySelector('#task').textContent,
      playing:!document.querySelector('#hud').hidden
    };
  };
}

export async function actionPreview(page,c,errors,art){
  const run=await pilot(c,{record:true});
  if(!run.won||!run.restored||run.stages.length!==3)
    throw Error('No action preview for '+c.id+': the test driver did not finish.');
  await page.addInitScript(controller,art==='print');
  await page.goto('https://pocket.invalid/');
  await page.evaluate(async()=>{await document.fonts.ready;window.playBatch([])});
  if(errors.length||!await page.locator('#go').isEnabled())
    throw Error('Could not start '+c.id+'. '+errors.join(' ').slice(0,200));
  await page.locator('#go').evaluate(button=>button.click());
  const controls=run.frames.slice();
  // The race clock starts on the garage choice. Its final tick already drives.
  const countdown=c.id==='race'?179:0;
  if(countdown){
    // With a pit crew, the lights wait for the last job in the garage.
    const s=race.create(c);let start=0;
    do race.step(s,run.frames[start++],c);while(s.dialog||pitting(s));
    controls.splice(start,0,...Array(countdown).fill({}));
  }
  const frames=[],images=[];
  let at=0;
  for(const [i,end] of run.stages.entries()){
    const start=run.stages[i-1]||0;
    const step=start+Math.floor((end-start)/2);
    const tick=countdown+step;
    const view=await page.evaluate(keys=>window.playBatch(keys),controls.slice(at,tick));
    if(!view.playing||view.stage!==i+1||!view.task)
      throw Error('The action preview for '+c.id+' went out of sync at stage '+(i+1)+'.');
    const data=await page.screenshot({type:'jpeg',quality:90});
    if(errors.length)throw Error(errors.join(' ').slice(0,350));
    images.push({type:'image',mimeType:'image/jpeg',data:data.toString('base64')});
    frames.push({stage:i+1,step,tick,task:view.task});
    at=tick;
  }
  const meta={id:c.id,title:c.title,trait:c.trait,scene:'action',frames};
  return {content:[{type:'text',text:JSON.stringify(meta)},...images]};
}
