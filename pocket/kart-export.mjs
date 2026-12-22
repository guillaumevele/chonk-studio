// Chaque série possède un nom neuf et conserve ses preuves.
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,constants} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=dirname(fileURLToPath(import.meta.url));
const lot=process.argv[2];
assert.match(lot||'',/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,40}$/,'node kart-export.mjs <lot inédit>');
const delivery=resolve(root,'..','livraison',lot);
const proofs=resolve(root,'..','preuves','kart-mcp-'+lot);
assert(!existsSync(delivery)&&!existsSync(proofs),'Ce lot existe déjà. Choisir un nouveau nom.');
mkdirSync(proofs,{recursive:true});
const save=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const name='Coupe-des-balises';
const project={
  projectId:'coupe-des-balises-v1',mode:'library',name:'La coupe des balises',
  missions:[
    {
      id:'race',title:'Le feu orange',place:'Corniche des agrumes',
      hero:'Milo',companion:'Nora',color:'#e54224',seed:247,difficulty:1,rules:{circuit:1,turbo:2},
      story:'La tempête a éteint le phare. Monte sur le podium pour gagner le dernier globe du verrier.',
      chapters:['Remonter la file','Raser les bordures','Viser le podium'],
      finaleTitles:['Un globe dans la cagette','Retour par la côte'],
      ending:'Nora cale le globe entre les oranges de la cagette du kart. Sur le quai, Milo le lève au soleil. Tout le port se reflète dedans.',
      alternate:'Dans le coffre du coupé, le globe roule à chaque virage. Milo finit le trajet à pied, la lampe dans les bras et Nora au pas derrière lui.'
    },
    {
      id:'race',title:'Le dernier lacet',place:'Col des sapins',
      hero:'Milo',companion:'Nora',color:'#ff9d14',seed:521,difficulty:2,rules:{circuit:2,turbo:1},
      story:'Il manque un miroir au phare. Au col, les trois premiers repartent avec un disque de cuivre poli.',
      chapters:['Entrer dans les lacets','Garder la corde','Décrocher le cuivre'],
      finaleTitles:['Un éclat entre les branches','Le passager du col'],
      ending:'Nora fixe le disque sur le nez du kart. Au premier rayon, un point de lumière court sur les sapins. Depuis la vallée, le port répond.',
      alternate:'Nora boucle la ceinture autour du disque sur le siège du coupé. Au retour, les enfants du col saluent leur reflet au passage.'
    },
    {
      id:'race',title:'Minuit sur la baie',place:'Baie des néons',
      hero:'Milo',companion:'Nora',color:'#37d7c9',seed:733,difficulty:3,rules:{circuit:3,turbo:3},
      story:'La régate rentre à minuit. Finis dans les trois premiers pour récupérer les clés du phare à temps.',
      chapters:['Suivre les néons','Trouver une ouverture','Rejoindre le podium'],
      finaleTitles:['Les trois coups de corne','Une place à bord'],
      ending:'Le kart s’arrête devant le phare. Milo tourne la clé et Nora allume la lampe. Trois coups de corne montent du large. Ils sont rentrés.',
      alternate:'Le phare rallumé, Nora glisse la clé dans la boîte à gants du coupé. Sur la vitre embuée, Milo dessine un bateau avec deux places.'
    }
  ]
};
for(const m of project.missions){
  for(const key of ['story','ending','alternate'])assert(m[key].length<=155,key+' trop long');
}
save(join(proofs,'demande.json'),project);
const client=new Client({name:'pocket-coupe',version:'1'});
async function call(name,args={}){
  const res=await client.callTool({name,arguments:args},undefined,{timeout:120000});
  const body=res.content[0]?.text||'';
  if(res.isError)throw Error(name+' '+body.slice(0,2000));
  return JSON.parse(body);
}
function verify(report){
  assert(report.passed,JSON.stringify(report.runs.filter(r=>!r.won||!r.restored)));
  assert.equal(report.runs.length,6);
  for(const [i,m] of project.missions.entries()){
    const pair=report.runs.filter(r=>r.mission===i+1);
    assert.deepEqual(pair.map(r=>r.ending).sort(),['alt','main']);
    for(const run of pair){
      assert.equal(run.id,m.id);assert.equal(run.seed,m.seed);
      assert.equal(run.difficulty,m.difficulty);
      assert(run.won&&run.restored&&run.checkpoints===2);
      const [a,b,c]=run.stages;
      assert(run.stages.length===3&&a>0&&a<b&&b<c&&c===run.steps&&c<=10800);
    }
  }
}
function cartridge(html,config){
  const m=html.match(/<script type="application\/json" id="project" data-key="([a-f0-9]{32})">([^<]+)<\/script>/);
  assert(m,'Projet HTML absent');
  const book=JSON.parse(m[2]);
  assert.equal(book.projectId,project.projectId);
  assert.equal(book.mode,'library');
  assert.deepEqual(book.games,config);
  assert(!/<(?:script|link|img|iframe)\b[^>]*\b(?:href|src)="https?:/i.test(html));
  return m[1];
}
try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[join(root,'src','univers.js')],cwd:root,env:{CHONK_OUTPUT:join(proofs,'exports')}}));
  const tools=(await client.listTools()).tools.map(t=>t.name);
  for(const t of ['world_catalog','world_create','world_revise','world_playtest','world_export'])assert(tools.includes(t));
  const catalog=await call('world_catalog');
  console.log('world_catalog',catalog.switches.race);
  const original=await call('world_create',{project});
  assert(catalog.switches.race.includes('circuit'));
  assert.deepEqual(original.project,project);
  assert.deepEqual(original.missions.map(m=>m.rules.circuit),[1,2,3]);
  console.log('world_create',original.missions.map(m=>m.title));
  const {draft}=original;
  const modified=await call('world_revise',{draft,number:2,remix:{rules:{circuit:3}}});
  const expected=structuredClone(project);expected.missions[1].rules.circuit=3;
  assert.notEqual(modified.draft,draft);
  assert.deepEqual(modified.project,expected);
  assert.deepEqual(modified.missions.map(m=>m.rules.circuit),[1,3,3]);
  save(join(proofs,'remix.json'),modified.project);
  console.log('world_revise 2 -> 3, turbo préservé');
  const report=await call('world_playtest',{draft});
  save(join(proofs,'simulation.json'),report);
  verify(report);
  console.log('world_playtest',report.runs.map(r=>[r.mission,r.ending,r.steps,r.checkpoints]));
  const result=await call('world_export',{draft,console:true});
  verify(result.report);
  const {staging,...played}=result.report;
  assert.deepEqual(report,played);
  assert.deepEqual(staging.map(s=>[s.mission,s.id,s.checked]),[[1,'race',false],[2,'race',false],[3,'race',false]]);
  assert.deepEqual(JSON.parse(readFileSync(result.proof)),result.report);
  const recipe=JSON.parse(readFileSync(result.project));
  assert.deepEqual(recipe,project,'La révision a modifié la source');
  const reloaded=await call('world_create',{project:recipe});
  assert.deepEqual(reloaded.missions,original.missions,'Réouverture MCP');
  const page=readFileSync(result.page,'utf8'),stick=readFileSync(result.console,'utf8');
  const key=cartridge(page,original.missions);
  const raw=stick.match(/<script>const pocket=([^<]+)<\/script>/);
  assert(raw,'Console sans cartouche');
  const inner=JSON.parse(raw[1]).game;
  assert.equal(cartridge(inner,original.missions),key);
  assert(inner.includes('data-pocket')&&inner.includes('parent.pocketPads'));
  assert(stick.includes('data-mode="analog"')&&stick.includes('data-mode="digital"'));
  console.log('world_export deux HTML, même clé et mêmes règles. Original préservé.');
  const staged=join(proofs,'pret');
  mkdirSync(join(staged,'Atelier'),{recursive:true});
  const files=[];
  for(const [field,suffix] of [['page','.html'],['console','-Stick.html'],['project','.json'],['proof','-parcours.json']]){
    const target=name+suffix;
    copyFileSync(result[field],join(staged,target),constants.COPYFILE_EXCL);
    files.push(target);
  }
  // The workshop accepts one editable race per file. Keep all advanced story fields in the full MCP recipe.
  for(const [i,m] of recipe.missions.entries()){
    const {id,title,seed,difficulty,color,hero,companion,story,ending,alternate,rules}=m;
    const solo={name:title,projectId:project.projectId+'-'+(i+1),mode:'library',missions:[{id,title,seed,difficulty,color,hero,companion,story,ending,alternate,rules}]};
    const response=await call('world_create',{project:solo});
    assert.deepEqual(response.project,solo);
    const target='Atelier/'+['01-Feu-orange','02-Dernier-lacet','03-Minuit'][i]+'.json';
    save(join(staged,target),response.project);
    files.push(target);
  }
  const sums=files.map(file=>sha(join(staged,file))+'  '+file).join('\n')+'\n';
  writeFileSync(join(proofs,'livraison.sha256'),sums,{flag:'wx'});
  mkdirSync(dirname(delivery),{recursive:true});
  renameSync(staged,delivery);
  console.log(sums+'OK',delivery);
}finally{
  await client.close();
}
