import {ray} from './ray.js';
import {post as fox} from './post.js';
import {bank} from './bank.js';
import {claw} from './claw.js';
import {dice} from './grain.js';
export const names=['ray','bank','claw'];
export const midnight=['fox','bank','claw'];
export function list(game){
  return game==='midnight'?midnight:game==='trio'?names:[game]
}
export function make(id,{seed,level,lang,cushion},sound=()=>{}){
  return ({fox,ray,bank,claw})[id]({random:dice(seed),level,sound,gold:cushion==='gold',en:lang==='en'});
}
export function run(game,a){
  if(typeof a==='boolean')game.step(a,null);
  else game.step(a.held,a.pointer);
}
