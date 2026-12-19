import test from 'node:test'
import assert from 'node:assert/strict'
import {readIdea} from '../studio/story.js'
import {propose} from '../studio/direction.js'
import {candidate} from '../studio/seed.js'
import {adapt} from '../studio/adventure.js'
import {examples} from '../studio/design.js'

function pair(fr,en,expected){
  const first=readIdea('Un robot '+fr),second=readIdea('A robot '+en)
  assert.deepEqual(first.story.action,expected,fr)
  assert.deepEqual(second.story.action,expected,en)
  assert(!first.needsReview&&!second.needsReview)
}
test('Lexical h, vowels and number govern articles across languages',()=>{
  for(const [fr,en] of [['l’hélice','propeller'],['la haie','hedge'],['le hérisson','hedgehog'],['l’hôtel','hotel'],['les hiboux','owls'],['les hélices','propellers']])
    pair('observe '+fr,'observes the '+en,['Observe '+fr,'Observe the '+en])
})
test('Directional phrases consume their complete link, including contracted articles',()=>{
  for(const [fr,en] of [['autour du pont','around the bridge'],['autour des fleurs','around the flowers'],['le long de l’île','along the island'],['vers la tour','toward the tower'],['entre les arbres','between the trees'],['derrière la maison','behind the house']])
    pair('glisse '+fr,'slides '+en,['Glisse '+fr,'Slide '+en])
})
test('Elided de keeps repeated leaps and their gravity course',()=>{
  for(const start of ["d'île","d’île"])assert.equal(adapt(examples[0],'Un crabe saute '+start+' en île',12).challenge,'leap')
  pair('saute de haie en haie','jumps from hedge to hedge',['Saute de haie en haie','Jump from hedge to hedge'])
  pair('saute d’île en île','jumps from island to island',['Saute d’île en île','Jump from island to island'])
  pair('saute par-dessus la haie','jumps over the hedge',['Saute par-dessus la haie','Jump over the hedge'])
})
test('Multiword English predicates and unknown targets keep separate meanings',()=>{
  pair('cherche la lune','looks for the moon',['Cherche la lune','Find the moon'])
  pair('survole le marché','flies over the market',['Survole le marché','Fly over the market'])
  const unknown=propose('A rabbit swims around the quazorp',3)
  assert(unknown.review.includes('mission')&&unknown.review.includes('prop'))
  assert.deepEqual(unknown.story.action,['Suis les repères','Follow the markers'])
})
test('Random crossings respect the power of automatic adventures',()=>{
  for(const idea of ['Un chat glisse sur une piste','Un chat combat un dragon','Un chat pousse une roue']){
    const base=adapt(examples[0],idea,5)
    for(let i=0;i<64;i++)assert(candidate(base,i).worlds.every(w=>!w.track.includes('X')),idea)
  }
})
test('Named objects are renderable, unknown objects retain an explicit review',()=>{
  const outlines=new Set()
  for(const name of ['owl','hedgehog','enemy','island','storm','entrance','summit','propeller','hedge','axe','dock','hotel','hospital','kitchen','factory','sword']){
    const plan=propose('A robot protects the '+name+' in a forest',4)
    assert(!plan.review.includes('prop'),name)
    const grid=plan.story.prop
    assert(grid.length>=8&&grid.length<=16&&grid.every(r=>r.length===grid[0].length&&/^[.0123]{8,18}$/.test(r)),name)
    outlines.add(grid.join('/'))
  }
  assert.equal(outlines.size,16)
  assert(propose('A robot protects a blankthing in a forest',4).review.includes('prop'))
})
