import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {propose,direct} from '../studio/direction.js'
import {design,prepare,examples,skies} from '../studio/design.js'
import {revise} from '../studio/director.js'
import {physics} from '../studio/physics.js'
import {painter} from '../studio/art.js'
import {run} from '../studio/robot.js'
import {identify} from '../studio/identity.js'

const base=JSON.parse(read(new URL('../examples/pulse.json',import.meta.url)))
const ideas=['Un phare sur le récif','La forge du volcan','A suspended garden','Courrier orbital']
const make=idea=>direct(base,propose(idea,base.worlds.length))
function render(input,index=0,t=120){
 const checked=prepare(design.parse(input))
 assert(!checked.errors,checked.errors?.join(', '))
 const sim=physics(checked.game),colors=new Set(),marks=[]
 const ctx={fillRect(x,y,w,h){marks.push([x,y,w,h,this.fillStyle]);colors.add(this.fillStyle)}}
 const art=painter(ctx,checked.game,sim,skies,true)
 art.paint(sim.fresh(index),'landscape',t)
 return {marks,colors,art}
}

test('Four styles preserve the same winning course and use different art in the actual renderer',()=>{
 const palettes=new Set(),signs=new Set(),heroes=new Set()
 const before=structuredClone(base)
 for(const idea of ideas){
  const game=make(idea),d=game.direction
  assert.deepEqual(make(idea),game)
  assert.equal(propose(idea,3).match,'keywords')
  assert(run(prepare(design.parse(game)).game).report.won)
  assert.deepEqual(game.worlds.map(w=>w.track),base.worlds.map(w=>w.track))
  palettes.add(d.palette.join());heroes.add(game.hero.join())
  assert(game.inks.every(c=>d.palette.includes(c)))
  assert.equal(d.surprises.length,game.worlds.length)
  for(const [i,m] of d.motifs.entries()){
   signs.add(m.pixels.join())
   const {art,colors,marks}=render(game,i)
   assert(colors.size>=10&&colors.size<=16)
   for(const c of colors)assert(d.palette.includes(c),c)
   for(const fx of Object.values(art.effects))for(const frame of fx.images)
    for(const run of frame)assert(d.palette.includes(run[3]))
   const changed=structuredClone(game)
   changed.direction.motifs[i].pixels=changed.direction.motifs[(i+1)%3].pixels
   changed.direction.motifs[(i+1)%3].pixels=m.pixels
   assert.notDeepEqual(render(changed,i).marks,marks)
  }
 }
 assert.deepEqual(base,before)
 assert.equal(palettes.size,4);assert.equal(signs.size,12);assert.equal(heroes.size,4)
})

test('Direction edits change actual light, ground material, hero, effect and contrast slots',()=>{
 const game=make(ideas[0]),original=render(game)
 for(const [key,value] of [['materials',['mousse']],['light','daybreak']]){
   const edited=revise(game,{direction:{...game.direction,[key]:value}}).input
   assert.notDeepEqual(render(edited).marks,original.marks)
 }
 const direction=structuredClone(game.direction)
 direction.palette[13]='#c0ffee';direction.palette[14]='#aa1234'
 const edit=revise(game,{direction}).input
 assert.equal(edit.inks[2],'#c0ffee')
 assert.equal(edit.weapon.color,'#aa1234')
 assert(render(edit).art.effects.pickup.colors.includes('#aa1234'))
 assert.notEqual(game.inks[2],edit.inks[2])
 const adopted=revise(base,{direction}).input
 assert.deepEqual(render(adopted).art.worlds[0].palette,direction.palette)
 assert.equal(propose('zzzx',3).match,'fallback')
})

test('Art plans reject missing reveals, repeated drawings and broken ink contrast',()=>{
 const game=make(ideas[0]),d=game.direction
 for(const patch of [{surprises:['moth','kite','kite']},{motifs:[d.motifs[0],d.motifs[0],d.motifs[2]]},
   {palette:d.palette.map((c,i)=>i===15?d.palette[10]:c)}]){
    const invalid=design.parse({...game,direction:{...d,...patch}})
    assert(prepare(invalid).errors)
 }
 assert(!design.safeParse({...game,direction:{...d,palette:[...d.palette,'#000000']}}).success)
 const four=direct(examples[0],propose(ideas[0],4))
 four.direction.surprises.pop()
 assert(prepare(design.parse(four)).errors)
})

test('Explicit named hero and colour survive direction, without recolouring the reference',()=>{
 const id={name:'Léon',description:'lapin bleu avec une couronne'}
 const directed=direct(base,propose('volcano',3),id)
 assert.deepEqual(directed.hero,identify(base,id).hero)
 assert.deepEqual(directed.inks,identify(base,id).inks)
 assert(directed.inks.every(c=>directed.direction.palette.includes(c)))
 const hero=propose('a fox guides ships in the harbour',3)
 assert.equal(hero.hero,'fox');assert.equal(hero.match,'keywords')
})
