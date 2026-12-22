import {chromium} from 'playwright'
import {compile} from './worlds/catalog.js'
import {render} from './worlds/render.js'
import {writeFileSync,mkdtempSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'podium-look-'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
for(const lang of ['fr','en']){
 const file=join(dir,lang+'.html')
 writeFileSync(file,await render(compile({mode:'library',lang,name:'Kart',missions:[{id:'race'}]})))
 const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:320,height:640},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(pathToFileURL(file).href)
 await p.locator('#go').tap()
 await p.locator('#answera').tap()
 await p.locator('html[data-kart-input] #kartUse').waitFor()
 const cd=await p.context().newCDPSession(p)
 for(const [width,height] of [[320,640],[390,844],[844,390]]){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const rear=p.locator('#kartRear')
  const box=await rear.boundingBox()
  assert.equal(await rear.locator('span').textContent(),lang==='fr'?'Vue arrière':'Look back')
  assert.equal(await rear.locator('span').getAttribute('data-hold'),lang==='fr'?'Maintenir':'Hold')
  const x=box.x+box.width/2,y=box.y+box.height/2
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  await p.locator('#kartRear[aria-pressed=true]').waitFor()
  assert(await p.locator('#kartAlert').isHidden())
  const check=await p.evaluate(()=>{
   const el=id=>document.getElementById(id)
   const box=id=>el(id).getBoundingClientRect()
   const rear=box('kartRear')
   const overlap=['kartUse','kartMap','kartAlert','pause','stat','a','b'].filter(id=>{
     const b=box(id)
     return b.width&&b.height&&b.right>rear.left&&b.left<rear.right&&b.bottom>rear.top&&b.top<rear.bottom
   })
   return {overlap,inside:rear.right<=innerWidth+.5&&rear.bottom<=innerHeight+.5&&rear.top>=0,visible:el('kartRear').querySelector('span').offsetWidth>0}
  })
  console.log(lang,width,check)
  await p.screenshot({path:join(dir,lang+'-'+width+'.png')})
  assert.deepEqual(check,{overlap:[],inside:true,visible:true})
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await p.locator('#kartRear[aria-pressed=false]').waitFor()
 }
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{console.log(dir);await browser.close()}
