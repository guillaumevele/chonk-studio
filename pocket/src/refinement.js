// Edition of a complete recipe. The old robustness search remains in pipeline.js.
// Keep presentation, authorship, routes, seeds and all explicit author choices.
// The remix is an alternative, never a replacement or a rating of artistic merit.
import {compile,canonical,switches} from '../worlds/catalog.js';
import {playtest,variants} from '../worlds/prove.js';
import {saveKey} from '../worlds/render.js';
import {isDeepStrictEqual as same} from 'node:util';

// Fixed, schema-bounded gameplay fields only. Paths describe zero-based JSON
// positions, never instructions to traverse an arbitrary object or filesystem.
function gameplayDiff(family,before,after){
  const diff=[];
  function compare(prefix,a,b,keys){
    for(const key of keys){
      const left=a?.[key],right=b?.[key];
      if(!same(left,right))diff.push({path:prefix+key,
        before:left===undefined?{absent:true}:left,after:right===undefined?{absent:true}:right});
    }
  }
  if(family==='arcade')compare('',before,after,['seed','level','cushion']);
  else if(before.mode==='rpg')compare('',before,after,['workbench']);
  else before.missions.forEach((m,i)=>{
    const next=after.missions[i],prefix='missions['+i+'].';
    compare(prefix+'rules.',m.rules,next.rules,switches[m.id]||[]);
    if(m.id==='rpg')compare(prefix+'episode.',m.episode,next.episode,['workbench']);
    if(m.id==='escale')compare(prefix+'stop.',m.stop,next.stop,['biome','variant','weather']);
  });
  return diff;
}

