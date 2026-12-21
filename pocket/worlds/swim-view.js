import {create,vents} from './swim.js';

export function view({scene,hero,camera,THREE:T,c}){
 const {sin,cos,PI}=Math,layout=create(c);
 let seed=c.seed;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
 };
 const egg=new T.SphereGeometry(.5,14,9),stone=new T.DodecahedronGeometry(.5),
  cube=new T.BoxGeometry(),ring=new T.TorusGeometry(.5,.038,6,36),
  cone=new T.ConeGeometry(.5,1,7),paints=new Map();
 function put(g,shape,color,x,y,z,w,h,d,angle=0){
  if(!paints.has(color))paints.set(color,new T.MeshLambertMaterial({color}));
  const m=new T.Mesh(shape,paints.get(color));m.scale.set(w,h,d);
  m.position.set(x,y,z);m.rotation.z=angle;g.add(m);return m;
 }
 const gold=0xffbc2c,ivory=0xfff8d5,teal=0x16e9d8,ink=0x102453;
 // Slowly travelling light shafts and two overlapping wave ridges.
 const water=new T.ShaderMaterial({
  uniforms:{clock:{value:0},offset:{value:0}},
  vertexShader:`varying vec2 p;
  void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float clock,offset;
  void main(){
   float y=clamp(.5+p.y/15.,0.,1.),x=p.x+offset*.22,t=clock*.28;
   vec3 col=mix(vec3(.004,.023,.118),vec3(.008,.37,.45),y);
   col=mix(col,vec3(.15,.83,.76),pow(y,4.));
   float r=x-p.y*.48+.26*sin(t+x*.8);
   float rays=sin(r*2.+t)+.65*sin(4.5*r-t)+.3*cos(9.*r);
   col+=vec3(.32,.68,.59)*smoothstep(.2,2.,rays)*y*y*.46;
   vec2 uv=vec2(x*.83,p.y*2.7);
   uv+=.39*sin(uv.yx*1.3+t)+.24*cos(uv*1.7-t);
   float lace=sin(uv.x+t)+cos(uv.y-t)+.52*cos(uv.x+uv.y+t);
   col+=vec3(.18,.37,.31)*(1.-smoothstep(.0,.17,abs(lace)))*smoothstep(.53,1.,y);
   float crest=p.y+.075*sin(4.*x+t*4.)+.18*sin(1.7*x-t);
   col+=vec3(.47,.71,.64)*smoothstep(6.7,7.3,crest);
   col+=vec3(.25,.42,.33)*exp(-abs(crest-6.55)*14.);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
 });
 const sea=new T.Mesh(new T.PlaneGeometry(32,18),water);sea.position.z=-28;scene.add(sea);
 // Static details share one draw per shape and depth layer.
 function batch(parent,build){
  const sets=new Map(),tmp=new T.Object3D(),tint=new T.Color();
  function add(shape,color,x,y,z,w,h,d,a=0){
   tmp.position.set(x,y,z);tmp.rotation.set(0,0,a);tmp.scale.set(w,h,d);tmp.updateMatrix();
   if(!sets.has(shape))sets.set(shape,[]);
   sets.get(shape).push([tmp.matrix.clone(),color]);
  }
  build(add);
  for(const [shape,list] of sets){
   const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),list.length);
   list.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.set(color))});
   parent.add(mesh);
  }
 }
 const far=group(scene),shoal=group(scene),currents=[];
 batch(far,add=>{
  for(let i=0;i<56;i++){
   const h=3+rnd()*11;
   add(stone,pick([0x155177,0x10637d,0x135979]),i*1.6-18,-7,-18+rnd(),4+rnd()*5,h,3,rnd()-.5);
  }
 });
 batch(shoal,add=>{
  for(let i=0;i<98;i++){
   const x=rnd()*110-18,y=2.2+sin(x*.48)*1.7+rnd()*2,k=.3+rnd()*.66;
   add(egg,0x0b6580,x,y,-10,k,k*.37,.16);
   add(cone,0x0b6580,x-k*.51,y,-10,k*.42,k*.35,.14,-PI/2);
   add(egg,0x6fdad4,x+k*.26,y+.04*k,-9.91,.055,.055,.04);
  }
 });
 const shoals=Array.from({length:6},(_,i)=>{
  const g=group(scene,i*21+4,0,-6),tails=group(g);
  const fish=Array.from({length:6},(_,j)=>({x:-j*.84,y:sin(j*2.4)*.69,k:.65+rnd()*.48}));
  const color=i%2?0xffa646:0x42c4ce;
  batch(g,add=>{
   for(const {x,y,k} of fish){
    add(egg,color,x,y,0,k,k*.45,.19,.09);
    add(egg,ivory,x-.1*k,y,.065,k*.14,k*.43,.09,-.13);
    add(egg,ink,x+.26*k,y+.07*k,.09,.09,.09,.055);
    add(cone,color,x-.12*k,y+.21*k,0,.37*k,.31*k,.08,.56);
   }
  });
  batch(tails,add=>{
   for(const {x,y,k} of fish)for(const d of [-1,1])
    add(egg,color,x-.51*k,y+d*.09*k,0,k*.34,k*.14,.12,-d*.71);
  });
  return {g,tails};
 });
 function coral(add,x,y,z,k,a,depth,col){
  const dx=-sin(a)*k,dy=cos(a)*k;
  add(egg,col,x+dx*.5,y+dy*.5,z,k*.29,k*1.36,k*.31,a);
  if(depth>0){
   for(const side of [-1,1])coral(add,x+dx,y+dy,z+.03,k*(.61+rnd()*.19),a+side*(.35+rnd()*.39),depth-1,col);
  }else add(egg,0xffd69a,x+dx,y+dy,z+.02,.11,.14,.12);
 }
 const reefColors=[0x213766,0x254375,0x205683,0x23627c];
 for(let i=-1;i<=9;i++){
  const g=group(scene,i*16);
  batch(g,add=>{
   add(cube,0x10244c,8,-8,0,16,2.4,4);
   for(let j=0;j<20;j++){
    const x=rnd()*16;
    add(stone,pick(reefColors),x,-7.3,rnd()*2,1.4+rnd()*3,1.1+rnd()*2,2,rnd()-.5);
    if(j%3===0)coral(add,x,-6.8,-1,.49+rnd()*.7,rnd()-.5,3,pick([0xff544e,0xff8745,0xff629c,0x4bd4be]));
    for(let d=-1;d<=1;d++)add(egg,pick([0x137c80,0x269889,0x40b8a2]),x+d*.23,-6.5,-2,.38,rnd()*2+1,1,-d*.4);
   }
  });
 }
 for(const r of layout.reefs){
  const g=group(scene,r.x,r.y);
  const jets=group(g);
  currents.push({jets,flow:r.flow});
  batch(jets,add=>{
   for(const x of [-4,4])for(let j=-1;j<=1;j++)for(const d of [-1,1])
    add(cube,0x8bf8ec,x+d*.19,j*.9,0,.54,.11,.14,-d*r.flow*.66);
   for(let j=0;j<20;j++)
    add(egg,0x5bcfdd,(j%2?1:-1)*(3.6+rnd()*1.5),rnd()*9-4.5,-1,.036,.24+rnd()*.46,.05);
  });
  batch(g,add=>{
   add(stone,0x132d5f,0,0,-.8,6.6,r.r*2,3);
   for(let j=0;j<16;j++){
    const x=rnd()*4.6-2.3;
    add(stone,pick(reefColors),x,(rnd()-.5)*1.9,-.6+rnd(),1.7,1.5+rnd()*.6,1.5,rnd());
   }
   for(let j=-2;j<=2;j++){
    coral(add,j,r.r-1,.38,.35+rnd()*.21,rnd()-.5,2,pick([0xff6558,0xffb53c,0xe564ab]));
    add(cone,0x214772,j,-r.r+.6,-.1,.88,1+rnd()*.6,.9,PI);
   }
   for(let j=0;j<7;j++){
    const x=rnd()*4-2,y=rnd()*1.8-1;
    for(let d=0;d<5;d++){
     const a=d*2*PI/5;
     add(egg,j%2?0xff8573:0xf9bd55,x+.12*sin(a),y+.12*cos(a),1.46,.11,.31,.09,-a);
    }
   }
  });
 }
 // Cartoon eagle ray with spotted wings, a white belly and a tapering tail.
 function manta(x,y,z,k){
  const g=group(scene,x,y,z);g.scale.setScalar(k);
  const fins=[];
  put(g,egg,0x285ac0,0,0,0,2.3,.96,1.64);
  put(g,egg,ivory,.13,-.2,.06,2.13,.69,1.62);
  put(g,cone,ink,-2,0,0,.18,2.8,.18,PI/2);
  for(const side of [-1,1]){
   const fin=group(g,0,0,side*.44);fins.push(fin);
   batch(fin,add=>{
    for(let i=0;i<11;i++){
     const a=i/11;
     add(egg,0x296ad3,-a*a*.72,.19*a*a,side*i*.17,1.93*(1-a),.41*(1-a),.64);
     if(i%2===0)add(egg,0xaefbff,.42-a,.21*(1-a+a*a),side*i*.17,.14,.046,.16);
    }
   });
   batch(g,add=>{
    add(egg,ivory,.69,.14,side*.59,.37,.38,.25);
    add(egg,ink,.74,.15,side*.67,.25,.26,.18);
    add(egg,0xffffff,.79,.21,side*.74,.08,.08,.08);
    add(egg,teal,1.06,0,side*.31,.68,.24,.24,.26);
   });
  }
  return {g,fins};
 }
 const ray=manta(65,0,0,1.68);
 const family=[];
 for(const side of [-1,1])for(let i=0;i<3;i++)
  family.push(manta(126+i*1.42,side*(3.25+.8*(i%2)),-2-i*.6,side>0?.81:.47));
 batch(scene,add=>{
  for(let i=0;i<9;i++){
   const t=i*PI/8;
   add(stone,pick(reefColors),128+cos(t)*4,-5.7+sin(t)*4,-4,2.3,2.4,2,t);
  }
  for(const side of [-1,1])add(ring,side>0?gold:teal,124,side*3.65,-1,3.8,3.8,.7);
 });
 const nets=layout.nets.map(({x,y})=>{
  const g=group(scene,x,y,1);
  const halves=[-1,1].map(d=>{
   const half=group(g);
   batch(half,add=>{
    for(const side of [-1,1])for(let n=-2;n<=2;n++){
     add(cube,0xff9653,n*.53-d*side*.32,d*.52,.1,.055,1.235,.07,side*.55);
     add(egg,ivory,n*.53-d*side*.64,d*1.04,.1,.13,.13,.13);
    }
    add(egg,gold,0,d*.12,.15,.68,.44,.58);
   });
   return half;
  });
  const rope=group(g,65-x,-y,-.18);
  put(rope,cube,ivory,(x-65)/2,y/2,0,Math.hypot(65-x,y),.065,.09,Math.atan2(y,x-65));
  const halo=put(g,ring,gold,0,0,.35,2.3,2.3,1);
  const spray=group(g);
  batch(spray,add=>{
   for(let j=0;j<14;j++){
    const a=j*PI/7,k=.55+rnd();
    add(egg,j%2?ivory:gold,k*sin(a),k*cos(a),.24,.08,.21,.08,-a);
   }
  });
  return {g,halo,rope,halves,spray,released:null};
 });
 const bubbles=[];
 for(const x of vents){
  batch(scene,add=>{
   for(const d of [-1,0,1]){
    add(cone,0x116c89,x+d*.52,-5.7,-1,.95,2.3,.99,d*.18);
    add(ring,teal,x+d*.39,-5,-.4,.51,.29,.45);
   }
   add(ring,teal,x,0,-.8,2.65,2.65,.6);
  });
  for(let i=0;i<12;i++){
   const size=.13+rnd()*.39;
   bubbles.push({x,i,m:put(scene,ring,0xa9ffff,x,0,-.5,size,size,.58)});
  }
 }
 // Alba, gardienne des Lanternes. Le casque, le phare et les palmes
 // partagent les mêmes articulations sur la couverture et en plongée.
 hero.visible=false;
 const diver=group(scene),head=group(diver,.43,.16),eyes=group(head,.105,.02,.554);
 const brass=0xe68c32,patina=0x137f82,suit=0x172b52,skin=0xc76c48,trim=c.color||0xff712e;
 const pearl=0xfff1bf,glass=0x73f7ed;
 function tube(parent,color,radius,points){
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
  return put(parent,new T.TubeGeometry(curve,24,radius,7,false),color,0,0,0,1,1,1);
 }
 batch(diver,add=>{
  add(egg,suit,-.22,-.045,0,1.22,.62,.65,.16);
  add(egg,trim,-.22,.09,.04,1.03,.49,.69,.15);
  add(egg,gold,-.53,.015,0,.2,.61,.66,.17);
  add(egg,ink,-.46,.32,0,.94,.46,.53,.26);
  add(egg,patina,-.5,.36,.025,.87,.41,.54,.26);
  for(const x of [-.7,-.34])add(egg,pearl,x,.36+(x+.5)*.25,.04,.12,.43,.56,.26);
  add(egg,brass,-.93,.27,.03,.19,.28,.26,.26);
  add(egg,teal,-.98,.28,.1,.11,.14,.16);
 });
 tube(diver,ink,.048,[[-.87,.28,0],[-.98,.58,0],[-.6,.76,.03],[-.16,.5,.13]]);
 batch(head,add=>{
  add(egg,brass,0,0,0,1.31,1.29,1.09);
  add(egg,trim,0,.045,.02,1.27,1.24,1.1);
  add(egg,ink,.105,0,.245,1.14,1.12,.52);
  add(ring,gold,.105,0,.38,1.075,1.075,1.32);
  add(ring,glass,.105,0,.418,.966,.97,.56);
  add(egg,0x182446,.105,0,.375,.94,.94,.28);
  add(egg,skin,.105,-.027,.466,.775,.734,.19);
  for(let i=0;i<10;i++){
   const a=i*PI/5;
   add(egg,ivory,.105+.532*cos(a),.532*sin(a),.428,.047,.047,.041);
  }
  for(let i=0;i<5;i++){
   const a=.43+i*.54;
   add(egg,0x332037,.105+.327*cos(a),.335*sin(a),.514,.24,.209,.12);
  }
  for(const d of [-1,1]){
   add(egg,0xff9264,.105+d*.23,-.098,.55,.124,.055,.021);
   add(egg,0x351e2f,.105+d*.166,.142,.57,.151,.034,.03,-.15*d);
  }
  add(egg,ink,.105,-.28,.532,.35,.24,.15);
  add(egg,brass,.105,-.27,.592,.26,.18,.066);
  for(let i=-1;i<=1;i++)add(egg,ink,.105+i*.055,-.27,.628,.026,.097,.014);
  add(egg,ivory,-.198,.25,.58,.055,.21,.03,-.79);
  add(egg,patina,-.489,.002,.21,.428,.475,.364);
  add(ring,gold,-.48,0,.373,.338,.338,.68);
 });
 const spiral=[];
 for(let i=0;i<=24;i++){
  const a=i*.38,r=.015+i*.005;
  spiral.push([-.48+r*cos(a),r*sin(a),.407]);
 }
 tube(head,pearl,.018,spiral);
 for(const d of [-1,1]){
  put(eyes,egg,0x20182d,d*.158,0,0,.112,.166,.061);
  put(eyes,egg,ivory,d*.158+.017,.035,.03,.042,.054,.018);
 }
 const lantern=group(head,-.18,.53);
 tube(lantern,brass,.037,[[0,0,0],[.06,.22,0],[.35,.351,0],[.56,.31,0],[.63,.18,0]]);
 put(lantern,egg,patina,.63,.184,0,.24,.134,.22);
 const bulb=put(lantern,egg,pearl,.63,.082,0,.203,.212,.205);
 const glow=new T.Mesh(egg,new T.MeshBasicMaterial({color:0xffe890,transparent:true,opacity:.23,depthWrite:false}));
 glow.position.copy(bulb.position);lantern.add(glow);
 const limbs=[-1,1].map(side=>{
  const leg=group(diver,-.59,-.068,side*.15),flipper=group(leg,-.52,0),arm=group(diver,-.13,-.101,side*.35);
  batch(leg,add=>{
   add(egg,suit,-.26,0,0,.703,.255,.24);
   add(egg,pearl,-.417,0,0,.094,.253,.25);
  });
  batch(flipper,add=>{
   add(egg,trim,-.13,0,0,.42,.206,.28);
   for(const d of [-1,1]){
    add(egg,patina,-.375,d*.071,0,.674,.175,.21,-d*.25);
    add(egg,teal,-.425,d*.086,.084,.51,.041,.046,-d*.25);
   }
  });
  batch(arm,add=>{
   add(egg,suit,.324,0,0,.82,.22,.21);
   add(egg,trim,.18,0,0,.487,.267,.27);
   add(egg,gold,.612,0,0,.12,.238,.23);
   add(egg,patina,.782,0,0,.326,.24,.262);
   add(egg,glass,.755,.1,.024,.165,.097,.14,-.27);
  });
  return {leg,flipper,arm,side};
 });
 const shears=group(limbs[1].arm,.917,0,.08);
 const blades=[-1,1].map(d=>{
  const pivot=group(shears);
  put(pivot,egg,pearl,.185,0,d*.018,.463,.084,.039);
  put(pivot,ring,gold,-.118,0,d*.018,.166,.131,.5);
  return pivot;
 });
 put(shears,egg,brass,0,0,.055,.134,.132,.066);
 const wake=Array.from({length:7},()=>put(scene,ring,ivory,0,0,2,.15,.15,.44));
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 let previousStage;
 return (s,t,dt,mode)=>{
  const cover=mode==='cover';
  if(reduced?.matches)t=cover?0:s.time;
  const cx=cover?58:Math.min(123,s.x+4);
  camera.position.x=sea.position.x=cx;camera.zoom=cover?1.38:1;camera.updateProjectionMatrix();
  water.uniforms.clock.value=t;water.uniforms.offset.value=cx;
  far.position.x=cx*.62;shoal.position.x=cx*.47+5*sin(t*.09);
  shoals.forEach(({g,tails},i)=>{
   const x=i*21+4+5*sin(.27*t+i);
   g.position.set(x,(i%2?3.7:-3.9)+.53*sin(t+i),-6);
   g.rotation.y=PI/2-Math.atan(8*cos(.27*t+i));
   g.rotation.z=.09*cos(t+i);
   tails.position.y=.12*sin(t*9+i);
  });
  for(const {jets,flow} of currents){
   const q=(t*.88)%1;
   jets.position.y=flow*.44*sin(2*PI*q);
   jets.scale.x=1+.016*sin(2*PI*q);
  }
  const target=!cover&&s.cut?s.nets[s.stage]:null;
  const facing=cover?1:target?Math.sign(target.x-s.x)||s.face:s.face;
  const speed=cover?.22:Math.min(1,Math.hypot(s.vx,s.vy)/7);
  const kick=sin(t*5.7)*(.165+speed*.39);
  const tilt=cover?-.26:target?0:s.vy*.072+.039*sin(t*2.7);
  const size=cover?1.84:.93;
  diver.position.set(cover?61.5:s.x,cover?1.53+.12*sin(t):s.y,3);
  diver.scale.set(facing*size,size,size);
  diver.rotation.z=facing*tilt;
  head.rotation.z=.13+.067*sin(t*2.15);
  head.rotation.y=cover?.12:.23;
  eyes.scale.y=Math.max(.083,Math.min(1,17*(1+cos(t*1.77))));
  eyes.position.x=.105+.022*sin(t*.97);
  lantern.rotation.z=.14*sin(t*3)-.19*speed;
  glow.scale.setScalar(.43+.044*sin(t*4));
  bulb.material.emissive.set(s.air<28&&!cover?0xff532a:0xffe6a1);
  for(const {leg,flipper,arm,side} of limbs){
   leg.rotation.z=side*(.29+kick);
   flipper.rotation.z=side*.33*cos(t*5.7)+.09;
   arm.rotation.z=side===1?-.82+.32*sin(t*3.1):.57+.27*cos(t*3.1);
   arm.scale.x=1;
   if(target&&side===1){
    const dx=facing*(target.x-s.x)/size-arm.position.x;
    const dy=(target.y-s.y)/size-arm.position.y;
    arm.rotation.z=Math.atan2(dy,dx);
    arm.scale.x=Math.max(.53,Math.min(1.75,Math.hypot(dx,dy)/1.21));
   }
  }
  shears.visible=!!target;
  blades.forEach((blade,i)=>blade.rotation.z=(i?1:-1)*(.205+.185*cos(s.cut*.51)));
  const moving=s.stage>=2&&!cover;
  const follow=moving&&previousStage!==undefined&&!reduced?.matches?1-Math.exp(-7*dt):1;
  if(moving){
   ray.g.position.x+=(s.x-2.7-ray.g.position.x)*follow;
   ray.g.position.y+=(s.y*.8-.34-ray.g.position.y)*follow;
  }else ray.g.position.set(cover?62.22:65,cover?-1.85:0,0);
  ray.g.rotation.y=cover?2.57:0;
  ray.g.scale.setScalar(cover?1.29:1.23);
  for(const {g,fins} of [ray,...family]){
   g.rotation.x=.52+.08*sin(t*2+g.position.x*.02);
   g.rotation.z=.085*sin(t*2.7);
   fins.forEach((f,i)=>f.rotation.x=(i?1:-1)*.52*sin(t*3.7+g.position.z));
  }
  nets.forEach((net,i)=>{
   const {g,halo,halves,rope,spray}=net;
   if(s.stage<=i)net.released=null;
   else if(previousStage===i)net.released=s.time;
   const q=net.released===null||reduced?.matches?1:Math.min(1,(s.time-net.released)/.78);
   const snapped=s.stage>i,cut=s.stage===i?s.cut/54:0;
   g.visible=!cover&&(!snapped||q<1);
   if(!g.visible)return;
   halo.visible=s.stage===i;
   halo.scale.setScalar(2.4+.12*sin(t*5)-cut*1.35);
   rope.scale.setScalar(snapped?Math.max(.001,1-q*3):1);
   spray.visible=snapped;
   spray.scale.setScalar(.35+q*1.58);
   spray.position.y=q*q;
   for(let j=0;j<2;j++){
    const h=halves[j],d=j?1:-1;
    h.scale.setScalar(snapped?1-q*q:1);
    h.rotation.z=snapped?d*q*2.7:cut*.07*sin(t*32);
    h.position.set(snapped?d*q*1.2:0,d*(snapped?.25+q*1.4:cut*.22)+(snapped?q*q:0),0);
   }
  });
  previousStage=s.stage;
  for(const {m,x,i} of bubbles){
   m.visible=!cover;
   m.position.set(x+.6*sin(i*7+t*1.6),-5+(i+t*1.8)%12,-.5);
  }
  wake.forEach((m,i)=>{
   const q=((t*2+i)%7)/7;
   m.position.set(diver.position.x-facing*(.83*size+q*1.2)+.18*sin(i+t*3),diver.position.y+q*2.2+.37*size,3.65);
   m.scale.setScalar(.08+q*.17);
  });
 };
}
