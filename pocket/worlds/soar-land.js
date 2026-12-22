// The Saffron Isles: cliffs, turf, cloud, houses and mills. Every shape is one
// continuous skin, painted per vertex, so an islet stays a handful of draws.
import {sheet,steps,ease,weld} from './swim-life.js';
import {modeller} from './kit.js';
const {sin,cos,PI,max,min,abs,sqrt,exp}=Math;
// Weathering, glued to the ground: wide stains, then the bedding of the rock.
export function weathered(mat,power=.3){
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vM;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 o=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   o=instanceMatrix*o;
  #endif
  vM=o.xyz;}`);
  s.fragmentShader=`varying vec3 vM;
float mh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1.,0.)),f.x),mix(mh(i+vec2(0.,1.)),mh(i+1.),f.x),f.y);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 u=vec2(vM.x+vM.z*.83,vM.y+.31*(vM.x-vM.z));float fine=1.-smoothstep(.2,1.4,fwidth(u.x)+fwidth(u.y));
  float b=(mn(u*vec2(.21,.34))-.5)*.6+(mn(u*vec2(.8,1.7))-.5)*.4+(mn(u*vec2(2.7,4.6))-.5)*.34*fine;
  diffuseColor.rgb*=1.+b*${power.toFixed(2)};}`);
 };
 mat.customProgramCacheKey=()=>'isle'+power;return mat;
}
const warp=(a,k)=>.5*sin(a*3+k)+.3*sin(a*5+2.1*k)+.2*sin(a*8+4*k);
const ink=T=>{const a=new T.Color(),b=new T.Color();return (x,y,k)=>a.set(x).lerp(b.set(y),k)};
// The wall of an islet: worn columns, warm beds, a band of sandstone on top.
export function cliff(T,seed,columns=15){
 const mix=ink(T),tone=new T.Color();
 const rib=a=>abs(sin(a*columns/2+.5*sin(a*2+seed)))**.62;
 return sheet(T,(u,a)=>{
  const band=ease(u,.76,.79)*(1-ease(u,.96,1)),r=.5*(.955+.12*(1-u)**2.6+.075*(rib(a)-.7)*(1-.86*ease(u,.74,.79))+.028*warp(a,seed)*(1-u*.4)+.02*band-.014*ease(u,.42,.45)+.012*sin(u*9+a*2+seed));
  return [r*sin(a),u-.5,r*cos(a)];
 },[0,.05,.13,.24,.36,.42,.455,.58,.7,.755,.79,.86,.93,.97,1],steps(0,2*PI,columns*5),{color:(u,a)=>{
  const w=u+.018*sin(a*3+seed)+.01*sin(a*7),g=rib(a);
  tone.copy(mix(0x9e5337,0xc9774c,ease(w,.06,.4)));if(w>.44)tone.lerp(mix(0xb8643f,0xdb8a59,ease(w,.44,.72)),.85);
  if(w>.775)tone.copy(mix(0xf2a765,0xffcb8c,ease(w,.78,.94)));
  return tone.multiplyScalar((w>.775?.93+.07*g:.7+.34*ease(g,.12,.7))*(1-.2*(1-ease(u,0,.12)))*(1+.05*sin(w*52)));
 }});
}
// A single column. `dome` rounds its head, or leaves it flat under the turf.
export function crag(T,seed,dome=.24){
 return sheet(T,(u,a)=>{
  const top=u<1-dome?1:sqrt(max(0,1-((u-1+dome)/dome)**2)),r=.5*top*(1.05-.17*u+.09*(1-u)**3)*(1+.075*warp(a,seed)+.045*sin(a*9+seed+u*2)*(1-u*.5)+.02*sin(u*15+a*2));
  return [r*sin(a),u-.5,r*cos(a)];
 },[0,.08,.2,.36,.52,.68,1-dome,1-dome*.62,1-dome*.32,1-dome*.12,1-dome*.03,1],steps(0,2*PI,20),{color:(u,a)=>{
  const k=(.74+.3*ease(u,0,.3))*(1+.07*sin(u*24+1.6*sin(a*2+seed)))*(1+.08*sin(a*9+seed+u*2))*(1+.12*ease(u,.7,1));return [k,k*(.99+.02*u),k*.99];
 }});
}
// Turf laid over a flat head: it swells, rolls over the edge and hangs in tongues.
export function turf(T,seed,seg=30){
 return sheet(T,(u,a)=>{
  const w=1+.03*warp(a,seed),hem=.5+.5*sin(a*9+2*sin(a*2+seed)),e=min(1,u/.68),f=ease(u,.68,1);
  if(u<=.68)return [.49*w*e*sin(a),.5-.1*e**4,.49*w*e*cos(a)];
  const t=(u-.68)/.32,r=.49*w*(1+.055*sin(PI*min(1,t*1.15))-.03*t);return [r*sin(a),.4-(.38+.5*hem)*t**1.25,r*cos(a)];
 },[0,.24,.46,.62,.68,.74,.82,.92,1],steps(0,2*PI,seg),{color:(u,a)=>{const k=u<.68?.97+.06*sin(a*3+u*9+seed):1-.42*ease(u,.7,1);return [k*(u<.68?1.02:.9),k,k*.92]}});
}
// A cumulus: lobes along an axis, melted together, flat and shaded underneath.
export function cloud(T,seed){
 const f=k=>{const x=sin(seed*91.7+k*37.3)*4375.5;return x-Math.floor(x)},lobes=[];
 // A long low bank first, then the heads that boil up out of it.
 for(let i=0;i<7;i++){const t=i/6,R=.085+.075*sin(PI*(.1+.8*t))+.02*f(i),X=(t-.5)*.86;lobes.push([Math.sign(X)*min(abs(X),.486-R),0,(f(i+20)-.5)*.1,R])}
 for(let i=0;i<5;i++){const t=(i+.5)/5,R=.09+.07*f(i+40);lobes.push([(t-.5)*.66+.05*(f(i+60)-.5),.035+.055*f(i+50)*sin(PI*t),(f(i+30)-.5)*.13,R])}
 const at=(u,a)=>{const x=(u-.5)*.985,dy=cos(a),dz=sin(a);let sum=0;
  for(const [X,Y,Z,R] of lobes){const h=R*R-(x-X)*(x-X);if(h<=0)continue;const b=Y*dy+Z*dz,q=b*b-Y*Y-Z*Z+h;if(q<=0)continue;const t=b+sqrt(q);if(t>0)sum+=t**13}
  const r=(sum+(.05*sqrt(max(0,1-(2*u-1)**2)))**13)**(1/13)*(u>0&&u<1?1:0);return [x,r*dy*(dy<0?.62:1.5),r*dz*1.5]};
 return sheet(T,at,[0,.012,.035,...steps(.06,.94,38),.965,.988,1],steps(0,2*PI,26),{color:(u,a,p,n)=>{const k=ease(n[1],-.75,.55);return [.8+.22*k,.83+.19*k,.93+.09*k]}});
}
// Water that leaves the turf, bends and falls clear of the wall.
export const cascade=T=>{
 const us=steps(-1,1,16),vs=[0,.03,.06,.1,.15,.22,.32,.45,.6,.75,.88,1],g=sheet(T,(u,v)=>[u*(.5-.06*sin(v*9)*v)+.02*sin(v*14+u*2),v<.1?.5-.02*v*v*100:.48-(v-.1)/.9*.98,-.55+1.05*min(1,v/.1)*.55+.5*max(0,v-.08)**.6+.05*cos(u*7+v*3)-.12*u*u],us,vs,{up:[0,0,1]});
 g.setAttribute('uv',new T.Float32BufferAttribute(us.flatMap(u=>vs.flatMap(v=>[u*.5+.5,v])),2));return g};
export const cascadeMaterial=(T,uniforms)=>new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,
 vertexShader:'varying vec2 p;varying vec3 r;void main(){p=uv;vec4 q=modelMatrix*vec4(position,1.);r=q.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:`varying vec2 p;varying vec3 r;uniform float t,dusk;
  float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){
   float fall=pow(p.y,.72),rim=n(vec2(p.y*3.2-t*.8,p.x*2.)),a=n(vec2(p.x*11.,fall*5.-t*1.9)),b=n(vec2(p.x*27.+3.,fall*8.-t*2.7)),edge=abs(p.x*2.-1.);
   vec3 col=mix(vec3(.16,.62,.78),vec3(.62,.93,.98),smoothstep(.25,.8,a*.6+b*.4));
   col=mix(col,vec3(1.),smoothstep(.5,.78,b*.55+a*.45)*.8+.5*smoothstep(.72,1.,p.y)+.35*smoothstep(.6,1.,edge));
   vec3 haze=mix(vec3(1.,.86,.64),vec3(1.,.42,.27),dusk);col=mix(col,col*vec3(.62,.45,.62)+vec3(.05,.01,.03),dusk);
   col=mix(col,haze,1.-exp(-.00001444*dot(r,r)));
   gl_FragColor=vec4(col,1.-smoothstep(.76+.1*rim,.95,edge)*(.35+.65*smoothstep(.0,.2,p.y)));
   #include <colorspace_fragment>
  }`});
const unit=(T,draw,k=1,extra)=>{const {solid,glow}=modeller(T)(draw),w=weld(T).add(solid,null);if(glow)w.add(glow,null);extra?.(w);const g=w.done();g.scale(k,k,k);return g};
// A cottage with its gable closed, eaves, chimney, framed panes and shutters.
// Modelled five metres wide, then stored one metre wide.
export function cottage(T,shutter=0x2f7f86){
 const wall=0xfff0cf,tile=0xc9442e,trim=0xffffff,no={cut:0};
 return unit(T,k=>{
  k.box(0xc9925f,[0,.18,0],[5.2,.5,4.2]);
  for(const i of [-1,1]){
   const a=.58,L=3.35,c=[i*1.3,4.4];
   k.box(tile,[c[0],c[1],0],[L,.26,4.9],[0,0,-i*a],{cut:.06});
   for(let j=0;j<5;j++){const s=(j-2)*.62+.1;k.box(j%2?0xd9573c:0xb93a28,[c[0]+i*s*cos(a)+i*.15*sin(a),c[1]-s*sin(a)+.15*cos(a),0],[.36,.09,4.86],[0,0,-i*(a+.12)],no)}
   k.box(0xfff6e0,[c[0],c[1]-.14,2.36],[L-.1,.26,.12],[0,0,-i*a],no);
   // Panes stay where the evening lights expect them.
   k.box(trim,[i*1.35,2,2.02],[1.2,1.6,.14],[0,0,0],no).box(0x274567,[i*1.35,2,2.06],[.92,1.3,.12],[0,0,0],no).box(trim,[i*1.35,2,2.2],[.09,1.3,.08],[0,0,0],no).box(trim,[i*1.35,2.1,2.2],[.92,.09,.08],[0,0,0],no).box(0xc9925f,[i*1.35,1.14,2.14],[1.4,.16,.36],[0,0,0],no);
   for(const j of [-1,1])k.box(shutter,[i*1.35+j*.8,2,2.05],[.36,1.6,.12],[0,0,0],no);
   for(const j of [-.4,0,.4])k.ball(j?0xff6f61:0xffd35c,[i*1.35+j,1.32,2.22],[.32,.28,.26],[0,0,0],{seg:7,rows:5});
  }
  k.box(trim,[0,1.45,2.02],[1.34,2.7,.16],[0,0,0],no).box(0xad5739,[0,1.35,2.08],[1.04,2.4,.14],[0,0,0],no).box(0x8a4028,[0,1.35,2.17],[.06,2.3,.04],[0,0,0],no).ball(0xffc75b,[.34,1.3,2.18],.14,[0,0,0],{seg:7,rows:5}).box(0xc9925f,[0,.12,2.45],[1.7,.3,.9]);
  k.rod(trim,[0,4,2.02],[.42,.14],[PI/2,0,0],{seg:16}).rod(0x274567,[0,4,2.1],[.3,.1],[PI/2,0,0],{seg:16});
  k.box(0xd98657,[1.35,5.3,-.9],[.66,1.7,.7]).box(0xfff0cf,[1.35,6.1,-.9],[.86,.2,.9]).rod(0x9e5337,[1.35,6.35,-.9],[.2,.4],[0,0,0],{seg:10});
 },.2,w=>{const s=new T.Shape([[-2.5,.1],[2.5,.1],[2.5,3.55],[0,5.15],[-2.5,3.55]].map(q=>new T.Vector2(...q)));w.add(new T.ExtrudeGeometry(s,{depth:4,bevelEnabled:false}),wall,[0,0,-2])});
}
export const windmill=T=>unit(T,k=>{
 const c=0xfff0cf;
 k.lathe(0xc9925f,[0,-.6,0],[[3.95,0],[3.9,1.2],[3.62,1.35]],[0,0,0],{seg:36}).lathe(c,[0,.7,0],[[3.55,0],[3.3,2.6],[3.05,5.4],[2.82,8.6],[2.78,9.4]],[0,0,0],{seg:36});
 k.lathe(0xad5739,[0,3.5,0],[[3.2,-.1],[4.25,0],[4.3,.22],[3.2,.24]],[0,0,0],{seg:36}).ring(0xad5739,[0,4.55,0],[4.15,.07],[PI/2,0,0],{seg:40});
 for(let i=0;i<14;i++){const a=i*PI/7;k.box(0xad5739,[4.12*sin(a),4.1,4.12*cos(a)],[.12,.9,.12],[0,a,0],{cut:0});if(i%2)k.box(0x8a4028,[3.7*sin(a),3.1,3.7*cos(a)],[.16,.16,1.2],[.6,a,0],{cut:0})}
 k.lathe(0xb93a28,[0,9.7,0],[[2.7,-.1],[3.95,-.35],[4,-.12],[3.2,.55],[2.35,1.7],[1.35,3.3],[.35,4.7],[0,4.95]],[0,0,0],{seg:36});for(const [r,y] of [[3.3,10.2],[2.5,11.25],[1.65,12.55]])k.ring(0xd9573c,[0,y,0],[r,.08],[PI/2,0,0],{seg:36});k.ball(0xffb21c,[0,14.8,0],[.55,.7,.55]);
 k.rod(0x8a4028,[0,9,2.6],[.42,2.4],[PI/2,0,0],{seg:16});
 k.box(0xffffff,[0,1.5,3.45],[2,3.2,.5],[-.09,0,0]).box(0xad5739,[0,1.4,3.66],[1.5,2.7,.3],[-.09,0,0]).ball(0xffc75b,[.45,1.4,3.84],.18);
 for(const [y,a] of [[6.3,.75],[6.3,-.75],[6.6,0],[2.2,1.4],[2.2,-1.4]]){const r=3.33-y*.075;k.box(0xffffff,[r*sin(a),y,r*cos(a)],[1.05,1.5,.3],[0,a,0],{cut:.05}).box(0x274567,[(r+.1)*sin(a),y,(r+.1)*cos(a)],[.72,1.15,.26],[0,a,0],{cut:.03}).box(0xffffff,[(r+.2)*sin(a),y,(r+.2)*cos(a)],[.08,1.15,.14],[0,a,0],{cut:0})}
});
// One arm: a spar, a lattice and a stretch of canvas laced to it.
export const vane=T=>unit(T,k=>{
 k.box(0x8a4028,[4.1,0,0],[8.2,.34,.34]);
 for(const y of [-.76,.76])k.box(0xad5739,[5,y,.1],[6.1,.12,.12],[0,0,0],{cut:0});
 for(let i=0;i<8;i++)k.box(0xad5739,[2+i*.86,0,.1],[.12,1.6,.12],[0,0,0],{cut:0});
 for(let i=0;i<7;i++)k.box(i===6?0xd9573c:0xfff3d8,[2.43+i*.86,0,.02],[.78,1.44,.08],[0,0,0],{cut:0});
});
// The lighthouse at the fork, gallery, dome and two signals hung from a yard.
export const lighthouse=T=>unit(T,k=>{
 const r=y=>7.45-.058*y,band=(col,a,b,o=0)=>k.lathe(col,[0,0,0],steps(a,b,5).map(y=>[r(y)+o,y]),[0,0,0],{seg:56});
 k.lathe(0xb36a48,[0,-1.6,0],[[9.6,0],[9.3,1.5],[8.9,2.1],[8.2,2.5],[7,2.6]],[0,0,0],{seg:44}).lathe(0x203653,[0,.7,0],[[7.9,0],[8.05,.2],[8,.9],[7.6,1.1],[7,1.1]],[0,0,0],{seg:56});
 band(0xffefca,1.4,28.6);band(0xc9442e,5.6,10.6,.1);band(0xc9442e,17.6,22.6,.1);for(const y of [5.6,10.6,17.6,22.6])k.ring(0xffd9a0,[0,y,0],[r(y)+.1,.12],[PI/2,0,0],{seg:56});
 k.lathe(0x203653,[0,28.2,0],[[5.7,0],[7.6,.5],[8,.8],[8,1.2],[4,1.25]],[0,0,0],{seg:56}).lathe(0xffc95a,[0,29.3,0],[[4.2,0],[4.2,5.6]],[0,0,0],{seg:40,glow:1}).ball(0xfff6cf,[0,32,0],[4.6,4.4,4.6],[0,0,0],{glow:1});
 for(let i=0;i<14;i++){const a=i*PI/7;k.box(0x203653,[4.35*sin(a),32.1,4.35*cos(a)],[.26,5.8,.3],[0,a,0],{cut:.05}).box(0x203653,[7.6*sin(a),30.1,7.6*cos(a)],[.16,1.7,.16],[0,a,0],{cut:0})}
 k.ring(0x203653,[0,31,0],[7.6,.11],[PI/2,0,0],{seg:56}).ring(0x203653,[0,30.2,0],[7.6,.06],[PI/2,0,0],{seg:56}).ring(0x203653,[0,32,0],[4.4,.12],[PI/2,0,0],{seg:44});
 k.lathe(0xc9442e,[0,34.8,0],[[4,-.1],[5.9,-.3],[6,.05],[5.2,1.2],[3.9,2.6],[2.3,3.8],[.8,4.5],[0,4.6]],[0,0,0],{seg:48}).ring(0xffd9a0,[0,34.7,0],[5.9,.14],[PI/2,0,0],{seg:52}).ball(0xffb21c,[0,39.9,0],1.3).rod(0x203653,[0,41.4,0],[.09,2.6]);
 for(const [y,a] of [[3.6,0],[14,0],[25,0],[14,1.5],[25,1.5],[14,-1.5],[25,-1.5],[14,PI],[25,PI]]){const q=r(y)-.12,h=y<5?4.2:2.9;k.box(0xffffff,[q*sin(a),y,q*cos(a)],[2,h,.7],[0,a,0]).box(0x203653,[(q+.2)*sin(a),y,(q+.2)*cos(a)],[1.35,h-.6,.6],[0,a,0]).box(0xffffff,[(q+.42)*sin(a),y,(q+.42)*cos(a)],[.12,h-.6,.3],[0,a,0],{cut:0}).box(0xad5739,[(q+.3)*sin(a),y-h/2-.1,(q+.3)*cos(a)],[2.5,.28,1],[0,a,0])}
 for(const s of [-1,1]){const col=s<0?0xffb21c:0x42ebdf,X=x=>s*x;
  k.rod(0x8a4028,[X(13.6),24.4,0],[.3,17],[0,0,PI/2]).ball(0xffb21c,[X(22.2),24.4,0],.9).tube(0xffe2ab,[0,0,0],[[X(6.6),29.6,0],[X(14),26.6,0],[X(21.6),24.6,0]],.1);
  for(const j of [-1,1])k.box(0x203653,[X(17),15+3*j,-.2],[10.5,2.6,1.1],[0,0,-s*j*.74],{cut:.3}).box(col,[X(17),15+3*j,.3],[9.9,1.9,1.1],[0,0,-s*j*.74],{cut:.3});
  k.tube(0xffe2ab,[0,0,0],[[X(13.9),21,0],[X(13.9),24.4,0]],.1).tube(0xffe2ab,[0,0,0],[[X(20.6),15.6,0],[X(20.6),24.4,0]],.1);
 }
});
export const buoy=(T,c)=>unit(T,k=>{
 k.lathe(0x203653,[0,-.7,0],[[1.1,0],[1.5,.25],[1.62,.6],[1.6,.85],[1.42,1.02],[1.2,1.05]],[0,0,0],{seg:40});
 k.lathe(c,[0,.3,0],[[1.4,0],[1.38,.1],[1.24,.5],[1.18,.72]],[0,0,0],{seg:40}).lathe(0xfff3d8,[0,.98,0],[[1.2,-.04],[1.25,0],[1.19,.52],[1.12,.56]],[0,0,0],{seg:40}).lathe(c,[0,1.5,0],[[1.12,0],[1,.56],[.88,.78],[.6,.92],[.3,.96],[0,.96]],[0,0,0],{seg:40});
 k.rod(0x203653,[0,2.65,0],[.26,.5,.2],[0,0,0],{seg:18}).ball(0xffe08a,[0,3.05,0],[.52,.6,.52],[0,0,0],{glow:1}).lathe(0x203653,[0,3.22,0],[[.34,0],[.36,.06],[.2,.2],[0,.24]],[0,0,0],{seg:18});
});
// The quay: planks, piles, a rail of lamps and the bunting over the wedding.
export const quayside=T=>unit(T,k=>{
 for(let i=0;i<7;i++)k.box([0xad5739,0xb96445,0xa24f33][i%3],[0,1.5,.2-i*2.3],[65,.7,2.22],[0,0,0],{cut:.1});
 k.box(0x8a4028,[0,.7,1.1],[65.4,1.3,.5]);
 for(let i=0;i<=12;i++){const x=(i-6)*5.3;k.rod(0x7a3a28,[x,-.4,1.5],[.55,4.6]).rod(0xffefca,[x,2,1.5],[.6,.35]).ball(0x203653,[x,2.2,1.5],[1.05,.5,1.05])}
 for(const s of [-1,1])k.rod(0x8a4028,[s*25.4,6.4,0],[.24,10]).ball(0xffb21c,[s*25.4,11.6,0],.8).box(0x8a4028,[s*25.4,2.1,0],[1.2,.8,1.2]);
 k.tube(0xfff3d8,[0,0,0],steps(-25.4,25.4,16).map(x=>[x,9.42+.0021*x*x*(1+.02*sin(x)),0]),.07,[0,0,0],{seg:6,long:60});
},1,w=>w.add(bunting(T,25,x=>9.42+.0021*x*x,2,1.5,2.1,0),null));
// Paper pennants on a line, a little curled, finished on both faces.
export function bunting(T,count,line,pitch,width,drop,z){
 const pos=[],nor=[],col=[],idx=[],c=new T.Color(),tones=[0xc9442e,0xffb21c,0x35b7c4,0xfffdf0];
 for(let i=0;i<count;i++){const x=(i-(count-1)/2)*pitch,y=line(x),y1=line(x-width/2),y2=line(x+width/2),b=.22*sin(i*2.3);
  for(const s of [1,-1]){const o=pos.length/3;for(const [X,Y,Z,k] of [[-width/2,y1,0,.86],[0,y,.04,.94],[width/2,y2,0,1],[-width/4,(y1+y)/2-drop/2,b*.5,.92],[width/4,(y2+y)/2-drop/2,b*.5,1.02],[0,y-drop,b,1.05]]){pos.push(x+X,Y,z+Z+s*.012);nor.push(.12*sin(i),0,s);c.set(tones[i%4]).multiplyScalar(k);col.push(c.r,c.g,c.b)}
   const f=[[0,3,1],[1,3,4],[1,4,2],[3,5,4]];for(const t of f)idx.push(...(s>0?t:[t[0],t[2],t[1]]).map(q=>o+q))}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g;
}
// The pass: a meadow above the sea, then a wall of columns that hides the bank
// of cloud. `level` gives the height of the grass, for the trees.
export const level=(x,z)=>15.1+.45*sin(x*.13+z*.07)+.35*sin(z*.19+1)+.3*sin(x*.31-z*.05)-2.2*ease(-x,44,57);
export function ridge(T,z0,z1){
 const mix=ink(T),tone=new T.Color(),col=z=>abs(sin(z*.42+.8*sin(z*.13)))**.6,ends=z=>1-(1-min(1,min(z0-z,z-z1)/8))**3;
 const cut=[[-59,-4],[-58,2],[-56.6,8],[-55.4,12],[-54,14.4],...steps(-51,-10,15).map(x=>[x,null]),[-8.6,null],[-7.8,17.4],[-7.4,22],[-7,27],[-6.6,31],[-5.8,34],[-4,35.9],[-1,36.8],[2,36.6],[4.6,34.6],[6.4,30],[7,22],[7.4,10],[8,-4]],n=cut.length-1;
 const at=(z,v)=>{const f=max(0,min(n-1e-6,v*n)),i=Math.floor(f),t=f-i,a=cut[i],b=cut[i+1],x=a[0]+(b[0]-a[0])*t,H=q=>q[1]===null?level(q[0],z):q[1],y=H(a)+(H(b)-H(a))*t;
  const wall=ease(x,-9,-7.6)*(1-ease(y,30,37)),left=1-ease(x,-56,-50),top=ease(y,28,35);
  return [x-wall*1.7*(col(z)-.6)*(x<0?1:-1)-left*(2.4*sin(z*.11)+1.2*(col(z+9)-.6))+1.1*sin(z*.05)*ease(x,-10,-7),-4+(y+4+top*(1.5*sin(z*.17)+.9*sin(z*.41+1)))*ends(z),z]};
 return sheet(T,at,steps(z1,z0,132).map(z=>z),steps(0,1,n*2),{up:[0,1,0],color:(z,v,p,m)=>{
  const [x,y]=p,g=ease(m[1],.5,.74),w=y+.7*sin(z*.2)+.3*sin(z*.7);
  tone.copy(mix(0x9e5337,0xd98657,.5+.5*sin(w*.62)));if(w>26)tone.lerp(mix(0xffbc75,0xffcb8c,.5+.5*sin(w)),ease(w,26,28)*(1-ease(w,31.5,32.5)));
  tone.multiplyScalar(.74+.3*col(x<-20?z+9:z));
  const meadow=mix(0x7fae38,0xa3c24c,.5+.5*sin(x*.21+1.3*sin(z*.09))*sin(z*.13+x*.05));return tone.lerp(meadow.multiplyScalar(.93+.07*sin(x*.9+z*.6)),g);
 }});
}
// A far range: three summits sharing one flank, snow where it is high enough.
export function range(T,seed){
 const tops=[[0,0,1,.5],[.17*cos(seed),.12*sin(seed),.72,.36],[-.2*cos(seed+.6),.1,.58,.33]],tone=new T.Color();
 const H=(x,z)=>{let k=0;const a=Math.atan2(z,x),crease=.055*sin(a*5+seed)+.035*sin(a*9+2*seed)+.02*sin(x*40+seed);for(const [X,Z,h,w] of tops){const d=Math.hypot(x-X,z-Z)/(w*(1+crease*1.6));const e=Math.sqrt(d*d+.11)-.332;k+=max(0,h*(1-e)*1.12||0)**5}return k**.2};
 return sheet(T,(u,a)=>{const R=.5*u*(1+.09*warp(a,seed)),x=R*cos(a),z=R*sin(a),y=u<1?H(x,z)*(1-.02*sin(u*30+a*3)):-.02;return [x,y-.5,z]},[0,.05,.11,.18,.26,.35,.45,.56,.68,.82,1],steps(0,2*PI,40),{up:[0,1,0],color:(u,a,p)=>{const y=p[1]+.5+.05*sin(a*7+seed)+.03*sin(a*13);tone.setRGB(1,1,1).multiplyScalar(.86+.2*ease(y,0,.6));return tone.lerp(new T.Color(1.55,1.3,1.18),ease(y,.6,.68))}});
}
// The hill the singing cave runs through: shell and both faces are one rock.
export const crest=(x,d)=>25.4+1.1*sin(d*.11)+.7*sin(d*.23+x*.2)+.5*sin(x*.4)-5.5*ease(abs(x),18,30);
export function grotto(T,a0,a1,middle,vault){
 const mix=ink(T),tone=new T.Color(),col=q=>abs(sin(q*.42+.8*sin(q*.17)))**.6;
 const out=(d,a)=>{const c=cos(a),w=abs(c)**.42,steep=ease(abs(c),.55,.95),x=Math.sign(c)*w*(31.5+1.6*sin(d*.13+(c>0?2:0))+2.2*(col(d+(c>0?5:0))-.6)*steep);return [middle(d)+x,-3+(crest(x,d)+3)*max(0,sin(a))**.36,-d]};
 const paint=(u,v,p,n)=>{const y=p[1]+.8*sin(p[2]*.17+p[0]*.2),g=ease(n[1],.55,.78);tone.copy(mix(0x9e5337,0xd98657,.5+.5*sin(y*.7)));if(y>16)tone.lerp(mix(0xf2a765,0xffcb8c,.5+.5*sin(y*1.3)),ease(y,16,17.6));tone.multiplyScalar(.76+.3*col(p[2]*-1+p[0]*.9));return tone.lerp(mix(0x7fae38,0xa3c24c,.5+.5*sin(p[0]*.3+p[2]*.21)),g)};
 // The faces are bare rock: turf only lies on top.
 const face=(u,v,p)=>paint(u,v,p,[0,0,1]);
 const w=weld(T).add(sheet(T,out,steps(a0,a1,70),steps(.0,PI,64),{color:paint}),null),as=steps(0,PI,120);
 for(const [d,front] of [[a0,1],[a1,-1]])w.add(sheet(T,(t,a)=>{const i=vault(d,a),o=out(d,a),k=t,x=i[0]+(o[0]-i[0])*k,y=i[1]+(o[1]-i[1])*k,bulge=sin(PI*min(1,t*1.02))**.7;return [x,y,-d+front*bulge*(2.1+1.1*sin(x*.62+1.1*sin(x*.21)+y*.05)+.4*sin(y*.7+x*.2)-.7*ease(y,14,18))]},[0,.06,.12,.18,.24,.3,.36,.42,.48,.54,.6,.66,.72,.78,.84,.9,.95,.98,1],as,{up:[0,0,front],color:face}),null);
 return w.done();
}
// A cut crystal: six planes, a slanted head, light gathered at the tip.
export function shard(T,color,seed=0){
 const pos=[],nor=[],col=[],c=new T.Color(color),v=new T.Vector3(),w=new T.Vector3(),n=new T.Vector3(),pt=(i,y,r)=>[r*sin(i*PI/3),y,r*cos(i*PI/3)],face=(...q)=>{v.set(...q[1]).sub(w.set(...q[0]));n.set(...q[2]).sub(w);n.crossVectors(v,n).normalize();const k=.5+.5*max(0,n.x*-.45+n.y*.55+n.z*.7)+.12*sin(seed+n.x*9+n.z*5);
  for(const p of q){pos.push(...p);nor.push(n.x,n.y,n.z);const e=ease(p[1],-.55,.5),h=.35*ease(p[1],.1,.5);col.push(...[c.r,c.g,c.b].map(x=>min(1.1,(x*(1-h*.6)+h*.6)*k*(.22+1.05*e))))}};
 const tip=[.09*sin(seed),.5,.05*cos(seed)];
 for(let i=0;i<6;i++){const a=pt(i,-.5,.36),b=pt(i+1,-.5,.36),A=pt(i,.16+.07*sin(i*2+seed),.5),B=pt(i+1,.16+.07*sin((i+1)%6*2+seed),.5);face(a,b,B);face(a,B,A);face(A,B,tip)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g;
}
export const drip=T=>sheet(T,(u,a)=>{const r=(.5*(1-u)**1.5+.05)*(1+.12*sin(u*19)+.1*sin(a*3+u*4))*sqrt(max(0,1-max(0,(u-.9)/.1)**2));return [r*sin(a),.5-u,r*cos(a)]},[0,.06,.14,.24,.36,.5,.64,.78,.9,.97,1],steps(0,2*PI,12),{color:u=>{const k=.7+.5*u+.08*sin(u*19);return [k,k,k*1.05]}});
// A paper bell: sixteen gores between ribs, darker shoulders, a printed hem.
export function paperBell(T){
 const path=new T.CatmullRomCurve3([[2.42,-2.5],[2.3,-1.9],[2.04,-1],[1.94,.1],[1.74,1.2],[1.24,2.1],[.72,2.6]].map(([x,y])=>new T.Vector3(x,y,0))),q=new T.Vector3();
 return sheet(T,(u,a)=>{path.getPoint(max(0,min(1,u)),q);const k=q.x*(1+.022*abs(sin(a*8))*(1-.4*u));return [k*sin(a),q.y,k*cos(a)]},steps(0,1,22),steps(0,2*PI,96),{color:(u,a)=>{const rib=1-.34*(1-ease(abs(sin(a*8)),.02,.3)),hem=(u>.06&&u<.1)||(u>.17&&u<.2)?.62:1,k=(1.12-.5*u)*rib*hem*(.93+.07*cos(a-.5));return [k,k,k]}});
}
