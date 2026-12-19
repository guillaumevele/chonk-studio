import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
const root=mkdtempSync(join(tmpdir(),'chonk profile '))
const cli=(...args)=>execFileSync(process.execPath,['src/cli.js',...args,'--out',root],{encoding:'utf8'})
test('generated studio profile, sparse edits, repair and offline workshop',async()=>{
 const cfg=JSON.parse(cli('config','json')).mcpServers.chonk
 assert.equal(cfg.env.CHONK_PROFILE,'studio')
 assert.equal(cfg.env.CHONK_OUTPUT,root)
 assert.match(cli('config','vibe'),/\[\[mcp_servers\]\]/)
 assert.match(cli('config','toml'),/\[mcp_servers.chonk\]/)
 const c=new Client({name:'studio-smoke',version:'1'})
 const call=async(name,args)=>{
  const r=await c.callTool({name,arguments:args})
  assert.ok(!r.isError,r.content[0].text.slice(0,240))
  return JSON.parse(r.content[0].text)
 }
 try{
  await c.connect(new StdioClientTransport(cfg))
  const {tools}=await c.listTools()
  assert.deepEqual(tools.map(t=>t.name).sort(),['critique','export_creation','playtest','render_creation','start','validate_creation'])
  const {draft,studio}=await call('start',{idea:'Fox',reference:4})
  assert.equal(studio.weapon.poses.length,3)
  const bad=await call('validate_creation',{compact:true,edit:{draft,power:'ice',world:{number:1,track:'XGp!fgchG'}}})
  assert.ok(!bad.studio)
  const {suggestedCall:fix}=await call('critique',{draft:bad.draft})
  const updated=await call(fix.name,fix.arguments)
  assert.equal(updated.studio.worlds[0].track,'pGp!fgchG')
  const good=await call('validate_creation',{edit:{draft,title:'Flame & Fog'}})
  const out=await call('export_creation',{draft:good.draft,htmlOnly:true,workshop:true})
  assert.equal(out.report.won,true)
  assert.match(readFileSync(out.page,'utf8'),/<title>Flame &amp; Fog<\/title>/)
  assert.match(readFileSync(out.workshop,'utf8'),/Editable project/)
  assert.equal(JSON.parse(readFileSync(out.creation)).power,'magnet')
 }finally{await c.close()}
})
test('CLI makes independent files, checks a saved project and rejects invalid choices',()=>{
 const dir=mkdtempSync(join(tmpdir(),'chonk-remix-'))
 const remix=(...args)=>spawnSync(process.execPath,['src/cli.js','build','fog','--out',dir,...args],{encoding:'utf8'})
 assert.equal(remix('--weapon','bogus').status,1)
 assert.equal(remix('--title','<bad>').status,1)
 assert.deepEqual(readdirSync(dir),[])
 for(const w of ['blade','none'])assert.equal(remix('--weapon',w).status,0)
 const builds=readdirSync(dir)
 assert.equal(builds.length,2)
 const reports=builds.map(d=>JSON.parse(cli('check',join(dir,d,'creation.json'))).report)
 assert.ok(reports.every(r=>r.won))
 assert.equal(reports.filter(r=>r.combat?.kind==='blade').length,1)
})
