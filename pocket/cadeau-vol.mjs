// An editable one-mission gift, using the same two public calls as a connected agent.
// node cadeau-vol.mjs <existing output folder>
import assert from 'node:assert/strict';
import {constants,copyFileSync,mkdtempSync,readFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

const title='La valse du dimanche';
const mission={id:'soar',title,seed:263,difficulty:1,color:'#dc4633',rules:{wind:1},
 hero:'Lou',companion:'Papi',
 story:'Papi a retrouvé les premières notes de ta chanson dans un vieux carnet. Lou, emporte la partition. Qui inventera la suite, le piano ou les violons ?',
 ending:'Au port, la pianiste joue trois notes. Papi en ajoute une en sifflant. Lou rit. Depuis son premier vol, c’est le bruit que fait son moteur.',
 alternate:'Sur le bac, le premier violon tend son archet à Lou. Papi tape trois coups sur la rambarde. Pour une fois, le bateau rate son départ.'};
const project={mode:'library',name:title,projectId:'bal-du-dimanche-v1',missions:[mission]};
const gift={to:'Lou',message:'Tu me demandais comment finit cette chanson. Je t’ai laissé deux façons de le découvrir. Choisis une rive et raconte-moi la suite.',from:'Papi'};
assert.equal(process.argv.length,3,'node cadeau-vol.mjs dossier-existant');
const dest=resolve(process.argv[2]),cwd=dirname(fileURLToPath(import.meta.url));
assert(statSync(dest).isDirectory());
const client=new Client({name:'pocket-postcard-example',version:'1'});
async function call(name,args){
 const result=await client.callTool({name,arguments:args},undefined,{timeout:120000});
 if(result.isError)throw Error(result.content[0].text.slice(0,480));
 return JSON.parse(result.content[0].text);
}
try{
 await client.connect(new StdioClientTransport({
  command:process.execPath,args:[join(cwd,'src','univers.js')],cwd,
  env:{CHONK_OUTPUT:mkdtempSync(join(tmpdir(),'pocket-valse-'))}
 }));
 const {draft}=await call('world_create',{project});
 const receipt=await call('world_export',{draft,gift});
 assert(receipt.report.passed&&receipt.report.runs.length===2&&receipt.report.runs.every(r=>r.won&&r.restored));
 assert.deepEqual(receipt.report.runs.map(r=>r.loops),[0,3]);
 assert.deepEqual(JSON.parse(readFileSync(receipt.project,'utf8')),project);
 assert(!readFileSync(receipt.project,'utf8').includes(gift.message));
 for(const [field,ext] of [['project','json'],['gift','html'],['proof','test.json']]){
  copyFileSync(receipt[field],join(dest,'La-valse-du-dimanche.'+ext),constants.COPYFILE_EXCL);
 }
 console.log('La valse du dimanche · 2 fins gagnées et reprises, projet identique, carte séparée.');
}finally{await client.close()}
