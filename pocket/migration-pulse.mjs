import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {identityOf,replayKeys} from './worlds/identity.js';
import {progress} from './worlds/progress.js';

const digest=text=>createHash('sha256').update(text).digest('hex').slice(0,32);
const base={mode:'campaign',projectId:'night',games:['soar','pulse','race','escale','swim'].map((id,i)=>({
  id,seed:40+i,trait:'agile',difficulty:2,alternate:'alt',
  ...(id==='escale'?{stop:{variant:'courier',biome:'bay'}}:{}),
  routes:i<4?[{to:i+2,gift:'agile',when:'alt'}]:[]
}))};
const keys=await replayKeys(base,digest);
assert.equal(keys.key,(await replayKeys({...base,lang:'en'},digest)).key);
const history=[[20200,8]];
const prior=JSON.stringify({index:4,levels:Object.fromEntries(base.games.map((g,i)=>[i,{
  ...(i?{from:i-1,via:i-1}:{}),difficulty:3,won:false,history,
  saved:{1:{won:true,last:{fin:'alt'},history},2:{won:false,history}}
}])),alternates:{'1-0':history,'1-0-3':history,'2-0':history,'3-1':history,'4-2-1':history}});
for(const expanded of [false,true])for(const [race,stop,pulse] of [[2,2,1],[2,1,1],[1,1,1],[1,2,1],[2,2,2]]){
  const old='pocket.u1.'+digest(identityOf(base,1,stop,race,pulse));
  const games=base.games.map((g,i)=>({...g,routes:i<4?[{to:i+3,gift:'agile',when:'alt'}]:[]}));
  const book=expanded?{...base,games:[{id:'escale',carry:true,routes:[{to:2,gift:'agile'}]},...games],
    prior:{...keys,mode:base.mode,slots:base.games.map(({id},i)=>({id,at:i+1,compatible:true}))}}:{...base,...keys};
  const dest=expanded?'expanded':keys.key,at=i=>i+Number(expanded);
  const map=new Map([[old,prior]]),messages=[];
  const load=()=>progress(book,dest,m=>messages.push(m),{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)});
  const state=load(),stored=map.get('pocket.u1.'+dest);
  assert.equal(state.initial,at(4),'The victory at difficulty 1 must still unlock the next chapter');
  const save=JSON.parse(stored);
  for(const [i,reset] of [false,pulse===1,race===1,stop===1,false].entries()){
    const entry=state.get(at(i));
    assert.equal(entry.difficulty,3);
    assert.deepEqual(entry.saved[1].last,{fin:'alt'});
    for(const run of [entry,entry.saved[1],entry.saved[2]])assert.deepEqual(run.history,reset?[]:history);
  }
  for(const [i,j,level,reset] of [[1,0,'',pulse===1],[1,0,'-3',pulse===1],[2,0,'',race===1],[3,1,'',stop===1],[4,2,'-1',false]]){
    assert.deepEqual(save.alternates[at(i)+'-'+at(j)+level],reset?undefined:history);
  }
  const n=messages.length;
  assert.equal(load().initial,at(4));assert.equal(messages.length,n);
  assert.equal(map.get('pocket.u1.'+dest),stored);
  assert.equal(map.get(old),prior);
  state.chooseDifficulty(at(1),1);
  assert.equal(load().get(at(1)).won,true);
  assert.equal(load().get(at(1)).history.length,pulse===1?0:1);
}
const legacy=new Map([['pocket.u1.legacy',JSON.stringify({index:0,levels:{0:{won:true,history}}})]]);
const migrated=progress({mode:'library',games:[base.games[1]],legacyKey:'legacy'},'new',()=>{},
  {getItem:k=>legacy.get(k),setItem:(k,v)=>legacy.set(k,v)});
assert(migrated.get(0).won);
assert.deepEqual(migrated.get(0).history,[]);
// The village garden left the main road: a walk in progress restarts, everything earned stays.
const town={mode:'campaign',projectId:'hamlet',games:['village','race','swim'].map((id,i)=>({
  id,seed:60+i,trait:'agile',difficulty:2,routes:i<2?[{to:i+2,gift:'agile'}]:[]}))};
const townKeys=await replayKeys(town,digest);
assert.notEqual(townKeys.key,townKeys.villageUpgradeKey,'The new map needs its own save');
const walk=JSON.stringify({index:1,levels:{0:{won:true,history,difficulty:3,saved:{2:{won:true,history}}},1:{from:0,via:0,won:false,history}},alternates:{}});
const shelf=new Map([['pocket.u1.'+townKeys.villageUpgradeKey,walk]]),told=[];
const reopen=()=>progress({...town,...townKeys},townKeys.key,m=>told.push(m),{getItem:k=>shelf.get(k),setItem:(k,v)=>shelf.set(k,v)});
const moved=reopen();
assert.equal(moved.initial,1);assert(moved.accessible(1));
assert.equal(moved.get(0).won,true);assert.equal(moved.get(0).saved[2].won,true);
assert.deepEqual([moved.get(0).history,moved.get(0).saved[2].history],[[],[]]);
assert.deepEqual(moved.get(1).history,history,'The race replay is still valid');
assert.equal(told.length,1);reopen();assert.equal(told.length,1);
assert.equal(shelf.get('pocket.u1.'+townKeys.villageUpgradeKey),walk);
console.log('Pulse migration OK: 10 direct/expanded cases, 3 difficulties, routes, idempotence, legacy.');
