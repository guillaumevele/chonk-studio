import assert from 'node:assert/strict'
import * as m from './worlds/watch.js'
import {pilot,playtest} from './worlds/prove.js'
import {compile} from './worlds/catalog.js'
import {saveKey} from './worlds/render.js'
import {progress} from './worlds/progress.js'
const configs=(arsenal,station='platform',lang='fr',difficulty=1,seed=613,horde=2)=>compile({lang,name:'Relief',mode:'library',missions:[{id:'watch',difficulty,seed,rules:{arsenal,station,horde}}]})
const classic={...m.template,id:'watch',lang:'fr',trait:'steady',seed:613,difficulty:1,rules:{horde:2},routes:[]}
const game=(arsenal,station='platform')=>({...classic,rules:{...classic.rules,arsenal,station}})
const one=(c,distances,damage=1)=>{
 const s=m.create(c)
 s.foes=distances.map((d,i)=>({...s.foes[i],x:0,z:s.z-d,hp:damage,maxHp:damage,kind:'walker'}))
 s.aim=-1;s.spawnIn=200
 m.step(s,{a:true},c);return s
}
const ladder=game('ladder')
const first=one(ladder,[3,5])
assert.equal(first.kills,1)
assert.equal(first.weapon,1,'une élimination doit changer d’arme')
assert.equal(first.firedWeapon,0,'le tir doit garder le timbre de la carabine')
assert.equal(one(game('rapid'),[3],2).delay<one(classic,[3],2).delay,true)
assert.equal(one(game('scatter'),[2,3,4,5]).kills,3)
assert.equal(one(game('scatter'),[8]).kills,0)
assert.equal(one(game('precision'),[7,8,9],3).kills,2)
assert.equal(one(classic,[2,3],2).kills,0)
const multi=m.create(ladder)
multi.foes=multi.foes.slice(0,3).map((f,i)=>({...f,x:i,z:2,hp:1}))
multi.charge=3
m.step(multi,{b:true},ladder)
assert.equal(multi.weapon,3)
assert.equal(multi.kills,3)
const hall=game('ladder','hall')
const trapped=m.create(hall)
Object.assign(trapped,{x:-8.98,z:3,yaw:-Math.PI/2,inv:0,charge:3})
trapped.foes=[{...trapped.foes[0],x:-10.51,z:3,attack:1,hp:5}]
m.step(trapped,{y:1,a:true,b:true},hall)
assert.equal(trapped.foes[0].hp,5)
assert.equal(trapped.aim,-1)
assert.equal(trapped.health,trapped.maxHp)
assert(trapped.x>=-9)
console.log('PASS weapons, pulse, cover, aim, attack, movement')
// Use the same stream of idle inputs up to the first defeat. No simulated
// damage or status override, including after a persisted checkpoint.
for(const lang of ['fr','en']){
 const regular=configs('ladder','hall',lang)
 const hard=compile({lang,name:'Relief',mode:'library',missions:[{id:'watch',difficulty:1,seed:613,
   rules:{arsenal:'ladder',station:'hall',horde:2,survival:true}}]})
 assert.notEqual(saveKey(regular),saveKey(hard))
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
 const open=book=>progress(book,saveKey(book),e=>assert.fail(e),storage)
 const idle={x:0,y:0,a:false,b:false}
 let live=open(hard).setup(0,m)
 const other=open(regular).setup(0,m)
 for(let i=0;i<3600&&live.state.status==='playing';i++){
   for(const game of [live,other]){
     m.step(game.state,idle,game.c)
     game.append(idle)
   }
   if(i===90){
     live.checkpoint()
     const restored=open(hard).setup(0,m)
     assert(restored.resumed)
     assert.deepEqual(restored.state,live.state)
     live=restored
   }
 }
 const lost=live.state
 assert.equal(lost.status,'lost')
 assert.equal(lost.health,0)
 assert.equal(lost.misses,1)
 assert.match(m.hud(lost,live.c).hint,lang==='fr'?/^Une vie/:/^One life/)
 const frozen=structuredClone(lost)
 m.step(lost,{...idle,a:true},live.c)
 assert.deepEqual(lost,frozen)
 assert.equal(other.state.status,'playing')
 assert.equal(other.state.misses,1)
 assert.equal(other.state.health,other.state.maxHp)
 other.checkpoint()
 live.checkpoint()
 const store=open(hard)
 store.restart(0)
 const replay=open(hard).setup(0,m)
 assert(!replay.resumed)
 assert.deepEqual(replay.state,m.create(replay.c))
 m.step(replay.state,{...idle,a:true},replay.c)
 assert.equal(replay.state.shotsFired,1)
 assert.deepEqual(open(regular).setup(0,m).state,other.state)
 console.log('PASS survival',lang,'defeat at',lost.tick,'restart and classic revival')
}
const keys=new Set()
let count=0,longest=0
for(const station of ['platform','hall'])for(const arsenal of ['classic','rapid','scatter','precision','ladder']){
 const base=configs(arsenal,station)
 assert(!keys.has(saveKey(base)));keys.add(saveKey(base))
 assert.equal(saveKey(base),saveKey(configs(arsenal,station,'en')))
 for(const level of [1,2,3])for(const horde of [1,2,3])for(const peace of [true,false]){
  const c=configs(arsenal,station,peace?'en':'fr',level,613+count*17,horde).games[0]
  const p=await pilot(c,{record:true,peace})
  assert(p.won&&p.restored,[station,arsenal,level,horde,peace,JSON.stringify(p.diagnostic)].join(' '))
  const s=m.create(c),seen=new Set()
  let visited=false
  for(const u of p.frames){
   m.step(s,u,c)
   if(arsenal==='ladder')assert.equal(s.weapon,s.kills%4)
   seen.add(s.weapon)
   if(s.x<-12&&s.stage===1)visited=true
  }
  assert.equal(visited,station==='hall')
  assert.equal(seen.size,arsenal==='ladder'?4:1)
  assert.equal(s.kills,48+3*(level-1))
  assert.equal(s.fin,peace?'alt':'main')
  longest=Math.max(longest,s.tick);count++
 }
 console.log(station,arsenal,count,longest)
}
const checks=await playtest(configs('ladder','hall'),{challenge:true})
assert(checks.passed&&checks.challenge.cases.every(c=>c.shortcuts.length===0))
console.log('PASS',count,'runs with both endings, save recovery, distinct keys, no blind win in hall ladder')
