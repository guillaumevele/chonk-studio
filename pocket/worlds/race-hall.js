// The hidden building: a front you can see from the road, a cellar behind it.
// Its floor is the road's own surface, lowered, so tyres and camera just follow.
import {modeller,board} from './kit.js';
import {raceCellar,portal} from './race-cellar.js';
import {mouth,inner,outer,middle,side,outside,pillars,closedIn} from './race-secret.js';
const {sin,cos,PI,max,min,abs,floor}=Math;
const themes={
 1:{name:['CITRUS CELLAR','CAVE AUX AGRUMES'],wall:0xe9b77e,rib:0xb8663a,floor:0xa9764a,plank:0x8d5d38,front:0xf6d9a6,roof:0xd14e30,trim:0xfff0cc,lamp:0xffd07a,door:0x098887,ramp:0xd9a469,apron:0x99b84d},
 2:{name:['ICE CAVE','GROTTE DE GLACE'],wall:0x8fc3ec,rib:0xd8f0ff,floor:0x6f9fce,plank:0x5c8bbd,front:0x8a5236,roof:0xf4f8ff,trim:0xf6e8cf,lamp:0xbff0ff,door:0xd9402f,ramp:0xb9cfe4,apron:0xeaf9ff},
 3:{name:['ARCADE','ARCADE'],wall:0x2f2a68,rib:0xff5694,floor:0x241f52,plank:0x35eddc,front:0x2a2560,roof:0x18163a,trim:0x35eddc,lamp:0xff7fd0,door:0xff5694,ramp:0x3b3568,apron:0x343150},
};
// Seventy metres down and back up, level at both doors.
export const dip=(r,q)=>closedIn(r,q)?3.4*sin(PI*(q-r.a-mouth)/(r.b-r.a-mouth*2))**2:0;
export function raceHall(T,scene,{base,road,r,course,en,cats}){
 const t=themes[course],model=modeller(T),from=r.a+mouth,to=r.b-mouth,ink=new T.Color(),night=course===3;
 const sheet=()=>({pos:[],col:[]}),put=(b,p,y,c,k=1)=>{b.pos.push(p.x,p.y+y,p.z);b.col.push(c.r*k,c.g*k,c.b*k)};
 // One patch between two stations. `f(d)` gives [u,y] on either edge.
 const patch=(b,d,n,l,h,hex,shade=()=>1,at=road)=>{
  ink.set(hex);const [a,c]=[l(d),h(d)],[e,g]=[l(d+n),h(d+n)],k=[shade(d),shade(d+n)];
  const A=at(d,side*a[0]),B=at(d,side*c[0]),C=at(d+n,side*g[0]),D=at(d+n,side*e[0]);
  for(const [p,y,q] of [[A,a[1],k[0]],[B,c[1],k[0]],[C,g[1],k[1]],[A,a[1],k[0]],[C,g[1],k[1]],[D,e[1],k[1]]])put(b,p,y,ink,q);
 };
 const mesh=(b,lit)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));
  if(lit)g.computeVertexNormals();
  const m=new T.Mesh(g,new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({vertexColors:true,side:T.DoubleSide}));
  if(lit)m.castShadow=m.receiveShadow=true;scene.add(m);return m;
 };
 const still=v=>()=>v,shell=sheet(),apron=sheet();
 raceCellar(T,scene,{road,base,from,to,course,side,model,cats,lampHex:t.lamp});
 for(let d=from;d<to;d+=2){
  const shape=[[9,-9],[9,5.9],[13.1,7.9],[17.2,5.9],[17.2,-9]];
  for(let j=0;j<4;j++)patch(shell,d,2,still(shape[j]),still(shape[j+1]),j===1||j===2?(course===1&&floor(d/2)%2?0xe2683f:t.roof):t.front,still(1),base);
  // Eaves, plinth and lit windows on the road side.
  patch(shell,d,2,still([8.7,5.75]),still([9.02,6.05]),t.trim,still(1),base);patch(shell,d,2,still([8.93,0]),still([8.93,.8]),t.trim,still(.86),base);
  if(floor((d-from)/2)%3===1)for(const [y,h,c] of [[2,1.9,t.trim],[2.2,1.5,course===1?0x1d5563:t.lamp]])patch(shell,d+(h<1.8?.2:0),h<1.8?1.6:2,still([h<1.8?8.9:8.95,y]),still([h<1.8?8.9:8.95,y+h]),c,still(1),base);
 }
 // The mouths: paved ramps, painted arrows, then a parapet that guides the wheels.
 const lip=d=>[outside(r,d),.012];
 for(let d=r.a;d<r.b;d++){
  if(d>=from&&d<to)continue;
  patch(apron,d,1,still([7.6,.02]),lip,floor(d/2)%2?t.ramp:t.trim,still(night?.8:.94));
  for(let j=0;j<4;j++){const e=(q,i)=>{const o=outside(r,q)+.24;return [o+(25-o)*i/4,i?.12*sin(q*.7+i*2):0]};patch(apron,d,1,q=>e(q,j),q=>e(q,j+1),t.apron,q=>(night?.9:.96)+.05*sin(q*.5+j*1.3))}
  if(d<r.a+3||d>r.b-4)continue;
  for(const [a,b,c,e] of [[0,0,0,.72],[0,.72,.3,.72],[.3,.72,.3,0]])patch(shell,d,1,q=>[outside(r,q)+a,b],q=>[outside(r,q)+c,e],b&&e?t.trim:floor(d/2)%2?t.door:t.trim,still(1),base);
 }
 if(course!==1)for(let d=r.a;d<r.b;d++)patch(apron,d,1,still([25,.1]),still([25,-7]),night?0x1b1937:0x69899d);
 // Both ends of each parapet stand on a bollard, so nobody sees it is a shell.
 const bollard=model(k=>{k.box(t.trim,[0,.42,0],[.46,.86,.46],undefined,{cut:.08});k.box(t.door,[0,.9,0],[.56,.18,.56],undefined,{cut:.06});k.ball(t.lamp,[0,1.08,0],.26,undefined,night?{glow:true}:{})});
 const stands=[r.a+3,from-.2,to+.2,r.b-3].map(d=>base(d,side*(outside(r,d)+.15)));
 for(const [geo,M] of [[bollard.solid,T.MeshLambertMaterial],[bollard.glow,T.MeshBasicMaterial]])if(geo){const m=new T.InstancedMesh(geo,new M({vertexColors:true}),4),o=new T.Object3D();stands.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.rotation.y=p.yaw;o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.computeBoundingSphere();scene.add(m)}
 const arrow=(d,x)=>{const s=sheet();patch(s,d,2.2,q=>[x-.9+(q-d)*.41,.03],q=>[x-.9+.55+(q-d)*.41,.03],t.lamp);patch(s,d,2.2,q=>[x+.9-(q-d)*.41,.03],q=>[x+.9-.55-(q-d)*.41,.03],t.lamp);return mesh(s,false)};
 const arrows=[8,14,20,26].map((n,i)=>arrow(r.a+n,min(12.6,8.1+i*1.6)));
 mesh(shell,true);const paved=mesh(apron,false);
 const door=(d,way)=>{const p=base(d,side*middle),g=portal(T,{course,model,t});g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw+(way<0?PI:0);scene.add(g);return g};
 const entry=door(from,1);door(to,-1);
 if(globalThis.document){const b=board(T,t.name[en?0:1],5.6,.95,night?{paper:'#14123a',ink:'#ff8fd6',line:'#35eddc'}:{line:course===2?'#d9402f':'#098887'});b.position.set(0,6.42,1.1);entry.add(b)}
 const leaf=model(k=>{for(let j=0;j<8;j++)k.box(j%2?t.door:t.trim,[-2.94+j*.84,2.5,0],[.8,5,.2],undefined,{cut:.05});for(const y of [.8,2.6,4.2])k.box(t.rib,[0,y,.14],[6.5,.3,.12]);k.ball(t.lamp,[0,3.4,.3],.7,undefined,{glow:true})});
 const shutter=new T.Group();shutter.position.z=.3;for(const [geo,mat] of [[leaf.solid,new T.MeshLambertMaterial({vertexColors:true})],[leaf.glow,new T.MeshBasicMaterial({vertexColors:true})]])shutter.add(new T.Mesh(geo,mat));entry.add(shutter);
 // A rolling fence keeps both mouths shut until the plate is found.
 const fence=sheet();
 for(let d=r.a;d<r.b;d++){if(d>=from&&d<to)continue;for(const [a,b,c,e] of [[8.34,.2,8.34,.86],[8.34,.86,8.6,.86],[8.6,.86,8.6,.2]])patch(fence,d,1,still([a,b]),still([c,e]),floor(d/2)%2?t.door:t.trim,still(b===e?1.1:.9))}
 const rails=mesh(fence,true);
 // What you weave through: kegs, ice columns or neon pylons, on wheels.
 const post=model(k=>{
  if(course===1)for(const y of [.18,1.36]){k.lathe(0xb06b35,[0,y,0],[[0,0],[.48,0],[.62,.58],[.48,1.14],[0,1.14]]);for(const h of [.22,.9])k.ring(0x263e52,[0,y+h,0],[.55,.045],[PI/2,0,0])}
  if(course===2){k.stone(0xd8f0ff,[0,1.5,0],[1.25,3.4,1.2],[0,.4,.05]);k.stone(0x9fd4ff,[.3,.7,.3],[.9,1.7,.9],[.1,1,.1]);k.ball(0xffffff,[0,.05,0],[1.7,.5,1.6])}
  if(night){k.box(0x18163a,[0,1.3,0],[1.05,2.6,1.05],undefined,{cut:.16});for(const y of [.6,1.3,2])k.box(0xff5694,[0,y,0],[1.12,.12,1.12],undefined,{glow:true});k.rod(0x4a3fa6,[0,2.66,0],[.4,.16,.3]);k.ball(0x35eddc,[0,2.92,0],.52,undefined,{glow:true,seg:22,rows:14});for(const a of [0,PI/2])k.ring(0x18163a,[0,2.92,0],[.29,.03],[0,a,0]);k.ball(0xffd23f,[0,3.24,0],.13)}
  k.box(0xffd23f,[0,.1,0],[1.15,.16,1.15]);for(const x of [-.4,.4])for(const z of [-.4,.4])k.ball(0x1f2433,[x,.06,z],.2,undefined,{seg:7,rows:5});
 });
 const posts=[0,1,2].map(()=>{const g=new T.Group();for(const [geo,lit] of [[post.solid,1],[post.glow,0]])if(geo)g.add(new T.Mesh(geo,new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({vertexColors:true,...(lit?{emissive:night?0x15123a:0x33261f}:{})})));scene.add(g);return g});
 // The plate, its beam and the two who found it first.
 const spot=base(r.plate,side*4.6),plate=new T.Group();plate.position.set(spot.x,spot.y+.035,spot.z);plate.rotation.y=spot.yaw;
 const glow=(geo,o=1,color=t.lamp)=>new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,opacity:o,depthWrite:false,fog:false,side:T.DoubleSide,blending:o<1?T.AdditiveBlending:T.NormalBlending}));
 const ring=glow(new T.RingGeometry(1.7,2.15,40).rotateX(-PI/2)),core=glow(new T.CircleGeometry(1.35,32).rotateX(-PI/2),.95,0xffffff),beam=glow(new T.CylinderGeometry(2.1,1.8,5,28,1,true).translate(0,2.5,0),.2);
 // The beam fades out as it rises.
 const fade=beam.geometry.attributes.position,ramp=new Float32Array(fade.count*3);for(let i=0;i<fade.count;i++)ramp.fill(max(0,1-fade.getY(i)/5)**1.6,i*3,i*3+3);
 beam.geometry.setAttribute('color',new T.BufferAttribute(ramp,3));beam.material.vertexColors=true;
 // Its sides dissolve too: a shaft of light has no outline.
 beam.material.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vFace;').replace('#include <project_vertex>','#include <project_vertex>\nvec3 side=normalize(normalMatrix*vec3(position.x,0.,position.z));vFace=abs(dot(side,normalize(mvPosition.xyz)));');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFace;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=pow(vFace,5.);');
 };
 plate.add(ring,core,beam);scene.add(plate);
 const parts=[cats.roux,cats.noir].map(draw=>model(draw).solid),fur=new T.MeshLambertMaterial({vertexColors:true});
 parts.forEach((geo,i)=>{const p=base(r.plate+4+i*2.1,side*(9.9+i*.5)),m=new T.Mesh(geo,fur);m.position.set(p.x,p.y,p.z);m.rotation.y=p.yaw+.9;m.scale.setScalar(1.15-i*.12);m.castShadow=m.receiveShadow=true;scene.add(m)});
 let lift=0;
 return function update(s,clock,cover){
  const z=s.secret;
  lift=z.open?min(1,max(0,(s.age-z.at)/1.3)):0;const e=lift*lift*(3-2*lift);
  rails.position.y=-1.1*e;rails.visible=e<1;shutter.position.y=e*5.2;shutter.visible=e<1;
  for(const a of arrows)a.visible=z.open&&(clock*3%1)>.25;
  const beat=.5+.5*sin(clock*5);ring.scale.setScalar(z.open?.8:1+.09*beat);core.material.opacity=z.open?.25:.6+.4*beat;beam.visible=!z.open;beam.material.opacity=night?.5+.3*beat:.14+.1*beat;ring.material.opacity=z.open?.4:.95;
  pillars(s,r).forEach((p,i)=>{const q=road(p.d,side*p.u);posts[i].position.set(q.x,q.y,q.z);posts[i].rotation.y=q.yaw+(s.stage>=2?.1*sin(clock*6+i):0)});
 };
}
