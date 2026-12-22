import {chromium} from 'playwright'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {shell} from './console/shell.js'
import {render} from './worlds/render.js'
import {compile} from './worlds/catalog.js'
import assert from 'node:assert/strict'
const dir=process.argv[2]?resolve(process.argv[2]):mkdtempSync(join(tmpdir(),'pocket-finitions-'))
if(process.argv[2])mkdirSync(dir)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const file=join(dir,'console.html')
 writeFileSync(file,shell(await render(compile({mode:'library',name:'Pocket Studio',missions:[{id:'race'}]}))))
 for(const [w,h,touch] of [[844,390,true],[320,640,true],[390,844,true],[1240,780,false]]){
  const page=await browser.newPage({offline:true,viewport:{width:w,height:h},isMobile:touch,hasTouch:touch}),errors=[]
  page.setDefaultTimeout(9000)
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
  await page.goto(pathToFileURL(file).href)
  const tap=sel=>touch?page.tap(sel):page.click(sel)
  await page.locator('#start:enabled').waitFor()
  await page.locator('.plate img').evaluate(e=>e.decode())
  await page.screenshot({path:join(dir,w+'-base.png')})
  // The D-pad is fitted by default. Both controls sit on the same centre.
  assert.equal(await page.locator('.unit.digital .cross').isVisible(),true)
  for(const mode of ['digital','analog','digital']){
  if(!await page.locator('[data-mode="'+mode+'"][aria-pressed=true]').count()){
   await tap('#options');await tap('[data-mode="'+mode+'"]');await tap('#close')
  }
  const pixelAudit=await page.evaluate(part=>{
   const box=sel=>document.querySelector(sel).getBoundingClientRect()
   const frame=box('.screen'),picture=box('iframe'),well=box(part),face=box('.plate')
   return {gutter:Math.abs(frame.width-picture.width),heightGap:Math.abs(frame.height-picture.height),
     // The portrait grip places the control below the display instead of beside it.
     delta:document.body.classList.contains('grip')
       ?Math.max(Math.abs(well.top-frame.bottom-face.bottom+well.bottom),
          Math.abs(frame.left-face.left-face.right+frame.right),
          well.top<=frame.bottom||well.bottom>=face.bottom||well.left<=face.left||well.right>frame.left+frame.width/2?Infinity:0)
       :Math.abs(well.left-face.left-frame.left+well.right)}
  },mode==='digital'?'.cross':'.well')
  console.log(w,mode,pixelAudit)
  assert(pixelAudit.gutter<.5&&pixelAudit.heightGap<.5&&pixelAudit.delta<.65,'Display or '+mode+' control is off centre')
  }
  const inspectDisplay=async()=>{
   const gap=await page.frameLocator('iframe').locator('#screen').evaluate(e=>{
    const r=e.getBoundingClientRect()
    return [r.left,r.top,innerWidth-r.right,innerHeight-r.bottom]
   })
   console.log(w,'game to glass',gap)
   assert(gap.every(n=>Math.abs(n)<.5),'Game does not fill the display')
  }
  await inspectDisplay()
  const frames=[]
  assert.equal(await page.locator('#finishes [data-skin]').count(),11)
  assert.equal(await page.locator('#live').getAttribute('data-finish'),'5')
  assert.equal(await page.locator('#autoFinish').getAttribute('aria-pressed'),'true')
  for(const [i,pos] of ['face','trois','profil','face','face','face','face','face','face','face','face'].entries()){
   await tap('#options')
   await tap('[data-skin="'+i+'"]')
   await tap('[data-pos="'+pos+'"]')
   if(i===2)await tap('[data-mode="digital"]')
   if(i===3)await tap('[data-mode="analog"]')
   assert.equal(await page.locator('#finishes [aria-pressed=true]').count(),1)
   if(i===0)await page.screenshot({path:join(dir,w+'-panel.png')})
   assert(await page.locator('#panel').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
   await tap('#close')
   await page.locator('.plate img').evaluate(e=>e.decode())
   const geom=await page.evaluate(()=>{
    const r=sel=>document.querySelector(sel).getBoundingClientRect()
    const keys=['.axis','.trigger.A','.trigger.B']
    return [document.querySelector('.plate img').naturalWidth,...keys.map(sel=>{const b=r(sel);const x=b.x+b.width*.5,y=b.y+b.height*.5;return document.elementFromPoint(x,y)?.closest(sel)!=null})]
   })
   assert(geom[0]&&geom.slice(1).every(Boolean),JSON.stringify({w,i,geom}))
   frames.push(await page.locator('.plate img').getAttribute('src'))
   if(w===844||w===1240)await page.screenshot({path:join(dir,w+'-'+i+'.png')})
  }
  assert.equal(new Set(frames).size,11)
  await tap('#options');await tap('#autoFinish');await tap('#close')
  assert.equal(await page.locator('#live').getAttribute('data-finish'),'5')
  await tap('#start');await page.frameLocator('iframe').locator('#hud').waitFor()
  await inspectDisplay()
  await tap('#options');await tap('[data-skin="1"]');await tap('#close')
  await page.frameLocator('iframe').locator('#modal').waitFor()
  await tap('#start');await page.frameLocator('iframe').locator('#hud').waitFor()
  assert.deepEqual(errors,[])
  console.log(w,h,'11 skins, automatic finish, 3 angles, 2 controls, hit testing, pause, recovery: OK')
  await page.close()
 }
}finally{await browser.close()}
