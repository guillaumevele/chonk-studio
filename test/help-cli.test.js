import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import test from 'node:test'

test('CLI help uses commands available outside the source checkout',()=>{
 const filename=fileURLToPath(new URL('../src/cli.js',import.meta.url))
 const help=execFileSync(process.execPath,[filename,'--help'],{encoding:'utf8'})
 assert(!help.includes('npm run'))
 for(const cmd of ['build fog','check','config','workshop']){
   assert(help.includes('node "'+filename+'" '+cmd))
 }
})
