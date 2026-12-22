// The singing cave, then dusk over the coast: wish lanterns, windows, fireworks.
import {modeller} from './kit.js';
import {sheet,steps,weld,ease} from './swim-life.js';
import {weathered,grotto,crest,shard,drip,paperBell,bunting} from './soar-land.js';
import {mouth,exit,middle,bells,lanterns,awake} from './soar-secret.js';
const {sin,cos,PI,max,min,abs,floor,hypot}=Math;
export function soarCave(T,scene,{batch,group,tree,shade,homes,seed}){
 const model=modeller(T),root=new T.Group(),inner=new T.Group();scene.add(root);root.add(inner);
 const lit=new T.MeshLambertMaterial({vertexColors:true}),flat=new T.MeshBasicMaterial({vertexColors:true,fog:false});
 const prop=(draw,parent)=>{const g=new T.Group(),{solid,glow}=model(draw);if(solid)g.add(new T.Mesh(solid,lit));if(glow)g.add(new T.Mesh(glow,flat));parent.add(g);return g};
 const quad=new T.PlaneGeometry(1,1),halo=(color,x,y,z,size,parent,power=.6)=>{
  const m=new T.Mesh(quad,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(color)},power:{value:power}},
   vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;uniform vec3 tint;uniform float power;void main(){float r=max(0.,1.-length(p));gl_FragColor=vec4(tint,power*r*r);}'}));
  m.position.set(x,y,z);m.scale.setScalar(size);parent.add(m);return m};
 let n=seed^0x51f3;const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);

 // Outside: one massif, a gap the size of the arch, trees and grass on top.
 const rock=[0xb36a48,0xd98657,0xffbc75,0xc47755];
 for(let d=mouth;d<=exit;d+=26)shade(middle(d)+4,d,30,22,.93);
 const point=(d,a)=>{const j=a*16/PI,k=1+.045*sin(d*.9+j*2.1)+.045*sin(d*.31-j*1.3)+.022*sin(d*2.1+j*3.3)+.016*sin(d*3.7-j*5.1);return [middle(d)+13.9*cos(a)*k,-1+20*max(0,sin(a))**.8*k,-d]};
 const stone=weathered(new T.MeshLambertMaterial({vertexColors:true}),.36);
 const massif=batch(group(root),p=>{
  for(let d=mouth+6,i=0;d<exit-4;d+=8,i++)for(const side of [-1,1]){
   const x=middle(d),q=side*(12+rnd()*13),w=side*(30.5+rnd()*2),h=9+4*sin(i*1.9+side)+rnd()*3;
   if(i%2)tree(p,x+q,crest(q,d)-.7,-d,4+rnd()*4);
   p('ledge',i%2?0xb96c49:0xd0835a,x+w,h*.5-1,-d,7+rnd()*2,h+2,8,0,0,i);p('turf',i%2?0x79ad3e:0x9ab646,x+w,h+.1,-d,8,2.3,8.6,0,0,i*1.7);
   p('stone',i%3?0xffbc75:0xb36a48,x+side*35,.3,-d+3,7,2.4+rnd()*2,6,0,0,i*2);
  }
 });
 // Turf rolls over both brows, and a few columns stand by each arch.
 batch(massif,p=>{for(const [d,f] of [[mouth,1],[exit,-1]]){const x=middle(d);
  for(let i=0;i<9;i++){const u=(i-4)*5.6;p('turf',i%2?0x79ad3e:0x93b844,x+u,crest(u,d)-.2-.09*abs(u)-(abs(u)>18?1.6:0),-d+f*(.6-.05*abs(u)),8.6,2.7,7.6,-u*.006,0,i*1.7)}
  for(const s of [-1,1])for(const [u,h,w,z] of [[20.2,13.5,6.4,3.6],[25.6,8.4,6.6,4.4],[30,15.2,6.4,1.4]]){p('ledge',h>14?0xd0835a:h<10?0xe7a468:0xb96c49,x+s*u,h/2-1,-d+f*z,w,h+2,w,0,0,u+s);p('turf',h<10?0x9ab646:0x79ad3e,x+s*u,h+.2,-d+f*z,w*1.05,2.3,w*1.05,0,0,u*2+s);p('stone',0xc47755,x+s*(u+2.6),.2,-d+f*(z+3.2),4.6,2,3.6,0,0,u)}
 }});
 massif.add(new T.Mesh(grotto(T,mouth,exit,middle,point),stone));
 // The mouth: an arch of cut blocks, paper pennants, and light that leaks out.
 for(const [d,front] of [[mouth,1],[exit,-1]]){
  const g=new T.Group();g.position.set(middle(d),0,-d);root.add(g);
  prop(k=>{
   // Mortar runs behind the blocks, so no daylight shows between two of them.
   k.tube(0x9b6440,[0,0,front*1.6],steps(-.06,PI+.06,20).map(a=>[14.1*cos(a),5.6+13*sin(a),0]),1.72,[0,0,0],{seg:12,long:64});
   for(let i=0;i<=16;i++){const a=PI*i/16,x=14.1*cos(a),y=5.6+13*sin(a),t=Math.atan2(13*sin(a),14.1*cos(a)),key=i===8;k.box([0xffd59a,0xf1b274,0xffc487][i%3],[x*(key?1:1),y+(key?.4:0),front*(key?2:1.7)],[key?5:4,2.62,key?5.2:4.6],[0,0,t],{cut:.26})}
   for(const s of [-1,1]){
    k.box(0xc97a4c,[s*14.2,-.4,front*1.6],[5.8,1.7,6],[0,0,0],{cut:.3});for(let j=0;j<3;j++)k.box([0xe49b62,0xd98c55,0xf0aa70][j],[s*14.2,1.2+j*1.42,front*1.6],[4.8-(j%2)*.12,1.38,5-(j%2)*.12],[0,0,0],{cut:.2});
    k.box(0xffe3b0,[s*14.2,5.2,front*1.7],[5.4,.8,5.6],[0,0,0],{cut:.2});
    // The lamp hangs from an iron arm fixed in the arch.
    const X=s*11.4,Z=front*4.4;k.rod(0x4a2b2c,[s*12.6,10.4,Z],[.13,3],[0,0,PI/2]).ball(0x4a2b2c,[s*11.2,10.4,Z],.42).tube(0x4a2b2c,[0,0,Z],[[s*13.6,8.9,0],[s*12.9,9.6,0],[s*12,10.3,0]],.09).rod(0x4a2b2c,[s*13.7,9.9,front*4],[.45,.5],[PI/2,0,0]);
    k.rod(0x4a2b2c,[X,9.5,Z],[.05,1.8]).lathe(0xc9442e,[X,8,Z],[[.78,0],[.8,.12],[.62,.3],[.3,.5],[.1,.62],[0,.64]],[0,0,0],{seg:28}).lathe(0xffd77a,[X,7.1,Z],[[.44,-.92],[.72,-.7],[.86,-.2],[.86,.3],[.72,.78],[.5,.95]],[0,0,0],{glow:1,seg:28}).lathe(0xc9442e,[X,6,Z],[[0,0],[.3,.02],[.5,.12],[.52,.26],[.4,.3]],[0,0,0],{seg:28});
    for(let j=0;j<8;j++){const a=j*PI/4;k.tube(0xc9442e,[X,7.1,Z],[[.48*sin(a),-.9,.48*cos(a)],[.95*sin(a),0,.95*cos(a)],[.52*sin(a),.94,.52*cos(a)]],.03,[0,0,0],{seg:5,long:8})}
    k.rod(0xffb21c,[X,5.6,Z],[.05,.7]).ball(0xffb21c,[X,5.2,Z],.26);
   }
   // A brass sun on the keystone.
   const Y=19.1,Q=front*4.7;k.rod(0xffb21c,[0,Y,Q],[1.55,.4],[PI/2,0,0],{seg:40}).ring(0xc9442e,[0,Y,Q+front*.16],[1.36,.12],[0,0,0],{seg:40}).ball(0xfff3c8,[0,Y,Q+front*.1],[1.5,1.5,.8],[0,0,0],{glow:1});for(let j=0;j<12;j++){const a=j*PI/6;k.rod(0xffd873,[2*sin(a),Y+2*cos(a),Q],[.2,.8,.05],[0,0,-a],{seg:10})}
   if(front>0){const L=x=>11.9+.034*x*x;k.tube(0xfff3d8,[0,0,4.5],steps(-11.6,11.6,12).map(x=>[x,L(x),0]),.06,[0,0,0],{seg:6,long:40});for(const s of [-1,1])k.ball(0x4a2b2c,[s*11.6,L(11.6),4.3],.4)}
  },g);
  // One smooth soffit under the blocks: from the cockpit the vault is a curve.
  {const rim=[[4.05,12.75],[4.2,12.3],[4.05,11.98],[3.7,11.88],[1.6,11.86],[-.6,11.88],[-.9,12],[-1,12.4]],tone=new T.Color();
   g.add(new T.Mesh(sheet(T,(a,v)=>{const i=max(0,min(rim.length-2,floor(v*(rim.length-1)+1e-9))),f=v*(rim.length-1)-i,z=rim[i][0]+(rim[i+1][0]-rim[i][0])*f,q=rim[i][1]+(rim[i+1][1]-rim[i][1])*f;return [q*cos(a),5.6+(q-1.1)*sin(a),front*z]},steps(0,PI,64),steps(0,1,rim.length-1),{up:[0,-1,0],color:(a,v)=>tone.set(0xe9ad70).multiplyScalar(.86+.14*ease(abs(sin(a*16)),0,.22))}),lit))}
  if(front>0)g.add(new T.Mesh(bunting(T,14,x=>11.9+.034*x*x,1.6,1.25,1.7,4.5),lit));
  for(const s of [-1,1])halo(0xffbd57,s*11.4,7.1,front*5.5,8,g,.5);
 }
 const invite=halo(0xffa94a,middle(mouth),9,-mouth-9,34,root,.5);
 // Inside: a ribbed vault painted with its own light. The sea is the floor.
 const lamp=new T.Color(),wall=new T.Color(),deep=new T.Color(0x1c265c),pale=new T.Color(0x2c3a80),tints=[0xffb34d,0x4fe6ff,0xff74b4,0x9dff8a];
 // The normals only serve to paint: each bell throws its colour on the folds
 // that face it, and the bedding of the rock runs the length of the cave.
 const paint=(d,a,p,n)=>{
  const j=a*16/PI,fold=.5+.5*sin(p[1]*1.5+.9*sin(d*.35)+.6*sin(d*.9+j));wall.copy(deep).lerp(pale,fold*.8).multiplyScalar(.62+.5*max(0,n[1]*-.5+.35)+.16*sin(d*.8+j*1.7));
  bells.forEach((b,i)=>{const x=b.x-p[0],y=b.y+1-p[1],z=d-b.d,q=hypot(x,y,z*.8),face=.42+.75*max(0,-(n[0]*x+n[1]*y+n[2]*z)/(hypot(x,y,z)||1));lamp.setHex(tints[i]);const f=1.25*Math.exp(-q*q/84)*face;wall.r+=lamp.r*f*.5;wall.g+=lamp.g*f*.42;wall.b+=lamp.b*f*.42});
  const day=max(0,1-min(d-mouth,exit-d)/13)*(.7+.5*max(0,abs(n[2])));wall.r+=day*.46;wall.g+=day*.29;wall.b+=day*.17;return wall};
 const vault=sheet(T,point,steps(mouth,exit,104),steps(0,PI,52),{color:paint});
 inner.add(new T.Mesh(vault,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})));
 // Crystals along the waterline, stalactites overhead.
 {const gems=weld(T),rocks=weld(T),hues=[0x4fe6ff,0xff8ad0,0xffc861,0xa98bff],cuts=hues.map((h,i)=>[shard(T,h,i),shard(T,h,i+2.6)]),fang=drip(T);
  for(let d=mouth+7,i=0;d<exit-5;d+=6.5,i++)for(const s of [-1,1]){
   const hue=(i+(s>0?2:0))%4,x=middle(d)+s*(11.6+rnd());
   for(let j=0;j<4;j++){const h=1.6+rnd()*3.2,w=.9+rnd()*.42,Z=-d+rnd()*2;gems.add(cuts[hue][j%2],null,[x+(j-1.5)*.8*s,h*.36,Z],[w,h,w],[.1*sin(j*3+i),j*1.3+i,-s*(.1+.22*j)]);
    gems.add(cuts[hue][1-j%2],null,[x+(j-1.2)*.8*s,h*.16+.2,Z+.7],[w*.6,h*.46,w*.6],[.25,j*2.1+i,-s*(.3+.2*j)])}
   if(i%2){const u=s*(2.6+rnd()*4.6),h=4+rnd()*4,top=q=>{let y=0,near=9;for(let a=.2;a<2.95;a+=.02){const P=point(d,a),e=abs(P[0]-middle(d)-q);if(e<near){near=e;y=P[1]}}return y};for(const [o,z,k] of [[0,0,1],[1.3,.9,.55],[-1.1,1.4,.42]])rocks.add(fang,0x4a5cae,[middle(d)+u+o,max(top(u+o-k),top(u+o+k))+.5-h*k/2,-d+z],[2.1*k+.3,h*k,2.1*k+.3],[0,i+o,0])}
  }
  inner.add(new T.Mesh(gems.done(),flat),new T.Mesh(rocks.done(),lit));}
 batch(group(inner),p=>{for(let d=mouth+7,i=0;d<exit-5;d+=6.5,i++)for(const s of [-1,1])p('stone',i%2?0x2b3a7d:0x354a93,middle(d)+s*(12.3+.4*sin(i)),.1,-d+.4,4.8,2.1,4.2,0,0,i)});
 for(let d=mouth+10,i=0;d<exit-5;d+=13,i++)for(const s of [-1,1])halo([0x4fe6ff,0xff8ad0,0xffc861,0xa98bff][(i*2+(s>0?2:0))%4],middle(d)+s*11.4,2.4,-d+2,13,inner,.34);
 // Paper bells: ribs, a mouth of gold and a flame that waits for a wing.
 const hood=paperBell(T);
 const chimes=bells.map((b,i)=>{
  const g=new T.Group();g.position.set(b.x,b.y,-b.d);inner.add(g);
  const tone=new T.Color(tints[i]),dim=tone.clone().multiplyScalar(.36);
  prop(k=>{k.rod(0x40284a,[0,20,0],[.07,35]);k.ring(0xffb21c,[0,-2.5,0],[2.46,.15],[PI/2,0,0],{seg:56}).ring(0xffb21c,[0,2.62,0],[.74,.14],[PI/2,0,0],{seg:32});for(let j=0;j<3;j++)k.rod(0xffd873,[0,-3.4-j*.55,0],[.09,.5]).ball(0xc9442e,[0,-3.7-j*.55,0],.3)},g);
  const paper=new T.Mesh(hood,new T.MeshBasicMaterial({color:dim,side:T.DoubleSide,fog:false,vertexColors:true}));g.add(paper);
  const trim=prop(k=>{for(let j=0;j<12;j++){const a=j*PI/6;k.rod(0xffffff,[1.98*cos(a),-.15,1.98*sin(a)],[.035,3.6],[0,0,0],{glow:1,seg:5})}},g);
  const h=halo(tints[i],0,0,3,20,g,.3),wave=new T.Mesh(new T.RingGeometry(.94,1,80),new T.MeshBasicMaterial({color:tints[i],transparent:true,side:T.DoubleSide,depthWrite:false,fog:false}));g.add(wave);
  const target=new T.Mesh(new T.RingGeometry(4.52,4.68,96),new T.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:.7,side:T.DoubleSide,depthWrite:false,fog:false}));g.add(target);
  return {g,b,paper,h,wave,target,tone,dim,trim,at:-1};
 });
 const flies=new T.InstancedMesh(new T.SphereGeometry(.5,8,6),new T.MeshBasicMaterial({color:0xfff0a8,fog:false}),70),flySeed=Array.from({length:70},()=>[rnd(),rnd(),rnd()]);flies.frustumCulled=false;inner.add(flies);

 // Dusk. One paper lantern, drawn once, used near and far.
 const lantern=(rows,seg)=>{const curve=new T.CatmullRomCurve3([[1.22,-1.7],[1.62,-.95],[1.82,.1],[1.74,1.1],[1.28,1.85],[.55,2.2],[0,2.26]].map(q=>new T.Vector3(...q,0))),skin=model(k=>k.lathe(0xffb24d,[0,0,0],curve.getPoints(rows).map(q=>[max(0,q.x),q.y]),[0,0,0],{glow:1,seg}).lathe(0xffe9a6,[0,-.35,0],[[1.1,-1.36],[1.52,-.8],[1.5,-.1]],[0,0,0],{glow:1,seg}).ring(0xc9442e,[0,-1.72,0],[1.24,.12],[PI/2,0,0],{glow:1}).ball(0xfffbe0,[0,-1.5,0],[.9,.8,.9],[0,0,0],{glow:1})).glow;
 const p=skin.attributes.position,c=skin.attributes.color,lo=new T.Color(0xfff0a6),hi=new T.Color(0xf0561f),w=new T.Color();for(let i=0;i<p.count;i++){const y=(p.getY(i)+1.7)/3.9,rib=.84+.18*ease(abs(sin(Math.atan2(p.getZ(i),p.getX(i))*6)),0,.34);if(y>.03){w.copy(lo).lerp(hi,min(1,y*1.05)**1.25);c.setXYZ(i,w.r*rib,w.g*rib,w.b*rib)}}return skin},skin=lantern(18,48),small=lantern(6,12);
 const near=Array.from({length:9},()=>{const g=new T.Group();g.add(new T.Mesh(skin,flat));halo(0xff9b3d,0,-.4,2,11,g,.6);root.add(g);g.visible=false;return g});
 const crowd=new T.InstancedMesh(small,flat,150),far=Array.from({length:150},()=>[rnd(),rnd(),rnd()]);crowd.frustumCulled=false;root.add(crowd);
 // Every lit window belongs to a cottage of the coast.
 const spots=homes.filter(([,,z])=>z<-1300&&z>-1880).flatMap(([x,y,z,w])=>[-1,1].map(k=>[x+k*w*.27,y+w*.4,z+w*.42,w]));
 const windows=new T.InstancedMesh(new T.PlaneGeometry(.19,.27),new T.MeshBasicMaterial({color:0xffcf70,fog:false}),spots.length);windows.frustumCulled=false;root.add(windows);
 const glowGeo=new T.BufferGeometry();glowGeo.setAttribute('position',new T.Float32BufferAttribute(spots.flatMap(([x,y,z])=>[x,y,z+.4]),3));
 const glow=new T.Points(glowGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{power:{value:0}},vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(90.,2600./-p.z);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform float power;void main(){float r=max(0.,1.-length(gl_PointCoord*2.-1.));gl_FragColor=vec4(1.,.62,.22,r*r*power);}'}));root.add(glow);
 const quay=[];for(let j=0;j<11;j+=2)for(const s of [-1,1])quay.push(halo(0xffb84a,-20+s*10,3,-1758.4+j*14,6.5,root,0));
 // Fireworks are a function of time: each burst is a sphere of sparks that falls.
 const shells=5,rays=54,sparks=new T.InstancedMesh(new T.SphereGeometry(.5,8,6),new T.MeshBasicMaterial({fog:false}),shells*rays);sparks.frustumCulled=false;root.add(sparks);
 const lampLight=new T.PointLight(0xffc27a,0,40,1);root.add(lampLight);
 const lights=[];scene.traverse(o=>{if(o.isLight&&o!==lampLight)lights.push({o,k:o.intensity,c:o.color.clone(),g:o.groundColor?.clone()})});
 const m4=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),k3=new T.Vector3(),ink=new T.Color(),warm=new T.Color(0xff9a72),violet=new T.Color(0x5a3f8c),day=scene.fog.color.clone(),eve=new T.Color(0xc4645f);
 const put=(mesh,i,x,y,z,s)=>mesh.setMatrixAt(i,m4.compose(v.set(x,y,z),q.identity(),k3.setScalar(max(.0001,s))));
 spots.forEach(([x,y,z,w],i)=>put(windows,i,x,y,z+.07,w));
 return (s,t,{cover,quiet})=>{
  root.visible=!cover;if(cover)return 0;
  const z=s.secret,n=z.night,open=awake(s)>2,inside=z.in?min(1,(s.d-mouth+4)/16,(exit+2-s.d)/14):0,dark=max(0,inside);
  for(const l of lights){l.o.intensity=l.k*(1-.5*n)*(1-.55*dark);l.o.color.copy(l.c).lerp(warm,.65*n);if(l.g)l.o.groundColor.copy(l.g).lerp(violet,n)}
  scene.fog.color.copy(day).lerp(eve,n);
  massif.visible=s.d<exit+16;inner.visible=s.d>mouth-190&&s.d<exit+4;invite.visible=s.d<mouth&&s.d>560;invite.material.uniforms.power.value=.42+.1*sin(t*2);
  let nearest=null;
  if(inner.visible){
   chimes.forEach((o,i)=>{
    const on=z.lit[i];if(on&&o.at<0)o.at=t;if(!on)o.at=-1;const age=on?t-o.at:0,f=on?1:.12+.06*sin(t*3+i);
    o.paper.material.color.copy(o.dim).lerp(o.tone,f);o.trim.visible=!!on;o.h.material.uniforms.power.value=on?.75+.6*Math.exp(-age*3):.26;
    o.g.rotation.z=quiet?0:.05*sin(t*1.1+i)+(on?.34*Math.exp(-age*1.6)*sin(age*9):0);
    o.wave.visible=on&&age<1;o.wave.scale.setScalar(2+age*16);o.wave.material.opacity=max(0,1-age);
    o.target.visible=!on&&s.d<o.b.d;o.target.rotation.z=t*.4;o.target.scale.setScalar(1+.05*sin(t*4+i));
    if(on&&(!nearest||abs(o.b.d-s.d)<abs(nearest.b.d-s.d)))nearest=o;
   });
   for(let i=0;i<70;i++){const [a,b,c]=flySeed[i],d=mouth+4+a*(exit-mouth-8);put(flies,i,middle(d)+(b-.5)*22+sin(t*.7+i),1.4+c*13+.8*sin(t*1.1+i*2),-d+cos(t*.6+i),.1+.09*sin(t*3+i*1.7))}flies.instanceMatrix.needsUpdate=true;
  }
  lampLight.position.set(s.x,s.y+4,-s.d+3);lampLight.intensity=46*dark+16*n;if(nearest&&dark)lampLight.color.copy(nearest.tone).lerp(warm,.4);else lampLight.color.set(0xffc27a);
  const list=lanterns(s,seed);near.forEach((g,i)=>{const l=list[i];g.visible=!!l&&l.d>s.d-14&&n>.02;if(!l)return;g.position.set(l.x,l.y,-l.d);g.rotation.z=quiet?0:.08*sin(t*1.2+i);g.scale.setScalar(.3+.95*min(1,n*1.6))});
  crowd.visible=windows.visible=glow.visible=n>.02;
  if(crowd.visible){
   for(let i=0;i<150;i++){const [a,b,c]=far[i],side=i%2?1:-1;put(crowd,i,side*(26+a*105)+3*sin(t*.3+i),2+(b*96+t*(1.1+c*1.6))%96,-(1340+c*640),(.5+.7*a)*min(1,n*1.5))}crowd.instanceMatrix.needsUpdate=true;
   glow.material.uniforms.power.value=(open?.85:.22)*n;windows.material.color.setHex(open?0xffcf70:0x6b4d6e);
  }
  for(const h of quay){h.visible=n>.1&&s.route<0;h.material.uniforms.power.value=.5*n}
  sparks.visible=open&&n>.4&&!quiet;
  if(sparks.visible){
   for(let k=0;k<shells;k++){
    const span=2.3,clock=t/span+k*.37,turn=floor(clock),age=(clock-turn)*span,r=abs(sin(turn*17.7+k*91.3)*531.7)%1,r2=abs(sin(turn*7.1+k*37.9)*331.7)%1,cx=(r-.5)*150+s.x*.4,cy=52+r2*30,cz=-s.d-190-r*60,size=15+10*r2,grow=1-Math.exp(-age*3);
    ink.setHex([0xffc34a,0xff6f9c,0x74f0ff,0xb9ff8a,0xfff1c4][(turn+k*2)%5]);
    for(let i=0;i<rays;i++){const a=i*2.39996,h=1-2*(i+.5)/rays,w=Math.sqrt(1-h*h);put(sparks,k*rays+i,cx+size*grow*w*cos(a),cy+size*grow*h-age*age*3.4,cz+size*grow*w*sin(a),2.3*max(0,1-age/span)*(i%3?1:1.5));sparks.setColorAt(k*rays+i,ink)}
   }
   sparks.instanceMatrix.needsUpdate=sparks.instanceColor.needsUpdate=true;
  }
  return n;
 };
}
