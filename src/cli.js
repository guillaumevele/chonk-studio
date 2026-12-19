#!/usr/bin/env node
import {fileURLToPath,pathToFileURL} from 'node:url'
import {readFileSync,mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {outputRoot} from './output.js'
import {parseArgs} from 'node:util'
import {design,prepare,critique,examples} from '../studio/design.js'
import {counted} from '../studio/art.js'
import {run} from '../studio/robot.js'
import {exportStudio} from '../studio/export.js'
const cli='node "'+fileURLToPath(import.meta.url)+'"'
const usage=`Chonk Studio
  ${cli} build fog
  ${cli} build [fog|sea|space|clock|creation.json] [--title "Sky"] [--weapon blade|bow|orb|none] [--shell blanche|noire] [--out games] [--full]
  ${cli} check creation.json
  ${cli} config [vibe|codex|desktop|desktop-policy|claude-code|claude-add|claude-settings|json|toml] [--out games]
  ${cli} workshop [fog|sea|space|clock|creation.json]
`
function config(type,dir){
 const cmd=JSON.stringify(type==='vibe'?'node':process.execPath),args=JSON.stringify([fileURLToPath(new URL('./index.js',import.meta.url))])
 const env={CHONK_PROFILE:'studio',CHONK_OUTPUT:dir,CHONK_EXPORT_TIMEOUT_MS:'900000'}
 const server={command:process.execPath,args:JSON.parse(args),env}
 if(type==='claude-settings')return JSON.stringify({env:{MCP_TOOL_TIMEOUT:'900000'}},null,2)
 if(type==='desktop-policy')return JSON.stringify({mcpToolTimeoutSec:900},null,2)
 if(type==='claude-add')return JSON.stringify({type:'stdio',...server})
 if(['json','claude-code','desktop'].includes(type))return JSON.stringify({mcpServers:{chonk:server}},null,2)
 if(!['vibe','toml','codex'].includes(type))throw Error('Choose vibe, codex, toml, desktop, desktop-policy, claude-code, claude-add, claude-settings or json.')
 const vibe=type==='vibe'
 return [(vibe?'[[mcp_servers]]\nname = "chonk"\ntransport = "stdio"':'[mcp_servers.chonk]'),'command = '+cmd,'args = '+args,'startup_timeout_sec = 55','tool_timeout_sec = 900',vibe?'[mcp_servers.env]':'[mcp_servers.chonk.env]','CHONK_PROFILE = "studio"','CHONK_OUTPUT = '+JSON.stringify(dir),'CHONK_EXPORT_TIMEOUT_MS = "900000"'].join('\n')
}
async function main(){
 const {positionals:[cmd,source,...extra],values:v}=parseArgs({allowPositionals:true,options:{
   title:{type:'string'},weapon:{type:'string'},shell:{type:'string'},out:{type:'string'},full:{type:'boolean'},help:{type:'boolean'}
 }})
 const root=outputRoot(v.out||process.env.CHONK_OUTPUT)
 if(!cmd||v.help)return console.log(usage)
 if(extra.length)throw Error(usage)
 if(cmd==='config')return console.log(config(source||'vibe',root))
 if(!['build','workshop','check'].includes(cmd))throw Error(usage)
 const idx=['sea','space','clock'].indexOf(source)
 const src=idx>=0?structuredClone(examples[idx]):JSON.parse(readFileSync(!source||source==='fog'?new URL('../examples/fog.json',import.meta.url):source,'utf8'))
 if(v.title!==undefined)src.title=v.title
 if(v.weapon==='none')delete src.weapon
 else if(v.weapon!==undefined)src.weapon={...src.weapon,kind:v.weapon}
 if(v.shell!==undefined){src.skin.shell=v.shell;delete src.skin.paint}
 const parsed=design.safeParse(src)
 if(!parsed.success)throw Error(parsed.error.issues.map(i=>i.path.join('.')+' '+i.message).join('\n'))
 const checked=prepare(parsed.data)
 if(checked.errors)throw Error(checked.errors.join('\n'))
 const {report}=run(checked.game),qc=critique(checked.game,report)
 if(cmd==='check'){
   console.log(JSON.stringify({report,qc},null,2))
   if(!report.won||!qc.passes)process.exitCode=1
   return
 }
 if(!report.won)throw Error('Robot stopped. '+qc.advice.join(' ')+' Run check for event numbers.')
 mkdirSync(root,{recursive:true})
 const dir=mkdtempSync(join(root,'chonk-'))
 let page
 if(cmd==='workshop'){
   const {workshop}=await import('../studio/workshop.js')
   page=join(dir,'START.html')
   writeFileSync(page,workshop(checked))
 }else{
   const files=await exportStudio(dir,checked,{htmlOnly:!v.full})
   page=files.page
   writeFileSync(join(dir,'check.json'),JSON.stringify({report,qc},null,2))
   console.log('Edit  '+files.creation)
 }
 console.log('Play  '+pathToFileURL(page).href)
 console.log('Robot  '+report.seconds+'s, '+counted(report.deaths,false,'retry','retries')+(report.combat?', '+counted(report.combat.hits,false,'hit'):''))
 if(qc.advice.length)console.warn(qc.advice.join('\n'))
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
