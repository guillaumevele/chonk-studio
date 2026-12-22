// What grows beside the road, and the ground it grows on. Each shape is one skin
// with its shades baked in, so a whole tree is a single instance. The far build
// keeps the outline and drops the rest.
import {softHill} from './soft.js';
const {sin,cos,PI,max,min,abs,sqrt,hypot}=Math,TAU=PI*2,mix=(a,b,f)=>a+(b-a)*f;
// Sheets of [angle, row] merged into one geometry. `at` gives a point, `tone` its colour.
function weave(T,sheets){
 const pos=[],nor=[],col=[],idx=[],E=2e-3,sub=(a,b)=>a.map((v,i)=>v-b[i]);
 for(const {at,tone,seg,rows,normal,edge=9} of sheets){
  const base=pos.length/3;
  for(const f of rows)for(let i=0;i<=seg;i++){
   const a=i/seg*TAU,p=at(a,f);pos.push(...p);col.push(...tone(a,f));
   if(normal){nor.push(...normal(a,f));continue}
   const g=max(min(f,edge),.03),u=sub(at(a,g+E),at(a,g-E)),v=sub(at(a+E,g),at(a-E,g)),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n)||1;
   nor.push(n[0]/l,n[1]/l,n[2]/l);
  }
  for(let k=0;k<rows.length-1;k++)for(let i=0;i<seg;i++){const p=base+k*(seg+1)+i,q=p+seg+1;if(k)idx.push(p,q,p+1);else if(rows[0]>0)idx.push(p,q,p+1);idx.push(q,q+1,p+1)}
 }
 const g=new T.BufferGeometry();
 for(const [k,a] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
 g.setIndex(idx);return g;
}
const paint=(T,hex)=>{const c=new T.Color(hex);return [c.r,c.g,c.b]};
// A conifer one metre tall: trunk, tiers of drooping branches and, on the pass,
// a cushion of snow that runs out along each branch.
function conifer(T,{tiers,bark,snow},far){
 const lobes=7,seg=far?14:28,sheets=[],wood=paint(T,bark),white=paint(T,0xf6faff);
 sheets.push({seg:far?5:9,rows:[.001,1],at:(a,f)=>[sin(a)*mix(.022,.036,f),mix(.45,0,f),cos(a)*mix(.022,.036,f)],tone:(a,f)=>wood.map(v=>v*mix(.6,.95,f))});
 tiers.forEach(([y,w,t,hex],j)=>{
  const green=paint(T,hex),turn=j*.9,top=j===tiers.length-1,wave=a=>cos((a+turn)*lobes);
  // Past the hem (f above 1) the skin tucks back under: branches have a thickness.
  const branch=(a,f,out=0)=>{
   const g=min(f,1),k=w*.5*(.05*min(1,g*8)+.95*g**1.12)*(1+.13*wave(a)*g*g)*(f>1?1-(f-1)*1.6:1)+out;
   return [sin(a)*k,y+t*(.5-g*.95-.075*wave(a)*g**3+(f>1?(f-1)*.7:0))+out*.6,cos(a)*k];
  };
  sheets.push({seg,rows:far?[0,.5,1]:[0,.32,.7,1,1.28],at:(a,f)=>branch(a,f),
   tone:(a,f)=>{const k=f>1?.42:mix(top?.9:.52,1.12,min(1,f*1.1))+.1*wave(a)*f*f;return green.map(v=>v*k)}});
  if(snow){
   const reach=a=>.74+.17*wave(a)+.06*sin(a*3+j*2.1);
   sheets.push({seg,edge:.9,rows:far?[0,1]:[0,.5,.92,1.12],at:(a,f)=>branch(a,min(f,1)*reach(a),f>1?-.006:.013*sqrt(min(1,f*5))),
    tone:(a,f)=>{const k=mix(1.02,.9,min(1,f));return [white[0]*k*.99,white[1]*k,white[2]*mix(1,k,.6)]}});
  }
 });
 return weave(T,sheets);
}
// A leafy crown: domes of leaves over a dark heart. Only the outer side is built.
function crown(T,far){
 const puffs=far?9:20,seg=far?9:12,sheets=[],lift=v=>.66+.42*sqrt(max(0,min(1,v+.5)));
 if(!far)sheets.push({seg:8,rows:[0,.25,.5,.75,1],at:(a,f)=>[sin(a)*sin(f*PI)*.35,cos(f*PI)*.35,cos(a)*sin(f*PI)*.35],tone:()=>[.5,.55,.5]});
 for(let j=0;j<puffs;j++){
  const y=1-2*(j+.5)/puffs,r=sqrt(1-y*y),b=j*2.4,d=[r*cos(b),y,r*sin(b)],size=(far?.25:.17)*(1+.16*sin(j*4.7)),hold=far?.27:.345;
  const u=(m=>{const l=hypot(...m);return m.map(v=>v/l)})(abs(y)>.9?[1,0,0]:[-d[2],0,d[0]]),w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
  const out=(a,f)=>{const q=f*1.95,s=sin(q);return d.map((v,i)=>v*cos(q)+(u[i]*cos(a)+w[i]*sin(a))*s)};
  sheets.push({seg,rows:far?[0,.36,.68,1]:[0,.42,.85],at:(a,f)=>out(a,f).map((v,i)=>d[i]*hold+v*size*(1+.05*sin(a*3+j)*f)),
   normal:(a,f)=>{const n=out(a,f).map((v,i)=>v*.72+d[i]*.42),l=hypot(...n);return n.map(v=>v/l)},
   tone:(a,f)=>{const p=d[1]*hold+out(a,f)[1]*size,k=lift(p)*mix(1.06,.6,f*f);return j%3?[k,k,k]:[k*.94,k*1.02,k*.72]}});
 }
 return weave(T,sheets);
}
// A bulb on its cap, a fruit, both round however close you get.
const orb=(T,far)=>new T.SphereGeometry(.5,far?8:14,far?6:10);
function bulb(T,far){
 const rows=far?[0,.3,.65,1]:[0,.14,.3,.5,.7,.86,1];
 return weave(T,[{seg:far?6:10,rows,at:(a,f)=>{const k=.5*sin(f*PI)**.8*(1.05-.35*(1-f));return [sin(a)*k,.5-f,cos(a)*k]},tone:(a,f)=>f<.12?[.3,.3,.4]:[1,1,1]}]);
}
// Two and a half ridges, a shoulder, and a summit that leans.
function alp(T,far){
 const fold=a=>1-2*abs(((a/TAU)%1+1)%1-.5)*2;
 const at=(a,f)=>{const w=.5*fold(a*3+1)+.3*fold(a*5+2.4)+.2*fold(a*9+.6),k=(.025*min(1,f*10)+.975*f**.94)*(1+.36*w*min(1,f*2.2)+.05*sin(f*17+a*2)*f*(1-f)*3);
  return [sin(a)*k+.1*(1-f)**2,.5-f+.05*w*f*(1-f)*4+.3*max(0,cos(a-2.1))**4*f*(1-f)**1.5*2,cos(a)*k-.07*(1-f)**2]};
 return weave(T,[{seg:far?30:44,rows:far?[0,.07,.18,.34,.52,.75,1]:[0,.05,.12,.21,.32,.45,.6,.78,1],at,tone:(a,f)=>{const k=mix(1.05,.74,f);return [k,k,mix(1,k,.6)]}}]);
}
// Hills stand in the ground: nobody ever sees the lid underneath.
const open=(g,seg)=>{g.setIndex([...g.index.array].slice(0,-seg*3));return g};
const south=[[.4,.5,.46,0x0f6350],[.58,.42,.42,0x177059],[.75,.32,.38,0x268062],[.9,.21,.3,0x34906a]];
const north=[[.36,.55,.4,0x1f5a53],[.54,.45,.4,0x23625a],[.72,.34,.4,0x276a5f],[.88,.22,.34,0x2b7265]];
export const foliage=(T,far=false)=>({
 tuft:crown(T,far),fruit:orb(T,far),bulb:bulb(T,far),alp:alp(T,far),
 pine:conifer(T,{tiers:south,bark:0x915237},far),fir:conifer(T,{tiers:north,bark:0x5a4037,snow:true},far),
 hill:far?open(softHill(T,26,[0,.07,.16,.27,.4,.56,.76,1]),26):open(softHill(T,36,[0,.05,.12,.21,.32,.44,.58,.76,1]),36),
});
// Mountains: rock below, snow above, and a torn line of gullies between the two.
export function alpine(T){
 const m=new T.MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{
  s.uniforms.snow={value:new T.Color(0xf7f8ff)};s.uniforms.rock={value:new T.Color(0x7683a6)};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vAlp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAlp=vec4(position,fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071)*40.);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vAlp;uniform vec3 snow,rock;
float grit(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float drift(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(grit(i),grit(i+vec3(1,0,0)),f.x),mix(grit(i+vec3(0,1,0)),grit(i+vec3(1,1,0)),f.x),f.y),mix(mix(grit(i+vec3(0,0,1)),grit(i+vec3(1,0,1)),f.x),mix(grit(i+vec3(0,1,1)),grit(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
vec3 q=vec3(vAlp.x,vAlp.y*.42,vAlp.z);
float broad=drift(q*9.+vAlp.w),fine=drift(q*24.+vAlp.w),h=vAlp.y+.34*(broad-.5)+.16*(fine-.5);
float cover=smoothstep(.25,.29,h);
// Snow also lies in the gullies, further down.
cover=max(cover,smoothstep(.62,.68,drift(vec3(q.x*19.,vAlp.y*3.,q.z*19.)+vAlp.w))*smoothstep(-.12,.16,h));
diffuseColor.rgb=diffuseColor.rgb*mix(rock*(.8+.34*fine),snow,cover);`);
 };
 return m;
}
