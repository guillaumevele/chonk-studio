import {chromium} from 'playwright'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {shell} from './console/shell.js'
import {compile} from './worlds/catalog.js'
import {render} from './worlds/render.js'

// Exercise actual cartridge switches, not just the finish picker on the first game.
const ids=['race','swim','pulse','watch','village','soar']
const file=join(mkdtempSync(join(tmpdir(),'pocket-six-')),'six.html')
const project=compile({mode:'library',lang:'en',name:'Pocket Six',missions:ids.map(id=>({id}))})
writeFileSync(file,shell(await render(project)))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1140,height:820}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.goto(pathToFileURL(file).href)
 const game=page.frameLocator('iframe')
 await game.locator('#go:enabled').waitFor()
 const check=async(i,skin)=>{
  await game.locator('#dots[data-game="'+ids[i]+'"]').waitFor({state:'attached'})
  await page.locator('#live[data-finish="'+skin+'"]').waitFor()
  await page.locator('.plate img').evaluate(e=>e.decode())
  assert.equal(await page.locator('#finishes [aria-pressed=true]').count(),1)
 }
 const before=await page.evaluate(()=>JSON.stringify(localStorage))
 await page.locator('#library').click()
 await page.keyboard.press('ArrowLeft')
 assert.equal(await page.locator('#gameName').textContent(),project.games[5].title)
 await page.keyboard.press('b')
 await check(0,5)
 assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before)
 await page.locator('#library').click()
 await page.locator('#forward').click()
 await page.keyboard.press('a')
 await check(1,6)
 await page.locator('#library').click()
 await page.keyboard.press('ArrowLeft')
 await page.keyboard.press('Enter')
 await check(0,5)
 for(const i of ids.keys()){
  if(i)await page.keyboard.press('ArrowRight')
  await check(i,i+5)
 }
 const pick=async selector=>{
  await page.locator('#options').click()
  await page.locator(selector).click()
  await page.locator('#close').click()
 }
 await pick('[data-skin="2"]')
 await page.keyboard.press('ArrowLeft')
 await check(4,2)
 await pick('#autoFinish')
 await check(4,9)
 await page.keyboard.press('ArrowLeft')
 await check(3,8)
 // A close must not let focus consume Space and reopen the shelf.
 await page.locator('#library').click()
 await page.locator('#leave').click()
 assert.notEqual(await page.evaluate(()=>document.activeElement?.id),'library')
 assert(await page.locator('#shortcuts').isVisible())
 await page.close()
 const mobile=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 mobile.on('pageerror',e=>errors.push(String(e)))
 await mobile.goto(pathToFileURL(file).href)
 await mobile.locator('#start:enabled').waitFor()
 const box=s=>mobile.locator(s).boundingBox()
 assert((await box('iframe')).width>340)
 assert((await box('.A .key')).width>55)
 const frame=mobile.frameLocator('iframe')
 await mobile.tap('#start')
 await frame.locator('#answera').waitFor()
 await mobile.keyboard.press('ShiftLeft')
 assert(await frame.locator('#answera').isVisible())
 await mobile.tap('.A')
 await frame.locator('html[data-kart-input] #kartUse').waitFor()
 const input=()=>mobile.evaluate(()=>{
  const g=window.pocketPads([])[0]
  return [g.axes[0],g.buttons[0].pressed,g.buttons[1].pressed]
 })
 const session=await mobile.context().newCDPSession(mobile)
 const point=async(selector,id,fraction=.5)=>{
  const {x,y,width,height}=await box(selector)
  return {x:x+width*fraction,y:y+height*.5,id}
 }
 const points=[]
 for(const finger of [await point('.axis',1,.84),await point('.A .key',2),await point('.B .key',3)]){
  points.push(finger)
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
 }
 const [turn,a,b]=await input()
 assert(turn>.4&&a&&b)
 await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
 assert.deepEqual(await input(),[0,false,false])
 await mobile.setViewportSize({width:844,height:390})
 await mobile.locator('body.wide').waitFor()
 assert((await box('iframe')).width>500)
 await mobile.keyboard.down('Space')
 await mobile.keyboard.down('ShiftRight')
 assert.deepEqual(await input(),[0,true,true])
 await mobile.keyboard.up('ShiftRight')
 await mobile.keyboard.up('Space')
 assert.deepEqual(await input(),[0,false,false])
 await mobile.close()
 console.log('Keyboard focus, portrait, three touches, cancel, rotation and key chords OK')
 assert.deepEqual(errors,[])
 console.log('Six themed faceplates, manual override and return to automatic matching OK')
}finally{await browser.close()}
