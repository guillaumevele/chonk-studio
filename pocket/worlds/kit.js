// A small modelling kit. A prop is a list of plain pieces; the kit bevels the
// boxes, darkens every crease and merges the lot into one or two geometries.
// Add a prop by adding a function: no file to download, no asset to license.
import {softRod,softStone} from './soft.js';
const {sin,cos,PI,max,min,abs,floor}=Math;
export function modeller(T){
 const matrix=new T.Matrix4(),turn=new T.Matrix4(),euler=new T.Euler(),v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3(),tint=new T.Color();
 // Flat faces and rolled edges: every corner keeps the normal of its large
 // face, so the light turns round the edge instead of stopping at it.
 function block(w,h,d,cut){
  const c=min(cut,w*.3,h*.3,d*.3),half=[w/2,h/2,d/2],pos=[],nor=[];
  const at=(s,k)=>Object.assign(half.map((q,i)=>s[i]*(i===k?q:q-c)),{n:[0,1,2].map(i=>i===k?s[i]:0)});
  const face=pts=>{for(let i=1;i<pts.length-1;i++)for(const p of [pts[0],pts[i],pts[i+1]]){pos.push(...p);nor.push(...p.n)}};
  const out=(pts,dir)=>{const [a,b,e]=pts,u=b.map((q,i)=>q-a[i]),w2=e.map((q,i)=>q-a[i]);
   const x=[u[1]*w2[2]-u[2]*w2[1],u[2]*w2[0]-u[0]*w2[2],u[0]*w2[1]-u[1]*w2[0]];
   face(x[0]*dir[0]+x[1]*dir[1]+x[2]*dir[2]<0?[...pts].reverse():pts)};
  for(let k=0;k<3;k++)for(const s of [-1,1]){
   const i=(k+1)%3,j=(k+2)%3,dir=[0,0,0];dir[k]=s;
   out([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const q=[0,0,0];q[k]=s;q[i]=a;q[j]=b;return at(q,k)}),dir);
   for(const t of [-1,1]){
    const e=[0,0,0];e[k]=s;e[i]=t;
    out([[-1,k],[1,k],[1,i],[-1,i]].map(([a,f])=>{const q=[0,0,0];q[k]=s;q[i]=t;q[j]=a;return at(q,f)}),e);
   }
  }
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])out([0,1,2].map(k=>at([x,y,z],k)),[x,y,z]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return g;
 }
 // Turned parts lose their knife rim the same way.
 function turned(top,low,h,seg){
  const g=softRod(T,top,low,h,seg),p=g.attributes.position,s=g.attributes.inset;
  const c=min(.05,.24*min(h,2*max(top,low)));for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)-s.getX(i)*c,p.getY(i)-s.getY(i)*c,p.getZ(i)-s.getZ(i)*c);
  g.deleteAttribute('inset');return g;
 }
 const round=(r,least,most)=>max(least,min(most,Math.round(10+26*r)));
 const facet=(g,on)=>{if(!on)return g;const f=g.toNonIndexed();f.computeVertexNormals();g.dispose();return f};
 // A hull: cross-sections [x, half width, bottom, top] joined by one smooth skin.
 // `skin` lays a pillowed panel on the same surface, so a window or a stripe
 // follows the curve instead of being a slab glued to it. Angle 0 faces the
 // viewer, a quarter turn is the top.
 const hull=rows=>{
  const slope=rows.map((r,i)=>{const a=rows[max(0,i-1)],b=rows[min(rows.length-1,i+1)];return r.map((_,k)=>k?(b[k]-a[k])/(b[0]-a[0]):1)});
  const cut=x=>{let i=1;while(i<rows.length-1&&rows[i][0]<x)i++;const a=rows[i-1],b=rows[i],L=b[0]-a[0],f=max(0,min(1,(x-a[0])/L)),g=f*f,h=g*f;
   return a.map((_,k)=>k?(2*h-3*g+1)*a[k]+(h-2*g+f)*L*slope[i-1][k]+(3*g-2*h)*b[k]+(h-g)*L*slope[i][k]:x)};
  return (x,t,out=0)=>{const [,w,lo,hi]=cut(x),s=q=>Math.sign(q)*abs(q)**.84;return [x,(lo+hi)/2+s(sin(t))*((hi-lo)/2+out),s(cos(t))*(max(w,.004)+out)]};
 };
 const sheet=(at,us,vs,wind)=>{
  const pos=[],nor=[],idx=[],E=2e-3,sub=(a,b)=>a.map((q,i)=>q-b[i]);
  for(const u of us)for(const v2 of vs){const p=at(u,v2),a=sub(at(u+E,v2),at(u-E,v2)),b=sub(at(u,v2+E),at(u,v2-E));
   n.set(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]).multiplyScalar(wind).normalize();pos.push(...p);nor.push(n.x,n.y,n.z)}
  const m=vs.length;for(let i=0;i<us.length-1;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;idx.push(...(wind>0?[a,b,b+1,a,b+1,a+1]:[a,b+1,b,a,a+1,b+1]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);return g;
 };
 const steps=(a,b,k)=>Array.from({length:k+1},(_,i)=>a+(b-a)*i/k);
 const pebble=(g,size)=>softStone(T,g,7,size<.3?7:size<.55?9:size<1.2?12:16);
 return function model(draw){
  const pieces=[];
  // `at` is the centre of the piece. `glow` pieces are unlit and cast nothing.
  const add=(geo,color,at,rot=[0,0,0],o={})=>{pieces.push({geo,color,at,rot,...o});return kit};
  const kit={
   box:(color,at,[w,h,d],rot,o={})=>add(o.cut===0?new T.BoxGeometry(w,h,d):block(w,h,d,o.cut??.07),color,at,rot,o),
   ball:(color,at,size,rot,o={})=>{const [w,h,d]=[].concat(size,size,size).slice(0,3);return add(new T.SphereGeometry(.5,o.seg??(max(w,h??w)<.22?9:round(max(w,h??w)*.5,12,24)),o.rows??(max(w,h??w)<.22?6:round(max(w,h??w)*.32,8,16))).scale(w,h??w,d??w),color,at,rot,o)},
   rod:(color,at,[r,h,top=r],rot,o={})=>add(o.flat||(o.seg??9)<6?facet(new T.CylinderGeometry(top,r,h,o.seg??12),o.flat):turned(top,r,h,max(r,top)<.07?8:max(o.seg??0,round(max(r,top),10,28))),color,at,rot,o),
   ring:(color,at,[r,thick],rot,o={})=>add(new T.TorusGeometry(r,thick,thick>.03?10:7,max(o.seg??0,round(r,14,36)),o.arc??PI*2),color,at,rot,o),
   stone:(color,at,[w,h,d],rot,o={})=>add(pebble(new T.IcosahedronGeometry(.5,0),o.seg??max(w,h,d)).scale(w,h,d),color,at,rot,o),
   loft:(color,at,rows,rot,o={})=>{const f=hull(rows),e=2.1e-3,a=o.span?.[0]??rows[0][0],b=o.span?.[1]??rows.at(-1)[0],[v0,v1]=o.arc??[0,PI*2];
    return add(sheet((x,t)=>f(x,t,o.swell??0),steps(a+e,b-e,o.long??34),steps(v0,v1,o.seg??28),1),color,at,rot,o)},
   skin:(color,at,rows,[a,b],[v0,v1],rot,o={})=>{const f=hull(rows),p=2/(o.corner??5),c=q=>Math.sign(q)*abs(q)**p;
    return add(sheet((r,t)=>{const q=min(1,r);return f((a+b)/2+(b-a)/2*q*c(cos(t)),(v0+v1)/2+(v1-v0)/2*q*c(sin(t)),(o.swell??.03)*Math.sqrt(max(.04,1-q**6)))},[.004,.35,.65,.85,.95,1],steps(0,PI*2,40),1),color,at,rot,o)},
   tube:(color,at,points,r,rot,o={})=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))),o.long??points.length*6,r,o.seg??9),color,at,rot,o),
   // Turned on a lathe: [radius,height] pairs from the bottom up.
   lathe:(color,at,profile,rot,o={})=>add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),o.seg??18,o.from??0,o.arc??PI*2),color,at,rot,{both:o.arc!==undefined,...o}),
  };
  draw(kit);
  const boxes=pieces.map(p=>{
   p.m=new T.Matrix4().makeRotationFromEuler(euler.set(...p.rot)).setPosition(...p.at);
   p.geo.applyMatrix4(p.m);p.geo.computeBoundingBox();const b=p.geo.boundingBox;
   return {lo:b.min.toArray(),hi:b.max.toArray(),glow:p.glow};
  });
  const bake=glow=>{
   const pos=[],nor=[],col=[],idx=[];
   pieces.forEach((p,self)=>{
    if(!!p.glow!==glow)return;
    const P=p.geo.attributes.position,N=p.geo.attributes.normal,base=pos.length/3,{lo,hi}=boxes[self];
    tint.set(p.color);const rgb=[tint.r,tint.g,tint.b];
    for(let i=0;i<P.count;i++){
     const q=[P.getX(i),P.getY(i),P.getZ(i)],m=[N.getX(i),N.getY(i),N.getZ(i)];
     let light=1;
     if(!glow){
      light=.84+.22*((q[1]-lo[1])/(hi[1]-lo[1]||1));
      boxes.forEach((b,j)=>{
       if(j===self||b.glow)return;
       let gap=0,face=0,len=0;
       for(let k=0;k<3;k++){const near=max(b.lo[k],min(b.hi[k],q[k]))-q[k],mid=(b.lo[k]+b.hi[k])/2-q[k];gap+=near*near;face+=mid*m[k];len+=mid*mid}
       const close=max(0,1-Math.sqrt(gap)/.42);if(close)light*=1-.36*close*max(0,.45+.55*face/(Math.sqrt(len)||1));
      });
      light*=1-.34*max(0,1-max(0,q[1])/.7);
      light=max(.34,light);
     }
     pos.push(...q);nor.push(...m);
     // Shade leans to violet rather than to black, like the painted ground.
     col.push(rgb[0]*light,rgb[1]*light,min(1,rgb[2]*light+(1-min(1,light))*.035));
    }
    const I=p.geo.index;if(I)for(let i=0;i<I.count;i++)idx.push(base+I.getX(i));else for(let i=0;i<P.count;i++)idx.push(base+i);
   });
   if(!pos.length)return null;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
   g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeBoundingSphere();return g;
  };
  const out={solid:bake(false),glow:bake(true)};
  for(const p of pieces)p.geo.dispose();
  return out;
 };
}
// Text painted on a board: the recipient's own words, in the world itself.
export function board(T,text,w,h,{paper='#fff3d6',ink='#183648',line='#d14e30'}={}){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);
 const p=canvas.getContext('2d'),H=canvas.height,map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const write=()=>{
  p.fillStyle=paper;p.fillRect(0,0,1024,H);p.strokeStyle=line;p.lineWidth=H*.07;p.strokeRect(H*.1,H*.1,1024-H*.2,H*.8);
  p.fillStyle=ink;p.textAlign='center';p.textBaseline='middle';
  let size=H*.6;do{p.font=`800 ${size}px DM,sans-serif`;size-=3}while(p.measureText(text).width>1024-H*.62&&size>18);
  p.fillText(text,512,H*.53);map.needsUpdate=true;
 };
 // The page font may still be decoding when the circuit is built.
 write();document.fonts?.ready.then(write);
 return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
}
// A tile of masonry, drawn: uneven tones, a lit upper edge and a dark joint.
// 1 brick and boards, 2 cut ice, 3 panels.
export function masonry(T,course,kind){
 if(!globalThis.document)return null;
 const C=document.createElement('canvas');C.width=C.height=512;const g=C.getContext('2d');let n=course*97+kind.length;
 const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296),grey=(v,a=1)=>`rgba(${v},${v},${v},${a})`;
 g.fillStyle=grey(course===3?70:118);g.fillRect(0,0,512,512);
 const stone=(x,y,w,h,r)=>{
  const v=205+rnd()*50;
  for(const o of [0,512]){
   g.fillStyle=grey(v|0);g.beginPath();g.roundRect(x-o+3,y+3,w-6,h-6,r);g.fill();
   g.fillStyle=grey(255,.5);g.fillRect(x-o+3+r,y+3,w-6-2*r,3);g.fillStyle=grey(40,.22);g.fillRect(x-o+3+r,y+h-8,w-6-2*r,5);
   g.save();g.beginPath();g.roundRect(x-o+3,y+3,w-6,h-6,r);g.clip();
   const m=n;for(let i=0;i<5;i++){g.fillStyle=grey(rnd()>.5?255:90,.1);g.beginPath();g.ellipse(x-o+rnd()*w,y+rnd()*h,6+rnd()*w*.2,3+rnd()*h*.14,rnd()*3,0,7);g.fill()}
   if(course===2){g.strokeStyle=grey(255,.55);g.lineWidth=2;g.beginPath();g.moveTo(x-o+w*.2,y+h*.75);g.lineTo(x-o+w*(.3+rnd()*.3),y+h*.4);g.lineTo(x-o+w*.8,y+h*.2);g.stroke()}
   if(!o)n=m;g.restore();
  }
 };
 if(kind==='floor'&&course===1){for(let i=0;i<8;i++){const y=i*64,off=rnd()*512;stone(off,y,300,64,5);stone((off+300)%512,y,212,64,5);
   for(let j=0;j<4;j++){g.strokeStyle=grey(80,.16);g.lineWidth=2;g.beginPath();g.moveTo(0,y+12+j*12);g.bezierCurveTo(170,y+8+j*13,340,y+18+j*11,512,y+12+j*12);g.stroke()}}}
 else if(kind==='floor')for(let i=0;i<4;i++)for(let j=0;j<4;j++)stone(j*128,i*128,128,128,course===3?4:10);
 else{const rows=course===1?8:4,wide=course===1?4:course===2?3:4;for(let i=0;i<rows;i++)for(let j=0;j<wide;j++)stone((j+(i%2)/2)*512/wide,i*512/rows,512/wide,512/rows,course===1?7:course===2?16:6)}
 const map=new T.CanvasTexture(C);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
