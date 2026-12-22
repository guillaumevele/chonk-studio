import {powers} from './race-hud.js';
// Light with no outline: it thins towards the rim as seen from the lens, and along its length.
function haze(m,{rim=1.4,along=0,shell=0}){
 m.transparent=true;m.depthWrite=false;
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vFace;varying float vLong;').replace('#include <project_vertex>','#include <project_vertex>\nvLong=position.y+.5;vFace=abs(dot(normalize(normalMatrix*normal),normalize(mvPosition.xyz)));');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFace;varying float vLong;').replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.a*=${shell?`${shell.toFixed(2)}+pow(1.-vFace,2.4)`:`pow(vFace,${rim.toFixed(2)})`}${along?`*pow(clamp(1.-vLong,0.,1.),${along.toFixed(2)})*smoothstep(0.,.06,vLong)`:''};`);
 };
 m.customProgramCacheKey=()=>[rim,along,shell].join();return m;
}
export function kartEffects(T,scene,road,geometry){
 const {sin,cos,PI}=Math;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const art=(parent,shape,tint,x,y,z,w,h,d,alpha=1)=>{
   const m=new T.Mesh(shape,new T.MeshBasicMaterial({color:tint,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1}));
   m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
 };
 const halo=new T.TorusGeometry(1,.039,6,36),orb=new T.SphereGeometry(1,18,12);
 // A teardrop, round at the nozzle and drawn out to nothing. y runs from there to the tip.
 const tongue=new T.LatheGeometry([[0,-.5],[.2,-.49],[.38,-.44],[.47,-.36],[.5,-.26],[.46,-.1],[.36,.1],[.23,.3],[.1,.44],[0,.5]].map(p=>new T.Vector2(...p)),18);
 const pulse=Array.from({length:6},()=>{
   const p=new T.Group();scene.add(p);
   art(p,orb,0xffffff,0,0,0,.22,.22,.48);
   const band=art(p,halo,0xff5569,0,0,.18,.47,.47,1);
   const trail=art(p,tongue,0xff617a,0,0,1.5,.7,3.1,.7,.95);haze(trail.material,{rim:1.3,along:.9});
   trail.rotation.x=PI/2;
   const mine=new T.Group();scene.add(mine);
   art(mine,geometry.disc,0x211c46,0,.09,0,1.95,.18,1.95);
   art(mine,halo,0xf1adff,0,.24,0,.97,.97,1).rotation.x=PI/2;
   for(let j=0;j<4;j++)art(mine,geometry.cone,0xb889ff,.43*cos(j*PI/2),.49,.43*sin(j*PI/2),.53,.81,.53);
   return {p,band,trail,mine};
 });
 const guard=new T.Group();scene.add(guard);
 // A bubble: clear in the middle, bright where it curves away.
 haze(art(guard,new T.SphereGeometry(1,36,22),0x5cf6e6,0,.42,0,1.55,1.36,2.29,.62).material,{shell:.12});
 haze(art(guard,new T.TorusGeometry(1,.03,8,72),0x9dfffb,0,.35,0,1.52,2.2,1,.75).material,{rim:.6}).side=T.FrontSide;
 guard.children[1].rotation.x=PI/2;
 const fire=new T.Group();scene.add(fire);
 const flames=[-1,1].map(side=>{
   const g=new T.Group();fire.add(g);
   for(const [tint,z,w,l,a,o] of [[0xff7a2a,.8,.5,1.9,.95,{rim:.7,along:.4}],[0xffb52e,.55,.36,1.3,1,{rim:.6,along:.35}],[0xfff3b8,.32,.22,.8,1,{rim:.5,along:.3}]]){
    const m=art(g,tongue,tint,0,0,z,w,l,w,.99);m.material.opacity=a;m.rotation.x=PI/2;haze(m.material,o);
   }
   return g;
 });
 const haloHit=art(scene,halo,0xfff3ac,0,0,0,1,1,1,.9);
 haloHit.rotation.x=PI/2;
 const sparks=new T.InstancedMesh(geometry.box,new T.MeshBasicMaterial({color:0xffffff}),16);
 sparks.frustumCulled=false;scene.add(sparks);
 const tmp=new T.Object3D(),col=new T.Color();
 const flakes=new T.InstancedMesh(geometry.box,new T.MeshBasicMaterial({color:0xffe6a3}),10);
 flakes.frustumCulled=false;scene.add(flakes);
 const markers=[];
 for(let j=0;j<5;j++){
   const hoop=art(scene,halo,0xff8963,0,0,0,1,1,1,.88);hoop.rotation.x=PI/2;
   markers.push(hoop);
 }
 return (s,car,cover)=>{
   const t=s.age;
   pulse.forEach(({p,band,trail,mine},i)=>{
     const q=s.shots[i];
     p.visible=!!q&&!cover&&q.kind==='pulse';mine.visible=!!q&&!cover&&q.kind==='trap';
     if(!q||cover)return;
     const m=p.visible?p:mine,v=road(q.d,q.x);
     m.position.set(v.x,v.y+(p.visible?.98:.03),v.z);m.rotation.y=v.yaw;
     if(p.visible){
       const color=q.owner===-1?0xff6477:0xff3816;
       band.material.color.setHex(color);trail.material.color.setHex(color);
       band.rotation.y=reduced?0:t*8;
     }
   });
   guard.visible=s.shield>0&&!cover;
   if(guard.visible){
     guard.position.copy(car.position);guard.rotation.copy(car.rotation);
     guard.scale.set(1,1,s.kart?1:1.15);
   }
   fire.visible=s.boost>0&&!s.stun&&!cover;
   if(fire.visible){
     fire.position.copy(car.position);fire.rotation.copy(car.rotation);
     flames.forEach((g,i)=>{
       g.position.set((i?1:-1)*(s.kart?.375:.618),s.kart?.31:.243,s.kart?1.54:2.08);
       g.scale.z=reduced?.7:.84+.21*sin(46*t+2*i);
     });
   }
   flakes.visible=!!s.slip&&!s.snow&&!cover&&!reduced;
   if(flakes.visible){
     for(let i=0;i<10;i++){
       const q=(t*4+.1*i)%1,v=road(s.d-1.1-3.1*q,s.x+(i%2?1:-1)*(.85+.39*q));
       tmp.position.set(v.x,v.y+.12+q*(1-q)*1.44,v.z);
       tmp.rotation.set(.24,v.yaw,q);tmp.scale.set(.066,.06,.47*(1-q));tmp.updateMatrix();flakes.setMatrixAt(i,tmp.matrix);
     }
     flakes.instanceMatrix.needsUpdate=true;
   }
   markers.forEach((m,i)=>{
     const r=i?s.cars[i-1]:s;
     m.visible=!cover&&r.stun>0;
     if(!m.visible)return;
     const p=road(r.d,r.x);m.position.set(p.x,p.y+2.05,p.z);
     m.rotation.y=reduced?0:t*5;m.rotation.x=1.29;
   });
   const dt=s.hit?t-s.hit.t:1;
   haloHit.visible=dt<.42&&!cover;
   sparks.visible=haloHit.visible&&!reduced;
   if(!haloHit.visible)return;
   const p=road(s.hit.d,s.hit.x),tint=powers[s.hit.kind]?.[1]||'#ffcb55';
   haloHit.position.set(p.x,p.y+.13,p.z);haloHit.scale.setScalar(1+dt*(reduced?0:8));
   haloHit.material.color.set(tint);haloHit.material.opacity=.88*(1-dt/.42);
   if(!sparks.visible)return;
   for(let i=0;i<16;i++){
     const a=i*PI/8,l=.66+dt*(3+i%5);
     tmp.position.set(p.x+sin(a)*l,p.y+.32+dt*(4+i%6)-14*dt*dt,p.z+cos(a)*l);
     tmp.rotation.set(.53,a,i);tmp.scale.set(.12,.12,.58).multiplyScalar(1-dt/.42);
     tmp.updateMatrix();sparks.setMatrixAt(i,tmp.matrix);sparks.setColorAt(i,col.set(i%2?tint:'#fff7db'));
   }
   sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true;
 };
}
