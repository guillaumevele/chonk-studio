import {mkdirSync,mkdtempSync,readFileSync,realpathSync,statSync,writeFileSync} from 'node:fs'
import {extname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {outputRoot} from './src/output.js'

function recipe(path){
  const json=f=>extname(f).toLowerCase()==='.json'
  if(!json(path))throw Error('Fichier .json requis.')
  const target=realpathSync(path)
  if(!json(target)||!statSync(target).isFile())throw Error('Fichier JSON ordinaire requis.')
  if(statSync(target).size>1024*1024)throw Error('Recette trop volumineuse (1 Mio maximum).')
  let data
  try{data=JSON.parse(readFileSync(target,'utf8').replace(/^\uFEFF/,''))}
  catch(e){if(e.code)throw e;throw Error('JSON illisible.')}
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Objet JSON attendu.')
  return data
}

async function main(args){
  const edition=args[0]==='--remix'?'remix':'refresh'
  const files=edition==='remix'?args.slice(1):args
  if(!files.length||files.some(f=>f.startsWith('--'))){
    console.error('Usage: npm run refine -- [--remix] a.json [b.json ...]')
    return 2
  }
  const root=outputRoot(process.env.CHONK_OUTPUT,'sorties')
  mkdirSync(root,{recursive:true})
  const dir=mkdtempSync(join(root,'refine-'))
  const client=new Client({name:'pocket-refine',version:'1'})
  const rows=[]
  try{
    await client.connect(new StdioClientTransport({
      command:process.execPath,args:[fileURLToPath(new URL('./src/univers.js',import.meta.url))],
      env:{CHONK_OUTPUT:dir}
    }))
    for(const file of files){
      const input=resolve(file)
      try{
        const source=recipe(input)
        const res=await client.callTool({name:'world_optimize',arguments:{edition,source}},undefined,{timeout:300000})
        const text=res.content.find(item=>item.type==='text')?.text
        if(res.isError)throw Error(text||'Erreur MCP.')
        const result=JSON.parse(text)
        if(!result.compatible?.page||!result.compatible.project||!result.compatible.proof)
          throw Error('Reçu MCP incomplet.')
        if(edition==='remix'&&(!result.variant?.page||!result.variant.project||!result.variant.proof)){
          const error='Aucune variante complète. Version compatible conservée.'+(result.error?' '+result.error:'')
          rows.push({input,ok:false,error,result})
          console.error('Échec',file,error,result.compatible.page)
          continue
        }
        rows.push({input,ok:true,result})
        console.log('OK',file,'→',result.compatible.page)
        if(result.variant)console.log('Variante',result.variant.page)
      }catch(e){
        const error=e.message.slice(0,1200)
        rows.push({input,ok:false,error})
        console.error('Échec',file,error)
      }
    }
  }finally{await client.close()}
  const failed=rows.filter(r=>!r.ok).length
  const report=join(dir,'index.json')
  writeFileSync(report,JSON.stringify({edition,total:rows.length,failed,items:rows},null,2)+'\n',{flag:'wx'})
  console.log('Bilan',report)
  return failed?1:0
}

try{process.exitCode=await main(process.argv.slice(2))}
catch(e){console.error(e.message);process.exitCode=1}