// Shade the faces of a prop as seen from where the player stands, into its vertices.
export function face(geo,side=(x,y,z)=>.12*abs(x)+.26*abs(z)){
 if(!geo)return geo;const N=geo.attributes.normal,C=geo.attributes.color;
 for(let i=0;i<N.count;i++){const x=N.getX(i),y=N.getY(i),z=N.getZ(i),k=.6+.34*max(0,y)-.12*max(0,-y)+side(x,y,z);C.setXYZ(i,C.getX(i)*k,C.getY(i)*k,min(1,C.getZ(i)*(k+.03)))}
 return geo;
}
// Two very round spectators, at home in every world.
const cat=(fur,dark,belly)=>k=>{
 k.ball(fur,[0,.62,0],[1.35,1.24,1.2],undefined,{seg:20,rows:14});k.ball(belly,[0,.52,.24],[.98,.92,.88],undefined,{seg:16,rows:12});
 k.ball(fur,[0,1.38,.14],[.94,.8,.8],undefined,{seg:18,rows:13});k.ball(belly,[0,1.24,.47],[.44,.3,.26]);k.ball(0xf28d8d,[0,1.33,.6],[.09,.07,.06],undefined,{seg:6,rows:5});
 for(const x of [-1,1]){
  k.rod(fur,[x*.29,1.79,.12],[.2,.36,.02],[0,PI/4,-x*.16],{seg:4,flat:true});k.rod(0xf2a3a0,[x*.29,1.77,.2],[.11,.24,.01],[0,PI/4,-x*.16],{seg:4,flat:true});
  k.ball(0xffd23f,[x*.21,1.45,.49],[.2,.21,.1],undefined,{seg:9,rows:7});k.ball(0x14161f,[x*.2,1.45,.54],[.08,.18,.05],undefined,{seg:7,rows:6});
  k.ball(belly,[x*.32,.1,.55],[.36,.22,.44]);k.ball(fur,[x*.5,.3,.2],[.5,.56,.7]);
  for(const y of [1.27,1.2])k.box(0xfff0cc,[x*.42,y,.5],[.4,.015,.015],[0,x*.3,x*(y-1.23)*3],{cut:0});
 }
 for(const [y,z,w] of [[1.77,.12,.3],[1.05,-.44,.7],[.75,-.54,.8]])k.ball(dark,[0,y,z],[w,.1,.3]);
 k.ring(fur,[.62,.2,-.1],[.48,.13],[PI/2,0,-.6],{arc:PI*1.1});
};
export const cats={roux:/* @__PURE__ */cat(0xf08a35,0xc9601d,0xffe8c8),noir:/* @__PURE__ */cat(0x2b2d3b,0x1a1b26,0x474a5e)};
