import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,symlinkSync,realpathSync,readFileSync as read,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {outputRoot} from '../src/output.js'
import {previewBrowser} from '../src/browser.js'
import {livingWorld} from '../studio/landscape.js'
import {design,examples} from '../studio/design.js'
const temporary=()=>realpathSync(mkdtempSync(join(tmpdir(),'chonk archive ')))
test('output escapes nested node_modules and refuses explicit or linked paths into dependencies',()=>{
 const app=temporary(),pkg=join(app,'node_modules','a','node_modules','chonk-mcp')
 mkdirSync(pkg,{recursive:true})
 assert.equal(outputRoot(undefined,'games',pkg),join(app,'games'))
 assert.equal(outputRoot(undefined,'sorties',pkg),join(app,'sorties'))
 assert.equal(outputRoot(undefined,'games',app),join(app,'games'))
 assert.throws(()=>outputRoot('node_modules/here','games',app),/node_modules/)
 symlinkSync(pkg,join(app,'games'))
 assert.throws(()=>outputRoot(undefined,'games',app),/node_modules/)
 assert.throws(()=>outputRoot('games/private','games',app),/node_modules/)
})
test('browser installation only follows missing Chrome AND missing Playwright Chromium',async()=>{
 const absent=new Error("Chromium distribution 'chrome' is not found")
 const cold=new Error("Executable doesn't exist at /missing/headless")
 const denied=new Error('Launch failed due to permission')
 for(const [answers,n] of [[['Chrome'],0],[[absent,'cached'],0],[[absent,cold,'new'],1]]){
   let count=0
   const expected=answers.at(-1)
   const result=await previewBrowser(async options=>{
     const v=answers.shift()
     if(v===absent||v==='Chrome')assert.equal(options.channel,'chrome')
     if(v instanceof Error)throw v
     return v
   },async()=>{count++})
   assert.equal(result,expected)
   assert.equal(count,n)
 }
 await assert.rejects(previewBrowser(async()=>{throw denied},()=>assert.fail('download')),/permission/)
})
test('MCP schema documents every track symbol in both paths and refuses an unmarked stock export',async()=>{
 const client=new Client({name:'install-check',version:'1'}),dir=temporary()
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/index.js')],env:{CHONK_PROFILE:'studio',CHONK_OUTPUT:dir}}))
  const {tools}=await client.listTools()
  const {studio,edit}=tools.find(t=>t.name==='validate_creation').inputSchema.properties
  const worlds=studio.properties.worlds
  assert.equal(worlds.minItems,3);assert.equal(worlds.maxItems,6)
  for(const field of [worlds.items.properties.track,edit.properties.world.properties.track]){
    for(const letter of 'gGp!wfhc.X')assert.ok(field.description?.includes(letter+' '),JSON.stringify(field))
  }
  const call=async(name,args,bad=false)=>{
    const res=await client.callTool({name,arguments:args})
    assert.equal(!!res.isError,bad,res.content[0].text.slice(0,200))
    return JSON.parse(res.content[0].text)
  }
  const first=await call('start',{idea:'Jardin suspendu'})
  assert.equal(first.status,'REFERENCE TEMPLATE')
  assert.doesNotMatch(JSON.stringify(first),/aim for four worlds/i)
  const saved=await call('validate_creation',{studio:first.studio})
  const noChange=await call('validate_creation',{edit:{draft:first.draft,title:first.studio.title}})
  for(const d of [first,saved,noChange]){
    assert(d.referenceOnly)
    const error=await call('export_creation',{draft:d.draft,htmlOnly:true},true)
    assert.match(error.next,/asExample/)
  }
  assert.deepEqual(readdirSync(dir),[])
  const demo=await call('export_creation',{draft:first.draft,htmlOnly:true,asExample:true})
  assert.equal(demo.status,'EXAMPLE ONLY')
  const change=await call('validate_creation',{edit:{draft:first.draft,world:{number:1,name:'La serre'}}})
  assert(!change.referenceOnly)
  const exportResult=await call('export_creation',{draft:change.draft,htmlOnly:true})
  assert.match(read(exportResult.creation,'utf8'),/La serre/)
 }finally{await client.close()}
})
test('French and English place names select distinct motifs and explicit choices win',()=>{
 for(const [name,expected] of [['Quai des théières','teapot'],['Teapot Hill','teapot'],['Pont des nénuphars','lilies'],['Lily Pond','lilies'],['Toit de la lune','moonrise'],['Moonrise','moonrise']]){
   const w={...examples[0].worlds[0],name}
   const nature=livingWorld(w,'pulse',11)
   assert.equal(nature.motif,expected)
   assert.equal(livingWorld({...w,motif:'moonrise'},'pulse',11).motif,'moonrise')
   const marks=t=>{const a=[];nature.vignette((...args)=>{assert(nature.palette.includes(args[4]));a.push(args)},t,0);return a}
   assert(marks(0).length>20)
   assert.notDeepEqual(marks(0),marks(67))
 }
 assert(design.shape.worlds.element.shape.motif.safeParse('lilies').success)
})
