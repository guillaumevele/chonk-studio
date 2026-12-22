import {compile,courseKey} from './worlds/catalog.js'
import {compose} from './worlds/compose.js'
import assert from 'node:assert/strict'
const race=(rules,id='race')=>compile(compose({mode:'studio',games:[{id,rules}]})).games[0]
const snow=race({circuit:2,snow:'tracks'})
assert.equal(snow.rules.snow,'tracks')
assert.notEqual(courseKey(snow),courseKey(race({circuit:2})))
for(const circuit of [undefined,1,3])assert.throws(()=>race({circuit,snow:'tracks'}),/snow/)
assert.throws(()=>race({circuit:2,snow:'tracks'},'watch'))
assert.throws(()=>race({circuit:2,snow:'invalid'}))
console.log('Pine Pass only, distinct from dry course')
{
 const {Client}=await import('@modelcontextprotocol/sdk/client/index.js')
 const {StdioClientTransport}=await import('@modelcontextprotocol/sdk/client/stdio.js')
 const {fileURLToPath}=await import('node:url')
 const client=new Client({name:'snow-revise',version:'1'})
 const call=async(name,args)=>{
  const response=await client.callTool({name,arguments:args})
  if(response.isError)throw Error(response.content[0].text)
  return JSON.parse(response.content[0].text)
 }
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./src/univers.js',import.meta.url))]}))
  const {draft,project}=await call('world_create',{project:{mode:'studio',games:[
   {id:'watch',rules:{survival:false,horde:2}},
   {id:'race',seed:247,title:'Col',rules:{circuit:2,snow:'tracks',turbo:1}}
  ]}})
  const clear=(number,clearRules,other={})=>call('world_revise',{draft,number,clearRules,...other})
  const dry=await clear(2,['snow'])
  const expected=structuredClone(project)
  delete expected.missions[1].rules.snow
  assert.deepEqual(dry.project,expected)
  const bare=await clear(1,['survival','horde'])
  assert(!('rules' in bare.project.missions[0]))
  assert.deepEqual(bare.project.missions[1],project.missions[1])
  for(const keys of [[],['snow','snow'],['circuit'],['snow','horde'],['toString']])await assert.rejects(clear(2,keys))
  for(const other of [{remix:{seed:3}},{mission:{id:'race'}},{edit:{}}])await assert.rejects(clear(2,['snow'],other))
  const rpg=await call('world_create',{project:{mode:'rpg',biome:'harbor'}})
  await assert.rejects(call('world_revise',{draft:rpg.draft,clearRules:['snow']}))
  console.log('MCP clearRules: dry pass, watch reset, original preserved and invalid operations rejected')
 }finally{await client.close()}
}
if(process.argv.includes('--browser')){
 const {chromium}=await import('playwright')
 const {execFileSync}=await import('node:child_process')
 const {tmpdir}=await import('node:os')
 const {mkdtempSync,readFileSync}=await import('node:fs')
 const {join}=await import('node:path')
 const {pathToFileURL}=await import('node:url')
 const dir=mkdtempSync(join(tmpdir(),'col-'))
 execFileSync(process.execPath,['atelier-v.mjs',dir])
 const opts={headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 const browser=await chromium.launch({...opts,channel:'chrome'}).catch(()=>chromium.launch(opts))
 try{
  for(const lang of ['fr','en']){
   const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:lang==='fr'?390:1240,height:884}})
   p.setDefaultTimeout(15500)
   const errors=[]
   p.on('pageerror',err=>errors.push(err.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   await p.goto(pathToFileURL(join(dir,'Pocket-Studio.html')).href+'?lang='+lang)
   await p.selectOption('#language',lang)
   const save=async()=>{
    const [file]=await Promise.all([p.waitForEvent('download'),p.click('#recipe')])
    return JSON.parse(readFileSync(await file.path(),'utf8'))
   }
   const load=async obj=>{
    await p.click('#saves')
    await p.setInputFiles('#upload',{name:'col.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))})
    await p.locator('#library').waitFor({state:'hidden'})
   }
   const game=id=>p.click('#gallery [data-id="'+id+'"]')
   await game('race')
   assert(await p.locator('#snowBox').isHidden())
   await p.selectOption('#circuit','2')
   await p.selectOption('#snow','tracks')
   const source=process.env.SNOW_FIXTURES?JSON.parse(readFileSync(join(process.env.SNOW_FIXTURES,'col-'+lang+'.json'),'utf8')):await save()
   const m=source.missions[0]
   m.rules.snow='tracks'
   m.place??='Coupe des Trois Sapins'
   m.chapters??=['A','B','C']
   m.gear??=['D','E','F']
   m.finaleTitles??=['G','H']
   await game('watch')
   await load(source)
   assert.equal(await p.locator('#snow option:checked').innerText(),lang==='fr'?'Neige évolutive':'Dynamic snow')
   assert.deepEqual((await save()).missions[0],m)
   await game('swim')
   await game('race')
   assert(await p.locator('#snowBox').isVisible())
   assert.deepEqual((await save()).missions[0],m)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await p.selectOption('#circuit','3')
   assert(await p.locator('#snowBox').isHidden())
   const dry=(await save()).missions[0]
   assert.equal(dry.rules.circuit,3)
   assert.equal(dry.rules.snow,undefined)
   await p.selectOption('#circuit','2')
   assert.equal(await p.inputValue('#snow'),'dry')
   assert.deepEqual(errors,[])
   await p.close()
   console.log(lang,'workshop import, export, draft and clear OK')
  }
 }finally{await browser.close()}
}
