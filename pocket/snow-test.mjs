import assert from 'node:assert/strict';
import {identityOf} from './worlds/identity.js';
const keyFor=rules=>identityOf({projectId:'col-probe',mode:'library',games:[{id:'race',rules,routes:[],seed:247,difficulty:2,trait:'agile'}]});
assert.equal(keyFor({circuit:2,turbo:1}),'{"project":"col-probe","mode":"library","engine":1,"codec":1,"courses":[{"race":2,"id":"race","seed":247,"difficulty":2,"trait":"agile","rules":{"turbo":1,"circuit":2},"routes":[]}]}');
assert.notEqual(keyFor({circuit:2,turbo:1}),keyFor({circuit:2,turbo:1,snow:'tracks'}));
import {create,step,solve,template} from './worlds/race.js';
import {playtest} from './worlds/prove.js';
const dry={...template,id:'race',rules:{circuit:2,turbo:1},difficulty:2,trait:'agile',routes:[]};
const ice={...dry,rules:{...dry.rules,snow:'tracks'}};
assert(!('snow' in create(dry)));
assert(!('snow' in create({...ice,rules:{circuit:1,snow:'tracks'}})));
assert.equal(create(ice).snow?.length,360*16);
const report=await playtest({mode:'library',games:[ice]},{challenge:true});
console.log(report.runs,report.challenge.cases[0].shortcuts);
assert(report.passed);
assert.deepEqual(report.runs.map(r=>r.ending),['main','alt']);
assert.deepEqual(report.challenge.cases[0].shortcuts,[]);
import {freshSnow,compactSnow,sampleSnow,traction} from './worlds/snow.js';
const grid=freshSnow(),cell=15.3/16;
grid[0]=255;
assert(Math.abs(sampleSnow(grid,1,-7.65+.5*cell)-1)<1e-12);
assert.equal(sampleSnow(grid,0,-8),.5);
assert.equal(sampleSnow(grid,720,-8),.5);
assert.equal(sampleSnow(grid,-1,-8),0);
assert(Math.abs(sampleSnow(grid,1,-7.65+cell)-.5)<1e-12);
const pack=[{v:30,x:0,d:1,slip:true},{speed:26,x:.6,d:721},{speed:22,x:-1,d:1}];
const a=freshSnow(),b=freshSnow();
compactSnow(a,[{v:0,x:0,d:1}]);
assert(a.every(n=>n===0));
for(let i=0;i<5;i++){
 compactSnow(a,pack);compactSnow(b,pack.slice().reverse());
 assert.deepEqual(a,b);
}
assert(a.every(n=>Number.isInteger(n)&&n>=0&&n<=255));
const powder=traction(freshSnow(),pack[0],247),hard=traction(a,pack[0],247);
assert(hard.pace>powder.pace&&hard.grip<powder.grip);
const grades=Array.from({length:72},(_,k)=>traction(a,{d:k*10,x:-5},247));
assert(grades.some(g=>g.charge>1.15)&&grades.some(g=>g.charge<.85));
const trial=create(ice),plain=create(dry);
for(let i=0;i<600;i++){
 const input={a:true,b:false,x:0,y:0};
 step(trial,input,ice);step(plain,input,dry);
}
assert.notEqual(trial.d,plain.d);
const copy=JSON.parse(JSON.stringify(trial)),before=trial.snow.reduce((n,x)=>n+x,0);
for(let i=0;i<420;i++){
 const input={...solve(trial,ice),b:i%90<5};
 step(trial,input,ice);step(copy,input,ice);
}
assert.deepEqual(trial,copy);
assert(trial.snow.reduce((n,x)=>n+x,0)>before);
console.log('Sampling, compaction order, grip, slope, divergent drive and persisted state OK');
