import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {effectSchema,exportEffect} from '../src/effects.js'
import {effectStrip} from '../studio/effects.js'
import {design,prepare,critique} from '../studio/design.js'
import {physics} from '../studio/physics.js'
import {run} from '../studio/robot.js'
import {html} from '../studio/export.js'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'

const palette=['#102438','#007ae2','#09f1da'],core='#fffdef'
const dir=()=>mkdtempSync(join(tmpdir(),'chonk-fx-'))
for(const kind of ['projectile','impact','pickup','aura','dust']){
  test(kind+': deterministic frames, bounded inks and transparent space',()=>{
    for(const [size,frames] of [[16,6],[48,9],[96,12]]){
      const params={kind,frames,size,palette,core,seed:42}
      const {images}=effectStrip(params)
      assert.deepEqual(images,effectStrip(params).images)
      assert.notDeepEqual(images,effectStrip({...params,seed:43}).images)
      assert.equal(images.length,frames)
      assert.ok(images.some(rows=>rows.some(row=>row[3]===core)))
      for(const rows of images){
        assert.ok(rows.length>0)
        assert.ok(rows.reduce((n,r)=>n+r[2],0)<size*size)
        for(const [x,y,w,c] of rows){
          assert.ok(x>=0&&x+w<=size&&y>=0&&y<size&&w>=1)
          assert.ok([...palette,core].includes(c))
        }
      }
    }
  })
}
test('real PNG/APNG export is byte-stable, horizontal and contains every frame',()=>{
  const opts={kind:'impact',frames:9,size:48,seed:17}
  const a=exportEffect(dir(),opts),b=exportEffect(dir(),opts)
  for(const key of ['apng','sheet'])assert.deepEqual(read(a[key]),read(b[key]))
  const sheet=read(a.sheet),animation=read(a.apng)
  assert.equal(sheet.readUInt32BE(16),432);assert.equal(sheet.readUInt32BE(20),48)
  assert.equal(animation.readUInt32BE(animation.indexOf('acTL')+4),9)
  assert.equal(animation.toString('latin1').split('fcTL').length-1,9)
})
test('untrusted effect requests are bounded before rasterization',()=>{
  for(const change of [{frames:5},{frames:13},{seed:-1},{seed:2**32},{palette:palette.slice(1)},{palette:Array(5).fill(core)},{size:97},{size:0},{core:'red'},{kind:'../x'}])
    assert.equal(effectSchema.safeParse({kind:'impact',...change}).success,false)
})
test('five powers have distinct animated auras',()=>{
  const strips=['magnet','saber','beat','gravity','ice'].map(power=>effectStrip({kind:'aura',power,palette,core}))
  assert.equal(new Set(strips.map(s=>JSON.stringify(s.images))).size,5)
})
const load=id=>prepare(design.parse(JSON.parse(read(new URL('../examples/'+id+'.json',import.meta.url))))).game
for(const id of ['pulse','rift','reef']){
  test(id+': win, mandatory power, retries, four poses, effects and standalone page',()=>{
    const game=load(id),sim=physics(game),s=sim.fresh()
    assert.ok(new Set(game.frames.map(a=>a.join(''))).size>=4)
    assert.equal(new Set(game.worlds.map(w=>w.motion)).size,game.worlds.length)
    for(let i=0;i<650;i++)sim.step(s,{right:true})
    assert.equal(s.dead,1);assert.ok(s.x<sim.levels[0].intro)
    const {inputs,report}=run(game,true),player=sim.fresh(),seen=new Set()
    assert.ok(report.won&&critique(game,report).passes)
    for(const input of inputs){
      const hits=player.hits,level=player.l,land=!player.ground,dead=player.hit
      sim.step(player,input)
      const now=player.bursts.filter(b=>b.start===player.tick).map(b=>b.kind)
      for(const kind of now)seen.add(kind)
      if(player.hits>hits)assert.ok(now.includes('impact'))
      if(land&&player.ground&&!dead&&!player.hit&&level===player.l&&player.x!==sim.levels[level].intro+7)assert.ok(now.includes('dust'))
    }
    assert.ok(player.won)
    assert.deepEqual([...seen].sort(),['dust','impact','pickup'])
    assert.equal(read(new URL('../examples/'+id+'.html',import.meta.url),'utf8')===html(game),true,'Rebuild the shipped standalone example')
  })
}
test('studio profile renders an effect without a draft and starts each new reference',async()=>{
  const c=new Client({name:'effects',version:'1'})
  try{
    await c.connect(new StdioClientTransport({command:process.execPath,args:['src/index.js'],env:{CHONK_PROFILE:'studio',CHONK_OUTPUT:dir()}}))
    const call=async(name,args)=>{
      const r=await c.callTool({name,arguments:args})
      assert.ok(!r.isError,r.content[0].text.slice(0,200))
      return JSON.parse(r.content[0].text)
    }
    const result=await call('render_creation',{effect:{kind:'pickup',frames:7,size:32,palette,core}})
    assert.equal(result.frames,7);assert.ok(read(result.sheet).length>100)
    for(const [i,id] of ['pulse','rift','reef'].entries()){
      const {studio}=await call('start',{idea:'demo',reference:i+5})
      assert.equal(studio.title,load(id).title)
    }
  }finally{await c.close()}
})
test('a missed challenge can be retried and completed without restarting the game',()=>{
  for(const id of ['pulse','rift','reef']){
    const game=load(id),sim=physics(game),s=sim.fresh()
    while(s.tick<600&&!s.hit)sim.step(s,{right:true})
    assert.equal(s.dead,1)
    for(let i=0;i<38;i++)sim.step(s,{})
    assert.ok(!s.hit&&s.x===14&&s.y===111)
    for(const k of run(game,true).inputs)sim.step(s,k)
    assert.ok(s.won)
  }
})
test('an active rhythm chain changes pickup score only on the beat',()=>{
  const game=load('pulse'),sim=physics(game)
  const collect=tick=>{
    const s=sim.fresh(),[x,y]=sim.levels[0].loot[0]
    Object.assign(s,{x,y:y+6,tick,ground:false})
    sim.step(s,{b:true})
    return s.score
  }
  assert.equal(collect(35),2)
  assert.equal(collect(17),1)
})
test('reef guardian requires an actual weapon hit, disarmed remixes still work',()=>{
  const game=load('reef')
  for(const armed of [true,false]){
    const sim=physics(armed?game:{...game,weapon:undefined})
    const s=sim.fresh(2),boss=sim.levels[2].events.at(-1)
    Object.assign(s,{x:boss.x-31,y:boss.y})
    sim.step(s,{b:true})
    assert.equal(s.boss,armed?3:2)
  }
})
test('the 48 pixel flash is solid at the core at non-integer scale',()=>{
  const {images,colors}=effectStrip({kind:'impact',frames:9,size:48,seed:1140})
  for(let y=21;y<=27;y++)for(let x=21;x<=27;x++){
    assert.ok(images[1].some(([left,row,w,c])=>row===y&&x>=left&&x<left+w&&c===colors.at(-1)))
  }
})
