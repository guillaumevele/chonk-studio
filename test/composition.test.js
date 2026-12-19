import test from 'node:test'
import assert from 'node:assert/strict'
import {readIdea} from '../studio/story.js'
import {propose,direct} from '../studio/direction.js'
import {design,prepare,examples} from '../studio/design.js'
import {livingWorld} from '../studio/landscape.js'
import {editSchema,revise} from '../studio/director.js'

const settings={snow:'sur la neige',desert:'dans les dunes',ocean:'sous la mer',forest:'dans la jungle',
  city:'en ville',volcano:'près du volcan',space:'en orbite',night:'à minuit'}
test('Missions | subjects, objects, verbs and terrain can be recombined independently',()=>{
  const actions=[['répare','Répare','Repair'],['doit protéger','Protège','Protect'],['emporte','Emporte','Carry'],['ramasse','Ramasse','Pick up']]
  const nouns=[['la montre','la montre','the watch'],['un bouclier','le bouclier','the shield'],['des boîtes','les boîtes','the boxes'],['une épée','l’épée','the sword']]
  for(const [biome,where] of Object.entries(settings))for(const [verb,fr,en] of actions)for(const [article,goal,target] of nouns){
    const idea='Une acrobate agile '+verb+' '+article+' '+where
    const plan=readIdea(idea)
    assert.equal(plan.biome,biome,idea)
    assert.equal(plan.story.subject,'acrobate')
    assert.deepEqual(plan.story.action,[fr+' '+goal,en+' '+target],idea)
    assert.deepEqual(readIdea(idea),plan)
  }
})
test('Missions | unknown names, modifiers, bilingual objectives and complete titles',()=>{
  for(const [idea,fr,en] of [
    ['An otter fixes bridges in the ice','Répare les ponts','Repair the bridges'],
    ['A fox gathers coins in space','Rassemble les pièces','Gather the coins'],
    ['Une alpiniste perdue part chercher les balises','Cherche les balises','Find the beacons'],
    ['Une méduse fait danser la lune','Fais danser la lune','Make the moon dance']
  ])assert.deepEqual(readIdea(idea).story.action,[fr,en],idea)
  const item=readIdea('Un explorateur-joueur fatigué dans les dunes')
  assert.equal(item.title,'Explorateur-joueur')
  assert(item.needsReview)
  assert.equal(item.story.action[0],'Explore')
})
test('Terrain | each family draws moving pixels with the same palette and seed and supports sparse edits',()=>{
  const data=direct(examples[0],propose('Une artiste peint la ville',4,40))
  const shapes=new Set()
  for(const biome of Object.keys(settings)){
    const edit=world=>editSchema.parse({draft:'d',world:{number:1,...world}})
    const {input}=revise(data,edit({biome,weather:'rain'}))
    assert(prepare(design.parse(input)).game)
    const cleared=revise(input,edit({biome:null,weather:null})).input
    assert(!cleared.worlds[0].biome&&!cleared.worlds[0].weather)
    const w=livingWorld({name:'Test',sky:'polar',biome},'moth',55)
    function frame(t){
      const rows=[]
      w.back((x,y,width,h,color)=>rows.push([Math.floor(x),Math.floor(y),Math.ceil(width),Math.ceil(h),w.palette.indexOf(color)]),t,0,45,0)
      assert(rows.every(row=>row[4]>=0&&row.every(Number.isFinite)))
      return JSON.stringify(rows)
    }
    assert.notEqual(frame(0),frame(80),biome)
    shapes.add(frame(0))
  }
  assert.equal(shapes.size,8)
})
