import assert from 'node:assert/strict';
import {template,create,step,solve,hud,lap} from './worlds/race.js';
import {pitting,pitHud,quarters,strokes} from './worlds/pit.js';

const still={x:0,y:0,a:false,b:false};
const game=(circuit,pit,extra={})=>({...template,id:'race',trait:'agile',difficulty:2,routes:[],seed:[247,521,733][circuit-1],...extra,rules:{turbo:2,circuit,...(pit?{pit:'crew'}:{})}});
const strip=s=>{const {pit,...rest}=s;return JSON.stringify(rest)};
const drive=(c,{coupe=false,hands=solve,watch}={})=>{
 const s=create(c);
 for(let n=0;s.status==='playing'&&n<60*400;n++){
  const u={...still,...(s.dialog?solve(s,c,coupe):pitting(s)?hands(s,c):solve(s,c))};
  step(s,u,c);watch?.(s,n);
 }
 return s;
};

// Protected: a published race that never asked for a crew keeps the exact same state.
assert.equal('pit' in create(game(1)),false,'No crew, no extra state');

for(const circuit of [1,2,3])for(const coupe of [false,true]){
 const c=game(circuit,true);
 let stop=0;const s=drive(c,{coupe,watch:v=>{if(pitting(v)){stop=v.pit.time;assert.equal(v.d,0,'The car waits');assert.equal(v.age,0,'The clock waits')}}});
 assert.equal(s.status,'won',`Clean stop, circuit ${circuit}, ${coupe?'coupe':'kart'}`);
 assert.deepEqual(s.pit.good,[true,true,true]);assert.equal(s.pit.loose,null,'A tight wheel stays on');
 assert.ok(stop>4&&stop<14,`The stop lasts ${stop.toFixed(1)} s`);

 // Rush everything: the wheel leaves, rolls ahead, comes back, and the race can still be won.
 const seen={lost:0,frost:0};let tap=0;
 const rushed=drive(c,{coupe,hands:v=>({b:!v.pit.rest&&(tap=!tap)}),watch:v=>{
  if(pitting(v))return;
  seen.frost=Math.max(seen.frost,v.pit.frost);if(v.pit.loose&&!v.pit.home)seen.lost++;
 }});
 assert.deepEqual(rushed.pit.good,[false,false,false]);
 assert.equal(rushed.status,'won',`Rushed stop is not a sentence, circuit ${circuit}`);
 assert.ok(seen.lost>20&&seen.lost<60*9.2,`The wheel is away ${(seen.lost/60).toFixed(1)} s`);
 assert.ok(rushed.pit.home&&seen.frost>.9&&rushed.pit.frost===0,'The visor clears by itself');
 console.log(`circuit ${circuit} ${coupe?'coupe':'kart '} stop ${stop.toFixed(1)}s race ${s.age.toFixed(1)}s | rushed ${rushed.age.toFixed(1)}s, wheel away ${(seen.lost/60).toFixed(1)}s`);
}

// Each job answers to its own gesture, and mistakes are allowed.
const c=game(2,true),s=create(c),hold=(u,n)=>{for(let i=0;i<n;i++)step(s,{...still,...u},c)};
hold({a:true},1);hold({},1);assert.equal(s.pit.job,0);
hold({a:true},200);assert.equal(s.pit.good.length,0,'Holding too long only burps');
hold({},60);let n=0;while(s.pit.level<.75&&n++<300)hold({a:true},1);
hold({},1);assert.deepEqual(s.pit.good,[true]);hold({},40);assert.equal(s.pit.job,1);
hold({x:1},30);hold({x:-1},30);assert.equal(s.pit.turns,0,'Shaking the pad is not turning it');
for(let i=0;i<=quarters+1&&s.pit.good.length<2;i++){const a=-i*Math.PI/2;hold({x:Math.round(Math.cos(a)),y:Math.round(Math.sin(a))},4);hold({},2)}
assert.equal(s.pit.good[1],true,'Separate presses count, as on a keyboard');hold({},40);assert.equal(s.pit.job,2);
hold({x:1},60);assert.equal(s.pit.wipes,1);for(let i=1;i<strokes;i++)hold({x:i%2?-1:1},5);
assert.equal(s.pit.good[2],true);hold({},40);assert.equal(s.pit.done,true);assert.ok(s.boost>0,'A perfect stop earns a flying start');

// One short line per gesture, in both languages.
for(const job of [0,1,2])for(const en of [false,true]){
 const h=pitHud({pit:{...create(c).pit,job}},en);
 assert.ok(h.hint.length<=43&&h.b,h.hint);assert.equal(/[éèàœç]|Tourne|Gauche|Roue/.test(JSON.stringify(h)),!en&&job>0,h.hint);
}
assert.ok(hud(create(c),c).hint);assert.ok(lap>0);
console.log('PIT OK');
