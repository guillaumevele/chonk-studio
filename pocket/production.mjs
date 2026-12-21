import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {readFileSync as read} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const [, ,action,file,...flags]=process.argv;
const opt=(k,d)=>flags.find(t=>t.startsWith('--'+k+'='))?.split('=')[1]??d;
if(!['produce','optimize','expand'].includes(action)||!file||flags.some(k=>!/^--(passes|batch|lots)=\d+$/.test(k)&&!(action==='expand'&&!file.startsWith('job=')&&/^--(pages=.+|before=\d+(,\d+)*|seed=\d+)$/.test(k))))throw Error('node production.mjs produce roman.json --passes=3 --batch=2 --lots=12');
const lots=Number(opt('lots',24));
if(!Number.isInteger(lots)||lots<1||lots>24)throw Error('Entre 1 et 24 lots.');
const c=new Client({name:'pocket-production',version:'1'});
async function call(name,args){
 const res=await c.callTool({name,arguments:args},undefined,{timeout:180000});
 if(res.isError)throw Error(res.content[0].text);
 return JSON.parse(res.content[0].text);
}
try{
 await c.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./src/univers.js',import.meta.url))],env:{CHONK_OUTPUT:resolve(process.env.CHONK_OUTPUT||'sorties')}}));
 const name=action==='expand'?'world_optimize':'world_'+action;
 let args=file.startsWith('job=')?{job:file.slice(4)}:{passes:Number(opt('passes',3)),batch:Number(opt('batch',2))};
 if(!args.job&&file!=='demo'){
  const project=JSON.parse(read(resolve(file),'utf8').replace(/^\uFEFF/,''));
  args.draft=(await call('world_create',{project})).draft;
 }
 if(!args.job&&action==='expand'){
  const opts=args.draft?{draft:args.draft}:{};
  if(opt('before'))opts.before=opt('before').split(',').map(Number);
  if(opt('seed'))opts.seed=Number(opt('seed'));
  if(opt('pages'))opts.pages=JSON.parse(read(resolve(opt('pages')),'utf8').replace(/^\uFEFF/,''));
  const long=await call('world_expand',opts);
  args.draft=long.draft;
 }
 if(!args.job){
  const first=await call(name,{...args,prepareOnly:true});
  console.error('Reprise disponible avec job='+first.job);
  args={job:first.job};
 }
 for(let n=0;n<lots;n++){
  const receipt=await call(name,args);console.log(JSON.stringify(receipt));
  if(receipt.done)break;
  if(n===lots-1){process.exitCode=2;console.error('Pause demandée. Relancer avec job='+receipt.job);}
  args={job:receipt.job};
 }
}finally{await c.close()}
