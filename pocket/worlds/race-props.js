// Roadside objects, one function each, grouped by hand into small scenes.
// To extend a circuit: draw a prop with the kit, then name it in a scene.
// Everything here has its own hash, so the race itself never changes.
import {modeller,board,cats} from './kit.js';
const {sin,cos,PI,floor,abs}=Math;
const chance=(a,b=0)=>{const n=sin(a*41.317+b*17.93)*24634.6345;return n-floor(n)};
const cream=0xfff0cc,terra=0xd14e30,teal=0x098887,leaf=0x2c7a4b,orange=0xf58220,ink=0x263e52;
// A tapered blade leaning away from its foot: leaves, palms, flames.
const blade=(k,color,[x,y,z],length,r,lean,a,o)=>{
 const s=sin(lean)*length/2;
 k.rod(color,[x-s*cos(a),y+cos(lean)*length/2,z+s*sin(a)],[r,length,r*.12],[0,a,lean],{seg:5,...o});
 return [x-2*s*cos(a),y+cos(lean)*length,z+2*s*sin(a)];
};
const sectors=(k,profile,n,at,rot,colors)=>{for(let j=0;j<n;j++)k.lathe(colors[j%colors.length],at,profile,rot,{seg:3,from:j*PI*2/n,arc:PI*2/n})};
const coast={
 kiosk(k){
  k.rod(0xe9d3a4,[0,.12,.2],[2.5,.24],undefined,{seg:24});
  k.ball(orange,[0,2,0],[3.9,3.7,3.9],undefined,{seg:26,rows:18});
  k.box(cream,[0,1.95,1.35],[2.7,1.75,1.3]);k.box(0x7a3420,[0,2.05,1.72],[2.3,1.3,.66]);
  k.box(cream,[0,1.2,2.25],[3.1,.2,.95]);k.box(teal,[0,.68,2.1],[2.8,.95,.5]);
  for(let j=0;j<4;j++)k.box(cream,[-1.05+j*.7,.68,2.37],[.1,.8,.06]);
  for(let j=0;j<7;j++)k.box(j%2?cream:terra,[-1.5+j*.5,2.98,2.25],[.5,.1,1.45],[.42,0,0]);
  for(let j=0;j<7;j++)k.ball(j%2?cream:terra,[-1.5+j*.5,2.66,2.9],[.48,.34,.1]);
  for(let j=0;j<5;j++)k.ball(j%2?0xffb02e:orange,[-1.2+j*.29,1.46+(j%2)*.03,2.3],.31);
  k.rod(0xffe7a0,[.75,1.5,2.4],[.13,.4,.17]);k.rod(terra,[.8,1.75,2.4],[.025,.5],[0,0,-.2],{seg:5});
  k.rod(0x7b5a34,[0,4,0],[.11,.6,.08]);
  k.ball(leaf,[.75,4.1,.1],[1.6,.2,.7],[0,.2,.3]);k.ball(0x4c9c52,[-.6,4.15,.25],[1.3,.18,.6],[0,-.4,-.35]);
 },
 crate(k){
  for(const z of [-.42,.42])for(let j=0;j<3;j++)k.box(0xc98a4b,[0,.14+j*.24,z],[1.3,.18,.07]);
  for(const x of [-.62,.62])for(let j=0;j<3;j++)k.box(0xb87a3e,[x,.14+j*.24,0],[.07,.18,.8]);
  k.box(0x8b5930,[0,.3,0],[1.2,.5,.8]);
  for(let j=0;j<11;j++)k.ball([orange,0xff9d2e,0xef6f1c][j%3],[-.42+(j%4)*.28,.72+(j>7?.2:0),-.26+floor(j/4)%3*.26],.32,undefined,{seg:10,rows:8});
  k.ball(leaf,[.2,1.02,.1],[.32,.05,.16],[0,.5,.2]);
 },
 parasol(k){
  k.rod(cream,[0,1.5,0],[.06,3]);
  sectors(k,[[1.95,2.55],[1.35,2.98],[.6,3.26],[0,3.34]],8,[0,0,0],undefined,[terra,cream]);
  k.ball(terra,[0,3.4,0],.2);
  k.rod(cream,[0,.98,0],[.78,.09],undefined,{seg:20});k.rod(ink,[0,.05,0],[.42,.1]);
  for(const x of [-1.15,1.15]){k.rod(teal,[x,.56,.2],[.3,.12]);for(let j=0;j<3;j++)k.rod(ink,[x+.17*cos(j*2.1),.27,.2+.17*sin(j*2.1)],[.03,.54],undefined,{seg:5})}
  k.rod(0xffb02e,[.25,1.17,.15],[.08,.28,.11]);k.ball(orange,[-.25,1.13,.1],.22);
 },
 agave(k){for(let j=0;j<13;j++)blade(k,j%3?0x3f8f7a:0x6db394,[0,.02,0],1.15+(j%3)*.28,.15,.3+(j%4)*.24,j*2.4)},
 pot(k){
  k.lathe(0xc9572f,[0,0,0],[[0,0],[.34,0],[.52,.5],[.56,.66],[.62,.68],[.62,.84],[.5,.84],[.46,.7]]);
  k.ball(leaf,[0,1.08,0],[1.15,.8,1.1]);k.ball(0x45935a,[.32,1.3,.2],[.7,.6,.7]);
  for(let j=0;j<12;j++){const a=j*2.4,y=1.05+(j%4)*.17;k.ball(j%3?0xf2557e:0xffd2dc,[cos(a)*.52,y,sin(a)*.52],.23,undefined,{seg:7,rows:5})}
 },
 amphora(k){
  k.lathe(0xdd7a43,[0,0,0],[[0,0],[.2,0],[.3,.14],[.62,.72],[.6,1.15],[.24,1.56],[.2,1.8],[.32,1.9]]);
  k.lathe(cream,[0,0,0],[[.625,.76],[.63,.9]]);k.lathe(teal,[0,0,0],[[.625,.94],[.61,1.06]]);
  for(const s of [-1,1])k.ring(0xc9622f,[s*.34,1.52,0],[.21,.05],[0,0,0]);
 },
 boat(k){
  const hull=[[.04,-2],[.42,-1.55],[.7,-.8],[.78,0],[.7,.8],[.42,1.55],[.04,2]];
  k.lathe(0x177db3,[0,.78,0],hull,[0,0,PI/2],{seg:12,from:PI,arc:PI});
  k.lathe(cream,[0,.8,0],hull.map(([r,y])=>[r*1.03,y*1.01]),[0,0,PI/2],{seg:2,from:PI,arc:.24});
  k.lathe(cream,[0,.8,0],hull.map(([r,y])=>[r*1.03,y*1.01]),[0,0,PI/2],{seg:2,from:PI*2-.24,arc:.24});
  for(const x of [-.8,.2,1])k.box(0xb87a3e,[x,.72,0],[.26,.07,1.32]);
  k.rod(0x8b5930,[-.25,2,0],[.06,2.6]);for(const [c,a,b] of [[cream,-.78,-.34],[terra,-.34,-.02],[cream,-.02,.74]])k.lathe(c,[.36,2.2,-1.02],[[1.12,a],[1.12,b]],undefined,{seg:8,from:-.54,arc:1.12});for(const y of [1.41,2.95])k.rod(0x8b5930,[.36,y,-.02],[.035,1.36],[0,0,PI/2],{seg:6});
  k.rod(0xc98a4b,[.3,.86,.55],[.035,2.6],[0,.12,PI/2],{seg:6});
  for(const x of [-1.1,1.1])k.box(0x8b5930,[x,.12,0],[.2,.26,1.3]);
 },
 barrel(k){k.lathe(0xb06b35,[0,0,0],[[0,0],[.42,0],[.55,.55],[.42,1.1],[0,1.1]]);for(const y of [.2,.88])k.ring(ink,[0,y,0],[.49,.04],[PI/2,0,0]);k.rod(cream,[0,1.12,0],[.34,.04])},
 rocks(k){
  k.stone(0xd6a06b,[0,.5,0],[1.9,1.5,1.5],[.2,.4,0]);k.stone(0xc48757,[1,.3,.4],[1.1,.8,1],[.5,.2,.3]);k.stone(0xe6b982,[-.95,.26,.5],[.9,.7,.8],[.1,1,.4]);
  for(let j=0;j<6;j++)blade(k,j%2?0x6f9d4a:leaf,[.5-j*.28,-.1,.85],.72+(j%3)*.14,.06,.25+(j%2)*.2,j*1.7);
 },
 boards(k){
  [[terra,cream],[teal,0xffcf34],[cream,terra]].forEach(([a,b],j)=>{const x=-.8+j*.8,z=j%2*.2;k.ball(a,[x,1.35,z],[.66,2.9,.13],[-.12,0,(j-1)*.1],{seg:16});k.box(b,[x,1.35,z+.05],[.09,2.2,.06],[-.12,0,(j-1)*.1],{cut:.02})});
  k.box(0xb87a3e,[0,.9,-.16],[2.6,.12,.1]);for(const x of [-1.2,1.2])k.box(0x8b5930,[x,.45,-.2],[.12,.95,.12]);
 },
 beachball(k){sectors(k,Array.from({length:9},(_,j)=>[.5*sin(j*PI/8),.5-.5*cos(j*PI/8)]),6,[0,0,0],[0,0,.3],[terra,cream,0xffcf34,cream,teal,cream])},
};
export {cats};
const {roux,noir}=cats;
// Shapes the view repeats by the dozen: a yacht and its two sails, the
// lighthouse of the bay, one leg of the finish gantry, the foot of a guard rail.
const shore={
 yacht(k){
  const rows=[[.03,-2.75],[.42,-2.1],[.78,-1.1],[.9,0],[.86,1.1],[.7,2.1],[.55,2.55]];
  k.lathe(cream,[0,.62,0],[...rows,[0,2.56]],[-PI/2,0,0],{seg:9,from:-PI/2,arc:PI});
  k.lathe(terra,[0,.6,0],rows.map(([r,y])=>[r*1.012,y]),[-PI/2,0,0],{seg:2,from:PI/2-.3,arc:.22});k.lathe(terra,[0,.6,0],rows.map(([r,y])=>[r*1.012,y]),[-PI/2,0,0],{seg:2,from:-PI/2+.08,arc:.22});
  k.box(0xc98a4b,[0,.6,.35],[1.42,.06,3.6],undefined,{cut:0});k.box(cream,[0,.78,-.5],[.86,.4,1.5],undefined,{cut:.12});
  k.rod(0x6b4a3a,[0,3.6,0],[.055,6,.035],undefined,{seg:6});k.rod(0x6b4a3a,[0,1.2,1.2],[.04,2.4],[PI/2,0,0],{seg:6});
 },
 beacon(k){
  // Courses of colour on one tapered shaft, a door towards the road, windows up the stair.
  const at=y=>3-.95*(y/15.4);
  k.lathe(0xe9c9a0,[0,-.6,0],[[4.4,0],[4.2,1.6],[3.3,1.9]],undefined,{seg:20});
  for(let j=0;j<5;j++)k.lathe(j%2?0xf66138:cream,[0,1.2+j*3,0],[[at(j*3),0],[at(j*3+3),3]],undefined,{seg:20});
  k.box(cream,[-3.02,2.35,0],[.3,2.5,1.5],undefined,{cut:.08});k.box(teal,[-3.16,2.2,0],[.2,2.1,1.06],undefined,{cut:.05});k.box(cream,[-3.5,1.2,0],[.9,.3,1.9]);
  for(const [y,a] of [[6.6,PI],[9.7,PI*.8],[12.8,PI*1.15]]){const q=at(y-1.2)+.02;k.box(cream,[cos(a)*q,y,-sin(a)*q],[.2,1.35,.95],[0,a,0],{cut:.06});k.box(0x1d5563,[cos(a)*(q+.09),y,-sin(a)*(q+.09)],[.08,1,.62],[0,a,0],{cut:0})}
  k.lathe(ink,[0,15.9,0],[[2.02,0],[2.7,.34],[2.7,.6],[0,.62]],undefined,{seg:20});
  k.ring(ink,[0,17.35,0],[2.55,.06],[PI/2,0,0],{seg:20});for(let j=0;j<12;j++)k.rod(ink,[2.55*cos(j*PI/6),16.9,2.55*sin(j*PI/6)],[.045,.95],undefined,{seg:5});
  k.lathe(0xffd24a,[0,16.5,0],[[1.45,0],[1.45,1.9]],undefined,{seg:14});for(let j=0;j<7;j++)k.rod(ink,[1.5*cos(j*PI*2/7),17.45,1.5*sin(j*PI*2/7)],[.06,1.9],undefined,{seg:5});
  k.lathe(terra,[0,18.35,0],[[2.05,0],[2.05,.18],[1.5,.95],[.7,1.6],[0,1.85]],undefined,{seg:20});k.ball(0xffc833,[0,20.4,0],.5);
 },
 gantry(k){
  k.box(0x55627c,[0,.22,0],[1.3,.5,1.4],undefined,{cut:.1});k.box(0xffcf34,[0,.52,0],[1,.12,1.1],undefined,{cut:.04});
  k.box(0x183648,[0,3.5,0],[.58,6.2,.62],undefined,{cut:.1});for(const y of [1.6,3,4.4])k.box(0xfff7db,[0,y,0],[.62,.34,.66],undefined,{cut:.05});
  k.box(0x55627c,[0,6.1,0],[.86,.3,.92],undefined,{cut:.07});k.box(0x183648,[0,7,0],[.74,1.62,.74],undefined,{cut:.1});k.box(0xffcf34,[0,7.9,0],[.9,.16,.9],undefined,{cut:.05});k.ball(0xfff7db,[0,8.16,0],.42);
 },
 stake(k){k.box(cream,[0,.56,0],[.26,1.14,.26],undefined,{cut:.05});k.box(0x203e52,[0,1.15,0],[.36,.22,.36],undefined,{cut:.07});k.box(0x203e52,[0,.06,0],[.42,.14,.42],undefined,{cut:.04})},
};
// Two sheets of canvas, bellied by the wind.
function canvas(T){
 const pos=[],idx=[],sheet=(low,high,fore,aft)=>{const o=pos.length/3,n=5;for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const u=i/n,v=j/n,a=fore(u),b=aft(u);pos.push(.42*sin(PI*Math.min(1,v*1.05))*(1-.65*u),low+(high-low)*u,a+(b-a)*v)}
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const p=o+i*(n+1)+j,q=p+n+1;idx.push(p,q,p+1,q,q+1,p+1)}};
 sheet(1.35,6.4,()=>.07,u=>.07+2.25*(1-u)**.9);sheet(1.15,5.7,u=>-2.55*(1-u)-.09,u=>-.4*(1-u)-.09);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function landmarks(T){
 const model=modeller(T);return {...Object.fromEntries(Object.entries(shore).map(([n,draw])=>[n,model(draw).solid])),sail:canvas(T)};
}
const ice=0xeaf4ff,wood=0x8a5236;
const snow={
 logs(k){
  [[-.62,.3],[0,.3],[.62,.3],[-.31,.83],[.31,.83],[0,1.36]].forEach(([x,y],j)=>{k.rod([wood,0x74432e][j%2],[x,y,0],[.3,2.3],[PI/2,0,0],{seg:10});k.rod(0xf0c98d,[x,y,0],[.235,2.34],[PI/2,0,0],{seg:10});k.rod(0xc98c52,[x,y,0],[.09,2.36],[PI/2,0,0],{seg:8})});
  k.ball(ice,[0,1.7,0],[.7,.26,2.1]);k.ball(ice,[-.6,1.14,0],[.5,.2,1.9]);k.ball(ice,[.62,1.12,-.1],[.5,.2,1.7]);
 },
 drift(k){k.ball(0xf4f8ff,[0,.05,0],[2.8,1.1,1.8]);k.ball(0xe7effc,[1.2,.02,.4],[1.6,.7,1.2]);k.ball(0xfbfcff,[-1,.02,.5],[1.4,.6,1.1])},
 snowman(k){
  k.ball(0xf8fbff,[0,.62,0],1.45,undefined,{seg:18,rows:14});k.ball(0xf8fbff,[0,1.62,0],1.05,undefined,{seg:18,rows:14});k.ball(0xffffff,[0,2.36,0],.76,undefined,{seg:18,rows:14});
  k.ring(0xd9402f,[0,2.04,0],[.36,.1],[PI/2,0,0]);k.box(0xd9402f,[.2,1.72,.46],[.2,.6,.09],[.1,0,-.15]);
  k.rod(orange,[0,2.36,.56],[.08,.46,.01],[PI/2,0,0],{seg:7});
  for(const x of [-.14,.14])k.ball(0x1f2b3c,[x,2.48,.33],.1);for(let j=0;j<3;j++)k.ball(0x1f2b3c,[0,1.4+j*.22,.5+(j===1?.02:0)],.1);
  k.rod(0x24506b,[0,2.72,0],[.5,.07],undefined,{seg:18});k.rod(0x24506b,[0,2.98,0],[.32,.5]);k.rod(0xffcf34,[0,2.8,0],[.335,.1]);
  blade(k,wood,[-.45,1.7,0],.95,.045,.95,0);blade(k,wood,[.45,1.7,0],.95,.045,.7,PI);
 },
 sled(k){
  for(let j=0;j<4;j++)k.box(0xd9402f,[-.33+j*.22,.44,0],[.19,.07,1.7]);
  for(const x of [-.36,.36]){k.box(0xe3ae67,[x,.07,.05],[.08,.08,1.8]);k.ring(0xe3ae67,[x,.29,.94],[.22,.045],[0,PI/2,0],{arc:PI*1.1});for(const z of [-.55,.45])k.box(0xe3ae67,[x,.25,z],[.07,.34,.07])}
  k.box(teal,[0,.72,-.3],[.6,.46,.6]);k.box(cream,[0,.72,-.3],[.62,.48,.12]);
 },
 skis(k){[[0xffcf34,-.5],[0xffcf34,-.28],[teal,.3],[teal,.52]].forEach(([c,x],j)=>{k.box(c,[x,1.1,0],[.15,2.3,.06],[-.08,0,(j%2?-.05:.05)],{cut:.03});k.box(cream,[x,1.45,.03],[.155,.3,.06],[-.08,0,(j%2?-.05:.05)],{cut:.02})});for(const x of [-.05,.1])k.rod(ink,[x,.75,.1],[.025,1.5],[0,0,x-.02],{seg:5});k.ball(0xf4f8ff,[0,.02,.05],[1.6,.42,.9])},
 gifts(k){[[0xd9402f,cream,[-.55,.5,0],1],[teal,0xffcf34,[.55,.38,.2],.76],[0xffcf34,0xd9402f,[-.35,1.27,0],.55],[0x5b4a9c,cream,[.1,.25,.85],.5]].forEach(([a,b,[x,y,z],s])=>{k.box(a,[x,y,z],[s,s,s]);k.box(b,[x,y,z],[s*.2,s*1.03,s*1.03]);k.box(b,[x,y,z],[s*1.03,s*1.03,s*.2]);for(const q of [-1,1])k.ball(b,[x+q*s*.16,y+s*.57,z],[s*.32,s*.16,s*.16],[0,0,q*.5])})},
 lantern(k){k.box(wood,[0,1.2,0],[.2,2.4,.2]);k.box(wood,[.35,2.3,0],[.9,.14,.14]);k.box(ink,[.65,2.05,0],[.52,.1,.52]);k.box(ink,[.65,1.38,0],[.46,.08,.46]);k.box(0xffc24d,[.65,1.71,0],[.36,.56,.36],undefined,{glow:true});for(const x of [-.2,.2])for(const z of [-.2,.2])k.box(ink,[.65+x,1.71,z],[.05,.6,.05]);k.ball(ice,[.65,2.14,0],[.6,.2,.6]);k.ball(ice,[0,.02,0],[1.1,.4,1.1])},
 // Ice pushed up through the snow: faceted shafts, a paler heart, drifts at the foot.
 icerock(k){for(const [x,z,r,h,a,b,col] of [[0,0,.5,2.5,.05,-.06,0x9fd0f4],[.72,.1,.36,1.7,.08,-.34,0xb9e2fb],[-.7,.12,.4,1.45,.06,.32,0x86bdea],[.28,.52,.27,1.05,.42,-.16,0xc9ecff],[-.3,.5,.24,.9,.4,.2,0xa8d9f8]]){
   k.rod(col,[x-b*h*.36,h*.36,z+a*h*.36],[r*.8,h*.72,r],[a,0,b],{seg:6,flat:true});k.rod(0xe6f7ff,[x-b*h*.84,h*.84,z+a*h*.84],[r,h*.25,.05],[a,0,b],{seg:6,flat:true})}
  k.ball(0xf4f8ff,[0,.05,.1],[3,.62,1.9]);k.ball(0xe7effc,[1.1,.05,.55],[1.3,.5,1]);k.ball(0xfbfcff,[-1,.05,.5],[1.2,.46,1])},
 tent(k){
  for(const s of [-1,1])k.box(s<0?0xf0662f:0xe0532a,[s*.78,1.02,0],[.09,2.55,2.9],[0,0,s*.66]);
  k.box(0x5d2a2a,[0,.72,-1.2],[2,1.4,.06]);for(const s of [-1,1])k.box(cream,[s*.8,.98,1.44],[.12,2.5,.1],[0,0,s*.66]);
  k.rod(wood,[0,1.1,1.42],[.05,2.2]);k.box(0xffd27a,[0,.6,-.9],[1.2,.9,.05],undefined,{glow:true});
  k.ball(ice,[0,2.06,0],[.55,.2,2.8]);k.ball(0xf4f8ff,[-1.7,.05,.2],[1,.5,2.6]);k.ball(0xf4f8ff,[1.7,.05,-.1],[1,.5,2.4]);
 },
 fire(k){for(let j=0;j<8;j++)k.stone(0x7d8497,[.6*cos(j*.785),.12,.6*sin(j*.785)],[.36,.3,.34],[j,j*2,0]);for(let j=0;j<3;j++)k.rod(wood,[0,.2,0],[.08,1.1],[0,j*1.05,PI/2],{seg:6});blade(k,0xff7a1f,[0,.2,0],1.05,.3,.05,0,{glow:true});blade(k,0xffc93c,[.1,.2,.12],.75,.2,.12,2,{glow:true});blade(k,0xff9d2e,[-.17,.2,.05],.7,.19,.25,0,{glow:true})},
};
const steel=0x243052;
const night={
 vending(k){
  k.box(0x1fa5a0,[0,1.3,0],[1.5,2.6,1.05],undefined,{cut:.1});k.box(0x10233f,[-.16,1.55,.5],[1,1.6,.1]);k.box(0xd8fbff,[-.16,2.46,.54],[1.02,.24,.05],undefined,{glow:true});
  for(let r=0;r<3;r++)for(let j=0;j<4;j++)k.rod([0xffd23f,0xff5694,0x5ff0e4,0xff8a3d][(j+r)%4],[-.53+j*.25,1.02+r*.44,.58],[.085,.29],undefined,{seg:8,glow:true});
  for(let r=0;r<3;r++)k.box(0xbfd4f0,[-.16,.84+r*.44,.57],[1,.04,.18],undefined,{cut:.01});
  k.box(0xff5694,[.56,1.5,.54],[.14,.9,.05],undefined,{glow:true});k.box(0x0b1730,[-.1,.38,.52],[.9,.28,.08]);
 },
 sign(k){
  k.box(steel,[0,1.6,0],[.2,3.2,.2]);k.box(0x10182f,[0,3.3,0],[1.9,1.9,.32],undefined,{cut:.12});
  k.ring(0xff5694,[0,3.3,.2],[.66,.06],undefined,{glow:true,seg:26});k.ring(0x3ce9dc,[0,3.3,.2],[.45,.045],undefined,{glow:true,seg:22});
  blade(k,0xffd23f,[-.22,3.06,.22],.5,.09,-.8,0,{glow:true});k.box(0x7a1fa2,[0,.14,0],[.9,.28,.7]);
 },
 palm(k){
  let p=[0,0,0];for(let j=0;j<7;j++){const h=.72;k.rod(j%2?0x2b3a68:0x222d54,[p[0]+.06,p[1]+h/2,0],[.2-.012*j,h+.06,.15-.01*j],[0,0,-.06-j*.018]);k.ring(0xff5694,[p[0]+.02,p[1]+.04,0],[.2-.012*j,.025],[PI/2,0,0],{glow:true,seg:12});p=[p[0]+.05+j*.02,p[1]+h,0]}
  for(let j=0;j<9;j++){const a=j*PI*2/9,mid=blade(k,0x149b9e,p,1.25,.15,1.02,a);blade(k,0x0f7f8d,mid,1.15,.13,1.95,a);const m2=blade(k,0x35f0e0,[p[0],p[1]+.09,p[2]],1.25,.04,1.02,a,{glow:true});blade(k,0x35f0e0,m2,1.15,.035,1.95,a,{glow:true})}
  for(let j=0;j<3;j++)k.ball(0xffb02e,[p[0]+.2*cos(j*2.1),p[1]-.16,.2*sin(j*2.1)],.26,undefined,{glow:true});
 },
 container(k){
  k.box(0x7a2f9c,[0,1.25,0],[5,2.4,2.2]);for(let j=0;j<13;j++)k.box(0x8f3fb3,[-2.28+j*.38,1.25,1.12],[.16,2.1,.1],undefined,{cut:.03});
  for(const x of [-2.45,2.45])k.box(0xffb700,[x,1.25,1.08],[.18,2.5,.2]);for(const y of [.08,2.42])k.box(0xffb700,[0,y,1.08],[5,.16,.2]);
  k.box(0x3ce9dc,[0,2.62,.9],[4.6,.07,.07],undefined,{glow:true});
 },
 barrier(k){k.box(0x18213d,[0,.1,0],[2,.2,.62]);k.box(0xffd23f,[0,.55,0],[1.9,.75,.3]);for(let j=0;j<5;j++)k.box(0x18213d,[-.76+j*.38,.55,.13],[.16,.8,.07],[0,0,-.5],{cut:.02});for(const x of [-.8,.8])k.ball(0xff7a3d,[x,1.05,0],.24,undefined,{glow:true})},
 scooter(k){
  for(const x of [-.62,.7]){k.ring(0x121a30,[x,.3,0],[.24,.1],undefined);k.rod(0xb8c6e4,[x,.3,0],[.13,.18],[PI/2,0,0])}
  k.box(0xff5694,[-.45,.72,0],[.95,.5,.46],undefined,{cut:.16});k.box(0x241d3d,[-.42,1.03,0],[.85,.14,.42],undefined,{cut:.06});k.box(0xff5694,[.12,.42,0],[.7,.12,.44]);
  k.box(0xff7bab,[.52,.82,0],[.16,.86,.5],[0,0,.24]);k.rod(ink,[.42,1.36,0],[.04,.6],[0,0,.24]);k.rod(ink,[.36,1.6,0],[.035,.8],[PI/2,0,0]);k.ball(0xfff2b8,[.55,1.42,0],.25,undefined,{glow:true});k.ball(0xff3d4f,[-.94,.82,0],.16,undefined,{glow:true});
 },
 lamp(k){k.rod(steel,[0,1.9,0],[.1,3.8,.07]);k.rod(steel,[0,.12,0],[.32,.24]);k.box(steel,[.4,3.7,0],[1,.09,.09]);k.ball(0xff4b4b,[.78,3.16,0],[.7,.82,.7],undefined,{glow:true});for(const y of [2.76,3.56])k.rod(0xffc24d,[.78,y,0],[.22,.1]);k.rod(0xffc24d,[.78,2.55,0],[.03,.34],undefined,{seg:5})},
 cases(k){k.box(0x2d6fb4,[-.45,.45,0],[.95,.9,.9]);k.box(0xe0673e,[.55,.38,.1],[.8,.76,.8]);k.box(0x2fa58f,[-.2,1.25,0],[.8,.7,.75]);for(const [x,y,z,w] of [[-.45,.45,.46,.95],[.55,.38,.51,.8],[-.2,1.25,.38,.8]])k.box(0xf4e9d0,[x,y,z],[w*.55,.2,.03],undefined,{cut:.01})},
};
// Structures the road runs under. Their face looks at the arriving kart.
const spans={
 arch(k){
  for(const x of [-9.4,9.4]){
   k.box(terra,[x,.35,0],[2,.7,1.8]);k.box(cream,[x,3.2,0],[1.35,5.2,1.25],undefined,{cut:.12});
   for(let j=0;j<5;j++){k.box(j%2?0xffcf34:teal,[x,1.3+j*.85,.62],[.8,.42,.09],undefined,{cut:.04});k.box(j%2?0xffcf34:teal,[x-Math.sign(x)*.67,1.3+j*.85,0],[.09,.42,.75],undefined,{cut:.04})}
   k.box(terra,[x,5.95,0],[1.8,.34,1.65]);
   k.rod(cream,[x-Math.sign(x)*1.42,5.3,0],[.2,2.3],[0,0,Math.sign(x)*.74]);
   // The vine hugs the pillar: overlapping leaves, blossom in clusters on top of them.
   for(let j=0;j<15;j++){const y=6.05-j*.2,q=.62*sin(j*2.3)*(1-j*.02),s=.95-j*.028;k.ball([leaf,0x45935a,0x2f8a58][j%3],[x+q,y,.68],[s,s*.78,.42],[0,0,sin(j*3.7)*.5],{seg:10,rows:7});
    if(j%5!==4)for(let i=0;i<2;i++)k.ball([0xf2557e,0xffd2dc,0xe23f70][(j+i)%3],[x+q+(i-.5)*.36+.1*sin(j*5),y+.12*cos(j*3+i*2),.9],[.27,.23,.17],undefined,{seg:8,rows:5})}
  }
  k.box(cream,[0,6.65,0],[20.4,1.15,1.1],undefined,{cut:.12});
  for(let j=0;j<27;j++)k.rod(j%2?terra:0xe8683f,[-10+j*.77,7.38,0],[.4,1.5],[PI/2,0,0],{seg:9});
  // Citrus boughs under the beam, thick at the pillars and thin towards the board.
  for(const e of [-1,1])for(let j=0;j<11;j++){const x=e*(9-j*.41),s=.98-j*.045;k.ball([leaf,0x45935a,0x2f8a58][j%3],[x,6.2+.14*sin(j*2.1),.6],[s,s*.62,.5],[0,0,sin(j*4.1)*.45],{seg:10,rows:7});if(j%3===1)for(const q of [0,1])k.ball(q?0xffa22e:orange,[x+q*.27-.1,6.03-q*.1+.1*sin(j*2.1),.84],.3,undefined,{seg:12,rows:9})}
 },
 chairlift(k){
  for(const x of [-12.6,12.6]){k.rod(0xd9402f,[x,4.6,0],[.36,9.2,.24]);k.rod(ink,[x,.3,0],[.8,.6]);k.box(ink,[x,9.1,0],[.5,.4,2.5]);for(const z of [-1,1])k.rod(0xffcf34,[x,9.36,z],[.34,.14],[PI/2,0,0]);k.ball(ice,[x,9.4,0],[.6,.24,2.4]);k.ball(0xf4f8ff,[x,.1,0],[3,.9,2.6])}
  for(const z of [-1,1])for(let j=0;j<12;j++){const X=-12.6+j*2.1,f=x=>9.42-1.1*(1-(x/12.6)**2),a=f(X),b=f(X+2.1);k.rod(0x35455e,[X+1.05,(a+b)/2,z],[.035,2.13],[0,0,-PI/2+Math.atan2(b-a,2.1)],{seg:5})}
  [[-7,1,0xf0662f],[-.8,-1,teal],[5.4,1,0xffcf34]].forEach(([x,z,c])=>{const y=8.35-1.1*(0);k.rod(ink,[x,y-.75,z-.42],[.045,1.75],undefined,{seg:5});k.box(c,[x,y-1.6,z],[1.7,.14,.72]);k.box(c,[x,y-1.15,z-.4],[1.7,.8,.12]);
   for(const q of [-.42,.42]){k.box(q<0?0x3b6fb0:0xd9402f,[x+q,y-1.18,z-.02],[.5,.66,.42],undefined,{cut:.1});k.ball(0xf5c49b,[x+q,y-.68,z],.4);k.ball(q<0?0xffcf34:0xf4f8ff,[x+q,y-.55,z-.02],[.46,.34,.46]);k.box(0x24334e,[x+q,y-1.7,z+.42],[.34,.5,.2])}});
 },
 garland(k){
  for(const x of [-9.6,9.6]){k.rod(0x2b3a68,[x,3.6,0],[.17,7.2,.12]);k.rod(0x18213d,[x,.2,0],[.45,.4]);k.ball(0xffc24d,[x,7.3,0],.36,undefined,{glow:true})}
  const f=x=>7.1-1.35*(1-(x/9.6)**2);
  for(let j=0;j<12;j++){const X=-9.6+j*1.6;k.rod(0x18213d,[X+.8,(f(X)+f(X+1.6))/2,0],[.035,1.63],[0,0,-PI/2+Math.atan2(f(X+1.6)-f(X),1.6)],{seg:5})}
  for(let j=0;j<11;j++){const x=-8+j*1.6,y=f(x)-.62,c=j%3===1?0xffc24d:0xff4b4b;k.ball(c,[x,y,0],[.74,.8,.74],undefined,{glow:true});for(const q of [-.4,.4])k.rod(0x3a1d3f,[x,y+q,0],[.2,.1]);k.rod(0xffc24d,[x,y-.62,0],[.03,.3],undefined,{seg:5,glow:true})}
 },
};
// Each scene: [prop, metres along the road, distance from the centre, scale, extra turn].
const sets={
 1:{props:coast,scenes:[
  [['kiosk',0,12.1,1.28],['crate',-3.6,9.9,1,.4],['crate',-4.9,10.9,.9,-.3],['pot',3.3,10.1,1],['agave',5,11.4,1.1]],
  [['amphora',0,11.3,2.1],['pot',-2.6,10.4,1.3],['roux',1.9,9.9,1.05,.5],['agave',2.2,10.8,1.3],['rocks',4.6,11.2,1.1],['pot',-3.8,11.6,.9]],
  [['boat',0,11.4,1.3,.5],['barrel',-3.4,10.1,1],['barrel',-4.5,11,.9],['crate',3.4,10,1,.6],['rocks',5.6,11.4,.9]],
  [['parasol',0,11.4,1.35],['boards',4.4,11.2,1.05],['beachball',-2.7,9.9,1.15],['agave',-4.6,11.2,1.1]]]},
 2:{props:snow,scenes:[
  [['tent',0,12.7,1.4],['fire',-3.6,10.7,1],['logs',3.7,10.9,.95],['skis',-5.6,11.7,1.1]],
  [['snowman',0,11.4,1.75],['gifts',-2.6,10.3,1],['drift',2.8,10.9,1],['lantern',4.6,10.2,1.05]],
  [['icerock',0,11.8,1.7],['noir',-3.4,10.1,1.05,.4],['drift',-4.8,10.9,1.1],['sled',3.1,10.3,1.1,.5],['skis',5,11.2,1]]]},
 3:{props:night,scenes:[
  [['vending',0,11.2,1.35],['vending',-2.5,11.4,1.35,.08],['sign',2.6,11.2,1.05],['cases',-4.3,10.5,1]],
  [['palm',0,11.2,1.4],['palm',-5.6,11.8,.95,1],['lamp',3.4,10.3,1.1],['barrier',-2.8,10,1]],
  [['container',0,12.2,1],['cases',4.4,10.8,1.1],['barrier',-4.3,10.2,1,.3]],
  [['scooter',0,10.2,1.15,1.2],['scooter',-2.3,10.4,1.15,1.3],['noir',-4.4,10,1.1,.5],['lamp',2.6,10.4,1.15],['palm',5.4,11.6,1.05]]]},
};
export function raceProps(T,scene,{road,course,lap,title,open=()=>true,blocked=()=>false,verges=[]}){
 const {scenes}=sets[course],props={...sets[course].props,roux,noir},model=modeller(T),zones=[];let n0=0;
 const solid=new T.MeshPhongMaterial({vertexColors:true,shininess:34,specular:course===2?0x1a1d22:0x2b2b2b,side:T.DoubleSide}),glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 // Dense scenes, then a real gap: a verge filled evenly reads as wallpaper.
 for(const side of [-1,1])for(let d=side<0?31:42,n=side<0?0:2;d<lap-24;d+=19+chance(d,side)*15)if(open(d,side))zones.push([d,side,n++%scenes.length]);
 const shift=new Map();for(const [d,side,out] of verges){const z=[d,side,n0++%scenes.length];shift.set(z,out);zones.push(z)}
 const spots={},yawed=(p,by)=>p.yaw+by;
 const put=(name,p,scale,yaw)=>{const key=name+'|'+floor(p.x/90)+','+floor(p.z/90);(spots[key]??=[]).push([p.x,p.y,p.z,scale,yaw])};
 for(const zone of zones){const [d,side,n]=zone;for(const [name,along,x,scale,twist=0] of scenes[n]){
  const s=scale*(.92+chance(d,along)*.2);
  put(name,road(d+along,side*(x+(shift.get(zone)||0)+chance(along,d)*.35)),s,yawed(road(d+along,0),-side*(.62+twist)));
 }}
 const built={},dummy=new T.Object3D(),shade=new T.Color();
 for(const [key,list] of Object.entries(spots)){
  const name=key.split('|')[0],parts=built[name]??=model(props[name]);
  for(const [geo,mat] of [[parts.solid,solid],[parts.glow,glow]]){
   if(!geo)continue;
   const mesh=new T.InstancedMesh(geo,mat,list.length);
   list.forEach(([x,y,z,s,yaw],i)=>{dummy.position.set(x,y-.04,z);dummy.rotation.set(0,yaw,0);dummy.scale.setScalar(s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,shade.setScalar(mat===glow?1:.93+chance(x,z)*.1))});
   mesh.castShadow=mesh.receiveShadow=mat===solid;mesh.computeBoundingSphere();scene.add(mesh);
  }
 }
 const [span,stops,lift]={1:['arch',[180,540],1],2:['chairlift',[250,480],0],3:['garland',[215,500],0]}[course];
 const parts=model(spans[span]);
 for(let d of stops){
  while(blocked(d))d+=12;
  const p=road(d),group=new T.Group();group.position.set(p.x,p.y,p.z);group.rotation.y=p.yaw;
  if(parts.solid){const m=new T.Mesh(parts.solid,solid);m.castShadow=m.receiveShadow=true;group.add(m)}
  if(parts.glow)group.add(new T.Mesh(parts.glow,glow));
  if(lift&&title&&globalThis.document){const b=board(T,title,9.4,1.5);b.position.set(0,6.2,.66);group.add(b)}
  scene.add(group);
 }
 // Petals, needles or paper on the verge: the ground stops being a flat fill.
 const litter={1:[0xf2557e,0xffd2dc,0x5d8a3f,0xf58220,0xb87a3e],2:[0x5d7f6c,0x8a5236,0xc9d8ee,0xb4c6e2],3:[0xff5694,0x35eddc,0xffd23f,0x8f5fd6]}[course],bits=new T.InstancedMesh(new T.CircleGeometry(.5,5).rotateX(-PI/2),new T.MeshLambertMaterial(),640);
 for(let i=0;i<640;i++){
  const cluster=floor(i/8),d=chance(cluster,1)*lap+chance(i,2)*5,side=chance(cluster,3)>.5?1:-1,p=road(d,side*(7.9+chance(i,4)*2.6)),s=.1+chance(i,5)*.17;
  dummy.position.set(p.x,p.y+.045,p.z);dummy.rotation.set(0,chance(i,6)*6.3,0);dummy.scale.set(s,1,s*(.45+chance(i,7)*.5));dummy.updateMatrix();
  bits.setMatrixAt(i,dummy.matrix);bits.setColorAt(i,shade.setHex(litter[floor(chance(i,8)*litter.length)]));
 }
 bits.receiveShadow=true;bits.computeBoundingSphere();scene.add(bits);
 return {busy:(d,side,reach=7.5)=>zones.some(z=>z[1]===Math.sign(side)&&abs(z[0]-d)<reach)};
}
