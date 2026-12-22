// Seven sets, one builder each. A set is a list of props and plants placed
// around the play area; it reads the state of the game and never writes to it.
import {finisher} from './finish.js';
import {cats} from './kit.js';
import {growth} from './village-flora.js';
const {sin,cos,PI,abs,max,min}=Math,sides=[-1,1];
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const lamp=(post,cap,light)=>k=>{k.box(post,[0,.09,0],[.5,.18,.5]).rod(post,[0,1.1,0],[.07,2,.055],undefined,{seg:8}).box(cap,[0,2.62,0],[.62,.1,.62]).rod(cap,[0,2.76,0],[.34,.22,.06],[0,PI/4,0],{seg:4,flat:true}).box(cap,[0,2.08,0],[.46,.08,.46]);
 k.box(light,[0,2.34,0],[.34,.44,.34],undefined,{glow:1,cut:.03});for(const x of sides)for(const z of sides)k.box(cap,[x*.2,2.34,z*.2],[.05,.46,.05],undefined,{cut:0})};
const crate=(wood,edge,top)=>k=>{k.box(wood,[0,.45,0],[.9,.9,.9]);for(const x of sides){k.box(edge,[x*.38,.45,.46],[.12,.92,.05],undefined,{cut:.01});k.box(edge,[0,.45+x*.38,.47],[.9,.12,.05],undefined,{cut:.01})}k.box(edge,[0,.45,.46],[.1,1,.04],[0,0,.78],{cut:.01});if(top)k.ball(top,[0,.93,0],[1.02,.26,1])};
const barrel=(wood,hoop,top)=>k=>{k.lathe(wood,[0,0,0],[[0,0],[.3,0],[.4,.5],[.3,1],[0,1]],undefined,{seg:14});for(const y of [.2,.8])k.ring(hoop,[0,y,0],[.37,.035],[PI/2,0,0],{seg:16});if(top)k.ball(top,[0,1.03,0],[.72,.24,.72])};
const pine=(p,x,y,h,dark,edge,snow)=>{p.line(x,y,x,y+h*.4,h*.05,h*.05,dark);for(let i=0;i<5;i++){const w=h*(.27-.045*i),b=y+h*(.13+i*.165),t=b+h*.29;p.poly([[x-w,b],[x,b+h*.045],[x+w,b],[x,t]],i%2?dark:edge,.1*i);p.poly([[x,b+h*.045],[x+w,b],[x,t]],dark,.1*i);if(snow){p.poly([[x-w,b],[x-w*.62,b+h*.02],[x,t],[x-w*.52,b+h*.15]],snow,.1*i)}}};

