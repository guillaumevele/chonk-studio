import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {physics} from '../studio/physics.js'
import {painter} from '../studio/art.js'
import {skies} from '../studio/design.js'
import {encoderPng} from '../kit/rendu.mjs'
import {encoderAPNG} from './apng.js'

// The backdrop uses only opaque rectangles. Share the actual cartridge paint
// path with a tiny integer raster target so a client does not need Chromium.
export function exportLandscape(dir,game,number){
  const sim=physics(game),state=sim.fresh(number-1)
  const width=160,height=144,pixels=Buffer.alloc(width*height*4),inks=new Map()
  const ctx={fillRect(x,y,w,h){
    const c=this.fillStyle
    if(!inks.has(c))inks.set(c,parseInt(c.slice(1)+'ff',16))
    const color=inks.get(c),end=Math.min(width,x+w)
    for(let v=Math.max(0,y);v<Math.min(y+h,height);v++)
      for(let u=Math.max(0,x);u<end;u++)pixels.writeUInt32BE(color,4*(v*width+u))
  }}
  const art=painter(ctx,game,sim,skies,true)
  const frame=t=>{
    art.paint(state,'landscape',t)
    return new Uint8Array(pixels)
  }
  const {palette,periods,terrain}=art.worlds[number-1]
  const frames=Array.from({length:50},(_,j)=>frame(j*6))
  const beginning=join(dir,'start.png'),later=join(dir,'30s.png'),apng=join(dir,'idle.apng')
  const last=frame(1800)
  if(inks.size>16||[...inks.keys()].some(c=>!palette.includes(c)))throw Error('Landscape escaped its palette')
  writeFileSync(beginning,encoderPng(width,height,Buffer.from(frames[0])))
  writeFileSync(later,encoderPng(width,height,Buffer.from(last)))
  writeFileSync(apng,encoderAPNG(width,height,frames,frames.map(()=>100)))
  return {number,name:game.worlds[number-1].name,terrain,beginning,later,apng,frameMs:100,frames:50,palette,periods}
}
