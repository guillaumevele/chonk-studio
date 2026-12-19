import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'

export function binary(){
  if(process.env.CHONK_FFMPEG)return process.env.CHONK_FFMPEG
  if(process.platform==='darwin'){
    const path=['/opt/homebrew/bin/ffmpeg','/usr/local/bin/ffmpeg'].find(f=>existsSync(f))
    if(path)return path
  }
  return 'ffmpeg'
}

export function encodeGIF(frames,file,{signal,timeout=240000,command=binary()}={}){
  return new Promise((resolve,reject)=>{
    signal?.throwIfAborted()
    const args=['-nostdin','-v','error','-threads','1','-f','image2pipe','-framerate','4','-i','pipe:0',
      '-filter_complex_threads','1','-filter_complex','split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=3','-loop','0',file]
    const child=spawn(command,args,{stdio:['pipe','ignore','pipe'],windowsHide:true})
    let stderr='',failure,pipeError,expired=false
    const stop=()=>child.kill('SIGKILL')
    const timer=setTimeout(()=>{expired=true;stop()},timeout)
    signal?.addEventListener('abort',stop,{once:true})
    child.stderr.setEncoding('utf8')
    child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-4096)})
    child.on('error',error=>{failure=error})
    child.stdin.on('error',error=>{pipeError=error})
    child.on('close',(code,reason)=>{
      clearTimeout(timer)
      signal?.removeEventListener('abort',stop)
      if(code===0&&!reason&&!expired&&!signal?.aborted&&!failure&&!pipeError)return resolve()
      const detail=stderr.trim()||failure?.message||(expired?'timeout after '+timeout+' ms':
        signal?.aborted?'cancelled':reason?'signal '+reason:'exit '+code)
      const context=[expired?'ETIMEDOUT':signal?.aborted?'aborted':failure?.code,
        'status='+code,'signal='+(reason||'none'),pipeError?.code].filter(Boolean).join(', ')
      reject(Error('FFmpeg: '+detail+' ('+context+')'+(failure?.code==='ENOENT'?' Install ffmpeg or set CHONK_FFMPEG to its absolute path.':'')))
    })
    child.stdin.end(Buffer.concat(frames))
  })
}
