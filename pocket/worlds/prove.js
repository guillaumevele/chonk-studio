// The pilot only supplies the same quantized buttons as a player. Never ship solve() to the browser.
import {testFlight} from './aerobatics.js';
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
const discovered={race:z=>z.visits>0,swim:z=>z.rung,soar:z=>z.visits>0,brawl:z=>z.gold,pulse:z=>z.visits>0,watch:z=>z.visits>0};
export async function pilot(c,{record=false,peace=false,seek=peace}={}){
  if(!ids.includes(c.id))throw Error('Unknown game engine.');
  const m=await import('./'+c.id+'.js'),state=m.create(c),frames=[],times=[];
  const records=new Map(),storage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
  function resume(){
    return progress({mode:'library',games:[c]},'test',msg=>{throw Error(msg)},storage).setup(0,m);
  }
  let live=resume(),changed=0,total=0,checkpoints=0;
  if(state.stage!==0||state.status!=='playing')throw Error('Invalid start');
  for(;total<60*180&&state.status==='playing';total++){
    const u=m.solve(snapshot(state),c,peace,seek);
    const input=testFlight(c,state,peace,{x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b});
    if(![-1,0,1].includes(input.x)||![-1,0,1].includes(input.y))throw Error('Non-digital input at frame '+total);
    if(record)frames.push(input);
    if(state.mode==='setback')break;
    m.step(state,input,c);
    m.step(live.state,input,live.c);
    live.append(input);
    if(state.stage!==changed){
      if(state.stage!==changed+1)throw Error('A stage was skipped.');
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
  if(c.id==='swim'&&state.rescue){
    result.rescue={net:state.moored?'secured':'drifting',notes:state.notes,scares:state.scares,airResets:state.misses,passed:state.passed};
    result.won=result.won&&state.moored===peace&&state.notes===3&&state.passed;
  }
  if(c.id==='soar'){
    result.loops=state.loops;
    result.won=result.won&&state.loops===(peace?3:0);
  }
  // On its main route the pilot must reach the secret. A secret nobody
  // can find, or a hamlet nobody can finish, is a broken promise.
  if(state.secret){
    result.secret=discovered[c.id](state.secret)?'found':'left alone';
    if(result.secret!=='found'&&!peace)result.won=false;
  }
  if(state.build){
    result.built=state.build.sites.filter(q=>q.step===3).length;
    result.won=result.won&&result.built===state.build.sites.length;
  }
  if(!result.won||!restored)result.diagnostic=m.hud(state,c);
  if(record)result.frames=frames;
  return result;
}
// All patterns start with one neutral tick to clear the reader's launch latch.
// Only simulation ticks count, excluding UI pauses and the race countdown.
const limit=60*180;
const patterns=['idle','holdA','holdB','tapA','tapB','alternateAB','rightA','holdAB'];
function blindInput(pattern,t){
  const phase=(t-1)%18;
  return {
    x:t&&pattern==='rightA'?1:0,y:0,
    a:t>0&&(pattern==='holdA'||pattern==='holdAB'||pattern==='rightA'||(pattern==='tapA'||pattern==='alternateAB')&&phase<6),
    b:t>0&&(pattern==='holdB'||pattern==='holdAB'||pattern==='tapB'&&phase<6||pattern==='alternateAB'&&phase>=9&&phase<15)
  };
}
// Sample actual engine states after step, never infer an action from a button.
const effects={
  fog:['carrying','shield'],fold:['ride','following'],reef:['slash','calling'],
  beat:['flash'],moon:['air'],echo:['pulse'],tide:['valve'],rpg:['duel'],
  crossing:['hook'],soar:['land','drop','loop'],bloom:['guide','jump'],
  forge:['attack','guard','dash'],escale:['moving','dialog'],village:['moving','dialog'],
  swim:['cut'],pulse:['guarding','flare'],brawl:['attack','dash'],
  race:['boost','slip','shield'],watch:['fire','wave']
};
function blindTrial(m,c,pattern){
  const s=m.create(c),stages=[],effectFrames={},fields=effects[c.id]||[];
  let steps=0;
  while(steps<limit&&s.status==='playing'){
    const stage=s.stage;
    m.step(s,blindInput(pattern,steps),c);
    steps++;
    for(const key of fields){
      // Beat stores an absolute expiry time. RPG keeps the duel on the retry screen.
      const active=key==='flash'?s.flash>s.time:key==='duel'?s.mode==='duel':s[key];
      if(active)effectFrames[key]=(effectFrames[key]||0)+1;
    }
    if(s.stage>stage)stages.push(steps);
  }
  const won=s.status==='won'&&s.stage===3;
  return {pattern,steps,stages,effectFrames,status:s.status==='playing'?'limit':s.status,won,ending:won?s.fin||'won':null};
}
async function compare(c,mission,pilots){
  const m=await import('./'+c.id+'.js');
  const trials=patterns.map(pattern=>blindTrial(m,c,pattern));
  const shortcuts=trials.filter(t=>t.won).map(t=>t.pattern);
  const wins=pilots.filter(r=>r.won),best=trials.reduce((a,b)=>a.stages.length>=b.stages.length?a:b);
  const advice=shortcuts.length?
    'Replay '+shortcuts.join(', ')+'. Check whether this win is intended. If not, require a choice based on a visible signal and test again.':
    !wins.length?'Review the first stage the test driver missed before tuning the difficulty.':
    best.stages.length?'Replay '+best.pattern+' and check the choice required at stage '+best.stages.length+'.':
    'Have someone try the first stage without help, to check that the expected move is understood.';
  return {mission,id:c.id,trait:c.trait,tracked:effects[c.id]||[],pilotWins:wins.length,pilotAttempts:pilots.length,
    fastestPilotSteps:wins.length?Math.min(...wins.map(r=>r.steps)):null,shortcuts,advice,trials};
}
export async function playtest(config,{challenge=false}={}){
  const runs=[],cases=[];
  for(const [i,c] of config.games.entries()){
    for(const trait of variants(config,i)){
      const start=runs.length;
      for(const goal of scenarios(c))runs.push({mission:i+1,...await pilot({...c,trait},goal)});
      if(challenge)cases.push(await compare({...c,trait},i+1,runs.slice(start)));
    }
  }
  const report={passed:runs.every(r=>r.won&&r.restored),runs};
  if(challenge)report.challenge={maxSteps:limit,hz:60,
    protocol:'One neutral frame, then fixed controls. tapA and tapB press for 6 frames out of 18. alternateAB adds B to tapA, 9 frames later. rightA holds right and A. Menus and countdown excluded.',
    limits:'Any winning ending counts. The test driver aims for specific endings. effectFrames counts the active frames after each step for the tracked states. A missing key means zero for these states. These trials measure neither fun nor every strategy.',
    cases};
  return report;
}
