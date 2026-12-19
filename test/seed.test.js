import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {propose,direct} from '../studio/direction.js'
import {identify} from '../studio/identity.js'
import {seedOf,chooseRoute,audition} from '../studio/seed.js'
import {design,prepare,ratio,skies} from '../studio/design.js'
import {physics} from '../studio/physics.js'
import {painter} from '../studio/art.js'
import {run} from '../studio/robot.js'
import {inspectCartridge,nativeSheet} from '../src/critique.js'
const game=id=>JSON.parse(read(new URL('../examples/'+id+'.json',import.meta.url)))
const base=game('reef')
const forge=prepare(design.parse(direct(base,propose('forge',3)))).game

test('4096 seeded palettes keep 16 colours, light distance and increasing contrast',()=>{
 for(const theme of ['jardin','forge','mer','espace']){
  const signs=new Set(),palettes=new Set()
  for(let seed=0;seed<1024;seed++){
   const {palette:p,motifs}=propose(theme,3,seed).direction
   signs.add(motifs.map(m=>m.pixels.join()).join())
   palettes.add(p.join());assert.equal(new Set(p).size,16)
   let dark=22,lit=22,contrast=0
   for(let i=4;i<=8;i+=2){
    const d=ratio(p[i],'#000000'),l=ratio(p[i+1],'#000000'),c=ratio(p[i],p[i+1])
    assert(d<dark&&l<lit&&l>d&&c>contrast)
    dark=d;lit=l;contrast=c
   }
  }
  assert(signs.size>4&&palettes.size>60)
 }
})

test('Rain is clipped, not removed, across camera offsets. Dust uses floor inks.',()=>{
 const sim=physics(forge),art=painter({},forge,sim,skies,true)
 const w=art.worlds[1]
 let visible=0
 for(const cam of [0,36,250,419])for(let t=0;t<260;t+=3)for(const front of [true,false]){
  w.weather((x,y,width,h)=>{
   assert(h>0&&y+h<=w.roof(x,cam));visible++
  },t,cam,front)
 }
 assert(visible>1000&&w.wind(0)!==w.wind(100))
 assert.equal(new Set(Array.from({length:60},(_,i)=>w.tile(0,i))).size,4)
 assert.deepEqual(art.effects.dust.colors,[10,6,4,14,15].map(i=>w.palette[i]))
 assert.notDeepEqual(art.effects.dust.colors,art.effects.impact.colors)
})

test('Silent selection rejects blocked crossings and replays inputs from spawn to the end',()=>{
 const bad=Array.from({length:32},(_,i)=>i).find(i=>!audition(base,i).won)
 assert.notEqual(bad,undefined)
 assert.equal(chooseRoute(base,bad,1).accepted,undefined)
 const {accepted,trial,rejected}=chooseRoute(base,bad)
 assert(rejected.length>0&&accepted.won)
 const g=prepare(design.parse(direct(trial,propose('mer',3,accepted.seed)))).game
 const {inputs,report}=run(g,true),sim=physics(g),s=sim.fresh()
 for(const k of inputs)sim.step(s,k)
 assert.equal(report.frames,accepted.frames);assert(s.won)
 assert.equal(g.direction.seed,g.score.seed)
})

test('Five independently measured failures block an impossible game. Sheet is native size.',()=>{
 const broken=structuredClone(forge)
 broken.worlds[0].track='X'+broken.worlds[0].track.slice(1)
 broken.worlds[1].track=broken.worlds[0].track
 broken.worlds[2].music=[0,0,0,0];broken.inks[2]='#000001'
 const qc=inspectCartridge(broken,run(broken).report)
 assert(qc.blocked)
 assert.deepEqual(qc.findings.map(f=>f.risk),['Unreachable exit','Repeated obstacle sequence','Silent lead channel','Hero or weapon outside the ramp','Hero body blends into outline'])
 const png=Buffer.from(nativeSheet(null,forge).data,'base64')
 assert.equal(png.readUInt32BE(16),480);assert.equal(png.readUInt32BE(20),174)
 assert.equal(inspectCartridge(forge,run(forge).report).findings.length,0)
})

test('Named scores normalize accents, vary with the name and keep beat timing',()=>{
 const g=identify(base,{name:'Léon'}),h=identify(base,{name:'LÉON'}),other=identify(base,{name:'Mina'})
 assert.deepEqual(g.score,h.score)
 assert.equal(g.score.seed,seedOf('Léon'))
 assert.notDeepEqual(g.worlds[0].music,other.worlds[0].music)
 assert.equal(g.score.bass.length,16);assert.equal(g.score.drums.length,16)
 assert.equal(identify(game('pulse'),{name:'Léon'}).score.tempo,100)
})
