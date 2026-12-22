import {lap,track} from './circuits.js';
const cols=16,rows=360,cell=15.3/cols;
export const freshSnow=()=>Array(rows*cols).fill(0);
const column=x=>Math.max(0,Math.min(cols-1,(x+7.65)/cell-.5));
const row=d=>((d%lap+lap)%lap)/lap*rows;
export function sampleSnow(grid,d,x){
 const u=column(x),i=Math.floor(u),j=Math.min(cols-1,i+1),f=u-i;
 const v=row(d)-.5,k=Math.floor(v),t=v-k;
 const a=((k+rows)%rows)*cols,b=((k+1)%rows)*cols;
 return ((grid[a+i]*(1-f)+grid[a+j]*f)*(1-t)+(grid[b+i]*(1-f)+grid[b+j]*f)*t)/255;
}
export function traction(grid,p,seed){
 const pack=sampleSnow(grid,p.d,p.x);
 const descent=Math.max(-1,Math.min(1,(track(p.d-3,seed,2).y-track(p.d+3,seed,2).y)/1.2));
 return {pace:1+.055*pack+.047*descent,grip:1.04-.23*pack,charge:1+.32*descent};
}
// Only write after all five drivers have sampled the same surface.
// Pressure is proportional to distance travelled, never to time spent stopped.
// Saturating integer addition makes overlapping tracks order-independent.
export function compactSnow(grid,drivers){
 for(const p of drivers){
   const u=column(p.x),base=Math.floor(row(p.d))*cols;
   const pressure=(p.v??p.speed)*(p.slip?1.38:.93);
   for(let j=Math.max(0,Math.ceil(u-1.6));j<=Math.min(cols-1,u+1.6);j++){
     const amount=Math.round(pressure*(1-Math.abs(j-u)/1.6));
     grid[base+j]=Math.min(255,grid[base+j]+amount);
   }
 }
}
