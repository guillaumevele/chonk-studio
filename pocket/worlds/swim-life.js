// The matter of the reef: worn rock, sand, coral and everything that swims.
// Each shape is one continuous skin with true normals, so nothing is built from
// overlapping balls and a school of fish still costs a single draw.
const {sin,cos,PI,max,min,abs,sqrt,exp,hypot}=Math;
export const ease=(x,a,b)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export const steps=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
// A painted grain, glued to the object: it moves with the parallax layers.
const NOISE=`float mh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1.,0.)),f.x),mix(mh(i+vec2(0.,1.)),mh(i+1.),f.x),f.y);}\n`;
export function grain(mat,power=.42){
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vM;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 o=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   o=instanceMatrix*o;
  #endif
  vM=o.xyz;}`);
  s.fragmentShader='varying vec3 vM;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 u=vM.xy+vM.z*vec2(.71,.37);float b=mn(u*vec2(.9,1.9))*.5+mn(u*vec2(3.1,4.6))*.32+mn(u*11.)*.18-.5;
  diffuseColor.rgb*=1.+b*${power.toFixed(2)};diffuseColor.rgb+=vec3(-.006,.012,.016)*smoothstep(.02,.2,b);}`);
 };
 mat.customProgramCacheKey=()=>'reef-grain'+power;return mat;
}
// Any surface given as at(u,v): two lists of samples, normals by difference.
export function sheet(T,at,us,vs,{color,up}={}){
 const pos=[],nor=[],col=[],idx=[],E=1e-3,a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3(),mid=new T.Vector3(),ink=new T.Color();
 const point=(u,v,o)=>o.fromArray(at(u,v));
 for(const u of us)for(const v of vs){
  const p=at(u,v);pos.push(...p);
  point(min(us.at(-1),u+E),v,a).sub(point(max(us[0],u-E),v,b));const x=a.clone();
  point(u,v+E,a).sub(point(u,v-E,b));n.crossVectors(x,a);if(n.lengthSq()<1e-20)n.set(0,1,0);n.normalize();nor.push(n.x,n.y,n.z);
 }
 for(let i=0;i<pos.length;i+=3)mid.add(a.fromArray(pos,i));mid.multiplyScalar(3/pos.length);
 let turn=0;for(let i=0;i<pos.length;i+=3){a.fromArray(pos,i).sub(mid);n.fromArray(nor,i);turn+=up?n.x*up[0]+n.y*up[1]+n.z*up[2]:a.dot(n)}
 const w=vs.length,flip=turn<0;
 if(flip)for(let i=0;i<nor.length;i++)nor[i]*=-1;
 for(let i=0;i<us.length-1;i++)for(let j=0;j<w-1;j++){const p=i*w+j,q=p+w;idx.push(...(flip?[p,p+1,q,q,p+1,q+1]:[p,q,p+1,q,q+1,p+1]))}
 us.forEach((u,i)=>vs.forEach((v,j)=>{const k=(i*w+j)*3,c=color?color(u,v,pos.slice(k,k+3),nor.slice(k,k+3)):0xffffff;if(typeof c==='number')ink.set(c);else if(Array.isArray(c))ink.setRGB(...c);else ink.copy(c);col.push(ink.r,ink.g,ink.b)}));
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g;
}
// Merge pieces: weld(T).add(geometry,colour,[position],[scale],[turn]).done()
export function weld(T){
 const pos=[],nor=[],col=[],idx=[],m=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3(),ink=new T.Color(),q=new T.Quaternion(),e=new T.Euler();
 const kit={
  add(g,color,at=[0,0,0],size=[1,1,1],turn=[0,0,0]){
   m.compose(v.fromArray(at).clone(),q.setFromEuler(e.set(turn[0],turn[1],turn[2],turn[3]||'XYZ')),new T.Vector3(...size));nm.getNormalMatrix(m);
   const base=pos.length/3,P=g.attributes.position,N=g.attributes.normal,C=g.attributes.color,odd=size[0]*size[1]*size[2]<0;
   if(color!==null)ink.set(color);else ink.setRGB(1,1,1);
   for(let i=0;i<P.count;i++){
    v.fromBufferAttribute(P,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();nor.push(v.x,v.y,v.z);
    if(C)col.push(C.getX(i)*ink.r,C.getY(i)*ink.g,C.getZ(i)*ink.b);else col.push(ink.r,ink.g,ink.b);
   }
   const I=g.index,L=I?I.count:P.count;for(let i=0;i<L;i+=3){const t=[0,1,2].map(k=>base+(I?I.getX(i+k):i+k));idx.push(...(odd?[t[0],t[2],t[1]]:t))}
   return kit;
  },
  done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g}
 };
 return kit;
}
// The camera of this world never turns and its props only roll: half of every
// closed shape can never be seen, so its triangles pay for a rounder outline.
export function facing(g){
 const I=g.index,N=g.attributes.normal,keep=[];
 for(let i=0;i<I.count;i+=3){const t=[I.getX(i),I.getX(i+1),I.getX(i+2)];if(max(...t.map(k=>N.getZ(k)))>-.03)keep.push(...t)}
 g.setIndex(keep);return g;
}
const ball=(T,seg=10,rows=7)=>new T.SphereGeometry(.5,seg,rows);
// A fin cut from a flat outline, painted from its root to its edge.
function blade(T,points,root,edge,at=[0,0]){
 const pos=[],nor=[],col=[],idx=[],a=new T.Color(root),b=new T.Color(edge);
 for(const s of [1,-1]){const o=pos.length/3;pos.push(...at,0);nor.push(0,0,s);col.push(a.r,a.g,a.b);
  for(const [x,y,k=1] of points){pos.push(x,y,s*.004);nor.push(0,0,s);const c=a.clone().lerp(b,k);col.push(c.r,c.g,c.b)}
  for(let i=1;i<points.length;i++)idx.push(o,...(s>0?[o+i,o+i+1]:[o+i+1,o+i]))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);
 // The outline is listed clockwise or not: point the front face at its normal.
 const P=g.attributes.position,I=g.index,area=(P.getX(I.getX(1))-P.getX(I.getX(0)))*(P.getY(I.getX(2))-P.getY(I.getX(0)))-(P.getY(I.getX(1))-P.getY(I.getX(0)))*(P.getX(I.getX(2))-P.getX(I.getX(0)));
 if(area<0){const t=[...I.array];for(let i=0;i<t.length;i+=3)[t[i+1],t[i+2]]=[t[i+2],t[i+1]];g.setIndex(t)}
 return g;
}
// A fish swims towards +x and is finished on both flanks.
export function fish(T,{back,side,belly,band=null,fin=back,eye=0xfff8d5,fine=1}){
 const w=weld(T),B=new T.Color(back),S=new T.Color(side),L=new T.Color(belly),W=band===null?null:new T.Color(band),mix=new T.Color();
 const girth=u=>.235*(sin(PI*min(1,.04+u*.93)**.72)**.8)*(1-.18*u)+.028*ease(u,.6,1);
 const us=fine?[0,.03,.09,.18,.29,.4,.5,...(W?[.505,.6,.605]:[.6]),.72,.84,.93,1]:[0,.05,.2,.4,.62,.84,1];
 w.add(sheet(T,(u,v)=>{const r=girth(u);return [.52-1.04*u,cos(v)*r-.012,sin(v)*r*.52]},us,steps(0,2*PI,fine?14:8),{color:(u,v)=>{
  const y=cos(v);mix.copy(S).lerp(B,ease(y,.05,.8)).lerp(L,ease(-y,.2,.8));
  if(W&&u>.502&&u<.602)mix.copy(W);if(u>.9)mix.lerp(B,.4);return mix;}}),null);
 const tail=blade(T,[[-.44,.035,0],[-.6,.17,.6],[-.74,.21],[-.67,.02,.8],[-.72,-.19],[-.59,-.15,.6],[-.44,-.035,0]],back,fin,[-.46,0]);
 const dorsal=blade(T,[[.12,.2,0],[0,.32,.7],[-.17,.31],[-.24,.13,.3]],back,fin,[-.05,.17]);
 w.add(tail,null).add(dorsal,null);
 if(fine)w.add(blade(T,[[-.1,-.17,0],[-.2,-.3],[-.3,-.24],[-.26,-.11,.3]],back,fin,[-.17,-.14]),null);
 const white=ball(T,fine?9:6,fine?6:4);
 for(const z of [-1,1]){
  w.add(white,eye,[.3,.045,z*.082],[fine?.13:.12,.13,.05]).add(white,0x0e1d44,[.312,.045,z*.1],[.082,.088,.04]);
  if(fine)w.add(white,0xffffff,[.33,.068,z*.118],[.028,.028,.02]).add(blade(T,[[.08,-.02,0],[-.06,.05,.6],[-.18,-.02],[-.1,-.1,.8]],side,fin,[.05,-.03]),null,[.03,-.05,z*.115],[1,1,1],[0,z*-.5,0]);
 }
 return w.done();
}
// Rock worn round, a little different each time, darker towards its foot.
export function boulder(T,seed,{seg=26,rows=15,fine=0}={}){
 const n=(x,y,z)=>.075*sin(3.3*x+seed)*cos(2.7*z+seed*2)+.055*sin(4.1*y+seed*3+1.3*x)+.035*sin(7.3*x-5.1*y+seed*5)+.022*cos(9.7*y+6.1*z+seed)+fine*(sin(15*x+4*y+seed)*cos(11*y+7*z)+.7*sin(23*y+9*x)+.6*cos(29*x-13*y));
 return facing(sheet(T,(u,v)=>{const s=sin(PI*u),x=s*sin(v),y=cos(PI*u),z=s*cos(v),k=.5*(abs(x)**2.7+abs(y)**2.7+abs(z)**2.7)**(-1/2.7)*(1+n(x,y,z));return [x*k,y*k,z*k]},steps(0,1,rows),steps(-PI,PI,seg),
  {color:(u,v,p)=>{const k=.66+.5*ease(p[1],-.5,.55)+.05*sin(p[0]*13+seed)*sin(p[1]*11)+fine*5*sin(p[1]*34+2.5*sin(p[0]*7));return [k*.97,k,k*1.02]}}));
}
export const twig=T=>facing(sheet(T,(u,v)=>{const y=u-.5,r=(.5-.15*u)*min(1,sqrt(max(0,1-(1-min(1,u/.09))**2)))*min(1,sqrt(max(0,1-(1-min(1,(1-u)/.07))**2)));return [r*sin(v),y,r*cos(v)]},[0,.02,.06,.1,.4,.7,.92,.96,.985,1],steps(-PI,PI,12),{color:(u,v)=>{const k=.86+.2*u+.05*sin(u*40);return [k,k,k]}}));
export const frond=T=>facing(sheet(T,(u,v)=>{const w=.5*sin(PI*min(1,.06+u*.94)**.8)**.75*(1-.12*u);return [w*sin(v),u-.5,w*cos(v)*(.42+.16*abs(sin(v)))]},steps(0,1,9),steps(-PI,PI,12),{color:(u,v)=>{const rib=exp(-((sin(v)/.17)**2)),k=.68+.42*u+.24*rib;return [k*(1+.1*u),k,k*.97]}}));
// Hanging rock: a flared root, rings, a blunt drip.
export const spike=T=>facing(sheet(T,(u,v)=>{const r=(.5*(1-u)**1.25+.045)*(1+.09*sin(u*17)+.08*sin(v*3+u*4))*sqrt(max(0,1-max(0,(u-.9)/.1)**2))*min(1,.3+u*9);return [r*sin(v),.5-u,r*cos(v)]},[0,.03,.08,.16,.26,.38,.5,.62,.74,.84,.91,.96,.99,1],steps(-PI,PI,16),{color:u=>{const k=1.05-.4*u+.08*sin(u*17);return [k,k,k]}}));
// A vent of the deep: stacked lips of mineral with a mouth that glows.
export const chimney=T=>facing(sheet(T,(u,v)=>{const rib=.045*sin(v*6)*(1-u)+.03*sin(u*24),r=u<.93?.5-.27*u**.7+rib+.07*ease(u,.8,.93):.24-.9*(u-.93);return [r*sin(v),u<.93?u/.93-.5:.5-(u-.93)*2.2,r*cos(v)]},[0,.08,.16,.24,.32,.4,.48,.56,.64,.72,.8,.86,.9,.93,.97,1],steps(-PI,PI,20),{color:(u,v)=>{const k=.55+.6*u+.12*sin(v*6)+.08*sin(u*24);return u>.94?[.5,2.4,2.2]:[k,k*1.02,k]}}));
// A bubble has a rim, a crescent and a point of light.
export const bubble=T=>weld(T).add(new T.TorusGeometry(.5,.03,7,36),0xffffff).add(new T.TorusGeometry(.35,.034,6,10,1.15),0xffffff,[0,0,.05],[1,1,.6],[0,0,1.75]).add(ball(T,8,5),0xffffff,[.2,-.24,.05],[.1,.07,.04],[0,0,.7]).done();
// A hoop to swim through, bound with cord and set with studs.
export const hoop=T=>{const w=weld(T).add(new T.TorusGeometry(.5,.036,12,72),0xffffff),cuff=new T.TorusGeometry(.04,.011,5,10),dot=ball(T,9,6);
 for(let i=0;i<12;i++){const a=i*PI/6+PI/12;if(i%3)w.add(dot,0xfff6d2,[.5*cos(a),.5*sin(a),.036],[.026,.026,.016]);else for(const d of [-.05,0,.05])w.add(cuff,0xfff0c4,[.5*cos(a+d),.5*sin(a+d),0],[1,1,1],[PI/2,0,a+d,'ZXY'])}
 return w.done()};
