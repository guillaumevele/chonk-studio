import {duel} from './console/duel.js'
import {compile} from './worlds/catalog.js'
import {render} from './worlds/render.js'
import {chromium} from 'playwright'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {mkdtempSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,dirname,basename} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const out=process.argv[2]?resolve(process.argv[2]):mkdtempSync(join(tmpdir(),'duel-'))
mkdirSync(out,{recursive:true})
const project=(lang,id='race')=>({lang,name:'Grand Prix',mode:'library',missions:[{id}]})
assert.throws(()=>duel('<html>'))
const nonRace=await render(compile(project('en','swim')))
assert.throws(()=>duel(nonRace),/Duel/)
const cwd=dirname(fileURLToPath(import.meta.url))
const root=mkdtempSync(join(out,'mcp-'))
const client=new Client({name:'pocket-duel',version:'1'})
async function call(name,args){
 const result=await client.callTool({name,arguments:args},undefined,{timeout:120000})
 const text=result.content[0]?.text||''
 if(result.isError)throw Error(name+' '+text.slice(0,500))
 return JSON.parse(text)
}
async function exportDuel(recipe){
 const {draft}=await call('world_create',{project:recipe})
 return call('world_export',{draft,duel:true})
}
const paths={}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[join(cwd,'src','univers.js')],cwd,env:{CHONK_OUTPUT:root}}))
 const schema=(await client.listTools()).tools.find(tool=>tool.name==='world_export').inputSchema
 assert.equal(schema.properties.duel.type,'boolean')
 assert(!schema.required?.includes('duel'))
 await assert.rejects(exportDuel(project('en','swim')),/world_export .*duel demande une seule course en mode library/i)
 assert.deepEqual(readdirSync(root),[])
 console.log('MCP world_export duel:true · swim refusé sans écriture')
 for(const lang of ['fr','en']){
   const receipt=await exportDuel(project(lang))
   assert(receipt.report.passed)
   assert.equal(basename(receipt.duel),'duel.html')
   assert.notEqual(receipt.duel,receipt.page)
   paths[lang]=receipt.duel
   console.log(lang,'MCP world_export duel:true',receipt.duel)
 }
}finally{await client.close()}
const options={headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
const browser=await chromium.launch({...options,channel:'chrome'}).catch(()=>chromium.launch(options))
try{
for(const lang of ['fr','en']){
 const path=paths[lang]
 const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1366,height:768}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(String(e))})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await page.addInitScript(()=>{
   if(top!==window){
     // Rasterize the sampled frames only, but process every simulation tick.
     const gl=WebGL2RenderingContext.prototype
     for(const method of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced','clear']){
       const draw=gl[method]
       gl[method]=function(...args){if(!parent.fast)return draw.apply(this,args)}
     }
     return
   }
   let now=1000,queue=[]
   window.pending=()=>queue.length
   Object.defineProperty(performance,'now',{value:()=>now})
   window.requestAnimationFrame=f=>queue.push(f)
   window.step=n=>{
     for(let i=0;i<n;i++){
       window.fast=i<n-1
       now+=100
       const fns=queue;queue=[]
       fns.forEach(fn=>fn(now))
     }
   }
 })
 await page.goto(pathToFileURL(path).href)
 await page.waitForFunction(()=>document.body.dataset.phase!=='loading',null,{polling:100,timeout:9000})
 const state=()=>page.evaluate(()=>document.body.dataset.phase)
 const click=id=>page.locator('#'+id).evaluate(b=>b.click())
 const tick=n=>page.evaluate(n=>step(n),n)
 const read=id=>page.evaluate(id=>[...document.querySelectorAll('iframe')].map(f=>f.contentDocument.getElementById(id)?.textContent),id)
 const shot=id=>page.screenshot({path:join(out,lang+'-'+id+'.png')})
 assert.equal(await state(),'ready',JSON.stringify(errors))
 assert.equal(await page.evaluate(()=>document.documentElement.lang),lang)
 await shot('ready')
 await page.evaluate(()=>{
   localStorage.setItem('test','solo')
   for(let i=0;i<2;i++)frames[i].localStorage.setItem('test',String(i))
 })
 await click('go')
 await tick(8)
 assert.deepEqual(await read('kartCount'),['3','3'])
 await page.keyboard.down('KeyW')
 await tick(40)
 const speed=async()=> (await read('stat')).map(v=>Number(v.match(/(\d+) km\/h/)[1]))
 console.log(lang,await read('stat'))
 const first=await speed()
 assert(first[0]>0&&first[1]===0)
 await page.keyboard.down('ArrowUp')
 await tick(10)
 await shot('drive')
 assert((await speed()).every(v=>v>0))
 await page.keyboard.up('KeyW')
 await page.keyboard.up('ArrowUp')
 await page.keyboard.down('KeyL')
 await tick(1)
 assert.deepEqual(await page.evaluate(()=>[0,1].map(i=>frames[i].document.getElementById('kartRear').getAttribute('aria-pressed'))),['false','true'])
 await page.keyboard.up('KeyL')
 await page.keyboard.press('p')
 assert.equal(await state(),'pause')
 const before=await read('stat')
 await tick(12)
 assert.deepEqual(await read('stat'),before)
 await click('layout')
 assert(await page.locator('#grid').evaluate(g=>g.classList.contains('stack')))
 await click('go')
 await tick(6)
 assert.equal(await state(),'run')
 await page.keyboard.press('p')
 await page.keyboard.press('p')
 await tick(1)
 assert.equal(await page.evaluate(()=>pending()),1)
 await shot('stack')
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
 assert.equal(await state(),'pause')
 await click('layout')
 await click('reset')
 await tick(1)
 assert.deepEqual(await read('kartCount'),['3','3'])
 await page.keyboard.down('ArrowUp')
 await tick(48)
 const second=await speed()
 assert(second[0]===0&&second[1]>0)
 await page.keyboard.down('KeyW')
 await tick(2200)
 await page.keyboard.up('KeyW')
 await page.keyboard.up('ArrowUp')
 await shot('finish')
 console.log(lang,await state(),await read('stat'),await page.locator('#status').textContent())
 assert.equal(await state(),'done')
 assert.deepEqual(await page.evaluate(()=>[0,1].map(i=>document.getElementById('state'+i).textContent)),['02','01'])
 await click('go');await tick(1)
 assert.deepEqual(await read('kartCount'),['3','3'])
 assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('test'),frames[0].localStorage.getItem('test'),frames[1].localStorage.getItem('test')]),['solo','0','1'])
 assert.deepEqual(errors,[])
 await page.close()
}
}finally{await browser.close()}
