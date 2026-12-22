import {softBox} from './soft.js';
import {grain,weld,fish,boulder,twig,frond,spike,chimney,bubble,hoop,bed,rayGeometry,rayMaterial,wing,cord,netHalf} from './swim-life.js';
import {create,airVents,cutTarget} from './swim.js';
import {wreck,sunk,dusk} from './swim-wreck.js';

// Position alone determines the shot. Both knots stay in the same frame
// through a release, a dropped cut, a pause or the replay of a save.
function ramp(x,a,b){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return t*t*(3-2*t);
}
function rescueFrame(s,quiet){
 if(s.rescue){
  const dir=s.stage===1?-1:1;
  const lead=quiet?0:dir*3.1*(1-2*ramp(s.turn,0,64));
  const contact=Math.max(1-ramp(Math.abs(s.x-60),3,9),1-ramp(Math.abs(s.x-4),2,8),1-ramp(Math.abs(s.x-81),2,8));
  return {x:Math.min(123,Math.max(4,s.x+lead)),y:0,zoom:quiet?1:1+.16*contact*(1-ramp(Math.abs(s.y),2.3,4.2))};
 }
 const ahead=Math.min(123,s.x+4);
 if(quiet||s.x<=46||s.x>=86)return {x:ahead,y:0,zoom:1};
 const leave=1-ramp(s.x,72,86);
 const near=ramp(s.x,46,58)*leave;
 // Ease the lead back across both nets, so the freed ray stays in view.
 const lead=4*ramp(s.x,57,70)*leave;
 // Pull back near the surface and seabed to keep the fins clear of the HUD.
 const gain=.48-.36*ramp(Math.abs(s.y),2,5.45);
 return {x:ahead-lead,y:.29*s.y*near,zoom:1+gain*near};
}

