// Inside the hidden building. Laid masonry, arches built stone by stone, alcoves
// with something in every one of them. All of it is painted once: the light sits
// in the vertices, so a full cellar costs a dozen draws.
import {masonry,face} from './kit.js';
const {sin,cos,PI,max,min,abs,floor,hypot}=Math;
export const near=9.75,far=16.45,mid=13.1,spring=2.4;
const rx=(far-near)/2,ry=2.95,arc=16;
// Wall, half ellipse, wall: the outline everything else is built on.
export const profile=[[near,0],[near,.8],[near,1.6],...Array.from({length:arc+1},(_,i)=>[mid-rx*cos(PI*i/arc),spring+ry*sin(PI*i/arc)]),[far,1.6],[far,.8],[far,0]];
const alcove=(d,from)=>{const q=(d-from)%6;return q>=1&&q<5};

const tones={
 1:{wall:0xf0b888,vault:0xffd3a0,back:0x9a5a3c,plinth:0xc87a4a,cap:0xfff0cc,floor:0xc48a58,stones:[0xc8683a,0xfff0cc],key:0x098887,warm:[1.05,.98,.9]},
 2:{wall:0x69a9e0,vault:0x7fbdec,back:0x2c5f9e,plinth:0xdceeff,cap:0xd6ebff,floor:0x7fb2de,stones:[0xb5daf6,0x7db4e6],key:0xd9402f,warm:[.98,1,1.03]},
 3:{wall:0x443a94,vault:0x5a48b4,back:0x1a1546,plinth:0x2b2468,cap:0x35eddc,floor:0x4a3f9c,stones:[0x3b3288,0x5a48b4],key:0xff5694,warm:[1,.98,1.06]},
};
// Every alcove holds a small scene. `x` looks into the tunnel, `z` runs along it.
const scenes={
 1:[(k,cats)=>{ // Three casks on their cradle.
   for(const [z,y] of [[-.86,.74],[.86,.74],[0,2.02]]){
    k.lathe(0xb06b35,[.02,y,z],[[0,-.4],[.56,-.4],[.7,0],[.56,.4],[0,.4]],[0,0,PI/2],{seg:32});k.rod(0xd99a5b,[.382,y,z],[.5,.1],[0,0,PI/2],{seg:32});for(const [x,r] of [[.2,.668],[-.16,.675]])k.ring(0x3a4a5c,[x,y,z],[r,.028],[0,PI/2,0],{seg:32});
    for(let j=-2;j<3;j++)k.box(0xa8672f,[.438,y,z+j*.18],[.02,.92-abs(j)*.13,.02],undefined,{cut:0});
    k.ring(0x3a4a5c,[.415,y,z],[.555,.05],[0,PI/2,0],{seg:36});k.rod(0xf6c453,[.48,y-.26,z],[.06,.18],[0,0,PI/2],{seg:8});k.box(0xf6c453,[.56,y-.2,z],[.05,.16,.05]);
   }
   k.box(0x6b4226,[.1,.12,0],[.8,.24,3.5]);for(const z of [-1.62,0,1.62])k.box(0x7f5030,[.1,.36,z],[.7,.34,.22],[0,0,0]);
  },(k,cats)=>{ // Crates of oranges, a lamp, and the cat who guards them.
   for(const [z,y] of [[-1.05,.36],[1.05,.36],[-1.05,1.06]]){
    for(let j=0;j<3;j++){k.box(j%2?0xd6a468:0xc8925a,[.36,y-.2+j*.21,z],[.07,.17,1.5]);for(const e of [-.735,.735])k.box(j%2?0xc8925a:0xb98048,[.02,y-.2+j*.21,z+e],[.68,.17,.05],undefined,{cut:0})}k.box(0x8a5a34,[.02,y-.05,z],[.62,.5,1.44]);for(const e of [-.7,.7])k.box(0xb98048,[.375,y,z+e],[.06,.66,.12]);
    for(let i=0;i<10;i++)k.ball([0xff9d2e,0xf58220,0xffb43d][i%3],[-.12+(i%2)*.32,y+.34+(i%3)*.05,z-.56+floor(i/2)*.28],.32,undefined,{seg:20,rows:14});
   }
   k.box(0x8a5a34,[.05,.36,1.05],[.62,.66,1.44]);k.box(0xe2b478,[.05,.73,1.05],[.8,.08,1.62]);k.lathe(0x098887,[.1,.77,.66],[[0,0],[.16,0],[.2,.2],[.1,.42],[.1,.56],[0,.56]],undefined,{seg:24});for(let j=0;j<9;j++){const a=j*2.4,l=.25+.3*(j%3);k.ball(j%2?0x5f9a3c:0x7fae3c,[.1+cos(a)*.13*l*2.2,1.42+.13*(2-j%3),.66+sin(a)*.13*l*2.2],[.13,.4,.07],[sin(a)*l,-a,-cos(a)*l],{seg:9,rows:7})}k.ball(0xff9d2e,[.22,1.42,.6],.15,undefined,{seg:12,rows:8});
   cats.sit(k,.08,.77,1.32,.62);
  }],
 2:[(k,cats)=>{ // The cat, cut in ice, on its plinth of packed snow.
   k.box(0xe4f2ff,[0,.2,0],[1,.42,1.9],undefined,{cut:.16});k.box(0x8cc4ee,[0,.56,0],[.8,.34,1.3],undefined,{cut:.08});cats.ice(k,.05,.72,0,1.25);
   for(const [z,h,w] of [[-1.5,1.9,.42],[-1.14,1.1,.34],[1.52,1.6,.4],[1.16,.86,.32]])k.stone(h>1.5?0xbfeaff:0x8fd0fa,[-.05,h*.42,z],[w,h,w],[.05*z,z*3,.08*z]);
   for(const z of [-1.5,1.45])k.ball(0xffffff,[.05,.06,z],[.9,.44,1.1],undefined,{seg:12,rows:7});
  },(k,cats)=>{ // A shelf of provisions half taken by the frost.
   for(const z of [-1.55,1.55])k.box(0x7a4a2c,[.02,1.05,z],[.5,2.1,.14]);for(const y of [.62,1.3,1.98]){k.box(0x99633c,[.05,y,0],[.62,.09,3.3]);k.box(0xffffff,[.12,y+.06,0],[.5,.05,3.2],undefined,{cut:.02});for(let i=0;i<7;i++)k.lathe(0xd8f3ff,[.33,y-.02,-1.42+i*.47+.1*sin(i*4+y)],[[0,-.2-.12*abs(sin(i*2.3+y))],[.05,-.02],[0,0]],undefined,{seg:6})}
   for(let i=0;i<4;i++){const z=-1.2+i*.72;k.lathe([0xd9402f,0x2f8f86,0xf6c453,0x3f5fb0][i],[.06,.7,z],[[0,0],[.2,0],[.22,.3],[.16,.38],[0,.38]],undefined,{seg:12});k.rod(0xfff0cc,[.06,1.12,z],[.2,.06],undefined,{seg:12})}
   for(let i=0;i<5;i++)k.ball([0xe8513d,0xf39a2b][i%2],[.06,1.5,-1.24+i*.3],.27,undefined,{seg:10,rows:7});k.box(0xd9402f,[.06,1.52,.9],[.4,.34,.9]);k.box(0xfff0cc,[.27,1.52,.9],[.02,.34,.16],undefined,{cut:0});
   k.box(0x8a5a34,[.02,.28,-.7],[.56,.5,1.2]);k.ball(0xffffff,[.02,.52,-.7],[.6,.2,1.2],undefined,{seg:12,rows:6});cats.sit(k,.1,.02,.75,.62);
  }],
 3:[(k,cats)=>{ // Two cabinets, each with a game running.
   for(const [z,a,b,q] of [[-.88,0xff5694,0x35eddc,0],[.88,0x35eddc,0xffd23f,1]]){
    k.box(0x2a2470,[-.08,1.05,z],[.62,2.1,1.42],undefined,{cut:.06});for(const e of [-.72,.72])k.box(a,[0,1.05,z+e],[.8,2.14,.07],undefined,{cut:.03});
    k.box(a,[.3,2,z],[.18,.3,1.3],undefined,{glow:1});k.box(0xfff6da,[.4,2,z],[.02,.12,.8],undefined,{glow:1,cut:0});
    k.box(0x0c1030,[.24,1.4,z],[.06,.86,1.2]);k.box(q?0x1f6f8a:0x3b2f8f,[.28,1.4,z],[.02,.72,1.04],undefined,{glow:1,cut:0});
    for(let i=0;i<11;i++)k.box([b,0xfff6da,a][i%3],[.3,1.13+(q?floor(i/4)*.17:.06*(i%5)*(i%3)),z-.42+(q?(i%4)*.27:i*.085)],[.02,q?.09:.07,q?.18:.07],undefined,{glow:1,cut:0});
    k.box(0x4a3fa6,[.28,.86,z],[.44,.14,1.3],[0,0,-.18]);k.rod(0x141033,[.36,.99,z-.32],[.03,.2],undefined,{seg:6});k.ball(0xff5694,[.38,1.12,z-.32],.13,undefined,{glow:1});for(let i=0;i<3;i++)k.rod([0xffd23f,0x35eddc,0xff5694][i],[.38,.93,z+.05+i*.19],[.065,.05],[0,0,-.18],{glow:1,seg:10});
    k.box(0x141033,[.25,.4,z],[.05,.5,.7]);for(const e of [-.14,.14])k.box(0xffd23f,[.29,.46,z+e],[.02,.16,.05],undefined,{glow:1,cut:0});
   }
  },(k,cats)=>{ // The claw machine. Guess the prizes.
   k.box(0xff5694,[0,.42,0],[.86,.84,2.6],undefined,{cut:.1});k.box(0x2a2470,[.44,.5,0],[.04,.4,1.9]);k.box(0xffd23f,[.47,.5,-.5],[.02,.2,.5],undefined,{glow:1,cut:0});k.ball(0x35eddc,[.5,.6,.5],.16,undefined,{glow:1});k.ball(0xffd23f,[.5,.6,.8],.16,undefined,{glow:1});
   k.box(0x35306e,[-.36,1.55,0],[.06,1.5,2.5]);for(const z of [-1.24,1.24])k.box(0xffd23f,[.34,1.55,z],[.1,1.5,.1]);k.box(0xffd23f,[0,2.3,0],[.9,.22,2.7],undefined,{cut:.06});for(let i=0;i<9;i++)k.ball(i%2?0xfff6da:0xff5694,[.47,2.3,-1.2+i*.3],.11,undefined,{glow:1,seg:8,rows:6});
   k.rod(0xd8dcf0,[.05,2.02,.35],[.025,.5],undefined,{seg:6});for(const a of [-.4,.4])k.box(0xd8dcf0,[.05,1.72,.35+a*.4],[.05,.3,.05],[a,0,0]);
   for(let i=0;i<8;i++)k.ball([0x35eddc,0xff5694,0xffd23f,0x8f7bff][i%4],[-.05+(i%2)*.24,.98,-1.02+i*.29],.36,undefined,{seg:10,rows:7});cats.sit(k,.06,1.02,-.72,.6);cats.gold(k,.06,1.02,.42,.52);
  }],
};
export function raceCellar(T,scene,{road,base,from,to,course,side,model,cats:raw,lampHex}){
 const t=tones[course],night=course===3,ink=new T.Color(),flat=new T.MeshBasicMaterial({vertexColors:true}),still=v=>()=>v;
 const pool=d=>.5+.62*(.5+.5*cos((d-from-6)*PI*2/12))**1.5,at=(d,u)=>road(d,side*u);
 const buf=()=>({pos:[],col:[],uv:[],idx:[]});
 const quad=(b,d,n,p,q,hex,shade,u0=0,u1=1,s=.25)=>{
  ink.set(hex);const i=b.pos.length/3;
  for(const [e,[u,y],v] of [[d,p,u0],[d,q,u1],[d+n,q,u1],[d+n,p,u0]]){const P=at(e,u),k=shade(e,y,u);b.pos.push(P.x,P.y+y,P.z);b.col.push(ink.r*k*t.warm[0],ink.g*k*t.warm[1],ink.b*k*t.warm[2]);b.uv.push((e-from)*s,v)}
  b.idx.push(i,i+1,i+2,i,i+2,i+3);
 };
 const mesh=(b,map)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map}));scene.add(m);return m};
 const walls=buf(),ground=buf(),trims=buf();
 // Light falls from the lamps: brightest near the crown, dark in the corners.
 const lit=(d,y)=>pool(d)*(.6+.46*min(1,y/4.4)),deep=(d,y,u)=>pool(d)*(.62+.2*min(1,y/spring))*(abs(u-mid)>3.5?.72:1);
 let run=0;const v=profile.map((p,i)=>run+=i?hypot(p[0]-profile[i-1][0],p[1]-profile[i-1][1])/4:0);
 for(let d=from;d<to;d++){
  const hole=alcove(d,from)&&d+1<=to;
  for(let j=0;j<profile.length-1;j++){
   const [p,q]=[profile[j],profile[j+1]],low=max(p[1],q[1])<=spring+.001&&(j<3||j>profile.length-5);
   if(low&&hole){const o=j<3?-.62:.62;quad(walls,d,1,[p[0]+o,p[1]],[q[0]+o,q[1]],t.back,deep,v[j],v[j+1]);continue}
   quad(walls,d,1,p,q,low?t.wall:t.vault,lit,v[j],v[j+1]);
  }
  if(hole)for(const [a,b] of [[near,near-.62],[far,far+.62]]){quad(trims,d,1,[a,spring],[b,spring],t.back,q=>pool(q)*.5);quad(trims,d,1,[a,.02],[b,.02],t.floor,q=>pool(q)*.72)}
  // Cheeks close the alcove at both ends.
  for(let j=0;j<8;j++)quad(ground,d,1,[near+j*.8375,.004],[near+(j+1)*.8375,.004],t.floor,(q,y,u)=>pool(q)*(.94-.3*(abs(u-mid)/rx)**4),j*.8375/4,(j+1)*.8375/4);
 }
 const ends=buf();for(let d=from;d<to;d+=6)for(const e of [d+1,d+5]){if(e>to)continue;for(const [a,b] of [[near,near-.62],[far,far+.62]]){ink.set(t.wall);const i=ends.pos.length/3;for(const [u,y,k] of [[a,0,.6],[b,0,.36],[b,spring,.42],[a,spring,.86]]){const P=at(e,u);ends.pos.push(P.x,P.y+y,P.z);ends.col.push(ink.r*k,ink.g*k,ink.b*k);ends.uv.push(abs(u-a)/4,y/4)}ends.idx.push(i,i+1,i+2,i,i+2,i+3)}}
 // Along the foot of the wall: a kerb, a drift of snow or a line of light.
 for(let d=from;d<to;d++)for(const [w,o] of [[near,1],[far,-1]]){
  if(course===2){const h=q=>.2+.12*sin(q*1.7+w)+.08*sin(q*3.1);const a=h(d),b=h(d+1);ink.set(0xe2f0ff);const i=trims.pos.length/3;for(const [e,u,y,k] of [[d,w-o*.05,a+.1,1],[d,w+o*.3,a*.55,.94],[d+1,w+o*.3,b*.55,.94],[d+1,w-o*.05,b+.1,1],[d,w+o*.62,.01,.74],[d+1,w+o*.62,.01,.74]]){const P=at(e,u);trims.pos.push(P.x,P.y+y,P.z);const g=k*(.55+.45*pool(e));trims.col.push(ink.r*g*.95,ink.g*g*.99,min(1,ink.b*g*1.06));trims.uv.push(0,0)}trims.idx.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+5,i+1,i+5,i+2)}
  else{quad(trims,d,1,[w+o*.14,0],[w+o*.14,.2],night?t.cap:t.stones[floor(d)%2],q=>night?1:pool(q)*.8);quad(trims,d,1,[w+o*.14,.2],[w-o*.02,.2],night?t.plinth:t.stones[floor(d)%2],q=>pool(q)*1.05)}
 }
 mesh(walls,masonry(T,course,'wall'));mesh(ends,masonry(T,course,'wall'));mesh(ground,masonry(T,course,'floor'));mesh(trims,null);

 // Instances face the driving line whichever wall they stand on.
 const o=new T.Object3D(),spread=(parts,spots,light=true)=>{for(const [geo,glows] of [[face(parts.solid,(x,y,z)=>.36*max(0,x)+.12*abs(z)),0],[parts.glow,1]]){if(!geo||!spots.length)continue;
  const m=new T.InstancedMesh(geo,flat,spots.length);spots.forEach(([d,u,y=0,turn],i)=>{const p=at(d,u),q=at(d,mid);o.position.set(p.x,p.y+y,p.z);o.rotation.y=turn===undefined?Math.atan2(-(q.z-p.z),q.x-p.x):p.yaw+turn;o.updateMatrix();m.setMatrixAt(i,o.matrix);const k=glows||!light?1:.5+.62*pool(d);m.setColorAt(i,ink.setRGB(k*t.warm[0],k*t.warm[1],k*t.warm[2]))});m.computeBoundingSphere();scene.add(m)}};
 // Arches: springers, wedge stones and a keystone, standing proud of the vault.
 const arch=model(k=>{
  const n=15;for(let j=0;j<n;j++){const a=PI*(j+.5)/n,key=j===7,x=-(rx-.02)*cos(a),y=spring+(ry-.02)*sin(a),r=Math.atan2(ry*cos(a),rx*sin(a));
   k.box(key?t.key:t.stones[j%2],[x,y,0],[.72,key?.62:.44,key?.86:.74],[0,0,r],{cut:.06})}
  for(const x of [-1,1]){k.box(t.cap,[x*(rx+.02),spring-.06,0],[.5,.2,.96],undefined,{cut:.05});for(let j=0;j<4;j++)k.box(t.stones[(j+1)%2],[x*(rx+.06),.3+j*.52,0],[.38,.5,.78],undefined,{cut:.05});k.box(t.cap,[x*(rx+.02),.1,0],[.52,.24,.98],undefined,{cut:.06})}
  if(night)for(let j=0;j<24;j++){const a=PI*(j+.5)/24;k.box(j%2?0xff5694:0x35eddc,[-(rx-.3)*cos(a),spring+(ry-.28)*sin(a),0],[.4,.07,.1],[0,0,Math.atan2(ry*cos(a),rx*sin(a))],{glow:1})}
  if(course===2)for(let j=0;j<13;j++){const a=PI*(j+2)/16,h=.35+.5*abs(sin(j*2.7));k.lathe(j%2?0xe8f8ff:0xaedffc,[-(rx-.12)*cos(a),spring+(ry-.06)*sin(a),(j%3-1)*.22],[[0,-h-.14],[.018,-h],[.05,-h*.5],[.1,-.1],[.13,0]],undefined,{seg:9})}
 });
 const stops=[];for(let d=from+6;d<to-1;d+=6)stops.push([d,mid,0,0]);
 spread(arch,stops);
 // The cat, seated, for the alcoves: true colours, carved in ice or cast in gold.
 const sit=recolour=>(k,x,y,z,s)=>{const hue=recolour,wrap=Object.fromEntries(Object.keys(k).map(n=>[n,(c,p,size,rot,opt)=>{const scale=q=>Array.isArray(q)?q.map(scale):q*s;const [px,py,pz]=p;k[n](hue?hue(c):c,[x+pz*s,y+py*s,z-px*s],scale(size),turned(rot),opt);return wrap}]));raw.roux(wrap)};
 const e1=new T.Euler(),q1=new T.Quaternion(),q2=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),PI/2),turned=(r=[0,0,0])=>{e1.set(...r);q1.setFromEuler(e1).premultiply(q2);e1.setFromQuaternion(q1);return [e1.x,e1.y,e1.z]};
 const tone=(dark,pale)=>c=>{ink.set(c);const l=.3*ink.r+.6*ink.g+.1*ink.b;return new T.Color(dark).lerp(new T.Color(pale),min(1,.25+l*1.3)).getHex()};
 const kinds={sit:sit(null),ice:sit(tone(0x2f7fc8,0xbfeaff)),gold:sit(tone(0xb87416,0xffe48a))};
 scenes[course].forEach((draw,i)=>{const parts=model(k=>draw(k,kinds)),spots=[];for(let b=0,d=from+3;d<to-2;d+=6,b++)for(const w of [0,1])if((b+w)%2===i)spots.push([d,w?far+.4:near-.4]);spread(parts,spots)});
 // A lintel and jambs finish each opening.
 const frame=model(k=>{k.box(t.cap,[0,spring+.1,0],[.3,.26,4.5],undefined,{cut:.06});for(const z of [-2.06,2.06])k.box(t.stones[0],[0,1.2,z],[.24,2.4,.26],undefined,{cut:.05});if(course===2)for(let i=0;i<9;i++)k.lathe(0xdff5ff,[.06,spring-.02,-1.8+i*.45],[[0,-.16-.26*abs(sin(i*3.1))],[.055,-.05],[.08,0],[0,.02]],undefined,{seg:6});if(night)k.box(0x35eddc,[.17,spring+.1,0],[.03,.07,4.2],undefined,{glow:1,cut:0})});
 {const spots=[];for(let d=from+3;d<to-2;d+=6)for(const w of [near,far])spots.push([d,w]);spread(frame,spots)}
 // Lamps with a cage and a soft cone of light, and what hangs between them.
 const lamp=model(k=>{k.rod(0x2c3448,[0,.62,0],[.03,1.1],undefined,{seg:6});k.lathe(night?0xff5694:0x263246,[0,-.2,0],[[.56,0],[.5,.06],[.34,.24],[.12,.34],[.08,.46]],undefined,{seg:30});k.ring(0xf6c453,[0,-.2,0],[.55,.03],[PI/2,0,0],{seg:36});k.ball(lampHex,[0,-.26,0],.4,undefined,{glow:1})});
 const lamps=[];for(let d=from+6;d<to-1;d+=12)lamps.push([d+3,mid,4.2]);
 spread(lamp,lamps,false);
 const cone=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:'attribute vec3 color;varying vec3 tint,n,w;void main(){tint=color;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec3 tint,n,w;void main(){float edge=abs(dot(normalize(n),normalize(w)));gl_FragColor=vec4(tint*edge*edge*2.4*smoothstep(3.,9.,-w.z),1.);}'}));
 {const p=[],c=[],m=[];ink.set(lampHex);for(const [d] of lamps)for(let i=0;i<20;i++){const a=PI*i/10,b=PI*(i+1)/10,A=at(d,mid),ring=(g,r,y)=>[A.x+r*cos(g),A.y+y,A.z+r*sin(g)];const tri=[[a,.5,4],[b,.5,4],[b,2.1,.1],[a,.5,4],[b,2.1,.1],[a,2.1,.1]];for(const [g,r,y] of tri){p.push(...ring(g,r,y));m.push(cos(g),.38,sin(g));const k=y>1?(night?.085:course===2?.05:.07):0;c.push(ink.r*k,ink.g*k,ink.b*k)}}
 cone.geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));cone.geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));cone.geometry.setAttribute('normal',new T.Float32BufferAttribute(m,3));scene.add(cone)}
 const swag=model(k=>{for(let i=0;i<13;i++){const f=i/12*2-1,x=f*2.7,y=4.05-.62*(1-f*f)+.0;
  if(course===1){const lemon=i%2===0,turn=i*.7; // A dried slice: rind, pith, flesh, segments.
   k.rod(lemon?0xf0a81e:0xe8741a,[x,y,0],[.21,.05],[PI/2,0,0],{seg:18});k.rod(0xffe9c0,[x,y,0],[.182,.058],[PI/2,0,0],{seg:18});k.rod(lemon?0xffd257:0xff9a35,[x,y,0],[.16,.066],[PI/2,0,0],{seg:18});
   for(let j=0;j<3;j++)k.box(0xffe9c0,[x,y,0],[.32,.014,.074],[0,0,turn+j*PI/3],{cut:0})}
  else if(course===2){k.rod([0xd9402f,0xfff6da,0x2f6fb0][i%3],[x,y-.06,0],[.235,.03],[PI/2,0,0],{seg:3,flat:true})}
  else {k.rod(0x2a2470,[x,y+.05,0],[.05,.12],undefined,{seg:8});k.ball([0xff5694,0x35eddc,0xffd23f][i%3],[x,y-.08,0],[.17,.2,.17],undefined,{glow:1,seg:14,rows:9})};
  if(i<12){const g=(i+1)/12*2-1,y2=4.05-.62*(1-g*g);k.box(0x3a3140,[(x+g*2.7)/2,(y+y2)/2+.06,0],[.46,.03,.03],[0,0,Math.atan2(y2-y,.45)],{cut:0})}}});
 {const spots=[];for(let d=from+15;d<to-1;d+=12)spots.push([d,mid,0,0]);spread(swag,spots,false)}
}