// WHAT GROWS AND WHAT RISES. Shapes that a list of plain pieces cannot give:
// conifers with drooping branches, leafy crowns, ranges, clouds, soft contacts.
// Each one is a geometry or a mesh, built once.
const wild=(a,b=0)=>{const n=sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
const grainy=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,s=u*u*(3-2*u),t=v*v*(3-2*v);return (wild(i,j)*(1-s)+wild(i+1,j)*s)*(1-t)+(wild(i,j+1)*(1-s)+wild(i+1,j+1)*s)*t};
const GRAIN=`float fh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float fn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1.,0.)),f.x),mix(fh(i+vec2(0.,1.)),fh(i+vec2(1.,1.)),f.x),f.y);}`;
const skinned=(T,pos,col,idx)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g};
const leafy=T=>new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
// Any number of the same plant, one draw. Place: [x,y,z,scale,turn,roll].
export function grove(T,parent,geo,places,mat=leafy(T)){
 const mesh=new T.InstancedMesh(geo,mat,places.length),o=new T.Object3D();o.rotation.order='ZYX';
 places.forEach(([x,y,z,s=1,turn=0,roll=0],i)=>{o.position.set(x,y,z);o.scale.set(...[].concat(s,s,s).slice(0,3));o.rotation.set(0,turn,roll);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});
 mesh.frustumCulled=false;mesh.userData.plant=true;parent.add(mesh);return mesh;
}
// Thin leaves speckle under a shadow map: plants cast on others, never on
// themselves. Low shrubs and far rock cast nothing at all.
const calm=scene=>scene.traverse(o=>{if(o.userData.plant)o.receiveShadow=false;if(o.userData.low||o.isMesh&&o.material.isShaderMaterial)o.castShadow=false});
// A conifer one unit tall. Every tier has long and short branches that droop;
// snow lies on the long ones, never on a straight line.
export function fir(T,{low,high,snow,tiers=12,lobes=11,seed=1}){
 const pos=[],nor=[],col=[],idx=[],n=lobes*2,A=new T.Color(low),B=new T.Color(high),W=new T.Color(snow||high),q=new T.Color(),F=[0,.38,.72,1];
 for(let i=0;i<tiers;i++){
  const g=i/(tiers-1),top=1-.79*g**.95,drop=.115+.075*g,R=.05+.22*g**.85,base=pos.length/3;
  F.forEach((f,k)=>{for(let j=0;j<n;j++){
   const long=j%2===0,own=wild(j+i*31,seed),a=(j+(own-.5)*.7)/n*2*PI+i*2.1,r=R*f*(long?.84+.32*own:.66-.12*f);
   pos.push(sin(a)*r,top-drop*(long?f**1.25*(.88+.24*own):f*.74),cos(a)*r);nor.push(sin(a)*.8,long?.75:.35,cos(a)*.8);
   q.copy(A).lerp(B,long?.1+.7*f:.25*f);if(snow&&long&&own>.66&&k===2)q.lerp(W,.8);else if(snow&&long&&own>.66&&k===1)q.lerp(W,.35);if(snow&&i<1&&k<2)q.lerp(W,.75);
   if(!k&&i)q.multiplyScalar(.55);col.push(q.r,q.g,q.b);
  }});
  for(let k=0;k<F.length-1;k++)for(let j=0;j<n;j++){const a=base+k*n+j,b=base+k*n+(j+1)%n;idx.push(a,a+n,b,b,a+n,b+n)}
 }
 const base=pos.length/3;q.set('#4a3440');for(const y of [0,.32])for(let j=0;j<7;j++){const a=j/7*2*PI;pos.push(sin(a)*.024,y,cos(a)*.024);nor.push(sin(a),0,cos(a));col.push(q.r,q.g,q.b)}
 for(let j=0;j<7;j++){const a=base+j,b=base+(j+1)%7;idx.push(a,b,a+7,b,b+7,a+7)}
 // Leaning on a round normal keeps a tree one volume instead of a paper fan.
 const g=skinned(T,pos,col,idx),N=g.attributes.normal,v=new T.Vector3(),w=new T.Vector3();
 for(let i=0;i<N.count;i++){v.fromBufferAttribute(N,i);w.fromArray(nor,i*3).normalize();v.lerp(w,.68).normalize();N.setXYZ(i,v.x,v.y,v.z)}return g;
}
// A crown of leaves, about one unit in radius: tufts pressed together, dark in
// the folds, with loose leaves to break the outline.
export function crown(T,{low,high,seed=1,puffs=12,tall=.84,seg=26,leaves=80,size=.15}){
 const pos=[],col=[],idx=[],A=new T.Color(low),B=new T.Color(high),q=new T.Color(),rows=Math.round(seg*.62);
 const L=range(puffs,j=>{const y=1-2*(j+.5)/puffs,r=Math.sqrt(1-y*y),a=j*2.4+seed;return [cos(a)*r*.54,y*.5*tall,sin(a)*r*.54,.42+.13*wild(j,seed)]});
 const reach=(x,y,z)=>{let sum=0;for(const [a,b,c,r] of L){const d=a*x+b*y+c*z,s=d*d-a*a-b*b-c*c+r*r;if(s>0)sum+=max(0,d+Math.sqrt(s))**16}return sum**(1/16)};
 const shade=(t,y,k=0)=>{q.copy(A).lerp(B,max(0,min(1,(t-.66)*1.5+y*.42+.18+k)));col.push(q.r,q.g,q.b)};
 for(let i=0;i<=rows;i++)for(let j=0;j<seg;j++){const v=i/rows*PI,a=j/seg*2*PI,x=sin(v)*sin(a),y=cos(v),z=sin(v)*cos(a),t=reach(x,y,z);pos.push(x*t,y*t,z*t);shade(t,y)}
 for(let i=0;i<rows;i++)for(let j=0;j<seg;j++){const a=i*seg+j,b=i*seg+(j+1)%seg;idx.push(a,a+seg,b,b,a+seg,b+seg)}
 const g=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3();
 for(let i=0;i<leaves;i++){const y=1-2*(i+.5)/leaves,r=Math.sqrt(1-y*y),a=i*2.4+seed*3,t=reach(cos(a)*r,y,sin(a)*r);g.set(cos(a)*r,y,sin(a)*r);
  u.set(wild(i,1)-.5,wild(i,2)-.5,wild(i,3)-.5).cross(g).normalize();w.copy(g).cross(u).addScaledVector(g,.7).normalize();const o=pos.length/3,s=size*(.7+.6*wild(i,seed));
  for(const [c,d] of [[0,0],[.42,.5],[0,1],[-.42,.5]]){const p=g.clone().multiplyScalar(t*.97).addScaledVector(u,c*s).addScaledVector(w,d*s);pos.push(p.x,p.y,p.z);shade(t,y,.16+.3*(wild(i,7)-.4))}idx.push(o,o+1,o+2,o,o+2,o+3)}
 return skinned(T,pos,col,idx);
}
// A crown of real leaves over a dark heart, one unit across.
export const leafed=(T,{colors,lumps,seed=1,count=170,size=.42,wide=.64})=>{let n=seed*7919|1;const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);return growth(T).crown(lumps,{colors,size,count,r,wide}).geo()};
// A range, or the rock that hangs under an island: one relief seen from the
// front. Peaks are [x,height,half width]; each flank turns its own way, snow or
// moss (`cap`) stops on a torn edge drawn per pixel. `line`: share left bare.
export function ridge(T,peaks,{from,to,foot,cols=200,rows=16,fat=1,lean=.5,rock,shade,cap,line=.66,torn=1,rough=.35,strata=0,haze,air=.4,low=-6,high=4,root=0,seed=1}){
 const crest=x=>{let h=foot,p=foot+.01;for(const [px,ph,w] of peaks){const u=abs(x-px)/w;if(u<1){const y=foot+(ph-foot)*(1-u**fat);if(y>h){h=y;p=ph}}}return [h,p]};
 const pos=[],own=[],idx=[];
 for(let i=0;i<=cols;i++){const x=from+(to-from)*i/cols,[h,p]=crest(x),edge=(h-foot)/(p-foot),H=h+(grainy(x*1.7+seed,3)-.5)*rough*2*min(1,edge*2)+(grainy(x*5.1,seed)-.5)*rough*.7*min(1,edge*2);
  for(let j=0;j<=rows;j++){const f=(j/rows)**1.25,y=H+(foot-H)*f,wob=(grainy(x*.6+seed,y*.9)-.5)*1.1*min(1,f*6);
   pos.push(x,y,lean*max(0,crest(x+wob)[0]-y)+(grainy(x*1.9,y*1.3+seed)-.5)*.5*min(1,f*8));own.push(root?(root-(y-foot)):y-(foot+(p-foot)*line))}}
 const m=rows+1;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const a=i*m+j;idx.push(a,a+1,a+m,a+1,a+m+1,a+m)}
 const g=skinned(T,pos,null,idx);g.setAttribute('own',new T.Float32BufferAttribute(own,1));
 const c=v=>({value:new T.Color(v)});
 return new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{rock:c(rock),shade:c(shade),cap:c(cap||rock),haze:c(haze||rock),k:{value:new T.Vector4(air,low,high,torn)},s:{value:strata}},
  vertexShader:'attribute float own;varying vec3 n,w,o;varying float h;void main(){h=own;o=position;n=mat3(modelMatrix)*normal;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:`varying vec3 n,w,o;varying float h;uniform vec3 rock,shade,cap,haze;uniform vec4 k;uniform float s;${GRAIN}
   void main(){float a=fn(o.xy*vec2(1.6,2.3))*.6+fn(o.xy*5.3)*.28+fn(o.xy*13.)*.12-.5;vec3 m=normalize(n);m.z=abs(m.z);float d=dot(m,normalize(vec3(-.62,.5,.6)));
    vec3 q=mix(shade,rock,smoothstep(-.15,.95,d+a*.6));
    if(s>0.){float l=o.y*s+a*1.6+.5*sin(o.x*.7),r=abs(fract(l)-.5)*2.;q*=.86+.2*smoothstep(.0,.35,r)+.12*(fh(vec2(floor(l),3.))-.5);}
    float t=smoothstep(-.05,.05,h+a*k.w+(d-.45)*.5*k.w);q=mix(q,mix(mix(shade,cap,.62),cap,smoothstep(.05,.75,d+a*.4)),t);
    q=mix(q,haze,k.x*(1.-smoothstep(k.y,k.z,w.y)));gl_FragColor=vec4(q,1.);
 #include <colorspace_fragment>
 }`}));
}
const veil=(T,w,h,o)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 p;varying float z;void main(){p=uv;z=length(modelMatrix[2].xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',...o,
 fragmentShader:'varying vec2 p;varying float z;'+GRAIN+o.fragmentShader.replace(/}$/,'\n#include <colorspace_fragment>\n}')}));
// A cumulus: heads piled on a level base, lit from above, no outline.
export const cloud=(T,w,h,{light,shade,seed=1,alpha=.9})=>veil(T,w,h,{uniforms:{c:{value:new T.Color(light)},d:{value:new T.Color(shade)},k:{value:new T.Vector3(w/h,seed,alpha)}},
 fragmentShader:`uniform vec3 c,d,k;void main(){vec2 u=vec2(p.x*k.x,p.y);float e=-1.,g=0.;for(int i=0;i<9;i++){float a=(float(i)+.5)/9.,r=(.13+.2*sin(3.14*a))*(.72+.6*fh(vec2(float(i),k.y)));vec2 v=u-vec2((.12+.76*a)*k.x,.26+r*.75);v.x/=1.+k.x*.12;float q=1.-length(v)/r;if(q>e){e=q;g=v.y/r;}}
  float f=fn(u*7.+k.y)*.6+fn(u*17.)*.4-.5;float a=smoothstep(-.04,.3,e+f*.45)*smoothstep(.13,.36,p.y+f*.12);gl_FragColor=vec4(mix(d,c,smoothstep(-.5,.75,g+f*.5+p.y*.4)),a*k.z);}`});
// One puff of steam. Its depth scale is its opacity, so all puffs share a material.
export const puff=(T,light,shade)=>veil(T,1,1,{uniforms:{c:{value:new T.Color(light)},d:{value:new T.Color(shade)}},
 fragmentShader:`uniform vec3 c,d;void main(){vec2 u=p*2.-1.;float f=fn(p*4.+z*9.)*.6+fn(p*9.-z*7.)*.4-.5,r=length(u)+f*.4;gl_FragColor=vec4(mix(d,c,smoothstep(-.55,.45,u.y-u.x*.4+f*.6)),z*smoothstep(.92,.5,r));}`});
// The dark that gathers under anything that touches the ground.
export const blot=(T,w,d,color='#0a1226',power=.62)=>{const o=veil(T,w,d,{uniforms:{c:{value:new T.Color(color)},a:{value:power}},fragmentShader:'uniform vec3 c;uniform float a;void main(){float r=max(0.,1.-length(p*2.-1.));gl_FragColor=vec4(c,a*smoothstep(0.,.75,r));}'});o.rotation.x=-PI/2;return o};
// Coral: limbs that leave a spreading foot, bend upwards and fork, one skin each.
export function coral(T,{low,high,seed=1,arms=4,sides=8,thick=.085}){
 const pos=[],col=[],idx=[],A=new T.Color(low),B=new T.Color(high),q=new T.Color(),t=new T.Vector3(),u=new T.Vector3(),w=new T.Vector3(),p=new T.Vector3();
 const limb=(x,y,z,dx,dy,dz,len,r,rise,foot,k)=>{const at=f=>[x+dx*len*f,y+dy*len*f+rise*len*f*f,z+dz*len*f],rows=[...range(5,i=>[i/4,r*(1-.32*i/4)*(1+foot*max(0,1-i*1.1))]),[1.0+.55*r/len,r*.52],[1+.8*r/len,.004]],base=pos.length/3;
  rows.forEach(([f,R],j)=>{const g=min(1,f),a=at(g-.02),b=at(g+.02);t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();u.set(0,0,1).cross(t).normalize();w.crossVectors(t,u);p.set(...at(f));for(let i=0;i<sides;i++){const n=i/sides*2*PI,v=R*(1+.12*(wild(i+j*7,seed+k)-.5));pos.push(p.x+(u.x*cos(n)+w.x*sin(n))*v,p.y+(u.y*cos(n)+w.y*sin(n))*v,p.z+(u.z*cos(n)+w.z*sin(n))*v);q.copy(A).lerp(B,max(0,min(1,p.y*.75+f*.3-.1)));col.push(q.r,q.g,q.b)}if(j)for(let i=0;i<sides;i++){const c=base+(j-1)*sides+i,d=base+(j-1)*sides+(i+1)%sides;idx.push(c,d,c+sides,d,d+sides,c+sides)}});return at};
 for(let i=0;i<arms;i++){const g=arms>1?i/(arms-1)*2-1:.2,e=wild(i,seed),deep=(e-.5)*.5,at=limb(g*.05,-.06,deep*.2,g*1.05+(e-.5)*.25,.62-.2*abs(g),deep,.5+.16*wild(i,seed+3),thick*(1.2-.2*abs(g)),.42,.8,i);
  // Two forks at the tip, a side shoot lower down: the outline opens like a hand.
  const [a,b]=[at(.86),at(.46)],t=thick*.76;for(const s of [-1,1]){const l=.26+.14*wild(i+s,seed+6),m=limb(...a,g*.45+s*.62,.62,deep*.6+s*.15,l,t,.7,0,i*5+s+2);if(wild(i*2+s,seed+8)>.45)limb(...m(.6),g*.3-s*.75,.5,.1*s,.17,t*.8,.5,0,i*7+s+3)}
  limb(...b,(g||.4)*-.3+(i%2?.85:-.85),.5,-deep*.7,.2+.1*e,t*.9,.8,0,i*5+4)}
 return skinned(T,pos,col,idx);
}
// Rock turned on a wheel, then worn: [radius,height] from the top down. The top
// carries weed, the flank shows its beds.
export function mound(T,profile,{low,high,weed,seed=1,seg=44,rough=.16,lean=0,flat=.62,cover=2}){
 const pos=[],col=[],idx=[],A=new T.Color(low),B=new T.Color(high),W=new T.Color(weed||high),q=new T.Color(),rows=[];
 profile.forEach(([r,y],i)=>{if(!i){rows.push([r,y,0]);return}const [a,b]=profile[i-1],n=max(2,Math.round(Math.hypot(r-a,y-b)*3.2));for(let j=1;j<=n;j++){const f=j/n,s=f*f*(3-2*f);rows.push([a+(r-a)*s,b+(y-b)*f,i-1+f])}});
 const deep=profile.at(-1)[1],top=profile[0][1];
 rows.forEach(([r,y,k],i)=>{for(let j=0;j<seg;j++){const a=j/seg*2*PI,n=grainy(cos(a)*2.1+seed+9,y*1.5+sin(a)*2.1+9)*.65+grainy(cos(a)*5+seed+20,y*3.4+sin(a)*5+20)*.35-.5,R=r*(1+n*2*rough),g=(top-y)/(top-deep);
  pos.push(sin(a)*R+lean*g,y+(k<cover?n*.12:0),cos(a)*R*flat);const bed=.5+.5*sin(y*7+n*5);q.copy(A).lerp(B,max(0,min(1,.72-g*.55+n*.7+bed*.16)));if(weed)q.lerp(W,max(0,min(1,(cover-k)*2.2+n*3)));col.push(q.r,q.g,q.b)}
  if(i)for(let j=0;j<seg;j++){const a=(i-1)*seg+j,b=(i-1)*seg+(j+1)%seg;idx.push(a,a+seg,b,b,a+seg,b+seg)}});
 return skinned(T,pos,col,idx);
}
// The bell of a jellyfish: a dome that ends in soft scallops and folds inwards.
export function bell(T,{low,high,spot,lobes=9,seg=54}){
 const pos=[],col=[],idx=[],A=new T.Color(low),B=new T.Color(high),S=new T.Color(spot),q=new T.Color(),rows=[...range(13,i=>[i/12,1]),[.985,.9],[.9,.72],[.8,.4]];
 rows.forEach(([v,k],i)=>{for(let j=0;j<seg;j++){const a=j/seg*2*PI,f=v**3,c=cos(a*lobes),t=v*PI*.56,r=.58*sin(t)*k*(1+.05*c*f);pos.push(sin(a)*r,.64*cos(t)-(i>12?.02:0)-.055*f*(.5+.5*c),cos(a)*r);
  q.copy(B).lerp(A,Math.sin(min(1,v*1.25)*PI/2)).lerp(B,f*.8);const d=Math.hypot(((a*5/PI/2+.5)%1)-.5,(v-.42)*1.5);if(d<.16&&v<.7)q.lerp(S,.55);if(i>12)q.multiplyScalar(.7);col.push(q.r,q.g,q.b)}
  if(i)for(let j=0;j<seg;j++){const a=(i-1)*seg+j,b=(i-1)*seg+(j+1)%seg;idx.push(a,a+seg,b,b,a+seg,b+seg)}});
 return skinned(T,pos,col,idx);
}
// A leaf that bends and has a rib, for the sketches of plants under water.
const frond=(p,x,y,l,w,a,low,top,b=.5,bend=.5)=>{const X=cos(a),Y=sin(a),at=(f,s)=>{const h=s*w*.5*sin(PI*min(1,.06+.94*f)**.8),d=bend*l*f*f*.4-h;return [x+X*l*f-Y*d,y+Y*l*f+X*d]};for(let i=0;i<5;i++){const f=i/5,g=(i+1)/5;p.poly([at(f,0),at(f,1),at(g,1),at(g,0)],low,b);p.poly([at(f,0),at(g,0),at(g,-1),at(f,-1)],top,b)}};
// A bubble: clear at the centre, bright at the rim.
export const bubble=(T,color,power=.75)=>new T.Mesh(new T.SphereGeometry(1,40,28),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(color)},a:{value:power}},
 vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 n;uniform vec3 c;uniform float a;void main(){vec3 m=normalize(n);float r=1.-abs(m.z);gl_FragColor=vec4(c,a*(.1+.9*r*r)+.5*smoothstep(.93,.99,dot(m,normalize(vec3(-.5,.6,.62)))));\n#include <colorspace_fragment>\n}'}));
// Points are squares until told otherwise.
export const rounded=mat=>{mat.transparent=true;mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_particle_fragment>','{float r=length(gl_PointCoord-.5)*2.;diffuseColor.a*=smoothstep(1.,.6,r);}')};return mat};
// A bank of haze must be gone before its own upper edge.
const hush=o=>{const m=o.material;m.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(c,a*d*','gl_FragColor=vec4(c,a*d*smoothstep(1.,.72,p.y)*');return o};

// THE STORM POST. Snow on everything that holds still, work left on the deck.
export function stormPost({scene,T,c,heli,rotor,lens,lamp:lampX,car,dial}){
 const f=finisher(T,scene,{seed:c.seed}),{rnd,pick}=f,white='#eef8ff',blue='#b9d3ec',ink='#122342',warm='#ffc761';
 f.props(k=>{k.ball(white,[0,0,0],[2.3,.3,.52]);k.ball(blue,[.7,-.05,.08],[1.5,.24,.48]);k.ball(white,[-.9,-.03,.03],[1.2,.22,.5])},range(26,i=>[-12.6+i*1.78+rnd()*.4,.03,1.98,[.8+rnd()*.5,.7+rnd()*.5,1],rnd()*.2]));
 f.props(k=>{k.ball(white,[0,.02,0],[1.9,.42,.6]);k.ball(blue,[.6,0,.1],[1.1,.3,.5])},range(20,i=>[-12.6+i*2.35+rnd()*.8,.02,-1.72,.7+rnd()*.6,0]));
 f.props(k=>{for(let i=0;i<7;i++){const h=.18+.34*abs(sin(i*2.7));k.rod('#d9f4ff',[i*.24-.72,-h/2,0],[.055,h,.004],[PI,0,0],{seg:6})}},range(23,i=>[-12.1+i*2.02,-.04,2.12,[1,.8+rnd()*.7,1]]));
 f.props(k=>k.ball(white,[0,0,0],[.3,.13,.3]),range(12,i=>[-12+i*4,1.33,-1.85]));
 f.props(k=>k.ball(white,[0,0,0],[1.5,.1,.16]),range(13,i=>[-11.2+i*3.5+rnd(),1.16,-1.85,[.8+rnd()*.7,1,1]]));
 f.props(crate('#8a5a3c','#c58a55',white),[[-12.1,0,-1.1],[-11.15,0,-1.25,.86,.3],[-11.7,.98,-1.2,.72,.2],[-1.5,0,-1.35,.8,.2],[12.2,0,-1.3,.9,-.1],[20.4,0,-1.25,1,.2],[20.5,1,-1.25,.75,-.2],[28.6,0,-1.1,1.05]]);
 f.props(barrel('#2f6f86','#f1b548',white),[[-6.7,0,-1.3,.9],[-6,0,-1.45,1.05],[13.1,0,-1.35,1],[24,0,-1.3,.95],[29.6,0,-1.2,1.1]]);
 f.prop(k=>{for(let r=0;r<3;r++)for(let i=0;i<4-r;i++){const x=(i-(3-r)/2)*.42,y=.2+r*.36;k.rod('#7a4a31',[x,y,0],[.2,1],[PI/2,0,0],{seg:9});k.rod('#e2b27c',[x,y,.51],[.16,.03],[PI/2,0,0],{seg:9});k.ring('#b57f4e',[x,y,.53],[.085,.015],undefined,{seg:9})}k.ball(white,[0,1.18,0],[1.1,.3,1.1])},2.2,0,-1.25,.95,.1);
 f.props(k=>k.ball(white,[0,0,0],[1.75,.28,1.15]),[-9,-4,1].map(x=>[x,.6,-1]));
 // A stand is a cabinet: a louvred door, bolts, two feet.
 f.props(k=>{k.box('#2b456b',[0,.31,.56],[1.46,.44,.05],undefined,{cut:.015});for(let i=0;i<4;i++)k.box('#1a2d4d',[-.3,.19+i*.08,.59],[.7,.03,.03],undefined,{cut:.008});k.box('#ffc13a',[.42,.31,.59],[.34,.22,.02],undefined,{cut:.008}).box(ink,[.42,.31,.605],[.05,.15,.02],[0,0,-.5],{cut:0});for(const x of sides){k.box('#2d4d70',[x*.62,.03,.42],[.26,.08,.4],undefined,{cut:.02});for(const y of [.15,.47])k.ball('#9fb4c8',[x*.67,y,.59],[.05,.05,.03])}},[-9,-4,1].map(x=>[x,0,-1]));
 // Each coil hangs in a small hoist, not in mid-air.
 f.props(k=>{k.box('#2d4d70',[-.98,1.9,0],[.16,3.8,.2]).box('#2d4d70',[-.98,.12,0],[.5,.24,.7]).box('#2d4d70',[-.2,3.76,0],[1.75,.16,.2]).box('#2d4d70',[-.62,3.4,0],[.1,.95,.12],[0,0,-.8]).box('#ffc13a',[.62,3.76,0],[.12,.2,.24]).rod('#f1b548',[0,3.6,0],[.14,.12],[PI/2,0,0],{seg:14});k.ball(white,[-.2,3.87,0],[1.8,.16,.32])},[-9,-4,1].map(x=>[x,0,-1.35]));
 const chains=f.props(k=>{for(let i=0;i<5;i++)k.ring('#9db4c9',[0,.1+i*.115,0],[.05,.017],[0,i%2?PI/2:0,0],{seg:8});k.ring('#f1b548',[0,.02,0],[.09,.03],undefined,{arc:PI*1.4,seg:10})},[-9,-4,1].map(x=>[x,3.02,-1.2]));
 // A snowman with the post's old helmet, watching the line.
 f.prop(k=>{k.ball(white,[0,.42,0],[1.05,.9,1]).ball(white,[0,1.1,0],[.76,.72,.72]).ball(white,[0,1.66,0],[.56,.54,.54]).ball('#ef5033',[0,1.82,-.01],[.62,.4,.6]).box('#ffd35c',[0,1.82,.29],[.18,.14,.06],undefined,{glow:1}).rod('#ff8a35',[0,1.64,.37],[.055,.32,.005],[PI/2,0,0],{seg:7});
  for(const x of sides){k.ball(ink,[x*.11,1.72,.26],.065);k.rod('#5b3829',[x*.56,1.2,0],[.03,.62,.02],[0,0,-x*1.05],{seg:5})}for(const y of [1.02,1.2,.55])k.ball(ink,[0,y,.4],.07);k.ring('#37b7b0',[0,1.4,0],[.24,.075],[PI/2,0,0]).box('#37b7b0',[.15,1.18,.36],[.14,.42,.06],[0,0,.12])},-2.9,0,-1.2,.92,.25);
 // Cable drum, sledge, skis.
 f.prop(k=>{for(const z of sides){k.rod('#a4663d',[0,.7,z*.4],[.7,.1],[PI/2,0,0],{seg:26});k.ring('#6d3f2b',[0,.7,z*.46],[.58,.035],undefined,{seg:26}).rod('#6d3f2b',[0,.7,z*.46],[.17,.05],[PI/2,0,0],{seg:16}).rod(ink,[0,.7,z*.49],[.08,.04],[PI/2,0,0],{seg:12});for(let i=0;i<6;i++){const u=i*PI/3;k.ball('#c9d6e4',[cos(u)*.36,.7+sin(u)*.36,z*.46],.07)}for(let i=0;i<4;i++)k.box('#8a5233',[(i-1.5)*.3,.7,z*.455],[.02,1.15-.3*abs(i-1.5)**1.4,.012],undefined,{cut:0})}
  for(let i=0;i<7;i++)k.ring(i%2?'#31516e':'#3f688b',[0,.7,-.31+i*.103],[.47,.058],undefined,{seg:26});k.rod(ink,[0,.7,0],[.45,.7],[PI/2,0,0]).tube('#3f688b',[0,0,0],[[.5,.62,.12],[.66,.3,.16],[.95,.07,.3],[1.5,.05,.32]],.05).ball(white,[0,1.4,0],[.8,.2,.95]);for(const x of sides)k.box('#6d3f2b',[x*.42,.09,0],[.2,.18,.96],[0,0,x*.35])},14.95,0,-1.2,.95,.85);
 f.prop(k=>{for(const z of sides){k.tube('#d44b30',[0,0,0],[[-1,.2,z*.3],[-.85,.08,z*.3],[-.4,.06,z*.3],[.7,.06,z*.3],[1.08,.16,z*.3],[1.24,.4,z*.3],[1.08,.6,z*.3],[.9,.52,z*.3]],.048);for(const x of [-.6,.2])k.box('#6d3f2b',[x,.3,z*.3],[.08,.34,.08])}for(let i=0;i<4;i++)k.box('#c98f5a',[-.2,.48,-.3+i*.2],[1.7,.07,.16]);k.ball('#4d79a0',[-.3,.72,0],[1.2,.5,.6]);for(const x of [-.62,.02])k.ring('#f1b548',[x,.72,0],[.25,.03],[0,PI/2,0],{seg:16});for(const x of sides)k.ball('#3c6488',[-.3+x*.56,.72,0],[.16,.34,.4]);k.box('#d44b30',[1.02,.36,0],[.07,.07,.66])},18.3,0,-1.15,.95,-.1);
 f.prop(k=>{for(let i=0;i<3;i++)for(const s of sides){const x=i*.36+s*.07,col=['#f15a3a','#35b9ae','#f1b548'][i];k.box(col,[x,.98,0],[.1,1.96,.045],[0,0,s*.02],{cut:.02}).ball(col,[x-s*.02,1.97,.02],[.1,.2,.05]).box(white,[x,1.6,.028],[.1,.1,.02],undefined,{cut:0}).box(ink,[x,.72,.035],[.085,.22,.05],undefined,{cut:.015})}
  for(const y of [.42,1.3])k.box('#6d3f2b',[.36,y,-.07],[1.14,.11,.08]);for(const x of sides)k.box('#5b3829',[.36+x*.53,.72,-.09],[.1,1.44,.1]);k.ball(white,[.36,1.38,-.07],[1.1,.1,.16])},8.62,0,-1.3,.95);
 // Bulbs from the hut to the first pylon, warm against the blue.
 const bulbs=[...f.sag([3.1,3.2,-.5],[10,3.62,-.6],.55,13),...f.sag([-12,1.9,-1.8],[-4,1.9,-1.8],.35,13)];
 f.props(k=>k.ball(warm,[0,-.05,0],[.15,.18,.15],undefined,{glow:1}).rod(ink,[0,.065,0],[.05,.09],undefined,{seg:8}),bulbs.map(p=>p));
 for(const row of [bulbs.slice(0,13),bulbs.slice(13)])f.prop(k=>k.tube(ink,[0,0,0],row.map(p=>[p[0]-row[0][0],p[1]-row[0][1]+.11,p[2]-row[0][2]]),.018,undefined,{long:40,seg:5}),...row[0],1,0,0,undefined,{air:'strung between two posts'});
 for(const p of bulbs)if(rnd()<.55)f.halo('#ffa94a',p[0],p[1],p[2]+.1,1.3,1.3,.34);
 f.props(lamp('#1b3350','#1b3350','#ffd477'),[[-8,0,-1.6,1.05],[-12.9,0,-1.6,1.05],[12.4,0,-1.75,1.05],[24.6,0,-1.6,1.05],[30.6,0,-1.6,1.05]]);
 for(const x of [-8,-12.9,12.4,24.6,30.6]){f.halo('#ffb151',x,2.46,-1.2,4.4,4.4,.5);f.props(k=>k.ball(white,[0,0,0],[.7,.2,.7]),[[x,3.02,-1.6]])}
 f.halo('#ff9d43',5.23,1.7,-.4,3.4,3.2,.34);
 // The radio: a dial behind brass, two knobs with a pointer, a grille, a cable to the mast.
 f.prop(k=>{k.box('#2b456b',[0,1.36,0],[1.76,2.28,.05],undefined,{cut:.02});for(const y of sides)k.box('#d8a54a',[-.23,1.98+y*.33,.09],[1.46,.07,.12],undefined,{cut:.02});for(const x of sides)k.box('#d8a54a',[-.23+x*.7,1.98,.09],[.07,.72,.12],undefined,{cut:.02});for(let i=0;i<9;i++)k.box('#16243d',[-.75+i*.13,1.98-(i%4?0:.03),.175],[.022,i%4?.12:.2,.01],undefined,{glow:1,cut:0});k.box('#fff6df',[-.05,1.98,.18],[.03,.44,.01],undefined,{glow:1,cut:0});
  for(const x of [-.49,.21]){k.rod('#d8a54a',[x,1.36,.05],[.2,.05],[PI/2,0,0],{seg:22}).rod('#f0f4fa',[x,1.36,.11],[.15,.12,.13],[PI/2,0,0],{seg:22}).box('#d8432f',[x+.05,1.42,.175],[.03,.12,.015],[0,0,-.7],{cut:0});for(let i=0;i<7;i++){const a=-.7+i*.76;k.box('#9fb4c8',[x+sin(a)*.25,1.36+cos(a)*.25,.03],[.02,.05,.015],[0,0,-a],{cut:0})}}
  k.rod('#16243d',[-.14,.72,.03],[.36,.04],[PI/2,0,0],{seg:28}).ring('#d8a54a',[-.14,.72,.05],[.37,.03],undefined,{seg:28});for(let i=-3;i<=3;i++)k.box('#5f7da0',[-.14,.72+i*.09,.06],[2*Math.sqrt(.34**2-(i*.09)**2),.028,.03],undefined,{cut:.008});for(let i=0;i<3;i++)k.ball(['#ff5a37','#ffc13a','#78ffab'][i],[.68,1.62-i*.2,.05],.1,undefined,{glow:1}).ring('#9fb4c8',[.68,1.62-i*.2,.03],[.065,.015],undefined,{seg:12});for(let i=0;i<2;i++)k.box('#c9d6e4',[.68,.86-i*.24,.05],[.07,.15,.08],[.4,0,0],{cut:.02});for(const x of sides)for(const y of [.32,2.4])k.ball('#9fb4c8',[x*.8,y,.03],[.07,.07,.04])},6.73,0,-.56);
 // Light from the windows lies on the planks.
 f.props(k=>{for(let i=0;i<9;i++){const h=.14+.3*abs(sin(i*1.9));k.rod('#d9f4ff',[i*.62-2.5,-h/2,0],[.05,h,.004],[PI,0,0],{seg:6})}k.ball(white,[-1.3,.15,.05],[2.6,.3,.3]).ball(white,[1.4,.13,.05],[2.4,.28,.3])},[[5.75,2.76,-.72]]);
 f.props(k=>{k.box('#4a5f7c',[0,.16,0],[1.15,.32,1]).box('#5d7593',[0,.4,0],[.86,.2,.8]).box('#142b47',[0,1.45,0],[.4,1.95,.36]);for(let i=0;i<5;i++)k.box('#ffc13a',[0,.72+i*.37,0],[.43,.19,.39],undefined,{cut:.03});for(const x of sides)k.ball('#c9d6e4',[x*.32,.36,.44],.11);
  for(let i=0;i<4;i++)k.lathe(i%2?'#e9f3f7':'#c5d8e4',[0,2.5+i*.17,0],[[.12,0],[.3-.02*i,.05],[.3-.02*i,.1],[.13,.17]],undefined,{seg:16});k.rod('#c77b3f',[0,3.25,0],[.1,.2,.14],undefined,{seg:12}).ring('#e79b52',[0,3.36,0],[.2,.05],[PI/2,0,0],{seg:16}).ball('#d9ffff',[0,3.5,0],.36,undefined,{glow:1});
  k.rod('#142b47',[0,1.58,.225],[.4,.04],[PI/2,PI,0],{seg:3,flat:true}).rod('#ffc13a',[0,1.58,.245],[.33,.05],[PI/2,PI,0],{seg:3,flat:true}).box('#142b47',[.025,1.66,.28],[.055,.17,.02],[0,0,-.45],{cut:0}).box('#142b47',[0,1.585,.28],[.14,.04,.02],[0,0,.35],{cut:0}).box('#142b47',[-.025,1.51,.28],[.055,.17,.02],[0,0,-.45],{cut:0}).ball(white,[-.35,.36,.1],[.5,.2,.7]).ball(white,[.4,.34,-.1],[.4,.16,.6]);k.ring('#142b47',[.36,.62,.2],[.3,.035],[0,0,-1.2],{arc:PI,seg:12})},[[10,0,-.8],[22,0,-.8,1,PI*0]]);
 f.arc('#5ff4ff',10.12,3.5,21.88,3.5,-.62,{drop:.85,wild:.92});
 const poles=[10,22].map(x=>f.halo('#6df6ff',x,3.5,-.5,3.2,3.2,.5)),spill=f.halo('#4fdcff',16,.35,-.3,12.5,1.9,.42);
 // The searchlight: a drum on a yoke, a ribbed glass, fins at the back.
 f.prop(k=>{k.box('#23405f',[0,.1,0],[1.5,.2,1.1]).box('#1b3350',[0,.55,0],[.46,.8,.46]);for(const x of sides)k.box('#2d4d70',[x*.4,.42,0],[.12,.8,.3],[0,0,x*.5]);k.rod('#f1b548',[0,.98,0],[.42,.12],undefined,{seg:16});for(const z of sides)k.box('#2d4d70',[0,1.42,z*.66],[.24,1,.1]);k.box('#2d4d70',[0,1.02,0],[.3,.12,1.4]).ball(white,[-.4,.24,.3],[.8,.18,.5]).ball(white,[.5,.22,-.2],[.6,.16,.5])},lampX,0,-.3);
 f.prop(k=>{k.rod(c.accent,[-.02,0,0],[.62,.92],[0,0,PI/2],{seg:22}).rod('#23405f',[.5,0,0],[.5,.2,.56],[0,0,-PI/2],{seg:22});for(let i=0;i<4;i++)k.rod('#1b3350',[.64+i*.11,0,0],[.42-.05*i,.05],[0,0,PI/2],{seg:18});k.ring('#f1b548',[-.5,0,0],[.62,.09],[0,PI/2,0],{seg:26}).ring('#f1b548',[.34,0,0],[.62,.04],[0,PI/2,0],{seg:26}).rod('#fffbe2',[-.56,0,0],[.55,.05],[0,0,PI/2],{seg:26,glow:1});for(let i=-2;i<=2;i++)k.box('#ffe9a8',[-.6,i*.2,0],[.03,.045,1.05*Math.sqrt(1-(i*.36)**2)],undefined,{cut:0,glow:1});for(const z of sides)k.rod('#f1b548',[0,0,z*.68],[.12,.12],[PI/2,0,0],{seg:12});k.box('#23405f',[.05,.7,0],[.5,.12,.12]).ball(white,[.05,.66,0],[.8,.16,.6])},0,0,0,1,0,0,lens);
 f.halo('#fff0b0',-.62,0,.4,2.6,2.6,.45,lens);
 const beam=f.beam('#ffe7a0',12.6,.55,1.75,lens);
 f.prop(k=>{k.box('#23405f',[0,0,0],[.5,.3,.5]).rod('#f1b548',[0,.16,.3],[.26,.12],[PI/2,0,0],{seg:20}).ring('#23405f',[0,.16,.37],[.2,.03],undefined,{seg:20}).rod('#23405f',[0,.16,.39],[.07,.05],[PI/2,0,0],{seg:10});k.rod(ink,[-1.5,-1.3,.3],[.03,2.6],undefined,{seg:6}).box('#8a9bb0',[-1.5,-2.8,.3],[.44,.62,.4]).box('#6c7f96',[-1.5,-2.66,.3],[.48,.08,.44]).ring('#23405f',[-1.5,-2.42,.3],[.08,.025]).rod('#f1b548',[-1.5,.02,.3],[.16,.1],[PI/2,0,0],{seg:16})},8.55,8.6,-2.9);
 // The cable car earns a door, a skirt, a hanger with two wheels.
 f.prop(k=>{k.box('#8f2a2c',[0,-.86,.1],[3.42,.3,1.66]).box('#ffd9a0',[0,-.62,.83],[3.36,.07,.04],undefined,{cut:0});for(const x of [-1.52,-.5,.5,1.52])k.box('#a5342f',[x,.1,.86],[.13,1.16,.12]);for(const y of [-.42,.64])k.box('#a5342f',[0,y,.86],[3.3,.12,.12]);k.rod('#ffd35c',[.36,-.62,.93],[.045,.16],undefined,{seg:7}).ball(white,[-.6,1.04,.1],[2.3,.26,1.7]).ball(white,[.9,1.02,.1],[1.7,.22,1.6]);for(let i=0;i<8;i++)k.rod('#d9f4ff',[-1.6+i*.46,.6-.08*abs(sin(i*2)),1],[.045,.26,.004],[PI,0,0],{seg:6});k.box('#23405f',[0,1.62,0],[1,.12,.2]);for(const x of sides)k.rod('#f1b548',[x*.42,1.82,.02],[.18,.14],[PI/2,0,0],{seg:16}).rod('#23405f',[x*.42,1.82,.11],[.07,.05],[PI/2,0,0],{seg:10});for(const x of sides)k.ball('#ff5a37',[x*1.6,-.86,.95],.2,undefined,{glow:1})},0,0,0,1,0,0,car);
 // Behind the glass: the far windows, a lamp, straps, the back of a bench.
 f.prop(k=>{for(const x of [-1,0,1]){k.box('#ffe39a',[x,.3,.85],[.62,.46,.012],undefined,{glow:1,cut:0}).box('#c56f22',[x,-.2,.85],[.85,.32,.012],undefined,{glow:1,cut:0}).box('#a65718',[x,-.05,.855],[.85,.05,.012],undefined,{glow:1,cut:0}).box('#fff3c4',[x,.56,.856],[.3,.05,.012],undefined,{glow:1,cut:0});for(const s of sides)k.box('#8a4a1a',[x+s*.27,.42,.857],[.025,.2,.012],undefined,{glow:1,cut:0}).ring('#8a4a1a',[x+s*.27,.29,.857],[.045,.012],undefined,{glow:1,seg:10})}},0,0,0,1,0,0,car);
 // A floor to stand on and a front rail that hides the boots.
 f.prop(k=>{k.box('#23405f',[0,-1.02,.95],[3.3,.12,2]).box('#d8432f',[0,-.7,1.72],[3.36,.62,.1]).box('#ffd9a0',[0,-.42,1.78],[3.4,.07,.05],undefined,{cut:0});for(const x of [-1.1,0,1.1])k.box('#a5342f',[x,-.72,1.79],[.09,.5,.04],undefined,{cut:.01})},0,0,0,1,0,0,car);
 f.halo('#ffb84a',0,.1,1.2,5.6,3.6,.34,car);
 // The helicopter: one hull from nose to tail, everything else laid on its skin.
 const hull=[[-1.86,.02,-.3,-.22],[-1.7,.32,-.56,.1],[-1.3,.6,-.76,.52],[-.7,.8,-.87,.86],[.1,.86,-.9,1],[.8,.76,-.82,.98],[1.35,.48,-.42,.84],[2,.27,.04,.7],[3,.19,.28,.68],[4,.13,.48,.74],[4.42,.05,.56,.7]];
 const fin=[[-.55,.03,-.02,.3],[-.3,.06,-.06,.5],[.2,.07,.06,.6],[.8,.06,.32,.72],[1.12,.02,.5,.74]],blade=[[.12,.05,-.03,.03],[.5,.13,-.03,.04],[2.6,.13,-.02,.03],[3.35,.1,-.01,.02],[3.5,.03,0,.01]];
 const cream='#fff3d8',navy='#1d3a5a',steel='#dfe9f2';
 f.prop(k=>{
  k.loft('#e8503a',[0,0,0],hull,undefined,{long:46,seg:36}).loft(cream,[0,0,0],hull,undefined,{long:46,seg:20,arc:[PI+.5,2*PI-.5],swell:.012}).loft('#f1b548',[0,0,0],hull,undefined,{long:46,seg:4,arc:[-.5,-.36],swell:.02,span:[-1.8,4.3]}).loft('#f1b548',[0,0,0],hull,undefined,{long:46,seg:4,arc:[PI+.36,PI+.5],swell:.02,span:[-1.8,4.3]});
  // Windscreen, two side windows, a door line and a paw for the station.
  k.skin(navy,[0,0,0],hull,[-1.66,-.62],[-.2,1.36],undefined,{swell:.03}).skin('#5fb7dc',[0,0,0],hull,[-1.58,-.7],[-.1,1.26],undefined,{swell:.045}).skin('#c9f5ff',[0,0,0],hull,[-1.32,-1.02],[.42,1.14],undefined,{swell:.055,corner:3}).skin('#c9f5ff',[0,0,0],hull,[-.95,-.85],[.42,1.14],undefined,{swell:.055,corner:3});
  k.skin('#b93527',[0,0,0],hull,[-.5,.5],[-.86,1.02],undefined,{swell:.014,corner:7}).skin('#f0604a',[0,0,0],hull,[-.45,.45],[-.8,.97],undefined,{swell:.024,corner:7});
  for(const [a,b] of [[-.36,.36],[.62,1.02]])k.skin(navy,[0,0,0],hull,[a,b],[.08,.88],undefined,{swell:.032}).skin('#5fb7dc',[0,0,0],hull,[a+.05,b-.05],[.14,.81],undefined,{swell:.045}).skin('#c9f5ff',[0,0,0],hull,[a+.1,a+.1+(b-a)*.22],[.24,.74],undefined,{swell:.052,corner:3});
  k.rod(steel,[.34,-.1,.9],[.028,.16],[0,0,PI/2]);
  k.skin(cream,[0,0,0],hull,[.62,1.02],[-.36,.02],undefined,{swell:.03,corner:2}).skin(navy,[0,0,0],hull,[.75,.89],[-.27,-.13],undefined,{swell:.045,corner:2});for(const [x,v] of [[.72,-.1],[.82,-.06],[.92,-.1]])k.skin(navy,[0,0,0],hull,[x-.035,x+.035],[v-.045,v+.045],undefined,{swell:.045,corner:2});
  // Engine cowl, exhaust, mast.
  const cowl=[[-.62,.06,.86,.96],[-.4,.3,.8,1.12],[.2,.42,.76,1.24],[.9,.36,.74,1.16],[1.36,.12,.76,.94]];k.loft('#c23f2f',[0,0,0],cowl,undefined,{long:26});for(let i=0;i<4;i++)k.skin(navy,[0,0,0],cowl,[.3+i*.14,.37+i*.14],[.1,.62],undefined,{swell:.015,corner:4});
  k.rod(navy,[1.2,1,.3],[.1,.34,.12],[PI/2,0,-.5]).rod('#8fa9c4',[0,1.28,0],[.1,.24]);
  // Swept fin, tailplane, tail-rotor hub.
  k.loft('#e8503a',[4.55,1,0],fin,[0,0,PI/2],{long:18,seg:18}).loft(cream,[4.55,1,0],fin,[0,0,PI/2],{long:6,seg:18,span:[.62,1.1],swell:.012});for(const z of sides)k.loft('#c23f2f',[3.4,.56,z*.12],[[0,.24,-.04,.04],[.5,.19,-.03,.03],[.8,.1,-.015,.015]],[0,-z*PI/2,0],{long:10,seg:14});
  k.rod(navy,[4.3,.98,.12],[.07,.2],[PI/2,0,0]);
  // Skids on bent tubes, a winch under the belly.
  for(const z of sides){k.tube(steel,[0,0,0],[[-1.62,-1.14,z*.7],[-1.42,-1.32,z*.72],[-1,-1.36,z*.72],[.4,-1.36,z*.72],[1.3,-1.36,z*.72]],.055).ball(steel,[1.3,-1.36,z*.72],.13);for(const x of [-.72,.62])k.tube(navy,[0,0,0],[[x,-.78,z*.2],[x,-.94,z*.5],[x,-1.33,z*.72]],.045)}
  k.box(navy,[0,-.94,.1],[.42,.16,.34]).rod('#f1b548',[0,-1.02,.1],[.13,.3],[PI/2,0,0]);
  k.lathe(navy,[-1.42,-.72,.18],[[0,0],[.15,.02],[.17,.12],[.1,.2]],[0,0,.7]).ball('#fff0b0',[-1.5,-.74,.2],.2,undefined,{glow:1}).ball('#ff5a37',[3.93,2.12,0],.13,undefined,{glow:1}).ball('#78ffab',[.1,-.7,.8],.09,undefined,{glow:1});
 },0,0,0,1,0,0,heli,{air:'it flies'});
 f.prop(k=>{for(let i=0;i<4;i++){const r=[0,i*PI/2,0];k.loft('#2b4a6d',[0,0,0],blade,r,{long:12,seg:12}).loft('#f1b548',[0,0,0],blade,r,{long:3,seg:12,span:[3.02,3.34],swell:.012})}k.rod('#8fa9c4',[0,.02,0],[.2,.16]).ball('#f1b548',[0,.14,0],[.26,.18,.26])},0,0,0,1,0,0,rotor,{air:'it flies'});
 const tail=f.at(new T.Group(),4.3,.98,.26,heli);f.prop(k=>{for(let i=0;i<3;i++)k.loft(steel,[0,0,0],[[.04,.02,-.05,.05],[.2,.02,-.08,.08],[.6,.012,-.06,.06],[.68,.008,-.02,.02]],[0,0,i*PI*2/3],{long:8,seg:10});k.ball('#f1b548',[0,0,.04],.15)},0,0,0,1,0,0,tail,{air:'it flies'});
 // What the eye keeps of a turning blade: a thin disc, brighter at its rim.
 const swirl=(r,power,parent)=>{const o=new T.Mesh(new T.RingGeometry(.2,r,64,1),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:f.time,r:{value:r},a:{value:power}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;uniform float t,r,a;void main(){float d=length(p)/r,k=atan(p.y,p.x);float s=.55+.45*sin(k*4.+t*9.);gl_FragColor=vec4(vec3(.8,.93,1.),a*(.3+.7*s*d+.8*smoothstep(.9,.97,d))*smoothstep(1.,.985,d));\n#include <colorspace_fragment>\n}'}));parent.add(o);return o};
 swirl(3.5,.3,rotor).rotation.x=PI/2;swirl(.68,.42,tail);
 f.halo('#fff0b0',-1.6,-.76,.4,1.7,1.7,.7,heli);
 // Screws, a bezel and a pilot lamp on the radio.
 f.prop(k=>{for(const x of sides)for(const y of sides)k.rod('#8fa9c4',[x*4.3,y*.9,.24],[.1,.06],[PI/2,0,0],{seg:10}).box('#223c5a',[x*4.3,y*.9,.28],[.13,.025,.01],[0,0,.6],{cut:0});for(const y of [.8,-.62])k.box('#4a6f91',[0,y,.27],[8.4,.06,.08],undefined,{cut:.02});for(const x of sides)k.box('#4a6f91',[x*4.18,.09,.27],[.06,1.46,.08],undefined,{cut:.02});k.ball('#78ffab',[3.6,-.84,.3],.16,undefined,{glow:1}).ball(white,[-1.5,1.14,0],[3.6,.2,.5]).ball(white,[2,1.13,0],[3.2,.17,.5]);for(let i=0;i<6;i++)k.box('#0d1c33',[1.4+i*.16,-.84,.23],[.06,.2,.04],undefined,{cut:.01})},0,0,0,1,0,0,dial,{air:'a gauge'});
 // Pines in front of the trestle, tops only: the post hangs over a drop.
 hush(f.mist('#9dbbe6',10,-1.2,-4.4,84,6.4,.62,.05));hush(f.mist('#8fb0e2',10,-2.5,3.2,84,3.6,.5,-.07));
 const row=(gap,vary)=>{const list=[];for(let x=-14;x<33;x+=gap+rnd()*vary)list.push(x);return list};
 grove(T,scene,fir(T,{low:'#143a66',high:'#2d6aa6',snow:'#dcebfb',seed:5}),row(.85,.8).map((x,i)=>{const h=4.1+rnd()*1.5;return [x,-5.4-rnd()*.8,4.6,[h*1.25,h,h*1.25],i*1.3]}));
 grove(T,scene,fir(T,{low:'#0e2240',high:'#23486f',snow:'#8fb0d2',seed:11}),row(1.2,1.1).map((x,i)=>{const h=4.2+rnd()*.9;return [x,-6.3-rnd()*.4,6,[h*1.2,h,h*1.2],i*2.1]}));
 grove(T,scene,fir(T,{low:'#3a5788',high:'#5f80b4',seed:7,tiers:9,lobes:7}),row(1.3,1.2).map((x,i)=>{const h=4.6+rnd()*1.6;return [x,-7.6-rnd()*.5,-5,[h*1.1,h,h*1.1],i*1.9]}));
 f.finish({haze:'#8aa4d8',near:-5.5,far:-26,low:-4,high:5,air:.42,grain:.2,shade:.55});calm(scene);
 const tick=f.tick;f.beam=beam;f.tick=(t,x)=>{tick(t,x);poles.forEach((h,i)=>h.scale.setScalar(1+.07*sin(t*5+i*2)));spill.position.x=16+1.6*sin(t*1.3);tail.rotation.z=t*33};
 return f;
}

// THE FOLDED SKY. Two shores that share one garden, right way up and upside down.
export function foldedSky({scene,T,c,Y,edge}){
 const f=finisher(T,scene,{seed:c.seed}),{rnd,pick}=f,stone='#6a527e',pale='#a58fb4',gold='#ffd77d';
 const flip=(x,y,z,s=1,turn=0)=>y>0?[x,y,z,s,turn,PI]:[x,y,z,s,turn];
 const spots=(list,s=1,z=-1)=>list.flatMap(([x,k=1])=>[flip(x,-Y,z,s*k),flip(-x,Y,z,s*k)]);
 // One house on each shore, the second one hanging from the sky. Its wall is a
 // separate piece, or the creases around it would darken the whole face.
 const homes=[flip(-9.42,Y,-1.19),flip(9.42,-Y,-1.19)];f.props(k=>k.box('#ffbe80',[0,1,0],[3.3,2,.7]),homes);
 f.props(k=>{const wood='#ffc084',plank='#d98c58',beam='#7d4a60',dark='#3a2b50';
  k.box('#8a7398',[0,.09,.06],[3.46,.18,.82]);for(let i=1;i<7;i++)k.box(plank,[0,.18+i*.26,.352],[3.28,.022,.02],undefined,{cut:0});for(const s of sides)k.box(beam,[s*1.62,1.08,.06],[.14,1.84,.74],undefined,{cut:.03});
  // Boards fill the gable right up to the rafters.
  for(let i=0;i<6;i++){const y=2.03+i*.105;k.box(i%2?plank:wood,[0,y,0],[2*(2.69-y)/.4466,.107,.66],undefined,{cut:.012})}k.box(beam,[0,2,.35],[3.1,.1,.08],undefined,{cut:.02}).ring(beam,[0,2.27,.35],[.14,.035],undefined,{seg:18}).rod('#ffe59a',[0,2.27,.34],[.13,.03],[PI/2,0,0],{seg:16,glow:1});
  for(const s of sides){k.box(dark,[s*.92,2.38,0],[2.4,.2,1.3],[0,0,-s*.42]).box('#c98a5e',[s*.92,2.33,.66],[2.4,.15,.05],[0,0,-s*.42],{cut:.02});for(let i=0;i<5;i++)k.box(i%2?'#5b4377':'#68508a',[s*(.24+i*.42),2.78-i*.187,.02],[.5,.08,1.38],[0,0,-s*.37],{cut:.025});
   k.box(dark,[s*1.14,1.2,.36],[.74,.88,.08]).box('#ffe59a',[s*1.14,1.2,.4],[.56,.7,.05],undefined,{glow:1,cut:.01}).box(dark,[s*1.14,1.2,.44],[.05,.72,.03],undefined,{cut:0}).box(dark,[s*1.14,1.28,.44],[.58,.045,.03],undefined,{cut:0}).box('#8b5a5c',[s*1.14,.7,.5],[.86,.16,.26]);for(let i=0;i<4;i++)k.ball('#3f9d95',[s*1.14+(i-1.5)*.2,.8,.52],[.22,.14,.18]);for(let i=0;i<3;i++)k.ball(['#ff8b76','#ffd77d','#ff6f91'][i],[s*1.14+(i-1)*.24,.89,.55],.17)}
  k.rod(dark,[0,2.83,0],[.11,1.42],[PI/2,0,0],{seg:12});
  k.box(dark,[0,.96,.36],[1.1,1.72,.08]).box('#b8653f',[0,.94,.39],[.9,1.6,.06]);for(const y of [.6,1.32])k.box('#d98a58',[0,y,.425],[.66,.52,.03],undefined,{cut:.012});k.ball(gold,[.34,.94,.47],.11).box('#9c84ac',[0,.07,.62],[1.3,.14,.5]);
  k.box('#8f5f78',[1.02,2.8,-.1],[.42,1.1,.42]).box(dark,[1.02,3.36,-.1],[.56,.13,.56]).box('#6c4660',[1.02,3.08,-.1],[.47,.06,.47],undefined,{cut:.02})},homes);
 f.props(lamp('#3a2b50','#3a2b50','#ffe08a'),spots([[-11.2],[-4.45],[4.4]],.82,-1.15));
 for(const x of [-11.2,-4.45,4.4]){f.halo('#ffc46b',x,-Y+1.92,-.8,3.2,3.2,.36);f.halo('#ffc46b',-x,Y-1.92,-.8,3.2,3.2,.36)}
 f.props(k=>{for(const s of sides)k.box('#4a3560',[s*.52,.22,0],[.12,.44,.4]);for(let i=0;i<3;i++)k.box('#da8855',[0,.47,-.16+i*.16],[1.4,.08,.13]);for(let i=0;i<2;i++)k.box('#da8855',[0,.76+i*.19,-.26],[1.4,.14,.06])},spots([[-8.6],[6.7,.95]],.9,-1.2));
 f.props(k=>{for(let i=0;i<6;i++){const a=i*1.05;k.stone(i%2?pale:stone,[cos(a)*.36,.13,sin(a)*.2],[.4,.32,.34],[a,a,0])}},spots([[-5.6],[-10.2,.8],[8.1,.9],[11.2]],1,.95));
 // Trees with a trunk, boughs and leaves; shrubs that sit in the grass.
 const woods=[[-5.75,1],[-7.2,.82],[-10.1,1.08],[5.5,.94]].flatMap(([x,s],i)=>[[x,-Y,-1.45,s,0,0,i],[-x,Y,-1.45,s,0,PI,i+4]]);
 f.props(k=>{const bark='#5a3d5e';k.tube(bark,[0,0,0],[[-.02,-.04,0],[.05,.36,0],[-.03,.72,.02],[.06,1.12,0]],.062,undefined,{seg:7,long:7}).tube(bark,[0,0,0],[[0,.6,.02],[-.16,.84,.05],[-.34,1,.03]],.036,undefined,{seg:6,long:5}).tube(bark,[0,0,0],[[-.01,.74,.02],[.17,.92,.05],[.34,1.02,.02]],.034,undefined,{seg:6,long:5});for(let i=0;i<4;i++)k.ball(bark,[cos(i*1.6)*.07,.02,sin(i*1.6)*.07],[.13,.1,.13])},woods.map(w=>w.slice(0,6)));
 const canopy=(colors,seed,list)=>{grove(T,scene,leafed(T,{colors,seed,lumps:[[0,.05,0,.86,.8,.8],[-.6,-.2,.1,.6,.52,.56],[.62,-.14,.06,.58,.52,.56],[.12,.42,0,.62,.48,.56]]}),list).userData.low=true};
 const tuft=(dx,dy,r,keep)=>woods.filter(w=>keep(w[6])).map(([x,y,z,s,,roll=0,i])=>{const u=y>0?-1:1;return [x+dx*s*u,y+dy*s*u,z+.05,[r*s,r*s*.92,r*s],i*1.7,roll]});
 canopy(['#8c2f5a','#d8567a','#ff8d97','#ffc3b6'],2,tuft(.02,1.36,.66,i=>i%2===0));canopy(['#a3452f','#e07a45','#ffb063','#ffdc9a'],4,tuft(.02,1.36,.66,i=>i%2===1));
 grove(T,scene,crown(T,{low:'#2a6f76',high:'#66c4ae',seed:3,puffs:8,tall:.8,seg:14,leaves:36,size:.24}),[-11.75,-9.5,-6.4,-4,3.95,5.95,7.45,11.45].flatMap((x,i)=>[1,-1].map(u=>{const r=.34+.13*wild(i,u+3);return [x*u,(-Y+r*.35)*u,-1.55+.2*(i%2),[r*1.15,r,r],i,u<0?PI:0]}))).userData.low=true;
 // Grass at the lips of both shores, bells and vines below.
 f.sketch(1.62,p=>{for(const u of [1,-1])for(const s of sides)for(let i=0;i<64;i++){const x=s*(edge+.15+rnd()*8.2),y=-Y*u,h=(.13+rnd()*.24)*u;p.blade(x,y-.05*u,h,.075,(rnd()-.5)*.2,'#2e7f86',pick(['#5cc9b0','#8ee6bd','#49b6a5']));if(i%7===0){const h2=(.3+.1*(i%3))*u,tone=pick(['#ff8b76','#ffe08a','#ff7da0']);p.line(x,y-.06*u,x+.03,y+h2,.045,.04,'#2e7f86',0,.5);p.leaf(x+.01,y+h2*.45,.16,.09,u>0?.7:-.7,'#49b6a5',.3);for(let a=0;a<5;a++)p.disc(x+.03+.07*sin(a*1.257),y+h2+.07*cos(a*1.257),.052,tone,.5,6);p.disc(x+.03,y+h2,.04,tone==='#ffe08a'?'#ff8b76':'#fff0b0',.5,8)}}},{sway:.07});
 f.sketch(1.7,p=>{for(const u of [1,-1])for(const s of sides)for(let i=0;i<15;i++){const x=s*(edge+.3+i*.56+rnd()*.3),l=.5+rnd()*1.25;let px=x,py=-(Y+.5)*u;for(let j=1;j<=6;j++){const X=x+sin(j*1.1+i)*.07,Y1=-(Y+.5+l*j/6)*u;p.line(px,py,X,Y1,.035,.03,'#2f6d7d',(j-1)/6,j/6);p.leaf(X,Y1,.2,.13,(j%2?.4:2.7)-(u<0?0:PI*.0),j%2?'#3f9d95':'#58bda5',j/6);px=X;py=Y1}if(i%3===0)p.disc(px,py-.05*u,.09,'#ffb389',1,7)}},{sway:.1});
 // Islands adrift behind the gap, some the wrong way up.
 const isle=k=>{k.lathe('#58a99c',[0,-.06,0],[[0,-.1],[1.2,-.12],[1.5,-.02],[1.52,.08],[1.36,.17],[0,.2]],undefined,{seg:26});k.box('#ffc48c',[-.35,.52,0],[.8,.8,.7]).rod('#4a3560',[-.35,1.15,0],[.75,.55,.02],[0,PI/4,0],{seg:4,flat:true}).box('#fff0a8',[-.35,.52,.37],[.24,.32,.04],undefined,{glow:1});for(const [x,s] of [[.6,1],[1,.7]])k.rod('#4a3560',[x,.4*s,.1],[.05,.7*s]).ball('#f0766c',[x-.16*s,.88*s,.1],[.5*s,.48*s,.5*s]).ball('#ff9a80',[x+.12*s,.98*s,.14],[.56*s,.54*s,.5*s]).ball('#ffb090',[x-.02*s,1.18*s,.12],[.42*s,.36*s,.4*s])};
 const isles=[[-2.55,-5.05,-6.5,.72,0],[2.7,-5.5,-7,.5,0],[-2.3,4.6,-7,.62,PI],[2.9,5.15,-6.5,.5,PI]].map(([x,y,z,s,r])=>f.prop(isle,x,y,z,s,.3,r,undefined,{air:'adrift by design'}));
 isles.forEach((g,i)=>{const o=ridge(T,[[-.75,1.05,.8],[.1,1.9,.95],[.85,1.2,.7]],{from:-1.5,to:1.5,foot:-.02,cols:34,rows:7,fat:1.5,lean:.3,rock:'#8a6da6',shade:'#463463',cap:'#4b9a93',root:.16,torn:.35,strata:1.6,rough:.24,haze:'#d9b3d6',air:i<2?.35:0,low:-9,high:-5,seed:i*3+1});const up=i>1,z=[.72,.5,.62,.5][i];o.scale.setScalar(z);o.rotation.z=up?0:PI;o.position.set(0,up?.06*z:-.06*z,0);g.add(o)});
 for(const [x,y,h] of [[11.55,-6.1,4.8],[-11.55,-6.1,4.8]])f.fall('#8fe3ef',x,y,1.75,.62,h);
 f.props(k=>{k.box('#8a7398',[0,0,0],[.96,.24,.62]);for(const s of sides)k.box('#a58fb4',[s*.42,.14,.02],[.14,.18,.64]);k.box('#bff1f4',[0,.13,.06],[.68,.05,.6],undefined,{glow:1,cut:.02})},[[11.55,-Y-.36,1.5],[-11.55,-Y-.36,1.5]]);
 f.halo('#ffe6b0',1.76,.54,-14.5,12,12,.13);f.shafts('#ffe2b0',0,-.6,-7.5,15,12,.2,-.35);
 hush(f.mist('#ffc7b8',0,-5.4,-8.4,30,5.6,.7,.05));hush(f.mist('#b6a1e0',0,-6.5,2.6,30,3.2,.5,-.06));
 const flock=f.sketch(-9,p=>{for(let i=0;i<9;i++){const x=i*.55-(i%3)*.2,y=(i%4)*.34;for(const s of sides)p.poly([[x,y],[x+s*.2,y+.1],[x+s*.13,y+.02]],'#5d4a80',s*.4)}},{sway:.1,speed:6});
 f.finish({haze:'#ffb9a6',near:-6,far:-13,low:-7,high:2.5,air:.75,grain:.22,shade:.6});calm(scene);
 const tick=f.tick;f.tick=t=>{tick(t);isles.forEach((g,i)=>{g.position.y+=.0016*sin(t*.6+i*2)});flock.position.x=((t*.5+4)%30)-16;flock.position.y=2.1+.3*sin(t*.3)};
 return f;
}

// THE REEF. A drowned temple, a kelp forest and light that never stops moving.
export function drownedTemple({scene,T,c}){
 const f=finisher(T,scene,{seed:c.seed}),{rnd,pick}=f;
 const sand='#d9c48e';
 f.props(k=>{k.ball(sand,[0,0,0],[9,1.4,2]);k.ball('#c0b588',[2.6,.05,.3],[6,1.1,1.8])},[[-9,-6.25,-3.6],[-1.5,-6.45,-3.4,[1.1,1,1]],[6,-6.2,-3.6],[12.4,-6.3,-3.4]]);
 // One bed of sand under everything, not four islands of it.
 scene.add(ridge(T,range(9,i=>[-13+i*3.3+rnd(),-5.62-.22*rnd(),5.2]),{from:-13,to:13,foot:-8,cols:150,rows:8,fat:2,lean:.2,rock:'#cbb988',shade:'#5f8a86',haze:'#1f7f90',air:.6,low:-7.4,high:-5.2,rough:.1,seed:21})).children.at(-1).position.z=-2.75;
 // Columns of the temple: three standing, two broken, one lying in the sand.
 const column=h=>k=>{k.box('#6fa8a6',[0,.14,0],[1.15,.28,1.1]).box('#7fbab4',[0,.38,0],[.92,.2,.9]).rod('#7db5b0',[0,.48+h/2,0],[.33,h,.28],undefined,{seg:16});for(let i=0;i<8;i++){const a=i*PI/8;k.rod('#5c9695',[cos(a)*.31,.48+h/2,sin(a)*.31],[.035,h],undefined,{seg:4})}if(h>2.4)k.rod('#8fc9c0',[0,.55+h,0],[.3,.2,.5],undefined,{seg:16}).box('#8fc9c0',[0,.75+h,0],[1.1,.2,1]);for(let i=0;i<7;i++){const a=sin(i*2.3)*1.15,s=.7+.6*wild(i,3);k.ball(i%2?'#2f9a7b':'#4fbd87',[sin(a)*.27,.52+h*.13*i,cos(a)*.27],[.26*s,.34*s,.16],[0,a,sin(i)*.5])}};
 f.props(column(3.4),[[3.3,-5.75,-4.6,1],[5.9,-5.75,-4.8,1]]);f.props(column(1.7),[[8.5,-5.75,-4.5,1,0,.05],[-1.2,-5.9,-4.6,.95,0,-.06]]);
 f.prop(k=>{k.box('#8fc9c0',[0,0,0],[4.4,.34,1.1]).box('#6fa8a6',[0,.3,0],[4.7,.22,1.2]);for(let i=0;i<9;i++)k.box('#5c9695',[-1.9+i*.48,0,.57],[.24,.22,.05],undefined,{cut:.01});for(let i=0;i<13;i++){const s=wild(i,8);k.ball(i%2?'#2f9a7b':'#4fbd87',[-2.15+i*.355+s*.1,.4+s*.03,.24],[.42+s*.34,.12+s*.16,.62])}},4.6,-1.42,-4.7,1);
 f.prop(k=>{k.rod('#7db5b0',[0,0,0],[.34,3.2],[0,0,PI/2],{seg:16});for(let i=0;i<6;i++)k.ball(i%2?'#2f9a7b':'#ff8a76',[-1.3+i*.5,.27,.14],[.44,.2,.36])},10.4,-5.45,-2.6,1,.25,.06);
 const jar=k=>{k.lathe('#d9754a',[0,0,0],[[0,0],[.16,.02],[.4,.45],[.42,.7],[.2,1.02],[.17,1.2],[.26,1.28],[.2,1.28]],undefined,{seg:14});for(const x of sides)k.ring('#b75a38',[x*.27,.98,0],[.15,.04],undefined,{seg:10});k.ring('#ffe0a0',[0,.6,0],[.425,.03],[PI/2,0,0]).ring('#5d2f33',[0,.48,0],[.415,.03],[PI/2,0,0])};
 f.props(jar,[[1.55,-5.72,-2.7,.85,0,-.12],[2.25,-5.75,-2.6,.66,.5,1.35],[-4.4,-5.75,-2.8,.8,0,.14],[7.4,-5.66,-2.6,.9,.3,.1]]);
 // A clam: ribs fanned from the hinge on both valves, a lining, one pearl.
 f.prop(k=>{for(let i=0;i<9;i++){const a=(i-4)*.27,r=1-.05*abs(i-4);k.ball(i%2?'#b56cc6':'#a45fb8',[sin(a)*.4*r,.36+cos(a)*.42*r,-.26-cos(a)*.1],[.27,.92*r,.2],[-.22,0,-a]);k.ball(i%2?'#c27bd0':'#b56cc6',[sin(a)*.44*r,.1+.03*cos(a),-.12+cos(a)*.4*r],[.28,.2,.94*r],[0,a,0]);k.ball('#e9b7ee',[sin(a)*.33*r,.4+cos(a)*.34*r,-.17-cos(a)*.1],[.2,.66*r,.1],[-.22,0,-a])}k.ball('#e9b7ee',[0,.2,.12],[.95,.14,.72]).ball('#fff4df',[0,.36,.2],.27,undefined,{glow:1}).ball('#8d4fa3',[0,.12,-.26],[.44,.3,.26])},-2.9,-5.82,-2.3,1);
 f.halo('#fff0d0',-2.9,-5.4,-2,2,2,.4);
 f.prop(k=>{k.rod('#3c5663',[0,1.1,0],[.08,2.2]).ring('#3c5663',[0,2.3,0],[.2,.06]).box('#5d4636',[0,1.86,0],[1.2,.13,.13]).ring('#3c5663',[0,.62,0],[.72,.085],[0,0,PI],{arc:PI,seg:18});for(const s of sides)k.rod('#3c5663',[s*.76,.68,0],[.2,.34,.01],[0,0,s*.35],{seg:4});for(let i=0;i<5;i++)k.ball('#4fbd87',[sin(i*3)*.1,.3+i*.4,.08],[.2,.16,.14])},9.3,-5.8,-2.2,1,.3,.35);
 // Sponges, fans and brain coral between the ruins.
 f.props(k=>{for(let i=0;i<5;i++){const h=.6+.7*abs(sin(i*2.3)),x=(i-2)*.24;k.rod(['#ffb14a','#ff9050'][i%2],[x,h/2,sin(i)*.1],[.13,h,.17],[0,0,(i-2)*-.09],{seg:9});k.rod('#7a3940',[x+(i-2)*.045*h,h+.005,sin(i)*.1],[.1,.03],[0,0,0],{seg:9})}},[[-6.6,-5.95,-2.3,1.1],[.3,-5.95,-2,.95],[5,-5.8,-2.2,1.15],[11.4,-5.7,-2,1.2]]);
 grove(T,scene,crown(T,{low:'#a83264',high:'#ff9dba',seed:9,puffs:34,tall:.8,seg:30,leaves:0}),[[-8.4,-5.72,-2,.6],[3.4,-5.76,-2.1,.55,1],[12,-5.72,-2.3,.66,2]]);
 const fan=(p,x,y,h,col,b=0,a=PI/2,w=.1)=>{if(h<.16)return;const X=x+cos(a)*h,Yy=y+sin(a)*h;p.line(x,y,X,Yy,w,w*.7,col,b,b+.12);for(const s of [-.46,.1,.5])fan(p,X,Yy,h*.62,col,b+.12,a+s,w*.72)};
 f.sketch(-3.1,p=>{for(const [x,h,col] of [[-5.5,.75,'#c4549b'],[6.9,.8,'#d8568b'],[1,.62,'#8f63d2'],[10.9,.85,'#e06a6a']])fan(p,x,-5.9,h,col)},{sway:.1});
 // Kelp: a far curtain, a middle grove, and two dark stands that frame the dive.
 const kelp=(p,x,y,h,w,low,top)=>{const n=Math.round(h*2.4),at=i=>{const g=i/n;return [x+sin(i*.5+x)*.66*g*w,y+h*g]};for(let i=0;i<n*2;i++){const a=at(i/2),b=at(i/2+.5);p.line(...a,...b,.07*w,.066*w,low,i/n*.7,(i+1)/n*.7)}for(let i=1;i<=n;i++){const [X,Yy]=at(i),s=i%2?1:-1,g=i/n;frond(p,X,Yy-.08,(1.02-.25*g)*w,.27*w,PI/2-s*(1+.2*sin(i)),i%3?low:top,top,g*1.4,s*.9)}const [X,Yy]=at(n);frond(p,X,Yy-.05,.85*w,.24*w,PI/2,low,top,1.5,.3)};
 f.sketch(-6.2,p=>{for(let i=0;i<24;i++)kelp(p,-12.6+i*1.1+rnd()*.5,-6.6,1.8+rnd()*3.3+(abs(i-12)>7?2:0),.8,'#0f6e83','#198a96')},{sway:.22,speed:.8});
 f.sketch(-2.8,p=>{for(const x of [-12.3,-11.6,-3.9,-3.4,2.7,8,8.5,12,12.6])kelp(p,x+rnd()*.3,-6.5,1.6+rnd()*1.9,.75,'#17866f','#4cc48a')},{sway:.26,speed:.9});
 f.sketch(4.5,p=>{for(const s of sides)for(let i=0;i<4;i++)kelp(p,s*(11.95-i*.42)+rnd()*.2,-8,s<0?[4.6,3.6,2.9,2.5][i]:[7.4,5.4,3.9,2.9][i],1,'#04384a','#075063')},{sway:.3,speed:.7});
 // Sea grass between the corals, rooted behind the bank.
 f.sketch(-1.35,p=>{for(let i=0;i<20;i++){const x=-12.4+i*1.31+rnd()*.5,n=6+rnd()*4|0,h=.7+rnd()*.95;for(let j=0;j<n;j++)p.blade(x+(j-n/2)*.1,-6.55,h*(.6+.5*rnd())+.3,.12,(j-n/2)*.09+rnd()*.16,'#0c6f7a',pick(['#23b39f','#37c9a6','#189b93']),1.1)}},{sway:.16,speed:1});
 // Two shoals of their own colours cross the ruins.
 const fish=(a,b)=>k=>{k.ball(a,[0,0,0],[.62,.36,.18]).ball(b,[.1,0,.02],[.14,.37,.19]).ball(b,[-.12,0,.02],[.1,.3,.19]).ball(a,[-.38,.08,0],[.24,.11,.05],[0,0,-.62]).ball(a,[-.38,-.08,0],[.24,.11,.05],[0,0,.62]).ball(a,[-.02,.19,0],[.3,.15,.05],[0,0,-.2]).ball(b,[.06,-.06,.09],[.14,.08,.05],[0,0,.5]).ball('#ffffff',[.2,.05,.08],.09).ball('#06263a',[.22,.05,.12],.055)};
 const shoals=[['#ffb13d','#fff3d5',-2.4,-3.7,.62],['#ff6d7d','#ffe3a0',1.4,-4,-.45]].map(([a,b,y,z,v])=>({g:f.props(fish(a,b),range(9,i=>[(i%3)*.72+(i/3|0)*.34,(i/3|0)*.46+.1*sin(i*3),0,[v>0?.8:-.8,.8,.8]])),y,z,v}));
 hush(f.mist('#2fb9c6',0,-4.6,-5.4,30,5,.4,.03));hush(f.mist('#0a5871',0,-6.9,2.4,30,2.2,.45,-.05));
 f.shafts('#c8fff4',0,.5,-4.4,27,15,.17,-.22);
 f.finish({haze:'#1f9db1',near:-4,far:-12,low:-9,high:5,air:.45,grain:.26,shade:.42});calm(scene);
 const tick=f.tick;f.tick=t=>{tick(t);shoals.forEach(({g,y,z,v},i)=>{const L=32,x=((t*v+i*9)%L+L)%L-16;g.position.set(x,y+.4*sin(t*.5+i),z)})};
 return f;
}

// THE EXPRESS. A river under the viaduct, streets that slide past, a dressed train.
export function viaductTown({scene,T,c,skyline,train,platform,base}){
 const f=finisher(T,scene,{seed:c.seed}),{rnd,pick}=f,night='#2a2352',gold='#ffd97f',brick=['#8c4263','#6d3a6b','#a14f5f','#54376b'];
 const L=30.4;
 // Rooftop life for the two skylines that already scroll.
 const [far,mid]=skyline,twice=list=>list.flatMap(p=>[p,[p[0]+L,...p.slice(1)]]);
 f.props(k=>{for(const x of sides)for(const z of sides)k.box('#352b5e',[x*.24,.25,z*.2],[.06,.5,.06],undefined,{cut:0});k.rod('#6b4478',[0,.8,0],[.36,.62],undefined,{seg:10}).rod('#352b5e',[0,1.2,0],[.42,.26,.03],undefined,{seg:10})},twice([[-11,5.4,.2],[-4.8,6,.2],[1.3,5.1,.2],[8.9,5.9,.2]]),mid.city,{rest:true});
 // A nearer street: gables, chimneys, shop awnings, warm windows.
 const street=new T.Group();street.position.set(0,-6.2,-4.6);scene.add(street);
 const gable=(wall,roof,sign)=>k=>{k.box(wall,[0,1.3,0],[2,2.6,1]).box(roof,[0,2.68,.02],[2.2,.14,1.16]);for(let i=0;i<4;i++)k.box(wall,[0,2.86+i*.24,0],[1.7-i*.42,.26,.9]).box(roof,[0,3+i*.24,.02],[1.78-i*.42,.06,.98],undefined,{cut:.01});k.box(roof,[.62,3.2,-.1],[.26,.9,.3]).box('#f0a56f',[.62,3.7,-.1],[.34,.1,.38]);
  for(const x of [-.6,0,.6])for(const y of [1.35,2.1]){const on=sin(x*9+y*7+sign*3)>-.35;k.box(roof,[x,y,.5],[.42,.56,.06],undefined,{cut:.01});k.box(on?'#ffd58a':'#57467e',[x,y,.54],[.32,.44,.03],undefined,{glow:1,cut:0}).box(roof,[x,y,.565],[.03,.46,.02],undefined,{cut:0}).box('#f0a56f',[x,y-.31,.58],[.5,.06,.14],undefined,{cut:.01})}};
 const lots=range(12,i=>({x:-14+i*L/12,k:i%3,h:.72+rnd()*.42}));
 for(let j=0;j<3;j++)f.props(gable(brick[j],['#352b5e','#40306b','#2a2352'][j],j),twice(lots.filter(l=>l.k===j).map(l=>[l.x,l.h-.75,0,[1.12,l.h,1]])),street);
 const trees=twice(range(6,i=>[-12.7+i*5.07,0,.7,.95+rnd()*.3]));
 f.props(k=>k.tube('#40306b',[0,0,0],[[0,-.1,0],[.03,.4,0],[-.03,.8,0],[.04,1.2,0]],.075,undefined,{seg:7}).tube('#40306b',[0,0,0],[[0,.6,0],[.2,.9,.05],[.38,1.15,.05]],.045,undefined,{seg:6}),trees,street);
 grove(T,street,crown(T,{low:'#7a2c62',high:'#e07198',seed:5,puffs:11,tall:.86,seg:20,leaves:56,size:.17}),trees.map(([x,y,z,s],i)=>[x,1.5*s,z,[.86*s,.8*s,.72*s],i*1.9])).userData.low=true;
 // A quay of dressed stone between the houses and the river.
 f.props(k=>{k.box('#5a4170',[0,.3,0],[3.04,1.4,.5],undefined,{cut:.02}).box('#a67c93',[0,1.04,.04],[3.05,.13,.66],undefined,{cut:.03});for(let r=0;r<3;r++){k.box('#46315d',[0,.24+r*.27,.255],[3,.025,.02],undefined,{cut:0});for(let i=0;i<3;i++)k.box('#46315d',[-1.1+i*1.01+(r%2)*.5,.37+r*.27,.255],[.025,.25,.02],undefined,{cut:0})}k.rod('#33264f',[.9,1.2,.1],[.09,.24,.07],undefined,{seg:10}).ball('#33264f',[.9,1.33,.1],[.24,.1,.24]).ring('#c9a0a8',[-.6,.62,.3],[.1,.022],undefined,{seg:14})},twice(range(10,i=>[-14+i*3.04,.05,.75])),street);
 for(const x of [-9,1,11])for(const u of [0,L]){const row=f.sag([x+u-1.9,2.5,.9],[x+u+1.9,2.7,.9],.35,9);f.props(k=>k.ball('#ffe1a0',[0,0,0],.12,undefined,{glow:1}),row,street)}
 // River below, with the sun lying on it.
 const river=f.water('#e58a8d','#53376f','#ffe2a0',0,-7.1,-3.3,30,3.3,{sun:.79,reach:.1,power:.7});
 // Glints are thin lenses lying flat, closer together towards the quay.
 river.material.fragmentShader=`varying vec2 p;uniform float t;uniform vec3 top,low,c;uniform vec4 k;uniform float a,b;${GRAIN}
  float row(float x,float v,float s){float n=floor(v),g=fn(vec2(x*s+fh(vec2(n,3.))*37.+t*(fh(vec2(n,9.))-.5)*.7,n*5.3+t*.12)),h=(g-.56)*1.5;return smoothstep(h,h-.16,abs(fract(v)-.5))*step(0.,h);}
  void main(){float d=1.-p.y,x=p.x*k.x;vec3 q=mix(top,low,smoothstep(0.,1.,d*1.05+(fn(vec2(x*.35,d*5.-t*.1))-.5)*.22));float s=exp(-pow((p.x-k.z)/(k.w*(.8+d*1.1)),2.)),v=pow(d,.72);
   q=mix(q,low*.72,.3*row(x+9.,v*17.+.4,.55));q+=c*(row(x,v*21.,.75)*(.13+.6*s)+row(x+4.,v*33.,1.3)*(.06+.35*s)+.16*s)*b*(1.-.45*d);q*=1.-.22*smoothstep(.09,0.,d);gl_FragColor=vec4(q,1.);
 #include <colorspace_fragment>
 }`;
 hush(f.mist('#ffb08e',0,-3.9,-6.4,30,4.6,.6,.03));f.halo('#ffd9a0',7,.8,-16,16,16,.26);
 // Mast, wire and lamp every fourteen metres, running past behind the train.
 const span=13.6,masts=new T.Group();scene.add(masts);
 f.props(k=>{k.box(night,[0,0,0],[.15,10.4,.15]).box('#4b3a68',[0,.9,0],[.26,.1,.26],undefined,{cut:.02}).box(night,[.55,4.7,0],[1.3,.1,.1]).box(night,[.35,4.35,0],[.9,.06,.06],[0,0,.7],{cut:0}).rod('#d6684e',[1.1,4.5,0],[.1,.3,.07],undefined,{seg:8}).box(gold,[0,1.4,.09],[.3,.4,.03]).box(night,[-.42,3.6,0],[.8,.07,.07]).rod(night,[-.8,3.5,0],[.2,.14,.07],undefined,{seg:10}).ball('#fff0b8',[-.8,3.38,0],.22,undefined,{glow:1})},range(4,i=>[-span+i*span,-2.6,-1.35]),masts);
 for(let i=0;i<4;i++)f.halo('#ffc070',-span+i*span-.8,.78,-1.2,2.8,2.8,.3,masts);
 for(const y of [1.86,2.16])f.props(k=>k.box(night,[0,0,0],[span*4,.035,.035],undefined,{cut:0}),[[span*.5,y,-1.35]],masts);
 // The train: framed panels, stars, a string of bulbs, a real chimney.
 const cars=range(3,i=>-5.12-i*2.52);
 f.props(k=>{for(const y of sides)k.box('#8c2f45',[0,-.2+y*.25,.77],[2.2,.06,.05],undefined,{cut:.01});for(const x of sides)k.box('#8c2f45',[x*1.08,-.2,.77],[.07,.56,.05],undefined,{cut:.01});for(let i=0;i<5;i++)k.box('#b83a48',[-.86+i*.43,-.2,.765],[.03,.5,.03],undefined,{cut:0});k.rod(gold,[0,-.2,.8],[.2,.05],[PI/2,0,0],{seg:26}).rod('#8c2f45',[0,-.2,.825],[.155,.03],[PI/2,0,0],{seg:24});for(let i=0;i<3;i++)k.box(gold,[0,-.2,.845],[.2,.045,.02],[0,0,i*PI/3],{cut:.008});
  k.box('#6b4030',[0,.2,-.6],[2.3,.1,.1]).box('#6b4030',[0,.62,-.68],[2.3,.07,.07]);for(let i=0;i<6;i++)k.box('#6b4030',[-1.1+i*.44,.4,-.68],[.06,.5,.06],undefined,{cut:.01});k.box(night,[1.26,-.55,0],[.4,.13,.2]);for(let i=0;i<8;i++)k.ball(['#ffe48a','#ff9a7a','#7ef2d6'][i%3],[-1.05+i*.3,.09,.84],.095,undefined,{glow:1})},cars.map(x=>[x,0,0]),train);
 f.prop(k=>{k.box('#23876f',[-2.6,-.2,.77],[1.9,.42,.05]).rod(gold,[-2.6,-.2,.81],[.17,.05],[PI/2,0,0],{seg:26}).rod('#17594c',[-2.6,-.2,.83],[.125,.03],[PI/2,0,0],{seg:22});for(let i=0;i<3;i++)k.box(gold,[-2.6,-.2,.85],[.16,.036,.02],[0,0,i*PI/3],{cut:.008});for(const x of [-1.2,-.84,-.42])k.ring(gold,[x,.02,0],[.63,.036],[0,PI/2,0],{seg:32});k.rod(night,[-.14,.02,0],[.58,.16],[0,0,PI/2],{seg:28});for(let i=0;i<8;i++){const a=i*PI/4;k.ball('#8a7da6',[-.05,.02+sin(a)*.47,cos(a)*.47],[.05,.07,.07])}k.rod(gold,[-.06,.12,0],[.24,.1],[0,0,PI/2],{seg:14}).rod('#fff6cf',[0,.12,0],[.18,.05],[0,0,PI/2],{seg:14,glow:1}).lathe(gold,[-1.2,.6,0],[[.22,0],[.22,.16],[.12,.3],[0,.32]],undefined,{seg:12}).lathe(night,[-.78,.9,0],[[.2,0],[.2,.3],[.34,.6],[.36,.66],[.2,.66]],undefined,{seg:14});
  // A buffer beam, and slats that hang from it down to one bar: the pilot.
  k.box('#d6684e',[-.04,-.62,0],[.18,.26,1.56]).box('#8c3f45',[.4,-1.2,0],[.09,.09,1.24],undefined,{cut:.02});for(let i=0;i<8;i++){const z=(i-3.5)*.19;k.box('#d6684e',[.2,-.95,z],[.68,.07,.09],[0,0,-.86],{cut:.015})}for(const z of sides)k.rod(gold,[.1,-.62,z*.5],[.12,.12],[0,0,PI/2],{seg:16});k.rod(gold,[-3.6,1.65,.7],[.05,.24],undefined,{seg:6}).ball(gold,[-3.55,1.52,.7],[.22,.2,.2]).box(night,[-2.6,2.22,0],[2.2,.12,1.4]).box('#d6684e',[-2.6,2.04,.91],[2.66,.05,.04],undefined,{cut:.01})},0,0,0,1,0,0,train);
 f.halo('#ffdf90',.1,.12,-.2,2.6,2.2,.42,train);
 // Timber bents carry the upper line; the lower trestle gets braces and bolts.
 const bents=new T.Group();scene.add(bents);
 const bent=k=>{for(const x of sides)k.box('#33264f',[x*.48,-3.7,0],[.17,7.4,.2],[0,0,x*.045]);for(let i=0;i<5;i++)k.box('#4b3a68',[0,-.5-i*1.35,.02],[.86+i*.12,.1,.12],undefined,{cut:.02});for(let i=0;i<4;i++)k.box('#2a1f45',[0,-1.17-i*1.35,.03],[1.5,.07,.07],[0,0,i%2?.98:-.98],{cut:.01});k.box('#4b3a68',[0,-.03,0],[1.15,.18,.5])};
 const legs=range(5,()=>f.prop(bent,0,-.86,-1.05,1,0,0,bents)),far2=range(4,()=>f.prop(bent,0,-1.88,-1.05,1,0,0,scene));
 const brace=new T.Group();scene.add(brace);f.props(k=>{for(const s of sides)k.box('#33264f',[1.7,-5.6,0],[3.7,.12,.12],[0,0,s*.55],{cut:.02});for(const y of [-4.35,-6.7])k.rod('#8a6a92',[0,y,.12],[.1,.08],[PI/2,0,0],{seg:8});k.box('#4b3a68',[0,-3.98,0],[.8,.12,1],undefined,{cut:.02})},range(9,i=>[i*3.4-14,0,-1.55]),brace);
 // The platform where a friend waits.
 f.prop(k=>{for(const s of sides)k.box('#452d58',[s*.5,.2,-1.2],[.1,.4,.3]);for(let i=0;i<2;i++)k.box('#d98a58',[0,.42,-1.3+i*.17],[1.5,.07,.14]);for(let i=0;i<2;i++)k.box('#d98a58',[0,.66+i*.2,-1.42],[1.5,.14,.05]);for(let i=0;i<11;i++)k.rod(['#ffe48a','#ff8f77','#7ef2d6'][i%3],[-2+i*.4,2.03,.2],[.17,.3,.01],[PI,0,0],{seg:3,flat:true}),k.box(i%2?'#fff2d6':'#e9565a',[-2+i*.4,2.43,.15],[.4,.27,.03],undefined,{cut:0});for(const s of sides)k.box('#3a2b58',[s*1.55,2.02,-1.2],[.5,.08,.08],[0,0,-s*.75],{cut:0});k.box('#c13f46',[0,2.6,-.8],[3.9,.12,1.5]).box(gold,[0,2.69,-.8],[3.2,.07,1.1]);for(const s of sides){k.box('#3a2b58',[0,-1.7,-.7],[3.7,.11,.1],[0,0,s*.52],{cut:.02}).box('#4b3a68',[s*1.72,-.62,-.7],[.42,.16,.42]);k.rod(gold,[s*1.72,2.18,-1.56],[.14,.1],undefined,{seg:12})}k.box('#4b3a68',[0,-2.86,-.7],[3.6,.14,.14],undefined,{cut:.02}).rod('#3a2b58',[-1.1,2.02,-.4],[.02,.26]).ball('#fff0b8',[-1.1,1.84,-.4],.24,undefined,{glow:1});for(let i=0;i<9;i++)k.box('#5a4275',[-1.9+i*.475,-.02,-.7],[.42,.05,1.1],undefined,{cut:.01})},0,0,0,1,0,0,platform);
 f.halo('#ffc070',-1.1,1.84,-.2,2.4,2.4,.34,platform);
 f.finish({haze:'#ff9f8c',near:-6.5,far:-14,low:-7,high:3,air:.55,grain:.2,shade:.55});calm(scene);
 const tick=f.tick;f.tick=(t,drive)=>{tick(t);street.position.x=-(drive*.98%L);masts.position.x=-(drive*3.4%span);brace.position.x=-(drive*3.4%3.4);bents.position.y=base.position.y;legs.forEach((g,i)=>{const x=-(drive*3.4%3.4)-i*3.4+.1;g.position.x=x;g.scale.x=min(1,max(.001,-x/.6))});far2.forEach((g,i)=>{const x=4.1+(i+1)*3.4-(drive*3.4%3.4);g.position.x=x;g.scale.x=min(1,max(.001,(x-4)/.6))})};
 return f;
}

// THE ROOFTOPS. Tiles close enough to count, cats on the ridges, blossom overhead.
export function catRoofs({scene,T,c}){
 const f=finisher(T,scene,{seed:c.seed}),{rnd,pick}=f,ink='#1b1c42';
 const roof=k=>{k.box('#2b2f63',[0,.5,-.1],[7,1.5,.3],[-.35,0,0]);for(let i=0;i<20;i++){const x=-3.3+i*.347;k.rod(i%2?'#4a4f8c':'#41467f',[x,.5,.1],[.115,1.55],[-.35,0,0],{seg:7});k.rod('#8c86c4',[x,-.22,.42],[.13,.07],[PI/2-.35,0,0],{seg:9})}
  k.box('#575ca0',[0,1.26,-.32],[7.2,.24,.4]).box('#7d7cc0',[0,1.42,-.32],[7.3,.09,.48]);for(let i=0;i<9;i++)k.rod('#8c86c4',[-3.2+i*.8,1.27,-.08],[.1,.05],[PI/2,0,0],{seg:9});for(const s of sides){k.box('#7d7cc0',[s*3.62,1.55,-.32],[.3,.5,.42],[0,0,-s*.3]).box('#7d7cc0',[s*3.8,1.86,-.32],[.16,.4,.3],[0,0,-s*.75])}k.box('#6a3048',[0,-.42,.25],[6.7,.2,.2])};
 f.props(roof,[[-8.1,-6.35,-1.9,[1,.92,1]],[.1,-6.65,-1.7,[1.02,1,1]],[8.3,-6.4,-1.9,[1,.92,1]]]);
 f.prop(cats.roux,-6.1,-5.02,-1.7,.62,.35);f.prop(cats.noir,-7.2,-5.02,-1.75,.5,-.1);f.prop(cats.noir,2.7,-5.18,-1.55,.62,-.4);f.prop(cats.roux,9.9,-5.05,-1.7,.55,-.5);
 f.prop(k=>{k.box('#5a3350',[0,.45,0],[.7,.9,.6]).box('#7a4664',[0,.95,0],[.9,.14,.78]).rod(ink,[0,1.2,0],[.17,.4],undefined,{seg:10}).rod(ink,[0,1.44,0],[.3,.12,.06],undefined,{seg:10})},-9.9,-5.25,-1.9,.9);
 // The walkway stands on timber towers that rise from the streets.
 f.props(k=>{for(const x of sides){k.box('#33264f',[x*.86,-4.4,0],[.2,8.8,.2]);for(let i=0;i<4;i++)k.box('#8e566d',[x*.86,-1.2-i*1.9,0],[.28,.1,.28],undefined,{cut:.02})}for(let i=0;i<4;i++)for(const s of sides)k.box('#2a2046',[0,-1.15-i*1.9,-.06],[2.45,.1,.1],[0,0,s*.8],{cut:.01});k.box('#33264f',[0,-.12,0],[2.1,.16,.4])},[0,1,2,3].map(i=>[(i-1.5)*6.6,-.36,-1.75]));
 // Paper lanterns strung from house to house.
 const lines=[[[-12,-2.7,-4.2],[-5.2,-3.5,-4.2],.5,7],[[-4.6,-3.4,-4.2],[2.4,-3.7,-4.2],.5,7],[[3,-3.6,-4.2],[12,-2.7,-4.2],.55,9]].map(a=>f.sag(...a));
 f.props(k=>{k.ball('#ff7b5c',[0,0,0],[.34,.4,.34],undefined,{glow:1}).ball('#ffd58a',[0,-.02,.1],[.2,.26,.18],undefined,{glow:1}).box(ink,[0,.21,0],[.16,.06,.16],undefined,{glow:1,cut:0}).box(ink,[0,-.21,0],[.16,.06,.16],undefined,{glow:1,cut:0})},lines.flat());
 for(const p of lines.flat())f.halo('#ff8a4a',p[0],p[1],p[2]+.2,1.7,1.7,.34);
 f.sketch(-4.3,p=>lines.forEach(row=>row.forEach((a,i)=>{if(i)p.line(row[i-1][0],row[i-1][1]+.24,a[0],a[1]+.24,.03,.03,ink)})));
 // Blossom from the upper corners, petals already falling in the game.
 f.sketch(3.2,p=>{const bough=(x,y,a,l,w,d)=>{const X=x+cos(a)*l,Yy=y+sin(a)*l;p.line(x,y,X,Yy,w,w*.62,'#2a1a3a',.1,.2);if(d)for(const s of [-.5,.36])bough(X,Yy,a+s*(.8+rnd()*.4),l*.72,w*.62,d-1);
   for(let i=0;i<(d?3:7);i++){const u=x+(X-x)*rnd()+(rnd()-.5)*.5,v=y+(Yy-y)*rnd()+(rnd()-.5)*.45,col=pick(['#ff9db4','#ffc4cc','#e8708f','#ffb1bd']);for(let j=0;j<5;j++)p.disc(u+cos(j*1.257)*.1,v+sin(j*1.257)*.1,.085,col,.35,6);p.disc(u,v,.05,'#ffe7a8',.35,5)}};
  bough(-12.4,6.6,-.32,1.75,.24,3);bough(12.5,6.9,PI+.42,1.5,.2,3);bough(-12.9,-7.7,.42,2,.26,3);bough(12.9,-7.8,PI-.44,2.05,.26,3)},{sway:.09});
 f.halo('#ffdca0',3.31,4.61,-17.5,12,12,.55);f.shafts('#c9b4ff',2,0,-8.5,18,14,.16,-.3);
 f.mist('#a86fb4',0,-2.6,-9,30,5.5,.6,.03);f.mist('#5c4a94',0,-5.2,-4.8,30,4.4,.6,-.05);
 f.finish({haze:'#8a62a6',near:-4.5,far:-14,low:-8,high:3,air:.5,grain:.24,shade:.5});
 return f;
}

// THE BELL ISLANDS. Moss, stone lanterns, a moored boat, a long light on the water.
export function bellIslands({scene,T,c,path}){
 const f=finisher(T,scene,{seed:c.seed}),{rnd,pick}=f,ink='#2c2344';
 f.water('#f79aa2','#4a3a7c','#fff0b4',0,-5.35,-6.6,30,4.6,{sun:.7,reach:.055,power:.8});
 f.water('#a5648f','#2f2a62','#ffb7a6',0,-5.95,3.9,30,4,{sun:.7,reach:.07,power:.5,alpha:.95});
 f.props(k=>{for(let i=0;i<4;i++)k.stone(i%2?'#56466c':'#6b587f',[(i-1.5)*.62,.1*sin(i*2),0],[.9,.62,.7],[i,i,0]);k.ball('#5fa67c',[-.3,.28,.1],[.6,.14,.4])},[[-11.2,-4.85,3.6],[-8.4,-4.95,3.6,.8],[-5.2,-4.85,3.6,.9],[5,-4.9,3.6,.9],[8.2,-4.9,3.6,.75],[11.3,-4.85,3.6]],undefined,{air:'wet to the waist'});
 f.halo('#ffd9a0',6,1.18,-17,13,13,.6);
 // Stone lanterns, one pair at each sanctuary and one at each end of the bridge.
 const stoneLamp=k=>{k.box('#8a7d96',[0,.08,0],[.62,.16,.62]).rod('#9a8da6',[0,.44,0],[.13,.6],undefined,{seg:8}).box('#a99cb4',[0,.79,0],[.56,.13,.56]).box('#ffcf78',[0,1.02,0],[.32,.34,.32],undefined,{glow:1,cut:.02});for(const x of sides)for(const z of sides)k.box('#9a8da6',[x*.18,1.02,z*.18],[.09,.36,.09],undefined,{cut:.01});k.rod('#8a7d96',[0,1.32,0],[.5,.28,.12],[0,PI/4,0],{seg:4,flat:true}).ball('#a99cb4',[0,1.53,0],.17);for(let i=0;i<4;i++)k.ball('#5fa67c',[sin(i*2)*.26,.16+.02*i,.26],[.22,.12,.14])};
 const lamps=[5.35,10.7,-5.35,-10.7];f.props(stoneLamp,lamps.map(x=>[x,-1.36,1.15,.92]));for(const x of lamps)f.halo('#ffb861',x,-.42,1.5,3,3,.5);
 // Steps, stones and offerings at the foot of each tower.
 f.props(k=>{for(let i=0;i<3;i++)k.box(i%2?'#8a7d96':'#9a8da6',[0,.1+i*.14,-.3-i*.26],[2.2-i*.3,.16,.5])},[[8,-1.42,.15,.95],[-8,-1.42,.15,.95]]);
 f.props(k=>{for(let i=0;i<5;i++)k.stone(i%2?'#8d7f9c':'#75688a',[sin(i*1.9)*.42,.16,cos(i*1.9)*.2],[.52,.4,.46],[i,i*2,0]);k.ball('#6fb488',[0,.34,0],[.5,.14,.4])},[[6.9,-1.42,1.4,.9],[-6.6,-1.42,1.3,1],[-9.7,-1.42,1.5,.8],[9.6,-1.42,1.5,.85],[11.6,-1.42,.6,1.2],[-11.6,-1.42,.7,1.2]]);
 // Straw rope and paper streamers across each bell.
 f.props(k=>{for(let i=0;i<9;i++)k.ball('#e8c98c',[-1.05+i*.262,-.16*(1-((i-4)/4)**2),0],[.3,.17,.17],[0,0,.4]);for(const x of [-.7,0,.7])for(let j=0;j<3;j++)k.box('#f6e9e4',[x+(j%2?.07:-.02),-.3-j*.2,.05],[.17,.2,.03],[0,0,j%2?.25:-.25],{cut:.01,glow:1})},[[8,1.5,-.75],[-8,1.5,-.75]]);
 // Two stacks of weathered rock carry the islands.
 const tors=growth(T);for(const s of sides)for(let i=0;i<6;i++)tors.boulder([s*(5.7+i*1.5),-4.7-.2*sin(i*2.3),-.5+.5*sin(i*4+s)],[2.5+.5*sin(i*3+s),5.5+.5*cos(i*2),3],i%2?'#7a6496':'#5d4b7d',null,i*2+s+3,30);f.at(new T.Mesh(tors.geo(),leafy(T)),0,0,0);
 // A red maple leans over each shore.
 const maple=k=>{k.rod('#5a3440',[0,.8,0],[.17,1.7,.1],[0,0,.12]).rod('#5a3440',[-.42,1.8,0],[.09,1,.04],[0,0,.7]).rod('#5a3440',[.2,1.9,0],[.09,1.1,.04],[0,0,-.4]);};
 const shores=[[4.75,-1.4,-1.5,.92],[-4.7,-1.4,-1.6,.98,PI]];f.props(maple,shores);
 grove(T,scene,leafed(T,{colors:['#7d2743','#d2464f','#ff7d55','#ffc27a'],seed:c.seed+3,count:260,size:.44,lumps:[[-.62,2.2,0,.8,.56,.6],[.42,2.42,0,.86,.6,.62],[-.1,2.86,0,.72,.5,.52],[1.12,2.02,.12,.5,.38,.42],[-1.24,1.86,.1,.46,.36,.4]]}),shores);
 // The bridge bell hangs from a gate of its own, footed on the deck.
 f.prop(k=>{for(const x of sides)k.box('#703049',[x*1.12,1.3,0],[.2,2.75,.22]).box('#2c2344',[x*1.12,.02,0],[.36,.34,.4]).box('#ffd588',[x*1.12,2.1,0],[.28,.12,.3]);k.box('#703049',[0,2.28,0],[2.5,.16,.18]).box('#264467',[0,2.72,0],[3.3,.2,.62]).box('#ffd588',[0,2.86,0],[3.1,.08,.5]);for(const x of sides)k.box('#264467',[x*1.62,2.82,0],[.5,.18,.6],[0,0,x*.32]);k.rod('#2c2344',[0,2.02,0],[.035,.5],undefined,{seg:6}).ring('#ffd588',[0,1.86,0],[.1,.03])},0,path(1.12)-.1,-.88);
 f.perches=[[10.7,-1.36+.92*1.62+.5,1.15],[-10.7,-1.36+.92*1.62+.5,1.15],[1.05,path(1.12)-.1+2.9+.5,-.7]];
 // Boat, rope and lantern in the calm under the bridge.
 const boat=f.prop(k=>{k.lathe('#8a4a45',[0,.36,0],[[.1,-.36],[.42,-.3],[.62,-.02],[.66,.04],[.56,.03],[.38,-.2],[0,-.24]],undefined,{seg:18});k.box('#d98a58',[-.1,.3,0],[.2,.06,.9]).box('#d98a58',[.3,.3,0],[.16,.06,.7]).rod(ink,[-.46,.85,0],[.03,1.1],undefined,{seg:6}).box(ink,[-.34,1.36,0],[.32,.04,.04],undefined,{cut:0}).ball('#ffcf78',[-.2,1.18,0],[.24,.3,.24],undefined,{glow:1}).box(ink,[-.2,1.34,0],[.12,.05,.12],undefined,{cut:0}).rod('#c98a58',[.5,.5,.4],[.025,1.7],[.4,0,1.15],{seg:6})},1.1,-4.95,4.3,[1.7,1,1]);
 f.halo('#ffb861',-.34,1.18,.3,2.1,3.4,.55,boat);
 // Moss at the lips, reeds and lilies in front, willow from above.
 f.sketch(3.3,p=>{for(const s of sides)for(let i=0;i<80;i++){const x=s*(4.55+rnd()*8),h=.16+rnd()*.32;p.blade(x,-1.62-rnd()*.12,h,.08,(rnd()-.5)*.22,'#2e6466',pick(['#5fae86','#8fce94','#4b9a80']));if(i%8===0){p.line(x,-1.6,x,-1.18,.02,.02,'#2e6466',0,.4);p.disc(x,-1.14,.07,pick(['#ffd588','#ff9c8a','#fff0d0']),.4,7)}}},{sway:.07});
 f.sketch(3.5,p=>{for(const s of sides)for(let i=0;i<10;i++){const x=s*(4.7+i*.72+rnd()*.3),l=.45+rnd()*.95;let py=-1.75;for(let j=1;j<=5;j++){const y=-1.75-l*j/5,X=x+.05*sin(j+i);p.line(x,py,X,y,.03,.03,'#2c5b62',j/6,j/5);p.leaf(X,y,.17,.12,j%2?-.5:-2.6,j%2?'#3f8a78':'#56a688',j/5);py=y}}},{sway:.08});
 f.sketch(4.7,p=>{for(const s of sides)for(let i=0;i<15;i++){const x=s*(8.9+rnd()*3.6),h=1.5+rnd()*1.7;p.blade(x,-7.2,h,.1,(rnd()-.5)*.7,'#1b1c42',pick(['#3a3c74','#2c2f63']));if(i%3===0){p.line(x+.1,-7.2,x+.16,-7.2+h,.035,.03,'#1b1c42',0,.9);p.line(x+.16,-7.35+h,x+.18,-6.95+h,.12,.11,'#6b3b52',.9,1.05)}}
  for(const [x,y,r] of [[-4.6,-5.5,.5],[-3.7,-5.9,.36],[4.5,-5.65,.46],[6,-5.95,.4],[-6.4,-5.95,.42]]){p.disc(x,y,r,'#3f7f7d',.05,14,r*.24);p.poly([[x,y],[x+r,y+.04],[x+r*.86,y-r*.13]],'#5a4680',.05);if(r>.45)for(let j=-2;j<=2;j++)p.leaf(x-.1,y+.03,.24,.16,PI/2+j*.5,j%2?'#ffb0c0':'#ffd4d8',.05)}},{sway:.12});
 f.sketch(3.2,p=>{for(const s of sides)for(let i=0;i<9;i++){const x=s*(9.6+i*.36),l=5.2+rnd()*2.1-(i<3?.9:0);let px=x,py=11;for(let j=1;j<=20;j++){const X=x-s*.022*j,y=11-l*j/20;p.line(px,py,X,y,.03,.025,'#2b4a5e',(j-1)/20,j/20);p.leaf(X,y,.28,.1,-PI/2+.5*(j%2?1:-1),j%2?'#3f7f7d':'#58a08c',j/20);px=X;py=y}}},{sway:.2,speed:.8});
 f.mist('#f7a5b8',0,-2.6,-6.2,30,4,.5,.03);f.mist('#8a5fa6',0,-4.5,3,30,2.2,.4,-.05);
 f.finish({haze:'#e58aa6',near:-6,far:-15,low:-6,high:3,air:.6,grain:.26,shade:.58});
 const tick=f.tick;f.tick=t=>{tick(t);boat.position.y=-4.95+.05*sin(t*1.3);boat.rotation.z=.03*sin(t*1.1)};
 return f;
}

// THE LOCKS. A working quay: nets, pots, washing, a cat who waits for the boat.
export function workingQuay({scene,T,c}){
 const f=finisher(T,scene,{seed:c.seed}),{rnd,pick}=f,navy='#163953',wood='#8a4a34',rope='#f2cb7a',red='#c74933',deck=.4;
 f.props(crate('#c07a48','#e8ae70'),[[-11.6,deck,-.55,.62,.1],[-10.95,deck,-.6,.55,-.2],[-11.35,deck+.58,-.6,.5,.2],[3.6,deck,-.6,.6,.1],[9.6,deck,-.6,.6,-.1]]);
 f.props(k=>{k.box('#e8ae70',[0,.16,0],[1,.32,.6]);for(let i=0;i<7;i++)k.ball(i%2?'#9fd3dc':'#d7eef0',[-.38+i*.125,.35,.1*sin(i*3)],[.34,.13,.15],[0,.5*sin(i*5),.5]);},[[-8.9,deck,-.55,.9],[4.6,deck,-.6,.85],[10.7,deck,-.6,.9]]);
 f.props(barrel('#a3593a',navy),[[-8,deck,-.6,.72],[2.6,deck,-.62,.7],[11.5,deck,-.6,.78]]);
 f.props(k=>{for(let i=0;i<4;i++)k.ring(i%2?rope:'#d9a85c',[0,.07+i*.09,0],[.32-.02*i,.055],[PI/2,0,0],{seg:16})},[[-3.3,deck,-.45,1],[5.5,deck,-.45,.9],[-6.6,deck,-.5,.9]]);
 // Lobster pots and floats.
 f.props(k=>{k.box(wood,[0,.05,0],[.9,.1,.6]);for(let i=0;i<4;i++)k.ring('#e0a268',[-.39+i*.26,.08,0],[.29,.03],[0,PI/2,0],{arc:PI,seg:10});for(let i=0;i<5;i++){const a=.3+i*.64;k.box('#e0a268',[0,.08+.29*sin(a),.29*cos(a)],[.84,.035,.035],undefined,{cut:0})}k.ball('#ff7448',[.2,.2,0],[.24,.16,.2])},[[-1.6,deck,-.5,1],[-2.4,deck,-.55,.85,.2],[8.5,deck,-.55,.9]]);
 const float=(a,b)=>k=>{k.lathe(a,[0,-.5,0],[[0,0],[.13,.1],[.17,.3],[.1,.46],[0,.48]],undefined,{seg:10}).ring(b,[0,-.24,0],[.165,.035],[PI/2,0,0],{seg:12}).rod(rope,[0,.12,0],[.015,.3],undefined,{seg:5})};
 f.props(float('#ff7448','#fff3d8'),[[-9.8,1.1,-.42],[-4,1.1,-.42],[2,1.1,-.42],[8,1.1,-.42]]);f.props(float('#35b9ae','#fff3d8'),[[-9.5,1.1,-.42,.85],[-3.7,1.1,-.42,.85],[2.3,1.1,-.42,.85],[5.9,1.1,-.42]]);
 f.prop(cats.roux,-.55,deck,-.45,.62,.5);
 // Nets thrown over the rail.
 f.sketch(-.4,p=>{for(const [x,w] of [[-7.4,1.5],[3.6,1.3],[10.2,1.4]])for(let i=0;i<12;i++)for(let j=0;j<5;j++){const g=(a,b)=>[x+(a/12-.5)*w*(1-.05*b),1.14-b*(.1+.035*sin(a*.52+x))-.05*sin(a*1.1)],[a,b]=[g(i,j),g(i+1,j)],[k,l]=[g(i,j+1),g(i+1,j+1)];p.line(...a,...l,.02,.02,'#2f8f97');p.line(...b,...k,.02,.02,'#2f8f97');if(!j)p.line(...a,...b,.06,.06,'#f2cb7a');if(j===4)p.line(...k,...l,.04,.04,'#1f6f7a')}},{sway:0});
 // Bunting and washing over the terraces.
 const flags=[...f.sag([-12.4,3.1,-5],[-4.6,2.7,-5],.7,17),...f.sag([-4.6,2.7,-5],[3.1,3,-5],.75,17),...f.sag([3.1,3,-5],[9.1,3.1,-5],.55,13)];
 const poles=[[-12.4,3.1],[-4.6,2.7],[3.1,3],[9.75,3.24]],runs=[flags.slice(0,17),flags.slice(17,34),flags.slice(34)];
 f.sketch(-5.02,p=>runs.forEach((row,i)=>[poles[i],...row,poles[i+1]].reduce((a,b)=>(p.line(a[0],a[1]+.015,b[0],b[1]+.015,.045,.045,navy),b))),{sway:0});
 ['#ff7448','#fff3d8','#35b9ae','#ffc94f'].forEach((col,j)=>f.props(k=>k.rod(col,[0,-.17,0],[.19,.34,.01],[PI,0,0],{seg:3,flat:true}),flags.filter((_,i)=>i%4===j)));
 f.props(k=>k.box(navy,[0,1.5,0],[.1,3.4,.1]).ball(rope,[0,3.25,0],.2),[[-12.4,-.2,-5.05],[-4.6,-.6,-5.05],[3.1,-.3,-5.05]]);
 f.props(k=>{const col=['#fff8e6','#ff8f6a','#8fd6dd','#fff8e6','#ffd27a'];for(let i=0;i<5;i++)k.box(col[i],[-.9+i*.44,-.27-.05*(i%2),0],[.34,.5+.1*(i%2),.04],[0,0,.03*(i-2)],{cut:.02});k.box(navy,[0,.02,0],[2.3,.025,.025],undefined,{cut:0});for(const x of sides)k.box('#8a4a34',[x*1.17,-.45,0],[.08,1.1,.08]).ball(rope,[x*1.17,.12,0],.13)},[[-9.2,.75,-5.4,.9],[1.6,.85,-5.4,.9]]);
 // Trees and planters between the houses.
 f.props(k=>k.box('#e2c48e',[0,-.17,0],[26,.3,1.7]),[[0,0,-5.2]]);
 f.props(k=>{k.rod(wood,[0,.5,0],[.09,1]);for(let i=0;i<6;i++)k.stone(['#2f9476','#58b981','#86cf83'][i%3],[sin(i*2.1)*.38,1.25+.25*cos(i*1.6),cos(i*2.1)*.25],[.95,.8,.8],[i,i,0])},[[-10.4,-.05,-5.3,.9],[-6.1,-.05,-5.2,1.05],[-1.7,-.05,-5.3,.85],[5.7,-.05,-5.2,1],[12.1,-.05,-5.3,1.1]]);
 // The old wall: ladders, rings, weed at the waterline.
 f.props(k=>{for(const x of sides)k.box('#d98a4c',[x*.26,-2,0],[.09,4,.09]);for(let i=0;i<9;i++)k.box('#d98a4c',[0,-.3-i*.42,.02],[.5,.07,.07],undefined,{cut:.01})},[[-11.2,-.2,-1.5],[-1.4,-.2,-1.5],[5.2,-.2,-1.5]]);
 f.props(k=>{k.ring(rope,[0,-.18,.05],[.2,.045],undefined,{seg:14}).ball(navy,[0,0,0],[.16,.16,.16])},[[-9.3,-.75,-1.6],[-6.6,-.75,-1.6],[-3.4,-.75,-1.6],[2.9,-.75,-1.6],[8.8,-.75,-1.6],[11.5,-.75,-1.6]]);
 f.sketch(-1.5,p=>{for(let i=0;i<120;i++){const x=-12.4+rnd()*25,y=-1.1-rnd()*.5;p.blade(x,y,-.3-rnd()*.75,.1,(rnd()-.5)*.14,'#2f8a72',pick(['#1f6f66','#4aa57d']))}},{sway:.03});
 // Fish and weed inside the chambers, below every waterline.
 f.sketch(2.25,p=>{for(let i=0;i<34;i++){const x=-12.2+i*.74+rnd()*.3;if([-5,1,7].some(g=>abs(x-g)<.45))continue;p.blade(x,-7.3,1.3+rnd()*1.1,.14,(rnd()-.5)*.5,'#0c4a63',pick(['#14708a','#178a93']))}},{sway:.2});
 const shoal=f.sketch(2.2,p=>{for(let i=0;i<8;i++){const x=(i*.37)%1.6+.08*sin(i*4),y=.3*sin(i*2.4)+.09*i;p.disc(x,y,.17,'#0f5677',0,9,.075);p.poly([[x-.14,y],[x-.3,y+.09],[x-.3,y-.09]],'#0f5677',.4)}},{sway:.1,speed:5});
 f.halo('#fff0b8',7.9,.55,-16,12,12,.5);f.halo('#fff2a8',10.05,3.54,-3,4.6,4.6,.5);
 f.mist('#dff6ee',0,-.6,-8,30,3,.45,.04);
 f.finish({haze:'#c4ecec',near:-5.5,far:-14,low:-5,high:3,air:.5,grain:.24,shade:.55});
 const tick=f.tick;f.tick=t=>{tick(t);const u=(t*.35)%10;shoal.position.set(-11+(u<5?u:10-u)*.8,-5.6+.1*sin(t),2.2);shoal.scale.x=u<5?1:-1};
 return f;
}
