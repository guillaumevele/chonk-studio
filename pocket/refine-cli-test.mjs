import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs'
import {join,dirname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'

const cli=fileURLToPath(new URL('./refine.mjs',import.meta.url))
const cwd=mkdtempSync(join(tmpdir(),'pocket-refine-cli-')),out=join(cwd,'new outputs')
const read=file=>readFileSync(file,'utf8')
const arcade=JSON.stringify({game:'midnight',level:1,lang:'fr',seed:37})
const world=JSON.stringify({mode:'library',lang:'en',name:'Tram',projectId:'test-refine-tram',missions:[{id:'watch'}]})
const originals={'game one.json':arcade,'invalid.json':'{','game.html':world,'wrong.json':'{"mode":"invalid"}','tram.json':world,'unlisted.json':arcade}
for(const [file,text] of Object.entries(originals))writeFileSync(join(cwd,file),text,{flag:'wx'})
function run(args,status){
  const r=spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',env:{...process.env,CHONK_OUTPUT:out}})
  assert.equal(r.status,status,r.stderr+'\n'+r.stdout)
  if(status===2)return
  const file=r.stdout.trim().split(/\r?\n/).at(-1).slice('Bilan '.length)
  assert.equal(dirname(dirname(file)),out)
  const data=JSON.parse(read(file))
  for(const row of data.items.filter(i=>i.ok)){
    for(const unit of [row.result.compatible,row.result.variant].filter(Boolean)){
      for(const field of ['page','project','proof']){
        assert(statSync(unit[field]).size>0)
        assert(unit[field].startsWith(dirname(file)+sep))
      }
      JSON.parse(read(unit.project))
      JSON.parse(read(unit.proof))
    }
  }
  return {data,file,stderr:r.stderr}
}
run([],2)
const first=run(['invalid.json','game one.json','missing.json','game.html','wrong.json','tram.json'],1)
const {items}=first.data
assert.deepEqual(items.map(i=>i.ok),[false,true,false,false,false,true],JSON.stringify(items.map(i=>i.error)))
assert.equal(first.data.edition,'refresh')
assert.equal(first.data.failed,4)
assert.equal(first.data.total,6)
assert.equal(items[1].result.family,'arcade')
assert.equal(items[5].result.family,'world')
assert(!items[5].result.variant&&!items[1].result.variant)
for(const row of items.filter(i=>!i.ok))assert(first.stderr.includes(row.error))
const saved=read(first.file)
const second=run(['--remix','tram.json','game one.json'],0)
assert.equal(second.data.edition,'remix')
assert.equal(second.data.failed,0)
assert.equal(second.data.items.length,2)
assert(second.data.items.some(r=>r.result.variant))
assert.notEqual(second.file,first.file)
assert.equal(read(first.file),saved)
assert.equal(readdirSync(out).length,2)
for(const [file,text] of Object.entries(originals))assert.equal(read(join(cwd,file)),text)
console.log('OK, refresh and remix, mixed batch, HTML ignored, original files and previous reports preserved',out)
const fixed=JSON.stringify({mode:'library',name:'Fixe',missions:[{id:'race',rules:{circuit:1,turbo:2,pit:'crew'},seed:213}]})
writeFileSync(join(cwd,'fixed.json'),fixed,{flag:'wx'})
const partial=run(['--remix','fixed.json','tram.json'],1)
const [unchanged,remixed]=partial.data.items
assert.equal(partial.data.failed,1)
assert.equal(unchanged.ok,false)
assert.match(unchanged.error,/aucune variante/i)
assert(partial.stderr.includes(unchanged.error))
assert(!unchanged.result.variant)
for(const field of ['page','project','proof'])assert(statSync(unchanged.result.compatible[field]).size>0)
assert(remixed.ok&&remixed.result.variant)
assert.equal(read(join(cwd,'fixed.json')),fixed)
console.log('OK, explicit missing variant, compatible files retained, next remix generated')

writeFileSync(join(cwd,'oversize.json'),' '.repeat(1024*1024)+arcade,{flag:'wx'})
const large=run(['oversize.json','game one.json'],1)
assert.match(large.data.items[0].error,/1 Mio/)
assert(large.data.items[1].ok)
{
const {refineArcade}=await import('./src/refinement.js')
let calls=0
const partial=await refineArcade(JSON.parse(arcade),'remix',async()=>{
  if(calls++)throw Error('Simulated late export failure')
  return {page:'ready.html',proof:'proof.json',project:'project.json',report:{trials:[]}}
})
assert.equal(partial.status,'incomplete')
assert.equal(partial.compatible.page,'ready.html')
assert(!partial.variant)
assert.match(partial.error,/late export failure/)
console.log('Oversized file skipped, following recipe processed and partial output reported')


}
