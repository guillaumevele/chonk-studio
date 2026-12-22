import assert from 'node:assert/strict';
import {progress} from './worlds/progress.js';

const games=[
  {id:'soar',difficulty:2,trait:'agile',alternate:'B',routes:[{to:2,when:'main',gift:'swift'}]},
  {id:'race',difficulty:1,trait:'steady',routes:[]}
];
const book={games,mode:'campaign'},key='pocket.u1.demo';
const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
const notes=[],load=(b=book,id='demo')=>progress(b,id,m=>notes.push(m),storage);
const sim={create:c=>({status:'playing',level:c.difficulty,inputs:[]}),
  step:(s,u,c)=>{assert.equal(c.difficulty,s.level);s.inputs.push({...u})}};
const neutral={x:0,y:0,a:false,b:false},loop={x:1,y:-.45,a:true,b:true,loop:true};
function play(store,i,inputs){
  const r=store.setup(i,sim);
  for(const u of inputs){sim.step(r.state,u,r.c);r.append(u)}
  r.checkpoint();return r.state;
}
mem.set(key,JSON.stringify({index:0,levels:{0:{history:[[20200,2]]}}}));
const store=load();
assert.deepEqual(store.setup(0,sim).state.inputs,[neutral,neutral]);
assert.throws(()=>store.chooseDifficulty(1,2));
for(const invalid of [-1,0,1.3,4,'1',NaN])assert.throws(()=>store.chooseDifficulty(0,invalid));
store.chooseDifficulty(0,3);
assert.equal(load().setup(0,sim).c.difficulty,3);
assert.equal(load().setup(0,sim).resumed,false);
const expert=play(store,0,[loop,loop,neutral]);
assert.deepEqual(load().setup(0,sim).state,expert);
assert.equal(JSON.parse(mem.get(key)).levels[0].history[0][0],161604+200+55*201+3*40401);
store.chooseDifficulty(0,2);
assert.deepEqual(load().setup(0,sim).state.inputs,[neutral,neutral]);
const win=store.setup(0,sim);
Object.assign(win.state,{status:'won',fin:'main'});win.checkpoint();
store.open(1,0);
const first=play(store,1,[neutral]);
store.chooseDifficulty(0,3);
assert.equal(load().get(0).won,false);
assert(load().accessible(1));
assert.deepEqual(load().setup(0,sim).state,expert);
assert.deepEqual(load().setup(1,sim).state,first);
store.chooseDifficulty(1,2);store.restart(1);
assert.equal(load().setup(1,sim).c.difficulty,2);
store.chooseDifficulty(0,1);store.chooseDifficulty(0,2);
assert.equal(load().get(0).last.fin,'main');
assert.deepEqual(notes,[]);
const expanded={mode:'campaign',games:[{id:'escale',trait:'agile',carry:true,routes:[{to:2}]},
  {...games[0],routes:[{...games[0].routes[0],to:3}]},games[1]],
  prior:{key:'demo',mode:'campaign',slots:games.map((g,i)=>({at:i+1,id:g.id,compatible:true}))}};
const moved=load(expanded,'moved');
assert.equal(moved.setup(2,sim).c.difficulty,2);
moved.chooseDifficulty(1,3);
assert.deepEqual(moved.setup(1,sim).state,expert);
const old=JSON.parse(mem.get(key));
old.levels[0].difficulty=5;
old.levels[0].history=[[20200,1]];
mem.set('pocket.u1.bad',JSON.stringify(old));
const fallback=load(book,'bad').setup(0,sim);
assert(!fallback.resumed);assert.equal(fallback.c.difficulty,2);
const forks={mode:'campaign',games:[
 {...games[0],routes:[{to:2,gift:'agile'},{to:3,gift:'steady'}]},
 {...games[1],routes:[{to:3,gift:'swift'}]},games[0]
]};
const routes=load(forks,'forks');
function complete(i){
 const current=routes.setup(i,sim);
 Object.assign(current.state,{status:'won',fin:'main'});current.checkpoint();
}
complete(0);routes.open(1,0);complete(1);routes.open(2,1);
const easyBranch=play(routes,2,[neutral,neutral]);
routes.chooseDifficulty(2,3);
const hardBranch=play(routes,2,[neutral,loop]);
routes.open(2,0);
assert(!routes.setup(2,sim).resumed);
const hardDirect=play(routes,2,[loop]);
routes.open(2,1);
assert.deepEqual(routes.setup(2,sim).state,hardBranch);
routes.chooseDifficulty(2,2);
assert.deepEqual(routes.setup(2,sim).state,easyBranch);
routes.open(2,0);routes.chooseDifficulty(2,3);
assert.deepEqual(load(forks,'forks').setup(2,sim).state,hardDirect);
for(const [i,code] of [[1,161604],[0,323208],[0,-1],[0,1.5]]){
 const save=JSON.parse(mem.get(key));
 save.levels[i].history=[[code,1]];
 mem.set(key,JSON.stringify(save));
 const n=notes.length;
 assert.equal(load().setup(i,sim).resumed,false);
 assert.equal(notes.length,n+1);
}
console.log('OK niveaux indépendants, victoire, accès campagne, reprise, transfert, commande de boucle et journaux invalides');
