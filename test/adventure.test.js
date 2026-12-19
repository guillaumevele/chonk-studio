import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {readIdea} from '../studio/story.js'
import {adapt,courses} from '../studio/adventure.js'
import {propose,direct} from '../studio/direction.js'
import {prepare,design,examples} from '../studio/design.js'
import {chooseRoute} from '../studio/seed.js'
import {physics} from '../studio/physics.js'
import {run} from '../studio/robot.js'

test('Bilingual gender, elision, agent verbs, plural and compounds',()=>{
  for(const [text,fr,en] of [
    ['An otter pushes a crate','Pousse la caisse','Push the crate'],
    ['A frog repairs the clock','Répare l’horloge','Repair the clock'],
    ['Une abeille saute de table en table','Saute de table en table','Jump from table to table'],
    ['Un renard veille sur le phare du récif','Veille sur le phare','Watch over the lighthouse'],
    ['Un robot cherche à rentrer chez lui','Rentre chez toi','Find your way home'],
    ['Un robot range des livres','Range les livres','Store the books'],
    ['Un chat traverse le marché','Traverse le marché','Cross the market'],
    ['A cat catches stars in space','Attrape les étoiles','Catch the stars'],
    ['Une pilote répare son vaisseau','Répare le vaisseau','Repair the spacecraft'],
    ['Un golem trouve un xyzquark','Suis les repères','Follow the markers']
  ])assert.deepEqual(readIdea(text).story.action,[fr,en],text)
  assert.deepEqual(propose('Un renard veille sur le phare du récif',4).review,[])
  assert(readIdea('Un golem trouve un xyzquark').needsReview)
})

test('Independent bodies, rooms and weather survive the actual cartridge schema',()=>{
  const shapes=new Set()
  for(const name of ['bouilloire','apicultrice','parapluie','horloger','champignon','cactus','bibliothécaire']){
    for(const [where,id] of [['cuisine','kitchen'],['bibliothèque','library'],['atelier','workshop'],['musée','museum'],['métro','metro']]){
      const plan=propose('Une '+name+' pousse une caisse dans un '+where,4)
      const input=design.parse(direct(examples[0],plan))
      assert.equal(input.worlds[0].biome,id)
      assert(!plan.review.includes('hero'))
      assert.notEqual(input.worlds[1].name,input.story.action[0])
      assert.equal(new Set(input.worlds.map(w=>w.name)).size,input.worlds.length)
      shapes.add(input.hero.join('/'))
    }
  }
  assert.equal(shapes.size,7)
  assert.equal(readIdea('Un marin sous l’orage').weather,'rain')
})

const challenges=['pousse la pierre','glisse sur la neige','escalade le mur','fuit les abeilles','livre des colis',
  'saute de toit en toit','attrape les étoiles','répare la tour','joue une note','affronte un dragon']
