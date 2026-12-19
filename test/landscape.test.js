import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {livingWorld} from '../studio/landscape.js'
import {painter} from '../studio/art.js'
import {physics} from '../studio/physics.js'
import {design,prepare,skies,ratio} from '../studio/design.js'
import {revise} from '../studio/director.js'

function canvas(){
  const colors=new Set(),pixels=new Uint32Array(160*144),inks=new Map()
  const ctx={
    fillRect(x,y,w,h,color){
      const c=color??this.fillStyle
      if(!inks.has(c)){assert.match(c,/^#[a-f0-9]{6}$/i);inks.set(c,1+parseInt(c.slice(1),16))}
      colors.add(c)
      const left=Math.max(0,Math.floor(x)),right=Math.min(160,Math.floor(x)+Math.ceil(w))
      if(right<=left)return
      for(let j=Math.max(0,Math.floor(y));j<Math.min(144,Math.floor(y)+Math.ceil(h));j++)
        pixels.fill(inks.get(c),160*j+left,160*j+right)
    }
  }
  return {ctx,colors,pixels}
}
const input=id=>design.parse(JSON.parse(read(new URL('../examples/'+id+'.json',import.meta.url))))
const base=input('rift')
for(const id of ['pulse','rift','reef','fog']){
  test(id+' scenery keeps one closed palette across cameras, layers and times',()=>{
    const {game}=prepare(input(id)),sim=physics(game),{ctx,colors,pixels}=canvas(),art=painter(ctx,game,sim,skies,true)
    for(const [i,world] of art.worlds.entries()){
      colors.clear()
      const draw=(t,x=14)=>{
        pixels.fill(0)
        art.paint({...sim.fresh(i),x},'landscape',t)
        assert(!pixels.includes(0),'the entire viewport must be painted')
        return pixels.slice()
      }
      const start=draw(0),later=draw(1800)
      const changed=later.reduce((n,c,j)=>n+Number(c!==start[j]),0)
      assert.ok(changed>160*144*.17,game.worlds[i].name+' changed only '+changed+' pixels')
      for(const t of [29,177,422,816,1200,2400])draw(t,11+t%sim.levels[i].end)
      assert.ok(colors.size<=16)
      assert([...colors].every(c=>world.palette.includes(c)))
      assert.equal(new Set(world.periods).size,4)
      console.log(game.worlds[i].name,colors.size,'inks,',changed,'pixels changed after 30 s')
    }
  })
}
test('all six ramps get paler and lose contrast in the distance',()=>{
  for(const sky of Object.keys(skies)){
    const {planes,palette}=livingWorld({...base.worlds[0],sky},'windmill',88)
    assert.equal(new Set(palette).size,16)
    assert.ok(planes.length>=3)
    let last=0,light=22,dark=22
    for(const [shadow,sun] of planes){
      const contrast=ratio(shadow,sun),l=ratio(sun,'#000000'),d=ratio(shadow,'#000000')
      assert(l>d&&d<dark&&l<light&&contrast>last)
      last=contrast;light=l;dark=d
    }
  }
})
test('same explicit world seed renders identical scenery after a title change',()=>{
  const edited=revise(base,{draft:'x',world:{number:1,seed:1155}}).input
  const picture=data=>{
    const {game}=prepare(data),sim=physics(game),{ctx,pixels}=canvas()
    painter(ctx,game,sim,skies,true).paint(sim.fresh(),'landscape',328)
    return pixels
  }
  assert.deepEqual(picture(edited),picture({...edited,title:'Autre titre'}))
  assert.notDeepEqual(picture(edited),picture(revise(edited,{draft:'x',world:{number:1,seed:1156}}).input))
  assert(!design.safeParse({...base,worlds:base.worlds.map(w=>({...w,seed:-1}))}).success)
})
test('only upper shallow boughs collect snow or moss, trunks taper to one pixel',()=>{
  for(const sky of ['polar','mint']){
    const world=livingWorld({...base.worlds[0],sky},'comet',1155)
    assert.equal(world.taper.at(-1),1)
    assert(world.taper.slice(1).every((v,i)=>v<world.taper[i]))
    for(const [dx,dy] of [[0,12],[-2,5],[2,-5],[4,3]])assert.equal(world.cap(dx,dy,1),0)
    assert(world.cap(-10,-2,1)>world.cap(-10,-2,0))
    assert.equal(world.cap(10,-2,1),sky==='polar'?4:2)
  }
})
test('the resident is autonomous and its visible pixels change as the player approaches',()=>{
  const world=livingWorld(base.worlds[0],'comet',72)
  const x=126+world.seed%10
  const timeline=Array.from({length:600},(_,t)=>world.gaze(t,x,12))
  assert.ok(timeline.some(v=>v.hide===10)&&timeline.some(v=>!v.hide))
  assert.ok(timeline.some(v=>v.blink)&&timeline.some(v=>!v.blink))
  const t=timeline.findIndex(v=>!v.hide&&!v.blink)
  const image=hero=>{
    const {ctx,pixels}=canvas()
    world.back(ctx.fillRect.bind(ctx),t,0,hero,0)
    return pixels
  }
  const away=image(12),close=image(x),other=image(158)
  assert.ok(close.reduce((n,c,i)=>n+(c!==away[i]),0)>40)
  assert.notDeepEqual(other,away)
})
test('independent particle passes draw distinct moving pixels on both sides of the actor',()=>{
  const world=livingWorld(base.worlds[0],'whale',22)
  const pass=(front,t)=>{
    const {ctx,pixels}=canvas()
    world.weather(ctx.fillRect.bind(ctx),t,0,front)
    assert(pixels.some(v=>v!==0))
    return pixels
  }
  assert.notDeepEqual(pass(false,30),pass(true,30))
  for(const front of [true,false])assert.notDeepEqual(pass(front,0),pass(front,150))
})
test('the studio profile renders a selected backdrop and refuses a nonexistent world or conflicting render',async()=>{
  const {Client}=await import('@modelcontextprotocol/sdk/client/index.js')
  const {StdioClientTransport}=await import('@modelcontextprotocol/sdk/client/stdio.js')
  const {mkdtempSync}=await import('node:fs')
  const {resolve,join}=await import('node:path')
  const {tmpdir}=await import('node:os')
  const client=new Client({name:'studio-landscape',version:'1'})
  try{
    await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/index.js')],env:{CHONK_PROFILE:'studio',CHONK_OUTPUT:mkdtempSync(join(tmpdir(),'studio-world-'))}}))
    const {draft}=JSON.parse((await client.callTool({name:'start',arguments:{idea:'Les fonds marins',reference:7}})).content[0].text)
    const render=args=>client.callTool({name:'render_creation',arguments:{draft,...args}})
    const output=await render({landscape:2})
    assert(!output.isError)
    const v=JSON.parse(output.content[0].text)
    assert.equal(v.name,input('reef').worlds[1].name)
    assert.equal(v.frames*v.frameMs,5000)
    assert.equal(read(v.apng).readUInt32BE(41),50)
    assert.notDeepEqual(read(v.beginning),read(v.later))
    for(const args of [{landscape:4},{landscape:1,birth:true},{landscape:1,effect:{kind:'impact'}}])
      assert((await render(args)).isError)
  }finally{await client.close()}
})
