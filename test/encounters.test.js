import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepare,examples} from '../studio/design.js'
import {physics} from '../studio/physics.js'
import {run} from '../studio/robot.js'
for(const power of ['ice','gravity','saber','magnet','beat']){
 test('Opening challenge rewards deliberate play and always exits: '+power,()=>{
  const {game}=prepare({...examples[0],power})
  const sim=physics(game), s=sim.fresh(), plain=sim.fresh()
  const {inputs,report}=run(game,true)
  const intro=sim.levels[0].intro
  for(let i=0;i<600&&s.x<intro;i++)sim.step(s,inputs[i])
  for(let i=0;i<600&&plain.x<intro;i++)sim.step(plain,{right:true})
  assert.ok(s.x>=intro&&plain.x>=intro)
  assert.ok(s.score>plain.score,power+' '+s.score+' vs '+plain.score)
  assert.equal(s.shield,2)
  assert.equal(s.dead,0)
  assert.equal(s.checkpoint,intro+7)
  assert.ok(report.won)
  const pose=sim.fresh()
  for(let i=0;i<27;i++)sim.step(pose,{right:true,b:i===0})
  if(power==='gravity'){
    assert.ok(pose.inverted&&pose.y>36&&pose.v<0)
    sim.step(pose,{right:true})
    assert.ok(!pose.ground)
    sim.step(pose,{right:true})
    assert.ok(pose.inverted&&pose.y===36&&pose.ground)
  }
  if(power==='magnet')assert.ok(pose.hook===71&&pose.y<60)
  if(power==='ice')assert.ok(pose.x>55&&pose.ground)
  if(power==='beat')assert.ok(pose.sync&&pose.y<100)
  if(power==='saber')assert.equal(pose.wins[0],0)
 })
}
test('Rhythm distinguishes on-beat and late strikes',()=>{
 const {game}=prepare({...examples[0],power:'beat'})
 const sim=physics(game)
 function strike(t){
  const s=sim.fresh()
  for(let i=0;i<72;i++)sim.step(s,{right:true,b:i===t})
  return s.score
 }
 assert.equal(strike(35),10)
 assert.equal(strike(45),5)
})
