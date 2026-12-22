import assert from 'node:assert/strict';
import {template,create,step,solve,hud} from './worlds/race.js';
import {route,rollers,side,middle} from './worlds/race-secret.js';

const still={x:0,y:0,a:false,b:false};
const game=(circuit,secret=true,extra={})=>({...template,id:'race',trait:'agile',difficulty:2,routes:[],seed:[247,521,733][circuit-1],...extra,rules:{turbo:2,circuit,...(secret?{secret:'on'}:{})}});
const drive=(c,{coupe=false,hands=solve,watch}={})=>{
 const s=create(c);
 for(let n=0;s.status==='playing'&&n<60*400;n++){step(s,{...still,...hands(s,c,coupe)},c);watch?.(s,n)}
 return s;
};
assert.equal('secret' in create(game(1,false)),false,'A race that never asked for it keeps the exact same state');

let seen=0,saved=0;
for(const circuit of [1,2,3])for(const seed of [247,521,733,91,4021,88])for(const difficulty of [1,2,3]){
 const c=game(circuit,true,{seed,difficulty}),bare=drive(game(circuit,false,{seed,difficulty})),r=route(seed,circuit);seen++;let deep=0,hits=0,balls=0,stunned=0;
 const s=drive(c,{watch:v=>{if(side*v.x>10)deep++;if(v.stun>stunned)hits++;stunned=v.stun;balls=Math.max(balls,v.secret.next);assert.ok(Math.abs(v.x)<16.3)}});
 assert.equal(s.status,'won',`kart ${circuit}/${seed}/${difficulty} rank ${s.rank}`);
 assert.ok(s.secret.visits>=1,`The cellar opens on lap one, circuit ${circuit} seed ${seed}: ${s.secret.visits}`);
 saved+=bare.age-s.age;assert.ok(deep>60,'Real time spent inside');assert.equal(balls,rollers(seed,circuit).length);
 const shy=drive(c,{coupe:true});assert.equal(shy.status,'won',`coupe ${circuit}/${seed}/${difficulty}`);assert.equal(shy.secret.visits,0,'The race never depends on the secret');
 if(difficulty===2)console.log(`circuit ${circuit} seed ${seed} a=${r.a} kart ${s.age.toFixed(1)}s rank ${s.rank} hits ${hits} | road only ${shy.age.toFixed(1)}s rank ${shy.rank}`);
 assert.deepEqual(JSON.parse(JSON.stringify(drive(c))),JSON.parse(JSON.stringify(s)),'Same hands, same race');
}
assert.ok(saved/seen>1,'A secret has to be worth it: '+saved/seen);
console.log('SECRET OK · '+(saved/seen).toFixed(1)+' s saved on average over '+seen+' races');