function proposals(m,c,quick){
  const rules=m.rules||{};
  const offer=(title,patch)=>Object.keys(patch).some(k=>rules[k]!=null)?null:
    {title,edit:{rules:{...rules,...patch}}};
  switch(c.id){
    case 'watch':return [
      offer('Billetterie et rotation des armes à chaque élimination',{station:'hall',arsenal:'ladder'}),
      offer('Défense de la billetterie',{station:'hall'}),
      offer('Rotation des armes',{arsenal:'ladder'}),offer('Une seule vie',{survival:true})];
    case 'swim':return [offer('Filet à amarrer, appel et escorte',{rescue:'expedition'}),offer('Courant puissant',{current:3})];
    case 'race':return [rules.circuit===2?offer('Neige évolutive au col',{snow:'tracks'}):null,offer('Circuit de nuit',{circuit:3}),offer('Virages du col',{circuit:2}),offer('Turbo prolongé',{turbo:3})];
    case 'forge':return [offer('Parades successives',{armor:3}),offer('Contre en esquive',{style:'dodge'})];
    case 'bloom':return [offer('Grands bassins à relier',{garden:3})];
    case 'soar':return [offer('Nouvelle force de vent',{wind:c.seed%3===2?2:3})];
    case 'village':return [offer('Récoltes doubles sous la pluie',{climate:3})];
    case 'brawl':return [offer('Ravitaillement renforcé',{supplies:3})];
    case 'pulse':return [offer('Tirs en éventail',{volley:3})];
    case 'crossing':return [offer('Signal en six notes',{signal:'ABAABB'})];
    case 'fog':return [offer('Nouvelle fréquence et relâchement plus tolérant',{frequency:4,grip:6}),offer('Tolérance de six images',{grip:6})];
    case 'fold':return [offer('Arches alternées',{arches:'101'}),offer('Autre polarité',{arches:'010'})];
    case 'reef':return [offer('Départ bas et refuge en hauteur',{firstShot:'low',shelter:'high'}),offer('Refuge bas',{shelter:'low'})];
    case 'beat':return [offer('Aiguillages syncopés',{tracks:'UDDUUDUDU'}),offer('Final accéléré',{tempo:126})];
    case 'moon':return [offer('Raccourcis de soin déplacés',{healing:'DUD'}),offer('Soin sur les hauteurs',{healing:'UDU'})];
    case 'echo':return [offer('Deux motifs en miroir',{songs:['ABBA','BAAB']})];
    case 'tide':return [offer('Départ à marée haute',{water:'high'}),offer('Départ à marée basse',{water:'low'})];
    case 'rpg':{
      const ep=quick?m:m.episode||{};
      return ep.workbench!=null?[]:[{title:'Atelier à inclinaison avant le duel',edit:quick?{workbench:true}:{episode:{...ep,workbench:true}}}];
    }
    case 'escale':return m.stop?[]:[{title:'Duo de cloches au crépuscule',edit:{stop:{...c.stop,biome:'dusk',variant:'duet'}}}];
    default:return [];
  }
}
function summary(report,i){
  const runs=report.runs.filter(r=>r.mission===i+1);
  const blind=report.challenge.cases.filter(r=>r.mission===i+1);
  return {routes:runs.map(r=>({trait:r.trait,ending:r.ending,keepsake:r.keepsake,steps:r.steps,stages:r.stages})),
    shortcuts:blind.flatMap(r=>r.shortcuts.map(p=>r.trait+'/'+p))};
}
// Isolate the changed chapter but exercise every trait reaching it.
// The final export then replays the complete campaign with its actual graph.
async function measure(config,i){
  const runs=[],cases=[];
  for(const trait of variants(config,i)){
    const c={...config.games[i],routes:[],trait};
    const report=await playtest({mode:'library',games:[c]},{challenge:true});
    if(!report.passed)return null;
    runs.push(...report.runs);cases.push(...report.challenge.cases);
  }
  return summary({runs,challenge:{cases}},0);
}
function reject(before,after){
  if(!after)return 'Échec de partie ou de reprise';
  if(after.shortcuts.some(s=>!before.shortcuts.includes(s)))return 'Victoire supplémentaire par répétition';
  if(after.routes.length!==before.routes.length||after.routes.some((r,i)=>{
    const p=before.routes[i];
    return p.trait!==r.trait||p.ending!==r.ending||p.keepsake!==r.keepsake;
  }))return 'Route ou souvenir perdu';
  return null;
}
// A failed second export must still point back to the verified edition.
// Do not confuse an unvalidated output with an accepted variant.
async function withReceipts(family,edition,publish,run){
  const files=[];
  const tracked=async project=>{
    const result=await publish(project);
    const {report,recipe,...paths}=result;
    files.push(paths);
    return result;
  };
  try{
    const receipt=await run(tracked);
    return {...receipt,status:edition==='remix'&&!receipt.variant?'unchanged':'complete'};
  }catch(error){
    if(edition!=='remix'||!files.length)throw error;
    return {family,edition,status:'incomplete',compatible:files[0],unverified:files.slice(1),
      changes:[],error:error.message.slice(0,600)};
  }
}
export function refineWorld(project,edition,selection,publish){
  return withReceipts('world',edition,publish,save=>worldEdition(project,edition,selection,save));
}
async function worldEdition(project,edition,selection,publish){
  const config=compile(project),quick=project.mode==='rpg';
  const chosen=new Set(selection||config.games.map((_,i)=>i+1));
  if(chosen.size!==(selection||config.games).length||[...chosen].some(n=>!config.games[n-1]))
    throw Error('Choisir des numéros de mission distincts présents dans ce projet.');
  const {report,...compatible}=await publish(project);
  if(compatible.key!==saveKey(config))throw Error('Clé du projet modifiée.');
  let current=project;
  const changes=[],missions=[];
  for(const [i,c] of config.games.entries()){
    const m=quick?current:current.missions[i],before=summary(report,i);
    const options=proposals(m,c,quick).filter(Boolean);
    const line={number:i+1,id:c.id,title:c.title,before,options:options.map(o=>o.title),rejected:[]};
    missions.push(line);
    if(edition!=='remix'||!chosen.has(i+1))continue;
    for(const {title,edit} of options){
      const next=structuredClone(current);
      Object.assign(quick?next:next.missions[i],edit);
      let compiled;
      try{compiled=compile(next)}catch(e){line.rejected.push({title,reason:e.message});continue}
      const after=await measure(compiled,i);
      const reason=reject(before,after);
      if(reason){line.rejected.push({title,reason});continue}
      current=next;
      changes.push({number:i+1,id:c.id,title,edit,after});
      break;
    }
  }
  const receipt={family:'world',edition,compatible,missions,changes};
  if(changes.length){
    const changed=canonical(current);
    // A remix must never import progress from an older campaign branch.
    delete changed.prior;
    changed.projectId='remix-'+saveKey(compile(changed));
    if(saveKey(compile(changed))===compatible.key)throw Error('Clé non isolée.');
    const {report:proof,...variant}=await publish(changed);
    for(const change of changes){
      if(!same(change.after,summary(proof,change.number-1)))throw Error('Relecture différente à la mission '+change.number);
    }
    receipt.variant=variant;
    receipt.diff=gameplayDiff('world',project,changed);
    receipt.restoreProject=compatible.project;
  }
  return receipt;
}

export function refineArcade(recipe,edition,publish){
  return withReceipts('arcade',edition,publish,save=>arcadeEdition(recipe,edition,save));
}
async function arcadeEdition(recipe,edition,publish){
  const {report,...compatible}=await publish(recipe);
  const trials=r=>r.trials.map(t=>({id:t.id,clear:t.pilot.firstClear,mastery:t.pilot.firstMastery,score:t.pilot.score}));
  const receipt={family:'arcade',edition,compatible,changes:[],trials:trials(report)};
  if(edition==='remix'){
    const gold=['bank','midnight'].includes(recipe.game)&&!recipe.cushion;
    const edit={seed:1+(recipe.seed+7918)%2147483647,...(gold?{cushion:'gold'}:{level:recipe.level===3?2:recipe.level+1})};
    const changed={...recipe,...edit};
    const {report:proof,...variant}=await publish(changed);
    receipt.diff=gameplayDiff('arcade',recipe,changed);
    receipt.restoreProject=compatible.project;
    receipt.variant=variant;
    receipt.changes.push({id:recipe.game,title:gold?'Bande dorée':'Variante de niveau',edit,after:trials(proof)});
  }
  return receipt;
}
