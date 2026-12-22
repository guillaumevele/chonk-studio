// A minimal stdio MCP client. The only submitted fields are a game ID, a title and an optional language.
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {randomUUID} from 'node:crypto'

export const form=new URL('./quick.html',import.meta.url).href
export async function build({id,title,lang='fr'},out=process.env.CHONK_OUTPUT||'sorties'){
 if(!['race','swim','village','brawl','watch','soar','pulse','bloom'].includes(id)||!['en','fr'].includes(lang)||typeof title!=='string')throw Error('Invalid cartridge')
 const client=new Client({name:'pocket-quick',version:'1.0'})
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./src/univers.js',import.meta.url))],env:{CHONK_OUTPUT:resolve(out)}}))
  const catalog=await client.callTool({name:'world_catalog',arguments:{}})
  if(catalog.isError)throw Error(catalog.content[0].text)
  const {studio,switches}=JSON.parse(catalog.content[0].text)
  const {seed,difficulty=2,color}=studio.adventures[id]
  const game={id,title,seed,difficulty,color,rules:{[switches[id][0]]:2}}
  const project={mode:'studio',...(lang==='en'?{lang}:{}),games:[game],projectId:randomUUID()}
  const res=await client.callTool({name:'world_create',arguments:{project,playNow:true}})
  if(res.isError)throw Error(res.content[0].text)
  const {output}=JSON.parse(res.content[0].text)
  if(!output?.report?.passed||!['console','page','project','proof'].every(k=>existsSync(output[k])))throw Error('Incomplete cartridge')
  return output
 }finally{await client.close()}
}
export async function submit(page,out){
 if(page.url()!==form)throw Error('Unexpected page')
 const request=await page.evaluate(()=>{const value=window.recipe;delete window.recipe;return value})
 const result=await build(request,out)
 if(page.url()!==form)throw Error('Page changed')
 await page.goto(pathToFileURL(result.console).href)
 return result
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const browser=await chromium.launch({channel:'chrome',headless:false})
 try{
  const page=await browser.newPage({offline:true,viewport:null,locale:process.argv.includes('--en')?'en-US':'fr-FR'})
  await page.goto(form)
  while(!page.isClosed()){
   await page.waitForFunction(()=>!!window.recipe,null,{timeout:0})
   try{
    const game=await submit(page)
    console.log(game.console,game.page,game.project,game.proof)
    if(!page.isClosed())await page.waitForEvent('close',{timeout:0})
    break
   }catch(error){
    if(page.isClosed()||page.url()!==form)throw error
    console.error(error.message)
    await page.evaluate(()=>window.recover())
   }
  }
 }catch(error){if(browser.isConnected()&&browser.contexts().some(c=>c.pages().length))throw error}
 finally{await browser.close()}
}
