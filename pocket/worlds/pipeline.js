import {z} from 'zod';
import {readFileSync as read,writeFileSync as write,renameSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {canonical,compile} from './catalog.js';
import {testFlight} from './aerobatics.js';
import {variants,pilot,scenarios} from './prove.js';
export const options={
  job:z.string().uuid().optional().describe('Reprise d’une passe locale. Utiliser uniquement cet identifiant.'),
  batch:z.number().int().min(1).max(4).optional().describe('Chapitres par appel. Deux par défaut.'),
  passes:z.number().int().min(1).max(8).optional().describe('Doses de perturbation ou variantes. Trois par défaut.')
};
function atomic(file,data){
 const tmp=file+'.'+randomUUID();
 write(tmp,JSON.stringify(data,null,2),{flag:'wx'});
 renameSync(tmp,file);
}
// Probe occasional lost input frames with a closed-loop controller. It must still find the same ending.
// This is sensitivity to the specified perturbations, not a human difficulty rating.
async function probe(c,trait,{peace,seek},expected,phase){
 const game=await import('./'+c.id+'.js'),config={...c,trait},s=game.create(config);
 const period=103+phase*6;
 let lapses=0,steps=0;
 for(;steps<10800&&s.status==='playing'&&s.mode!=='setback';steps++){
   const u=game.solve(s,config,peace,seek);
   const idle=(steps+phase*37)%period<3+phase%5;
   if(idle&&(u.x||u.y||u.a||u.b))lapses++;
   game.step(s,idle?{x:0,y:0,a:false,b:false}:testFlight(c,s,peace,{x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b}),config);
 }
 const aerobatics=c.id==='soar'?{loops:s.loops}:{};
 return {phase,lapses,steps,...aerobatics,won:(c.id!=='soar'||s.loops===(peace?3:0))&&s.status==='won'&&s.stage===3&&(!c.stop||s.keepsake===seek)&&(!expected||s.fin===expected)};
}
async function inspect(config,i,passes){
 const c=config.games[i],routes=[];
 for(const trait of variants(config,i))for(const goal of scenarios(c)){
   const r=await pilot({...c,trait},goal);
   if(!r.won||!r.restored)return {seed:c.seed,passed:false,reason:r};
   const tests=[];
   for(let p=0;p<passes;p++)tests.push(await probe(c,trait,goal,r.ending,p));
   routes.push({trait,keepsake:r.keepsake,ending:r.ending,steps:r.steps,checkpoints:r.checkpoints,tests});
 }
 const tests=routes.flatMap(r=>r.tests);
 return {seed:c.seed,passed:true,wins:tests.filter(t=>t.won).length,attempts:tests.length,routes};
}
function improves(after,before){
 return after.passed&&after.wins>before.wins&&after.routes.every((r,i)=>{
  const prior=before.routes[i];
  return prior.ending===r.ending&&prior.keepsake===r.keepsake&&r.steps>=prior.steps*.90&&r.tests.every((t,j)=>t.won||!prior.tests[j].won);
 });
}
function candidate(p,i,change){
 const m=p.mode==='rpg'?p:p.missions[i];
 if(change.grip!==undefined)m.rules={...m.rules,grip:change.grip};
 else if(m.id==='rpg')m.episode={...m.episode,seed:change.seed};else m.seed=change.seed;
}
// Detect stale or mixed local files, not malicious writers with access to the folder.
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const engine=digest(readdirSync(new URL('.',import.meta.url),{withFileTypes:true})
 .filter(f=>f.isFile()&&f.name.endsWith('.js')).map(f=>f.name).sort()
 .map(name=>[name,digest(read(new URL(encodeURIComponent(name),import.meta.url),'utf8'))]));
function invalid(reason){
 throw Error(reason+'. Restaurer les fichiers du lot ou vérifier original.json et le renvoyer à world_create pour lancer un nouveau lot.');
}
function load(file){
 try{return JSON.parse(read(file,'utf8'))}
 catch{invalid('Fichier absent ou illisible : '+file)}
}
function manifest(job,optimize,batch,passes,original){
 const settings={format:4,job,engine,optimize,batch,passes,original};
 return {...settings,seal:digest(settings)};
}
// Match the exact traversal order of inspect() without replaying the simulation.
function validateRoutes(run,config,i,samples){
 const c=config.games[i],traits=variants(config,i),goals=scenarios(c);
 const length=traits.length*goals.length;
 if(run?.passed!==true||run.attempts!==length*samples||
    !Array.isArray(run.routes)||run.routes.length!==length)return false;
 let wins=0,index=0;
 const ticks=n=>Number.isInteger(n)&&n>0&&n<=10800;
 for(const trait of traits)for(const {peace,seek} of goals){
   const route=run.routes[index++];
   const ending=c.alternate?(peace?'alt':'main'):c.saga?(peace?'peace':'won'):
     c.id==='crossing'?(peace?'song':'winch'):undefined;
   if(route?.trait!==trait||route.ending!==ending||route.keepsake!==(c.stop?seek:undefined)||
      !ticks(route.steps)||route.checkpoints!==2||!Array.isArray(route.tests)||route.tests.length!==samples)return false;
   for(const [phase,t] of route.tests.entries()){
     if(t?.phase!==phase||typeof t.won!=='boolean'||!ticks(t.steps)||
        !Number.isInteger(t.lapses)||t.lapses<0||t.lapses>t.steps)return false;
     if(t.won)wins++;
   }
 }
 return run.wins===wins;
}
// Always derive variants from the current recipe, never from a saved change.
async function measureChapter(project,config,i,samples,passes,optimize){
 const c=config.games[i],before=await inspect(config,i,samples);
 if(!before.passed)throw Error('Échec du parcours initial '+(i+1)+' '+JSON.stringify(before.reason));
 let best=before;
 const attempts=[];
 if(optimize)for(let k=1;k<=passes&&best.wins<before.attempts;k++){
   const next=structuredClone(project);
   const change=c.id==='fog'&&k===1&&c.rules?.grip===undefined?{grip:7}:{seed:1+(c.seed-1+k*7919)%2147483647};
   candidate(next,i,change);
   let test;
   try{test=compile(next)}catch(e){attempts.push({refused:e.message});continue}
   const run=await inspect(test,i,samples);run.change=change;attempts.push(run);
   if(improves(run,before)&&run.wins>best.wins)best=run;
 }
 return {chapter:i+1,id:c.id,title:c.title,before,attempts,selected:attempts.indexOf(best)};
}
export async function pipeline(root,source,{optimize,job,resume,batch=2,passes=3,prepareOnly=false}){
 let dir=join(root,'production',job);
 const state=join(dir,'travail.json'),recipe=join(dir,'original.json');
 if(!resume){
  const original=canonical(source||JSON.parse(read(new URL('../roman.json',import.meta.url),'utf8')));
  compile(original);
  mkdirSync(dir,{recursive:true});
  write(recipe,JSON.stringify(original,null,2),{flag:'wx'});
  atomic(state,manifest(job,optimize,batch,passes,original));
 }
 const saved=load(state);
 if(![3,4].includes(saved?.format))invalid('Format de reprise inconnu');
 if(saved.optimize!==optimize)throw Error('Reprendre ce lot avec '+(saved.optimize?'world_optimize':'world_produce')+' et job uniquement.');
 if(!isDeepStrictEqual(load(recipe),saved.original))invalid('Recette incohérente');
 const expected=manifest(job,optimize,saved.batch,saved.passes,saved.original);
 const legacy=saved.format===3;
 if(legacy){
  // v3 reports had no binding to the recipe. Preserve them and recompute by batch.
  if(!isDeepStrictEqual(saved,{format:3,optimize,batch:saved.batch,passes:saved.passes,original:saved.original}))invalid('Format historique incohérent');
  dir=join(dir,'reprise-v4');
  const migration=join(dir,'travail.json');
  mkdirSync(dir,{recursive:true});
  if(!existsSync(migration))atomic(migration,expected);
  if(!isDeepStrictEqual(load(migration),expected))invalid('Migration différente du lot historique');
 }else if(!isDeepStrictEqual(saved,expected))invalid('Lot, paramètres ou version du moteur différents');
 batch=options.batch.unwrap().parse(saved.batch);passes=options.passes.unwrap().parse(saved.passes);
 let p=canonical(saved.original);
 const total=compile(p).games.length;
 if(prepareOnly)return {job,dir,done:false,chapters:0,total};
 let done=0,computed=0,revised=0,stable=0,probes=0,initial=0,previous=expected.seal;
 for(let i=0;i<total;i++){
   const file=join(dir,'chapitre-'+(i+1)+'.json');
   let report;
   const config=compile(p),c=config.games[i],samples=optimize?4:passes;
   if(existsSync(file)){
     const {seal,...body}=load(file)??{};
     if(seal!==digest([previous,body]))invalid('Rapport périmé ou altéré au chapitre '+(i+1));
     if(!Array.isArray(body.attempts)||body.before?.change!==undefined||body.before?.seed!==c.seed)
       invalid('Paramètres de départ incohérents au chapitre '+(i+1));
     // Replay only chapters with a variant search. Verify the whole search,
     // including rejected attempts, stopping condition and selected index.
     if(body.attempts.length||body.selected!==-1||(optimize&&body.before.wins<body.before.attempts)){
       const measured=await measureChapter(p,config,i,samples,passes,optimize);
       if(!isDeepStrictEqual(body,JSON.parse(JSON.stringify(measured))))
         invalid('Variantes non reproductibles au chapitre '+(i+1));
     }
     report={...body,seal};
   }
   else{
     if(computed>=batch)break;
     report=await measureChapter(p,config,i,samples,passes,optimize);
     report.seal=digest([previous,report]);
     atomic(file,report);computed++;
   }
   const best=report.selected===-1?report.before:report.attempts[report.selected];
   if(report.chapter!==i+1||report.id!==c.id||report.title!==c.title||
      !validateRoutes(report.before,config,i,samples)||
      (best!==report.before&&!validateRoutes(best,config,i,samples))||
      (report.selected!==-1&&(!optimize||!improves(best,report.before))))invalid('Rapport incohérent au chapitre '+(i+1));
   previous=report.seal;
   if(best.change){candidate(p,i,best.change);revised++}
   stable+=best.wins;probes+=best.attempts;initial+=report.before.wins;done++;
 }
 const complete=done===total;
 const receipt={job,dir,done:complete,chapters:done,total,revised,initial,stable,probes,
   ...(legacy?{migratedFrom:3,notice:'Rapports v3 préservés. Recalcul séparé par lots avec le même identifiant.'}:{})};
 atomic(join(dir,'bilan.json'),receipt);
 if(complete){
  compile(p);atomic(join(dir,'version.json'),p);
  return {...receipt,project:p};
 }
 return receipt;
}
