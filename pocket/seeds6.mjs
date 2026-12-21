import {compile} from './worlds/catalog.js';
import {solve,create,step} from './worlds/escale.js';
import {variants,escale} from './worlds/stops.js';
let n=0,bad=0;
for(let i=0;i<100;i++){
 const c=compile({mode:'library',name:'Tests',missions:[{id:'escale',seed:i===0?2147483647:1+3427*i,trait:['agile','steady','swift'][i%3],difficulty:1+Math.floor(i/5)%3,stop:{...escale.stop,variant:variants[i%4]}}]}).games[0];
 for(const alt of [false,true])for(const seek of [false,true]){
  const s=create(c);
  for(let f=0;f<10800&&s.status==='playing';f++){
   const u=solve(s,c,alt,seek);step(s,{x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b},c)
  }
  n++;
  if(s.status!=='won'||s.keepsake!==seek||s.fin!==(alt?'alt':'main')){
   bad++;console.log('FAIL',c.seed,c.trait,c.stop.variant,alt,s.mode,s.x,s.z,s.count);
  }
 }
}
console.log({n,bad});if(bad)process.exitCode=1;
