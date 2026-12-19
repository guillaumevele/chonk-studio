import test from 'node:test'
import assert from 'node:assert/strict'
import {preferGL} from '../studio/export.js'
test('the offline 3D renderer keeps a usable backend on Windows',()=>{
 const win={userAgentData:{platform:'Windows'}}, mac={platform:'MacIntel'}
 const query=new URLSearchParams()
 const available={createElement:()=>({getContext:k=>k==='webgl2'?{}:null})}
 const unsupported={createElement:()=>({getContext:()=>null})}
 assert.equal(preferGL(query,win,available),true)
 assert.equal(preferGL(query,{platform:'Win32'},available),true)
 assert.equal(preferGL(query,mac,available),false)
 assert.equal(preferGL(query,win,unsupported),false)
 assert.equal(preferGL(query,win,{createElement(){throw Error()}}),false)
 assert.equal(preferGL(new URLSearchParams('webgpu'),win,available),false)
 assert.equal(preferGL(new URLSearchParams('webgl'),mac,available),true)
})
