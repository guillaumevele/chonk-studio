import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync, mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'

const entry=fileURLToPath(new URL('../src/index.js',import.meta.url))
const output=mkdtempSync(join(tmpdir(),'chonk-director-'))
async function session(fn){
 const c=new Client({name:'generic-stdio',version:'1'})
 try{
  await c.connect(new StdioClientTransport({command:process.execPath,args:[entry],env:{CHONK_OUTPUT:output}}))
  assert.match(c.getInstructions(),/start/)
  const call=async(name,args,bad=false)=>{
   const r=await c.callTool({name,arguments:args})
   const data=r.content[0].text
   assert.equal(Boolean(r.isError),bad,data.slice(0,200))
   return bad?data:JSON.parse(data)
  }
  return await fn(call)
 }finally{await c.close()}
}
test('tools alone take a reference to a distinct offline cartridge across sessions',async()=>{
 const saved=await session(async call=>{
  const begin=await call('start',{idea:'Un phare',mode:'studio',reference:2})
  assert.equal(begin.referenceOnly,true)
  const original=begin.studio
  const edit=fields=>call('validate_creation',{edit:{draft:begin.draft,...fields}})
  const one=await edit({world:{number:1,name:'La digue'},skin:{pattern:'plain'}})
  assert.notEqual(one.draft,begin.draft)
  assert.equal(one.studio.skin.shell,'blanche')
  assert.deepEqual(one.studio.worlds[0],{...original.worlds[0],name:'La digue'})
  const two=await edit({title:'Le phare'})
  assert.deepEqual(two.studio,{...original,title:'Le phare'})
  const next=await call('validate_creation',{edit:{draft:one.draft,skin:{paint:'#ffeccc'}}})
  const stock=await call('validate_creation',{edit:{draft:next.draft,skin:{paint:null}}})
  assert.deepEqual(stock.studio,one.studio)
  assert.equal((await call(stock.nextCall.name,stock.nextCall.arguments)).won,true)
  assert.equal((await call('critique',{draft:stock.draft})).passes,true)
  assert.equal(readdirSync(output).length,0)
  return stock
 })
 await session(async call=>{
  assert.match(await call('playtest',{draft:saved.draft,metricsOnly:true},true),/creation.json/)
  const restored=await call('validate_creation',{studio:saved.studio})
  const files=await call('export_creation',{draft:restored.draft,htmlOnly:true})
  assert.deepEqual(readdirSync(files.dir).sort(),['creation.json','index.html'])
  assert.deepEqual(JSON.parse(readFileSync(files.creation)),saved.studio)
  assert.match(readFileSync(files.page,'utf8'),/La digue/)
  assert.equal(files.engine,'not-tested')
  assert.ok(files.report.won)
 })
})
test('invalid edits fail closed and keep the last valid draft usable',()=>session(async call=>{
 const {draft,studio}=await call('start',{mode:'studio',idea:'Rêve'})
 for(const edit of [{},{world:{number:5,name:'Outside'}},{world:{number:1,track:'......'}},{world:{number:1,heights:'030303030'}},{skin:{paint:'#ffffff'}},{hero:['<script>']},{skin:{__unknown:true}},{skin:{charm:'false'}},{world:{number:0,sky:'mint'}}])
   await call('validate_creation',{edit:{draft,...edit}},true)
 await call('validate_creation',{studio,edit:{draft,title:'Mix'}},true)
 const {example}=await call('start',{idea:'radio'})
 const old=await call('validate_creation',example)
 await call('export_creation',{draft:old.draft,htmlOnly:true},true)
 await call('validate_creation',{edit:{draft:old.draft,title:'Mix'}},true)
 const last=await call('validate_creation',{edit:{draft,title:'Bonne nuit'}})
 assert.deepEqual(last.studio,{...studio,title:'Bonne nuit'})
}))
