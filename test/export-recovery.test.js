import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {encodeGIF} from '../studio/encoder.js'
const dir=mkdtempSync(join(tmpdir(),'chonk-encoder-'))
const command=(name,body)=>{
 const path=join(dir,name)
 writeFileSync(path,'#!/bin/sh\n'+body+'\n',{mode:0o755})
 return path
}
const attempt=options=>encodeGIF([Buffer.from('test')],join(dir,'a.gif'),options)
test('FFmpeg reports missing program, silent exit, stderr and signals separately',{skip:process.platform==='win32'},async()=>{
 await assert.rejects(attempt({command:join(dir,'missing')}),/ENOENT/)
 await assert.rejects(attempt({command:command('silent','exit 3')}),/exit 3 .*status=3/)
 await assert.rejects(attempt({command:command('error','echo invalid-frames >&2; exit 5')}),/invalid-frames .*status=5/)
 await assert.rejects(attempt({command:command('signal','kill -TERM $$')}),/signal SIGTERM/)
})
test('An encoding deadline and cancellation both leave the event loop responsive',{skip:process.platform==='win32'},async()=>{
 const slow=command('slow','exec sleep 8')
 let ran=false
 setTimeout(()=>{ran=true},10)
 await assert.rejects(attempt({command:slow,timeout:140}),/timeout after 140 ms .*ETIMEDOUT/)
 assert(ran)
 const stop=new AbortController()
 setTimeout(()=>stop.abort(),20)
 await assert.rejects(attempt({command:slow,signal:stop.signal}),/cancelled/)
})
test('Client and server timeouts use their respective units',()=>{
 const cfg=type=>execFileSync(process.execPath,['src/cli.js','config',type],{encoding:'utf8'})
 assert.equal(JSON.parse(cfg('claude-settings')).env.MCP_TOOL_TIMEOUT,'900000')
 assert.equal(JSON.parse(cfg('desktop-policy')).mcpToolTimeoutSec,900)
 for(const type of ['desktop','claude-code'])assert.equal(JSON.parse(cfg(type)).mcpServers.chonk.env.CHONK_EXPORT_TIMEOUT_MS,'900000')
 for(const type of ['vibe','codex'])assert.match(cfg(type),/tool_timeout_sec = 900/)
})
