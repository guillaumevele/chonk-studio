import {z} from 'zod';
import {readFileSync as read,writeFileSync as write,renameSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {canonical,compile} from './catalog.js';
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
   game.step(s,idle?{x:0,y:0,a:false,b:false}:{x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b},config);
 }
 return {phase,lapses,steps,won:s.status==='won'&&s.stage===3&&(!c.stop||s.keepsake===seek)&&(!expected||s.fin===expected)};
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
export async function pipeline(root,source,{optimize,job,resume,batch=2,passes=3,prepareOnly=false}){
 const dir=join(root,'production',job),state=join(dir,'travail.json');
 if(!resume){
  const original=canonical(source||JSON.parse(read(new URL('../roman.json',import.meta.url),'utf8')));
  compile(original);
  mkdirSync(dir,{recursive:true});
  write(join(dir,'original.json'),JSON.stringify(original,null,2),{flag:'wx'});
  atomic(state,{format:3,optimize,batch,passes,original});
 }
 const saved=JSON.parse(read(state,'utf8'));
 if(saved.format!==3||saved.optimize!==optimize)throw Error('Ce lot appartient à un autre outil ou format.');
 batch=options.batch.unwrap().parse(saved.batch);passes=options.passes.unwrap().parse(saved.passes);
 let p=canonical(saved.original);
 const total=compile(p).games.length;
 if(prepareOnly)return {job,dir,done:false,chapters:0,total};
 let done=0,computed=0,revised=0,stable=0,probes=0,initial=0;
 for(let i=0;i<total;i++){
   const file=join(dir,'chapitre-'+(i+1)+'.json');
   let report;
   if(existsSync(file))report=JSON.parse(read(file,'utf8'));
   else{
     if(computed>=batch)break;
     const config=compile(p),c=config.games[i],samples=optimize?4:passes;
     const before=await inspect(config,i,samples);
     if(!before.passed)throw Error('Échec du parcours initial '+(i+1)+' '+JSON.stringify(before.reason));
     let best=before;
     const attempts=[];
     if(optimize)for(let k=1;k<=passes;k++){
       if(before.wins===before.attempts)break;
       const next=structuredClone(p);
       const change=c.id==='fog'&&k===1&&c.rules?.grip===undefined?{grip:7}:{seed:1+(c.seed-1+k*7919)%2147483647};
       candidate(next,i,change);
       let test;
       try{test=compile(next)}catch(e){attempts.push({refused:e.message});continue}
       const run=await inspect(test,i,samples);run.change=change;attempts.push(run);
       if(improves(run,before)&&run.wins>best.wins)best=run;
       if(best.wins===before.attempts)break;
     }
     report={chapter:i+1,id:c.id,title:c.title,before,attempts,selected:attempts.indexOf(best)};
     atomic(file,report);computed++;
   }
   const best=report.selected===-1?report.before:report.attempts[report.selected];
   if(!best?.passed)throw Error('Rapport invalide au chapitre '+(i+1));
   if(best.change){candidate(p,i,best.change);revised++}
   stable+=best.wins;probes+=best.attempts;initial+=report.before.wins;done++;
 }
 const complete=done===total;
 const receipt={job,dir,done:complete,chapters:done,total,revised,initial,stable,probes};
 atomic(join(dir,'bilan.json'),receipt);
 if(complete){
  compile(p);atomic(join(dir,'version.json'),p);
  return {...receipt,project:p};
 }
 return receipt;
}
