import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js'
import {creerPersonnage} from '../src/generateur-personnage.js'
import {identify,frenchName,identitySchema} from '../studio/identity.js'
import {design,prepare,examples} from '../studio/design.js'
import {birthSequence} from '../studio/birth.js'
import {revise} from '../studio/director.js'
import {exportBirth} from '../src/birth.js'

const dir=()=>mkdtempSync(join(tmpdir(),'chonk-birth-'))
const game=(identity,base=examples[0])=>prepare(design.parse(identify(base,identity))).game
test('same canonical name, same pixels, accessory, palette and poses across cartridges',()=>{
 const a=game({name:'Léon'}),b=game({name:' LE\u0301ON '},examples[1])
 assert.deepEqual(a.hero,b.hero)
 assert.deepEqual(a.inks,b.inks)
 assert.deepEqual(a.frames,b.frames)
 assert.equal(a.frames.length,10)
 assert.ok(new Set(a.frames.map(f=>f.join(''))).size>=4)
 assert.equal(creerPersonnage('',undefined,'Léon').accessoire,creerPersonnage('',undefined,'léon').accessoire)
 assert.deepEqual(game({name:'Léon',seed:82}).hero,a.hero)
 assert.equal(a.heroName,'Léon')
 assert.equal(b.heroName,'LE\u0301ON')
 const saved=JSON.stringify(identify(examples[1],{name:b.heroName}))
 assert.deepEqual(prepare(design.parse(JSON.parse(saved))).game,b)
})
test('50 names provide at least 45 distinct grids even without palette differences',()=>{
 for(const description of ['','lapin rose couronne']){
   const grids=new Set()
   for(let i=0;i<50;i++){
     const {pixels}=creerPersonnage(description,undefined,'Nom'+i)
     assert.equal(pixels.length,16)
     assert.ok(pixels.every(r=>/^[.0123]{18}$/.test(r)))
     grids.add(pixels.join(''))
   }
   console.log(JSON.stringify({description,names:50,distinct:grids.size}))
   assert.ok(grids.size>=45)
 }
})
test('explicit hero keywords override defaults and named sprites are opt-in',()=>{
 const classic=creerPersonnage('chaton')
 assert.equal(classic.largeur,24)
 assert.equal(classic.hauteur,18)
 for(const name of ['Milo','Alba','Léo']){
   const p=creerPersonnage('lapin bleu avec une couronne',undefined,name)
   assert.equal(p.type,'lapin')
   assert.equal(p.accessoire,'couronne')
   assert.equal(p.palette[2],'#6ec8ff')
   assert.deepEqual(creerPersonnage('lapin','echo',name).palette,creerPersonnage('lapin','echo').palette)
 }
})
test('automatic French names and titles are repeatable and skip occupied names',()=>{
 const identity={autoName:true,autoTitle:true,seed:1140}
 const a=identify(examples[0],identity)
 assert.deepEqual(identify(examples[0],identity),a)
 assert.deepEqual(identify(a,identity),a)
 assert.deepEqual(revise(a,{draft:'x',identity}).input,a)
 const together=revise(examples[0],{draft:'x',identity,world:{number:1,name:a.heroName}}).input
 assert.notEqual(together.heroName,together.worlds[0].name)
 const used=[]
 for(let i=0;i<12;i++){
   const name=frenchName(1140,used)
   assert.ok(!used.includes(name))
   used.push(name)
 }
 const other=structuredClone(examples[0])
 other.worlds[0].name=a.heroName.toUpperCase()
 other.worlds[1].name=a.title
 const b=identify(other,identity)
 assert.notEqual(b.heroName,a.heroName)
 assert.notEqual(b.title,a.title)
 assert.equal(identify(other,{...identity,name:'Léon'}).heroName,'Léon')
 assert.deepEqual(identify(other,{autoTitle:true}).hero,other.hero)
 for(const v of [{},{seed:-1,autoName:true},{name:'  '},{name:'<svg>'}])assert.equal(identitySchema.safeParse(v).success,false)
})
test('a saved named hero remains editable and resets inherited attack art',()=>{
 const old=JSON.parse(read(new URL('../examples/fog.json',import.meta.url)))
 assert.ok(old.weapon.poses)
 const a=identify(old,{name:'Léon'})
 assert.equal(a.weapon.poses,undefined)
 assert.ok(old.weapon.poses)
 const edited=revise(a,{draft:'x',hero:old.hero,inks:old.inks}).input
 assert.deepEqual(prepare(edited).game.frames[0],old.hero)
 assert.equal(edited.heroName,'Léon')
})
test('four hatching keys differ, APNG is deterministic, and the final sprite matches the game',()=>{
 const g=game({name:'Léon'}),v=birthSequence(g)
 assert.equal(new Set(Object.values(v.keys).map(i=>v.frames[i].join(''))).size,4)
 assert.equal(v.delays.length,v.frames.length)
 assert.ok(v.frames.every(f=>f.length===28&&f.every(row=>/^[0-8]{32}$/.test(row))))
 g.hero.forEach((row,y)=>[...row].forEach((value,x)=>{
   if(value!=='.')assert.equal(v.frames[v.keys.repos][y+7][x+7],value)
 }))
 const a=exportBirth(dir(),g),b=exportBirth(dir(),g)
 assert.deepEqual(read(a.apng),read(b.apng))
 assert.equal(read(a.apng).readUInt32BE(41),16)
 for(const k in a.keyframes)assert.deepEqual(read(a.keyframes[k]),read(b.keyframes[k]))
})
test('both MCP profiles support generating, changing, rendering and exporting a named hero',async()=>{
 for(const profile of ['studio','all']){
  const client=new Client({name:'birth-test',version:'1'})
  try{
   await client.connect(new StdioClientTransport({command:process.execPath,args:[resolve('src/index.js')],env:{CHONK_PROFILE:profile,CHONK_OUTPUT:dir()}}))
   const call=async(name,args)=>{
    const r=await client.callTool({name,arguments:args})
    assert(!r.isError,r.content[0].text.slice(0,200))
    return JSON.parse(r.content[0].text)
   }
   const a=await call('start',{idea:'Un héros',identity:{name:'Milo'}})
   assert.equal(a.studio.heroName,'Milo')
   const b=await call('validate_creation',{edit:{draft:a.draft,identity:{autoName:true,seed:1140,autoTitle:true}}})
   assert.equal(b.studio.heroName,frenchName(1140))
   const image=await call('render_creation',{draft:b.draft,birth:true})
   const out=await call('export_creation',{draft:b.draft,htmlOnly:true,workshop:true})
   assert.deepEqual(read(image.apng),read(out.birth.apng))
   assert.deepEqual(JSON.parse(read(out.creation)),b.studio)
   assert.ok(read(out.page,'utf8').includes('Revoir la naissance'))
   assert.ok(read(out.workshop,'utf8').includes('Revoir la naissance'))
   assert.ok((await client.callTool({name:'render_creation',arguments:{draft:b.draft,birth:true,effect:{kind:'impact'}}})).isError)
   if(profile==='all'){
     const classic=await call('creer_personnage',{nom:'Milo',description:''})
     assert.deepEqual(classic.pixels,a.studio.hero)
     assert.deepEqual(classic.palette,a.studio.inks)
   }
  }finally{await client.close()}
 }
})
