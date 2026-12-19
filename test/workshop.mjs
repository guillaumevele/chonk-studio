import {chromium} from 'playwright'
import {readFileSync,mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {design,prepare} from '../studio/design.js'
import {run} from '../studio/robot.js'
const [file='START.html',out=mkdtempSync(join(tmpdir(),'chonk-ui-'))]=process.argv.slice(2)
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu','--use-angle=metal']})
try{
 const ctx=await b.newContext({locale:'fr',offline:true,viewport:{width:1180,height:800}})
 const errs=[],requests=[]
 ctx.on('page',p=>p.on('pageerror',e=>{errs.push(e.message);console.log(e.message)}))
 ctx.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 const p=await ctx.newPage();p.setDefaultTimeout(15000)
 await p.goto(pathToFileURL(file).href)
 console.log(await p.locator('#test').textContent())
 await p.screenshot({path:out+'/atelier.png'})
 assert.match(await p.locator('#test').textContent(),/arrivé/)
 await p.fill('#title','Feux & brumes')
 await p.selectOption('#weapon','blade');await p.selectOption('#shell','noire');await p.selectOption('#level','2');await p.selectOption('#sky','night')
 for(const [id,file] of [['json','mod.json'],['html','jeu.html']]){
  const download=p.waitForEvent('download');await p.click('#'+id);await (await download).saveAs(out+'/'+file)
 }
 const input=design.parse(JSON.parse(readFileSync(out+'/mod.json'))),{game}=prepare(input)
 assert.equal(input.worlds[2].sky,'night');assert.equal(input.weapon.kind,'blade');assert.equal(input.skin.shell,'noire')
 assert.equal(run(game).report.won,true)
 const page=ctx.waitForEvent('page',{timeout:15000})
 await p.click('#play');const pop=await page
 for(const target of [pop,await ctx.newPage()]){
  if(target!==pop)await target.goto(pathToFileURL(out+'/jeu.html').href+'#flat')
  await target.waitForFunction(()=>window.consoleGame,null,{timeout:45000})
  const result=await target.evaluate(()=>[document.title,consoleGame.etat().moteur,consoleGame.etat().coque,document.querySelector('#strike').textContent])
  console.log(result);assert.equal(result[0],input.title);assert.equal(result[2],'noire');assert.match(result[3],/Lame/)
  await target.keyboard.press('Enter');await target.keyboard.press('c')
  await target.waitForFunction(()=>consoleGame.etat().jeu.attacks===1)
  await target.close()
 }
 await p.setViewportSize({width:390,height:844});await p.selectOption('#weapon','none')
 await p.screenshot({path:out+'/mobile.png',fullPage:true})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errs,[]);assert.deepEqual(requests,[])
 console.log('Offline play, JSON, HTML, new tab, flat mode and responsive layout OK')
}finally{await b.close()}
