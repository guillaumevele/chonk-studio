import test from 'node:test'
import assert from 'node:assert/strict'
import {design,examples,prepare,skies} from '../studio/design.js'
import {sceneBook,lifeLayer,conversation} from '../studio/life.js'
import {painter} from '../studio/art.js'
import {run} from '../studio/robot.js'
import {physics} from '../studio/physics.js'
import {direct,propose} from '../studio/direction.js'
import {html} from '../studio/export.js'
const input=direct(examples[0],propose('Un récif à marée basse',4,1445),{name:'Ilo'})
const build=(options={})=>prepare(design.parse({...input,oneButton:true,...options})).game
const game=build(),sim=physics(game)
const art=painter({},game,sim,skies,true),env=art.life[0]
const canvas=(draw)=>{
  const raw=Array(160*144).fill('.')
  draw((x,y,w,h,c)=>{
    assert([x,y,w,h].every(Number.isInteger))
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&i<160&&j>=0&&j<144)raw[j*160+i]=c
  })
  return raw
}
const water=(t,contact)=>canvas(r=>env.water(r,t,0,contact))
const box=env.mask
const span=(a,y)=>a.slice(y*160,(y+1)*160)
test('A1 | coast mask, four local colours and a dark bed',()=>{
 for(const theme of ['Récif','Marée','Lanternes']){
   const g=build({worlds:game.worlds.map(w=>({...w,name:theme}))})
   const view=painter({},g,physics(g),skies,true),e=view.life[0]
   const pixels=canvas(r=>e.water(r,0)),inks=new Set(pixels.filter(v=>v!=='.'))
   assert(e.mask&&inks.size>=3&&inks.size<=4)
   assert([...inks].every(c=>view.worlds[0].palette.includes(c)))
   assert(span(pixels,e.mask.bottom).every(c=>c===e.tones[0]))
   assert(!span(pixels,e.mask.top).includes(e.tones[0]))
 }
})
test('A2 | exact 48 tick loop changes only water indices',()=>{
 const a=water(0)
 let different=0
 for(let t=1;t<=48;t++){
  const b=water(t)
  for(let i=0;i<b.length;i++){
    const inside=i%160>=box.left&&i%160<=box.right&&Math.floor(i/160)>=box.top&&Math.floor(i/160)<=box.bottom
    if(!inside)assert.equal(b[i],'.')
    else assert(env.tones.includes(b[i]))
    if(a[i]!==b[i])different++
  }
  if(t===48)assert.deepEqual(a,b)
 }
 assert(different>100)
})
test('A3 | actual beacon and integer reflection are vertically aligned',()=>{
 const source=canvas(r=>env.details(r,0))
 assert.equal(source[86*160+env.source],art.worlds[0].palette[15])
 const offsets=new Set()
 for(let t=0;t<48;t++){
  const frame=water(t)
  for(let row=8;row<15;row++){
   const shift=env.shift(t,row)
   offsets.add(shift)
   if((row+Math.floor(t/6))%4!==2){
    const x=env.source+shift
    assert.equal(span(frame,box.top+row)[x],env.tones[2])
    assert(Math.abs(x-env.source)<=1)
   }
  }
 }
 assert.deepEqual([...offsets].sort(),[-1,0,1])
})
test('A4 | real landings drive neighbouring springs then decay before 60 ticks',()=>{
 for(const oneButton of [true,false]){
  const sim=physics(build({oneButton})),s=sim.fresh()
  sim.step(s,{a:true})
  for(let i=0;i<60&&!s.contact;i++)sim.step(s,{})
  assert(s.contact&&s.ground&&s.contact.t===s.tick)
  assert(Math.max(...[0,1,2,3].map(d=>env.height(d,0)))>=2)
  assert(env.height(4,5)>0)
  assert.notDeepEqual(water(s.tick,s.contact),water(s.tick))
  const max=t=>Math.max(...Array.from({length:65},(_,x)=>Math.abs(env.height(t,x-32))))
  assert(max(0)>0)
  for(let t=40;t<=65;t++)assert(max(t)<1)
  assert.deepEqual(water(s.tick+60,s.contact),water(s.tick+60))
 }
})
test('A5 | broken foam touches the shore, splash lasts six frames',()=>{
 for(let t=0;t<48;t++){
  const a=water(t),foam=env.tones[3]
  const count=span(a,box.top).filter(c=>c===foam).length
  assert(count>0&&count<160)
  assert(!a.slice(160*(box.top+3)).includes(foam))
  const spill=water(t,{t:0,x:45}).slice(0,160*box.top).filter(c=>c!=='.')
  assert.equal(spill.length,t<6?8:0);assert(spill.every(c=>c===foam))
 }
})
test('B | bounded generated dialogue changes on return and landing in both locales',()=>{
 for(const scene of JSON.parse(JSON.stringify(game.book))){
  const first=conversation(scene,{}),back=conversation(scene,{met:true}),after=conversation(scene,{landed:true,met:true})
  assert(first.lines[0][0].includes('Ilo'));assert(first.lines[1][0].includes(game.direction.theme))
  assert.equal(new Set([first.id,back.id,after.id]).size,3)
  for(const node of scene.nodes){
    assert(node.lines.length<=4)
    for(const i of [0,1])assert(node.lines.reduce((t,line)=>t+line[i].length/40+.9,0)<6)
  }
 }
 assert(html(game).includes(JSON.stringify(game.book)))
})
test('C1 | each scene has one task and three exact independently moving details',()=>{
 for(const [i,e] of art.life.entries()){
  const scene=game.book[i]
  assert(Number.isInteger(scene.hour)&&scene.task.length===2&&scene.accessory==='beacon')
  const frames=[0,12,24,36,48].map(t=>canvas(r=>e.details(r,t)))
  assert.deepEqual(frames[0],frames[4])
  for(const [a,b] of [[74,82],[100,112],[115,130]]){
    const states=new Set(frames.map(f=>f.filter((c,k)=>k%160>=a&&k%160<=b).join('')))
    assert(states.size>=2&&states.size<=4)
  }
  assert(frames.every(f=>f.every(c=>c==='.'||art.worlds[i].palette.includes(c))))
 }
})
test('C2 | hour preserves geometry and changes only the tile ramp',()=>{
 const variants=[12,23].map(hour=>{
  const g=build({worlds:game.worlds.map(w=>({...w,hour}))})
  const sim=physics(g),pixels=canvas(r=>{
    const ctx={fillRect(x,y,w,h){r(x,y,w,h,this.fillStyle)},fillText(){}}
    painter(ctx,g,sim,skies,true).paint(sim.fresh())
  })
  return {pixels,sim}
 })
 const [a,b]=variants
 assert.deepEqual(a.sim.levels,b.sim.levels)
 const changed=a.pixels.flatMap((c,i)=>b.pixels[i]!==c?[i]:[])
 assert(changed.length>0&&changed.every(i=>i>=111*160))
 const light=[12,23].map(hour=>canvas(r=>lifeLayer({...game.book[0],hour},art.worlds[0].palette).platform(r,4,91,60,24)))
 assert.deepEqual(...light.map(p=>p.map(c=>c!=='.')))
})
test('D1 | a single gesture wins a block run and uses the clasp once',()=>{
 const g=build({blocks:true}),sim=physics(g),s=sim.fresh(),{inputs,report}=run(g,true)
 assert(report.won)
 let saves=0
 for(const k of inputs){
  assert(Object.keys(k).every(key=>key==='a'))
  sim.step(s,k);if(s.saveFlash===24)saves++
 }
 assert(s.won);assert.equal(saves,1)
 const idle=sim.fresh()
 for(let i=0;i<300;i++)sim.step(idle,{})
 assert(idle.dead>0)
})
test('D2 | tempo sets the crossings and a low pass scores more',()=>{
 const timing=[75,120].map(tempo=>physics(build({score:{...game.score,tempo}})).levels[0].events)
 assert(timing[0][0].x>timing[1][0].x)
 for(const [i,tempo] of [75,120].entries())for(const e of timing[i])assert.equal(e.x-15,e.step*1800/tempo)
 const attempt=lead=>{
  const s=sim.fresh(),target=sim.levels[0].events[0].x
  while(!s.cleared&&!s.dead)sim.step(s,{a:target-s.x===lead})
  return s.score
 }
 assert.equal(attempt(20),1);assert.equal(attempt(5),3)
})
test('D3 | the body visibly leaps before the title, within 19 ticks',()=>{
 const g=build({blocks:true}),sim=physics(g),y=[],labels=[]
 let ink
 const ctx={set fillStyle(c){ink=c},fillText(s){labels.push(s)},fillRect(x,b,w,h){
  if(x===41&&w===11&&h===12&&ink)y.push(b)
 }}
 const p=painter(ctx,g,sim,skies,true)
 p.paint(sim.fresh(),'title',1)
 assert(!labels.includes(g.title))
 p.paint(sim.fresh(),'title',19)
 assert(labels.includes(g.title))
 assert.equal(y.length,2);assert(y[0]-y[1]>30)
})
test('B2 C3 | exported page at 390px, offline radio, return of control, day and night',async()=>{
 const {chromium}=await import('playwright')
 const {pathToFileURL}=await import('node:url')
 const {mkdtempSync,writeFileSync}=await import('node:fs')
 const {join}=await import('node:path')
 const {tmpdir}=await import('node:os')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const hour of [10,23]){
   const g=build({oneButton:false,worlds:game.worlds.map(w=>({...w,hour}))})
   const name=join(mkdtempSync(join(tmpdir(),'local-radio-')),'game.html')
   writeFileSync(name,html(g))
   const page=await browser.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,locale:'fr'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   await page.addInitScript(()=>{
    window.voices=0;window.fetches=0
    const osc=AudioContext.prototype.createOscillator,raf=requestAnimationFrame
    AudioContext.prototype.createOscillator=function(){voices++;return osc.call(this)}
    window.fetch=()=>{fetches++;throw Error('offline')}
    let time=1
    window.requestAnimationFrame=f=>{if(f.name==='image'){window.frame=f;return 0}return raf(f)}
    window.playTicks=n=>{for(let i=0;i<n;i++){frame(time);time+=1000/60+.000001}return consoleGame.etat().jeu}
   })
   await page.goto(pathToFileURL(name).href+'#flat')
   await page.waitForFunction(()=>window.consoleGame&&typeof window.frame==='function')
   const step=n=>page.evaluate(n=>playTicks(n),n)
   await page.keyboard.press('Enter')
   const at=await step(45),notes=await page.evaluate(()=>voices)
   assert.equal(notes>0,hour===10)
   await page.locator('#talk').tap()
   assert.equal((await step(24)).dialogue,'first')
   assert(await page.evaluate(n=>voices>n,notes))
   await page.keyboard.press('Escape')
   await page.keyboard.down('ArrowRight')
   assert((await step(1)).x>at.x)
   await page.keyboard.up('ArrowRight')
   await page.keyboard.press('t')
   assert.equal((await step(2)).dialogue,'return')
   await page.touchscreen.tap(22,65)
   assert.equal((await step(1)).mode,'play')
   await page.locator('button[data-k=a]').tap()
   const landing=await step(45)
   assert(landing.landed&&landing.contact)
   await page.keyboard.press('t')
   assert.equal((await step(3)).dialogue,'landed')
   assert.equal((await step(350)).mode,'play')
   assert.equal(await page.evaluate(()=>fetches),0)
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
})

test('D4 | six full tracks at 75 BPM finish without truncating the playtest',()=>{
 const {direction,...base}=examples[0]
 const input={...base,power:'ice',oneButton:true,blocks:true,score:{seed:0,tempo:75,mode:'major',bass:Array(16).fill(48),drums:Array(16).fill(1)},worlds:Array.from({length:6},(_,i)=>({...base.worlds[i%3],motion:undefined,name:'Ile '+i,track:'!'.repeat(14),heights:'0'.repeat(14)}))}
 const {game}=prepare(design.parse(input))
 const report=run(game).report
 assert(report.frames>60*230)
 assert.equal(report.deaths,0)
 assert(report.won)
})