export function view({scene,hero,camera,THREE:T,c}){
 const {sin,cos,PI}=Math,layout=create(c);
 let seed=c.seed;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
 };
 const egg=new T.SphereGeometry(.5,22,15),stones=[2.1,5.6,8.3].map(k=>boulder(T,k)),stone=stones[0],shelf=boulder(T,4.4,{seg:84,rows:44,fine:.012}),
  cube=softBox(T),ring=new T.TorusGeometry(.5,.038,10,48),gate=hoop(T),rope3=cord(T),line3=cord(T).rotateZ(PI/2),
  cone=new T.ConeGeometry(.5,1,18),stalk=twig(T),leaf=frond(T),drip=spike(T),vent=chimney(T),paints=new Map();
 function put(g,shape,color,x,y,z,w,h,d,angle=0){
  const key=color+(shape.attributes.color?'v':'');
  if(!paints.has(key))paints.set(key,new T.MeshLambertMaterial({color,vertexColors:!!shape.attributes.color}));
  const m=new T.Mesh(shape,paints.get(key));m.scale.set(w,h,d);
  m.position.set(x,y,z);m.rotation.z=angle;g.add(m);return m;
 }
 const gold=0xffbc2c,ivory=0xfff8d5,teal=0x16e9d8,ink=0x102453;
 // The shoulders of distant rocks fade into blue water before the fish do.
 scene.fog=new T.Fog(0x0d6087,52,74);
 const water=new T.ShaderMaterial({
  uniforms:{clock:{value:0},offset:{value:0},cave:{value:0},beam:{value:new T.Vector2()}},
  vertexShader:`varying vec2 p;
  void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float clock,offset,cave;uniform vec2 beam;
  void main(){
   float y=clamp(.5+p.y/15.,0.,1.),x=p.x+offset*.22,t=clock*.28;
   vec3 col=mix(vec3(.003,.013,.067),vec3(.004,.163,.342),y);
   col=mix(col,vec3(.018,.73,.67),pow(y,3.4));
   // Beams open toward the seabed. A second, finer layer drifts across the first.
   float r=(x-p.y*.43)/(1.17-.16*y)+.16*sin(t+x*.41);
   float rays=sin(r*1.89+t)+.65*sin(4.3*r-t)+.3*cos(9.*r);
   float gleam=pow(max(0.,sin(1.7*r+t*.62+.65*cos(2.4*r-t*.7))),12.);
   float depth=smoothstep(.04,1.,y);
   float windowLight=.5+.5*cos(.64*r+.42*t);
   col+=vec3(.25,.68,.64)*depth*windowLight*(.42*smoothstep(.12,2.,rays)+.13*gleam);
   col+=vec3(.095,.21,.17)*depth*depth*windowLight;
   vec2 uv=vec2(x*1.35,p.y*5.7);
   uv+=.39*sin(uv.yx*1.3+t)+.24*cos(uv*1.7-t);
   float lace=sin(uv.x+t)+cos(uv.y-t)+.52*cos(uv.x+uv.y+t);
   col+=vec3(.20,.41,.37)*(1.-smoothstep(.0,.27,abs(lace)))*smoothstep(.69,1.,y);
   float crest=p.y+.075*sin(4.*x+t*4.)+.18*sin(1.7*x-t);
   col+=vec3(.47,.71,.64)*smoothstep(6.7,7.3,crest);
   col+=vec3(.25,.42,.33)*exp(-abs(crest-6.55)*14.);
   if(cave>0.){
    vec2 d=p-beam;
    float spot=exp(-.09*dot(d,d));
    vec3 blue=col*vec3(.39,.21,.65)+vec3(.022,.002,.071);
    col=mix(col,blue+spot*vec3(.085,.18,.19),cave);
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
 });
 const sea=new T.Mesh(new T.PlaneGeometry(32,18),water);sea.position.z=-28;scene.add(sea);
 // Static details share one draw per shape and depth layer.
 const matter=[false,true].map(vertexColors=>grain(new T.MeshLambertMaterial({vertexColors})));
 function batch(parent,build){
  const sets=new Map(),tmp=new T.Object3D(),tint=new T.Color();
  function add(shape,color,x,y,z,w,h,d,a=0){
   tmp.position.set(x,y,z);tmp.rotation.set(0,0,a);tmp.scale.set(w,h,d);tmp.updateMatrix();
   // Three worn rocks take turns, so no two neighbours share an outline.
   if(shape===stone)shape=stones[Math.abs(Math.round(x*7+y*13))%3];
   if(!sets.has(shape))sets.set(shape,[]);
   sets.get(shape).push([tmp.matrix.clone(),color]);
  }
  build(add);
  for(const [shape,list] of sets){
   const mesh=new T.InstancedMesh(shape,matter[+!!shape.attributes.color],list.length);
   list.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.set(color))});
   parent.add(mesh);
  }
 }
 const far=group(scene),shoal=group(scene),currents=[];
 // Small polyps and buds. Keep high tessellation for Alba.
 const bud=new T.SphereGeometry(.5,12,8);
 // The distant layers are cut into lengths, so only the stretch in view is drawn.
 for(let part=0;part<4;part++)batch(far,add=>{
  for(let i=part*14;i<part*14+14;i++){
   const h=3+rnd()*11;
   const x=i*1.6-18;
   add(stone,pick([0x112e57,0x184767,0x183359]),x,-7,-18+rnd(),4+rnd()*5,h,3,rnd()-.5);
   if(i%4===0){
    for(let j=0;j<5;j++){
     const px=x+j*.49;
     add(stone,0x11385c,px,-6,-16,2.4,1+h*.62+1.6*sin(2*px),2,.46*sin(i+j));
    }
   }
  }
 });
 const distant=fish(T,{back:0x9fb8c0,side:0xffffff,belly:0xdff6f2,eye:0xc8fff6,fine:0}),flock=Array.from({length:98},()=>{const x=rnd()*110-18;return [x,2.2+sin(x*.48)*1.7+rnd()*2,.18+rnd()*.44]}).sort((a,b)=>a[0]-b[0]);
 for(let part=0;part<7;part++)batch(shoal,add=>{for(const [x,y,k] of flock.slice(part*14,part*14+14))add(distant,0x198b98,x-k*.1,y,-10,k*1.2,k*1.05,.8)});
 // A single instanced school. The two streams part around the swimmer or the ray.
 // Coordinates are analytic so seeking, resuming and reduced motion need no particles to catch up.
 const fryGeo=fish(T,{back:0x7f9db5,side:0xe8f6fa,belly:0xffffff,fin:0xa8c4d4,fine:0});
 const fry=new T.InstancedMesh(fryGeo,new T.MeshLambertMaterial({vertexColors:true}),42);
 fry.instanceMatrix.setUsage(T.DynamicDrawUsage);
 fry.frustumCulled=false;
 scene.add(fry);
 const minnow=new T.Object3D(),glint=new T.Color();
 function school(s,t,cover,quiet){
  const swimmerX=cover?61.5:s.x,swimmerY=cover?1.53:s.y;
  const active=!cover&&!quiet;
  const opening=nets[s.rescue?0:1].released;
  const age=opening===null?2:s.time-opening;
  const rush=active&&age>=0&&age<1.6?sin(PI*age/1.6):0;
  for(let i=0;i<fry.count;i++){
   const j=i%14,band=(i-j)/14,phase=2.4*i+band,dir=band===1?-1:1;
   const x0=17+band*14+dir*t*.92+1.5*sin(t*.4+band)-dir*.52*j;
   // Repeat only off camera, with generous space either side of the viewport.
   const x=x0+42*Math.round((swimmerX+4-x0)/42);
   const ch=band===1?-1:1;
   const base=ch*(2.06+sin(x*.39+band+t*.55)*.92+sin(phase)*.55+.28*cos(t*2.7+j));
   // Keep each stream on its own side, including a direct approach at equal depth.
   const dx=x-swimmerX,dy=base-swimmerY;
   const rx=x-ray.g.position.x,ry=base-ray.g.position.y;
   const swimmer=Math.max(0,1-(dx*dx*.033+dy*dy*.082));
   const wing=Math.max(0,1-(rx*rx*.029+ry*ry*.062));
   const bend=active?ch*Math.max(swimmer*swimmer,wing*wing):0;
   const kick=rush*Math.max(0,1-Math.abs(x-66)/10);
   const y=base+2.25*bend+ch*kick*(.84+.51*cos(phase));
   const k=(.51+.12*cos(phase)+.055*band)*(1+.17*kick);
   minnow.position.set(x+dir*kick*.84,y,-8.4+band);
   minnow.rotation.set(.49*sin(t*2+phase),(dir<0?PI:0)+.29*sin(7*t+phase),.26*cos(.39*x+t*.55)+.13*sin(phase+t*2)+dir*(.55*bend+.36*ch*kick),'ZYX');
   minnow.scale.setScalar(k);
   minnow.updateMatrix();fry.setMatrixAt(i,minnow.matrix);
   const flash=Math.pow(Math.max(0,cos(.73*x+phase*.18+t*2)),8);
   glint.setRGB(.2+.62*flash,.5+.42*flash,.62+.33*flash);
   fry.setColorAt(i,glint);
  }
  fry.instanceMatrix.needsUpdate=fry.instanceColor.needsUpdate=true;
 }
 // Both flanks are finished: the shoals turn round at each end of their beat.
 const wag={value:0},kinds=[fish(T,{back:0x2a9fb0,side:0x4fd0d6,belly:0xd8fff2,band:0xfff8d5,fin:0x9ff0e6}),fish(T,{back:0xf27a22,side:0xffa646,belly:0xffe2a4,band:0xfff8d5,fin:0xffd27a})];
 const swim=new T.MeshLambertMaterial({vertexColors:true});
 swim.onBeforeCompile=q=>{q.uniforms.wag=wag;q.vertexShader='uniform float wag;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float tail=max(0.,.12-position.x);transformed.z+=tail*tail*.62*sin(wag+instanceMatrix[3].x*2.);}')};
 const shoals=Array.from({length:6},(_,i)=>{
  const g=group(scene,i*21+4,0,-6),mesh=new T.InstancedMesh(kinds[i%2],swim,6),m=new T.Object3D();
  const list=Array.from({length:6},(_,j)=>[((j*.38)%1-.5)*3.9,sin(j*2.4)*.72,.3*sin(j*4),.65+rnd()*.48]);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
  // The shoal keeps its shape: at the end of the beat each fish turns in place.
  const pose=t=>{list.forEach(([x,y,z,k],j)=>{const u=.27*(t-j*.16)+i,c=Math.cos(u);
    m.position.set(x+5*sin(u),y+.12*sin(t*1.3+j*2),z);m.rotation.set(0,PI/2-Math.atan(16*c),.09*c);m.scale.setScalar(k);m.updateMatrix();mesh.setMatrixAt(j,m.matrix)});mesh.instanceMatrix.needsUpdate=true};
  g.add(mesh);return {g,pose};
 });
 function coral(add,x,y,z,k,a,depth,col){
  const dx=-sin(a)*k,dy=cos(a)*k;
  add(stalk,col,x+dx*.5,y+dy*.5,z,k*.27,k*1.16,k*.31,a);
  if(depth>0){
   for(const side of [-1,1])coral(add,x+dx,y+dy,z+.03,k*(.61+rnd()*.19),a+side*(.35+rnd()*.39),depth-1,col);
  }else add(bud,0xffd69a,x+dx,y+dy,z+.02,.11,.14,.12);
 }
 const reefColors=[0x213766,0x254375,0x205683,0x23627c];
 for(let i=-1;i<=9;i++){
  const g=group(scene,i*16);
  g.add(new T.Mesh(bed(T,i*16,i*16+16).translate(-i*16,0,0),matter[1]));
  batch(g,add=>{
   for(let j=0;j<20;j++){
    const x=rnd()*16;
    add(stone,pick(reefColors),x,-7.3,rnd()*2,1.4+rnd()*3,1.1+rnd()*2,2,rnd()-.5);
    // Nothing grows on the mineral of a vent.
    const clear=airVents(layout).every(v=>Math.abs(i*16+x-v)>2.1);
    if(j%3===0)coral(clear?add:()=>{},x,-6.95,-1,.49+rnd()*.7,rnd()-.5,3,pick([0xff544e,0xff8745,0xff629c,0x4bd4be]));
    for(let d=-1;d<=1;d++)add(leaf,pick([0x137c80,0x269889,0x40b8a2]),x+d*.23,-6.5,-2,.44,rnd()*2+1,1,-d*.4);
   }
  });
 }
 // One indexed ribbon bed behind the playable plane. The current only
 // bends the tips. Its own deterministic phase keeps the reef seed intact.
 const bladesXYZ=[],bladesColor=[],bladeIndex=[],kelpColor=new T.Color(),tip=new T.Color(0x118489);
 for(let i=0;i<42;i++){
  const root=i*2.7-16+1.25*sin(i*25.7);
  const height=3.35+1.88*sin(i*.88)+.62*cos(i*3.1);
  for(let branch=-2;branch<=2;branch++){
   const h=height*(1-.12*Math.abs(branch))+.49*sin(branch*6.9+i);
   const width=.19+.088*cos(i+branch);
   const base=bladesXYZ.length/3;
   for(let j=0;j<=9;j++){
    const u=j/9;
    const x=root+.15*branch+branch*h*.16*u+.21*u*sin(i+u*7);
    const y=-7.55+h*u;
    const w=width*(.58+.57*sin(4*u))*(1-.67*u);
    kelpColor.set(0x0a244f).lerp(tip,u*(.77+.22*cos(i)));
    bladesXYZ.push(x-w,y,-12,x+w,y,-12);
    bladesColor.push(kelpColor.r,kelpColor.g,kelpColor.b,kelpColor.r,kelpColor.g*1.14,kelpColor.b*1.13);
    const n=base+2*j;
    if(j)bladeIndex.push(n-2,n-1,n,n,n-1,n+1);
   }
  }
 }
 const kelp=new T.BufferGeometry();
 kelp.setAttribute('position',new T.Float32BufferAttribute(bladesXYZ,3));
 kelp.setAttribute('color',new T.Float32BufferAttribute(bladesColor,3));
 kelp.setIndex(bladeIndex);
 const drift={value:0};
 const meadow=new T.Mesh(kelp,new T.ShaderMaterial({
  vertexColors:true,uniforms:{drift},
  vertexShader:`varying vec3 tint;uniform float drift;
   void main(){
    vec3 v=position;
    float reach=(v.y+7.55)*.17;
    v.x+=reach*reach*.52*sin(drift+v.x*.38+v.y*1.1);
    tint=color;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
   }`,
  fragmentShader:`varying vec3 tint;
   void main(){
    gl_FragColor=vec4(tint,1.);
    #include <colorspace_fragment>
   }`
 }));
 scene.add(meadow);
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
   add(shelf,0x20457a,0,0,-.8,6.6,r.r*2.04,3);
   for(let j=0;j<16;j++){
    const x=rnd()*4.6-2.3;
    add(stone,pick(reefColors),x,(rnd()-.5)*1.9,-.6+rnd(),1.7,1.5+rnd()*.6,1.5,rnd());
   }
   for(let j=-2;j<=2;j++){
    coral(add,j,r.r-1.11,1.01,.36+rnd()*.23,rnd()-.5,2,pick([0xff6558,0xffb53c,0xe564ab]));
    for(let k=0;k<4;k++){
     const a=-.74+.48*k+.12*sin(j*4);
     const h=.53+.34*cos(j*2+k+r.x);
     add(leaf,k%2?0x23afa0:0x55dfbf,j-.26*sin(a),r.r-1.15+.23*cos(a),1.09,.25,h,.22,a);
    }
    add(drip,0x2b5684,j,-r.r+.5,-.1,1.15,1.3+rnd()*.6,.9);
   }
   for(let j=0;j<7;j++){
    const a0=r.x*1.35+j*3.23;
    const x=(j%4-1.5)*1.17+(j>3?.58:0)+.58*(rnd()-.5);
    const y=(j>3?-.76:.16)+.56*(rnd()-.5);
    const k=.74+.25*cos(a0*.83);
    for(let d=0;d<5;d++){
     const a=a0+d*2*PI/5;
     add(bud,j%2?0xff8573:0xf9bd55,x+.12*k*sin(a),y+.12*k*cos(a),1.46,.11*k,.31*k,.09,-a);
    }
   }
  });
 }
 // Cartoon eagle ray with spotted wings, a white belly and a tapering tail.
 const rayGeo=rayGeometry(T);
 function manta(x,y,z,k){
  const g=group(scene,x,y,z),{mat,beat}=rayMaterial(T);g.scale.setScalar(k);
  const m=new T.Mesh(rayGeo,mat);m.frustumCulled=false;g.add(m);return {g,beat};
 }
 const ray=manta(65,0,0,1.68);
 const family=[];
 for(const side of [-1,1])for(let i=0;i<3;i++)
  family.push(manta(126+i*1.42,side*(3.25+.8*(i%2)),-2-i*.6,side>0?.81:.47));
 batch(scene,add=>{
  for(let i=0;i<9;i++){
   const t=i*PI/8;
   add(stone,pick(reefColors),128+cos(t)*4,-5.7+sin(t)*4,-4,2.75,2.6,2,t);
   // A second course breaks the string of pearls, with weed in its joints.
   for(const [d,k] of [[3.05,1.1],[4.95,1.25]])add(stone,reefColors[(i*3+(d>4?1:0))%4],128+cos(t+.2)*d,-5.7+sin(t+.2)*d,-3.5,k*1.2,k,1.2,t*3);
   for(const d of [-.3,0,.3])if(i>0&&i<8)add(leaf,[0x23afa0,0x137c80,0x40b8a2][(i+(d>0?1:0))%3],128+cos(t+d*.25)*5.05,-5.7+sin(t+d*.25)*5.05,-2.5,.36,1.15,.4,t-PI/2+d*1.6);
  }
  for(const side of [-1,1])add(gate,side>0?gold:teal,124,side*3.65,-1,3.8,3.8,2.2);
 });
 const mesh=[-1,1].map(d=>netHalf(T,d)),twine=new T.MeshLambertMaterial({vertexColors:true});
 // The strap the poachers left across her back, until both knots are cut.
 const strap=group(ray.g);
 {const over=k=>new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:22},(_,i)=>{const [side,a]=i<11?[(i-5)/5,PI/2]:[(16-i)/5,PI*1.5],p=wing(side*.4,a);return new T.Vector3(.04+k+p[0]*0,p[1]+(i<11?.035:-.035),p[2])}),true),48,.03,6);
  const w=weld(T);for(const k of [-.045,.045])w.add(over(k),0xffe9b8);w.add(new T.TorusGeometry(.13,.035,8,26),0xffbc2c,[.04,.44,.3],[1,1,1],[PI/2-.6,0,0]).add(new T.SphereGeometry(.5,12,8),0xe68c32,[.04,.46,.3],[.12,.1,.12]);
  strap.add(new T.Mesh(w.done(),twine))}
 const nets=layout.nets.map(({x,y})=>{
  const g=group(scene,x,y,1);
  const halves=[-1,1].map(d=>{const half=group(g);half.add(new T.Mesh(mesh[d>0?1:0],twine));return half});
  const rope=group(g,65-x,-y,-.18);
  put(rope,rope3,ivory,(x-65)/2,y/2,0,Math.hypot(65-x,y),.085,.1,Math.atan2(y,x-65));
  const halo=put(g,gate,gold,0,0,.35,2.3,2.3,1.6);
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
 for(const x of airVents(layout)){
  batch(scene,add=>{
   for(const [d,w,h] of [[-1,1.05,1.75],[1,.95,1.45],[.05,1.2,2.5]])add(vent,0x1c7f95,x+d*.72,-7.05+h*.5,d?-1.2:-.9,w,h,1,-d*.12);
   for(let j=0;j<5;j++)add(stone,j%2?0x1b5f7c:0x23627c,x+(j-2)*.62,-6.98+.06*(j%2),-.3-.3*(j%2),.75,.5,.6,j);
   add(gate,teal,x,0,-.8,2.65,2.65,1.6);
  });
  for(let i=0;i<12;i++)bubbles.push({x,i,size:.13+rnd()*.39});
 }
 const pearlGeo=bubble(T),foamy=new T.InstancedMesh(pearlGeo,new T.MeshLambertMaterial({color:0xa9ffff,emissive:0x1d4a50}),bubbles.length);
 foamy.instanceMatrix.setUsage(T.DynamicDrawUsage);foamy.frustumCulled=false;scene.add(foamy);
 // Alba porte sa lanterne au-dessus du masque.
 hero.visible=false;
 const diver=group(scene),head=group(diver,.43,.12),eyes=group(head,.14,.053,.64);
 const brass=0xe68c32,patina=0x137f82,suit=0x172b52,skin=0xff9861,trim=c.color||0xff712e;
 const pearl=0xfff1bf,glass=0x73f7ed,hair=0x371c39;
 batch(diver,add=>{
  add(egg,suit,-.26,-.07,0,1.22,.55,.62,.18);
  add(egg,trim,-.22,.03,.04,1.02,.52,.65,.18);
  add(egg,gold,-.59,-.025,0,.19,.56,.67,.18);
  add(egg,ink,-.655,.25,0,.91,.44,.53,.2);
  add(egg,patina,-.655,.29,.03,.86,.4,.54,.2);
  for(const x of [-.865,-.505])add(egg,pearl,x,.29+(x+.655)*.2,.04,.12,.42,.56,.2);
  add(egg,brass,-.257,.367,.085,.224,.243,.291,.2);
  add(egg,gold,-.286,.359,.243,.198,.189,.168);
 });
 batch(head,add=>{
  add(egg,hair,-.046,.075,0,1.28,1.29,1.09);
  add(egg,trim,-.48,.5,0,.52,.29,.55,.74);
  add(egg,hair,-.6,.674,0,.61,.54,.58);
  add(egg,hair,-.78,.6,.1,.36,.33,.41);
  add(egg,0x79394b,-.7,.84,.16,.24,.08,.08,.37);
  const lens=new T.SphereGeometry(.5,32,20);
  add(lens,skin,.08,-.062,.197,1.075,1.062,.75);
  add(egg,hair,-.084,.416,.32,.73,.38,.43,.26);
  add(egg,hair,.29,.414,.32,.55,.29,.4,-.54);
  add(egg,teal,-.348,.028,.295,.67,.184,.54,.09);
  add(egg,trim,-.457,-.074,.391,.36,.434,.33);
  add(egg,gold,-.466,-.054,.509,.235,.287,.139);
  add(lens,ink,.125,.104,.477,1.153,.721,.259);
  add(lens,glass,.125,.104,.523,1.09,.651,.204);
  add(lens,ink,.14,.098,.57,.971,.55,.137);
  add(lens,0xffbb7d,.14,.098,.605,.881,.457,.09);
  for(const d of [-1,1]){
   add(egg,0xff7455,.14+d*.299,.01,.653,.146,.069,.026);
   add(egg,hair,.14+d*.189,.23,.659,.173,.045,.052,-.15*d);
  }
  add(egg,ivory,-.222,.202,.664,.059,.191,.031,-.91);
  add(egg,ivory,-.14,.223,.668,.034,.093,.027,-.91);
 });
 const demand=group(head,.15,-.383,.555);
 batch(demand,add=>{
  add(egg,ink,0,0,0,.481,.337,.276);
  add(egg,brass,-.202,0,.044,.155,.166,.14);
  add(egg,ink,.193,-.043,.031,.18,.124,.144,-.26);
  add(egg,gold,0,0,.084,.331,.31,.157);
  add(egg,suit,0,0,.131,.239,.226,.103);
  for(const d of [-1,0,1])add(egg,glass,.056*d,0,.183,.026,d?.089:.14,.02);
 });
 const outlet=group(demand,.27,-.071,.032);
 const coupling=new T.Vector3(-.2,0,.044),end=new T.Vector3();
 // Le flexible part du premier étage, contourne l’épaule et
 // accompagne le mouvement du raccord sur le deuxième étage.
 const route=new T.CatmullRomCurve3([
  new T.Vector3(),new T.Vector3(-.164,-.167,.27),
  new T.Vector3(-.07,-.534,.467),new T.Vector3(.227,-.793,.467),
  new T.Vector3(.597,-.812,.438),new T.Vector3(.725,-.615,.338)
 ]);
 const hose=put(diver,new T.TubeGeometry(route,28,.044,8,false),ink,-.286,.359,.243,1,1,1);
 const breath=new T.Vector3();
 for(const d of [-1,1]){
  put(eyes,egg,0x20182d,d*.185,0,.039,.144,.204,.085);
  put(eyes,egg,ivory,d*.185+.024,.037,.08,.054,.064,.021);
 }
 const lantern=group(head,.04,.508,.19);
 put(lantern,egg,trim,.04,.042,.15,.416,.383,.369);
 const bulb=put(lantern,egg,pearl,.101,.063,.272,.264,.245,.193);
 const glow=new T.Mesh(egg,new T.MeshBasicMaterial({color:0xffe890,transparent:true,opacity:.23,depthWrite:false}));
 glow.position.copy(bulb.position);lantern.add(glow);
 // A soft fan attached to the bulb, visible chiefly in the darker water.
 const torch={value:0},beamLength=4.8;
 const coneLight=new T.Mesh(new T.PlaneGeometry(beamLength,3.8),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{torch},
  vertexShader:`varying vec2 point;
   void main(){
    point=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 point;uniform float torch;
   void main(){
    float r=abs(point.y-.5)/(.026+.45*point.x);
    float falloff=(1.-smoothstep(.42,1.,r))*(1.-smoothstep(0.,1.,point.x));
    gl_FragColor=vec4(1.,.945,.61,torch*falloff);
   }`
 }));
 const projector=group(lantern,bulb.position.x,bulb.position.y,bulb.position.z);
 projector.rotation.z=-.2;
 coneLight.position.x=beamLength*.5;projector.add(coneLight);
 // Une seule voilure par pied. La nervure centrale et les bords
 // suivent la même courbure, ancrée au chausson.
 function fin(parent,side){
  const pos=[],colors=[],index=[],tint=new T.Color();
  const rails=[-1,-.82,-.15,.15,.82,1];
  for(let i=0;i<=16;i++){
   const u=i/16;
   for(const v of rails){
    const j=pos.length/3;
    const span=.061+.116*sin(u*1.48)-.021*Math.pow(u,12);
    pos.push(-.12-.927*u+(.048*v*v+.079*side*v)*Math.pow(u,6),v*span,.046*(1-v*v));
    tint.set(Math.abs(v)===1?0xc84919:i>=14?pearl:Math.abs(v)<.2?0xffe978:side===1?gold:0xff841a);
    colors.push(tint.r,tint.g,tint.b);
    if(i&&v!==-1)index.push(j-7,j-6,j,j-7,j,j-1);
   }
  }
  const geo=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pos,3);
  geo.setAttribute('position',p);
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  const blade=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  parent.add(blade);
  let lastBend;
  return bend=>{
   if(bend===lastBend)return;
   lastBend=bend;
   for(let j=0;j<p.count;j++){
    const u=Math.floor(j/6)/16;
    p.setY(j,pos[j*3+1]+bend*u*u);
   }
   p.needsUpdate=true;
   geo.computeVertexNormals();
  };
 }
 const limbs=[-1,1].map(side=>{
  const leg=group(diver,-.59,-.096,side*.15),shin=group(leg,-.404,0),flipper=group(shin,-.384,0),arm=group(diver,-.13,-.101,side*.303);
  put(leg,egg,suit,-.194,0,0,.622,.254,.251);
  batch(shin,add=>{
   add(egg,suit,-.159,0,0,.551,.212,.211);
   add(egg,glass,-.247,0,0,.102,.219,.225);
  });
  batch(flipper,add=>{
   add(egg,trim,-.11,0,0,.417,.218,.268);
   add(egg,gold,-.199,0,.037,.217,.227,.232);
  });
  batch(arm,add=>{
   add(egg,suit,.324,0,0,.82,.22,.21);
   add(egg,trim,.18,0,0,.487,.267,.27);
   add(egg,gold,.612,0,0,.12,.238,.23);
   add(egg,patina,.782,0,0,.38,.288,.29);
   add(egg,glass,.755,.1,.024,.165,.097,.14,-.27);
   // A thumb and a rolled cuff turn the mitt into a hand.
   add(egg,patina,.79,.13,.1,.24,.115,.13,.75);
   add(egg,brass,.655,0,0,.075,.262,.262);
  });
  return {leg,shin,flipper,bend:fin(flipper,side),arm,side};
 });
 const shears=group(limbs[1].arm,.917,0,.08);
 const blades=[-1,1].map(d=>{
  const pivot=group(shears);
  put(pivot,egg,pearl,.185,0,d*.018,.463,.084,.039);
  put(pivot,ring,gold,-.118,0,d*.018,.166,.131,.5);
  return pivot;
 });
 put(shears,egg,brass,0,0,.055,.134,.132,.066);
 const wake=new T.InstancedMesh(pearlGeo,new T.MeshBasicMaterial({color:ivory}),7);
 wake.instanceMatrix.setUsage(T.DynamicDrawUsage);
 wake.frustumCulled=false;
 scene.add(wake);
 const bubblePose=new T.Matrix4();
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 function rescueArt(){
  const root=group(scene),blue=0x185885,mint=0x94fff4,rose=0xff7767;
  const buoy=group(root,56,0,.4),secured=group(buoy);
  batch(buoy,add=>{
   add(egg,ink,0,0,-.17,2.1,2.1,.24);
   add(gate,teal,0,0,0,2.1,2.1,1.4);
   add(ring,ivory,0,.52,.06,.36,.36,.58);
   add(egg,mint,0,-.12,.04,.16,1.14,.16);
   add(egg,mint,0,.19,.04,.93,.15,.13);
   for(const d of [-1,1]){
    add(egg,mint,d*.32,-.51,.04,.81,.19,.15,d*.48);
    add(leaf,ivory,d*.68,-.2,.06,.34,.5,.2,-d*.3);
   }
  });
  const dial=new T.RingGeometry(1.17,1.34,40,1,PI/2);
  put(buoy,dial,gold,0,0,.08,1,1,1);
  batch(secured,add=>{
   add(ring,gold,0,-.96,.14,.41,.38,.55);
   for(let j=0;j<3;j++)add(egg,ivory,0,-1.18-j*.115,.14,.4,.15,.21,-.19);
  });
  const line=put(secured,line3,gold,0,0,.09,.11,1,.1);

  const grotto=group(root,3,0,-1.6);
  batch(grotto,add=>{
   add(egg,ink,0,0,-.5,4.68,3.54,.48);
   for(let j=0;j<16;j++){
    const a=PI*j/8;
    add(stone,reefColors[j%4],2.26*cos(a),1.68*sin(a),-.21,1.16,.83,.66,a+PI/2);
   }
   for(const d of [-1,1]){
    coral(add,d*1.94,-1.12,.18,.55,d*.16,2,d===1?rose:teal);
    for(let j=-2;j<=2;j++)add(leaf,j%2?0x23afa0:0x55dfbf,d*1.94+j*.1,-1.02+.03*Math.abs(j),.3+.02*j,.2,.62-.08*Math.abs(j),.2,-j*.34);
    for(let i=0;i<5;i++){
     const a=.46+i*.31,k=.16+.073*sin(2*i);
     add(egg,i%2?ivory:mint,d*2*cos(a),1.5*sin(a),.21,k,k,k);
    }
   }
  });
  const bells=[-1,1].map(side=>{
   const g=group(grotto,0,side*2.9,1.9),call=group(g);
   batch(g,add=>{
    add(egg,ink,0,0,-.16,1.96,1.91,.31);
    add(gate,teal,0,0,0,1.95,1.95,1.2);
    for(let j=-3;j<=3;j++){
     const a=j*.34;
     add(egg,j%2?0xff9273:0xffcb95,.56*sin(a),-.28+.56*cos(a),.04-.029*Math.abs(j),.346,1.006,.25,-a);
    }
    add(egg,rose,0,-.288,.097,1.28,.39,.255);
    add(egg,ivory,0,-.248,.226,.569,.569,.51);
    add(egg,mint,-.084,-.139,.464,.161,.119,.065);
   });
   const waves=[1.15,1.46].map(r=>put(call,ring,gold,0,0,.04,r*2,r*2,.54));
   batch(call,add=>{
    for(const d of [-1,1])for(const a of [-.38,.38])
     add(egg,ivory,d*1.69,a,.06,.389,.136,.14,d*a);
   });
   return {side,call,waves};
  });
  const miss=group(grotto,1.95,0,2.55);
  batch(miss,add=>{
   add(egg,ink,0,0,0,1.36,1.36,.33);
   for(const d of [-1,1])add(egg,rose,0,0,.21,1.19,.24,.14,d*.785);
  });

  const pass=group(root,82,0,-.55),stream=group(pass),foam=group(stream);
  // Deux nappes de traits effilés et des chevrons dans le sens du reflux.
  batch(stream,add=>{
   for(let j=-6;j<=6;j++){
    const a=j*2.43;
    add(egg,j%2?0x359cc2:0x55ccdc,.48*sin(a),j*1.04,-.48,2.96+.64*cos(a),.107,.11,.14*sin(a));
    add(egg,mint,1.12*cos(a),j*1.04+.21,-.47,.66,.059,.08,.14*sin(a));
   }
  });
  batch(foam,add=>{
   for(let j=-4;j<=4;j++){
    const x=.4*sin(j*4)-.52,y=j*1.54;
    for(const d of [-1,1]){
     add(egg,ivory,x,y+d*.17,0,.71,.113,.11,d*.69);
     add(egg,mint,x+.59,y+d*.17,0,.71,.108,.11,d*.69);
    }
    add(egg,teal,x+1.6,y+.37,0,.96,.087,.08);
    add(egg,ivory,x+1.05,y-.47,0,.14,.14,.13);
   }
  });
  const haven=group(pass,-3,0,.92),shield=group(haven);
  batch(haven,add=>{
   add(ring,mint,0,0,0,3.13,3.13,.69);
   for(let j=-4;j<=4;j++){
    const a=j*.39;
    add(stone,j%2?blue:0x297e99,1.52*cos(a),1.53*sin(a),-.21,.73,.68,.5,a);
    add(egg,teal,1.35*cos(a),1.36*sin(a),.17,.145,.145,.15);
   }
   for(const d of [-1,1])add(egg,ivory,d*.337,.18,.14,.96,.22,.21,-d*.55);
   add(egg,teal,0,-.184,.14,.49,1.03,.22);
  });
  batch(shield,add=>{
   for(let j=-5;j<=5;j++){
    const a=j*.268;
    add(egg,gold,1.92*cos(a),1.92*sin(a),.24,.197,.708,.15,a);
    add(egg,ivory,1.91*cos(a),1.91*sin(a),.32,.081,.639,.063,a);
   }
  });
  const hook=group(pass,-3,0,.87);
  const guide=put(hook,ring,gold,0,0,0,3.19,3.19,.6);
  batch(hook,add=>{
   add(ring,mint,0,0,0,.988,.988,.92);
   for(const d of [-1,1])add(egg,ivory,d*.552,0,.04,.59,.19,.18);
  });
  const tow=put(pass,rope3,gold,-1.5,0,.75,1,.13,.13);
  return (s,t,quiet,cover)=>{
   root.visible=!cover;
   if(cover)return;
   const beat=quiet?0:sin(t*4);
   buoy.visible=s.stage===0||s.moored;
   buoy.position.y=-s.nets[0].y;
   secured.visible=s.moored;
   const length=buoy.position.y+5.5;
   line.scale.y=length;
   line.position.y=-1.4-length/2;
   dial.setDrawRange(0,6*s.tie);
   grotto.visible=s.stage>=1;
   miss.visible=s.wrong>0;
   for(const {side,call,waves} of bells){
    call.visible=s.stage===1&&s.song[s.notes]===side;
    waves[0].scale.setScalar(2.31+.1*beat);
    waves[1].scale.setScalar(2.91+.14*beat);
   }
   pass.visible=s.stage===2&&!s.passed;
   if(!pass.visible)return;
   const safe=s.moored&&s.shield>0;
   haven.visible=s.moored;
   shield.visible=safe;
   if(safe)shield.position.set(s.mother.x-79,s.mother.y,0);
   foam.visible=!safe;
   stream.scale.x=safe?.47:1;
   stream.position.x=(safe?.86:0)+(quiet?0:.19*cos(t*3));
   foam.position.x=-beat*.366;
   hook.visible=!s.moored;
   hook.position.y=-s.nets[1].y;
   guide.visible=!s.taut;
   guide.scale.setScalar(3.19+.167*beat);
   tow.visible=!s.moored&&s.taut;
   tow.scale.x=Math.hypot(3,2*s.nets[1].y);
   tow.rotation.z=Math.atan2(2*s.nets[1].y,3);
  };
 }

 const rescue=layout.rescue?rescueArt():null,lost=layout.secret?wreck(T,scene,c):null;
 const calf=layout.rescue?manta(3,0,.4,.68):null;
 const ping=layout.rescue?put(scene,ring,gold,0,0,2.1,1,1,.6):null;
 const pulseOrigin=new T.Vector3();
 let previousStage;
 return (s,t,dt,mode)=>{
  const cover=mode==='cover';
  if(reduced?.matches)t=cover?0:s.time;
  const shot=cover?{x:58,y:0,zoom:1.38}:rescueFrame(s,reduced?.matches),down=cover?0:sunk(s),late=cover?0:dusk(s);
  // Below the sand the frame settles on the hold, whole.
  const cx=shot.x+(51.2+(s.x-51.2)*.22-shot.x)*down,y=shot.y+(-12.6-shot.y)*down,zoom=shot.zoom+(1.12-shot.zoom)*down;
  camera.position.x=sea.position.x=cx;
  camera.position.y=sea.position.y=y;camera.zoom=zoom;camera.updateProjectionMatrix();
  water.uniforms.clock.value=t;water.uniforms.offset.value=cx;
  far.position.x=cx*.62;shoal.position.x=cx*.47+5*sin(t*.09);
  meadow.position.x=cx*.39;drift.value=reduced?.matches?0:t*1.25;
  wag.value=t*9;
  shoals.forEach(({g,pose},i)=>{g.position.set(i*21+4,(i%2?3.7:-3.9)+.53*sin(t+i),-6);pose(t)});
  for(const {jets,flow} of currents){
   const q=(t*.88)%1;
   jets.position.y=flow*.44*sin(2*PI*q);
   jets.scale.x=1+.016*sin(2*PI*q);
  }
  if(lost){lost(s,t,cx,y,{cover,quiet:reduced?.matches,face:s.face});water.uniforms.cave.value=Math.max(down,.86*late);water.uniforms.beam.value.set(s.x-cx+.69*s.face,s.y-y+.53)}
  const target=!cover&&s.cut?cutTarget(s):null;
  const facing=cover?1:target?Math.sign(target.x-s.x)||s.face:s.face;
  const speed=cover?.22:Math.min(1,Math.hypot(s.vx,s.vy)/7);
  const motion=reduced?.matches?0:t;
  const phase=motion*6.2;
  const tilt=cover?-.22:target?0:s.vy*.072+.039*sin(motion*2.7);
  const size=cover?1.84:.93;
  diver.position.set(cover?61.5:s.x,cover?1.53+.12*sin(t):s.y,lost?6:3);
  diver.scale.set(facing*size,size,size);
  diver.rotation.z=facing*tilt;
  head.rotation.z=.085+.059*sin(motion*2.15);
  head.rotation.y=cover?.09:.18;
  eyes.scale.y=Math.max(.083,Math.min(1,17*(1+cos(motion*1.77))));
  eyes.position.x=.14+.022*sin(motion*.97);
  glow.scale.setScalar(.41+.038*sin(motion*4));
  bulb.material.emissive.set(s.air<28&&!cover?0xff532a:0xffe6a1);
  torch.value=cover?.14:.2*Math.max(down,late)+.112+.17*(rescue?1-ramp(s.x,5,39):0)+.08*(1-ramp(s.y,-5,2));
  const power=reduced?.matches?0:.087+.28*speed;
  for(const {leg,shin,flipper,bend,arm,side} of limbs){
   leg.rotation.z=.212+side*(.244+power*sin(phase));
   shin.rotation.z=-.318+side*power*.69*sin(phase-.91);
   flipper.rotation.z=.106+side*(.118+power*.54*sin(phase-1.72));
   bend(side*(-.048+power*.69*cos(phase-.64)));
   arm.rotation.z=side===1?-1.057+.19*sin(motion*3.1):-.47+.17*cos(motion*3.1);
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
  if(rescue){
   rescue(s,t,reduced?.matches,cover);
   water.uniforms.cave.value=cover?0:1-ramp(s.x,5,39);
   water.uniforms.beam.value.set(s.x-cx+.69*facing,s.y-y+.53);
   calf.g.visible=!cover&&s.stage>0;
   const m=s.mother;
   if(cover)ray.g.position.set(62.22,-1.85,0);
   else ray.g.position.set(m.x,m.y,0);
   const child=calf.g;
   if(s.stage===1)child.position.set(3,.19*sin(motion*2)+.32*sin(PI*s.echo/32),.4);
   else child.position.set(m.x-m.face*1.52,m.y+(m.y>2?-1:1)*1.13,.4);
   child.rotation.y=s.stage===1?0:m.face<0?PI:0;
   child.rotation.x=.52;
   calf.beat.value=motion*4;
   ping.visible=!cover&&!!(s.lamp||s.shield);
   if(ping.visible){
    bulb.getWorldPosition(pulseOrigin);
    ping.position.copy(pulseOrigin);
    ping.scale.setScalar(reduced?.matches?.88:.51+(s.shield?1.64:1.55*(1-s.lamp/55)));
   }
   if(s.lamp||s.shield)glow.scale.setScalar(.91);
  }else if(moving){
   ray.g.position.x+=(s.x-2.7-ray.g.position.x)*follow;
   ray.g.position.y+=(s.y*.8-.34-ray.g.position.y)*follow;
  }else ray.g.position.set(cover?62.22:65,cover?-1.85:0,0);
  ray.g.rotation.y=cover?2.57:s.mother?.face<0?PI:0;
  ray.g.scale.setScalar(cover?1.29:1.23);
  strap.visible=!cover&&(s.rescue?s.stage<1:s.stage<2);
  for(const {g,beat} of [ray,...family]){
   g.rotation.x=.52+.08*sin(t*2+g.position.x*.02);
   g.rotation.z=.085*sin(t*2.7);
   beat.value=t*3.7+g.position.z;
  }
  nets.forEach((net,i)=>{
   const {g,halo,halves,rope,spray}=net;
   const opened=s.rescue?(i?s.passed:s.stage>0):s.stage>i;
   if(!opened)net.released=null;
   else if(net.closed)net.released=s.time;
   net.closed=!opened;
   const q=net.released===null||reduced?.matches?1:Math.min(1,(s.time-net.released)/.78);
   const active=cutTarget(s)===s.nets[i];
   const snapped=opened,cut=active?s.cut/54:0;
   g.visible=!cover&&(!snapped||q<1)&&(!s.rescue||!i||s.stage>=2&&!s.moored);
   rope.visible=!s.rescue||!i;
   if(!g.visible)return;
   halo.visible=active;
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
  school(s,t,cover,reduced?.matches);
  previousStage=s.stage;
  foamy.visible=!cover;
  bubbles.forEach(({x,i,size},j)=>{
   // They leave the mouth of the chimney small and swell on the way up.
   const rise=(i+t*1.8)%12,k=size*Math.min(1,.35+rise*.3);
   bubblePose.makeScale(k,k*(1+.07*sin(t*7+i)),k);bubblePose.setPosition(x+.6*sin(i*7+t*1.6)*Math.min(1,rise*.5),-4.7+rise,-.5);foamy.setMatrixAt(j,bubblePose);
  });
  foamy.instanceMatrix.needsUpdate=true;
  demand.updateMatrix();
  head.updateMatrix();
  end.copy(coupling).applyMatrix4(demand.matrix).applyMatrix4(head.matrix).sub(hose.position);
  hose.scale.copy(end).divide(route.points[route.points.length-1]);
  outlet.getWorldPosition(breath);
  for(let i=0;i<wake.count;i++){
   const q=((motion*3.1+i)%7)/7;
   const trail=.72*(1-Math.exp(-6*q))+.145*sin(i*3+motion*3)*q;
   const diameter=size*(.074+.127*q)*(1-ramp(q,.84,1));
   bubblePose.makeScale(diameter,diameter,diameter);
   bubblePose.setPosition(breath.x+facing*trail*size,breath.y+q*q*2.35*size,breath.z);
   wake.setMatrixAt(i,bubblePose);
  }
  wake.instanceMatrix.needsUpdate=true;
 };
}
