import { chromium } from "playwright"
import { resolve,join } from "node:path"
import { pathToFileURL } from "node:url"
import { writeFileSync,mkdirSync,mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import assert from "node:assert/strict"
import { compile } from './worlds/catalog.js'
import { render } from './worlds/render.js'
const out=process.argv[2]?resolve('..',process.argv[2]):mkdtempSync(join(tmpdir(),'pocket-hud-'))
if(process.argv[2])mkdirSync(out)
console.log('HUD',out)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const issues=[]
try{
for(const id of ['village','race','swim','brawl','pulse']){
 const project={mode:'library',name:'Pocket Studio',missions:[{id}]}
 const file=join(out,id+'.html')
 writeFileSync(file,await render(compile(project)))
 for(const [w,h] of [[960,600],[320,640],[390,844],[844,390]]){
  const page=await browser.newPage({offline:true,viewport:{width:w,height:h},isMobile:w<960,hasTouch:w<960})
  page.on('pageerror',e=>issues.push(e.message))
  await page.goto(pathToFileURL(file).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.locator('#go').click({timeout:4000})
  await page.locator('#stat').waitFor({state:'visible',timeout:4500})
  const m=await page.evaluate(()=>{
   const stat=document.getElementById('stat'),b=stat.getBoundingClientRect()
   const lines=stat.offsetHeight/parseFloat(getComputedStyle(stat).lineHeight)
   const top=document.querySelector('#top').getBoundingClientRect()
   const pause=document.querySelector('#pause').getBoundingClientRect()
   return {message:stat.textContent,lines:Math.round(lines),inside:top.x>=-1&&b.right<=innerWidth+1&&pause.right<=innerWidth+1&&top.y>=-1,clipped:stat.scrollWidth>stat.offsetWidth+1}
  })
  console.log(id,w,JSON.stringify(m))
  if(m.clipped||!m.inside||m.lines!==1)issues.push([id,w,m])
  if(id==='village'||m.lines!==1)await page.screenshot({path:join(out,id+'-'+w+'.png')})
  await page.close()
 }
}
}finally{await browser.close()}
assert.deepEqual(issues,[])
