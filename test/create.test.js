import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { verifierFichier } from '../kit/verifier.mjs';

const client = new Client({name:'chonk-test',version:'1'});
const entry = fileURLToPath(new URL('../src/index.js',import.meta.url));
const call = (name,args)=>client.callTool({name,arguments:args});
async function ok(name,args) {
  const response=await call(name,args);
  assert.ok(!response.isError,response.content[0].text);
  return JSON.parse(response.content[0].text);
}
const png = path => assert.equal(readFileSync(path).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
let example;
before(async ()=>{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[entry]}));
  ({example}=await ok('start',{idea:'Un chat dans la brume'}));
});
after(()=>client.close());

test('stdio exposes the neutral guide and the original capabilities',async ()=>{
  const {tools}=await client.listTools();
  assert.equal(tools.length,17);
  for (const t of tools) assert.doesNotMatch(t.name+' '+t.description,/mistral/i);
  assert.equal(example.character.theme,'chonk');
  const {themes}=await ok('palette',{});
  for (const style of Object.keys(themes)) {
    const preview=await ok('theme',{style,type:'les-deux',nom_fichier:'theme'});
    assert.deepEqual(preview.palette.couleurs,themes[style].couleurs);
    png(preview.fichiers.motif);
    png(preview.fichiers.personnage);
  }
  assert.equal((await call('theme',{nom_fichier:'../escape',type:'motif'})).isError,true);
});

test('rejects invalid sprites, misplaced hazards, bad rows and stale drafts', async ()=>{
  const {character,level}=example;
  for (const input of [
    {}, {character:{...character,pixels:Array(8).fill('........')}},
    {character:{...character,pixels:['00000000',...Array(6).fill('........'),'.......2']}},
    {character:{...character,pixels:['00000X00',...character.pixels.slice(1)]}},
    {level:{...level,id:'../escape'}},{level:{...level,notes:[8,8]}},
    {level:{...level,gaps:[10,13]}},{level:{...level,spikes:[19]}},
    {level:{...level,spikes:[100]}},{level:{...level,notes:[19,36]}},
  ]) {
    const r=await call('validate_creation',input);
    assert.equal(r.isError,true,JSON.stringify(input));
    assert.ok(r.content[0].text.length>10);
  }
  for(const name of ['render_creation','export_creation'])
    assert.equal((await call(name,{draft:'expired'})).isError,true);
});

test('sprite alone and course alone both produce session drafts',async ()=>{
  const {character,level}=example;
  const a=await ok('validate_creation',{character:{...character,theme:'mistral'}});
  const b=await ok('validate_creation',{level});
  // A saved pre-rename cartridge must keep its palette and expose the new public name.
  assert.equal(a.theme,'ember');
  const current=await ok('validate_creation',{character:{...character,theme:'ember'}});
  const oldArt=await ok('render_creation',{draft:a.draft});
  const newArt=await ok('render_creation',{draft:current.draft});
  assert.deepEqual(readFileSync(oldArt.character),readFileSync(newArt.character));
  assert.equal(b.theme,'chonk');
  assert.notEqual(a.draft,b.draft);
  for(const path of Object.values(await ok('render_creation',{draft:a.draft}))) png(path);
});

test('exports verified kit files, matching PNGs and a safe native four-stage game',async ()=>{
  const level={...example.level,title:'</script>',sky:'night',width:60,notes:[7,50],gaps:[16],spikes:[35]};
  const character={...example.character,theme:'echo',name:'echo_2'};
  const {draft,info}=await ok('validate_creation',{character,level});
  assert.match(info,/états/);
  const files=await ok('render_creation',{draft});
  const exported=await ok('export_creation',{draft});
  for (const field of ['character','level']) {
    png(files[field]);
    assert.deepEqual(readFileSync(files[field]),readFileSync(exported.preview[field]));
  }
  for(const file of ['sprite.json','niveau.json'])
    assert.deepEqual(verifierFichier(join(exported.dir,file)).fautes,[]);
  const data=JSON.parse(readFileSync(exported.levels));
  assert.equal(data.niveaux.length,4);
  const first=data.niveaux[0];
  assert.deepEqual(first.vides,[[128,152]]);
  assert.deepEqual(first.pieges,[284]);
  assert.deepEqual(first.notes,[60,404]);
  assert.equal(first.fin,460);
  assert.equal(data.p.nom,'echo_2');
  assert.equal(data.p.palette[1].toLowerCase(),'#486dae');
  assert.equal(data.niveaux[3].boss,3);
  assert.ok(readFileSync(join(exported.dir,'jeu.js'),'utf8').includes(JSON.stringify(character.pixels)));
  const html=readFileSync(exported.page,'utf8');
  assert.ok(!html.includes('"</script>"'));
  assert.ok(html.includes('function monter('));
  assert.notEqual((await ok('export_creation',{draft})).dir,exported.dir);
});
