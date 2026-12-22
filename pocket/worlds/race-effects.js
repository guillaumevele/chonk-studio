import {powers} from './race-hud.js';
export function kartEffects(T,scene,road,geometry){
 const {sin,cos,PI}=Math;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const art=(parent,shape,tint,x,y,z,w,h,d,alpha=1)=>{
   const m=new T.Mesh(shape,new T.MeshBasicMaterial({color:tint,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1}));
   m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
 };
 const halo=new T.TorusGeometry(1,.039,6,36),orb=new T.SphereGeometry(1,18,12);
 const pulse=Array.from({length:6},()=>{
   const p=new T.Group();scene.add(p);
   art(p,orb,0xffffff,0,0,0,.22,.22,.48);
   const band=art(p,halo,0xff5569,0,0,.18,.47,.47,1);
   const trail=art(p,geometry.cone,0xff617a,0,0,1.56,.63,2.9,.63,.74);
   trail.rotation.x=PI/2;
   const mine=new T.Group();scene.add(mine);
   art(mine,geometry.disc,0x211c46,0,.09,0,1.95,.18,1.95);
   art(mine,halo,0xf1adff,0,.24,0,.97,.97,1).rotation.x=PI/2;
   for(let j=0;j<4;j++)art(mine,geometry.cone,0xb889ff,.43*cos(j*PI/2),.49,.43*sin(j*PI/2),.53,.81,.53);
   return {p,band,trail,mine};
 });
 const guard=new T.Group();scene.add(guard);
 art(guard,orb,0x48ffe2,0,.42,0,1.55,1.36,2.29,.19);
 art(guard,halo,0x78fffd,0,.35,0,1.54,2.23,1,.95).rotation.x=PI/2;
 const fire=new T.Group();scene.add(fire);
 const flames=[-1,1].map(side=>{
   const g=new T.Group();fire.add(g);
   art(g,geometry.cone,0xff9140,0,0,.74,.39,1.7,.39,.87).rotation.x=PI/2;
   art(g,geometry.cone,0xfffacc,0,0,.34,.29,.98,.29).rotation.x=PI/2;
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
