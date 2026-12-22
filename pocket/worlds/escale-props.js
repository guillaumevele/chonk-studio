// What the courier looks for: the parcel, the chest, the shrine and the bell.
import {growth,join} from './village-flora.js';
import {tiles,ridge,blanket} from './village-cottage.js';
const {sin,cos,PI}=Math,tau=2*PI,sides=[-1,1];
export function landmarks({T,model,snow,mint}){
 const gold=0xffb52e,brass=0xd99426,wood=0x9a5a3a,oak=0xc98a52,dark=0x5b3526,stone=0xd9cbb8,grey=0xb3a596,white=0xf6fbff,kept={};
 const bake=(key,draw)=>kept[key]??=(()=>{const b=growth(T),{solid,glow}=model(k=>draw(k,b)),lit=growth(T);return {solid:join(T,solid,b.geo()),glow:draw.shine?join(T,glow,(draw.shine(lit),lit.geo())):glow}})();
 // A parcel tied with a ribbon: two loops, two tails, an address label.
 const parcel=k=>{
  k.box(0xe04a41,[0,.4,0],[1.04,.74,.84],undefined,{cut:.07}).box(0xf47055,[0,.8,0],[1.14,.2,.94],undefined,{cut:.055});
  for(const z of sides)k.box(gold,[0,.4,z*.425],[.17,.72,.03],undefined,{cut:.01}).box(gold,[0,.8,z*.475],[.18,.2,.03],undefined,{cut:.01});
  for(const x of sides)k.box(gold,[x*.525,.4,0],[.03,.72,.17],undefined,{cut:.01}).box(gold,[x*.575,.8,0],[.03,.2,.18],undefined,{cut:.01});
  k.box(gold,[0,.905,0],[1.13,.03,.18],undefined,{cut:.01}).box(gold,[0,.907,0],[.18,.03,.93],undefined,{cut:.01});
  for(const x of sides)k.tube(gold,[0,0,0],[[0,.95,0],[x*.16,1.14,.05],[x*.36,1.14,.06],[x*.34,.98,.03],[x*.14,.94,0],[0,.95,0]],.045,undefined,{seg:7,long:18}).tube(gold,[0,0,0],[[0,.95,.02],[x*.14,.96,.2],[x*.24,.93,.34]],.04,undefined,{seg:7,long:8});
  k.ball(brass,[0,.97,.02],[.17,.13,.15]).box(0xfff3d8,[.29,.42,.43],[.32,.22,.02],undefined,{cut:.01}).box(0x6b4a5a,[.29,.45,.443],[.22,.025,.01],undefined,{cut:0}).box(0x6b4a5a,[.26,.39,.443],[.16,.025,.01],undefined,{cut:0});
 };
 const chest=k=>{
  for(let i=0;i<4;i++)k.box(i%2?0xa8623c:wood,[0,.13+i*.165,0],[1.08,.16,.78],undefined,{cut:.025});
  k.rod(0xa8623c,[0,.72,0],[.4,1.08],[0,0,PI/2],{seg:26}).box(dark,[0,.71,0],[1.13,.07,.84],undefined,{cut:.02});
  for(const x of [-.42,0,.42])k.ring(brass,[x,.72,0],[.405,.035],[0,PI/2,0],{arc:PI,seg:22}).box(brass,[x,.36,.395],[.1,.68,.03],undefined,{cut:.01});
  for(const x of sides)k.box(brass,[x*.545,.36,0],[.03,.12,.82],undefined,{cut:.01}).ring(dark,[x*.58,.42,0],[.12,.025],[0,PI/2,0],{seg:16});
  for(const x of sides)for(const z of sides)k.box(dark,[x*.48,.04,z*.33],[.16,.1,.14],undefined,{cut:.02});
  k.box(gold,[0,.64,.43],[.25,.28,.07],undefined,{cut:.03}).ball(0x33283c,[0,.67,.47],[.07,.07,.03]).box(0x33283c,[0,.61,.47],[.03,.09,.02],undefined,{cut:0});
 };
 // Stone steps, a gilded cradle, one crystal held upright in its hoop.
 const shrine=(k,b)=>{
  for(let i=0;i<13;i++){const a=i*tau/13;k.box([0xf0e4d0,0xe0d2bd,0xe9dcc8][i%3],[cos(a)*.86,.1,sin(a)*.86],[.42,.2,.34],[0,-a+PI/2,0],{cut:.05})}
  k.rod(0xe0d2bd,[0,.12,0],[.8,.24]).rod(0xf0e4d0,[0,.3,0],[.7,.17,.66],undefined,{seg:28}).lathe(0xfffaf0,[0,.38,0],[[.5,0],[.5,.05],[.34,.12],[.26,.3],[.32,.42],[.36,.46],[0,.47]],undefined,{seg:26});
  k.ring(brass,[0,.44,0],[.5,.035],[PI/2,0,0]).ring(gold,[0,1.56,0],[.72,.055],undefined,{seg:40}).ring(brass,[0,1.56,.03],[.63,.018],undefined,{seg:36});
  for(let i=0;i<4;i++){const a=i*PI/2+PI/4;k.tube(gold,[0,0,0],[[cos(a)*.12,.82,sin(a)*.12],[cos(a)*.3,.95,sin(a)*.26],[cos(a)*.24,1.14,sin(a)*.22]],.035,undefined,{seg:7,long:8})}
  for(const x of sides)k.ball(gold,[x*.72,1.56,0],.17);k.lathe(gold,[0,2.26,0],[[.09,0],[.11,.05],[.05,.12],[.09,.18],[0,.34]],undefined,{seg:14});
  if(snow)k.ball(white,[0,.36,-.16],[1.3,.14,1]);else for(let i=0;i<14;i++){const a=i*tau/14+.2;b.leaf([cos(a)*1,.02,sin(a)*.98],[cos(a)*.3,1,sin(a)*.3],[cos(a+.7),.35,sin(a+.7)],.32,.17,i%2?0x4d9a4a:0x8fc24f,{bend:.3})}
 };
 shrine.shine=b=>b.gem([0,1.56,0],.66,1.24,0x3fd9c4);
 const bell=(k,b)=>{
  for(const x of sides){k.box(grey,[x*.78,.12,0],[.42,.26,.46],undefined,{cut:.06}).box(wood,[x*.78,1.14,0],[.19,1.96,.21],undefined,{cut:.035}).box(oak,[x*.6,1.78,0],[.1,.52,.1],[0,0,-x*.8],{cut:.02}).box(oak,[x*.78,.36,0],[.27,.12,.29],undefined,{cut:.03});
   for(const z of sides)k.box(oak,[x*.78,2.26,z*.3],[.09,.1,.84],[z*.66,0,0],{cut:.02})}
  k.box(oak,[0,2.05,0],[1.94,.18,.22],undefined,{cut:.04});
  const g=b.turned(PI/2);tiles(g,{y:2.68,run:.62,depth:2.16,rows:3,cols:6,r:()=>.5+.5*sin(k.n=(k.n??0)+1.7),pitch:.66,th:.07,colors:(f,q)=>q>.66?0x5a4a78:q>.33?0x4a3c66:0x41345a});ridge(g,{y:2.68,depth:2.28,color:0x382c4e,n:6,size:.1});
  if(snow)blanket(g,{y:2.74,run:.62,depth:2.1,pitch:.66,thick:.17,keep:.8});
  k.box(dark,[0,1.88,0],[.5,.16,.2],undefined,{cut:.04}).ring(dark,[0,1.76,0],[.07,.028],undefined,{seg:14});
  k.lathe(gold,[0,1.02,0],[[.47,-.02],[.5,.02],[.46,.09],[.37,.2],[.31,.4],[.27,.56],[.17,.67],[.05,.71],[0,.71]],undefined,{seg:30}).lathe(0x7a4a1c,[0,1.02,0],[[.45,-.01],[.33,.2],[.2,.5]],undefined,{seg:24});
  k.ring(0xffd676,[0,1.13,0],[.455,.028],[PI/2,0,0]).ring(brass,[0,1.44,0],[.315,.02],[PI/2,0,0]).ball(brass,[0,.92,0],[.2,.24,.2]).tube(0xf0ddb0,[0,0,0],[[0,.84,0],[.03,.62,.02],[-.02,.42,.03]],.025,undefined,{seg:6}).ball(0xe5483a,[-.02,.38,.03],[.1,.14,.1]);
 };
 const kinds={item:parcel,secret:chest,shrine,bell};
 return n=>kinds[n.kind]?bake(n.kind,kinds[n.kind]):{};
}
