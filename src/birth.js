import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {encoderPng} from '../kit/rendu.mjs'
import {encoderAPNG} from './apng.js'
import {birthSequence} from '../studio/birth.js'

export function exportBirth(dir,game){
  const {frames,colors,width,height,delays,keys}=birthSequence(game)
  const scale=8,w=width*scale,h=height*scale
  const rgba=colors.map(c=>[...Buffer.from(c.slice(1),'hex'),255])
  const images=frames.map(grid=>{
    const pixels=new Uint8Array(w*h*4)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)
      pixels.set(rgba[grid[Math.floor(y/scale)][Math.floor(x/scale)]],(y*w+x)*4)
    return pixels
  })
  const apng=join(dir,'naissance.apng'),keyframes={}
  writeFileSync(apng,encoderAPNG(w,h,images,delays))
  for(const [name,index] of Object.entries(keys)){
    const path=join(dir,name+'.png')
    writeFileSync(path,encoderPng(w,h,Buffer.from(images[index])))
    keyframes[name]=path
  }
  return {heroName:game.heroName,apng,keyframes,frames:images.length,durationMs:delays.reduce((a,b)=>a+b,0)}
}
