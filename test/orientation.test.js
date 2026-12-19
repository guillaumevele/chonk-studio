import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {html} from '../studio/export.js'
import {prepare,design} from '../studio/design.js'
import {runInNewContext} from 'node:vm'

// Exercise the shape decision inside the exported scene's real resize handler.
// No GPU or installed browser required by the source-only test suite.
function renderer(preference,width,height){
 const input=design.parse(JSON.parse(readFileSync(new URL('../examples/reef.json',import.meta.url))))
 input.skin.form=preference
 const page=html(prepare(input).game)
 const scene=Buffer.from(page.match(/id=scene>data:text\/javascript;base64,([^<]+)/)[1],'base64').toString()
 const select=scene.match(/function uh\(\)\{(let N=o\.clientWidth[^]*?Zx\([^]*?\)),d\.setSize/)[1]
 const expr=page.match(/coque:studioGame.skin.shell,forme:([^}]+)/)[1]
 const form=runInNewContext(expr,{studioGame:input,portrait:width<=600&&width<height})
 const dataset={forme:form}
 return (w,h)=>runInNewContext(select,{
   o:{clientWidth:w,clientHeight:h},kx:{large:1,haut:1},document:{querySelector:()=>({dataset})},
   innerWidth:w,innerHeight:h,Zx:value=>value
 })
}
test('An active 3D scene changes orientation in both directions',()=>{
 const resize=renderer('auto',390,844)
 assert.equal(resize(390,844),'haut')
 assert.equal(resize(844,390),'large')
 assert.equal(resize(390,844),'haut')
})
test('Opening a tall cartridge in landscape keeps the wide controls',()=>{
 const resize=renderer('haut',844,390)
 assert.equal(resize(844,390),'large')
 assert.equal(resize(390,844),'haut')
})