test('Same subject, seed and locale produce ten independently winnable controls and courses',()=>{
  const tracks=new Set(),modes=new Set()
  for(const action of challenges){
    const text='Une taupe '+action,seed=89
    const base=adapt(examples[0],text,seed),route=chooseRoute(base,seed)
    assert(route.accepted,text)
    const input=direct(route.trial,propose(text,4,route.accepted.seed))
    const {game}=prepare(design.parse(input))
    const replay=run(game,true),sim=physics(game),state=sim.fresh()
    assert.equal(route.accepted.frames,replay.report.frames)
    assert(replay.timeline.some(x=>x.l===0&&x.wins.length))
    for(const k of replay.inputs)sim.step(state,k)
    assert(state.won,text)
    assert.equal(state.score,replay.report.score)
    tracks.add(input.worlds[0].track)
    modes.add(input.challenge)
  }
  assert.equal(tracks.size,10)
  assert.deepEqual(modes,new Set(Object.keys(courses)))
})
test('Opening actions are causal, including retreat, braking, death and restart',()=>{
 function play(challenge){
   const engine=physics({...examples[0],challenge,encounters:true})
   const s=engine.fresh()
   return {s,tick:(n,k={})=>{for(let i=0;i<n;i++)engine.step(s,k)}}
 }
 const right={right:true}
 const box=play('push')
 box.tick(54,right)
 assert(box.s.pushed>0&&!box.s.marks)
 const saved=box.s.pushed
 box.tick(20,{left:true});assert.equal(box.s.pushed,saved)
 const ice=play('slide')
 ice.tick(12,right);const x=ice.s.x;ice.tick(2);assert(ice.s.x>x)
 const ladder=play('climb')
 ladder.tick(80,right);assert.equal(ladder.s.marks,0)
 ladder.tick(1,{a:true});ladder.tick(40)
 assert(ladder.s.y<60&&ladder.s.marks===1)
 const escape=play('escape')
 escape.tick(80);assert.equal(escape.s.dead,0)
 // The pursuer advances only after the first input.
 escape.tick(1,right);escape.tick(32)
 assert.equal(escape.s.dead,1)
 escape.tick(38);assert.equal(escape.s.x,14);assert(!escape.s.hit)
 const mail=play('deliver')
 mail.tick(90,right);assert(mail.s.cargo&&!mail.s.marks)
 mail.tick(1,{b:true});assert(!mail.s.cargo&&mail.s.marks===1)
 const pit=play('leap');pit.tick(55,right);assert(pit.s.hit)
 const repair=play('mend');repair.tick(80,right);assert(!repair.s.marks)
 repair.tick(1,{b:true});assert.equal(repair.s.marks,1)
})

test('MCP fallback is explicit at start, after edits, review, export and reload',async()=>{
 const output=mkdtempSync(join(tmpdir(),'studio-story-'))
 const c=new Client({name:'story-test',version:'1'})
 const call=async(name,args)=>{
   const response=await c.callTool({name,arguments:args})
   assert(!response.isError,response.content[0].text)
   return JSON.parse(response.content[0].text)
 }
 try{
   await c.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/index.js')],env:{CHONK_PROFILE:'studio',CHONK_OUTPUT:output}}))
   const first=await call('start',{idea:'Un zorbax cherche un xylotrope',direct:true})
   assert.equal(first.artDirection.match,'fallback')
   assert(first.storyReview.fields.includes('mission'))
   const saved=await call('validate_creation',{studio:first.studio})
   const updated=await call('validate_creation',{edit:{draft:saved.draft,title:'Test'}})
   assert.deepEqual(updated.storyReview,first.storyReview)
   const check=await call('critique',{draft:updated.draft})
   assert.equal(check.status,'PLAYABLE WITH STORY REVIEW')
   assert(!check.meetsRecommendations)
   const out=await call('export_creation',{draft:updated.draft,htmlOnly:true})
   assert.deepEqual(out.storyReview,first.storyReview)
   const lighthouse=await call('start',{idea:'Un renard veille sur le phare du récif',reference:5,direct:true})
   assert(!lighthouse.storyReview)
   assert.equal(lighthouse.studio.power,'beat')
   assert.notEqual(lighthouse.studio.worlds[1].name,lighthouse.studio.story.action[0])
 }finally{await c.close()}
 assert.match(execFileSync(process.execPath,['src/cli.js','config','vibe'],{encoding:'utf8'}),/^command = "node"$/m)
})

test('First gap spring is visible to the simulation and single-use on generated routes only',()=>{
  const base=adapt(examples[0],'Un crabe pousse une boule',14)
  const {trial}=chooseRoute(base,14)
  const sim=physics({...trial,encounters:true})
  const level=sim.levels[0],s=sim.fresh()
  assert(level.spring&&!sim.levels[1].spring)
  assert(!physics({...examples[0],encounters:true}).levels[0].spring)
  while(s.x<level.intro+208&&s.tick<1000&&!s.dead)sim.step(s,{right:true})
  assert(s.saveUsed&&s.x>=level.intro+208&&!s.dead)
  s.x=level.spring.x;s.y=level.spring.y+3;s.ground=false;s.v=2
  for(let i=0;i<16&&!s.dead;i++)sim.step(s,{})
  assert.equal(s.dead,1)
})
