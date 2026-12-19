import {test} from 'node:test'
import assert from 'node:assert/strict'
import {design,examples,prepare,skies} from '../studio/design.js'
import {run} from '../studio/robot.js'
import {physics} from '../studio/physics.js'
import {counted,painter} from '../studio/art.js'

const {game}=prepare(design.parse(examples[0]))
const sim=physics(game), victory=sim.fresh()
for(const input of run(game,true).inputs)sim.step(victory,input)
assert.ok(victory.won)
for(const [locale,labels] of [['fr',['0 chute','1 chute','2 chutes']],['en',['0 falls','1 fall','2 falls']]]){
  test('victory counter in '+locale,()=>{
    const lines=[]
    const ctx={fillRect(){},save(){},restore(){},rotate(){},translate(){},scale(){},
      fillText(line,x,y){if(y===137)lines.push(line)}}
    const art=painter(ctx,game,sim,skies,locale==='fr')
    for(const dead of [0,1,2])art.paint({...victory,dead},'won')
    assert.deepEqual(lines,labels.map(label=>'+'+victory.score+'   /   '+label))
  })
}

test('workshop and CLI counters',()=>{
  const counts=[0,1,2]
  assert.deepEqual(counts.map(n=>counted(n,true,'impact')),['0 impact','1 impact','2 impacts'])
  assert.deepEqual(counts.map(n=>counted(n,false,'hit')),['0 hits','1 hit','2 hits'])
  assert.deepEqual(counts.map(n=>counted(n,false,'retry','retries')),['0 retries','1 retry','2 retries'])
})
