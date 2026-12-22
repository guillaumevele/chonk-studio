import {form,submit} from './quick.mjs'
import {chromium} from 'playwright'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const out=mkdtempSync(join(tmpdir(),'pocket-quick-')),errors=[]
try{
 for(const [id,title,w,locale] of [['race','Coastline Rush',720,'en-US'],['brawl','À minuit',320,'fr-FR'],['village','Après la pluie',390,'fr-FR'],['swim','The Reef',844,'en-US']]){
  const page=await browser.newPage({offline:true,locale,viewport:{width:w,height:w===720?540:w===844?390:750},deviceScaleFactor:w===720?2:1,isMobile:w!==720,hasTouch:w!==720})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.goto(form)
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await page.locator('[value='+id+']').check()
  assert(await page.locator('button').evaluate(btn=>btn.getBoundingClientRect().bottom<=innerHeight))
  assert(await page.locator('input:checked').evaluate(e=>getComputedStyle(e).webkitTapHighlightColor==='rgba(0, 0, 0, 0)'))
  const active=page.locator('#types :checked+span')
  assert.equal(await active.count(),1)
  const paint=await active.evaluate(node=>{
   const css=getComputedStyle(node)
   return [css.backgroundColor,css.color,css.backgroundImage]
  })
  assert.deepEqual(paint,['rgb(24, 45, 57)','rgb(255, 250, 232)','none'],id+' selected cartridge: '+paint.join(' / '))
  assert.equal(await active.evaluate(node=>node.scrollWidth<=node.clientWidth),true)
  assert.equal(await page.evaluate(()=>document.fonts.check('700 16px DM')),true)
  await page.fill('#title','<invalid>')
  await page.click('button')
  assert.equal(await page.evaluate(()=>!!window.recipe),false)
  await page.fill('#title','')
  for(let n=0;n<=title.length;n++){
   await page.fill('#title',title.slice(0,n))
   if(id==='race'&&process.argv[2])await page.screenshot({path:join(process.argv[2],n+'.png'),caret:'initial'})
  }
  const pos=await page.locator('button').boundingBox()
  await page.click('button')
  assert(await page.locator('button').isDisabled())
  const result=await submit(page,out)
  const game=JSON.parse(readFileSync(result.project)).missions[0]
  assert.equal(game.id,id);assert.equal(game.title,title)
  assert(result.report.runs.length>=2&&result.report.runs.every(r=>r.won&&r.restored))
  await page.locator('#start:enabled').waitFor()
  await page.locator('#start').click()
  await page.frameLocator('iframe').locator('#hud').waitFor()
  const project=JSON.parse(readFileSync(result.project))
  await page.goto(new URL('./Pocket-Studio.html',import.meta.url).href)
  await page.frameLocator('#preview').locator('#go:enabled').waitFor()
  await page.click('#saves')
  await page.setInputFiles('#upload',result.project)
  await page.waitForFunction(()=>!document.querySelector('#library').open||document.querySelector('#importNote.error'))
  assert(!await page.locator('#library').isVisible(),'Import '+id+' refusé')
  const [file]=await Promise.all([page.waitForEvent('download'),page.click('#recipe')])
  assert.deepEqual(JSON.parse(readFileSync(await file.path())),project)
  console.log(id,title,w,result.report.runs.length,'routes',pos)
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
