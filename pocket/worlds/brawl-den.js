// The boarded door, the automata workshop behind it, and the blackout.
import {modeller,board} from './kit.js';
import {door,den,drums,litDrum,drop} from './brawl-secret.js';
import {lantern} from './brawl-street.js';
const {sin,cos,PI,max,min,abs,hypot}=Math;
export function alleyDen(T,scene,c){
 const model=modeller(T),en=c.lang==='en',root=new T.Group(),room=new T.Group(),street=new T.Group();scene.add(root);root.add(room,street);
 const lit=new T.MeshLambertMaterial({vertexColors:true}),flat=new T.MeshBasicMaterial({vertexColors:true});
 const prop=(draw,parent)=>{const g=new T.Group(),{solid,glow}=model(draw);if(solid)g.add(new T.Mesh(solid,lit));if(glow)g.add(new T.Mesh(glow,flat));parent.add(g);return g};
 const quad=new T.PlaneGeometry(1,1),halo=(color,x,y,z,w,h,parent,power=.6,flatDown=false)=>{
  const m=new T.Mesh(quad,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(color)},power:{value:power}},
   vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;uniform vec3 tint;uniform float power;void main(){float r=max(0.,1.-length(p));gl_FragColor=vec4(tint,power*r*r);}'}));
  m.position.set(x,y,z);m.scale.set(w,h,1);if(flatDown)m.rotation.x=-PI/2;parent.add(m);return m};
 const set=(g,x,y,z)=>{g.position.set(x,y,z);return g};

 // Street side: a door nailed shut, with a room's worth of light behind it.
 const frame=set(prop(k=>{
  k.box(0x5a2740,[-1.35,1.7,0],[.42,3.5,.6]).box(0x5a2740,[1.35,1.7,0],[.42,3.5,.6]).box(0x7a3546,[0,3.5,.05],[3.3,.5,.72]).box(0x5a2740,[0,3.83,.1],[3.6,.16,.86],undefined,{cut:.05}).box(0xffbd4d,[0,3.77,.52],[3.5,.07,.06],undefined,{cut:.02});
  for(const s of [-1,1])k.box(0xb0573a,[s*1.09,1.7,-.02],[.12,3.3,.36],undefined,{cut:.03}).box(0x3a2036,[s*1.35,.16,.04],[.54,.36,.74],undefined,{cut:.06}).box(0xffbd4d,[s*1.35,3.12,.05],[.5,.1,.68],undefined,{cut:.03});k.box(0xb0573a,[0,3.2,-.02],[2.1,.12,.36],undefined,{cut:.03});
  k.box(0x3a2036,[0,.07,.35],[2.6,.14,.9]);
  // The workshop's sign: a gear bolted to a plaque that stands on the lintel.
  k.box(0x5a2740,[0,4.4,-.06],[1.2,1.06,.16],undefined,{cut:.08});for(const s of [-1,1])k.box(0x7a3546,[s*.5,4.02,.02],[.14,.4,.3],[-.3,0,0],{cut:.03});
  k.ring(0xffbd4d,[0,4.44,.08],[.3,.075],undefined,{seg:30});for(let i=0;i<8;i++)k.box(0xffbd4d,[.405*cos(i*PI/4),4.44+.405*sin(i*PI/4),.08],[.13,.14,.12],[0,0,i*PI/4],{cut:.03});for(let i=0;i<2;i++)k.box(0xe09a3c,[0,4.44,.06],[.56,.07,.06],[0,0,PI/4+i*PI/2],{cut:.02});k.ball(0x52ffdf,[0,4.44,.1],[.2,.2,.14],[0,0,0],{glow:1});
 },street),door.x,0,-5.15);
 // A lit room behind the boards: one soft pool of light, darker at the edges.
 const glowMap=document.createElement('canvas');glowMap.width=96;glowMap.height=144;{const p=glowMap.getContext('2d'),g=p.createLinearGradient(0,0,0,144);g.addColorStop(0,'#6e2b2c');g.addColorStop(.5,'#a8472a');g.addColorStop(1,'#d9752f');p.fillStyle=g;p.fillRect(0,0,96,144);p.setTransform(1,0,0,1.5,0,0);const r=p.createRadialGradient(48,62,3,48,62,56);r.addColorStop(0,'#fff0bd');r.addColorStop(.3,'#ffc566');r.addColorStop(.62,'#ef9440aa');r.addColorStop(1,'#e58a3a00');p.fillStyle=r;p.fillRect(0,0,96,96)}
 const inner=new T.CanvasTexture(glowMap);inner.colorSpace=T.SRGBColorSpace;const roomLight=new T.Mesh(new T.PlaneGeometry(2.2,3.3),new T.MeshBasicMaterial({map:inner}));set(roomLight,door.x,1.66,-5.36);street.add(roomLight);
 const planks=[[0,.55,-.05],[0,1.25,.06],[0,1.95,-.04],[0,2.65,.05],[-.1,1.6,.86],[.1,1.7,-.8]].map(([x,y,r],i)=>set(prop(k=>{k.box([0x8a4a35,0x9c5a3c,0x74402f][i%3],[0,0,0],[i>3?3:2.7,.5,.16],[0,0,r]);for(const s of [-1,1])k.ball(0x251930,[s*1.02*cos(r),s*1.02*sin(r),.1],.12)},street),door.x+x,y,-4.82+(i>3?.14:0)));
 const leak=halo(0xffb650,door.x,1.8,-4.4,5.2,6,street,.5),spill=halo(0xffb650,door.x,.03,-3,4.6,5,street,.55,true),point=set(prop(k=>{for(const s of [-1,1])k.box(0xffe7a6,[s*.24,0,0],[.7,.17,.1],[0,0,-s*.72],{glow:1,cut:.03})},street),door.x,.4,-3.3);

 // The workshop. A furnace at the centre, bench and spare heads around it.
 prop(k=>{
  const brick=[0x6b3a55,0x7a4260,0x5d334e];
  k.box(0x2a1930,[33,3.6,-6],[30,9.4,.2],[0,0,0],{cut:0});
  for(let r=0;r<10;r++)for(let i=0;i<16;i++){const x=20+i*1.72+(r%2)*.86;if(r<6&&abs(x-33)<1.2)continue;k.box(brick[(r*3+i*2)%3],[x,.36+r*.68,-5.85],[1.66,.62,.16],[0,0,0],{cut:.04})}
  for(const x of [22.3,26.4,30.3,35.7,39.6,43.7])k.box(0x7a3e3c,[x,3.6,-5.6],[.46,7.4,.4]).box(0xffbd4d,[x,.3,-5.55],[.62,.36,.5]);
  k.box(0x7a3e3c,[33,7.2,-5.5],[27,.5,.5]);
  // Floor: iron plates with a warm inlaid path.
  k.box(0x2f2140,[33,-.05,1],[30,.05,24],[0,0,0],{cut:0});
  for(let i=0;i<14;i++)for(let j=0;j<9;j++)k.box((i+j)%2?0x5a4263:0x4d3a5e,[20+i*2,-.012,-4.6+j*2.05],[1.94,.03,1.99],[0,0,0],{cut:0});
  for(let i=0;i<14;i++)k.box(0xffbd4d,[20+i*2,-.008,4.05],[1.2,.03,.09],[0,0,0],{cut:0}).box(0xb9803e,[20+i*2,-.008,10.1],[1.2,.03,.09],[0,0,0],{cut:0}).box(0xffbd4d,[20+i*2,-.008,-3.9],[1.2,.03,.09],[0,0,0],{cut:0});
  // Spare bodies on hooks, sacks and crates fill the wings of the room.
  for(const [x,col] of [[24,0xe03c41],[42,0x8946c2]]){
   // Whole figures, hung by the collar: hat, blank face, belt, piston limbs.
   k.rod(0x251930,[x,6.2,-4.9],[.04,2.3]).ring(0xffbd4d,[x,4.98,-4.9],[.13,.04]);
   k.rod(col,[x,4.66,-4.9],[.62,.34,.22],undefined,{seg:26}).rod(0xffbd4d,[x,4.47,-4.9],[.62,.08],undefined,{seg:26}).ball(0x251930,[x,4.18,-4.86],[1.08,.92,.94],undefined,{seg:15,rows:10});for(const s of [-1,1])k.ball(0x6b5470,[x+s*.19,4.18,-4.4],[.2,.13,.08],undefined,{seg:15,rows:10}).ball(0xffbd4d,[x+s*.54,4.18,-4.86],[.2,.28,.26],undefined,{seg:15,rows:10});k.box(0x6b5470,[x,3.96,-4.42],[.26,.05,.06],undefined,{cut:.01});
   k.ball(col,[x,3.36,-4.9],[1.1,1.1,.88],undefined,{seg:15,rows:10}).rod(0x251930,[x,3.06,-4.9],[.49,.15],undefined,{seg:24}).box(0xffbd4d,[x,3.08,-4.4],[.26,.17,.08],undefined,{cut:.02});
   for(const s of [-1,1]){k.ball(0xffbd4d,[x+s*.55,3.62,-4.88],.32,undefined,{seg:12,rows:8}).rod(0x251930,[x+s*.64,3.3,-4.84],[.115,.56],[0,0,s*.16]).rod(0xffbd4d,[x+s*.69,3.02,-4.84],[.23,.12],[0,0,s*.16]).ball(col,[x+s*.71,2.78,-4.8],[.52,.5,.52],undefined,{seg:15,rows:10}).ball(col,[x+s*.52,2.84,-4.68],[.2,.24,.24],undefined,{seg:15,rows:10});k.rod(0xffbd4d,[x+s*.25,2.72,-4.88],[.1,.42]).ball(0x251930,[x+s*.25,2.42,-4.8],[.38,.28,.52],undefined,{seg:15,rows:10})}}
  for(const [x,y,z,w] of [[23,.6,-3.8,1.2],[24.4,.5,-3.9,1],[23.6,1.65,-3.9,.95],[42.6,.6,-3.7,1.2],[43.7,.5,-3.2,1],[42.9,1.7,-3.8,1]])k.box(0xb97040,[x,y,z],[w,w,w]).box(0xe69449,[x,y,z+w*.5],[w*1.02,w*.2,.08]).box(0xe69449,[x,y+w*.36,z],[w*1.05,.12,w*1.05]);
  for(const [x,z] of [[22.6,-1],[43.6,-.6]])k.lathe(0x35607a,[x,0,z],[[.5,0],[.62,.15],[.7,.37],[.73,.6],[.7,.85],[.6,1.1],[.46,1.32],[.41,1.45],[.46,1.56],[.4,1.6]],[0,0,0],{seg:28}).rod(0xb97040,[x,1.63,z],[.43,.1],undefined,{seg:26}).ball(0xffbd4d,[x,1.74,z],.17).ring(0xffbd4d,[x,1.02,z],[.66,.05],[PI/2,0,0]);
  // The furnace: a great automaton's face, asleep, with fire behind the teeth.
  k.lathe(0x9c4634,[33,0,-5],[[2.1,0],[2.2,.5],[1.95,.7],[1.9,2.6],[1.5,3.6],[.75,4.2],[.55,4.4],[.55,7.4]],[0,0,0],{seg:40});
  k.ring(0xffbd4d,[33,.62,-5],[2.12,.11],[PI/2,0,0],{seg:44}).ring(0xffbd4d,[33,2.7,-5],[1.92,.11],[PI/2,0,0],{seg:44}).ring(0xffbd4d,[33,4.35,-5],[.66,.1],[PI/2,0,0],{seg:20});
  k.box(0x2a1420,[33,1.35,-3.18],[2.1,1.15,.24]).box(0xff8a2e,[33,1.35,-3.09],[1.86,.92,.1],[0,0,0],{glow:1,cut:.02});
  for(let i=-3;i<=3;i++)k.box(0x5b2b33,[33+i*.29,1.35,-3],[.09,.96,.12]);
  for(const s of [-1,1]){k.ball(0x2a1420,[33+s*.68,2.95,-3.52],[.72,.34,.3]).ball(0xffe08a,[33+s*.68,2.9,-3.4],[.5,.1,.16],[0,0,0],{glow:1}).box(0xffbd4d,[33+s*.7,3.3,-3.5],[.8,.13,.2],[0,0,-s*.2]);k.ring(0xffbd4d,[33+s*2.05,2.3,-4.6],[.42,.12],[0,PI/2,0])}
  // Shelves of heads waiting for a body, a rack of gloves, pipes and jars.
  for(const [x0,y] of [[28.3,4.5],[28.3,2.7],[37.7,4.5]]){k.box(0x93553a,[x0,y,-5.3],[3.1,.2,.9]);for(const s of [-1,1])k.box(0xffbd4d,[x0+s*1.3,y-.3,-5.3],[.12,.5,.6])}
  const head=(x,y,col,on)=>{k.ball(0x251930,[x,y+.42,-5.15],[.9,.8,.8]).ball(col,[x,y+.72,-5.15],[.92,.5,.84]).ring(0xffbd4d,[x,y+.58,-5.15],[.44,.05],[PI/2,0,0]);for(const s of [-1,1])k.ball(on?0xffcb61:0x6b5470,[x+s*.18,y+.4,-4.76],[.18,.12,.08],[0,0,0],on?{glow:1}:{})};
  head(27.3,4.6,0xe03c41,0);head(28.35,4.6,0x904aca,1);head(29.4,4.6,0xe85430,0);head(36.7,4.6,0x8946c2,0);head(37.75,4.6,0xe03c41,0);head(38.75,4.6,0x1ea39a,1);
  for(let i=0;i<5;i++){const x=27.1+i*.6,h=[1,.82,1.1,.9,1][i],col=[0x35b7a4,0xffbd4d,0xe85430][i%3];
   k.lathe(col,[x,2.81,-5.2],i%2?[[0,0],[.21,0],[.24,.05],[.24,.36*h],[.17,.46*h],[.09,.52*h],[.09,.62*h],[0,.62*h]]:[[0,0],[.13,0],[.23,.08],[.25,.2],[.2,.34*h],[.09,.46*h],[.08,.62*h],[0,.62*h]],undefined,{seg:18}).rod(0x8a5a3c,[x,2.81+.68*h,-5.2],[.075,.13],undefined,{seg:12}).ring(0xffe6bc,[x,2.81+.54*h,-5.2],[.09,.02],[PI/2,0,0],{seg:14}).box(0xfff0cc,[x,3,-4.965],[.2,.15,.02],undefined,{cut:0})}
  k.box(0x93553a,[28.2,.95,-4.7],[3.4,.22,1.5]);for(const s of [-1,1])k.box(0x5a2f33,[28.2+s*1.4,.45,-4.7],[.26,.9,1.2]);
  k.ball(0x251930,[27.6,1.46,-4.6],[.92,.78,.82]).ball(0x904aca,[27.6,1.78,-4.62],[.94,.5,.86]).ring(0xffbd4d,[27.6,1.63,-4.6],[.45,.05],[PI/2,0,0]).box(0xffbd4d,[27.6,1.78,-4.18],[.13,.13,.06],[0,0,PI/4],{cut:.02});for(const s of [-1,1])k.ball(0x6b5470,[27.6+s*.18,1.46,-4.2],[.19,.12,.08]).ball(0xffbd4d,[27.6+s*.46,1.46,-4.6],[.16,.24,.22]);k.rod(0xffbd4d,[28.7,1.2,-4.5],[.08,1.1],[0,0,PI/2-.2]).box(0xcfd7e6,[29.2,1.14,-4.4],[.7,.12,.22],[0,.4,0]).ring(0xffbd4d,[28.5,1.1,-4.1],[.22,.07],[PI/2,0,0]);
  k.box(0x93553a,[37.9,3.62,-5.62],[3.1,.3,.2],undefined,{cut:.05});
  for(const [x,y] of [[36.9,2.9],[37.9,2.9],[38.9,2.9]]){const col=[0xe03c41,0x1ea39a,0xe85430][Math.round(x)%3];k.rod(0xffbd4d,[x,3.6,-5.4],[.06,.4],[PI/2,0,0]).ball(0xffbd4d,[x,3.6,-5.2],.15).tube(0x251930,[0,0,0],[[x-.12,3.2,-5.2],[x-.05,3.5,-5.22],[x,3.67,-5.24],[x+.05,3.5,-5.22],[x+.12,3.2,-5.2]],.022,undefined,{seg:6,long:12}).ball(col,[x,y,-5.15],[.66,.6,.6]).ball(col,[x+.27,y+.06,-4.98],[.24,.32,.26],[0,0,-.4]).rod(col,[x,y+.24,-5.15],[.2,.2]).rod(0xffbd4d,[x,y+.33,-5.15],[.24,.11],undefined,{seg:20})}
  k.rod(0x5f4a72,[37.4,5.7,-5.42],[.13,9],[0,0,PI/2]).rod(0x5f4a72,[27.4,5.7,-5.42],[.11,10],[0,0,PI/2]);for(const x of [25,28.6,34.4,37.2,41.4])k.rod(0xffbd4d,[x,5.7,-5.42],[.18,.16],[0,0,PI/2]).box(0x5a2f33,[x,5.7,-5.66],[.14,.42,.3],undefined,{cut:.03});
  for(const [x,y,w] of [[30.9,6.1,.6],[32.35,5.35,.4],[35.3,5.9,.5],[38.6,6.6,.6]])k.box(0x5a2f33,[x,y,-5.6],[w,w*2.4,.24],undefined,{cut:.05}).rod(0x8a4a3c,[x,y,-5.3],[w*.3,.6],[PI/2,0,0])
  
  // The way out, on the right.
  for(const z of [.5,3.3])k.box(0x7a3e3c,[39.5,1.8,z],[.4,3.6,.4]).box(0xffbd4d,[39.5,.2,z],[.56,.4,.56]);k.box(0x7a3e3c,[39.5,3.7,1.9],[.5,.4,3.6]).box(0x5a2740,[39.5,3.98,1.9],[.78,.16,4.1]).box(0x7a3546,[39.5,4.08,1.9],[.24,.1,4],undefined,{cut:.04});for(const z of [-.12,3.92])k.box(0xffbd4d,[39.5,3.98,z],[.84,.2,.1],undefined,{cut:.03});for(let i=0;i<4;i++)k.box(i%2?0x1ea39a:0x23bdb0,[39.5,2.75,.95+i*.63],[.1,1.7,.56],[0,0,.07*(i%2?1:-1)]).ball(0xffe6bc,[39.42,2.6,.95+i*.63],[.05,.26,.26]);
 },room);
 const plate=board(T,en?'WORKSHOP':'ATELIER',3.4,.62,{paper:'#3a1f3a',ink:'#ffd27a',line:'#ffbd4d'});set(plate,33,5.15,-4.1);room.add(plate);
 const fire=halo(0xff7a22,33,1.4,-2.8,7,5.4,room,.8),hearth=halo(0xff7a22,33,.05,-1.6,10,7,room,.5,true),way=halo(0x52ffdf,38.4,.06,1.9,4,3.6,room,.5,true);
 const cog=(r,n,col)=>prop(k=>{k.rod(col,[0,0,0],[r,.24],[PI/2,0,0],{seg:40}).rod(0x2a1930,[0,0,.1],[r*.62,.1],[PI/2,0,0],{seg:32}).ring(col,[0,0,.12],[r*.66,.05],undefined,{seg:32}).rod(col,[0,0,.16],[r*.3,.2],[PI/2,0,0],{seg:16});for(let i=0;i<n;i++){const a=i*2*PI/n;k.box(col,[(r+.08)*cos(a),(r+.08)*sin(a),0],[.3,r*2.1/n*1.4,.22],[0,0,a])}for(let i=0;i<4;i++)k.box(col,[0,0,.12],[r*1.3,.14,.1],[0,0,i*PI/4])},room);
 const cogs=[set(cog(1.1,14,0xffbd4d),30.9,6.1,-5),set(cog(.7,9,0xc0693c),32.35,5.35,-4.95),set(cog(.86,11,0xffbd4d),35.3,5.9,-5),set(cog(1.35,17,0xb8573c),38.6,6.6,-5.2)];
 const kit=drums.map((p,i)=>{
  const col=[0xe03c41,0x1ea39a,0x904aca][i],g=set(new T.Group(),p.x,0,p.z-.35);room.add(g);
  const body=prop(k=>{k.lathe(col,[0,.55,0],[[.62,0],[.92,.35],[1,.75],[.92,1.15],[.62,1.5]],[PI/2,0,0],{seg:28});for(const s of [-1,1])k.ring(0xffbd4d,[0,.55,s>0?1.46:.06],[.7,.08],[0,0,0],{seg:30});for(let j=0;j<12;j++)k.ball(0xffe6bc,[.7*cos(j*PI/6),.55+.7*sin(j*PI/6),1.5],.1)},g);body.position.set(0,.75,-.9);
  prop(k=>{for(const s of [-1,1])for(const z of [-.62,.3])k.rod(0x7a4038,[s*.56,.42,z],[.085,.92,.065],[0,0,s*.5]).ball(0xffbd4d,[s*.78,.09,z],[.24,.18,.24]);for(const z of [-.62,.3])k.rod(0x7a4038,[0,.26,z],[.055,1.34],[0,0,PI/2]);},g);
  const skin=new T.Mesh(new T.CircleGeometry(.66,32),new T.MeshBasicMaterial({color:0xffe6bc}));skin.position.set(0,1.3,.63);g.add(skin);
  const mark=new T.Mesh(new T.CircleGeometry(.24,24),new T.MeshBasicMaterial({color:col}));mark.position.set(0,1.3,.65);g.add(mark);
  const h=halo([0xff6a6a,0x52ffdf,0xc58bff][i],0,1.3,.58,5.4,5.4,g,.7),floor=halo([0xff6a6a,0x52ffdf,0xc58bff][i],0,.06,1.6,4,3,g,.7,true),wave=new T.Mesh(new T.RingGeometry(.9,1,44),new T.MeshBasicMaterial({color:0xfff0c0,transparent:true,depthWrite:false}));wave.position.set(0,1.3,.9);g.add(wave);
  return {g,body,skin,mark,h,floor,wave};
 });
 const steam=new T.InstancedMesh(new T.SphereGeometry(.5,8,6),new T.MeshBasicMaterial({color:0xe9d3e2,transparent:true,opacity:.13,depthWrite:false}),14);steam.frustumCulled=false;room.add(steam);
 const pips=Array.from({length:7},(_,i)=>{const m=new T.Mesh(new T.SphereGeometry(.15,14,10),new T.MeshBasicMaterial({color:0x4b3558}));m.position.set(31.5+i*.5,4.55,-3.9);room.add(m);return m});
 // The prize sits on the furnace until the rhythm is complete.
 const prize=set(prop(k=>{for(const s of [-1,1])k.ball(0xffc83d,[s*.42,0,0],[.62,.66,.62]).ball(0xfff2b0,[s*.42-.1,.14,.24],[.2,.14,.1],[0,0,0],{glow:1}).ball(0xffc83d,[s*.14,-.06,.14],.28).rod(0xe03c41,[s*.42,-.36,0],[.24,.16])},room),33,3.75,-2.9),prizeGlow=halo(0xffd45a,33,3.8,-2.6,4.6,4.6,room,.8);
 const worn=[-1,1].map(()=>halo(0xffc83d,0,0,0,1.7,1.7,root,.75));

 // Blackout: the string breaks. Shadow, lantern, then a small fire.
 const redPaper=lantern(T,{core:0xff8a50,edge:0xc22a28});
 const fallers=Array.from({length:4},()=>{const g=new T.Group();root.add(g);
  const lamp=new T.Group(),paper=new T.Mesh(redPaper,flat);paper.position.y=.83;paper.scale.setScalar(1.15);lamp.add(paper);g.add(lamp);
  const h=halo(0xff6a30,0,0,.6,4.4,4.4,lamp,.8),disc=new T.Mesh(new T.CircleGeometry(1.4,40),new T.MeshBasicMaterial({color:0xff4c37,transparent:true,opacity:.3,depthWrite:false})),rim=new T.Mesh(new T.RingGeometry(1.32,1.42,48),new T.MeshBasicMaterial({color:0xffe0a0,transparent:true,depthWrite:false})),inner=new T.Mesh(new T.RingGeometry(.94,1,40),new T.MeshBasicMaterial({color:0xfff3c9,transparent:true,depthWrite:false}));
  for(const m of [disc,rim,inner]){m.rotation.x=-PI/2;m.position.y=.045;g.add(m)}return {g,lamp,h,disc,rim,inner}});
 // One tongue of fire: round at the root, drawn to a tip, yellow turning red.
 const tongue=new T.LatheGeometry([[.001,-.45],[.13,-.42],[.21,-.32],[.235,-.18],[.21,-.02],[.15,.14],[.085,.29],[.035,.41],[.001,.48]].map(q=>new T.Vector2(...q)),14);{const P=tongue.attributes.position,a=new T.Color(),col=[],stops=[0xfff0a0,0xffb838,0xff6a26,0xe8401f].map(x=>new T.Color(x));for(let i=0;i<P.count;i++){const u=(P.getY(i)+.45)/.93*2.99,j=Math.floor(u);a.copy(stops[j]).lerp(stops[Math.min(3,j+1)],u-j);P.setX(i,P.getX(i)+.05*sin((P.getY(i)+.45)*5));col.push(a.r,a.g,a.b)}tongue.setAttribute('color',new T.Float32BufferAttribute(col,3))}
 const flames=Array.from({length:3},()=>{const g=new T.Group();root.add(g);const tongues=[0,1,2,3,4].map(i=>{const m=new T.Mesh(tongue,flat);g.add(m);return m});return {g,tongues,h:halo(0xff7a2c,0,.6,.5,4,3.6,g,.7),f:halo(0xff7a2c,0,.03,0,6,4.4,g,.6,true)}});
 const rain=new T.InstancedMesh(new T.BoxGeometry(.025,.7,.025),new T.MeshBasicMaterial({color:0x9fb6ff,transparent:true,opacity:.42,depthWrite:false}),160);rain.frustumCulled=false;root.add(rain);
 const moon=halo(0x6f8dff,0,3,-5.2,26,13,root,0);
 const lights=[];scene.traverse(o=>{if(o.isLight)lights.push({o,k:o.intensity,c:o.color.clone()})});
 const blue=new T.Color(0x7f95ff),warm=new T.Color(0xffb27a),night=new T.Color(0x7c88e0),white=new T.Color(0xffffff),m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),k3=new T.Vector3();
 return (s,t,cx,{cover,still,panels,gloves,gild})=>{
  const z=s.secret,inside=!cover&&s.mode==='den',dark=cover?0:z.dark;root.visible=!cover;
  for(const m of panels){m.visible=!inside;m.material.color.copy(white).lerp(night,dark)}
  for(const l of lights){l.o.intensity=l.k*(1-.16*dark)*(inside?1.05:1);l.o.color.copy(l.c).lerp(blue,.42*dark);if(inside)l.o.color.lerp(warm,.3)}
  if(cover)return {inside:false,dark:0};
  room.visible=inside;street.visible=!inside&&abs(cx-door.x)<15;
  if(street.visible){
   const shake=z.knock/16;planks.forEach((p,i)=>{p.visible=i<z.wall*2;p.rotation.z=still?0:.05*shake*sin(t*70+i);p.position.z=-4.82+(i>3?.14:0)+.1*shake});
   const open=!z.wall,call=.5+.5*sin(t*3);leak.material.uniforms.power.value=(open?.95:.4+.2*(3-z.wall))+.14*call;spill.material.uniforms.power.value=(open?.95:.34+.2*(3-z.wall))+.12*call;
   point.visible=!z.visits&&s.mode==='go';point.position.z=-3.3-(still?0:.22*call);point.rotation.x=-.5;
  }
  if(inside){
   const on=z.gold?-1:litDrum(s,c.seed);
   cogs.forEach((g,i)=>g.rotation.z=still?0:(i%2?-1:1)*t*(1.2-.18*i));
   fire.material.uniforms.power.value=.7+.12*sin(t*11)+.08*sin(t*17);hearth.material.uniforms.power.value=.42+.08*sin(t*9);way.material.uniforms.power.value=(z.gold?.95:.3)+.12*sin(t*4);
   kit.forEach((d,i)=>{
    const hit=z.which===i?z.knock/16:0,glow=i===on;
    d.body.scale.setScalar(1+.07*hit*sin(z.knock*1.3));d.skin.material.color.set(glow?0xffedc0:z.gold?0xffe29a:0xb59a94);d.mark.scale.setScalar(glow?1+.16*sin(t*8):.8);
    d.h.material.uniforms.power.value=glow?.72+.2*sin(t*8):.7*hit;d.floor.material.uniforms.power.value=glow?.8:0;d.wave.visible=hit>0;d.wave.scale.setScalar(.8+2.2*(1-hit));d.wave.material.opacity=hit;
   });
   pips.forEach((m,i)=>m.material.color.set(i<z.hits?0xffd45a:0x4b3558));
   const taken=z.gold?1-z.flash/70:0,k=1-(1-taken)**3;prize.visible=prizeGlow.visible=!z.gold||z.flash>0;
   prize.position.set(33+(s.x-33)*k,3.75+.12*sin(t*2)+1.6*sin(PI*k)+(1.3-3.75)*k,-2.9+(s.z+3.4)*k);prize.rotation.y=still?0:t*1.1;prize.scale.setScalar(1.15-.3*k);prizeGlow.position.copy(prize.position);prizeGlow.position.z+=.3;prizeGlow.material.uniforms.power.value=.6+.2*sin(t*3);
   for(let i=0;i<14;i++){const u=(t*.16+i*.31)%1,b=i%2?35.9:30.4;k3.setScalar((.5+2.2*u)*(1-u));steam.setMatrixAt(i,m4.compose(v.set(b+.6*sin(i*3+u*4),5.2+u*3,-4.6),q.identity(),k3))}steam.instanceMatrix.needsUpdate=true;
  }
  gild(z.gold&&!z.flash);
  worn.forEach((h,i)=>{h.visible=z.gold&&!z.flash;if(!h.visible||!gloves[i])return;gloves[i].getWorldPosition(h.position);h.position.z+=.35;h.scale.setScalar(1.5+.12*sin(t*6+i))});
  fallers.forEach((o,i)=>{
   const f=z.fall[i];o.g.visible=!!f;if(!f)return;const u=f.t/drop,y=u<.45?7.2:7.2*(1-((u-.45)/.55)**2);
   o.g.position.set(f.x,0,f.z);o.lamp.position.y=.7+y;o.lamp.rotation.z=still?0:.3*sin(f.t*.3)*(1-u);o.disc.scale.setScalar(.3+.7*u);o.disc.material.opacity=.22+.34*u;o.rim.material.opacity=.5+.5*abs(sin(f.t*.28));o.inner.scale.setScalar(max(.05,1.4*(1-u)));o.lamp.visible=u>.12;
  });
  flames.forEach((o,i)=>{const f=z.fires[z.fires.length-1-i];o.g.visible=!!f;if(!f)return;const k=min(1,f.t/10)*max(0,1-f.t/150)**.6;o.g.position.set(f.x,0,f.z);o.tongues.forEach((m,j)=>{const h=k*(1+.35*sin(t*13+j*2));m.scale.set(k*1.5,h*(j?1.35:2),k*1.5);m.rotation.y=t*2.3+j*2;m.position.set(j?.42*cos(j*1.57):0,(j?.6:.88)*h,j?.3*sin(j*1.57)+.12:0)});o.h.material.uniforms.power.value=.75*k;o.f.material.uniforms.power.value=.7*k});
  rain.visible=dark>.05&&!still;moon.position.x=cx;moon.material.uniforms.power.value=.5*dark;
  if(rain.visible){q.setFromEuler(e.set(0,0,.14));for(let i=0;i<160;i++){const u=(t*(1.7+.5*sin(i*7.3))+i*.618)%1;rain.setMatrixAt(i,m4.compose(v.set(cx-13+((i*5.37)%26)-u*1.1,9*(1-u),-4.6+((i*2.9)%9)),q,k3.set(1,dark,1)))}rain.instanceMatrix.needsUpdate=true}
  return {inside,dark};
 };
}
