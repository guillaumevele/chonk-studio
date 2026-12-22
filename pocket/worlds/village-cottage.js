// One cottage for the hamlet and for the parcel islands: a stone footing, a
// wall in one piece up to the ridge, timbers, laid tiles, a brick chimney.
import {growth,join} from './village-flora.js';
const {sin,cos,PI,abs,sqrt,max,min,floor}=Math,sides=[-1,1],K=Math.SQRT1_2;
const step=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
// Tiles on a pitched roof. `at` is the ridge; both slopes fall at `pitch`.
export function tiles(b,{x=0,y,z=0,run,depth,rows,cols,colors,r,pitch=PI/4,th=.085}){
 const L=run/cos(pitch),l=L/rows,w=depth/cols;
 for(const j of sides){const down=[j*cos(pitch),-sin(pitch),0],n=[j*sin(pitch),cos(pitch),0];
  for(let i=rows-1;i>=0;i--)for(let q=0;q<cols+(i%2);q++){
   const half=i%2&&(q===0||q===cols),W=half?w/2:w,v=i%2?(q===0?w/4:q===cols?depth-w/4:q*w):(q+.5)*w,s=i*l,at=[x+down[0]*s,y+down[1]*s,z-depth/2+v];
   b.tile(at,down,[0,0,1],n,l*1.2,W,th,colors(i/rows,r()))}}
 return b;
}
export function ridge(b,{x=0,y,z=0,depth,size=.17,n=8,color}){
 for(let i=0;i<n;i++){const d=depth/n,a=z-depth/2+i*d;b.sheet((u,v)=>{const t=(v*1.3-.15)*PI,k=size*(1+.14*u);return [x-cos(t)*k,y+sin(t)*k*.9,a+u*d*1.12]},1,7,color,(u,v)=>(.7+.3*u)*(.72+.4*sin(v*PI)))}
 return b;
}
// Snow that has slid a little: thick, round, torn along the eaves.
export function blanket(b,{x=0,y,z=0,run,depth,pitch=PI/4,thick=.24,keep=.84}){
 return b.sheet((u,v)=>{const U=1-2*u,q=v*2-1,e=keep+.05*sin(v*17)+.045*sin(v*31+U*2),s=abs(U)*run*e,h=thick*max(0,1-abs(U)**7)**.5*max(0,1-abs(q)**14)**.5*(.86+.14*sin(v*9+U*4)),round=sqrt(s*s+.05)-.22;
  return [x+Math.sign(U)*s+Math.sign(U)*h*sin(pitch)*min(1,abs(U)*4),y-round*Math.tan(pitch)+h*(abs(U)<.25?1.1:cos(pitch)),z+q*depth/2*(.985+.02*sin(U*14+q))]},22,16,0xf4faff,(u,v,n)=>.8+.22*max(0,n[1])+.04*sin(v*9+u*14));
}
export function cottage(T,model,o){
 const {W,D,H,r,wall,wood,dark=0x392740,base,roof,snow,greens,petals,stack=[1.6,-.8],door=true,win,box}=o;
 const hw=W/2,hd=D/2,top=H+hw,over=.36,depth=D+2*over,run=hw+.42,b=growth(T),warm=0xffd46e;
 const shade=([x,y])=>(.8+.2*step(0,1.3,y))*(.66+.34*step(-.05,.6,(top-y-abs(x))*K));
 for(const k of sides){
  const z=k*hd,n=[0,0,k],ys=[0,.5,1.2,H-.6,H-.15];
  for(let i=0;i<4;i++)for(const s of sides)b.plate([[0,ys[i],z],[s*hw*.7,ys[i],z],[s*hw*.7,ys[i+1],z],[0,ys[i+1],z]],n,wall,shade).plate([[s*hw*.7,ys[i],z],[s*hw,ys[i],z],[s*hw,ys[i+1],z],[s*hw*.7,ys[i+1],z]],n,wall,shade);
  for(const s of sides)b.plate([[0,H-.15,z],[s*(hw-.62),H-.15,z],[0,top-.77,z]],n,wall,shade).plate([[s*(hw-.62),H-.15,z],[s*hw,H-.15,z],[s*(hw-.1),H+.1,z],[0,top,z],[0,top-.77,z]],n,wall,shade);
  b.plate([[k*hw,0,-hd],[k*hw,0,hd],[k*hw,H,hd],[k*hw,H,-hd]],[k,0,0],wall,p=>p[1]<1?.82:.62);
 }
 const body=model(k=>{
  const F=hd;
  for(const s of sides){const n=Math.round(W/.56);for(let i=0;i<n;i++){const w=W/n;if(door&&s>0&&abs((i+.5)*w-hw)<.62)continue;k.box(base[(i*3+(s>0))%base.length],[-hw+(i+.5)*w,.19+.012*sin(i*5),s*(F+.03)],[w*.95,.38+.03*sin(i*7),.17],undefined,{cut:.045})}
   for(let i=0;i<5;i++)k.box(base[i%base.length],[s*(hw+.03),.19,-hd+(i+.5)*D/5],[.17,.38,D/5*.95],undefined,{cut:.045});
   k.box(wood,[0,.44,s*(F+.02)],[W+.08,.11,.14],undefined,{cut:.03});
   for(const x of sides)k.box(wood,[x*(hw-.09),H/2+.1,s*(F+.02)],[.21,H-.5,.17],undefined,{cut:.035});
   k.box(wood,[0,H-.04,s*(F+.035)],[W+.12,.19,.17],undefined,{cut:.04});
   // Barge boards, with the rafter tails under them.
   for(const x of sides){const L=run/K+.1;k.box(wood,[x*(run/2),top+.12-run/2,s*(F+over-.02)],[L,.27,.11],[0,0,-x*PI/4],{cut:.04})}
   k.box(wood,[0,H+.44,s*(F+.03)],[W*.62,.13,.1],undefined,{cut:.03}).box(wood,[0,top-.42,s*(F+.03)],[.15,.72,.1],undefined,{cut:.03});
   for(const x of sides)k.box(wood,[x*hw*.55,H+.24,s*(F+.025)],[.12,.62,.09],[0,0,x*.5],{cut:.03})}
  for(const x of sides)k.box(0x5b3526,[x*run/2,top+.02-run/2,0],[run/K,.1,depth-.06],[0,0,-x*PI/4],{cut:.03});
  // Round light in the gable.
  const gy=H+(o.eye??.56);k.rod(dark,[0,gy,F+.05],[.5,.14],[PI/2,0,0],{seg:26}).ring(wood,[0,gy,F+.12],[.47,.07],undefined,{seg:28}).rod(warm,[0,gy,F+.11],[.4,.05],[PI/2,0,0],{glow:1,seg:24});
  k.box(wood,[0,gy,F+.15],[.05,.84,.05],undefined,{cut:.012}).box(wood,[0,gy,F+.15],[.84,.05,.05],undefined,{cut:.012});
  for(const x of sides){const [wx,wy,ww,wh]=win,X=x*wx;
   k.box(dark,[X,wy,F+.02],[ww+.05,wh+.05,.1],undefined,{cut:.02}).box(warm,[X,wy,F+.06],[ww-.16,wh-.16,.05],undefined,{glow:1,cut:0});
   for(const s of sides)k.box(wood,[X+s*(ww/2-.02),wy,F+.1],[.11,wh+.1,.13],undefined,{cut:.03}).box(0xfff4dc,[X+s*(ww/2-.17),wy+wh*.08,F+.1],[ww*.17,wh*.76,.03],[0,0,s*.1],{cut:.01});
   k.box(wood,[X,wy+wh/2+.03,F+.12],[ww+.24,.14,.19],undefined,{cut:.035}).box(0xfff4dc,[X,wy+wh/2-.12,F+.1],[ww-.2,.12,.04],undefined,{cut:.01});
   k.box(wood,[X,wy,F+.11],[.055,wh-.1,.05],undefined,{cut:.012}).box(wood,[X,wy+.04,F+.11],[ww-.1,.055,.05],undefined,{cut:.012});
   k.box(box,[X,wy-wh/2-.1,F+.24],[ww+.1,.25,.34],undefined,{cut:.045}).box(box,[X,wy-wh/2+.01,F+.24],[ww+.18,.07,.41],undefined,{cut:.025});
   for(const s of sides)k.box(wood,[X+s*ww*.33,wy-wh/2-.26,F+.13],[.07,.14,.2],undefined,{cut:.02})}
  // A worn step in front of the door.
  k.box(0xf3e4cc,[0,.07,F+.52],[o.stepW??1.9,.14,.62],undefined,{cut:.05}).box(0xfff4de,[0,.16,F+.3],[(o.stepW??1.9)-.4,.2,.34],undefined,{cut:.05});
  const [cx,cz]=stack,cy=top-abs(cx)+.1,ch=o.stackTop??top+.1,cw=o.stackW??.62;
  k.box(0xb5684c,[cx,(cy+ch)/2-.3,cz],[cw,ch-cy+.7,cw],undefined,{cut:.04});
  for(let i=0;i<9;i++){const y=cy-.2+(i+.5)*(ch-cy+.2)/9;k.box([0xc87a58,0xa85a43,0xd18b66][i%3],[cx+(i%2?.14:-.12)*cw,y,cz+cw/2],[cw*.44,(ch-cy)/9*.82,.05],undefined,{cut:.015}).box([0xc87a58,0xa85a43][i%2],[cx-Math.sign(cx)*cw/2,y,cz+(i%2?.15:-.15)*cw],[.05,(ch-cy)/9*.82,cw*.42],undefined,{cut:.015})}
  k.box(0xa3563f,[cx,ch+.05,cz],[cw+.12,.1,cw+.12],undefined,{cut:.03}).box(0xcabba9,[cx,ch+.16,cz],[cw+.26,.13,cw+.26],undefined,{cut:.045}).rod(0xc2694a,[cx,ch+.36,cz],[cw*.27,.32,cw*.22]).ring(0xd4835f,[cx,ch+.51,cz],[cw*.22,.035],[PI/2,0,0]).rod(0x2c2028,[cx,ch+.505,cz],[cw*.18,.05]);
  if(snow)k.ball(0xf6fbff,[cx,ch+.23,cz],[cw+.24,.16,cw+.22]);
  door===true&&planks(k,F,o);
 });
 // What grows in the window boxes.
 for(const x of sides){const [wx,wy,ww,wh]=win,y=wy-wh/2+.05,z=hd+.27;
  for(let i=0;i<15;i++){const u=x*wx+(i/14-.5)*ww*.94,a=i*2.4,o=[sin(a)*.5,.72,.5+.4*cos(a)];b.leaf([u,y-.02,z+.03*cos(a)],[o[0]*.3,.75,.6],[sin(a)*.8,.62,.35+.5*cos(a*1.3)],.27,.16,snow&&i%3===0?0xe9f4ff:greens[i%greens.length])}
  for(let i=0;i<6;i++)b.bloom([x*wx+(i/5-.5)*ww*.82,y+.17+.05*sin(i*2.4),z+.1+.06*cos(i*3)],.27,petals[(i+(x>0))%petals.length],{spin:i,lean:.75})}
 const lay=growth(T),rows=o.rows??7,cols=o.cols??9;
 tiles(lay,{y:top+.2,run,depth:depth+.06,rows,cols,r,colors:(f,q)=>{const k=.86+.2*q+(q>.86?.1:0)-.05*f,c=roof;return c.map(v=>v*k)}});
 ridge(lay,{y:top+.2,depth:depth+.16,color:roof.map(v=>v*1.08),n:9});
 if(snow)blanket(b,{y:top+.31,run,depth:depth+.02});
 return {solid:join(T,body.solid,b.geo()),glow:body.glow,roof:lay.geo(),stack:[stack[0],(o.stackTop??top+.1)+.6,stack[1]]};
}
// An arched plank door with strap hinges, a round light and a brass knocker.
function planks(k,F,{leaf=0x2e7274,wood}){
 k.rod(wood,[0,1.98,F+.03],[.74,.17],[PI/2,0,0],{seg:26}).box(wood,[0,1.02,F+.03],[1.48,1.92,.17],undefined,{cut:.03});
 for(const s of sides)k.box(0xb0683f,[s*.68,1.05,F+.08],[.13,1.9,.17],undefined,{cut:.035});
 k.ring(0xb0683f,[0,1.98,F+.09],[.68,.075],undefined,{arc:PI,seg:24});
 for(let i=-3;i<=3;i++){const h=1.94+sqrt(max(0,.35-i*i*.034));k.box(i%2?leaf:0x25635f,[.171*i,h/2+.04,F+.1],[.166,h,.08],undefined,{cut:.018})}
 for(const y of [.55,1.5])k.box(0x33283c,[-.2,y,F+.15],[.78,.075,.03],undefined,{cut:.012}).ball(0x33283c,[.2,y,F+.15],[.11,.11,.04]);
 k.ring(0xb0683f,[0,1.95,F+.15],[.29,.05],undefined,{seg:22}).rod(0xffd46e,[0,1.95,F+.14],[.26,.04],[PI/2,0,0],{glow:1}).box(0x7a4630,[0,1.95,F+.17],[.04,.5,.03],undefined,{cut:.01}).box(0x7a4630,[0,1.95,F+.17],[.5,.04,.03],undefined,{cut:.01});
 k.box(0x33283c,[0,1.12,F+.15],[.36,.13,.02],undefined,{cut:.01}).box(0xe2a63a,[0,1.12,F+.165],[.3,.06,.02],undefined,{cut:.008}).ball(0xffc43c,[.4,.98,F+.19],.13);
}
// The street lamp: a turned foot, a tapering post, a glazed lantern.
export const lantern=(h,basket)=>k=>{
 const ink=0x332b45,rim=0x4a4060;
 k.rod(ink,[0,.08,0],[.24,.16,.2]).rod(ink,[0,.24,0],[.15,.2,.1]).ring(0xe0a030,[0,.35,0],[.1,.03],[PI/2,0,0]).rod(ink,[0,(h+.3)/2,0],[.062,h-.3,.045]).ring(rim,[0,h*.62,0],[.06,.025],[PI/2,0,0]);
 k.rod(ink,[0,h-.02,0],[.06,.14,.17]).rod(rim,[0,h+.06,0],[.21,.06,.23]);
 // Opal glass, brighter round the flame.
 k.lathe(0xffdf8a,[0,h+.08,0],[[.15,0],[.21,.16],[.235,.36],[.2,.42]],undefined,{seg:16,glow:1}).ball(0xfffbe0,[0,h+.27,.13],[.22,.28,.18],undefined,{glow:1});
 for(let i=0;i<4;i++){const a=i*PI/2+PI/4;k.box(ink,[cos(a)*.215,h+.29,sin(a)*.215],[.035,.46,.035],[sin(a)*.12,0,-cos(a)*.12],{cut:.008})}
 k.lathe(ink,[0,h+.49,0],[[.285,0],[.275,.05],[.19,.13],[.1,.23],[.045,.28]],undefined,{seg:20}).ring(rim,[0,h+.5,0],[.265,.028],[PI/2,0,0]).ball(0xe0a030,[0,h+.82,0],.1);
 if(basket)for(const s of [-1,1])k.box(ink,[s*.18,h*.8,0],[.36,.035,.035],[0,0,s*.12],{cut:.01}).lathe(0x8a5a34,[s*.33,h*.8-.3,0],[[.05,0],[.13,.08],[.15,.17]],undefined,{seg:12}).rod(ink,[s*.33,h*.8-.05,0],[.012,.18]);
};
