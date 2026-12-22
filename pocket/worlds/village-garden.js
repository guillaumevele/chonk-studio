// The kitchen garden: a fenced yard of its own beside the house, with the tools,
// the frames and the neighbours that make it a place rather than three crates.
import {growth,join} from './village-flora.js';
const {sin,cos,PI,abs,min,max}=Math,sides=[-1,1];
export function kitchenGarden({T,scene,model,pen,rand,pick}){
 const lit=new T.MeshLambertMaterial({vertexColors:true}),leafy=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),flat=new T.MeshBasicMaterial({vertexColors:true}),o=new T.Object3D();
 const {x0,x1,z0,z1,gates:[south,west],wide}=pen,mx=(x0+x1)/2;
 const white='#fff6de',oak='#c98246',wood='#8c4d33',leaf='#3e9c51',lime='#94c744',ink='#392740';
 const props=(draw,places)=>{const b=growth(T),{solid:part,glow}=model(k=>draw(k,b)),green=b.geo(),solid=green?join(T,part,green):part,g=new T.Group();for(const [geo,mat] of [[solid,green?leafy:lit],[glow,flat]])if(geo){const m=new T.InstancedMesh(geo,mat,places.length);
  places.forEach(([x,y,z,s=1,turn=0,lean=0],i)=>{o.position.set(x,y,z);o.rotation.set(0,turn,lean,'YXZ');o.scale.setScalar(s);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;g.add(m)}scene.add(g);return g};
 const open=(side,t)=>[south,west].some(g=>g.side===side&&abs(t-g.at)<wide);
 function soil({p,oval,wash,rand,pick,slab,blade}){
  // Trodden earth with a crumbled rim, raked in long strokes, straw between the beds.
  const yard=(grow,ink)=>{const x=x0-grow,z=z0-grow,w=x1-x0+2*grow,h=z1-z0+2*grow,n=60;p.fillStyle=ink;p.beginPath();
   for(let i=0;i<4*n;i++){const f=i/n%1,e=i/n|0,[u,v]=[[f,0],[1,f],[1-f,1],[0,1-f]][e],k=.05*sin(i*.9)+.035*sin(i*2.3+1);p.lineTo(x+u*w+(e===1?k:e===3?-k:0),z+v*h+(e===0?-k:e===2?k:0))}p.closePath();p.fill()};
  wash(mx,(z0+z1)/2,(x1-x0)*.62,(z1-z0)*.66,'#2f4a2e70');yard(.26,'#4f6a3a66');yard(.13,'#9a6844');yard(.04,'#c08a58');yard(-.08,'#dcaa70');
  p.save();p.beginPath();p.rect(x0+.05,z0+.05,x1-x0-.1,z1-z0-.1);p.clip();
  for(let i=0;i<40;i++)wash(x0+rand()*(x1-x0),z0+rand()*(z1-z0),.7+rand(),.4+rand()*.5,pick(['#f3cf9350','#a8704438','#fbe0ac40']));
  for(let i=0;i<34;i++){const z=z0+.1+i*.18;p.strokeStyle=i%2?'#b57d4a38':'#f4d29a48';p.lineWidth=.045;p.beginPath();p.moveTo(x0,z);for(let x=x0;x<=x1;x+=.25)p.lineTo(x,z+.035*sin(x*2.1+i)+.02*sin(x*5+i*2));p.stroke()}
  for(let i=0;i<520;i++){const x=x0+rand()*(x1-x0),z=z0+rand()*(z1-z0),a=rand()*PI;p.strokeStyle=pick(['#ffe9ac99','#fff3cc77','#a0683a55']);p.lineWidth=.02;p.beginPath();p.moveTo(x,z);p.quadraticCurveTo(x+cos(a)*.1,z+sin(a)*.06-.02,x+cos(a)*.2,z+sin(a)*.12);p.stroke()}
  p.restore();
  // Stepping stones from both gates to the beds.
  for(const [i,[x,z]] of [[7.4,-3.05],[7.72,-3.72],[6.8,-4.22],[5.9,-4.05],[8.55,-4.2],[9.45,-4.05],[10.3,-4.2],[4.12,-5.3]].entries()){wash(x+.06,z+.06,.62,.46,'#7a4a3080');slab(x,z,.64+.06*sin(i*3),.46+.04*sin(i*5),pick(['#e9dcc4','#dfd0b8','#f2e7d2']),{turn:.3*sin(i*7),r:.2,edge:'#8f7763',light:'#fffaf0'})}
  // Grass creeping under the pickets.
  for(let i=0;i<620;i++){const f=rand(),e=i%4,x=e<2?x0+f*(x1-x0):e===2?x0:x1,z=e===0?z0:e===1?z1:z0+f*(z1-z0);if(open(['z0','z1','x0','x1'][e],e<2?x:z))continue;blade(x+(rand()-.5)*.2,z+.14+rand()*.1,.14+rand()*.18,(rand()-.5)*.14,.035,pick(['#4f9a48','#8cc455','#3a8348']))}
  wash(mx,z1+.12,(x1-x0)*.56,.32,'#2c402a60');
 }
 function plant(){
  // Pickets with a heart-shaped shoulder, two rails, taller posts at the gates.
  const run=[],posts=[],rails=[];
  const line=(side,fixed,from,to,turn)=>{const n=Math.round((to-from)/.36),alongX=side[0]==='z';
   for(let i=0;i<=n;i++){const t=from+(to-from)*i/n;if(open(side,t))continue;run.push(alongX?[t,0,fixed,1,0]:[fixed,0,t,1,PI/2])}
   const g=[south,west].find(g=>g.side===side),cuts=g?[[from,g.at-wide],[g.at+wide,to]]:[[from,to]];
   for(const [a,b] of cuts){const L=b-a;props(k=>{for(const y of [.26,.6])k.box(white,[0,y,-.05],[L,.09,.06],undefined,{cut:.02})},[alongX?[(a+b)/2,0,fixed,1,0]:[fixed,0,(a+b)/2,1,PI/2]]);posts.push(alongX?[a,0,fixed]:[fixed,0,a],alongX?[b,0,fixed]:[fixed,0,b])}};
  line('z1',z1,x0,x1);line('z0',z0,x0,x1);line('x0',x0,z0,z1);line('x1',x1,z0,z1);
  props(k=>{k.box(white,[0,.4,0],[.2,.76,.07],undefined,{cut:.025}).rod(white,[0,.8,0],[.1,.07],[PI/2,0,0])},run);
  props(k=>{k.box(white,[0,.52,0],[.2,1.04,.2],undefined,{cut:.03}).box(oak,[0,1.07,0],[.29,.09,.29],undefined,{cut:.03}).ball(oak,[0,1.19,0],.2)},posts);
  // Two gate leaves, left open.
  const gate=k=>{for(const y of [.24,.68])k.box(oak,[.6,y,0],[1.16,.1,.07],undefined,{cut:.02});for(let i=0;i<4;i++)k.box(white,[.14+i*.31,.46+.07*sin(i*1.05),.05],[.19,.78+.14*sin(i*1.05),.05],undefined,{cut:.02});k.box(oak,[.6,.46,-.03],[1.2,.09,.04],[0,0,.36],{cut:.02}).rod(ink,[1.1,.68,.1],[.04,.12],[PI/2,0,0])};
  props(gate,[[south.at-wide,0,z1,1,1.9],[x0,0,west.at-wide,1,.35]]);
  // A rose arch over the lane gate.
  props((k,b)=>{for(const s of sides){k.box(white,[s*1.42,.95,0],[.13,1.9,.13],undefined,{cut:.03});k.box(white,[s*1.42,.95,-.5],[.13,1.9,.13],undefined,{cut:.03});for(const y of [.6,1.2,1.75])k.box(white,[s*1.42,y,-.25],[.06,.06,.5],undefined,{cut:.01})}
   for(const z of [0,-.5])k.ring(white,[0,1.86,z],[1.42,.065],undefined,{arc:PI,seg:26});
   // The climbing rose: leaves along the hoop and down both posts, flowers on top.
   const at=f=>{const a=f*2.36-.68;return a<0?[1.42,1.86+a*2.6,0]:a>PI?null:[cos(a)*1.44,1.86+sin(a)*1.44,1]},R=(i,q)=>sin(i*12.9898+q*78.233)*43758.5453%1;
   for(let i=0;i<230;i++){const f=i/229,side=f<.22?1:f>.78?-1:0,a=side?0:(f-.22)/.56*PI,x0=side?side*1.42:cos(a)*1.42,y0=side?.12+(side>0?f/.22:(1-f)/.22)*1.75:1.86+sin(a)*1.42,j=i*2.4,o=[side?side*.35+.5*cos(j):cos(a)*.8+.35*cos(j),side?.3+.3*sin(j):sin(a)*.8+.3,.45*sin(j)+.35];
    b.leaf([x0+o[0]*.1,y0+o[1]*.1,-.25+.24*sin(i*2.7)+o[2]*.12],[o[0]*.5,.8,.7],[cos(j),.1+.6*sin(j*1.7),.6*sin(j)],.3+.06*sin(i),.19,[leaf,lime,'#2f8347','#6cb545'][i%4],{bend:.3})
    if(i%4===1)b.bloom([x0+o[0]*.22,y0+o[1]*.24,-.16+.2*sin(i*1.3)+.12],.27+.06*sin(i*3),i%3?'#ff6f91':'#fff0e2',{spin:i,lean:.7,petals:6,cup:.5})}},[[south.at,0,z1+.02]]);
  // The greenhouse at the back: a white frame, panes that hold the sky.
  props(k=>{k.box('#b7674a',[0,.18,0],[2.5,.36,1.2],undefined,{cut:.04});for(const x of [-1.2,-.4,.4,1.2])for(const z of sides)k.box(white,[x,.86,z*.56],[.09,1.1,.09],undefined,{cut:.02});
   for(const z of sides){k.box('#bfeaf0',[0,.86,z*.54],[2.36,.98,.03],undefined,{cut:.01});k.box('#d7f6f4',[0,1.62,z*.29],[2.44,.04,.74],[z*.72,0,0],{cut:.01});for(const x of [-1.2,-.4,.4,1.2])k.box(white,[x,1.64,z*.29],[.08,.08,.78],[z*.72,0,0],{cut:.02});k.box('#ffffff',[-.75,.95,z*.565],[.1,.7,.01],[0,0,-.4],{cut:0}).box('#ffffff',[.12,.95,z*.565],[.07,.6,.01],[0,0,-.4],{cut:0})}
   k.box(white,[0,1.88,0],[2.56,.12,.12],undefined,{cut:.03}).box(white,[0,1.4,.6],[2.5,.08,.08],undefined,{cut:.02});for(const x of sides)k.box('#bfeaf0',[x*1.2,.86,0],[.03,.98,1.06],undefined,{cut:.01}).box(white,[x*1.22,1.4,0],[.08,.08,1.2],undefined,{cut:.02});
   for(const x of [-.8,0,.8])k.box('#a5613c',[x,.42,.28],[.66,.16,.3],undefined,{cut:.03})},[[mx+2.4,0,z0+.78]]);
  // Bean poles, a pumpkin patch, cabbages along the back fence.
  props((k,b)=>{for(let i=0;i<3;i++){const a=i*PI*2/3;k.rod(oak,[cos(a)*.26,.9,sin(a)*.26],[.035,1.95],[-sin(a)*.28,0,cos(a)*.28],{seg:7})}k.ring('#e8c48a',[0,1.62,0],[.09,.02],[PI/2,0,0]);for(let i=0;i<54;i++){const y=.1+i*.032,r=.4*(1-y/2.1)+.03,a=i*1.9;b.leaf([cos(a)*r,y,sin(a)*r],[cos(a)*.6,.8,sin(a)*.6+.2],[cos(a+.8),-.15+.3*sin(i),sin(a+.8)],.3,.22,[leaf,lime,'#2f8347'][i%3],{bend:.3});if(i%7===3)b.bloom([cos(a)*r*1.25,y+.05,sin(a)*r*1.25+.06],.17,'#ff6b57',{lean:.8});if(i%9===5)b.leaf([cos(a)*r*1.2,y+.02,sin(a)*r*1.2+.1],[0,.2,1],[.12,-1,.1],.34,.07,'#a9d65a',{bend:-.12})}},[[x0+.75,0,z0+.7],[x0+1.65,0,z0+.62,.94,1],[x0+2.5,0,z0+.72,1.05,2]]);
  props((k,b)=>{for(let i=0;i<8;i++){const a=i*PI/4;k.ball(i%2?'#ff8d1f':'#f47612',[cos(a)*.16,.24,sin(a)*.16],[.32,.46,.32])}k.rod('#5f7d2e',[0,.5,0],[.05,.16,.035],[0,0,.25],{seg:7}).tube('#6f9a3c',[0,0,0],[[0,.5,0],[.2,.42,.2],[.45,.1,.3],[.75,.06,.12]],.022,undefined,{seg:6});for(let i=0;i<6;i++){const a=i*1.05+.3;b.leaf([cos(a)*.24,.1,sin(a)*.24],[0,1,.15],[cos(a),.5,sin(a)],.46,.42,i%2?leaf:lime,{bend:.45,fold:.1})}b.bloom([.5,.24,.34],.26,'#ffb52e',{lean:.5})},[[x1-.6,0,z1+.75,1,0],[x1-1.35,0,z1+.6,.72,1.2],[x1-.55,0,z1+1.5,.62,2.4]]);
  props((k,b)=>{k.ball('#c4e69a',[0,.2,0],[.3,.26,.3]);for(let i=0;i<13;i++){const a=i*2.4,q=i/13;b.leaf([cos(a)*.05,.06,sin(a)*.05],[cos(a)*-.5*(1-q),1,sin(a)*-.5*(1-q)],[cos(a),1.15-q*.95,sin(a)],.3+.1*q,.32,q>.5?'#5fae5a':'#93cf74',{bend:.35-.5*(1-q),fold:.2})}},[0,1,2,3].map(i=>[x0+4+i*.62-.2,0,z0+.55+.08*(i%2),.95,i]));
  // Tools: barrow, can, crate of carrots, water butt, bee hives, a scarecrow.
  props(k=>{k.box('#2f8f83',[0,.42,0],[.9,.32,.62],undefined,{cut:.06}).box('#6b4630',[0,.58,0],[.78,.05,.5],undefined,{cut:.01});for(let i=0;i<5;i++)k.ball(['#ff7518','#ffb52e'][i%2],[-.26+i*.13,.64,.1*sin(i*3)],[.2,.18,.2]);k.rod(ink,[-.62,.2,0],[.2,.1],[PI/2,0,0]).rod('#ffd35c',[-.62,.2,0],[.07,.13],[PI/2,0,0]);for(const z of sides)k.rod(oak,[.55,.42,z*.27],[.03,1],[0,0,PI/2-.14],{seg:7}).box(ink,[.36,.16,z*.24],[.06,.32,.06],undefined,{cut:.02})},[[x0+.95,0,z1+.9-1.55,1,.5]]);
  props(k=>k.rod('#4aa3c7',[0,.2,0],[.17,.34,.15]).rod('#4aa3c7',[.26,.26,0],[.03,.36],[0,0,-.9],{seg:7}).rod('#8fd3ea',[.4,.37,0],[.08,.05],[0,0,-.9]).ring('#2f7f9f',[-.13,.36,0],[.14,.025],[0,0,.4],{seg:14}),[[x1-.62,0,z1-.6,1.1,2.6]]);
  props(k=>{k.rod(oak,[0,.46,0],[.38,.9,.36]);for(const y of [.16,.74])k.ring(ink,[0,y,0],[.385,.03],[PI/2,0,0]);k.ring(oak,[0,.93,0],[.345,.035],[PI/2,0,0]).rod('#2f86ab',[0,.905,0],[.33,.03]).ball('#8fdcf0',[-.08,.92,.06],[.3,.015,.12],[0,.4,0]).box(ink,[0,.24,.4],[.07,.07,.14],undefined,{cut:.02})},[[x1-.55,0,z0+.6]]);
  props(k=>{for(let i=0;i<4;i++)k.rod(i%2?'#ffd98a':'#ffc85e',[0,.2+i*.17,0],[.36-.05*i,.18,.33-.05*i]);k.ball('#ffc85e',[0,.88,0],[.36,.2,.36]).rod(ink,[0,.2,.33],[.08,.06],[PI/2,0,0]).box(wood,[0,.06,0],[.8,.12,.7],undefined,{cut:.03})},[[-12.6,0,-7.6,1.15,.3],[-11.5,0,-8.2,1.05,.1]]);
  scare=new T.Group();scare.position.set(9.5,0,-6.05);
  const {solid}=model(k=>{k.rod(oak,[0,.75,0],[.05,1.5],undefined,{seg:8}).box('#3d7fb8',[0,1.02,0],[.5,.56,.28],undefined,{cut:.08}).rod(oak,[0,1.18,0],[.04,1.3],[0,0,PI/2],{seg:8});for(const s of sides){k.rod('#3d7fb8',[s*.38,1.18,0],[.13,.42,.1],[0,0,s*PI/2]);for(let i=-1;i<=1;i++)k.rod('#ffd35c',[s*.68,1.18+i*.05,0],[.02,.2],[0,0,PI/2+i*.4*s],{seg:5})}
   k.box('#ff6b57',[.12,.94,.15],[.16,.16,.02],[0,0,.2],{cut:.01}).ball('#f3d49a',[0,1.52,0],[.44,.42,.42]).rod('#c8893c',[0,1.68,0],[.42,.05]).rod('#d79a4a',[0,1.82,0],[.24,.26,.16]).rod('#ff5b4d',[0,1.73,0],[.245,.07]);for(const s of sides)k.ball(ink,[s*.09,1.55,.19],.07);k.ball('#ff7518',[0,1.48,.24],[.08,.08,.2])});
  scare.add(new T.Mesh(solid,lit));scene.add(scare);
  bees=new T.InstancedMesh(new T.SphereGeometry(.5,8,6),new T.MeshBasicMaterial({color:0xffcf3a}),14);bees.frustumCulled=false;scene.add(bees);
 }
 let scare,bees;
 function tick(s,t){
  if(!scare)return;
  scare.rotation.z=.05*sin(t*1.4);scare.rotation.y=.12*sin(t*.7);
  const rain=s.weather==='rain';bees.visible=!rain;
  // They forage between the hives and the rose arch.
  for(let i=0;i<14;i++){const f=(sin(t*.16+i*1.7)+1)/2,near=i<8;o.position.set(near?-12+1.3*sin(t*.9+i*2):-12+(south.at+12)*f,.9+.35*sin(t*3+i)+(near?0:1.2*sin(f*PI)),near?-7.6+.9*cos(t*.8+i):-7.6+(z1+7.6)*f);o.rotation.set(0,0,0);o.scale.set(.13,.1,.1);o.updateMatrix();bees.setMatrixAt(i,o.matrix)}
  bees.instanceMatrix.needsUpdate=true;
 }
 return {soil,plant,tick};
}
