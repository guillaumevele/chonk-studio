// Soft edges for every world. A box with razor corners is what gives a cheap
// 3D scene away: nothing real is that sharp, and nothing sharp catches light.
// So each shared primitive carries, per vertex, the direction in which it may
// retreat (`inset`), and the vertex shader rounds it by the same few centimetres
// whatever the scale of the mesh or the instance. Normals belong to the large
// faces, so the light rolls round the edge at no extra shading cost.
const EDGE=.065,SHARE=.2,{min,max,abs,hypot,cos,sin,PI}=Math;
// Points and lines have no such attribute, hence the guard.
const DECLARE='\n#ifndef SOFT_EDGE\n#define SOFT_EDGE\nattribute vec3 inset;\n#endif\n',MOVE=`
#ifdef SOFT_EDGE
if(inset!=vec3(0.)){
 mat3 softM=mat3(modelMatrix);
 #ifdef USE_INSTANCING
  softM=softM*mat3(instanceMatrix);
 #endif
 vec3 softK=max(vec3(length(softM[0]),length(softM[1]),length(softM[2])),vec3(1e-4));
 transformed-=inset*min(${EDGE},${SHARE}*min(softK.x,min(softK.y,softK.z)))/softK;
}
#endif
`;
function patch(T){
 const c=T.ShaderChunk;if(c.begin_vertex.includes('softK'))return;
 c.batching_pars_vertex+=DECLARE;c.begin_vertex+=MOVE;
}
const make=(T,pos,nor,ins,idx)=>{const g=new T.BufferGeometry();for(const [k,a] of [['position',pos],['normal',nor],['inset',ins]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));g.setIndex(idx);return g};
// A box of side `s`: six faces, twelve edges, eight corners, one normal per face.
export function softBox(T,s=1){
 patch(T);const pos=[],nor=[],ins=[],idx=[],at=new Map(),h=s/2;
 const id=(q,k)=>q.reduce((a,b)=>a*2+(b>0),k);
 for(let k=0;k<3;k++)for(let n=0;n<8;n++){const q=[n&4?1:-1,n&2?1:-1,n&1?1:-1];at.set(id(q,k),pos.length/3);
  pos.push(q[0]*h,q[1]*h,q[2]*h);nor.push(...q.map((v,i)=>i===k?v:0));ins.push(...q.map((v,i)=>i===k?0:v))}
 const tri=(a,b,c,out)=>{const [A,B,C]=[a,b,c].map(i=>[0,1,2].map(j=>pos[i*3+j]-ins[i*3+j]*h*.2)),u=B.map((v,i)=>v-A[i]),w=C.map((v,i)=>v-A[i]);
  const d=(u[1]*w[2]-u[2]*w[1])*out[0]+(u[2]*w[0]-u[0]*w[2])*out[1]+(u[0]*w[1]-u[1]*w[0])*out[2];idx.push(a,...(d>0?[b,c]:[c,b]))};
 for(let k=0;k<3;k++)for(const s1 of [-1,1]){
  const i=(k+1)%3,j=(k+2)%3,p=(a,b,f,x=s1)=>{const q=[0,0,0];q[k]=x;q[i]=a;q[j]=b;return at.get(id(q,f))},o=[0,0,0];o[k]=s1;
  tri(p(-1,-1,k),p(1,-1,k),p(1,1,k),o);tri(p(-1,-1,k),p(1,1,k),p(-1,1,k),o);
  for(const t of [-1,1]){const e=[0,0,0];e[k]=s1;e[i]=t;tri(p(t,-1,k),p(t,1,k),p(t,1,i),e);tri(p(t,-1,k),p(t,1,i),p(t,-1,i),e)}
 }
 for(let n=0;n<8;n++){const q=[n&4?1:-1,n&2?1:-1,n&1?1:-1];tri(...[0,1,2].map(k=>at.get(id(q,k))),q)}
 return make(T,pos,nor,ins,idx);
}
// A solid cylinder or taper with a rolled rim at both ends.
export function softRod(T,top=1,low=1,h=1,seg=24){
 patch(T);const pos=[],nor=[],ins=[],idx=[],slope=(low-top)/h,l=hypot(1,slope);
 const row=(r,y,ny,inward,up)=>{const o=pos.length/3;for(let i=0;i<=seg;i++){const a=i/seg*2*PI,x=sin(a),z=cos(a);
  pos.push(x*r,y,z*r);nor.push(...(ny?[0,ny,0]:[x/l,slope/l,z/l]));ins.push(x*inward,up,z*inward)}return o};
 const rim=r=>r>1e-3?1:0,rows=[row(top,h/2,1,rim(top),0),row(top,h/2,0,0,rim(top)),row(low,-h/2,0,0,-rim(low)),row(low,-h/2,-1,rim(low),0)];
 for(let k=0;k<3;k++)for(let i=0;i<seg;i++){const a=rows[k]+i,b=rows[k+1]+i;idx.push(a,b,a+1,b,b+1,a+1)}
 for(const [r,y] of [[rows[0],h/2],[rows[3],-h/2]]){const c=pos.length/3,u=y>0?1:-1;pos.push(0,y,0);nor.push(0,u,0);ins.push(0,0,0);for(let i=0;i<seg;i++)idx.push(c,...(u>0?[r+i,r+i+1]:[r+i+1,r+i]))}
 return make(T,pos,nor,ins,idx);
}
// Any faceted boulder, worn smooth: same planes, same outline, no knife edges.
export function softStone(T,sharp,power=7,seg=16){
 const g=sharp.index?sharp.toNonIndexed():sharp,p=g.attributes.position,planes=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);const n=b.clone().cross(c).normalize(),d=n.dot(a);
  if(d>1e-4&&!planes.some(q=>q.n.dot(n)>.999))planes.push({n,d})}
 const out=new T.SphereGeometry(1,seg,Math.round(seg*.7)),P=out.attributes.position,N=out.attributes.normal;
 for(let i=0;i<P.count;i++){a.fromBufferAttribute(P,i).normalize();let sum=0;b.set(0,0,0);
  for(const {n,d} of planes){const f=a.dot(n)/d;if(f<=0)continue;sum+=f**power;b.addScaledVector(n,f**(power-1)/d)}
  a.multiplyScalar(sum**(-1/power));b.normalize();P.setXYZ(i,a.x,a.y,a.z);N.setXYZ(i,b.x,b.y,b.z)}
 sharp.dispose();return out;
}
// A closed skin of revolution, f from tip to hem, with true normals.
function spun(T,at,seg,rows){
 const pos=[],nor=[],idx=[],E=1e-3,a=new T.Vector3(),b=new T.Vector3(),sub=(p,q)=>p.map((v,i)=>v-q[i]);
 for(const f of rows)for(let i=0;i<=seg;i++){const t=i/seg*2*PI;pos.push(...at(t,f));const g=max(f,.02);
  a.set(...sub(at(t,g+E),at(t,g-E)));b.set(...sub(at(t+E,g),at(t-E,g)));a.cross(b).normalize();nor.push(a.x,a.y,a.z)}
 for(let k=0;k<rows.length-1;k++)for(let i=0;i<seg;i++){const p=k*(seg+1)+i,q=p+seg+1;idx.push(p,q,p+1,q,q+1,p+1)}
 const c=pos.length/3,r=(rows.length-1)*(seg+1);pos.push(0,at(0,1)[1]*.6,0);nor.push(0,-1,0);
 for(let i=0;i<seg;i++){pos.push(...pos.slice((r+i)*3,(r+i)*3+3));nor.push(0,-1,0)}for(let i=0;i<seg;i++)idx.push(c,c+1+(i+1)%seg,c+1+i);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);return g;
}
// A tier of a conifer: a soft tip, a waist, branches that droop along the hem.
export const softSkirt=(T,r=1,h=1,lobes=9)=>spun(T,(a,f)=>{const w=cos(a*lobes),k=r*(.06*min(1,f*8)+.94*f**1.2)*(1+.11*w*f*f);return [sin(a)*k,h*(.5-f*.96-.05*w*f**3),cos(a)*k]},lobes*4,[0,.06,.2,.45,.7,.88,1]);
// A mountain with ridges, and the snow that sits on it with a torn hem.
export const softPeak=(T,snow=false,seg=52)=>spun(T,(a,f)=>{const w=.5*sin(a*3+1)+.32*sin(a*7+2)+.18*sin(a*13),n=snow?f*(1+.2*sin(a*5+1)+.16*sin(a*11)):f,k=(.03*min(1,f*9)+.97*n)*(1+.16*w*min(1,n*1.6));return [sin(a)*k,.5-n,cos(a)*k]},seg,snow?[0,.1,.3,.6,.85,1]:[0,.03,.1,.25,.45,.7,1]);
// The same rounding for worlds that merge their pieces on the processor: call it
// on a vertex before its matrix. `m` is that matrix, or the [w,h,d] it scales by.
export function eased(v,g,i,m){
 const s=g.attributes.inset;if(!s)return v;
 const e=m.elements,k=(e?[hypot(e[0],e[1],e[2]),hypot(e[4],e[5],e[6]),hypot(e[8],e[9],e[10])]:m.map(abs)).map(x=>max(x,1e-4)),c=min(EDGE,SHARE*min(...k));
 v.x-=s.getX(i)*c/k[0];v.y-=s.getY(i)*c/k[1];v.z-=s.getZ(i)*c/k[2];return v;
}
// A hill that slumps: broad shoulders, folds that deepen towards the foot.
export const softHill=(T,seg=40,rows=[0,.06,.14,.24,.36,.48,.6,.72,.85,1])=>spun(T,(a,f)=>{const w=.5*sin(a*3+.6)+.3*sin(a*5+2.1)+.2*sin(a*8+4),g=min(1,f*1.5),k=.64*f*(1+.17*w*g+.05*sin(f*9+a*2)*g);
 return [sin(a)*k,.5-f**1.85*(1-.13*sin(a*2+1)*(1-f))-.035*sin(f*11+a*3)*g*(1-f),cos(a)*k]},seg,rows);
