// The pilot only supplies the same quantized buttons as a player. Never ship solve() to the browser.
import {isDeepStrictEqual} from 'node:util';
import {progress} from './progress.js';
import {engineIds as ids} from './catalog.js';
const snapshot=s=>JSON.parse(JSON.stringify(s));
export function variants(config,i){
  const found=new Set(config.games.flatMap((c,j)=>c.routes.filter(r=>r.to===i+1).flatMap(r=>c.carry?variants(config,j):[r.gift])));
  return found.size?[...found]:[config.games[i].trait];
}
export function scenarios(c){
  const paths=c.saga||c.alternate||c.id==='crossing'?[false,true]:[false];
  return paths.flatMap(peace=>c.stop?[{peace,seek:false},{peace,seek:true}]:[{peace}]);
}
export async function pilot(c,{record=false,peace=false,seek=peace}={}){
  if(!ids.includes(c.id))throw Error('Moteur inconnu.');
  const m=await import('./'+c.id+'.js'),state=m.create(c),frames=[],times=[];
  const records=new Map(),storage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
  function resume(){
    return progress({mode:'library',games:[c]},'test',msg=>{throw Error(msg)},storage).setup(0,m);
  }
  let live=resume(),changed=0,total=0,checkpoints=0;
  if(state.stage!==0||state.status!=='playing')throw Error('Départ invalide');
  for(;total<60*180&&state.status==='playing';total++){
    const u=m.solve(snapshot(state),c,peace,seek);
    const input={x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b};
    if(![-1,0,1].includes(input.x)||![-1,0,1].includes(input.y))throw Error('Entrée non numérique à la trame '+total);
    if(record)frames.push(input);
    if(state.mode==='setback')break;
    m.step(state,input,c);
    m.step(live.state,input,live.c);
    live.append(input);
    if(state.stage!==changed){
      if(state.stage!==changed+1)throw Error('Évolution sautée.');
      if(state.stage<3){
        live.checkpoint();
        live=resume();
        if(live.resumed&&isDeepStrictEqual(snapshot(live.state),snapshot(state)))checkpoints++;
      }
      changed=state.stage; times.push(total+1);
    }
  }
  const won=state.status==='won'&&changed===3&&total>0&&(!c.saga||state.fin===(peace?'peace':'won'));
  const restored=checkpoints===2&&isDeepStrictEqual(snapshot(live.state),snapshot(state));
  const result={id:c.id,seed:c.seed,difficulty:c.difficulty,trait:c.trait,won,restored,checkpoints,steps:total,stages:times,seconds:Math.round(total/6)/10};
  if(c.id==='crossing'){
    result.won=won&&state.freed===peace&&state.fin===(peace?'song':'winch');
    Object.assign(result,{ending:state.fin,falls:state.falls,grapples:state.grabs,misses:state.misses});
  }
  if(c.saga)Object.assign(result,{ending:state.fin,trust:state.trust,bag:state.bag,turns:state.duel?.round-1});
  if(c.alternate){
    result.ending=state.fin;
    if(c.stop)result.keepsake=!!state.keepsake;
    result.won=won&&state.fin===(peace?'alt':'main')&&(!c.stop||state.keepsake===seek);
  }
  if(!result.won||!restored)result.diagnostic=m.hud(state,c);
  if(record)result.frames=frames;
  return result;
}
export async function playtest(config){
  const runs=[];
  for(const [i,c] of config.games.entries()){
    for(const trait of variants(config,i))for(const goal of scenarios(c))runs.push({mission:i+1,...await pilot({...c,trait},goal)});
  }
  return {passed:runs.every(r=>r.won&&r.restored),runs};
}
