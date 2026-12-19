import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {previewURL} from '../studio/export.js'

test('only the headless Windows preview selects WebGL2 and preserves the playable file path',()=>{
 const filename=resolve('Mes créations','test #1','index.html')
 const preview=new URL(previewURL(filename,'win32'))
 assert.equal(fileURLToPath(preview),filename)
 assert(preview.searchParams.has('webgl'))
 for(const system of ['darwin','linux'])assert.equal(previewURL(filename,system),pathToFileURL(filename).href)
})
