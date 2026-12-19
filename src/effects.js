import {z} from 'zod'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {effectStrip} from '../studio/effects.js'
import {encoderPng} from '../kit/rendu.mjs'
import {assemblerPlanche,encoderAPNG} from './apng.js'

const color=z.string().regex(/^#[0-9a-f]{6}$/i)
export const effectSchema=z.object({
  kind:z.enum(['projectile','impact','pickup','aura','dust']),
  size:z.number().int().min(16).max(96).optional(),
  frames:z.number().int().min(6).max(12).optional(),
  seed:z.number().int().min(0).max(4294967295).optional(),
  palette:z.array(color).min(3).max(4).optional().describe('Dark to light, excluding core.'),
  core:color.optional(),power:z.enum(['saber','ice','gravity','magnet','beat']).optional()
}).strict()

export function exportEffect(dir,options){
  const {kind,size,frames,seed,colors,anchor,images}=effectStrip(effectSchema.parse(options))
  const rgba=images.map(rows=>{
    const a=new Uint8Array(size*size*4)
    for(const [x,y,w,hex] of rows){
      const rgb=hex.slice(1).match(/../g).map(s=>parseInt(s,16))
      for(let i=x;i<x+w;i++)a.set([...rgb,255],(y*size+i)*4)
    }
    return a
  })
  const sheet=join(dir,kind+'.png'),apng=join(dir,kind+'.apng')
  const {largeur,hauteur,rgba:strip}=assemblerPlanche(size,size,rgba)
  writeFileSync(sheet,encoderPng(largeur,hauteur,Buffer.from(strip)))
  writeFileSync(apng,encoderAPNG(size,size,rgba,Array(frames).fill(70)))
  return {sheet,apng,kind,size,frames,seed,colors,anchor,frameMs:70}
}
