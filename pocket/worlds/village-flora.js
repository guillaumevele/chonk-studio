// Leaves, blossoms, grass and boulders for the garden worlds. Each plant is
// written vertex by vertex into one bag, so a whole flower bed is one draw.
const {sin,cos,PI,sqrt,hypot,max,min,abs,floor}=Math,tau=2*PI;
const unit=([x,y,z])=>{const l=hypot(x,y,z)||1;return [x/l,y/l,z/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,k)=>a.map((q,i)=>q+(b[i]-q)*k),step=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
// Half widths of a leaf from stalk to tip, and of a bough with its needles.
const LEAF=[[0,.1],[.3,.94],[.66,.78],[1,0]],BOUGH=[[0,.3],[.22,1],[.34,.68],[.5,.9],[.61,.52],[.76,.6],[.85,.28],[1,0]],PAD=[[0,.4],[.3,.94],[.68,.8],[.93,.36],[1,0]];
export function growth(T){
 const P=[],N=[],C=[],I=[],tint=new T.Color();
 const rgb=c=>{if(Array.isArray(c))return c;tint.set(c);return [tint.r,tint.g,tint.b]};
 const lit=(c,k)=>[c[0]*k,c[1]*k,min(1,c[2]*k+(1-min(1,k))*.02)];
 const vert=(p,n,c)=>{P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);C.push(c[0],c[1],c[2]);return P.length/3-1};
 const bag={
  tris:()=>I.length/3,
  // The same bag, written through a quarter turn: for roofs that run sideways.
  turned(a){const c=cos(a),d=sin(a),q=v=>[v[0]*c+v[2]*d,v[1],v[2]*c-v[0]*d];return {...bag,tile:(at,u,s,n,...o)=>bag.tile(q(at),q(u),q(s),q(n),...o),sheet:(f,...o)=>bag.sheet((u,v)=>q(f(u,v)),...o)}},
  // `dir` runs from stalk to tip, `up` is the face that catches the light.
  leaf(at,up,dir,L,W,color,{bend=.16,fold=.13,rows=LEAF,root=.7,tip=1.14,flat=0}={}){
   const c=rgb(color),d=dir[0]*up[0]+dir[1]*up[1]+dir[2]*up[2],a=unit(dir.map((q,i)=>q-up[i]*d)),s=cross(up,a),mid=[],L1=[],R1=[],m=rows.length;
   rows.forEach(([t,w],i)=>{const o=at.map((q,j)=>q+a[j]*L*t-up[j]*bend*L*t*t),k=root+(tip-root)*min(1,t*1.25);
    mid.push(vert(o,up,lit(c,i?k*.93:k)));if(i===m-1)return;const e=w*W/2;
    for(const [list,g] of [[L1,1],[R1,-1]])list.push(vert(o.map((q,j)=>q+s[j]*e*g+up[j]*fold*W*w*.5),unit(up.map((q,j)=>q-s[j]*g*(.34-flat))),lit(c,k*(1.03-.03*g))))});
   for(let i=0;i<m-1;i++){const j=i+1;if(j===m-1){I.push(mid[i],mid[j],L1[i],mid[i],R1[i],mid[j]);continue}
    I.push(mid[i],mid[j],L1[i],L1[i],mid[j],L1[j],mid[i],R1[i],mid[j],R1[i],R1[j],mid[j])}
   return bag},
  // The dark heart of a crown: a lump that is never quite round.
  lump(x,y,z,rx,ry,rz,color,{seg=12,rows=8,low=.55,high=1,rough=.07,phase=0}={}){
   const c=rgb(color),o=P.length/3;
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){const a=i/seg*tau,b=j/rows*PI,n=[cos(a)*sin(b),cos(b),sin(a)*sin(b)],k=1+rough*(sin(a*3+phase+b*4)+.6*cos(a*5-b*3+phase*2))*sin(b);
    vert([x+n[0]*rx*k,y+n[1]*ry*k,z+n[2]*rz*k],unit([n[0]/rx,n[1]/ry,n[2]/rz]),lit(c,low+(high-low)*(n[1]*.5+.5)))}
   for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const a=o+j*(seg+1)+i,b=a+seg+1;if(j)I.push(a,a+1,b);if(j<rows-1)I.push(b,a+1,b+1)}
   return bag},
  // Five notched petals round a raised heart, tilted a little to the reader.
  bloom([x,y,z],s,color,{heart=0xffc93c,spin=0,lean=.42,cup=.2,petals=5}={}){
   const c=rgb(color),h=rgb(heart),cl=cos(lean),sl=sin(lean),at=(u,v,w)=>[x+u*s,y+(w*cl-v*sl)*s,z+(v*cl+w*sl)*s],nn=(u,v,w)=>unit([u,w*cl-v*sl,v*cl+w*sl]);
   for(let j=0;j<petals;j++){const a=j*tau/petals+spin,w=.88*PI/petals,o=vert(at(0,0,0),nn(0,0,1),lit(c,.66)),r=[[-1,.24],[-.86,.42],[-.34,.53],[0,.49],[.34,.53],[.86,.42],[1,.24]].map(([q,d])=>vert(at(cos(a+q*w)*d,sin(a+q*w)*d,cup*d*d*2+(abs(q)>.8?.03:0)),nn(-cos(a+q*w)*.3,-sin(a+q*w)*.3,1),lit(c,.72+.62*d)));
    for(let i=0;i<6;i++)I.push(o,r[i+1],r[i])}
   const top=vert(at(0,0,.17),nn(0,0,1),lit(h,1.12)),r=[0,1,2,3,4,5].map(i=>vert(at(cos(i*tau/6)*.17,sin(i*tau/6)*.17,.05),nn(cos(i*tau/6)*.8,sin(i*tau/6)*.8,.6),lit(h,.86)));
   r.forEach((q,i)=>I.push(top,r[(i+1)%6],q));return bag},
  blade([x,y,z],h,w,lean,color,{deep=.55,turn=0,fwd=.1}={}){
   const c=rgb(color),n=unit([lean*-.3,1,.32]),u=[cos(turn),0,sin(turn)],q=(t,k)=>[x+lean*h*t*t+u[0]*w*k,y+h*t*(1-.16*abs(lean)*t),z+fwd*h*t*t+u[2]*w*k];
   const a=vert(q(0,-.5),n,lit(c,deep)),b=vert(q(0,.5),n,lit(c,deep)),d=vert(q(.52,-.42),n,lit(c,.9)),e=vert(q(.52,.42),n,lit(c,.94)),f=vert(q(1,0),n,lit(c,1.2));
   I.push(a,b,e,a,e,d,d,e,f);return bag},
  tuft(at,s,colors,r,n=7){for(let i=0;i<n;i++){const f=(i+.5)/n*2-1;bag.blade([at[0]+f*.13*s,at[1],at[2]+(r()-.5)*.12*s],s*(.34+r()*.2)*(1-.32*f*f),s*.075,f*.95+(r()-.5)*.4,colors[i%colors.length],{turn:(r()-.5)*.9,fwd:(r()-.5)*.35})}return bag},
  // One flowering stem with its pair of leaves.
  flower([x,y,z],h,s,color,green,r,o={}){const l=(r()-.5)*.3,X=x+l*h,Z=z+.1*h;bag.blade([x,y,z],h,.05,l,green,{fwd:.1});
   for(const k of [-1,1])bag.leaf([x,y+h*.2,z],unit([k*-.35,1,.3]),[k,.25,(r()-.4)*.9],.2+h*.24,.12+h*.07,green,{bend:.3});return bag.bloom([X,y+h,Z],s,color,{spin:r()*tau,lean:.3+r()*.35,...o})},
  // Leaves laid like shingles over every lump that shows.
  shingle(lumps,{colors,size,count,r,floor:low=-1e9,lift=.34,wide=.62,cut=.88,shade=1}){
   const y0=min(...lumps.map(l=>l[1]-l[4])),y1=max(...lumps.map(l=>l[1]+l[4])),area=lumps.map(l=>l[3]*l[4]+l[4]*l[5]),sum=area.reduce((a,b)=>a+b);
   lumps.forEach(([x,y,z,rx,ry,rz],j)=>{const n=Math.round(count*area[j]/sum);
    for(let l=0;l<n;l++){const a=l*2.39996+j,b=1-(l+.5)/n*1.72,q=sqrt(max(0,1-b*b)),e=[cos(a)*q,b,sin(a)*q],at=[x+e[0]*rx,y+e[1]*ry,z+e[2]*rz];
     if(at[1]<low||lumps.some(([u,v,w,f,g,h],k)=>k!==j&&((at[0]-u)/f)**2+((at[1]-v)/g)**2+((at[2]-w)/h)**2<cut))continue;
     const o=unit([e[0]/rx,e[1]/ry,e[2]/rz]),t=a*3.1,f=(at[1]-y0)/(y1-y0),down=[cos(t)*.75,-.9-.3*q,sin(t)*.75],d=down[0]*o[0]+down[1]*o[1]+down[2]*o[2];
     const dir=unit(down.map((v,i)=>v-o[i]*d)),S=size*(.8+r()*.42),up=unit(o.map((v,i)=>v*1-dir[i]*lift)),lean=unit(dir.map((v,i)=>v+o[i]*lift));
     // Top left is the sunny side, as painted on the ground.
     const sun=f*.72+.2*(e[1]*.6-e[0]*.5+e[2]*.3)+r()*.24-.08,i=max(0,min(colors.length-1.001,sun*colors.length-.3)),c=mix(rgb(colors[floor(i)]),rgb(colors[floor(i)+1]),i%1);
     bag.leaf(at.map((v,i)=>v-dir[i]*S*.42+o[i]*.02),up,lean,S,S*wide,lit(c,(.8+.26*f)*shade))}});return bag},
  // A round crown: `lumps` are [x,y,z,rx,ry,rz]; the heart shows between leaves.
  crown(lumps,o){lumps.forEach(([x,y,z,a,b,c],i)=>bag.lump(x,y,z,a*.95,b*.95,c*.95,mix(rgb(o.colors[0]),rgb(o.colors[1]),.45),{seg:o.seg??12,rows:o.rows??8,low:.5,high:1.05,phase:i}));return bag.shingle(lumps,o)},
  // Fruit half tucked under the leaves, with a calyx.
  fruit([x,y,z],s,color){bag.lump(x,y,z,s*.5,s*.5,s*.5,color,{seg:9,rows:6,low:.66,high:1.12,rough:.02});for(let i=0;i<3;i++)bag.leaf([x,y+s*.46,z],[0,1,0],[cos(i*2.1),.2,sin(i*2.1)],s*.26,s*.16,0x4d8a34);return bag},
  // Tiers of drooping boughs round a hidden core.
  fir({colors,snow,r,tiers=6,base=.95,height=3.5,wide=1.66,frost=[.8,.88,1]}){
   for(let i=0;i<tiers;i++){const f=i/(tiers-1),y=base+height*.86*f**.94,R=wide*(1-.84*f),n=Math.round(17-8*f),g=f*(colors.length-1)*.8,c=mix(rgb(colors[floor(g)]),rgb(colors[min(colors.length-1,floor(g)+1)]),g%1);
    const k0=R*.72,o=P.length/3;for(const [q,h] of [[k0,y-.2],[k0*.3,y+height/tiers*.95]])for(let j=0;j<=10;j++){const a=j/10*tau;vert([cos(a)*q,h,sin(a)*q],unit([cos(a),.45,sin(a)]),lit(rgb(c),q===k0?.5:.75))}
    for(let j=0;j<10;j++)I.push(o+j,o+j+11,o+j+1,o+j+1,o+j+11,o+j+12);
    for(let j=0;j<n;j++){const a=(j+i*.5+(r()-.5)*.24)*tau/n,u=[cos(a),0,sin(a)],L=R*(.92+r()*.16),up=unit([u[0]*.42,1,u[2]*.42]),at=[u[0]*R*.1,y+.24,u[2]*R*.1],W=R*(.4+.24*f)+.12,v=.9+r()*.26;
     bag.leaf(at,up,[u[0],-.42,u[2]],L,W,lit(rgb(c),v),{rows:BOUGH,bend:.16,fold:.12,root:.55,tip:1.42});
     if(snow)bag.leaf(at.map((q,l)=>q+up[l]*(.07+.02*(j%2))),up,[u[0],-.42,u[2]],L*(.8+r()*.1),W*.74,rgb(snow),{rows:PAD,bend:.12,fold:-.16,root:frost[0],tip:frost[2],flat:-.1})}}
   // The leader, straight up.
   for(let j=0;j<5;j++){const a=j*tau/5;bag.leaf([0,base+height*.86,0],unit([cos(a),.5,sin(a)]),[cos(a)*-.2,1,sin(a)*-.2],.52,.24,snow?rgb(snow):colors.at(-1),{bend:-.02,root:.8})}
   return bag},
  // Bevelled by many planes, mossy or snowed where it faces the sky.
  boulder([x,y,z],[w,h,d],tone,top,seed=1,seg=26,o_={}){
   const pl=[];for(let i=0;i<17;i++){const b=1-2*(i+.5)/17,a=i*2.39996+seed,q=sqrt(1-b*b);pl.push([cos(a)*q,b,sin(a)*q,.8+.24*abs(sin(i*7.3+seed*3))])}
   const R=e=>{let s=0;for(const p of pl){const f=(e[0]*p[0]+e[1]*p[1]+e[2]*p[2])/p[3];if(f>0)s+=f**22}return s**(-1/22)*(1+.018*sin(e[0]*13+seed)*sin(e[2]*11+e[1]*9))};
   const c=rgb(tone),m=top&&rgb(top),o=P.length/3,rows=floor(seg*.6),E=.02,at=(a,b)=>{const e=[cos(a)*sin(b),cos(b),sin(a)*sin(b)],k=R(e);return [e[0]*k*w/2,e[1]*k*h/2,e[2]*k*d/2]};
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){const a=i/seg*tau,b=max(.03,min(PI-.03,j/rows*PI)),p=at(a,b),u=at(a+E,b).map((q,l)=>q-p[l]),v=at(a,b+E).map((q,l)=>q-p[l]),n=unit(cross(u,v)),f=p[1]/h+.5;
    const vein=.92+.1*sin(p[0]*5+p[1]*9+seed)*sin(p[2]*6-p[1]*4),k=(.5+.56*f)*vein,q=m?step(o_.from??.9,(o_.from??.9)+.16,n[1]+.3*sin(p[0]*5+seed)*cos(p[2]*4.3-seed))*step(.34,.6,f):0;
    vert([x+p[0]+n[0]*q*.05,y+p[1]+q*.05,z+p[2]+n[2]*q*.05],n,mix(lit(c,k),m?lit(m,.8+.26*f):c,q))}
   for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const a=o+j*(seg+1)+i,b=a+seg+1;I.push(a,a+1,b,b,a+1,b+1)}
   return bag},
  // A flat polygon, fanned; for walls and gables. `shade` colours by height.
  plate(points,normal,color,shade=()=>1){const c=rgb(color),v=points.map(p=>vert(p,normal,lit(c,shade(p))));const e=cross(points[1].map((q,i)=>q-points[0][i]),points[2].map((q,i)=>q-points[0][i])),f=e[0]*normal[0]+e[1]*normal[1]+e[2]*normal[2]>0;
   for(let i=1;i<v.length-1;i++)I.push(v[0],...(f?[v[i],v[i+1]]:[v[i+1],v[i]]));return bag},
  // A soft skin through `at(u,v)`: a snow blanket, a cloth, a loaf.
  sheet(at,nu,nv,color,shade=()=>1){const c=rgb(color),o=P.length/3,E=.01;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=i/nu,v=j/nv,p=at(u,v),a=at(min(1,u+E),v),a0=at(max(0,u-E),v),b=at(u,min(1,v+E)),b0=at(u,max(0,v-E)),n=unit(cross(b.map((q,l)=>q-b0[l]),a.map((q,l)=>q-a0[l])));vert(p,n,lit(c,shade(u,v,n)))}
   for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=o+i*(nv+1)+j,b=a+nv+1;I.push(a,a+1,b,b,a+1,b+1)}return bag},
  // A cut stone: two points, one girdle, one tone per facet.
  gem([x,y,z],w,h,color,n=6){const c=rgb(color),ring=(k,r,q)=>Array.from({length:n},(_,i)=>{const a=(i+q)*tau/n;return [x+cos(a)*r*w/2,y+k*h,z+sin(a)*r*w/2]}),A=ring(.16,1,0),B=ring(-.1,.94,.5),top=[x,y+h/2,z],low=[x,y-h/2,z];
   const tri=(a,b,d,k)=>{const n=unit(cross(b.map((q,i)=>q-a[i]),d.map((q,i)=>q-a[i]))),g=k*(.8+.34*max(0,n[1])+.2*max(0,-n[0])+.16*max(0,n[2]));I.push(...[a,b,d].map((p,i)=>vert(p,n,mix(lit(c,g),[1,1,1],i===0&&k>.8?.5:max(0,g-1)*.6))))};
   for(let i=0;i<n;i++){const j=(i+1)%n;const v=[1.12,.84,1.02,.76,1.18,.9][i%6];tri(top,A[j],A[i],v*1.1);tri(B[i],A[i],A[j],v*.82);tri(B[i],A[j],B[j],v*.7);tri(low,B[i],B[j],v*.56)}return bag},
  // A roof tile: worn round at the foot, lit where the one above leaves it bare.
  tile(at,down,side,n,L,W,th,color,foot=1){const c=rgb(color),x=cross(side,down),g=x[0]*n[0]+x[1]*n[1]+x[2]*n[2]>0,face=(a,b,d)=>I.push(a,...(g?[d,b]:[b,d])),q=[[0,-.5],[.66,-.5],[.9,-.36],[1,-.13],[1,.13],[.9,.36],[.66,.5],[0,.5]],f=(k,h,d)=>at.map((v,i)=>v+down[i]*k[0]*L+side[i]*k[1]*W*.97+n[i]*(h+d*k[0]));
   const o=q.map(k=>vert(f(k,th,.045),unit(n.map((v,i)=>v+(k[0]>.6?down[i]*.32*foot:0)+side[i]*k[1]*.35)),lit(c,k[0]?.93+.2*k[0]:.56)));for(let i=1;i<7;i++)face(o[0],o[i],o[i+1]);
   for(let i=0;i<7;i++){const a=q[i],b=q[i+1],m=unit(down.map((v,l)=>v*((a[0]+b[0])/2-.4)+side[l]*(a[1]+b[1])*.7)),e=[[a,th,.045],[a,0,-.02],[b,0,-.02],[b,th,.045]].map(([k,h,d],l)=>vert(f(k,h,d),m,lit(c,l%3?.42:.74)));face(e[0],e[1],e[2]);face(e[0],e[2],e[3])}return bag},
  geo(){if(!I.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingSphere();return g}
 };
 return bag;
}
// Several baked parts in one geometry, each moved, turned and scaled first.
export function join(T,...parts){
 const P=[],N=[],C=[],I=[],m=new T.Matrix4(),q=new T.Object3D();
 for(const part of parts){if(!part)continue;const [src,x=0,y=0,z=0,s=1,turn=0]=Array.isArray(part)?part:[part];if(!src)continue;
  const g=Array.isArray(part)?src.clone():src;if(g!==src){q.position.set(x,y,z);q.rotation.set(0,turn,0);q.scale.setScalar(s);q.updateMatrix();g.applyMatrix4(m.copy(q.matrix))}
  const o=P.length/3;for(const [a,b] of [['position',P],['normal',N],['color',C]])for(const v of g.attributes[a].array)b.push(v);for(const i of g.index.array)I.push(o+i)}
 if(!I.length)return null;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingSphere();return g;
}
// Plants of one map, sorted into squares so the camera only draws its own.
export function beds(T,parent,material,cell=13){
 const cells=new Map();
 return {at(x,z){const k=Math.round(x/cell)+':'+Math.round(z/cell);if(!cells.has(k))cells.set(k,growth(T));return cells.get(k)},
  flush(){for(const b of cells.values()){const g=b.geo();if(g)parent.add(new T.Mesh(g,material))}cells.clear()}};
}
// Smoke, dust and contact shade: round puffs that fade to nothing.
export function puffs(T,parent,n,{flat=false,shade=0xb7a7a0,light=0xfffaf0}={}){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{a:{value:new T.Color(shade)},b:{value:new T.Color(light)}},
  vertexShader:'varying vec2 p;varying vec3 k;void main(){p=uv*2.-1.;k=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;varying vec3 k;uniform vec3 a,b;void main(){float t=atan(p.y,p.x),r=length(p)*(1.+.07*sin(t*3.+k.y*40.)+.05*sin(t*5.-k.y*23.));
   float s=${flat?'pow(max(0.,1.-r),1.35)':'1.-smoothstep(.34,1.,r)'};if(s<.004)discard;gl_FragColor=vec4(mix(a,b,clamp(.62+.5*p.y-.34*p.x,0.,1.)),s*k.x);
   #include <colorspace_fragment>
  }`});
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,n),o=new T.Object3D(),c=new T.Color();mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=flat?0:3;parent.add(mesh);
 return {mesh,reset(){mesh.count=0},put(x,y,z,w,h,alpha,turn=0){if(mesh.count>=n)return;const i=mesh.count++;o.position.set(x,y,z);o.rotation.set(flat?-PI/2:-.93,0,turn);o.scale.set(w,h,1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,c.setRGB(alpha,(i*.37)%1,0))},
  flush(){if(mesh.count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}}};
}
