import assert from 'node:assert/strict';
import {walls,travel,visible,guide} from './worlds/station.js';

const p=(x,z)=>({x,z}),beacon=p(-14,0);
assert.equal(walls.length,5);
for(const side of [-1,1]){
  assert.deepEqual(travel(p(0,side*3),-18,0),p(-9,side*3));
  assert.deepEqual(travel(p(-14,side*3),19,0),p(-10.5,side*3));
  assert.deepEqual(travel(p(-9.75,0),0,side*11),p(-9.75,side*1.5));
  assert.deepEqual(travel(p(-9,side*4),-1,-side*3),p(-9,side));
  assert.deepEqual(travel(p(-9,side),-1,0),p(-10,side));
  for(const z of [1.99999,2,2.01,3.5]){
    const a=p(-15,side*z),b=p(9,side*z);
    assert.equal(visible(a,b),z<2);
    assert.equal(visible(b,a),z<2);
  }
  assert.equal(visible(p(-10.5,side*3),p(-9,0)),false);
  assert.equal(visible(p(-10.5,side*3),p(-9,-side*.01)),true);
  assert.equal(visible(p(-9,side*9),p(-9,0)),true);
  assert.equal(visible(p(-9.75,0),p(-9.75,side*3)),false);
}
assert.deepEqual(travel(p(9,0),-100,0),p(-15.5,0));
assert.deepEqual(travel(beacon,100,0),p(9,0));
assert.deepEqual(travel(p(-14,3),0,0),p(-14,3));
let count=0;
const points=[beacon];
for(const x of [-15.5,-13,-10.51,-10.5,-10.49,-9.75,-9.01,-9,-8.99,0,9]){
  const max=x<=-10.5?3.5:x>=-9?9:1.5;
  for(const z of [-max,-1.5,0,1.5,max])points.push(p(x,z));
}
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-8;
// Cross-check the analytic ray against all four wall edges independently.
function intersects(a,b,{x,z,w,d}){
  const at=(u,v,t,s)=>u+t*(v-u)/s;
  for(const sign of [-1,1]){
    const side=x+sign*w/2,end=z+sign*d/2;
    if((a.x-side)*(b.x-side)<=0&&a.x!==b.x&&
       Math.abs(at(a.z,b.z,side-a.x,b.x-a.x)-z)<=d/2+1e-10)return true;
    if((a.z-end)*(b.z-end)<=0&&a.z!==b.z&&
       Math.abs(at(a.x,b.x,end-a.z,b.z-a.z)-x)<=w/2+1e-10)return true;
  }
  return false;
}
for(const a of points)for(const b of points){
  assert.equal(visible(a,b),!walls.some(w=>intersects(a,b,w)));
  const end=travel(a,b.x-a.x,b.z-a.z);
  assert(end.x>=-15.5&&end.x<=9);
  assert(Math.abs(end.z)<=(end.x<=-10.5?3.5:end.x>=-9?9:1.5));
  let pos=a;
  for(let n=0;n<400&&!near(pos,b);n++){
    const aim=guide(pos,b),dx=aim.x-pos.x,dz=aim.z-pos.z;
    assert(visible(pos,aim),'guided shot blocked '+JSON.stringify({pos,aim,b}));
    assert(near(travel(pos,dx,dz),aim),'unreachable waypoint '+JSON.stringify({pos,aim,b}));
    const scale=Math.min(1,.093/Math.hypot(dx,dz));
    pos=travel(pos,dx*scale,dz*scale);
  }
  assert(near(pos,b),'unreachable destination '+JSON.stringify({a,b,pos}));
  count++;
}
console.log('Station | routes',count,'| visibility, body clearance and sliding OK');
