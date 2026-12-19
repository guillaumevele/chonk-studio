import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {birthSequence} from '../studio/birth.js'
import {identify} from '../studio/identity.js'
import {creerPersonnage} from '../src/generateur-personnage.js'
import {design,prepare,skies} from '../studio/design.js'
import {painter} from '../studio/art.js'
import {physics} from '../studio/physics.js'
import {livingWorld} from '../studio/landscape.js'
import {revise,editSchema} from '../studio/director.js'

const sample=id=>JSON.parse(read(new URL('../examples/'+id+'.json',import.meta.url)))
test('name moves the glint and the pinprick, keeping the same positions across equivalent spellings',()=>{
 const sparkle=name=>{
   const game=prepare(design.parse(identify(sample('rift'),{name}))).game
   return birthSequence(game).frames[15].flatMap((row,y)=>[...row].flatMap((v,x)=>v==='7'?[y*32+x]:[]))
 }
 const marks=['Alba','Léon','Milo','Sacha','Émile','Léo','Narin','Mérin','Soline'].map(sparkle)
 assert(marks.every(pair=>pair.length===2))
 assert.deepEqual(sparkle(' LE\u0301ON '),marks[1])
 for(let i=0;i<2;i++)assert.equal(new Set(marks.map(m=>m[i])).size,9)
})
test('named portraits use the species robot while retaining the legacy portrait code',()=>{
 assert.equal(creerPersonnage('',undefined,'Léo').type,'robot')
 assert.equal(creerPersonnage('robot').type,'allie')
})
test('coastal settings are suggested by world names, editable and clearable',()=>{
 for(const [name,motif] of [['Récif de nacre','reef'],['Reef','reef'],['Brume du port','mist'],['Fog Bay','mist']]){
  const world=sample('rift').worlds[0]
  assert.equal(livingWorld({...world,name},'kite',51).motif,motif)
  const edit=editSchema.parse({draft:'d',world:{number:1,motif}})
  const {input}=revise(sample('rift'),edit)
  assert.equal(input.worlds[0].motif,motif)
  assert.equal(revise(input,editSchema.parse({draft:'d',world:{number:1,motif:null}})).input.worlds[0].motif,undefined)
 }
})
function backdrop(input){
  const {game}=prepare(design.parse(input)),sim=physics(game),pixels=new Uint32Array(160*144)
  const art=painter({fillRect(x,y,w,h){
    const c=parseInt(this.fillStyle.slice(1),16)
    for(let i=Math.max(y,0);i<Math.min(y+h,144);i++)if(x<160&&x+w>0)pixels.fill(c,160*i+Math.max(0,x),160*i+Math.min(160,x+w))
  }},game,sim,skies,true)
  return t=>{art.paint(sim.fresh(),'landscape',t);return pixels.slice(20*160,103*160)}
}
test('the first reef and fog screens diverge and change in the play area over thirty seconds',()=>{
 const frames=[]
 for(const id of ['reef','fog']){
  const draw=backdrop(sample(id))
  frames.push([draw(0),draw(1800)])
 }
 const fraction=(a,b)=>a.reduce((n,x,i)=>n+(x!==b[i]),0)/a.length
 const changes=frames.map(([a,b])=>fraction(a,b)),between=frames[0].map((a,i)=>fraction(a,frames[1][i]))
 console.log({changes,between})
 assert(changes.every(x=>x>.48)&&between.every(x=>x>.9))
})
test('a changing tide and fog move progressively, even with one shared palette',()=>{
 const frames=[]
 for(const id of ['reef','fog']){
  const input=sample(id)
  input.worlds[0].sky='polar'
  const draw=backdrop(input)
  frames.push(draw(0))
  let max=0
  for(const t of [900,990,1008,1080,1152]){
    const a=draw(t-1),b=draw(t+1)
    max=Math.max(max,a.reduce((n,x,i)=>n+(x!==b[i]),0)/a.length)
  }
  console.log(id,'peak change near palette boundaries',max)
  assert(max<.2)
 }
 const difference=frames[0].reduce((n,x,i)=>n+(x!==frames[1][i]),0)/frames[0].length
 console.log('shared palette difference',difference)
 assert(difference>.62)
})
test('the first directed screen follows a reef or fog prompt before any manual edits',async()=>{
 const {direct,propose}=await import('../studio/direction.js')
 for(const [idea,motif] of [['Un phare sur le récif','reef'],['A coral reef','reef'],['Port dans la brume','mist'],['A foggy pier','mist']]){
  const input=direct(sample('reef'),propose(idea,3))
  const {game}=prepare(design.parse(input))
  const art=painter({},game,physics(game),skies,true)
  assert.equal(art.worlds[0].motif,motif)
  assert.equal(input.worlds[0].sky,motif==='mist'?'night':'polar')
  if(motif==='mist')assert(!input.direction.surprises.includes('whale'))
 }
})
