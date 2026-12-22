import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {copyFileSync as copy,mkdirSync,readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const dest=resolve(process.argv[2]||'Echappees');
assert.ok(!existsSync(dest),'Choisir un nouveau répertoire.');
const dir=join(dest,'Jeux'),docs=join(dest,'Recettes'),stick=join(dest,'Pocket-Stick');
for(const folder of [dir,docs,stick])mkdirSync(folder,{recursive:true});
const client=new Client({name:'studio-validation',version:'1'});
async function call(name,args={},fail=false){
 const res=await client.callTool({name,arguments:args},undefined,{timeout:120000});
 assert.equal(!!res.isError,fail,name+' '+res.content[0].text.slice(0,350));
 if(!fail)return JSON.parse(res.content[0].text);
}
function deposit(o,id){
 copy(o.page,join(dir,id+'.html'));copy(o.project,join(docs,id+'.json'));copy(o.proof,join(docs,id+'-parcours.json'));
 if(o.console)copy(o.console,join(stick,id+'.html'));
}
try{
 await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/univers.js')],env:{CHONK_OUTPUT:resolve('mcp-local')}}));
 const list=['village','race','swim','brawl','pulse'];
 const {draft,project}=await call('world_create',{project:{mode:'studio',games:list,name:'Cinq horizons',projectId:'cinq-horizons-7'}});
 const output=await call('world_export',{draft,console:true,split:true});
 assert.equal(output.cartridges.length,list.length);
 assert.equal(output.report.runs.length,10);
 assert(output.report.runs.every(r=>r.restored&&r.won));
 deposit(output,'Cinq-horizons');
 for(const item of output.cartridges){
  deposit(item,item.id);
  console.log(item.id,item.title,JSON.parse(read(item.proof)).runs.map(r=>r.seconds));
 }
 const expanded=await call('world_expand',{draft,seed:553,before:[1,3,5]});
 assert.equal(expanded.missions.length,8);
 assert.deepEqual(expanded.missions.map(c=>c.id),['escale','village','race','escale','swim','brawl','escale','pulse']);
 const result=await call('world_playtest',{draft:expanded.draft});
 assert(result.passed);assert.equal(result.runs.length,22);
 const custom=await call('world_revise',{draft,number:2,remix:{color:'#5588bb',hero:'Josie',companion:'Rita'}});
 assert(custom.missions[1].story.includes('Rita'));
 assert.equal(custom.missions[1].hero,'Josie');
 const roman=await call('world_create',{project:JSON.parse(read('roman-long.json'))});
 const story=await call('world_export',{draft:roman.draft,console:true});
 assert.equal(story.report.runs.length,64);
 deposit(story,'La-ville-qui-oubliait-la-mer-VIII');
 console.log('OK cinq jeux, dix routes, huit chapitres étendus, roman et soixante-quatre parcours.');
}finally{await client.close()}
