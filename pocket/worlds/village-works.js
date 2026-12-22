// What the building rule puts on the map: fallen branches, loose stones, three
// pages half hidden in the green, scaffolds, and five buildings raised in steps.
import {lots,pages,finds,has} from './village-build.js';
import {growth,join} from './village-flora.js';
import {tiles,ridge} from './village-cottage.js';
const {sin,cos,PI,min,max,hypot}=Math,sides=[-1,1],tau=2*PI;
const white='#fff6de',oak='#c98246',wood='#8c4d33',dark='#6b3a2b',leaf='#3e9c51',lime='#94c744',ink='#392740',stone='#cdbfae',grey='#a99b98',red='#e2453a',blue='#167ca1',gold='#ffbc22',warm='#ffd777';
const wall=(k,n,r,y,h,off=0)=>{for(let i=0;i<n;i++){const a=(i+off)/n*tau;k.box(i%3?stone:grey,[cos(a)*r,y,sin(a)*r],[tau*r/n*.94,h,.34],[0,-a+PI/2,0],{cut:.05})}};
// A low flowering bush; a round roof laid in courses.
const bush=(b,x,y,z,s,flower,i=0)=>{b.crown([[x,y,z,s*.5,s*.42,s*.46],[x+s*.26,y-.05*s,z+s*.08,s*.34,s*.3,s*.32],[x-s*.27,y-.04*s,z+s*.05,s*.34,s*.31,s*.32]],{colors:['#1f5c48','#2f8347','#57a23c','#9ac544'],size:s*.36,count:96,r:R(i),seg:8,rows:5});if(flower)for(let j=0;j<4;j++)b.bloom([x+s*(-.42+j*.28),y+s*(.3+.08*sin(j*4)),z+s*(.34+.06*cos(j*5))],.2,j%2?flower:'#fff4e2',{spin:j,lean:.7})};
const R=i=>{let n=i*7919+13;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)};
const spire=(b,y,h,wide,rows,tint,r)=>{const T=new Array(rows).fill(0),at=f=>wide*(1-f)**1.22+.05;T.forEach((_,q)=>{const i=q,f0=1-i/rows,f1=1-(i+1)/rows,r0=at(f0),r1=at(f1),y0=y+h*f0,y1=y+h*f1,L=hypot(r1-r0,y1-y0),n=max(6,Math.round(tau*r1/.36));
 for(let j=0;j<n;j++){const a=(j+(i%2)*.5)*tau/n,u=[cos(a),0,sin(a)],d=[u[0]*(r1-r0)/L,(y1-y0)/L,u[2]*(r1-r0)/L],m=[-u[0]*d[1],hypot(d[0],d[2]),-u[2]*d[1]];b.tile([u[0]*r0,y0,u[2]*r0],d,[-u[2],0,u[0]],m,L*1.25,tau*r1/n,.06,tint(r()))}})};
