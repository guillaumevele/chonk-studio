import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync as read} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {compile,courseKey} from './worlds/catalog.js'
import {saveKey} from './worlds/render.js'
import {compose} from './worlds/compose.js'
import {pilot} from './worlds/prove.js'
const dir=mkdtempSync(join(tmpdir(),'watch-kit-'))
const project=rules=>({mode:'studio',lang:'en',projectId:'watch-0314',games:[{id:'watch',...(rules?{rules}:{})}]})
const config=rules=>compile(compose(project(rules)))
const normal=config(),classic=config({horde:2,arsenal:'classic',station:'platform'})
assert.equal(courseKey(normal.games[0]),courseKey(classic.games[0]))
assert(!normal.games[0].rules)
assert.throws(()=>config({arsenal:'bad'}))
assert.throws(()=>config({station:'bad'}))
assert.throws(()=>config({survival:'true'}))
assert.equal(courseKey(normal.games[0]),courseKey(config({survival:false}).games[0]))
assert.throws(()=>compile(compose({...project(),games:[{id:'race',rules:{station:'hall'}}]})))
const keys=new Set()
for(const arsenal of ['classic','ladder','precision','rapid','scatter'])for(const station of ['platform','hall'])for(const survival of [false,true]){
 const c=config({arsenal,station,...(survival?{survival}: {})})
 keys.add(saveKey(c))
 for(const peace of [true,false]){
  const r=await pilot(c.games[0],{peace})
  assert(r.won&&r.restored,JSON.stringify([arsenal,station,survival,peace,r]))
 }
}
assert.equal(keys.size,20)
console.log('20 combinations, 40 runs verified')
const client=new Client({name:'arsenal-check',version:'1'})
const call=async(name,args)=>{
 const r=await client.callTool({name,arguments:args})
 assert(!r.isError,r.content[0].text.slice(0,200))
 return JSON.parse(r.content[0].text)
}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:join(dir,'mcp')}}))
 const {draft}=await call('world_create',{project:project({arsenal:'ladder'})})
 const rev=await call('world_revise',{draft,remix:{rules:{station:'hall',survival:true}}})
 for(const [d,expected] of [[draft,{arsenal:'ladder'}],[rev.draft,{arsenal:'ladder',station:'hall',survival:true}]]){
  const r=await call('world_export',{draft:d})
  assert(r.report.passed)
  assert.deepEqual(JSON.parse(read(r.project,'utf8')).missions[0].rules,expected)
 }
 console.log('MCP create, revise, export, original retained')
}finally{await client.close()}
if(process.argv.includes('--browser')){
execFileSync(process.execPath,['atelier-v.mjs',dir])
const options={headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']}
const browser=await chromium.launch({...options,channel:'chrome'}).catch(()=>chromium.launch(options))
try{
 for(const lang of ['fr','en']){
  const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:lang==='fr'?320:1140,height:840}})
  p.setDefaultTimeout(15000)
  const errors=[]
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(join(dir,'Pocket-Studio.html')).href+'?lang='+lang)
  await p.selectOption('#language',lang)
  const save=async()=>{
   const [file]=await Promise.all([p.waitForEvent('download'),p.click('#recipe')])
   return JSON.parse(read(await file.path(),'utf8'))
  }
  const load=async obj=>{
   await p.click('#saves')
   await p.setInputFiles('#upload',{name:'watch.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))})
   await p.locator('#library').waitFor({state:'hidden'})
  }
  const game=id=>p.click('#gallery [data-id="'+id+'"]')
  await game('watch')
  const baseline=await save()
  // A new cartridge starts with its secret. Older recipes, without one, are checked below.
  assert.deepEqual(baseline.missions[0].rules,{horde:2,secret:'on'})
  assert.equal(await p.locator('#arsenal option:checked').innerText(),lang==='en'?'Carbine':'Carabine')
  await p.selectOption('#arsenal','ladder')
  await p.selectOption('#station','hall')
  await p.selectOption('#survival','on')
  assert.equal(await p.locator('#survival option:checked').innerText(),lang==='en'?'One life':'Une seule vie')
  await p.waitForFunction(()=>document.querySelector('#preview').srcdoc.includes('"survival":true'))
  assert.match(await p.locator('#guide').innerText(),lang==='en'?/ticket hall/:/billetterie/)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const modified=await save()
  assert.deepEqual(modified.missions[0].rules,{horde:2,arsenal:'ladder',station:'hall',survival:true,secret:'on'})
  await game('race')
  assert(await p.isHidden('#watchSettings'))
  await game('watch')
  assert.deepEqual(await save(),modified)
  await load(baseline)
  assert.deepEqual(await save(),baseline)
  await load(modified)
  assert.deepEqual(await save(),modified)
  await p.locator('#watchSettings').screenshot({path:join(dir,lang+'.png')})
  const noRules=structuredClone(baseline)
  delete noRules.missions[0].rules
  await load(noRules)
  assert.deepEqual(await save(),noRules)
  const disabled=structuredClone(baseline)
  disabled.missions[0].rules={horde:2,survival:false}
  await load(disabled)
  assert.deepEqual(await save(),disabled)
  assert.deepEqual(errors,[])
  console.log(lang,'studio controls, pilot, draft, reload, legacy rules OK',dir)
  await p.close()
 }
}finally{await browser.close()}

}
