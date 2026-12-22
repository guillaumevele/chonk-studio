// node cadeau-mcp.mjs Coupe-des-balises.json dossier-existant
// Le seul fichier livré est Pour-Lou.html. Les contrôles utilisent un dossier temporaire neuf.
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
import {constants,copyFileSync,existsSync,mkdtempSync,readdirSync,readFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

assert.equal(process.argv.length,4,'node cadeau-mcp.mjs Coupe-des-balises.json dossier-existant');
const input=resolve(process.argv[2]),folder=resolve(process.argv[3]),target=join(folder,'Pour-Lou.html');
assert(statSync(folder).isDirectory()&&!existsSync(target),'Choisir un dossier existant sans Pour-Lou.html.');
const text=file=>readFileSync(file,'utf8');
const source=text(input),project=JSON.parse(source);
assert(project.mode==='library'&&project.missions.length===3&&project.missions.every(m=>m.id==='race'),
  'Fournir la recette complète de la Coupe des balises.');
const lou={to:'Lou',from:'',message:'Je te laisse le kart. Si tu gagnes la coupe, on échange les clés et je tente ma chance avec le coupé.',lang:'fr'};
const cwd=dirname(fileURLToPath(import.meta.url));
const root=mkdtempSync(join(tmpdir(),'pocket-cadeau-'));
const client=new Client({name:'pocket-cadeau',version:'1'});
async function call(name,args,reject=false){
  const res=await client.callTool({name,arguments:args},undefined,{timeout:120000});
  const body=res.content[0]?.text||'';
  if(reject){
    assert(res.isError&&/MCP error -32602: .*world_export: .* at gift\b/.test(body),
      'La dédicace invalide doit échouer à la validation du champ gift. Réponse reçue '+body.slice(0,240));
    return;
  }
  if(res.isError)throw Error(name+' '+body.slice(0,800));
  return JSON.parse(body);
}
try{
  await client.connect(new StdioClientTransport({
    command:process.execPath,args:[join(cwd,'src','univers.js')],cwd,env:{CHONK_OUTPUT:root}
  }));
  const schema=(await client.listTools()).tools.find(tool=>tool.name==='world_export').inputSchema;
  assert(schema.properties.gift&&!schema.required?.includes('gift'),'Le serveur doit annoncer gift comme facultatif.');
  assert.deepEqual(schema.properties.gift.properties.reveal?.enum,['start','first_goal']);
  const {draft,project:opened}=await call('world_create',{project});
  assert.deepEqual(opened,project);
  const invalid=[
    {...lou,reveal:'invalid'},null,{}, {to:''},{to:' \t\r\n '},{to:'a'.repeat(33)},{to:'a'.repeat(31)+'\u{1D400}'},
    {...lou,from:'b'.repeat(33)},{...lou,message:'c'.repeat(181)},{...lou,lang:'de'},
    {...lou,extra:true},{...lou,from:1},{...lou,message:'a\u0000b'},{...lou,to:'A\u202eB'},
    {...lou,from:'C\u2066D'},{...lou,from:'b'.repeat(31)+'\u{1D400}'},
    {...lou,message:'c'.repeat(179)+'\u{1D400}'}
  ];
  for(const gift of invalid)await call('world_export',{draft,gift},true);
  assert.deepEqual(readdirSync(root),[],'Une requête invalide a produit des fichiers.');
  console.log('Dédicaces invalides refusées avant écriture',invalid.length);

  const send=gift=>call('world_export',{draft,console:true,gift});
  const normal=await send();
  assert(!Object.hasOwn(normal,'gift'));
  assert.deepEqual(readdirSync(dirname(normal.page)).sort(),['console.html','jeu.html','projet.json','rapport.json']);
  assert.deepEqual(JSON.parse(text(normal.project)),project);
  assert(normal.report.passed&&normal.report.runs.length===6&&normal.report.runs.every(r=>r.won&&r.restored));
  function verify(receipt){
    assert.equal(receipt.gift,join(dirname(receipt.page),'cadeau.html'));
    assert.deepEqual(receipt.report,normal.report);
    for(const field of ['project','page','proof','console']){
      assert(readFileSync(normal[field]).equals(readFileSync(receipt[field])),'Différence dans '+field);
    }
    return text(receipt.gift);
  }
  const probe={to:'Destinataire'.padEnd(30,'x')+'\u{1D400}',from:'Signature'.padEnd(30,'y')+'\u{1D400}',
    message:'Test\t<em>Balise</em>\r\nété'.padEnd(178,'z')+'\u{1D400}',lang:'en'};
  const english=verify(await send(probe));
  assert(english.includes('id="present" lang="en"'));
  assert(english.includes(probe.to)&&english.includes(probe.from)&&!english.includes('<em>Balise</em>'));
  assert(english.includes('&lt;em&gt;Balise&lt;/em&gt;'),'Les chevrons doivent rester du texte.');
  const auto=verify(await send({to:lou.to,message:lou.message}));
  const result=await send(lou),page=verify(result);
  assert(page.includes('id="present" lang="fr"')&&page.includes(lou.to)&&page.includes(lou.message)&&!page.includes(probe.from));
  assert(auto===page,'Le français par défaut et la signature absente doivent produire la même carte.');
  assert(!text(normal.page).includes(lou.message)&&!text(normal.console).includes(lou.message));
  assert.equal(verify(await send({...lou,reveal:'start'})),page);
  const surprise=verify(await send({...probe,reveal:'first_goal'}));
  assert(surprise.includes('id="presentRead"')&&surprise.includes('id="presentMessage" dir="auto" hidden'));
  assert(!surprise.includes('<em>Balise</em>')&&!page.includes('id="presentRead"'));
  assert(!verify(await send({to:'Lou',reveal:'first_goal'})).includes('id="presentRead"'));
  assert(text(input)===source,'La recette d’origine a changé.');
  copyFileSync(result.gift,target,constants.COPYFILE_EXCL);
  assert(text(target)===page);
  console.log('Six parcours vérifiés. Jeu, console, recette et preuves inchangés.');
  console.log('Contrôles MCP',root);
  console.log('Jeu à offrir',target);
}finally{
  await client.close();
}
