// The night ferry under the sand, the jellies of the last stretch and the whale.
// Everything here is drawn from the dive's own state: seeking or resuming lands
// on the same picture.
import {modeller,board} from './kit.js';
import {ground,grain,sheet,steps,fish,bubble,paddle} from './swim-life.js';
import {hatch,breach,bell,pocket,chest,swing,jellies} from './swim-secret.js';
const {sin,cos,PI,max,min,abs,exp,hypot}=Math;
const ease=(x,a,b)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export const sunk=s=>s.secret?ease(-s.y,5.3,9.2):0;
export const dusk=s=>s.secret?s.secret.night:0;
export function wreck(T,scene,c){
 const model=modeller(T),en=c.lang==='en',root=new T.Group(),deep=new T.Group();scene.add(root);root.add(deep);
 const lit=grain(new T.MeshLambertMaterial({vertexColors:true}),.34),flat=new T.MeshBasicMaterial({vertexColors:true});
 const prop=(draw,parent=deep)=>{const g=new T.Group(),{solid,glow}=model(draw);if(solid)g.add(new T.Mesh(solid,lit));if(glow)g.add(new T.Mesh(glow,flat));parent.add(g);return g};
 const place=(g,x,y,z,r=0)=>{g.position.set(x,y,z);g.rotation.z=r;return g};
 const halo=(color,x,y,z,w,h,parent=deep,power=.5)=>{
  const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(color)},power:{value:power}},
   vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 p;uniform vec3 tint;uniform float power;void main(){float r=max(0.,1.-length(p));gl_FragColor=vec4(tint,power*r*r);}'}));
  m.position.set(x,y,z);m.scale.set(w,h,1);parent.add(m);return m};
 const shaft=(color,x,y,z,w,h,parent,power)=>{
  const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(color)},power:{value:power},t:{value:0}},
   vertexShader:'varying vec2 p;void main(){p=uv;vec3 v=position;v.x*=.55+.9*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}',
   fragmentShader:'varying vec2 p;uniform vec3 tint;uniform float power,t;void main(){float x=abs(p.x*2.-1.);float a=(1.-smoothstep(.35,1.,x))*pow(1.-p.y,1.4)*(.82+.18*sin(p.x*21.+t));gl_FragColor=vec4(tint,a*power);}'}));
  m.position.set(x,y,z);m.scale.set(w,h,1);parent.add(m);return m};
 let n=c.seed;const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);

 // What shows above the sand: a leaning funnel, a mast and its lamp.
 const above=prop(k=>{
  k.lathe(0xc9492f,[0,-.2,0],[[1.06,0],[.98,.5],[.95,1.4],[.9,2.4],[.86,3.3]],[0,0,0],{seg:30}).lathe(0xfff0cc,[0,1.95,0],[[.935,0],[.95,.05],[.925,.7],[.9,.75]],[0,0,0],{seg:30}).lathe(0x1c2f4b,[0,2.98,0],[[.88,0],[.99,.05],[1,.2],[.92,.3],[.7,.3],[.66,.12]],[0,0,0],{seg:30});
  k.ring(0xf0a873,[0,1.72,0],[.95,.035],[PI/2,0,0]).rod(0xf0a873,[.72,1.2,.72],[.07,3.1],[0,0,0]).ball(0xfff0cc,[.72,2.8,.72],.17);
  for(let i=0;i<7;i++)k.ball(0xf0a873,[1.0*sin(-1.2+i*.4),.42,1.0*cos(-1.2+i*.4)],.09);
  k.box(0x2b6d7f,[-2.3,.35,-.2],[2.3,1.7,1.3]).box(0xfff0cc,[-2.3,1.27,-.2],[2.7,.2,1.6]);
  for(const x of [-2.9,-1.7])k.box(0x10314a,[x,.5,.46],[.66,.62,.06],[0,0,0],{cut:.02}).box(0xffd98a,[x,.5,.49],[.5,.46,.05],[0,0,0],{glow:1,cut:.01}).box(0x10314a,[x,.5,.53],[.05,.46,.03],[0,0,0],{cut:0});
  // The mast carries a caged lamp, two stays and what is left of a shroud.
  k.rod(0x86563a,[2.6,1.7,0],[.15,4.4,.09]).box(0x86563a,[2.6,2.9,0],[1.9,.13,.13]).ring(0xf0a873,[2.6,2.9,0],[.13,.035],[PI/2,0,0]).ball(0x9d6a44,[1.65,2.9,0],.2).ball(0x9d6a44,[3.55,2.9,0],.2);
  k.tube(0xd9b27a,[0,0,0],[[1.68,2.85,0],[1.5,1.6,0],[1.55,-.9,0]],.028).tube(0xd9b27a,[0,0,0],[[3.52,2.85,0],[3.62,1.5,0],[3.5,-1,0]],.028);
  k.rod(0xb9803f,[2.6,3.85,0],[.2,.1],[0,0,0],{seg:14}).ball(0xffc75b,[2.6,4.08,0],[.3,.38,.3],[0,0,0],{glow:1}).lathe(0xb9803f,[2.6,4.24,0],[[.24,0],[.22,.06],[.06,.18],[0,.24]],[0,0,0]);
  for(const x of [-.17,0,.17])k.rod(0xb9803f,[2.6+x,4.05,.17-abs(x)*.6],[.018,.42]);
  for(let i=0;i<9;i++)k.stone([0x2b8f86,0x35708f,0x2a5f86][i%3],[-3+i*.62,-.2+.3*abs(sin(i*2)),.6],[.8,.55,.5]);
 },root);place(above,50.2,-6.6,-2.4,.13);
 const beacon=halo(0xffca66,52.25,-2.2,-2.2,3.2,3.2,root,.7);
 // The hatch itself, flush with the sand, with its brass wheel.
 const rim=prop(k=>{
  // The shaft behind the lids belongs to the sea bed: it is there before the dive.
  k.box(0x0f2440,[0,-.95,-.32],[3.6,1.95,.1],[0,0,0],{cut:0});for(let i=-1;i<2;i++)k.box(0x1a3856,[i*1.12,-.95,-.26],[.9,1.9,.08],[0,0,0],{cut:.03});
  for(const d of [-1,1]){k.box(0x8c3f31,[d*1.95,-.72,0],[.5,1.9,1]).box(0xffbc2c,[d*1.95,.24,0],[.7,.18,1.05]).box(0x6f3529,[d*1.95,-.42,.06],[.56,.14,1.02]);for(const y of [-.1,-.75])k.ball(0xf0a873,[d*1.95,y,.5],.12)}
 },root);place(rim,hatch.x,-6.35,3.5);
 // Where the hull will split: a mound of sand first, a torn shaft afterwards.
 const mound=new T.Group(),gash=prop(k=>{
  k.box(0x0f2440,[0,-.95,-.32],[3.7,1.95,.1],[0,0,0],{cut:0});
  for(const d of [-1,1]){k.box(0x8c3f31,[d*1.95,-.95,0],[.34,1.5,.9],[0,0,-d*.05]).box(0xb4472f,[d*1.99,-.16,.1],[.3,.62,.6],[0,.2,-d*.5]).box(0xfff0cc,[d*2.1,.1,-.05],[.16,.5,.4],[0,0,-d*.8])}
 },root);place(gash,breach,-6.35,3.5);root.add(mound);
 const lids=[-1,1].map(d=>{const g=new T.Group(),b=prop(k=>{for(let i=0;i<3;i++)k.box([0xa8563b,0x9b4d35,0xb56242][i],[-d*(.29+i*.55),0,0],[.53,.2,.9],[0,0,0],{cut:.05});for(const z of [-.28,.28])k.box(0x6f3529,[-d*.84,.12,z],[1.6,.07,.14],[0,0,0],{cut:.02});k.rod(0xffbc2c,[0,0,0],[.12,.94],[PI/2,0,0]);for(const x of [.29,.84,1.39])k.ball(0xf0a873,[-d*x,0,.46],.1)},g);b.position.set(0,0,0);root.add(g);g.position.set(hatch.x+d*1.68,-6.2,3.5);return {g,d}});
 const wheel=prop(k=>{k.ring(0xffbc2c,[0,0,0],[.58,.085],[0,0,0],{seg:40});for(let i=0;i<6;i++){const a=i*PI/3;k.rod(0xffd873,[.3*cos(a),.3*sin(a),0],[.05,.56,.04],[0,0,a-PI/2]).ball(0xffd873,[.74*cos(a+PI/6),.74*sin(a+PI/6),0],[.12,.12,.12]).rod(0xffbc2c,[.66*cos(a+PI/6),.66*sin(a+PI/6),0],[.035,.14],[0,0,a-PI/3])}k.rod(0xffbc2c,[0,0,.05],[.17,.16],[PI/2,0,0],{seg:18}).ball(0xfff0cc,[0,0,.13],[.2,.2,.12]).rod(0xb9803f,[0,-.35,-.2],[.09,.7])},root);
 const call=shaft(0xffd684,hatch.x,-2.6,2.9,3.4,7.4,root,.5),ring=prop(k=>k.ring(0xffd873,[0,0,0],[1.02,.05],[0,0,0],{glow:1,seg:34}),root);

 // A cut through the ground, then a cut through the ship. The first layer picks
 // up the sand of the sea bed below the frame of the open water.
 {const w=new T.Group(),tone=new T.Color(),mix=new T.Color(),layers=[[-7.72,0x1b4166],[-8.9,0x215374],[-10.3,0x1a4163],[-12.1,0x1f3d6b],[-14.2,0x163458],[-16.6,0x1a2f5c],[-19.2,0x12264b],[-21.6,0x0e1c3f]];
  layers.forEach(([y,c],i)=>{const f=i?1:.42,top=x=>f*(.22*sin(x*.33+i*1.9)+.1*sin(x*.91+i*3)+.04*sin(x*2.7+i))-(i?0:.18);
   const g=sheet(T,(x,v)=>[x,y+top(x)-v*5,3.05+i*.012],steps(23.5,79.5,112),[0,.03,.12,.5,1],{up:[0,0,1],color:(x,v)=>mix.set(c).multiplyScalar(i?(v<.02?1.5:v<.04?1.12:1-.25*v):1-.12*v)});w.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true})))});deep.add(w)}
 prop(k=>{
  const free=(x,y)=>!(x>39.6&&x<62.9&&y<-7.9&&y>-19.6);
  for(let i=0;i<58;i++){const x=34+rnd()*36,y=-8.6-rnd()*12.6,a=rnd(),b=rnd(),c2=rnd();if(!free(x,y))continue;k.stone([0x2a5b85,0x1f456e,0x2f6a86,0x34507c][i%4],[x,y,3.15],[.6+a*1.5,.45+b*.9,.35],[0,0,c2*3]);if(i%3===0)k.stone(0x3b7796,[x+.7,y-.3,3.18],[.34,.26,.2])}
  // Shells of an older sea, pressed into the clay.
  for(const [x,y,q] of [[37.6,-11.4,.62],[65.4,-15.2,.72],[53.2,-20.6,.55]]){let R=q;for(let i=0;i<15;i++){const a=i*.62;R*=.89;k.ball(i%2?0xb9a98c:0xd8c8a6,[x+R*cos(a),y+R*sin(a),3.24],[R*.62,R*.62,.16],[0,0,a])}}
  for(const [x,y] of [[36.4,-16.6],[66.2,-10.2]]){k.tube(0xd8c8a6,[x,y,3.24],[[-1,.05,0],[0,.14,0],[1,0,0]],.05);for(let i=0;i<7;i++)k.tube(0xc9b893,[x-.72+i*.24,y+.1,3.24],[[0,.42-.05*abs(i-2),0],[.1,0,0],[0,-.42+.05*abs(i-2),0]],.03);k.ball(0xd8c8a6,[x+1.15,y,3.26],[.5,.36,.16]).ball(0x1f3d6b,[x+1.22,y+.05,3.33],[.12,.12,.06])}
 });
 // The mound has the colour of the bed and only gives way with the hull.
 mound.add(new T.Mesh(sheet(T,(u,v)=>{const x=(u-.5)*5.4,e=ease(u,0,.3)*(1-ease(u,.7,1));return [x,ground(breach+x)-.55+(.95*e+.12*sin(u*17)*e)*(1-v)-v*(.5+1.3*ease(1.95-abs(x),0,.3)),.1+.8*e*sin(v*PI/2)+.62*ease(2-abs(x),0,.25)*(1-e*sin(v*PI/2))]},steps(0,1,34),steps(0,1,7),{up:[0,.3,1],color:(u,v)=>new T.Color(0x3a8a98).lerp(new T.Color(0x1b4166),v)}),lit));mound.position.set(breach,0,2.55);
 prop(k=>{
  const wood=[0x8a5a3e,0x7b4e38,0x94633f];
  // Dark timbers behind, planking, then ribs, then the hull that frames it all.
  k.box(0x2a1a1f,[51.2,-13.5,3.2],[20.2,8.3,.1],[0,0,0],{cut:0});
  for(let r=0;r<10;r++)for(let i=0;i<5;i++){const a=max(41,41.63+i*4.02-(r%2)*1.3),b=min(61.4,45.57+i*4.02-(r%2)*1.3);k.box(wood[(r*2+i*3)%3],[(a+b)/2,-17.05+r*.8,3.3],[b-a,.76,.12],[0,0,0],{cut:.03});for(const x of [a+.16,b-.16])k.ball(0x4a2d26,[x,-17.05+r*.8,3.37],.07)}
  for(let i=0;i<7;i++){const x=42.2+i*3.05;k.box(0x5a3529,[x,-13.5,3.46],[.34,8.2,.2]);for(let j=0;j<5;j++)k.ball(0xa06a4a,[x,-10.2-j*1.75,3.57],.09)}
  k.box(0x5a3529,[51.2,-11.7,3.5],[19,.28,.22]);
  // Side walls stand behind the keel and the deck beams, tied by corner knees.
  for(const x of [41.35,61.05])k.box(0xa63f2b,[x,-13.4,3.6],[1.12,8.4,1],[0,0,0],{cut:.08});
  k.box(0xb4472f,[51.2,-17.95,3.7],[21.4,1.2,1.1],[0,0,0],{cut:.16}).box(0x8c3524,[51.2,-18.62,3.6],[20.6,.34,.9],[0,0,0],{cut:.12});
  for(const [a,b] of [[40.8,44.75],[48.25,54.85],[58.35,61.6]])k.box(0xb4472f,[(a+b)/2,-9.05,3.7],[b-a,1.1,1.1],[0,0,0],{cut:.14}).box(0xfff0cc,[(a+b)/2,-8.45,3.72],[b-a+.1,.2,1.16],[0,0,0],{cut:.05});
  for(const [x,y,d,e] of [[42.05,-9.75,1,-1],[60.35,-9.75,-1,-1]]){k.box(0x8c3524,[x+d*.22,y+e*.22,3.95],[1.5,.36,.5],[0,0,-d*e*PI/4],{cut:.1});for(const t of [-.45,.45])k.ball(0xf0a873,[x+d*.22+t*.71,y+e*.22-d*e*t*.71,4.2],.13)}
  k.box(0xfff0cc,[51.2,-18.2,4.26],[20.8,.16,.08],[0,0,0],{cut:.03});
  for(let i=0;i<20;i++)k.ball(0xf0a873,[41.7+i,-17.65,4.25],[.17,.17,.12]);
  for(let i=0;i<7;i++){k.ball(0xf0a873,[41.35,-10.7-i*.95,4.1],[.17,.17,.12]);k.ball(0xf0a873,[61.05,-10.7-i*.95,4.1],[.17,.17,.12])}
  // The two wells the diver swims through, lined with planks down to the deck.
  for(const [a,b] of [[44.55,48.45],[54.65,58.55]]){
   k.box(0x0f2440,[(a+b)/2,-8.75,3.2],[b-a,2.3,.08],[0,0,0],{cut:0});for(let i=0;i<4;i++)k.box(i%2?0x1a3856:0x173150,[a+(i+.5)*(b-a)/4,-8.75,3.26],[(b-a)/4-.05,2.2,.08],[0,0,0],{cut:.03});
   for(const x of [a,b])k.box(0x8c3f31,[x,-8.05,3.7],[.34,1.75,.9]).box(0x6f3529,[x,-8.3,3.74],[.4,.14,.94]);
   k.box(0x5a3529,[(a+b)/2,-9.72,3.42],[b-a,.22,.24]);
  }
  // A ladder with rails, hooked to the coaming.
  for(const x of [44.86,45.5])k.rod(0xb98a52,[x,-8.35,3.66],[.05,2.7]);
  for(let i=0;i<5;i++)k.rod(0xd9b27a,[45.18,-7.35-i*.5,3.68],[.05,.72],[0,0,PI/2]);
  // Cargo that settled long ago: crates with battens, a hooped barrel, a bench.
  for(const [x,y,w,h,z] of [[43.1,-16.62,1.6,1.42,4],[43.02,-15.36,1.14,1.08,3.95]]){
   for(let i=0;i<3;i++)k.box([0xc98a4b,0xbd7f43,0xd2955a][i],[x,y+(i-1)*h/3,z],[w,h/3-.03,1],[0,0,0],{cut:.04});
   for(const d of [-1,1]){k.box(0x7a4a2c,[x+d*(w/2-.1),y,z+.5],[.2,h+.04,.12],[0,0,0],{cut:.03}).box(0x7a4a2c,[x,y+d*(h/2-.09),z+.5],[w-.1,.18,.12],[0,0,0],{cut:.03});for(const e of [-1,1])k.ball(0xf0c088,[x+d*(w/2-.1),y+e*(h/2-.09),z+.57],.07)}
   k.box(0x8f5a36,[x,y,z+.5],[.16,hypot(w,h)-.42,.07],[0,0,Math.atan2(w,h)*-1],{cut:.02});
  }
  k.lathe(0x2f8f8b,[45,-17.32,3.95],[[.44,0],[.5,.06],[.58,.4],[.6,.65],[.58,.9],[.5,1.24],[.44,1.3],[.38,1.27],[0,1.25]],[0,0,0],{seg:28});
  for(const [y,q] of [[.22,.555],[.45,.59],[.86,.59],[1.08,.555]])k.ring(0xffbc2c,[45,-17.32+y,3.95],[q,.035],[PI/2,0,0],{seg:32});
  for(let i=0;i<9;i++){const a=-1.35+i*.34;k.tube(0x1f6f70,[45,-17.32,3.95],[[.5*sin(a),.06,.5*cos(a)],[.6*sin(a),.65,.6*cos(a)],[.5*sin(a),1.24,.5*cos(a)]],.012,[0,0,0],{seg:5})}
  k.box(0x35647c,[48.7,-16.9,3.8],[2.7,.14,.8]).box(0xd8573d,[48.7,-16.76,3.82],[2.56,.2,.72],[0,0,0],{cut:.09});
  for(let i=0;i<4;i++)k.box(i%2?0xc94d36:0xd8573d,[47.72+i*.65,-16.28,3.62],[.62,.78,.2],[0,0,0],{cut:.09}).ball(0xffbc2c,[47.72+i*.65,-16.28,3.74],.09);
  k.rod(0x35647c,[48.7,-15.86,3.6],[.06,2.8],[0,0,PI/2]);for(const x of [47.55,49.85])k.lathe(0x35647c,[x,-17.36,3.85],[[.13,0],[.07,.1],[.06,.3],[.1,.44]],[0,0,0]);
  // The sign hangs from the beam, and so does the pulley of the swinging crate.
  for(const x of [48,51.2])k.rod(0x34222a,[x,-9.92,3.72],[.03,.7]).ball(0xffbc2c,[x,-10.25,3.74],.12);
  k.box(0x7a2f21,[51.8,-9.3,4.28],[.9,.62,.14],[0,0,0],{cut:.05}).rod(0xb9803f,[51.8,-9.4,4.75],[.12,1],[PI/2,0,0]).rod(0xffbc2c,[51.8,-9.4,5.16],[.27,.18],[PI/2,0,0],{seg:28}).rod(0x8a5a20,[51.8,-9.4,5.27],[.09,.06],[PI/2,0,0],{seg:16});for(const x of [51.45,52.15])k.ball(0xf0a873,[x,-9.12,4.36],.1);
  // A drum with a cushion, and a jar that never broke.
  k.lathe(0xd8573d,[55.6,-17.36,3.8],[[.4,0],[.46,.05],[.43,.4],[.46,.66],[.4,.72],[0,.72]],[0,0,0],{seg:26}).ring(0xffbc2c,[55.6,-17.22,3.8],[.45,.035],[PI/2,0,0]).ring(0xffbc2c,[55.6,-16.76,3.8],[.45,.035],[PI/2,0,0]).lathe(0xfff0cc,[55.6,-16.66,3.8],[[.4,0],[.49,.07],[.46,.2],[.3,.27],[.05,.24],[0,.22]],[0,0,0],{seg:26}).ball(0xd8573d,[55.6,-16.42,3.8],[.12,.06,.12]);
  k.lathe(0xffd58c,[60,-17.36,3.9],[[.18,0],[.22,.03],[.34,.18],[.41,.36],[.42,.5],[.36,.66],[.23,.8],[.16,.88],[.17,.95],[.23,1.02],[.2,1.04],[.13,.96]],[0,0,0],{seg:28}).ring(0xd8573d,[60,-16.86,3.9],[.42,.03],[PI/2,0,0]).ring(0xd8573d,[60,-16.74,3.9],[.4,.02],[PI/2,0,0]);
  // Life has moved in: anemones, tube sponges and small corals, above and below.
  for(let i=0;i<14;i++){const x=42.3+rnd()*18,low=rnd()<.6,d=low?1:-1,y=low?-17.38:-9.58,q=.8+rnd()*.5,h2=rnd(),c=[0xff7d68,0x35b7a4,0xf9bd55,0xe564ab][i%4];if(!low&&(x<44.9||x>48.1&&x<48.4||x>54.6&&x<58.6)&&!(x>42&&x<44))continue;if(!low&&x>44.6&&x<53)continue;
   if(i%3===0){k.lathe(c,[x,y,4.05],[[.17,0],[.13,.1],[.16,.26],[.2,.32],[0,.33]].map(([a,b])=>[a*q,b*q]),[low?0:PI,0,0],{seg:16});for(let j=0;j<11;j++){const a=j*2.4,R=.06+.12*Math.sqrt(j/11);k.tube(j%2?0xfff0cc:c,[x,y+d*.3*q,4.05],[[R*q*sin(a),0,R*q*cos(a)],[R*1.5*q*sin(a),d*.16*q,R*1.5*q*cos(a)],[R*2.3*q*sin(a),d*(.26+.05*sin(j*3))*q,R*2.1*q*cos(a)]],.026*q,[0,0,0],{seg:5,long:5})}}
   else if(i%3===1)for(let j=0;j<4;j++){const hh=(.28+.2*((j*7+i)%4)/3)*q;k.lathe(c,[x+(j-1.5)*.17*q,y,4.05+.08*(j%2)],[[.05,0],[.07,hh*.5],[.085,hh],[.06,hh+.02],[.04,hh-.06]],[low?0:PI,0,(j-1.5)*-.16*d],{seg:12})}
   else for(const [bx,by,X,Y] of [[0,0,-.05,.26],[-.05,.26,-.22,.46],[-.05,.26,.09,.5],[.09,.5,.02,.68],[.09,.5,.22,.64],[-.22,.46,-.3,.62]])k.tube(c,[x,y,4.05],[[bx*q,d*by*q,0],[X*q,d*Y*q,.03]],.045*q,[0,0,0],{seg:7,long:2}).ball(0xffd69a,[x+X*q,y+d*Y*q,4.08],.1*q,[0,0,0],{seg:8,rows:6});
  }
  k.box(0x7a4a2c,[bell.x,-9.86,3.95],[2.7,.34,.9]);for(const d of [-1,1])k.box(0x5a3529,[bell.x+d*1.05,-9.98,3.9],[.26,.5,1]).ball(0xf0a873,[bell.x+d*1.05,-9.98,4.42],.12);
 });
 // Portholes give the depth: moonlit water, never the same twice.
 const glass=[43.9,49.6,54.4].map((x,i)=>{place(prop(k=>{k.rod(0x2f9fb4,[0,0,0],[.83,.05],[PI/2,0,0],{glow:1,seg:28}).ball(0x59d0d3,[0,.2,.02],[1.5,1.2,.06],[0,0,0],{glow:1}).ball(0xc9fff8,[-.3,.38,.05],[.62,.2,.05],[0,0,.55],{glow:1}).ball(0x1d6f8e,[.15,-.5,.05],[.9,.3,.05],[0,0,.1],{glow:1}).ring(0xffbc2c,[0,0,.06],[.9,.13],[0,0,0],{seg:30});for(let j=0;j<8;j++)k.ball(0xfff0cc,[.9*cos(j*PI/4),.9*sin(j*PI/4),.18],.11)}),x,-13.35,3.62);return halo(0x74f2e4,x-.5,-14.6,4.4,5.4,6.6,deep,.24+.05*i)});
 const sign=board(T,en?'NIGHT FERRY':'BAC DE NUIT',4.3,.62,{paper:'#f7e6bd',ink:'#8c2f20',line:'#8c2f20'});sign.position.set(49.6,-10.55,3.7);deep.add(sign);
 const lamps=[46.4,55.4].map(x=>{const g=prop(k=>{k.rod(0x34222a,[0,-.3,0],[.03,.8]).lathe(0xffbc2c,[0,-.86,0],[[.3,0],[.27,.05],[.12,.16],[.06,.24],[0,.25]],[0,0,0],{seg:20}).ball(0xfff0b8,[0,-1.06,0],[.34,.44,.34],[0,0,0],{glow:1}).lathe(0xffbc2c,[0,-1.38,0],[[0,0],[.16,.02],[.24,.08],[.2,.12]],[0,0,0],{seg:20});for(let j=0;j<6;j++){const a=j*PI/3;k.tube(0xb9803f,[0,-1.08,0],[[.24*sin(a),.22,.24*cos(a)],[.27*sin(a),0,.27*cos(a)],[.22*sin(a),-.22,.22*cos(a)]],.016,[0,0,0],{seg:5})}});place(g,x,-9.7,4.5);return {g,h:halo(0xffc163,x,-10.8,4.9,6,5.4,deep,.5)}});
 const crate=new T.Group();crate.position.set(chest.x,chest.y,5.1);deep.add(crate);
 prop(k=>{k.rod(0xe8cf9b,[0,-1.2,0],[.055,2.5]);for(let i=0;i<9;i++)k.ring(0xc9a86c,[0,-.1-i*.27,0],[.06,.018],[PI/2+.5,0,0]);for(let i=0;i<4;i++)k.box([0xd98f45,0xcb8039,0xe09a52,0xd0873f][i],[0,-4.21+i*.475,0],[2.1,.45,1.1],[0,0,0],{cut:.05});k.box(0x7a4326,[0,-2.65,.05],[2.24,.26,1.16]).box(0x7a4326,[0,-4.35,.05],[2.24,.26,1.16]);for(const d of [-1,1])k.box(0x7a4326,[d*.96,-3.5,.05],[.24,1.9,1.16]).box(0xa8632f,[0,-3.5,.56],[2.1,.2,.08],[0,0,d*.72]);k.ring(0xffbc2c,[0,-2.42,0],[.15,.045]);for(const x of [-.96,.96])for(const y of [-2.65,-4.35])k.ball(0xffbc2c,[x,y,.65],.13)},crate);
 const gong=new T.Group();gong.position.set(bell.x,-10.2,4.7);deep.add(gong);
 prop(k=>k.rod(0x6b3a2a,[0,-1,0],[.085,2.1]).ring(0xc97a1b,[0,-2.08,0],[.17,.05]).lathe(0xffb92e,[0,-4.5,0],[[1.3,.04],[1.42,0],[1.5,.05],[1.49,.14],[1.34,.36],[1.21,.62],[1.12,1],[1.05,1.45],[.96,1.8],[.78,2.08],[.5,2.27],[.2,2.35],[0,2.36]],[0,0,0],{seg:44}).ring(0xfff0b8,[0,-4.33,0],[1.4,.05],[PI/2,0,0],{seg:44}).ring(0xc97a1b,[0,-3.1,0],[1.08,.05],[PI/2,0,0],{seg:44}).ball(0x8c4a1a,[0,-4.62,0],.52),gong);
 const toll=prop(k=>k.ring(0xffe8a0,[0,0,0],[1,.03],[0,0,0],{glow:1,seg:96}).ring(0xffe8a0,[0,0,0],[1.35,.02],[0,0,0],{glow:1,seg:96})),bellGlow=halo(0xffc64f,bell.x,bell.y+1,4.4,6.4,6.4,deep,.45);
 // Trapped air: a mirror under the ceiling.
 const air=prop(k=>{for(let i=0;i<6;i++){const q=.09+.05*(i%3),x=-1.1+i*.44,y=-.3-.28*((i*2)%3);k.ring(0xbffcf6,[x,y,.3],[q,.018],[0,0,0],{glow:1}).ball(0xf2fffd,[x-q*.4,y+q*.42,.32],[q*.4,q*.26,.03],[0,0,.7],{glow:1})}});place(air,pocket.x,-9.95,4.3);
 {// Air lies flat against the beam and ends below in one bright, rippled skin.
  const top=.36,low=x=>top-.62*(max(0,1-abs((x+.35)/1.42)**3.2)**.45)*(1+.1*sin(x*5)),tone=new T.Color();
  air.add(new T.Mesh(sheet(T,(x,v)=>[x,top+(low(x)-top)*v,.02],steps(-1.768,1.068,60),[0,.3,.6,.82,.88,.9,1],{up:[0,0,1],color:(x,v)=>tone.set(v>.89?0xe9fffb:0x3fb4bd).lerp(new T.Color(0x8feee6),v>.89?0:ease(v,.2,.9)*.8)}),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))}
 const airGlow=halo(0x7ff5ea,pocket.x,-10.3,4.6,5,4,deep,.4);
 // The plug of the breach: three planks that burst outward.
 const planks=[-1,0,1].map(i=>place(prop(k=>{for(const [y,x,w] of [[.29,.03*i,1.16],[-.29,-.05*i,1.12]])k.box([0xb4472f,0x9d3c29,0xc4553a][(i+(y>0?1:2))%3],[x,y,0],[w,.54,1.02],[0,0,0],{cut:.09}).ball(0xf0a873,[x-.36,y,.52],[.14,.14,.1]).ball(0xf0a873,[x+.36,y,.52],[.14,.14,.1]);k.box(0x7a2f21,[0,0,.5],[.2,1.06,.12],[0,0,.05*i],{cut:.03})}),breach+i*1.17,-9.05,3.75));
 const daylight=shaft(0x9df8f0,breach,-11.2,4.5,4.6,8.6,deep,.55);daylight.rotation.z=PI;
 const spray=new T.InstancedMesh(bubble(T),new T.MeshBasicMaterial({color:0xd4fffb}),26);spray.frustumCulled=false;root.add(spray);
 const fry=new T.InstancedMesh(fish(T,{back:0xf27a22,side:0xffb347,belly:0xffe2a4,band:0xfff8d5,fin:0xffd27a}),new T.MeshLambertMaterial({vertexColors:true}),22);fry.frustumCulled=false;deep.add(fry);

 // Dusk. Jellies: a scalloped bell over ribbons, lit from inside.
 const drifters=[0xff8fd0,0x8df6ff,0xc9a1ff].map((color,i)=>{
  const g=new T.Group(),ink=new T.Color(color),bellGeo=new T.SphereGeometry(1.12,54,20,0,PI*2,0,PI*.56),p=bellGeo.attributes.position,col=[];
  for(let j=0;j<p.count;j++){const y=p.getY(j)/1.12,a=Math.atan2(p.getZ(j),p.getX(j)),low=max(0,.3-y);p.setX(j,p.getX(j)*(1+.16*low*cos(a*9)));p.setY(j,p.getY(j)*.86-.12*low*cos(a*9));const k=.5+.5*y,s=cos(a*9)>.75?.22:0;col.push(ink.r*(.5+.5*k)+s*.5,ink.g*(.45+.5*k)+s*.5,ink.b*(.6+.4*k)+s*.4)}
  bellGeo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.add(new T.Mesh(bellGeo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.86,side:T.DoubleSide})));
  g.add(prop(k=>{for(let j=0;j<4;j++)k.ball(0xfff3ff,[.34*cos(j*PI/2+.6),.3,.34*sin(j*PI/2+.6)],[.3,.22,.3],[0,0,0],{glow:1})},g));
  const strands=[];for(let j=0;j<7;j++){const L=1.9+.7*sin(j*2.3+i),geo=new T.PlaneGeometry(j%2?.11:.2,L,1,12);geo.translate(0,-L/2,0);const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:j%2?0xfff0ff:color,transparent:true,opacity:.78,side:T.DoubleSide,depthWrite:false}));m.position.set(-.72+j*.24,-.05,.1*(j%3));g.add(m);strands.push({m,rest:geo.attributes.position.array.slice(),L})}
  const h=halo(color,0,-.2,-.6,6,6,g,.55);g.position.z=4;root.add(g);return {g,strands,h};
 });
 // The whale: one body of revolution bent by its own swim, stars on her back.
 // Eye, smile and stars ride on the same bend, computed in the vertex shader.
 const whale=new T.Group();whale.position.z=-7.5;root.add(whale);
 const N=58,R=48,bodyGeo=new T.BufferGeometry(),pos=[],colr=[],idx=[],back=new T.Color(0x23509a),belly=new T.Color(0xd3ecff),mix=new T.Color(),stroke={value:0};
 const bend=mat=>{mat.onBeforeCompile=q=>{q.uniforms.stroke=stroke;q.vertexShader='uniform float stroke;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float f=(8.4-position.x)/17.;transformed.y+=1.15*f*f*sin(stroke-f*2.2)+.18*sin(stroke+.9)*(1.-f);}');
  // Her pale belly keeps some of the water's light.
  q.fragmentShader=q.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vColor.rgb*vec3(.12,.24,.34);')};mat.customProgramCacheKey=()=>'whale'+mat.type;return mat};
 const skin=bend(new T.MeshLambertMaterial({vertexColors:true,emissive:0x0b1c3c})),shine=bend(new T.MeshBasicMaterial({vertexColors:true}));
 const girth=u=>u<.34?2.75*Math.sqrt(max(0,1-((.34-u)/.34)**2.3)):2.75*(.06+.94*(1-ease(u,.34,1.02))**1.12);
 const flesh=(u,a)=>{const y=cos(a),z=sin(a),pleat=ease(-y,.12,.4)*(1-ease(u,.34,.56))*ease(u,.02,.12),r=girth(u)*(1-.022*pleat*(.5+.5*cos(a*24)));return [8.4-u*17,y*r*.92*(y<0?1+.08*(1-ease(u,.36,.5)):1),z*r*.85,pleat]};
 for(let i=0;i<=N;i++){const u=(i/N)**1.45;for(let j=0;j<=R;j++){const a=j/R*PI*2,y=cos(a),p=flesh(u,a);
  pos.push(p[0],p[1],p[2]);const k=ease(y+.13*sin(u*8)-.2*ease(u,.5,1)+.1,-.42,-.02);mix.copy(belly).lerp(back,k);const dark=1-.24*p[3]*(.5+.5*cos(a*24)),top=.78+.3*max(0,y);colr.push(mix.r*dark*top,mix.g*dark*top,mix.b*dark*(.92+.08*y));
  if(i&&j){const q=i*(R+1)+j;idx.push(q-R-2,q-1,q,q-R-2,q,q-R-1)}}}
 bodyGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));bodyGeo.setAttribute('color',new T.Float32BufferAttribute(colr,3));bodyGeo.setIndex(idx);bodyGeo.computeVertexNormals();
 {const hull=new T.Mesh(bodyGeo,skin);skin.side=T.DoubleSide;hull.frustumCulled=false;whale.add(hull)}
 const limb=new T.MeshLambertMaterial({vertexColors:true,emissive:0x0b1c3c});
 const flukes=new T.Group();whale.add(flukes);{const g=paddle(T,3.6,1.9,{sweep:.12,thick:.1,top:0x2a5aa8});for(const d of [-1,1]){const f=new T.Mesh(g,limb);f.rotation.z=PI-d*.62;flukes.add(f)}}
 const fan=paddle(T,4.8,1.6,{sweep:.05,top:0x3769b8}),flipper=new T.Mesh(fan,limb);
 // The shoulder grows out of the flank instead of lying on it.
 {const P=fan.attributes.position;for(let i=0;i<P.count;i++)P.setZ(i,P.getZ(i)+1.25*ease(P.getX(i),0,2.2));fan.computeVertexNormals()}flipper.position.set(3.4,-1,1.35);whale.add(flipper);
 const eye=prop(k=>k.ball(0x1d4284,[-.03,.07,-.06],[.86,.68,.3]).ball(0xe9f6ff,[0,0,0],[.6,.5,.3]).ball(0x0b1b38,[.05,-.02,.12],[.36,.38,.22]).ball(0xffffff,[.13,.08,.24],.11,[0,0,0],{glow:1}).ball(0x9fc4ff,[-.02,-.12,.22],[.12,.07,.06],[0,0,.4],{glow:1}),whale);
 {// A mouth line that lies on the skin and thins out at both ends.
  const line=[[.012,1.86],[.03,1.9],[.07,1.96],[.115,2.03],[.16,2.07],[.2,2.05],[.225,1.95],[.24,1.86]],curve=new T.CatmullRomCurve3(line.map(([u,a])=>{const p=flesh(u,a);return new T.Vector3(p[0],p[1],p[2]*1.012)})),g=new T.TubeGeometry(curve,40,.06,7),P=g.attributes.position,c=new T.Vector3();
  for(let i=0;i<=40;i++){curve.getPointAt(i/40,c);const w=min(1,min(i,40-i)/9);for(let j=0;j<=7;j++){const q=i*8+j;P.setXYZ(q,c.x+(P.getX(q)-c.x)*w,c.y+(P.getY(q)-c.y)*w,c.z+(P.getZ(q)-c.z)*w)}}
  const tone=new T.Color(0x173a72),t=[];for(let i=0;i<P.count;i++)t.push(tone.r,tone.g,tone.b);g.setAttribute('color',new T.Float32BufferAttribute(t,3));const m=new T.Mesh(g,shine);m.frustumCulled=false;whale.add(m)}
 {const {glow}=model(k=>{for(let i=0;i<70;i++){const u=.06+rnd()*.8,a=.08+rnd()*1.1,p=flesh(u,a),q=.09+rnd()*.13;k.ball(i%4?0xaefcff:0xffe7a0,[p[0],p[1]*1.004,p[2]*1.004],[q,q,q*.5],[0,0,0],{glow:1,seg:9,rows:6})}}),m=new T.Mesh(glow,shine);m.frustumCulled=false;whale.add(m)}
 const song=halo(0x5fb9ff,0,0,-1,30,14,whale,.5);
 // Every stroke wakes the plankton.
 const count=170,motes=new T.InstancedMesh(new T.SphereGeometry(.5,6,5),new T.MeshBasicMaterial({color:0x9dfff2}),count),seeds=Array.from({length:count},()=>[rnd(),rnd(),rnd()]);motes.frustumCulled=false;root.add(motes);
 const lampLight=new T.PointLight(0xffe3b4,0,21,1.1);root.add(lampLight);
 const lights=[];scene.traverse(o=>{if(o.isLight&&o!==lampLight)lights.push([o,o.intensity])});
 const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),k3=new T.Vector3(),tint=new T.Color();
 const set=(mesh,i,x,y,z,sx,sy,sz,r=0,yaw=0)=>{q.setFromEuler(e.set(0,yaw,r));mesh.setMatrixAt(i,m4.compose(v.set(x,y,z),q,k3.set(sx,sy,sz)))};
 return (s,t,cx,cy,{cover,quiet,face})=>{
  root.visible=!cover;if(cover)return;
  const z=s.secret,d=sunk(s),n=dusk(s),jolt=z.shake/80,beat=quiet?0:sin(t*3.2);
  for(const [l,v0] of lights)l.intensity=v0*(1-.4*d)*(1-.44*n*(1-d));
  // Far enough forward to warm the wall without burning Alba's face.
  lampLight.position.set(s.x+.7*face,s.y+.6,13.5);lampLight.intensity=40*d+22*n*(1-d);
  // Ajar at first: enough for the light to escape and be noticed.
  const lift=z.open?1-(z.rung?0:jolt)**3:z.hold/36*.16+.03*max(0,beat);
  for(const {g,d:side} of lids)g.rotation.z=-side*lift*1.95;
  wheel.position.set(hatch.x,-5.75-(z.open?.0:0),4.15);wheel.rotation.z=z.hold&&!z.open?z.hold*.16:0;wheel.visible=!z.open;
  call.material.uniforms.t.value=t*2;call.material.uniforms.power.value=(z.open?.62:.42+.09*beat)*(z.rung?.35:1)*(1-d);
  ring.visible=!z.open&&abs(s.x-hatch.x)<9;ring.position.set(hatch.x,-5.5,4.2);ring.scale.setScalar(1.05+.1*beat-(z.hold/36)*.35);
  beacon.material.uniforms.power.value=z.rung?.95:.34+.34*max(0,sin(t*2.1));
  deep.visible=s.y<-3||abs(s.x-hatch.x)<14&&cy<-.4;
  if(deep.visible){
   crate.rotation.z=swing(s.time);
   const ringing=z.rung?jolt:z.hold/36*.4;gong.rotation.z=quiet?0:.34*ringing*sin(t*11);
   toll.visible=!z.rung||jolt>.4;toll.position.set(bell.x,bell.y+.7,5.3);toll.scale.setScalar(z.rung?1.8+(1-jolt)*4.5:1.95+.12*beat-(z.hold/36)*.5);
   bellGlow.material.uniforms.power.value=z.rung?.8:.36+.12*beat;
   lamps.forEach(({g,h},i)=>{g.rotation.z=quiet?0:.09*sin(t*1.3+i)+.35*jolt*sin(t*17+i);h.material.uniforms.power.value=.46+.04*sin(t*7+i*3)});
   glass.forEach((g,i)=>g.material.uniforms.power.value=.24+.07*sin(t*.9+i*2));
   airGlow.material.uniforms.power.value=.36+.12*beat+(s.air<40?.25:0);air.scale.x=1+.04*beat;
   const out=z.rung?1-jolt**2.2:0;planks.forEach((p,i)=>{p.position.set(breach+(i-1)*(1.17+out*1.3),-9.05-(i===1?1:-.4)*out*8.2,3.75+out);p.rotation.z=(i-1.2)*out*2.4;p.visible=out<.98});
   
   daylight.visible=z.rung;daylight.material.uniforms.t.value=t*2;daylight.material.uniforms.power.value=.6*out;
   for(let i=0;i<fry.count;i++){
    const a=i*2.4,u=t*.35+i*.29,bx=51+6.8*sin(u+a*.1)+.6*sin(a),by=-12.4+1.9*sin(u*1.7+a)+.5*cos(a*3),dx=bx-s.x,dy=by-s.y,push=max(0,1-Math.hypot(dx,dy)/3);
    const flee=z.rung?1-jolt:0,fx=bx+push*2*Math.sign(dx||1),fy=by+push*1.6*Math.sign(dy||1);
    const left=cos(u+a*.1)<0&&!flee;set(fry,i,fx+(breach-fx)*flee*.9,fy+(4-fy)*flee,4.6,.46,.46,.46,.3*cos(u*1.7+a)*(left?-1:1)+flee*1.2,left?PI:0);
   }fry.instanceMatrix.needsUpdate=true;
  }
  // The ground itself opens with the hull, whether or not the hold is in view.
  gash.visible=z.rung;mound.visible=!z.rung;
  const burst=z.shake>0||z.rung&&s.y<-2;spray.visible=burst||z.open&&d>0;
  if(spray.visible){const ox=z.rung?breach:hatch.x,oy=z.rung?-10:-6;for(let i=0;i<spray.count;i++){const p=((t*.55+i*.618)%1),w=(.3+1.5*p)*(z.shake?1.5:1);const k=(.16+.3*((i*7)%5)/5)*(1-ease(p,.85,1));set(spray,i,ox+w*sin(i*2.4+p*5),oy+p*(z.shake?10:6.5),4.8,k,k,k)}spray.instanceMatrix.needsUpdate=true}
  // The last stretch at dusk.
  const list=jellies(s,quiet?s.time:s.time);
  drifters.forEach((o,i)=>{
   const j=list[i];o.g.visible=!!j;if(!j)return;const p=sin(t*3+i*2),near=max(0,1-Math.hypot(s.x-j.x,s.y-j.y)/4);
   o.g.position.set(j.x,j.y,4);o.g.scale.set((1+.09*p)*(.2+.8*n),(1-.1*p)*(.2+.8*n),1);o.g.rotation.z=.13*cos(t*.8+i);o.h.material.uniforms.power.value=.42+.12*p+.5*near;
   for(const [r,{m,rest,L}] of o.strands.entries()){const a=m.geometry.attributes.position;for(let q=0;q<a.count;q++){const f=-rest[q*3+1]/L;a.setX(q,rest[q*3]*(1-.6*f)+.34*f*sin(t*2.6-f*4+r*.8+i))}a.needsUpdate=true}
  });
  whale.visible=z.rung&&s.stage>=2&&z.whale>0;
  if(whale.visible){
   const beat=stroke.value=quiet?0:t*1.5,rise=f=>1.15*f*f*sin(beat-f*2.2)+.18*sin(beat+.9)*(1-f);
   // Her eye never passes behind a hoop: she dips under the air vents and
   // swims between the two gates of the end.
   const look=z.whale+6.6,near=(x,w)=>exp(-(((look-x)/w)**2)),dodge=-1.75*(near(78,3.6)+near(104,3.6))+.75*ease(look,112,119);
   whale.position.set(z.whale+1,-.6+dodge+.7*sin(t*.55)*(1-ease(look,112,119)*.75),-7.5);whale.rotation.z=.05*sin(t*.55+1.2);
   flukes.position.set(-8.25,rise(.98),0);flukes.rotation.set(.9+.3*cos(beat-2.2),0,.4*cos(beat-2.2));
   flipper.position.y=-1+rise(.29);flipper.rotation.set(.35,.12,-2.25+.24*sin(beat*.8));eye.position.set(5.6,-.35+rise(.165),2.26);eye.scale.y=max(.1,min(1,14*(1+cos(t*.9))));song.material.uniforms.power.value=.4+.12*sin(t*1.7);
  }
  motes.visible=n>.02||d>.02;
  if(motes.visible){
   for(let i=0;i<count;i++){
    const [a,b,h]=seeds[i],x=cx+((a*26-cx*.55+t*.35*(h-.5))%26+26)%26-13,y=cy+((b*16+t*(.18+.2*h))%16)-8,dx=x-s.x,dy=y-s.y,wake=max(0,1-Math.hypot(dx+1.1*face,dy)/3.2);
    const k=(.035+.055*h)*(.6+.4*sin(t*2+i))*(1+2.6*wake)*max(n,d*.7);set(motes,i,x,y,i%3?-3:5,k,k,k);
    tint.setRGB(.35+.6*wake,.8+.2*wake,.74-.2*wake*h);motes.setColorAt(i,tint);
   }motes.instanceMatrix.needsUpdate=motes.instanceColor.needsUpdate=true;
  }
 };
}