// The front, laid stone by stone. Open at the ground: nothing to drive over.
export function portal(T,{course,model,t}){
 const q=tones[course],night=course===3,g=new T.Group(),mat=new T.MeshLambertMaterial({vertexColors:true}),glow=new T.MeshBasicMaterial({vertexColors:true}),rise=5.9,peak=8.2,half=4.35;
 const add=draw=>{const p=model(draw);for(const [geo,m] of [[p.solid,mat],[p.glow,glow]])if(geo){const o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=m===mat;g.add(o)}};
 // Solid wall behind the cladding, with the vault's own opening.
 const s=new T.Shape(),hole=profile.map(([u,y])=>[u-mid,y]);s.moveTo(-half,0);s.lineTo(-half,rise);s.lineTo(0,peak);s.lineTo(half,rise);s.lineTo(half,0);for(const [x,y] of [...hole].reverse())s.lineTo(x*.99,y);
 const wall=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false}),new T.MeshLambertMaterial({color:course===2?0x6d3f29:q.stones[0]}));wall.castShadow=wall.receiveShadow=true;g.add(wall);
 const top=x=>peak-(peak-rise)*abs(x)/half,open=x=>abs(x)<rx+.34?spring+(ry+.34)*Math.sqrt(max(0,1-(x/(rx+.34))**2)):0;
 add(k=>{
  // Cladding follows the opening: planks for the chalet, courses of stone elsewhere.
  if(course===2)for(let i=0;i<15;i++){const x=-half+.29+i*.58,lo=max(open(x-.27),open(x+.27)),hi=min(top(x-.27),top(x+.27))-.1;if(hi-lo>.15)k.box([0x9a5f3a,0x8a5236,0xa86a42][i*7%3],[x,(lo+hi)/2,.56],[.55,hi-lo,.14],undefined,{cut:.04})}
  else for(let r=0;r<13;r++)for(let i=0;i<10;i++){const w=.94,h=.6,x=-half+.42+i*w-(r%2)*.47,y=.32+r*h,a=max(-half,x-w/2+.02),b=min(half,x+w/2-.02);if(b-a<.2)continue;const m=(a+b)/2,f=abs(m)-(b-a)/2;if(y-h/2<open(max(0,f)))continue;if(y+h/2>top(abs(m)+(b-a)/2)+.05)continue;k.box(night?[0x3b3288,0x332b78,0x443a94][(r*3+i)%3]:[0xf6d9a6,0xefcb92,0xfbe4b8][(r*3+i*2)%3],[m,y,.56],[b-a,h-.04,.14],undefined,{cut:.05})}
 });
 add(k=>{
  // The arch stands in front, each stone cut to its neighbour.
  const n=17;for(let j=0;j<n;j++){const a=PI*(j+.5)/n,key=j===8,X=rx+.28,Y=ry+.28;k.box(key?q.key:q.stones[j%2],[-X*cos(a),spring+Y*sin(a),key?.5:.44],[PI*(X+Y)/2/n+.02,key?.92:.66,key?1.16:1.02],[0,0,Math.atan2(Y*cos(a),X*sin(a))],{cut:.06})}
  for(const x of [-1,1]){for(let j=0;j<4;j++)k.box(q.stones[(j+1)%2],[x*(rx+.28),.42+j*.52,.44],[.66,.5,1.02],undefined,{cut:.06});k.box(q.cap,[x*(rx+.28),spring-.02,.46],[.8,.2,1.16],undefined,{cut:.05});k.box(q.cap,[x*(rx+.28),.12,.46],[.86,.28,1.2],undefined,{cut:.07})}
  // Rafters under the eaves, and what the weather left on the roof.
  const L=hypot(half+.7,peak-rise+.37),a=Math.atan2(peak-rise,half);
  for(const x of [-1,1]){k.box(t.trim,[x*(half+.55)/2,(peak+rise)/2+.02,.62],[L,.34,.6],[0,0,-x*a],{cut:.06});k.box(t.roof,[x*(half+.55)/2,(peak+rise)/2+.3,.3],[L+.1,.3,1.5],[0,0,-x*a],{cut:.1});
   if(course===2)for(let i=0;i<9;i++){const f=(i+.6)/9*(half+.5);k.lathe(0xe4f6ff,[x*f,top(f)-.02,.98],[[0,-.3-.4*abs(sin(i*2.9+x))],[.06,-.12],[.1,0],[0,.02]],undefined,{seg:7})}}
  k.ball(q.key,[0,peak+.62,.4],.5);
  // A lantern on each side.
  for(const x of [-1,1]){k.box(0x2c3448,[x*3.98,3.5,.95],[.1,.1,.7]);k.box(0x2c3448,[x*3.98,3.42,1.22],[.06,.14,.06],undefined,{cut:0});k.box(0x2c3448,[x*3.98,3.34,1.22],[.4,.08,.4]);k.box(t.lamp,[x*3.98,3.08,1.22],[.28,.44,.28],undefined,{glow:1,cut:.02});k.box(0x2c3448,[x*3.98,2.82,1.22],[.38,.08,.38]);for(const e of [-1,1])for(const f of [-1,1])k.box(0x2c3448,[x*3.98+e*.15,3.08,1.22+f*.15],[.04,.46,.04],undefined,{cut:0})}
 });
 return g;
}
