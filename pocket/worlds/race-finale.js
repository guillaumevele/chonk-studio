// A race ends in another light than it started, and the last lap has its own weather.
import {modeller} from './kit.js';
const {sin,cos,PI,max,min,abs,floor}=Math;
const chance=(a,b=0)=>{const n=sin(a*33.17+b*71.9)*18231.7;return n-floor(n)};
// [sky, fog, sun, fill, ground] multipliers for each lap.
const moods={
 1:[[0xffffff,0xffeed3,0xffffff,0xffffff,0xffffff],[0xffe9c4,0xffdba6,0xffdfae,0xfff0dc,0xfff0da],[0xffab8a,0xf79a78,0xffa468,0xd9b4e0,0xf3bfae]],
 2:[[0xffffff,0xffe6d1,0xffffff,0xffffff,0xffffff],[0xffdce0,0xf3c9cf,0xffd9bd,0xeadcff,0xf3e2f0],[0x7f8fd0,0x7f92cc,0xb9c4ff,0x9fb0ea,0x9fb1e6]],
 3:[[0xffffff,0x6a468d,0xffffff,0xffffff,0xffffff],[0xffd0ff,0x7a3f92,0xffd6ff,0xf0d0ff,0xffe2ff],[0xff9fd2,0xa1417f,0xffb3d8,0xffb8e6,0xffcfe6]],
};
export function raceMood(T,scene,{course,dome,banks,ground}){
 const steps=moods[course].map(l=>l.map(h=>new T.Color(h))),now=steps[0].map(c=>c.clone()),lamps=scene.children.filter(n=>n.isLight).map(l=>({l,own:l.color.clone()}));
 const key=lamps.filter(n=>n.l.isDirectionalLight).sort((a,b)=>b.l.intensity-a.l.intensity)[0];
 let extra=null;let weather;
 // One soft round dot: a flake melts at the rim, a spark has a hot heart in a glow.
 const N=64,dot=new Uint8Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const r=min(1,Math.hypot(i-31.5,j-31.5)/31.5),v=course===2?(1-r*r)**1.5:min(1,max(0,1-r*2.9)*2.2+.34*(1-r)**2);dot.set([255,255,255,255*v],(j*N+i)*4)}
 const map=new T.DataTexture(dot,N,N);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 if(course===2){
  // Snow falls in a box that wraps around the camera.
  const n=900,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=chance(i)*60;p[i*3+1]=chance(i,1)*26;p[i*3+2]=chance(i,2)*60}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  const m=new T.PointsMaterial({map,color:0xffffff,size:.26,transparent:true,opacity:0,depthWrite:false}),flakes=new T.Points(g,m);flakes.frustumCulled=false;scene.add(flakes);weather=flakes;
  extra=(k,clock,eye)=>{m.opacity=.15+.75*k;const a=g.attributes.position;for(let i=0;i<n;i++){const w=(v,c,s)=>c-s/2+(((v-c)%s)+s)%s;a.setXYZ(i,w(chance(i)*60+clock*2.2+sin(clock+i),eye.x,60),w(chance(i,1)*26-clock*(2.4+2*chance(i,3)),eye.y,26),w(chance(i,2)*60+clock*1.1,eye.z,60))}a.needsUpdate=true};
 }else{
  // Fireworks over the bay: six shells, forty sparks each.
  const shells=6,sparks=52,tail=5,n=sparks*tail,g=new T.BufferGeometry(),pos=new Float32Array(shells*n*3),col=new Float32Array(shells*n*3);g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));
  const m=new T.PointsMaterial({map,size:course===3?3:3.3,vertexColors:true,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending}),fire=new T.Points(g,m);fire.frustumCulled=false;scene.add(fire);weather=fire;
  const hues=[0xff5694,0x35eddc,0xffd23f,0xff8a3d,0xb79bff,0xfff3d6].map(h=>new T.Color(h));
  extra=(k,clock,eye,aim)=>{
   fire.visible=k>.05;if(!fire.visible)return;
   for(let j=0;j<shells;j++){
    const t=clock*.62+j/shells*1.7,round=floor(t),f=t-round,a=aim+(chance(j,round)-.5)*1.25,cx=eye.x-sin(a)*120,cz=eye.z-cos(a)*120,cy=eye.y+30+chance(j,round+9)*24,hue=hues[floor(chance(j,round+4)*6)],fade=k*max(0,1-f)**1.4*min(1,f/.07)**2;
    // Each spark drags the last instants of its own path behind it.
    for(let i=0;i<sparks;i++){const y=1-2*(i+.5)/sparks,w=Math.sqrt(1-y*y),b=i*2.4,own=.86+.28*chance(i,j);
     for(let q=0;q<tail;q++){const o=(j*n+i*tail+q)*3,e=max(0,f-q*.017*(1.4-f)),r=17*own*(1-(1-e)**3),dim=fade*(1-q/tail)**1.6;
      pos[o]=cx+w*cos(b)*r;pos[o+1]=cy+y*r-9*e*e;pos[o+2]=cz+w*sin(b)*r;const hot=q?0:.35;col[o]=(hue.r+hot)*dim;col[o+1]=(hue.g+hot)*dim;col[o+2]=(hue.b+hot)*dim}}
   }
   g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;
  };
 }
 let blend=0;
 return function mood(s,cover,clock,dt,eye,yaw,indoors){
  const goal=cover?0:min(2,s.stage),lap=720,due=cover?0:min(2,goal+max(0,min(1,((s.d%lap)-lap+90)/90))*(goal<2?.5:0));
  // Snap on a jump or a resumed race, glide while driving.
  blend=abs(due-blend)>1.2||!dt?due:blend+(due-blend)*min(1,dt*.8);
  const i=min(1,floor(blend)),f=blend-i;now.forEach((c,j)=>c.copy(steps[i][j]).lerp(steps[i+1][j],f));
  dome.material.color.copy(now[0]);banks?.material.uniforms.tone.value.copy(now[3]);scene.fog.color.copy(now[1]);
  for(const {l,own} of lamps)l.color.copy(own).multiply(l===key?.l?now[2]:now[3]);
  for(const m of ground)m.color.copy(now[4]);
  weather.visible=!indoors;if(!indoors)extra(max(0,blend-1),clock,eye,yaw);
 };
}
// Giant fruit, snowballs or drums. Each one squashes, bursts and leaves crumbs.
export function raceRollers(T,scene,{road,course}){
 const model=modeller(T),R=1.28,skin=model(k=>{
  if(course===1){k.ball(0xf58220,[0,3,0],R*2,undefined,{seg:24,rows:16});for(let j=0;j<16;j++){const y=1-2*(j+.5)/16,w=Math.sqrt(1-y*y),a=j*2.4;k.ball(0xffa53d,[w*cos(a)*R*.99,3+y*R*.99,w*sin(a)*R*.99],.17,undefined,{seg:6,rows:4})}k.rod(0x7b5a34,[0,3+R,0],[.09,.3]);k.ball(0x2c7a4b,[.4,3+R+.1,0],[.9,.1,.42],[0,0,.25])}
  if(course===2){k.stone(0xf4f8ff,[0,3,0],[R*2.1,R*2.1,R*2.1]);for(let j=0;j<12;j++){const y=1-2*(j+.5)/12,w=Math.sqrt(1-y*y),a=j*2.4;k.stone(j%3?0xffffff:0xc9dcf4,[w*cos(a)*R*.72,3+y*R*.72,w*sin(a)*R*.72],[1.2,1.1,1.2],[j,j*2,0])}for(const a of [0,2.4])k.rod(0x8a5236,[cos(a)*R,3.3,sin(a)*R],[.06,.9],[.4,a,1],{seg:5})}
  if(course===3){k.ball(0x7a2fd0,[0,3,0],R*2,undefined,{seg:24,rows:16});for(const [x,z] of [[0,0],[PI/2,0],[0,PI/2]])k.ring([0x35eddc,0xff5694,0xffd23f][x?1:z?2:0],[0,3,0],[R*1.005,.09],[x,z,0],{glow:true,seg:30})}
 });
 for(const g of [skin.solid,skin.glow])g?.translate(0,-3,0);
 const mats=[new T.MeshPhongMaterial({vertexColors:true,shininess:42,specular:0x3a3030}),new T.MeshBasicMaterial({vertexColors:true})];
 const pool=Array.from({length:4},()=>{const g=new T.Group(),spin=new T.Group();[skin.solid,skin.glow].forEach((geo,i)=>{if(geo){const m=new T.Mesh(geo,mats[i]);m.castShadow=!i;m.receiveShadow=!i;spin.add(m)}});g.add(spin);
  const path=new T.Mesh(new T.PlaneGeometry(14.6,.5).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xff5a3c,transparent:true,opacity:.4,depthWrite:false}));path.position.y=.03;g.add(path);g.visible=false;scene.add(g);return {g,spin,path}});
 const bits=new T.InstancedMesh(new T.IcosahedronGeometry(.26,0),new T.MeshLambertMaterial({color:{1:0xffa53d,2:0xffffff,3:0xff7fd0}[course]}),48),o=new T.Object3D();bits.frustumCulled=false;bits.count=0;scene.add(bits);
 return function update(s,cover){
  const balls=cover?[]:s.secret.balls;let n=0;
  pool.forEach(({g,spin,path},i)=>{
   const b=balls[i];g.visible=!!b;if(!b)return;
   const p=road(b.d,0),hop=max(0,abs(b.x)-7.3)*.75;g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;
   spin.visible=!b.hit;spin.position.set(b.x,R+hop+abs(sin(b.t*5))*.13,0);spin.rotation.z=-b.x/R;path.visible=!b.hit;path.material.opacity=.24+.2*sin(b.t*14);
   if(b.hit)for(let j=0;j<16&&n<48;j++){const a=j*2.4,t=b.hit,v=3+chance(j)*5,q=road(b.d+t*14+sin(a)*v*t,b.x+cos(a)*v*t);o.position.set(q.x,q.y+max(.15,1.2+(4+chance(j,2)*3)*t-14*t*t),q.z);o.rotation.set(j+t*9,j,t*7);o.scale.setScalar((.7+chance(j,3)*.9)*max(0,1-t*1.8));o.updateMatrix();bits.setMatrixAt(n++,o.matrix)}
  });
  bits.count=n;bits.instanceMatrix.needsUpdate=true;
 };
}
