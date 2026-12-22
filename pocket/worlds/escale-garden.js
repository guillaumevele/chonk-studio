// The parcel island, planted: beds, tufts, lamps along the lanes, a rope round
// the shore, tools left against the walls. Nothing here is solid, so everything
// keeps clear of the lanes, the doors and the clues.
import {growth,join} from './village-flora.js';
import {lantern} from './village-cottage.js';
const {sin,cos,PI,hypot,min,max,abs,sqrt}=Math,tau=2*PI;
export function garden({T,scene,s,random,pick,biome,trail,leaves,plants,model,leafy,flat}){
 const snow=biome==='snow',dusk=biome==='dusk',forest=biome==='forest',ends=[...s.nodes,...s.blocks].filter(n=>['house','shrine','bell'].includes(n.kind));
 // The same curves the lanes are painted with.
 const curve=(c,b,a=[0,0],n=20)=>Array.from({length:n+1},(_,i)=>{const t=i/n,k=1-t;return [0,1].map(q=>k*k*a[q]+2*k*t*c[q]+t*t*b[q])});
 // Every lane ends at a doorstep. Of the bends that could lead there, keep the
 // first that clears the walls, the trees and the rocks: a house that turns its
 // back to the square is reached round its side.
 const route=n=>{const home=n.kind==='house',end=[n.x,home?n.z+2.7:n.z],ways=[[.57,.42],[.35,.62],[.66,.28],[.2,.8],[.8,.2]].map(([u,v])=>curve([end[0]*u,end[1]*v],end,[0,0],40));
  if(home)for(const q of n.x>0?[-1,1]:[1,-1])for(const v of [.45,.2,.7,.95]){const a=[n.x+q*3.2,n.z-.2],b=[n.x+q*.2,n.z+3.1];ways.push([...curve([a[0],a[1]*v],a,[0,0],24),...curve([a[0],b[1]],b,a,16).slice(1)])}
  const gap=l=>l.reduce((d,[x,z])=>s.blocks.reduce((e,b)=>min(e,b===n?max(abs(x-b.x)-2.25,abs(z-b.z)-1.9):hypot(x-b.x,z-b.z)-b.r*.9),d),.75);
  let best=ways[0],most=gap(best);for(const l of ways.slice(1)){const d=gap(l);if(d>most+.02){best=l;most=d}}return best};
 const walks=ends.map(route),lanes=walks.map(l=>l.filter((_,i)=>!(i%2)));
 const lane=(x,z,skip)=>{let d=1e9;for(const l of lanes)if(l!==skip)for(let i=1;i<l.length;i++){const [a,b]=l[i-1],[c,e]=l[i],u=c-a,v=e-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));d=min(d,hypot(x-a-u*t,z-b-v*t))}return d};
 const free=(x,z,r)=>hypot(x,z)<29.4-r&&hypot(x,z)>4.7+r&&s.blocks.every(b=>hypot(x-b.x,z-b.z)>b.r+.3+r)&&s.nodes.every(n=>hypot(x-n.x,z-n.z)>1.5+r)&&lane(x,z)>1.05+r;
 const spots=(count,r,gap)=>{const list=[];for(let i=0;i<count*14&&list.length<count;i++){const a=random()*tau,d=5+25*sqrt(random()),x=cos(a)*d,z=sin(a)*d;if(free(x,z,r)&&list.every(p=>hypot(p[0]-x,p[1]-z)>gap))list.push([x,z])}return list};
 const beds=spots(74,1.05,3.1),lamps=[];
 for(const [i,l] of lanes.entries())for(const [j,k] of [[7,1],[14,-1]]){const [a,b]=l[j-1],[c,e]=l[j+1],n=hypot(c-a,e-b)||1,x=l[j][0]-(e-b)/n*1.5*k,z=l[j][1]+(c-a)/n*1.5*k;if(hypot(x,z)>5.4&&hypot(x,z)<29&&lane(x,z)>1.1&&s.blocks.every(q=>hypot(x-q.x,z-q.z)>q.r+.5)&&s.nodes.every(q=>hypot(x-q.x,z-q.z)>1.7)&&lamps.every(p=>hypot(p[0]-x,p[1]-z)>4))lamps.push([x,z])}
 const petals=snow?[0xbfe4ff,0xffffff,0x9fc3ff,0xff9fb4]:dusk?[0xffc46a,0xff8fa0,0xd9a5ff,0xfff0c8]:forest?[0xffd76a,0xff9a5c,0xf5f0dc,0xc4a0ff]:[0xf86566,0xff9638,0xf59ad2,0xb3b9ff];
 // Painted once into the ground: contact shade, blades, setts, a mosaic.
 function soil(p,{wash,oval,round,trail:tread,fringe,turf,slab,gravel}){
  const blade=snow?['#ffffffb0','#8fb4d466','#c9def060']:dusk?['#d3b0c866','#5f3f6a55','#f0c4b050']:['#e2f79c66','#3f8a4a55','#6bb35470'];
  const roads=tread([...ends.map((n,i)=>({w:n.kind==='shrine'?1.02:.8,pts:walks[i]})),round(0,0,4.35),...ends.filter(n=>n.kind==='house').map(n=>round(n.x,n.z+2.85,1.75,1.05)),...ends.filter(n=>n.kind!=='house').map(n=>round(n.x,n.z,1.6,1.4))]);
  turf(9000,-29,-29,58,58,blade,(x,z)=>hypot(x,z)>28.9||roads.dist(x,z)<.05);
  const [rim,lip,body,pale]=snow?['#6f93b8','#86acca','#a9c9de','#bcd8ea']:dusk?['#7d5068','#c97f76','#efab90','#f6bd9f']:['#8a6040','#cf9f66','#f0cd8b','#f8dba0'];
  roads.fill([[.28,snow?'#5f86b030':'#2c5f3c38',.12],[.12,rim+'70',.1],[.05,rim],[-.01,lip],[-.07,body],[-.32,pale,.14]]);
  for(let i=0;i<500;i++){const a=random()*tau,d=29*sqrt(random()),x=cos(a)*d,z=sin(a)*d;if(roads.dist(x,z)<-.3)wash(x,z,.5+random(),.35+random()*.5,pick(snow?['#ffffff80','#7fa6ca50']:['#fff3c460','#b06f4038']),a)}
  gravel(15000,roads,snow?['#f6fbff','#d3e6f3','#8fb3d0']:dusk?['#ffd9c0','#c98277','#f9c9ae','#a5647c']:['#fff0c8','#c99763','#e9c58c','#b98a5c'],-29,-29,58,58);
  // A border of set stones; the walk round the outline skips every crossing.
  const face=snow?['#f1f8ff','#dbe9f5','#c8dcec']:dusk?['#e8cfd0','#d3b3bd','#f3dfd6']:['#eadcc2','#d9c6a8','#f5ead4'];
  roads.rim(.03,.36,(x,z,u,v)=>{if(hypot(x,z)>4.2&&random()<.93)slab(x,z,.3+random()*.09,.2+random()*.05,pick(face),{turn:Math.atan2(v,u),r:.09,edge:snow?'#6f8fae':'#7f6450',light:'#ffffff'})});
  if(!snow)fringe(roads,leaves.map(c=>'#'+new T.Color(c).getHexString()),.17);
  // The square: rings of setts and a compass, as on a harbour chart.
  for(const [r,n,w] of [[3.98,46,.5],[3.46,40,.5],[2.94,34,.5],[2.44,28,.5]])for(let i=0;i<n;i++){const a=(i+(n%4)*.25)*tau/n;slab(cos(a)*r,sin(a)*r,w*.96,tau*r/n*.93,pick(snow?['#f3faff','#dfedf8','#cfe2f1']:dusk?['#f4c9b4','#e9b39f','#fbdcc8']:['#ffe5b5','#f3cd94','#ffeec9','#eac08a']),{turn:a,r:.1,edge:snow?'#7d9dbd':'#9c6b46'})}
  oval(0,0,2.17,2.17,snow?'#7f9fbe':'#a8743f');oval(0,-.02,2.12,2.12,snow?'#a9c6e0':'#dba968');wash(-.5,-.6,1.7,1.4,'#fff6dc70');
  for(let i=0;i<8;i++){const a=i*tau/8,R=i%2?1.3:2;for(const k of [-1,1]){p.fillStyle=(k>0)===(i%2===0)?(dusk?'#5a3d7a':'#1f6f8b'):'#fff3d3';p.beginPath();p.moveTo(0,0);p.lineTo(cos(a)*R,sin(a)*R);p.lineTo(cos(a+k*.39)*.62,sin(a+k*.39)*.62);p.closePath();p.fill();p.strokeStyle='#4a2f4433';p.lineWidth=.03;p.stroke()}}
  oval(.02,.03,.33,.33,'#8a5a2c');oval(0,0,.3,.3,'#ffb53c');oval(-.06,-.07,.14,.1,'#ffe7a8');
  for(const [x,z] of beds)wash(x,z,1.65,1.05,snow?'#5f84ad80':dusk?'#3f2450a0':'#27422ea8');
  for(const [x,z] of lamps){wash(x,z+.2,2.7,2.3,dusk?'#ffc45ca0':'#ffd66a80');wash(x+.75,z-.5,1.05,.13,'#2a1c4080',-.62);wash(x,z,.5,.34,'#2a1c4088')}
 }
 // Raised on top: every plant goes into the bag of its own square.
 function plant(put){
  const green=leaves[1],pale=leaves[2],deep=leaves[0],turfs=snow?[[0x4f8096,0xdcecf6],[0x3d6c86,0xb7d5e6]]:[[deep,green],[green,pale],[deep,pale]];
  for(const [n,[x,z]] of beds.entries()){
   const main=petals[n%4],b=plants.at(x,z);
   for(let i=0;i<15;i++){const a=i*2.4,r=sqrt((i+.5)/15);b.flower([x+cos(a)*r*1.05,0,z+sin(a)*r*.58],.24+random()*.28*(1.1-r*.5),.36+random()*.09,i%4?main:petals[(n+1)%4],i%2?green:pale,random,{petals:n%3?5:7});
    if(i%2)b.tuft([x+cos(a)*r*1.1,0,z+sin(a)*r*.6+.06],.62,turfs[n%turfs.length],random,5)}
   for(let i=0;i<8;i++){const a=i*tau/8+n;b.boulder([x+cos(a)*1.32,.05,z+sin(a)*.82],[.3+.07*sin(i*3),.21,.25],snow?0xdcecf8:[0xb7a99b,0xcdbfab,0x9d9290][i%3],null,i+n,12)}
  }
  for(let i=0;i<760;i++){const a=random()*tau,d=5+24.6*sqrt(random()),x=cos(a)*d,z=sin(a)*d;if(lane(x,z)<1.12||s.nodes.some(q=>hypot(x-q.x,z-q.z)<1.7)||s.blocks.some(b=>hypot(x-b.x,z-b.z)<b.r*.95))continue;
   const b=plants.at(x,z);b.tuft([x,0,z],.72+random()*.5,pick(turfs),random,7);
   if(i%4===0&&!snow){const c=pick(petals);for(let q=0;q<2;q++)b.flower([x+.15+q*.17,0,z+.1*sin(q*4)],.2+random()*.14,.26,c,green,random)}}
  // Street lamps, a basket of flowers on each arm.
  const bake=(draw,places)=>{const b=growth(T),out=model(k=>draw(k,b)),geo=join(T,out.solid,b.geo());for(const [g,mat] of [[geo,leafy],[out.glow,flat]])if(g){const o=new T.Object3D(),m=new T.InstancedMesh(g,mat,places.length);places.forEach(([x,z,turn=0,k=1],i)=>{o.position.set(x,0,z);o.rotation.set(0,turn,0);o.scale.setScalar(k);o.updateMatrix();m.setMatrixAt(i,o.matrix)});scene.add(m)}};
  if(lamps.length)bake((k,b)=>{lantern(1.95,true)(k);for(const q of [-1,1])for(let i=0;i<9;i++){const a=i*2.4,x=q*.33;b.leaf([x+cos(a)*.05,1.43,sin(a)*.05],[cos(a)*.5,.8,sin(a)*.5+.3],[cos(a),i%3?.2:-.7,sin(a)],.24,.14,i%2?green:pale,{bend:.3});if(i%2)b.bloom([x+cos(a)*.1,1.55+.03*sin(i),.06+sin(a)*.09],.2,petals[(i>>1)%3],{spin:i,lean:.6})}if(snow)k.ball(0xf6fbff,[0,2.6,0],[.5,.3,.5])},lamps);
  // Posts and rope around the shore.
  const n=118;for(let i=0;i<n;i++){const a=i*tau/n,x=30.75*cos(a),z=30.75*sin(a),b=(i+.5)*tau/n;put('drum',0x8c4c33,x,.42,z,.22,.95,.22);put('drum',snow?0xffffff:0xffefc8,x,.92,z,.26,.1,.26);for(const [y,w] of [[.66,.09]])for(const q of [-1,1])put('drum',0xe8c48a,30.72*cos(b+q*tau/n*.25),.62-.03+y*.05,30.72*sin(b+q*tau/n*.25),.075,.84,.075,PI/2+q*.11,0,-b+PI/2)}
  // Mushrooms and mossy logs in the open grass.
  const logs=[],caps=[];
  for(const [i,[x,z]] of spots(34,.6,2.2).entries())if(beds.every(q=>hypot(q[0]-x,q[1]-z)>1.9))(i%3?caps:logs).push([x,z,i%3?i:(i*.7)%1.2-.6,.9+.2*random()]);
  if(logs.length)bake((k,b)=>{k.rod(0x7d4a30,[0,.27,0],[.27,1.65,.25],[0,0,PI/2]).rod(0x8f5a3a,[.35,.5,.12],[.08,.34,.06],[.5,0,-.4]);for(const q of [-1,1]){k.rod(0xe6bb86,[q*.83,.27,0],[.22,.03],[0,0,PI/2]);for(const r of [.15,.08])k.ring(0xb9825a,[q*.85,.27,0],[r,.012],[0,PI/2,0],{seg:16})}
    for(let i=0;i<6;i++)k.box(0x633824,[-.6+i*.24,.27+.2*cos(i*2),.25*Math.abs(sin(i*2))+.02],[.3,.02,.02],undefined,{cut:0});
    if(snow)k.ball(0xf6fbff,[0,.5,0],[1.6,.2,.4]);else for(let i=0;i<34;i++){const x=-.55+(i%12)*.1,a=(i*.37%1-.5)*1.5;b.leaf([x,.27+.27*cos(a),.27*sin(a)],[0,cos(a),sin(a)],[sin(i*3),0,cos(i*3)],.2,.14,i%2?green:pale)}
    for(let i=0;i<5;i++)b.tuft([-.8+i*.4,0,.32],.7,turfs[0],random,5);b.bloom([.05,.62,.12],.2,petals[0]).bloom([.22,.6,.05],.17,petals[1])},logs);
  if(caps.length)bake((k,b)=>{for(let j=0;j<3;j++){const u=[-.2,.17,.02][j],v=[.1,.14,-.16][j],h=[.2,.13,.42][j],r=[.24,.17,.29][j];k.rod(0xfff2d8,[u,h/2,v],[.075,h,.055]).ring(0xf0dcc0,[u,h*.72,v],[.06,.018],[PI/2,0,0],{seg:12}).lathe(snow?0x6fb2e6:dusk?0xd65a8c:0xff5a48,[u,h-.02,v],[[.03,.02],[r*.94,0],[r*1.02,.035],[r*.9,.1],[r*.6,.17],[r*.28,.2],[0,.205]],undefined,{seg:22});
    for(let q=0;q<5;q++){const a=q*1.57+j+.5,d=q?r*.66:.02;k.ball(0xfffdf4,[u+cos(a)*d,h+(q?.14:.185),v+sin(a)*d],[r*.36,.05,r*.34])}}for(let i=0;i<4;i++)b.tuft([-.3+i*.2,0,.36+.05*sin(i*4)],.62,turfs[0],random,5)},caps.map(([x,z])=>[x,z]));
 }
 // Work and rest against the walls, in the house's own space so they fade away with it.
 const yard=i=>{const X=i%2?1:-1,b=growth(T),r=random,out=model(k=>{
  k.lathe(0xa86740,[X*2.18,0,1.6],[[.27,0],[.33,.2],[.35,.42],[.33,.64],[.28,.84],[.24,.84],[.25,.7]],undefined,{seg:22}).rod(snow?0xf3faff:0x2f86ab,[X*2.18,.76,1.6],[.27,.04]);for(const y of [.17,.67])k.ring(0x4a4a60,[X*2.18,y,1.6],[.325,.03],[PI/2,0,0],{seg:22});if(!snow)k.ring(0x8fdcf0,[X*2.18-.03,.785,1.62],[.13,.01],[PI/2,0,0]);
  // A slatted crate of fruit, square to the wall.
  const cx=-X*2.2,cz=1.52;for(const q of [-1,1]){for(const y of [.12,.3,.48]){k.box(0xc98a52,[cx,y,cz+q*.27],[.62,.13,.05],undefined,{cut:.015}).box(0xb87844,[cx+q*.3,y,cz],[.05,.13,.52],undefined,{cut:.015})}for(const u of [-1,1])k.box(0xa8683c,[cx+q*.28,.3,cz+u*.24],[.08,.58,.08],undefined,{cut:.015})}k.box(0x7a4a30,[cx,.42,cz],[.54,.06,.48],undefined,{cut:0});
  // Split logs, stacked under the eaves.
  for(let j=0;j<9;j++){const row=j<4?0:j<7?1:2,q=[0,1,2,3,.5,1.5,2.5,1,2][j],z=-1.35+q*.3,y=.17+row*.26;k.rod(j%2?0x8a5638:0x74452e,[X*2.24,y,z],[.145,.8],[0,0,PI/2]).rod(0xe8c08c,[X*2.65,y,z],[.115,.025],[0,0,PI/2])}
  if(snow)k.ball(0xf6fbff,[X*2.24,.86,-.9],[.86,.16,.7]);
 });
 for(let j=0;j<7;j++)b.fruit([-X*2.2+.16*cos(j*2.4)*(j?1:0),.56+.07*(j%2),1.52+.14*sin(j*2.4)*(j?1:0)],.24,[0xff7c29,0xffb23c,0xe5483a][(i+j)%3]);
 // A low hedge in flower on both sides of the step.
 for(const q of [-1,1]){const tone=snow?[0x2f6076,0x4f8096,0xb7d5e6,0xf3faff]:[leaves[0],leaves[0],leaves[1],leaves[2]];
  b.crown([[q*1.2,.28,2.08,.34,.3,.28],[q*1.6,.24,2.06,.34,.27,.27],[q*1.95,.2,2.02,.24,.22,.22]],{colors:tone,size:.26,count:120,r,seg:9,rows:6,wide:.66});
  for(let j=0;j<6;j++)b.bloom([q*(1.05+j*.17),.5+.05*sin(j*3)-.03*j,2.24+.05*cos(j*2)],.21,petals[(i+j)%4],{spin:j,lean:.7})}
 return {solid:join(T,out.solid,b.geo()),glow:out.glow}};
 // One additive quad per lamp, facing the fixed camera.
 function light(){
  const g=new T.PlaneGeometry(1,1),m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:dusk?.62:snow?.46:.36}},
   vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;uniform float k;void main(){float r=max(0.,1.-length(p));gl_FragColor=vec4(1.,.72,.28,k*r*r);}'});
  const o=new T.Object3D(),mesh=new T.InstancedMesh(g,m,max(1,lamps.length));mesh.count=lamps.length;
  lamps.forEach(([x,z],i)=>{o.position.set(x,2.2,z+.35);o.rotation.set(-.93,0,0);o.scale.setScalar(dusk?5.4:4);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.frustumCulled=false;scene.add(mesh);
 }
 return {soil,plant,light,yard,lane,petals};
}
