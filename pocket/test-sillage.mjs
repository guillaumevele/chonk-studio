import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,copyFileSync as copy,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {compile} from './worlds/catalog.js';
import {compose} from './worlds/compose.js';
import {createHash} from 'node:crypto';
const out=resolve(process.argv[2]||'Echappees');
const json=p=>JSON.parse(read(p,'utf8'));
const digest=p=>createHash('sha256').update(read(p)).digest('hex');
const original=digest('roman.json');
const report=join(out,'Rapports');
mkdirSync(report,{recursive:true});
function invoke(...args){
 const run=spawnSync(process.execPath,['production.mjs',...args],{encoding:'utf8'});
 const stopped=args.includes('--lots=1');
 if(run.status!==(stopped?2:0))throw Error(run.stderr+run.stdout);
 assert.ok(run.stdout.trim());
 if(stopped)assert(run.stderr.includes('job='+JSON.parse(run.stdout.trim()).job));
 return run.stdout.trim().split(/\r?\n/).map(x=>JSON.parse(x));
}
const max=compile(compose({mode:'studio',games:Array(24).fill('soar'),format:'campaign'}));
assert.equal(max.games[22].routes[0].to,24);
assert.throws(()=>compose({mode:'studio',games:Array(25).fill('bloom')}));
for(const sub of ['Jeux','Pocket-Stick','Recettes'])mkdirSync(join(out,sub),{recursive:true});
const [start]=invoke('expand','demo','--passes=5','--batch=3','--lots=1');
assert(!start.done&&start.chapters===3);
const first=join(start.dir,'chapitre-1.json'),checkpoint=digest(first);
const logs=invoke('expand','job='+start.job);
const final=logs.at(-1);
assert.equal(final.done,true);assert.equal(final.total,24);
assert.equal(final.job,start.job);assert.equal(digest(first),checkpoint);assert.equal(digest('roman.json'),original);
const c=json(final.output.project),input=json('roman.json');
const touched=[];
for(const [i,m] of c.missions.entries()){
 if(i%2){
  const old=input.missions[(i-1)/2];
  if(m.rules?.grip!==old.rules?.grip){assert.equal(m.id,'fog');assert.equal(m.rules.grip,7);touched.push(i+1)}
  assert.deepEqual(m,touched.includes(i+1)?{...old,rules:{...old.rules,grip:7}}:old);
 }else assert(m.id==='escale'&&m.stop?.treasure&&m.carry);
 copy(join(start.dir,'chapitre-'+(i+1)+'.json'),join(report,'chapitre-'+(i+1)+'.json'));
}
assert.deepEqual(touched,[2,20]);assert.equal(final.revised,2);assert.equal(final.stable,256);assert.equal(final.probes,256);
const probes=invoke('produce',final.output.project,'--passes=8','--batch=4').at(-1);
assert.equal(probes.done,true);assert.equal(probes.probes,512);
console.log('Reprise OK',touched,'avant',final.initial,'après',final.stable,'sur',final.probes,'contre-épreuve',probes.stable,'/',probes.probes);
assert.equal(probes.stable,probes.probes);
const clean=({done,chapters,total,revised,initial,stable,probes})=>({done,chapters,total,revised,initial,stable,probes});
write(join(report,'production.json'),JSON.stringify({lots:[start,...logs].map(clean),contreEpreuve:clean(probes)},null,2));
const stem='La-ville-qui-oubliait-la-mer-VIII';
const outgame=join(out,'Jeux',stem+'.html');
copy(final.output.page,outgame);
copy(final.output.console,join(out,'Pocket-Stick',stem+'.html'));
copy(final.output.project,join(out,'Recettes',stem+'.json'));
copy('roman.json',join(out,'Recettes','Roman-original.json'));
copy(final.output.proof,join(out,'Recettes',stem+'-parcours.json'));
const runs=json(final.output.proof).runs;
assert.equal(runs.length,64);assert.ok(runs.every(r=>r.won&&r.restored));
for(let i=1;i<=23;i+=2)assert.equal(new Set(runs.filter(r=>r.mission===i).map(r=>r.ending+Number(r.keepsake))).size,4);
const time=(alt,seek)=>c.missions.reduce((n,m,i)=>n+runs.find(r=>r.mission===i+1&&(!m.stop||r.keepsake===seek)&&(!['main','alt'].includes(r.ending)||r.ending===(alt?'alt':'main'))).steps,0)/60;
const durations={principal:time(false,false),principalAvecSouvenirs:time(false,true),autre:time(true,false),autreAvecSouvenirs:time(true,true)};
write(join(report,'durees-pilote-secondes.json'),JSON.stringify(durations,null,2));
copy('escales.json',join(out,'Recettes','escales.json'));
console.log('Chapitres',c.missions.length,'parcours',runs.length,'secondes du pilote',durations);