// `n` is the step reached: 1 footings, 2 walls, 3 finished.
const plans={
 mill(k,n,b){wall(k,13,1.12,.2,.4);wall(k,13,1.09,.58,.36,.5);k.rod(dark,[0,.1,0],[1,.2]);if(n<2)return;
  k.lathe(white,[0,.6,0],[[1.12,0],[1.06,.5],[.96,1.5],[.86,2.3],[.84,n<3?2.3:2.62]],undefined,{seg:32});for(const y of [1.2,2.2])k.ring(oak,[0,y,0],[1.13-.12*y,.045],[PI/2,0,0]);
  k.box(oak,[0,.98,1.02],[.78,1.5,.16],[-.08,0,0],{cut:.05}).box('#2e7274',[0,.94,1.09],[.6,1.32,.12],[-.08,0,0],{cut:.05}).ball(gold,[.18,.95,1.17],.1).box(oak,[0,2.2,.93],[.56,.56,.14],[-.1,0,0],{cut:.05}).box(warm,[0,2.2,.99],[.4,.4,.1],[-.1,0,0],{glow:1}).box(oak,[0,2.2,1.05],[.05,.42,.05],[-.1,0,0]).box(oak,[0,2.2,1.05],[.42,.05,.05],[-.1,0,0]);
  for(const x of sides)bush(b,x*.82,.2,1.02,.62,x>0?'#ff6f91':gold,x+3);if(n<3)return;
  k.lathe('#8f2c25',[0,3.16,0],[[.86,0],[1.08,.06],[.8,.44],[.4,.98],[.1,1.6],[0,1.7]],undefined,{seg:32});spire(b,3.2,1.75,1.24,9,(q,f)=>['#c93a30','#d9443a','#e2503f','#d23f35'][q*4|0],R(4));k.rod(wood,[0,4.95,0],[.05,.24]).ball(gold,[0,5.1,0],.2).rod(ink,[0,3.42,1.02],[.13,.5],[PI/2,0,0]);k.box(oak,[-.98,.42,.95],[.7,.5,.5],undefined,{cut:.05});for(let i=0;i<3;i++)k.ball('#f3e2b8',[-1.16+i*.18,.72,.95],[.24,.3,.26])},
 well(k,n,b){wall(k,12,.86,.2,.4);if(n<2)return;wall(k,12,.84,.56,.32,.5);k.ring('#e6dccb',[0,.76,0],[.86,.11],[PI/2,0,0]).rod('#1f6f96',[0,.56,0],[.74,.04]).ring('#4fb4d4',[-.1,.585,.1],[.34,.012],[PI/2,0,0]).ring('#7fd0e4',[-.1,.585,.1],[.18,.01],[PI/2,0,0]);for(const x of sides)k.box(oak,[x*.92,1.3,0],[.18,2.2,.2],undefined,{cut:.04});if(n<3)return;
  k.rod(wood,[0,1.72,0],[.1,1.9],[0,0,PI/2]).rod(oak,[1.16,1.72,0],[.05,.3],[0,0,PI/2]).rod(oak,[1.3,1.6,0],[.04,.36]);for(let i=0;i<5;i++)k.ring('#f0ddb0',[-.12+i*.06,1.72,0],[.12,.03],[0,PI/2,0],{seg:12});k.rod('#f0ddb0',[0,1.36,0],[.02,.6],undefined,{seg:6}).rod(oak,[0,.98,0],[.17,.3,.21]).ring(ink,[0,1.04,0],[.2,.025],[PI/2,0,0]);
  for(const x of sides){k.box(wood,[x*.92,2.3,0],[.14,.13,1.7],undefined,{cut:.03});for(const z of sides)k.box(wood,[x*1.16,2.5,z*.44],[.1,.13,1.24],[z*.72,0,0],{cut:.03})}
  const g=b.turned(PI/2);tiles(g,{y:2.98,run:.98,depth:2.5,rows:5,cols:7,r:R(6),pitch:.72,th:.07,colors:(f,q)=>q>.72?'#2f9cc4':q>.36?'#1b86b0':blue});ridge(g,{y:2.98,depth:2.62,color:'#0f6a8e',n:6,size:.11});for(const x of sides)bush(b,x*.98,.2,.9,.62,'#ff6f91',x+5)},
 coop(k,n,b){for(const x of sides)for(const z of sides)k.box(oak,[x*.85,.35,z*.55],[.17,.7,.17]);k.box(wood,[0,.66,0],[2.1,.14,1.5]);if(n<2)return;
  for(let i=0;i<6;i++)k.box(i%2?'#ef9a4a':'#f3aa5e',[0,.84+i*.17,0],[1.9,.165,1.3],undefined,{cut:.03});k.rod(ink,[-.42,1.12,.66],[.27,.06],[PI/2,0,0]).box(ink,[-.42,.92,.67],[.54,.4,.06]).box(white,[.45,1.28,.67],[.56,.5,.07]).box(warm,[.45,1.28,.7],[.42,.36,.06],undefined,{glow:1}).box(white,[.45,1.28,.74],[.05,.4,.04]).box(white,[.45,1.28,.74],[.44,.05,.04]);if(n<3)return;
  for(const z of sides)k.box('#f3aa5e',[0,1.98,z*.62],[1.35,.32,.06],undefined,{cut:.02}).box(wood,[0,1.84,z*.67],[2,.1,.08],undefined,{cut:.02});for(const x of sides)k.box('#8f2c25',[x*.58,2.06,0],[1.4,.08,1.66],[0,0,-x*.62],{cut:.02});tiles(b,{y:2.5,run:1.18,depth:1.76,rows:5,cols:5,r:R(8),pitch:.62,th:.07,colors:(f,q)=>q>.7?'#ee6a55':q>.35?red:'#cf3a30'});ridge(b,{y:2.5,depth:1.9,color:'#b93327',n:5,size:.11});k.box(wood,[-.42,.4,1.24],[.44,.07,1.3],[.52,0,0]);for(let i=0;i<5;i++)k.box(oak,[-.42,.65-i*.13,.8+i*.23],[.42,.05,.06],[.52,0,0]);k.box(oak,[1.2,.9,.1],[.5,.4,.9]).ball('#f3dca0',[1.2,1.12,.1],[.4,.14,.7]);for(const z of sides)k.ball(white,[1.2,1.2,.1+z*.18],[.17,.2,.17]);
  for(const [x,z,s,col] of [[-1.15,1.25,1,white],[.75,1.3,.85,'#e98a3c']])k.ball(col,[x,.3*s,z],[.4*s,.38*s,.54*s]).ball(col,[x,.58*s,z+.2*s],.28*s).ball(red,[x,.76*s,z+.2*s],[.08*s,.14*s,.2*s]).ball(gold,[x,.56*s,z+.37*s],[.09*s,.07*s,.14*s]).ball(col,[x,.44*s,z-.28*s],[.2*s,.32*s,.16*s])},
 bandstand(k,n){k.rod('#d9cbb4',[0,.12,0],[1.62,.24],undefined,{seg:32}).rod('#efe3cc',[0,.32,0],[1.44,.18],undefined,{seg:32}).box('#efe3cc',[0,.12,1.66],[.9,.2,.4]);if(n<2)return;
  k.rod('#d98d4e',[0,.43,0],[1.36,.05],undefined,{seg:32});for(let i=0;i<8;i++){const a=(i+.5)/8*tau,x=cos(a)*1.26,z=sin(a)*1.26;k.rod(white,[x,1.36,z],[.07,1.8]).ball(gold,[x,2.24,z],.17).rod(white,[x,.5,z],[.12,.14]);}
  for(let i=0;i<8;i++){if(i===1)continue;const a=(i+1)/8*tau;k.box(white,[cos(a)*1.17,.9,sin(a)*1.17],[.92,.07,.07],[0,-a+PI/2,0]);for(let j=-1;j<=1;j++)k.box(white,[cos(a)*1.17-sin(a)*j*.26,.66,sin(a)*1.17+cos(a)*j*.26],[.05,.44,.05])}if(n<3)return;
  const roof=[[1.62,0],[1.6,.1],[1.1,.42],[.52,.8],[.2,1.18],[0,1.24]];for(let i=0;i<16;i++)k.lathe(i%2?white:red,[0,2.3,0],roof,undefined,{from:i/16*tau,arc:tau/16+.004,seg:3});k.ring(gold,[0,2.34,0],[1.6,.06],[PI/2,0,0]).ball(gold,[0,3.66,0],.24);for(let i=0;i<16;i++){const a=i/16*tau;k.ball(i%2?'#fff0b0':'#ffb84a',[cos(a)*1.56,2.18,sin(a)*1.56],.15,undefined,{glow:1})}
  k.rod(blue,[-.4,.68,.1],[.3,.42]).rod(white,[-.4,.9,.1],[.28,.04]).ring(gold,[-.4,.86,.1],[.3,.03],[PI/2,0,0]).box(wood,[.5,.7,-.1],[.5,.5,.4]).rod(gold,[.5,1.2,.05],[.05,.4],[.4,0,0]).lathe(gold,[.5,1.32,.14],[[.05,0],[.12,.16],[.34,.4]],[.9,0,0])},
 cabin(k,n,b){k.rod(wood,[0,1,-.1],[.42,2,.34]);for(let i=0;i<6;i++){const a=i*tau/6+.4;k.tube(wood,[0,0,0],[[cos(a)*.22,.55,sin(a)*.22-.1],[cos(a)*.46,.16,sin(a)*.42-.1],[cos(a)*.85,-.05,sin(a)*.72-.1]],.13,undefined,{seg:7,long:6})};if(n<2)return;
  k.rod(oak,[0,1.5,.1],[1.42,.14],undefined,{seg:28});for(const x of sides)k.box(wood,[x*.55,1.12,.1],[.12,1,.14],[0,0,-x*.7]);for(let i=0;i<5;i++)k.box(i%2?'#d08c4d':oak,[0,1.68+i*.19,-.08],[1.5,.185,1.1],undefined,{cut:.03});k.box('#2e7274',[-.32,1.98,.5],[.42,.76,.07]).box(white,[.36,2.12,.5],[.5,.44,.06]).box(warm,[.36,2.12,.53],[.38,.32,.05],undefined,{glow:1}).box(white,[.36,2.12,.56],[.04,.34,.04]);if(n<3)return;
  k.box('#d08c4d',[0,2.72,-.08],[1,.2,1.06],undefined,{cut:.02});tiles(b,{y:3.1,z:-.05,run:1,depth:1.54,rows:4,cols:4,r:R(7),pitch:.64,th:.07,colors:(f,q)=>q>.66?'#69c074':q>.33?'#4fae5d':leaf});ridge(b,{y:3.1,z:-.05,depth:1.64,color:'#2f8a50',n:5,size:.1});for(const x of sides)k.box(oak,[x*.27,.72,1.32],[.07,1.72,.07],[.24,0,0]);for(let i=0;i<6;i++)k.box(oak,[0,.16+i*.24,1.49-i*.06],[.5,.06,.07]);
  b.crown([[0,3.75,-.75,1.25,.86,.95],[1.05,3.3,-.6,.86,.7,.8],[-1.05,3.36,-.6,.9,.74,.82],[.35,4.25,-.7,.8,.62,.74],[-.5,3.1,-1.2,.9,.7,.7]],{colors:['#1f5c48','#2f8347','#57a23c','#9ac544','#d3e06a'],size:.52,count:240,r:R(9)});
  for(let i=-3;i<=3;i++)if(i)k.box(oak,[i*.38,1.78,1.36-.06*i*i],[.06,.42,.06]);k.tube(white,[0,0,0],[[-1.2,2,.86],[-.6,1.98,1.24],[0,1.98,1.4],[.6,1.98,1.24],[1.2,2,.86]],.03).rod(ink,[1.22,1.9,.74],[.04,.6]).ball(warm,[1.22,2.28,.74],.26,undefined,{glow:1}).rod('#8fd3ea',[-1.05,2.1,.86],[.09,.5],[1.1,0,.5]).ring(gold,[-1.13,2.2,1.06],[.1,.02],[1.1,0,.5])},
};
const scaffold=k=>{for(const x of sides)for(const z of sides)k.rod(oak,[x*1.42,1.3,z*1.12],[.05,2.6],undefined,{seg:8});for(const y of [.95,1.95]){for(const z of sides){k.box(oak,[0,y,z*1.12],[2.96,.08,.09],undefined,{cut:.02});}k.box('#e2ab6a',[0,y+.09,1.12],[2.7,.06,.4],undefined,{cut:.02})}for(const x of sides)k.box(oak,[x*1.42,1.3,0],[.06,.09,2.5],[.75,0,0],{cut:.02});for(const x of sides)k.box(wood,[.9+x*.2,.55,1.5],[.05,1.3,.05],[.22,0,0]);for(let i=0;i<4;i++)k.box(wood,[.9,.2+i*.28,1.6-i*.06],[.4,.05,.05]);k.box(oak,[-1.9,.12,.7],[.9,.1,.22],[0,.3,0]).box('#e2ab6a',[-1.86,.22,.72],[.9,.1,.22],[0,.1,0]).rod(blue,[-.7,2.18,1.12],[.12,.2])};
const ruin=(k,b)=>{for(let i=0;i<9;i++){const a=i/13*tau+1.9;k.box(i%3?stone:grey,[cos(a)*1.1,.18+(i%4===1?.3:0),sin(a)*1.1],[.5,.36+(i%4===1?.5:0),.34],[0,-a+PI/2,.04*sin(i*4)],{cut:.07})}for(const [x,z,s] of [[1.2,.9,.4],[.5,1.45,.3],[-1.5,.8,.34],[.2,.2,.3]])k.stone(stone,[x,s*.4,z],[s*1.3,s,s],[x,z,0]);k.box(wood,[.1,.28,.55],[2.7,.1,.13],[0,.45,.12]).box(wood,[-.2,.34,.3],[.1,.08,1.5],[0,.45,.1]);for(let i=0;i<4;i++)k.box('#a9714e',[-.8+i*.5,.36,.64-i*.2],[.07,.06,.9],[0,.45,.1]);k.box('#eadcc0',[.6,.33,.1],[.8,.03,.6],[0,.45,.1],{cut:.01});for(let i=0;i<9;i++){const x=cos(i*2.1)*1.25,z=sin(i*2.1)*1.2;if(i%3)b.tuft([x,0,z],1.1,[leaf,lime],R(i),8);else bush(b,x,.14,z,.5,i?'#fff4e2':'',i)}for(let i=0;i<40;i++){const a=1.9+(i%20)/20*3.8,y=.1+.4*(i%5)/5;b.leaf([cos(a)*1.29,y,sin(a)*1.29],[cos(a),.6,sin(a)],[-sin(a)*(i%2?1:-1),.3-(i%3)*.3,cos(a)],.2,.17,i%3?leaf:lime)}};
const lot=(k,b)=>{for(const x of sides)for(const z of sides)k.box(oak,[x*1.4,.24,z*1.25],[.1,.48,.1],[0,0,x*.06]);for(const z of sides)k.box('#fff0c4',[0,.4,z*1.25],[2.8,.025,.025],undefined,{cut:0});for(const x of sides)k.box('#fff0c4',[x*1.4,.4,0],[.025,.025,2.5],undefined,{cut:0});k.box(wood,[0,.45,.1],[.12,.9,.12]).box('#e2ab6a',[0,.98,.14],[1.1,.66,.1]).box(ink,[-.05,.98,.21],[.09,.42,.03],[0,0,.7],{cut:.01}).box(ink,[-.2,1.1,.22],[.32,.15,.04],[0,0,.7],{cut:.02});for(let i=0;i<11;i++){const x=1.25*sin(i*3.7),z=1.05*cos(i*2.3);b.tuft([x,0,z],.75+.2*sin(i),[leaf,lime],R(i));if(i%3===0)b.flower([x+.12,0,z+.05],.26,.24,i%2?'#fff4e2':'#ffc93c',leaf,R(i+20))}};
export function works({T,scene,model,c}){
 const leafy=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),flat=new T.MeshBasicMaterial({vertexColors:true}),kept=new Map(),stands=[];
 const mesh=(key,draw)=>{if(!kept.has(key)){const b=growth(T),out=model(k=>draw(k,b));kept.set(key,{solid:join(T,out.solid,b.geo()),glow:out.glow})}const {solid,glow}=kept.get(key),g=new T.Group();if(solid)g.add(new T.Mesh(solid,leafy));if(glow)g.add(new T.Mesh(glow,flat));return g};
 const branch=(k,b)=>{k.rod(wood,[0,.13,0],[.12,1.05],[0,0,PI/2]).rod('#a9653f',[.1,.26,.12],[.1,.9],[0,.5,PI/2]).rod('#e9b877',[-.535,.13,0],[.1,.03],[0,0,PI/2]).rod('#e9b877',[-.32,.26,.33],[.085,.03],[0,.5,PI/2]);k.rod('#a9653f',[.36,.3,.14],[.035,.4,.025],[.3,.3,-.9],{seg:7});for(let i=0;i<7;i++)b.leaf([.44+.05*i,.3+.03*i,.12],[.1,1,.4],[cos(i*1.9)+.4,.3,sin(i*1.9)],.27,.15,i%2?leaf:lime,{bend:.25})};
 const rocks=(k,b)=>b.boulder([0,.17,-.04],[.62,.46,.52],'#c4b8aa',null,1).boulder([.36,.11,.16],[.38,.3,.34],'#a39a94',null,2,18).boulder([-.32,.1,.18],[.33,.26,.3],'#ddd1c0',null,3,18);
 const page=(k,b)=>{k.box('#fff6d8',[0,.12,0],[.52,.03,.66],[.24,.4,.1],{cut:.01}).box('#a4573d',[-.02,.16,-.1],[.3,.02,.04],[.24,.4,.1],{cut:0}).box('#a4573d',[.02,.13,.04],[.34,.02,.04],[.24,.4,.1],{cut:0});for(const [x,z,s] of [[-.62,-.1,.66],[.62,-.16,.6],[0,-.56,.74]])bush(b,x,.17,z,s,'',s*50|0);for(let i=0;i<4;i++)b.tuft([-.5+i*.34,0,.34+.06*sin(i*4)],.7,[leaf,lime],R(i))};
 let ready=false,items=[],leaves=[],wheel;
 // The lanes to the three sites join the village's own before they are painted.
 const ways=({lane,round})=>lots.flatMap(({x,z},i)=>[lane(...[[x,z,-6.9,-4,-6.4,-2.6],[x,z,4,8,1,7.2],[x,z,-11.6,-.5,-11.2,-2.6]][i],1.3),round(x,z,2.2,1.9)]);
 function soil({oval,wash,gravel,roads}){
  lots.forEach(({x,z},i)=>{wash(x,z,2.3,2,'#a9703f88');wash(x+.4,z-.3,1.9,1.6,'#3b2a4d66');gravel(160,{dist:(u,v)=>hypot(u-x,(v-z)*1.15)-1.9},['#b07c55','#e9c894','#94684a','#d3c4ae'],x-2,z-2,4,4)});
 }
 function place(){
  lots.forEach(({x,z},i)=>{const g=new T.Group();g.position.set(x,0,z);scene.add(g);stands.push({g,key:'',i})});
  items=[0,1,2,3,4,5].map(i=>{const g=mesh(i%2?'rocks':'branch',i%2?rocks:branch);scene.add(g);return g});
  leaves=pages.map(([x,z],i)=>{const g=mesh('page',page);g.position.set(x,0,z);g.rotation.y=[-.35,.3,.1][i];scene.add(g);return g});ready=true;
 }
 // `spark` and `puff` borrow the village's own moving layer.
 function tick(s,t,spark,puff){
  if(!ready)place();
  stands.forEach(o=>{
   const q=s.build.sites[o.i],key=q.kind+q.step;
   if(o.key!==key){o.key=key;o.g.clear();
    const body=q.step?mesh(key,(k,b)=>plans[q.kind](k,q.step,b)):mesh(o.i?'lot':'ruin',o.i?lot:ruin);o.g.add(body);o.body=body;
    if(q.step&&q.step<3)o.g.add(mesh('scaffold',scaffold));
    if(q.kind==='mill'&&q.step===3){wheel=mesh('sails',k=>{for(let i=0;i<4;i++){const a=i*PI/2+.4,P=(u,v)=>[cos(a)*u-sin(a)*v,sin(a)*u+cos(a)*v];k.box(oak,[...P(.95,0),0],[1.8,.09,.08],[0,0,a],{cut:.02}).box('#fff3d6',[...P(1.12,.24),-.02],[1.3,.4,.035],[0,0,a],{cut:.01});for(let j=0;j<4;j++)k.box(oak,[...P(.56+j*.38,.24),.02],[.05,.44,.05],[0,0,a],{cut:.01});k.box(oak,[...P(1.12,.45),.02],[1.34,.05,.05],[0,0,a],{cut:.01})}k.rod(red,[0,0,.05],[.19,.18],[PI/2,0,0]).ball(gold,[0,0,.16],.16)});wheel.position.set(0,3.42,1.3);o.g.add(wheel)}
   }
   // It lands with a bounce, in a ring of dust.
   const age=q.at===undefined?9:s.time-q.at,f=min(1,age/.55),b=1+1.9*(f-1)**3+.9*(f-1)**2;o.g.scale.set(1+.12*sin(f*PI),max(.05,b),1+.12*sin(f*PI));
   if(age<.8)for(let i=0;i<14;i++){const a=i/14*tau,r=1.5+age*1.6;puff(o.g.position.x+cos(a)*r,.2+age*.5,o.g.position.z+sin(a)*r*.85,.55*(1-age/.8))}
   if(age<1.4&&q.step===3)for(let i=0;i<24;i++){const a=i*2.4;spark(o.g.position.x+cos(a)*age*2.1,3.1+2.2*age-3*age*age+(i%4)*.3,o.g.position.z+sin(a)*age*1.7,.2*(1.5-age),i)}
  });
  if(wheel)wheel.rotation.z=t*.7;
  const today=finds(s,c);items.forEach((g,i)=>{const q=today.find(e=>e.i===i);g.visible=!!q;if(!q)return;g.position.set(q.x,.03*sin(t*2+i),q.z);g.rotation.y=q.k*1.3;const near=hypot(q.x-s.x,q.z-s.z)<5;for(let j=0;j<(near?3:1);j++){const f=(t*.7+i*.31+j/3)%1;spark(q.x+.36*sin(j*4+i),.4+f*.9,q.z+.2*cos(j*3),.17*sin(f*PI),0)}});
  // A page only gives itself away when you walk past.
  leaves.forEach((g,i)=>{g.visible=!s.build.pages[i];if(!g.visible)return;const [x,z]=pages[i],d=hypot(x-s.x,z-s.z),n=d<4.5?5:1;for(let j=0;j<n;j++){const f=(t*.55+j/n)%1;spark(x+.45*sin(j*2.2+t),.35+f*1.2,z+.3*cos(j*2.7),(d<4.5?.2:.13)*sin(f*PI),2)}});
  if(has(s,'bandstand'))for(let i=0;i<4;i++){const f=(t*.33+i/4)%1,o=lots[2];puff(o.x+.5*sin(t+i*2),2.4+f*2.2,o.z+.6,.17*sin(f*PI),gold)}
 }
 return {soil,ways,tick};
}
