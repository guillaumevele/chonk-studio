import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {design,prepare,examples} from '../studio/design.js'
import {physics} from '../studio/physics.js'
import {run} from '../studio/robot.js'
import {revise} from '../studio/director.js'
const fog=JSON.parse(readFileSync(new URL('../examples/fog.json',import.meta.url)))
const init=(kind,x=32)=>{
 const {game}=prepare({...fog,encounters:false,weapon:{kind}})
 const sim=physics({...game,encounters:false,worlds:[{...fog.worlds[0],track:'w.....',heights:'000000'}]})
 return {sim,s:{...sim.fresh(),x}}
}
for(const kind of ['blade','bow','orb']){
 test(kind+' has wind-up, contact, recovery and no backward damage',()=>{
  const {sim,s}=init(kind,kind==='blade'?42:14)
  const back={...s,face:-1}
  for(let i=0;i<30;i++){
   for(const a of [s,back])sim.step(a,{attack:i===0||i===8})
   if(i<6)assert.equal(s.hits,0)
   if(i===7&&kind!=='blade')assert.equal(s.shot.dy===0,kind==='bow')
  }
  assert.equal(s.hits,1);assert.equal(s.attacks,1);assert.equal(s.attack,0)
  assert.equal(back.hits,0);assert.deepEqual(s.kills,[0])
 })
 test(kind+' cannot clear a boss in one strike',()=>{
  const {s,sim}=init(kind)
  s.x=sim.levels[0].events.at(-1).x-25
  for(let i=0;i<17;i++)sim.step(s,{attack:i===0})
  assert.equal(s.boss,2)
  assert.equal(s.hits,1)
 })
 test(kind+' finishes all four cartridges on exact replay',()=>{
  for(const src of [...examples,fog]){
   const {game}=prepare(design.parse({...src,weapon:{...src.weapon,kind}}))
   const {inputs,report}=run(game,true),sim=physics(game),s=sim.fresh()
   for(const k of inputs)sim.step(s,k)
   assert.ok(report.won&&s.won)
   assert.ok(report.combat.hits>0)
   assert.deepEqual(report.combat,{kind,attacks:s.attacks,hits:s.hits})
  }
 })
}
test('hero resets inherited poses and disarming preserves the original',()=>{
 const next=revise(fog,{draft:'a',hero:examples[1].hero}).input
 assert.equal(next.weapon.poses,undefined)
 assert.equal(fog.weapon.poses.length,3)
 const {input}=revise(next,{draft:'b',weapon:null})
 assert.ok(!input.weapon)
 const sim=physics(prepare(input).game),s=sim.fresh()
 sim.step(s,{attack:true});assert.equal(s.attacks,0)
})
test('unusable attacks, disconnected hardware and scenery fail validation',()=>{
 for(const weapon of [{kind:'unknown'},{kind:'bow',cooldown:0},{kind:'orb',poses:[fog.hero]}])
  assert.ok(!design.safeParse({...fog,weapon}).success)
 for(const change of [{weapon:{kind:'blade',poses:Array(3).fill(fog.hero)}},{skin:{...fog.skin,pendant:['..x..','.....','.....','x....']}},{skin:{...fog.skin,charm:false}},{worlds:[{...fog.worlds[0],landmark:Array(8).fill('........')}]}])
  assert.ok(prepare({...fog,...change}).errors.length)
})
