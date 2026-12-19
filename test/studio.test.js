import {test} from 'node:test'
import assert from 'node:assert/strict'
import {examples,prepare,design,critique} from '../studio/design.js'
import {html} from '../studio/export.js'
import {run} from '../studio/robot.js'
import {physics} from '../studio/physics.js'
import {encoderAPNG} from '../src/apng.js'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
test('reference cartridges finish on replay without state edits',()=>{
  for(const item of examples){
    const c=prepare(design.parse(item))
    assert.ok(c.derived.length)
    const {inputs,report}=run(c.game,true)
    assert.ok(critique(c.game,report).passes,JSON.stringify(report))
    const sim=physics(c.game),s=sim.fresh()
    for(const k of inputs)sim.step(s,k)
    assert.ok(s.won&&s.dead===report.deaths&&s.score===report.score)
    const page=html(c.game)
    assert.match(page,/data:text\/javascript;base64,/)
    assert.doesNotMatch(page,/await import\(new URL\('console-3d-scene/)
  }
})
test('rejects mismatched poses, silhouette, colours, script and unwalkable rises',()=>{
  const e=examples[0]
  for(const update of [{hero:['...']},{title:'</script>'},{worlds:[]}])assert.ok(!design.safeParse({...e,...update}).success)
  for(const update of [{poses:Array(9).fill(e.hero)},{poses:Array(9).fill(e.hero.map(r=>'.'.repeat(r.length)))},
    {enemy:[e.hero,e.hero.slice(1)]},{skin:{...e.skin,paint:'#ffffff'}},{inks:Array(4).fill('#222222')},
    {worlds:[{...e.worlds[0],heights:'030303030'}]}])assert.ok(prepare({...e,...update}).errors.length)
})
test('chasm diagnostics distinguish the powers',()=>{
  const world={...examples[0].worlds[0],track:'wgXpc!fhG'}
  for(const power of ['gravity','magnet','beat','saber','ice']){
    const r=run({...examples[0],power,worlds:[world]}).report
    assert.equal(r.won,['gravity','magnet','beat'].includes(power))
    assert.equal(r.impossible.length,Number(!r.won))
  }
})
test('animated PNG chunks have consecutive sequence numbers',()=>{
  const data=encoderAPNG(2,2,Array.from({length:3},()=>new Uint8Array(16)),[50,50,50])
  let nums=[]
  for(let i=8;i<data.length;i+=data.readUInt32BE(i)+12)if(['fcTL','fdAT'].includes(data.toString('ascii',i+4,i+8)))nums.push(data.readUInt32BE(i+8))
  assert.deepEqual(nums,[0,1,2,3,4])
})
test('stdio resources, prompts and iterative quality loop',async()=>{
  const c=new Client({name:'studio',version:'1'})
  try{
    await c.connect(new StdioClientTransport({command:process.execPath,args:['src/index.js']}))
    const {resources}=await c.listResources(), {prompts}=await c.listPrompts()
    assert.equal(resources.length,3);assert.equal(prompts.length,3)
    const first=await c.readResource({uri:resources[0].uri})
    const prompt=await c.getPrompt({name:prompts[0].name,arguments:{idea:'Cerf-volant'}})
    assert.match(prompt.messages[0].content.text,/Cerf-volant/)
    async function call(name,args){
      const r=await c.callTool({name,arguments:args})
      assert.ok(!r.isError,r.content[0].text);return JSON.parse(r.content[0].text)
    }
    const {draft}=await call('validate_creation',{studio:JSON.parse(first.contents[0].text)})
    assert.ok((await call('playtest',{draft,metricsOnly:true})).won)
    assert.ok((await call('critique',{draft})).passes)
  }finally{await c.close()}
})
