import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {copyFileSync as copy,mkdirSync,readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const client=new Client({name:'controle-mcp',version:'1'});
async function call(name,args={},fail=false){
 const res=await client.callTool({name,arguments:args},undefined,{timeout:120000});
 assert.equal(!!res.isError,fail,name+' '+res.content[0].text.slice(0,350));
 if(!fail)return JSON.parse(res.content[0].text);
}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:resolve('mcp-local')}}));
 const tools=(await client.listTools()).tools.map(t=>t.name);
 console.log(tools);assert.equal(tools.length,9);
 const compact=await call('world_create',{project:{mode:'studio',games:[1,3].map(turbo=>({id:'race',seed:533,difficulty:2,rules:{turbo}}))}});
 const combo=await call('world_export',{draft:compact.draft});
 assert.deepEqual(JSON.parse(read(combo.project)).missions.map(m=>m.rules.turbo),[1,3]);
 console.log('MCP OK, les deux variantes de course ont été exportées');
 const cat=await call('world_catalog');
 assert.equal(cat.switches.race[0],'turbo');
 const example=JSON.parse(read('README.md','utf8').split('```json')[1].split('```')[0]);
 const {draft}=await call('world_create',example);
 const report=await call('world_playtest',{draft});assert(report.passed);
 console.log('README',report.runs.length,'routes');
 for(const number of [1,2,3]){
  const res=await client.callTool({name:'world_preview',arguments:{draft,number}});
  assert(!res.isError,res.content[0].text);
  const screens=res.content.filter(m=>m.type==='image');
  assert(screens.length>=2);
  console.log('preview',number,screens.length);
 }
 const edited=await call('world_revise',{draft,number:2,remix:{rules:{turbo:1}}});
 assert.equal(edited.missions[1].rules.turbo,1);
 await call('world_revise',{draft,number:2,remix:{rules:{climate:1}}},true);
 const {job}=await call('world_produce',{draft:edited.draft,prepareOnly:true,batch:3,passes:1});
 let state;
 for(let i=0;i<4;i++){state=await call('world_produce',{job});if(state.done)break}
 assert(state.done);assert(existsSync(state.output.console));console.log('Production OK',state.runs);
 const rpg=await call('world_create',{project:{mode:'rpg',biome:'harbor'}});
 const sample=await call('world_export',{draft:rpg.draft});
 assert(sample.report.passed);console.log('RPG OK',sample.report.runs.length);
}finally{await client.close()}