// Height of the sand. The wreck's own ground starts from the same line.
export const ground=x=>-6.96+.15*sin(x*.61+1)+.09*sin(x*1.73+2)+.035*sin(x*4.1);
const BED=[[-3.4,2.7],[-1,2.7],[-.42,2.62],[-.13,2.35],[0,1.9],[.05,1.2],[.14,.2],[.3,-1.4],[.62,-4],[1.1,-8]];
export function bed(T,x0,x1){
 const deep=new T.Color(0x1b4166),face=new T.Color(0x245f80),crest=new T.Color(0x3a8a98),back=new T.Color(0x1b557b),mix=new T.Color(),n=BED.length-1;
 const at=(x,v)=>{const f=max(0,min(n-1e-6,v*n)),i=Math.floor(f),t=f-i,a=BED[i],b=BED[i+1],k=ease(v,.2,.6);return [x,ground(x+k*(v-.3)*2)+a[0]+(b[0]-a[0])*t+.03*k*sin(x*2.3+v*46),a[1]+(b[1]-a[1])*t]};
 return sheet(T,at,steps(x0,x1,Math.round((x1-x0)*2.5)),[...steps(0,.42,8),...steps(.46,1,13)],{up:[0,.4,1],color:(x,v)=>{
  mix.copy(deep).lerp(face,ease(v,.08,.24)).lerp(crest,ease(v,.24,.46)).lerp(back,ease(v,.55,.95));return mix.multiplyScalar(1+.07*sin(x*2.3+v*46)*ease(v,.3,.5)+.05*sin(x*.9))}});
}
// An eagle ray: one skin from wing tip to wing tip. The beat travels outwards in
// the vertex shader, so the wing bends instead of hinging at the shoulder.
const span=2.34,lead=a=>1.13-.16*a-1.98*a**1.75,trail=a=>-1.12+.5*sin(PI*min(1,a*1.04)**.86)-.02*a;
export const wing=(v,a)=>{
 const k=abs(v),round=sqrt(max(0,1-k**9)),L=lead(k),R=trail(k),c=(L+R)/2,h=(L-R)/2*round+.004,x=c+h*cos(a),z=v*span,s=sin(a),up=s>0?1:.72;
 const body=.44*exp(-((z/.5)**2))*exp(-(((x-.12)/.86)**2)),thin=.075*(1-k)+.012;
 return [x,s*(thin*up)+Math.sign(s)*abs(s)**.62*body*up+.1*k*k,z];
};
export function rayGeometry(T){
 const w=weld(T),blue=new T.Color(0x2f72db),deep=new T.Color(0x2355b8),tip=new T.Color(0x1f4ca8),ivory=new T.Color(0xfff8d5),mix=new T.Color();
 const vs=[...steps(-1,-.9,4),...steps(-.86,.86,30),...steps(.9,1,4)],as=[0,.12,...steps(.35,PI-.35,8),PI-.12,PI,PI+.12,...steps(PI+.35,2*PI-.35,6),2*PI-.12,2*PI];
 w.add(sheet(T,wing,vs,as,{color:(v,a,p)=>{const k=abs(v);if(a>PI+.2&&a<2*PI-.2)return mix.copy(ivory).lerp(blue,.12+.3*k**2);
  mix.copy(blue).lerp(deep,exp(-((k/.16)**2))*.85).lerp(tip,ease(k,.55,1)*.75);return mix.multiplyScalar(1-.13*ease(-p[0],.2,1.1))}}),null);
 const dot=ball(T,10,6);
 for(const s of [-1,1]){
  for(const [v,a,r] of [[.27,1.32,.15],[.4,1.2,.16],[.52,1.34,.14],[.64,1.18,.135],[.75,1.34,.11],[.85,1.3,.085],[.34,1.95,.1],[.48,2.0,.095],[.61,2.02,.08],[.12,2.0,.085],[.17,2.42,.07]]){const p=wing(s*v,a);w.add(dot,0xaefbff,[p[0],p[1]+.012,p[2]],[r*1.12,.06,r],[s*-.12,0,0])}
  // Eyes sit in the brow, with a lid that keeps them from staring.
  w.add(ball(T,16,11),0x2a62c6,[.66,.14,s*.55],[.5,.44,.3]).add(ball(T,18,12),0xfff8d5,[.72,.145,s*.62],[.36,.36,.24]).add(ball(T,16,10),0x102453,[.76,.15,s*.688],[.235,.25,.16]).add(dot,0xffffff,[.81,.215,s*.755],[.085,.085,.06]).add(dot,0xffffff,[.735,.1,s*.763],[.04,.04,.03]);
  w.add(sheet(T,(u,v)=>{const r=sqrt(max(0,1-u**4))*min(1,.75+u);return [.86+.56*u,.0-.17*u*u+cos(v)*.125*r,s*(.33-.1*u*u)+sin(v)*.07*r]},steps(0,1,9),steps(0,2*PI,12),{color:u=>mix.set(0x2355b8).lerp(new T.Color(0x16e9d8),ease(u,.12,.42))}),null);
 }
 w.add(ball(T,14,8),0x1b3f94,[1.1,-.075,0],[.12,.045,.5]);
 w.add(sheet(T,(u,v)=>{const r=.1*(1-u)**.7+.008;return [-.95-2.35*u,.02+.06*sin(u*5)+cos(v)*r,.05*sin(u*4)+sin(v)*r]},steps(0,1,14),steps(0,2*PI,9),{color:u=>mix.set(0x2a5cc0).lerp(new T.Color(0x102453),ease(u,.05,.5))}),null);
 w.add(blade(T,[[-.9,.06,0],[-1.12,.3,.7],[-1.3,.31],[-1.24,.05,.4]],0x2a5cc0,0x16e9d8,[-1.05,.08]),null);
 return w.done();
}
export function rayMaterial(T){
 const mat=new T.MeshLambertMaterial({vertexColors:true}),beat={value:0};
 mat.onBeforeCompile=s=>{s.uniforms.beat=beat;s.vertexShader='uniform float beat;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {float w=abs(position.z)/2.34;w=max(0.,w-.12);transformed.y+=w*w*1.15*sin(beat-w*1.1)+w*.32*sin(beat);transformed.z*=1.-.09*w*abs(sin(beat));
  float d=max(0.,-position.x-1.);transformed.y+=.1*d*sin(beat*.8-d*1.6)*step(abs(position.z),.2);}`)};
 mat.customProgramCacheKey=()=>'ray';return {mat,beat};
}
// A tapered paddle for the big swimmer: root at the origin, tip along +x.
export function paddle(T,length,width,{sweep=.4,thick=.16,top=0x3769b8,low=0xcfe6fb,edge=0x274f97}={}){
 const A=new T.Color(top),B=new T.Color(low),C=new T.Color(edge),mix=new T.Color();
 return sheet(T,(u,v)=>{const w=width*.5*(sin(PI*min(1,.2+u*.8)**1.1)**.8*.92+.04)*sqrt(max(0,1-u**7))*sqrt(1-(1-min(1,.02+u/.52))**2),s=cos(v)*w;return [length*u,-sweep*length*u*u+s+.03*width*sin(u*26)*max(0,cos(v))*(u<.95),sin(v)*thick*width*(1-u*.75)*sqrt(max(0,1-u**6))]},[0,.012,.03,...steps(.06,.9,15),.93,.96,.98,1],steps(0,2*PI,16),
  {color:(u,v)=>mix.copy(A).lerp(C,ease(abs(cos(v)),.7,1)*.7).lerp(B,ease(u,.8,1)*.35)});
}
// Laid rope along x, one unit long: the strands turn as it goes.
export const cord=(T,turns=26)=>sheet(T,(u,v)=>{const r=.5+.06*cos(2*v-u*turns*2*PI);return [u-.5,cos(v)*r,sin(v)*r]},steps(0,1,turns*3),steps(0,2*PI,6),{color:(u,v)=>{const k=.8+.24*cos(2*v-u*turns*2*PI);return [k,k*.98,k*.94]}});
// Half a round net: knotted mesh, a hem of rope, floats and its half of the lock.
export function netHalf(T,d){
 const w=weld(T),line=(a,b,r,c)=>{const g=new T.TubeGeometry(new T.LineCurve3(new T.Vector3(...a),new T.Vector3(...b)),1,r,5);w.add(g,c)},bead=ball(T,8,6),R=1.04,dir=[sin(.56),cos(.56)];
 for(const side of [-1,1])for(let n=-6;n<=6;n++){
  const ox=n*.27,ux=dir[0]*side,uy=dir[1],b=ox*ux,q=b*b-(ox*ox-R*R);if(q<=0)continue;const t=-b+sqrt(q);if(t<.12)continue;
  const from=max(0,-b-sqrt(q));line([ox+ux*from,d*uy*from,.04+.02*side],[ox+ux*t,d*uy*t,.02*side],.022,side>0?0xff9653:0xe57c3f);
  for(let k=1;k<4;k++){const y=k*.27*uy/ux*side*.5;if(y<uy*t&&side>0&&hypot(ox+y*ux/uy,y)<R)w.add(bead,0xffc08a,[ox+y*ux/uy,d*y,.05],[.075,.075,.06])}
 }
 w.add(new T.TorusGeometry(R,.042,7,40,PI),0xffd9a0,[0,0,.02],[1,d,1]);
 for(let i=0;i<=8;i++){const a=(i+.5)*PI/9;w.add(bead,i%2?0xfff8d5:0xff7a4a,[R*cos(a),d*R*sin(a),.06],[.15,.15,.15])}
 w.add(ball(T,18,12),0xffbc2c,[0,d*.14,.15],[.68,.42,.56]);
 for(const y of [.06,.17,.27])w.add(new T.TorusGeometry(sqrt(max(.01,1-((y-.14)/.21)**2))*.335,.024,6,20),0xd98a14,[0,d*y,.15],[1,.84,1],[PI/2,0,0]);
 return w.done();
}
