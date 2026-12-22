// The painted ground of the garden worlds: soft washes, worn lanes with a torn
// edge, grass that leans over them, water that gets deeper by degrees.
const {sin,cos,PI,hypot,min,max,abs,ceil,atan2}=Math,tau=2*PI;
const wob=(x,z)=>.5*sin(x*2.3+z*1.1)+.3*sin(x*5.1-z*4.3+1)+.24*sin(x*9.7+z*8.3+2)+.12*sin(x*19-z*17);
// Touch screens keep the lighter sheet.
export const density=()=>globalThis.matchMedia?.('(pointer:coarse)').matches?32:44;
export function painter(p,rand,pick){
 const stamps=new Map();
 function stamp(a){
  if(stamps.has(a))return stamps.get(a);const s=document.createElement('canvas');s.width=s.height=96;const q=s.getContext('2d'),g=q.createRadialGradient(48,48,0,48,48,48),A=parseInt(a.slice(7)||'ff',16);
  for(let i=0;i<=8;i++){const t=i/8,k=(1-t)*(1-t)*(1+2*t);g.addColorStop(t,a.slice(0,7)+Math.round(A*k).toString(16).padStart(2,'0'))}
  q.fillStyle=g;q.fillRect(0,0,96,96);stamps.set(a,s);return s;
 }
 // `ink` is #rrggbbaa at the centre; it always fades to nothing.
 const wash=(x,z,w,h,ink,turn=0)=>{const s=stamp(ink);if(!turn){p.drawImage(s,x-w,z-h,2*w,2*h);return}p.save();p.translate(x,z);p.rotate(turn);p.drawImage(s,-w,-h,2*w,2*h);p.restore()};
 const oval=(x,z,w,h,ink,turn=0)=>{p.beginPath();p.ellipse(x,z,w,h,turn,0,tau);p.fillStyle=ink;p.fill()};
 // A lane follows a quadratic curve; a round is a clearing.
 const lane=(x,z,u,v,ex,ez,w)=>({w:w/2,pts:Array.from({length:49},(_,i)=>{const t=i/48,k=1-t;return [k*k*x+2*k*t*u+t*t*ex,k*k*z+2*k*t*v+t*t*ez]})});
 const round=(x,z,rx,rz=rx)=>({x,z,rx,rz});
 const outline=(s,grow,amp)=>{
  const out=[],add=(x,z,nx,nz,w)=>{const k=w+grow+amp*wob(x+nx*w,z+nz*w);out.push([x+nx*k,z+nz*k])};
  if(s.pts){const n=s.pts.length,norm=i=>{const a=s.pts[max(0,i-1)],b=s.pts[min(n-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l]};
   const len=s.pts.reduce((q,b,i)=>i?q+hypot(b[0]-s.pts[i-1][0],b[1]-s.pts[i-1][1]):0,0),m=max(1,ceil(len/48/.12));
   const side=k=>{for(let i=0;i<n-1;i++)for(let j=0;j<m;j++){const t=j/m,q=k>0?i+t:n-1-i-t,a=Math.floor(min(q,n-2)),f=q-a,[x0,z0]=s.pts[a],[x1,z1]=s.pts[a+1],[u,v]=norm(a),[u1,v1]=norm(a+1);add(x0+(x1-x0)*f,z0+(z1-z0)*f,k*(u+(u1-u)*f),k*(v+(v1-v)*f),s.w)}};
   const cap=(i,k)=>{const [u,v]=norm(i),a=atan2(v*k,u*k);for(let j=0;j<=12;j++){const b=a-j/12*PI;add(...s.pts[i],cos(b),sin(b),s.w)}};
   side(1);cap(n-1,1);side(-1);cap(0,-1)}
  else{const m=ceil((s.rx+s.rz)*26);for(let i=0;i<m;i++){const a=i/m*tau,k=1+(grow+amp*wob(s.x+cos(a)*s.rx,s.z+sin(a)*s.rz))/min(s.rx,s.rz);out.push([s.x+cos(a)*s.rx*k,s.z+sin(a)*s.rz*k])}}
  return out};
 const away=(s,x,z)=>{if(!s.pts){const k=hypot((x-s.x)/s.rx,(z-s.z)/s.rz);return (k-1)*min(s.rx,s.rz)}
  let d=1e9;for(let i=1;i<s.pts.length;i++){const [a,b]=s.pts[i-1],[c,e]=s.pts[i],u=c-a,v=e-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));d=min(d,hypot(x-a-u*t,z-b-v*t))}return d-s.w};
 function trail(shapes){
  const dist=(x,z)=>{let d=1e9;for(const s of shapes)d=min(d,away(s,x,z));return d};
  return {dist,
   // Every shape of one layer before the next layer, so crossings melt together.
   fill(layers){for(const [grow,ink,amp=.09] of layers){p.fillStyle=ink;p.beginPath();for(const s of shapes){const o=outline(s,grow,amp);let a=0;for(let i=0;i<o.length;i++){const q=o[(i+1)%o.length];a+=o[i][0]*q[1]-q[0]*o[i][1]}if(a<0)o.reverse();o.forEach(([x,z],i)=>i?p.lineTo(x,z):p.moveTo(x,z));p.closePath()}p.fill('nonzero')}},
   rim(grow,step,fn){for(const s of shapes){const o=outline(s,grow,.09);let run=0;for(let i=1;i<o.length;i++){const d=hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]);run+=d;if(run<step)continue;run=0;if(shapes.some(q=>q!==s&&away(q,...o[i])<grow+.09))continue;fn(o[i][0],o[i][1],(o[i][0]-o[i-1][0])/d,(o[i][1]-o[i-1][1])/d)}}}};
 }
 const blade=(x,z,h,lean,w,ink)=>{p.strokeStyle=ink;p.lineWidth=w;p.beginPath();p.moveTo(x,z);p.quadraticCurveTo(x+lean*.2,z-h*.6,x+lean,z-h);p.stroke()};
 const fringe=(t,inks,grow=.03)=>{p.lineCap='round';t.rim(grow,.05,(x,z)=>{for(let j=0;j<2;j++)blade(x+(rand()-.5)*.1,z+.05+rand()*.05,.12+rand()*.17,(rand()-.5)*.17,.03+rand()*.03,pick(inks))})};
 const turf=(n,x0,z0,w,h,inks,skip)=>{p.lineCap='round';for(let i=0;i<n;i++){const x=x0+rand()*w,z=z0+rand()*h;if(skip?.(x,z))continue;const a=(rand()-.5)*.22;for(let j=-1;j<2;j++)blade(x+j*.05,z,.12+rand()*.15,a+j*.07,.028+rand()*.026,pick(inks))}};
 // One flagstone: its thickness, its face, a lit upper edge, a few chips.
 const slab=(x,z,w,h,face,{turn=0,edge='#8b5f45',light='#fff2cf',r=.12}={})=>{p.save();p.translate(x,z);p.rotate(turn);
  p.fillStyle='#4a2c3a55';p.beginPath();p.roundRect(-w/2-.02,-h/2+.05,w+.05,h+.05,r+.02);p.fill();p.fillStyle=edge;p.beginPath();p.roundRect(-w/2,-h/2+.03,w,h+.02,r);p.fill();
  p.fillStyle=face;p.beginPath();p.roundRect(-w/2,-h/2,w,h-.02,r);p.fill();p.save();p.clip();
  p.drawImage(stamp('#fff6dc90'),-w*.75,-h*.95,w*1.1,h*1.2);p.drawImage(stamp('#7a4a3a40'),0,-h*.1,w*.9,h*.9);
  for(let i=0;i<9;i++){p.fillStyle=pick(['#7a4d3c30','#fff8e060','#7a4d3c22']);p.beginPath();p.ellipse((rand()-.5)*w,(rand()-.5)*h,.012+rand()*.03,.01+rand()*.012,rand()*3,0,tau);p.fill()}
  p.restore();p.strokeStyle=light;p.lineWidth=.028;p.lineCap='round';p.beginPath();p.moveTo(-w/2+.03,h*.2);p.lineTo(-w/2+.03,-h/2+r);p.quadraticCurveTo(-w/2+.03,-h/2+.03,-w/2+r,-h/2+.03);p.lineTo(w/2-r*1.3,-h/2+.03);p.stroke();p.restore()};
 const gravel=(n,t,inks,x0,z0,w,h,deep=-.12)=>{for(let i=0;i<n;i++){const x=x0+rand()*w,z=z0+rand()*h;if(t.dist(x,z)>deep)continue;const s=.022+rand()*rand()*.085,a=rand()*3;oval(x+.012,z+.02,s*1.1,s*.75,'#6b442f44',a);oval(x,z,s,s*.66,pick(inks),a);if(s>.055)oval(x-s*.25,z-s*.2,s*.45,s*.2,'#fff7de88',a)}};
 return {wash,oval,lane,round,trail,fringe,turf,slab,gravel,blade,away};
}
// Contact shade under whoever walks: soft at the rim, no texture to load.
export function shadow(T,ink,strength=.5){
 const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new T.Color(ink)},k:{value:strength}},
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform vec3 c;uniform float k;void main(){float r=length(p);gl_FragColor=vec4(c,k*(1.-smoothstep(.25,1.,r)));
   #include <colorspace_fragment>
  }`}));m.rotation.x=-PI/2;return m;
}
