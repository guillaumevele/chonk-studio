// Fixed scenery is baked into the same instanced draws as the kerbs.
// Villages line the pass: one after the start, then one in every 96 metres.
// Returns the distance into the current village, or null in the forest.
export const village=d=>{const m=d%96;return d>=4&&d<38?d-6:m>=67&&m<96?m-69:null};
// Front, back and sides of a tower, drawn in its material: panes, mullions, sills
// and drawn blinds. Four walls of windows for the price of one box.
export function facade(T){
 const m=new T.MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWall;varying vec3 vSide;flat varying vec4 vPlan;').replace('#include <begin_vertex>',`#include <begin_vertex>
vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
vWall=position*span;vSide=normal;vPlan=vec4(span,fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.85));`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vWall;varying vec3 vSide;flat varying vec4 vPlan;
float dice(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+vPlan.w*91.)*43758.55);}
float bar(float x,float r,float e){return smoothstep(r+e,r-e,abs(x));}`).replace('#include <color_fragment>',`#include <color_fragment>
if(abs(vSide.y)<.5){
 bool flank=abs(vSide.x)>.5;float wide=flank?vPlan.z:vPlan.x,u=flank?vWall.z:vWall.x,down=vPlan.y*.5-vWall.y;
 float n=max(2.,floor((wide-.7)/1.62));vec2 q=vec2(u/1.62+n*.5,(down-.75)/2.05),e=max(fwidth(q)*.75,vec2(.012)),id=floor(q),f=fract(q)-.5;
 // Corner piers catch the light, a band marks each floor.
 diffuseColor.rgb*=1.+.35*smoothstep(-.02,.02,abs(u)-wide*.5+.34)-.16*bar(f.y-.5,.03,e.y)-.16*bar(f.y+.5,.03,e.y);
 if(q.x>0.&&q.x<n&&q.y>0.&&down<vPlan.y-12.6){
  float side=flank?sign(vSide.x)*3.:sign(vSide.z)*7.,r=dice(id+side*17.),blind=dice(id.yx+side*5.),far=smoothstep(.35,.9,max(e.x,e.y));
  float pane=bar(f.x,.31,e.x)*bar(f.y+.02,.31,e.y),frame=bar(f.x,.36,e.x)*bar(f.y+.02,.36,e.y),sill=bar(f.x,.40,e.x)*bar(f.y-.385,.035,e.y);
  vec3 hue=vPlan.w<.25?vec3(1.,.23,.33):vPlan.w<.5?vec3(.2,.2,.97):vPlan.w<.75?vec3(.06,.93,.92):vec3(1.,.5,.18);
  vec3 lamp=r<.44?vec3(.024,.024,.11):r<.66?vec3(1.,.56,.15):r<.8?vec3(1.,.76,.39):r<.9?vec3(.27,.24,1.):hue;
  float on=step(.44,r);
  // Brighter under the ceiling, dimmer behind a blind.
  lamp*=mix(1.,1.12-.75*(f.y+.31),on*.8);lamp*=1.-on*.42*step(.58,blind)*smoothstep(-e.y,e.y,blind*.5-.42-f.y);
  lamp+=(1.-on)*vec3(.03,.035,.09)*smoothstep(.1,-.1,f.x+f.y);
  float cross=max(bar(f.x,.018,e.x),bar(f.y+.1,.016,e.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.012,max(frame,sill));
  diffuseColor.rgb*=1.-pane;totalEmissiveRadiance+=lamp*pane*(1.-.8*cross*(1.-far));
 }
}`);
 };
 return m;
}
// Boards laid along a wall: a dark joint, a lit edge, and no two of the same tone.
export function timber(T){
 const m=new T.MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWall;varying vec3 vSide;').replace('#include <begin_vertex>',`#include <begin_vertex>
vWall=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vSide=normal;`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWall;varying vec3 vSide;').replace('#include <color_fragment>',`#include <color_fragment>
{float q=vWall.y/.36,e=max(fwidth(q),.01),f=fract(q),tone=fract(sin(floor(q)*41.3)*437.5),far=smoothstep(.3,.9,e);
 float run=(abs(vSide.x)>.5?vWall.z:vWall.x)*.7,grain=.5+.5*sin(run*3.+tone*40.+sin(run*1.3+tone*9.)*2.+f*7.);
 float joint=smoothstep(.09+e,.09-e*.2,f),edge=smoothstep(.86-e,.86+e,f);
 diffuseColor.rgb*=mix((.9+.18*tone)*(1.-.07*grain)*(1.-.5*joint)*(1.+.16*edge),.95,far);}`);
 };
 return m;
}
export function landscape(id,{road,place,local,rnd,lap,pine,stars=[],rootShade,aside,cleared=()=>false,mute=()=>{}}){
 const {sin,cos,PI,floor,min}=Math, ice=id===2;
 const hatch=ice?0xf96130:0xff5694;
 const birch=0xefe9ce;
 const at=(d,x,y,w,h,z,col,lit=false,spin=0)=>{
   const p=road(d,x);place('box',col,p.x,p.y+y,p.z,w,h,z,p.yaw,0,spin,lit);
 };
 const rock=(p,y,w,h,z,col,kind='ball')=>place(kind,col,p.x,y,p.z,w,h,z,p.yaw);
 // Scenery details use their own hash, so adding one never moves the others.
 const chance=(a,b=0)=>{const n=sin(a*12.9898+b*78.233)*43758.5453;return n-Math.floor(n)};
 function fir(p,h){
   place('fir',[0xffffff,0xeaf6ff,0xf4fff4][Math.floor(chance(p.x,p.z)*3)],p.x,p.y-.06,p.z,h,h*1.02,h,p.x*3.1+p.z);
 }
 // A two-storey timber house. The gable faces the oncoming driver.
 function home(d,x,lift=0){
   const r=j=>chance(d+x*.7,j),side=Math.sign(x),t=.72,pitch=Math.atan(t);
   const w=5+r(1)*1.5,deep=6.2+r(2)*1.1,wall=lift+3.9+r(3)*2.1,ridge=wall+w*.5*t;
   const wood=[0x9a4630,0x74463c,0xb8643a,0x55697d,0xc89257,0x3f6b6c][Math.floor(r(4)*6)];
   const beam=0x4b3138,trim=0xf6e8cf;
   at(d,x,lift-1.2,w+.35,4.7,deep+.3,0x9a9fae);
   {const p=road(d,x);place('timber',wood,p.x,p.y+(lift+1+wall)*.5,p.z,w,wall-lift-1,deep,p.yaw)}
   for(let j=0;j<5;j++)at(d,x,wall+(j+.5)*w*.1*t,w*(1-(j+.5)/5),w*.1*t+.02,deep,beam);
   const half=w*.5+.75,slope=half/cos(pitch);
   for(const k of [-1,1]){
    at(d,x+k*half*.5,wall+(w-half)*.5*t+.08,slope,.26,deep+1.5,beam,false,-k*pitch);
    at(d,x+k*half*.49,wall+(w-half)*.5*t+.42,slope*1.03,.52,deep+1.3,0xf7faff,false,-k*pitch);
   }
   at(d,x,ridge+.5,1.05,.36,deep+1.25,0xffffff);
   at(d+1,x+w*.22,ridge+.1,.75,2.1,.75,0x8b6258);at(d+1,x+w*.22,ridge+1.25,.98,.28,.98,0xffffff);
   const lamp=j=>r(j)<.16?0x4d6079:r(j)<.6?0xffbd55:0xffda8c;
   // Gable windows, on both ends so that looking back works too.
   for(const end of [-1,1]){
    const e=d+end*(deep*.5+.05);
    for(const [row,cols] of [[lift+2,[-.27,.27]],[wall-.95,[-.29,0,.29]]])for(const k of cols){
     at(e,x+k*w,row,1.16,1.42,.08,trim);
     at(e+end*.05,x+k*w,row,.88,1.14,.08,lamp(10+row+k*7+end),true);
     at(e+end*.1,x+k*w,row,.09,1.14,.06,trim);
     at(e+end*.12,x+k*w,row-.77,1.3,.17,.3,0xffffff);
    }
    at(e+end*.45,x,wall-2.02,w*.94,.15,.95,beam);
    at(e+end*.9,x,wall-1.7,w*.94,.12,.09,trim);
    at(e+end*.9,x,wall-1.86,w*.94,.2,.05,wood);
    at(e+end*.88,x,wall-1.58,w*.94,.12,.2,0xffffff);
    at(e,x,wall+w*.17*t,.62,.62,.1,0xffda8c,true,PI/4);
   }
   for(let j=-1;j<2;j++){
    const x1=x-side*(w*.5+.05),y=lift+2.1;
    if(j||lift){
     at(d+j*1.95,x1,y,.1,1.42,1.14,trim);
     at(d+j*1.95,x1-side*.05,y,.1,1.14,.86,lamp(30+j),true);
     at(d+j*1.95,x1-side*.09,y,.06,1.14,.07,trim);at(d+j*1.95,x1-side*.09,y+.1,.06,.07,.86,trim);
     at(d+j*1.95,x1-side*.12,y-.77,.3,.14,1.3,0xffffff);
    }else{
     // The front door, its glazed top, a step and a lit knob.
     const out=x-side*(w*.5+.2);
     at(d,out,1.28,.14,2.5,1.5,trim);at(d,out-side*.06,1.2,.12,2.24,1.16,beam);
     at(d,out-side*.12,1.72,.04,.62,.74,0xffd07a,true);at(d,out-side*.13,1.72,.05,.62,.06,beam);
     for(const k of [-.27,.27])at(d+k,out-side*.12,.76,.04,.76,.4,wood);
     at(d+.44,out-side*.15,1.16,.08,.1,.1,0xf6c453);
     at(d,out-side*.42,.09,.8,.2,1.8,0xb9bece);at(d,out-side*.36,2.72,.7,.12,1.9,beam);at(d,out-side*.36,2.86,.76,.18,1.96,0xffffff);
    }
    if(wall-lift>4.7){at(d+j*1.95,x1,wall-.75,.1,1.1,1.04,trim);at(d+j*1.95,x1-side*.05,wall-.75,.12,.86,.8,lamp(40+j),true);at(d+j*1.95,x1-side*.1,wall-.75,.06,.86,.06,trim)}
   }
   // Window light lying on the snow, then a drift against the wall.
   if(!lift)at(d,x-side*(w*.5+.95),.05,1.7,.05,deep*.86,0xffdfa6,true);
   local(road(d-deep*.55,x+side*w*.33),0xf7faff,lift+.15,2.7,1.5,2.1,'ball');
 }
 function lantern(d,x){
   const side=Math.sign(x);
   at(d,x,1.9,.17,4.4,.17,0x2c3448);at(d,x-side*.42,4.05,1,.11,.11,0x2c3448);
   at(d,x-side*.86,3.66,.46,.6,.46,0xffcb68,true);at(d,x-side*.86,4.02,.6,.09,.6,0x2c3448);at(d,x-side*.86,4.13,.66,.17,.66,0xffffff);at(d,x-side*.86,3.33,.54,.08,.54,0x2c3448);
   for(const a of [-.23,.23])for(const b of [-.23,.23])at(d+b,x-side*.86+a,3.68,.06,.66,.06,0x2c3448);
   local(road(d,x),0xf7faff,.12,1.1,.6,1.1,'ball');
 }
 function garland(d){
   // The left post steps back where the hidden passage opens.
   const right=10.6,left=cleared(d,-1,3)?18.4:right,mid=(right-left)/2,reach=(right+left)/2,top=8,sag=1.45,y=x=>top-sag*(1-((x-mid)/reach)**2);
   for(const k of [-left,right]){at(d,k,3.6,.2,9,.2,0x5a4037);at(d,k,8.2,.42,.3,.42,0xffffff)}
   for(let j=0;j<20;j++){
    const l=-left+j*reach/10,r=l+reach/10,rise=y(r)-y(l);
    at(d,(l+r)*.5,(y(l)+y(r))*.5,Math.hypot(r-l,rise),.06,.06,0x39405a,false,Math.atan2(rise,r-l));
    if(j){const p=road(d,l);place('bulb',j%5===0?0xff6d4d:0xffd27a,p.x,p.y+y(l)-.2,p.z,.34,.42,.34,p.yaw,0,0,true)}
   }
 }
 function tower(d,x){
   const side=Math.sign(x),p=road(d,x),w=5+3*rnd(),height=9+30*rnd();
   const body=rnd()<.48?0x1d1b40:0x232e5d,neon=[0xff839c,0x7d7bfc,0x43f8f6,0xffbb76][Math.floor(rnd()*4)];
   local(p,body,height*.5-5,w,height+10,7.1,'tower');
   at(d,x,height,w+.19,.21,7.31,neon,true);
   if(rnd()<.5){
    at(d,x,height+.45,w*.6,1,4,0x323d64);
    at(d,x,height+1,.18,4,.18,0x60689c);
    at(d,x,height+3,.3,.28,.3,0xff465f,true);
   }
   const edge=x-side*(w*.5+.02);
  // A lit shopfront at street level, under its own awning.
  at(d,edge,1.05,.09,1.75,5.7,[0xffb45e,0xffd996,0xff8fb0][floor(chance(d,x)*3)],true);
  for(let k=0;k<5;k++)at(d+(k-2)*1.42,edge-side*.03,1.05,.1,1.8,.13,0x1a1c40);
  at(d,edge-side*.42,2.22,.95,.13,6.1,neon,false,side*.22);at(d,edge-side*.88,2.05,.05,.24,6.1,neon,true);
  at(d+3.6,x,1.05,w*.8,1.75,.09,0xffc27a,true);for(let k=0;k<4;k++)at(d+3.64,x+(k-1.5)*w*.26,1.05,.13,1.8,.1,0x1a1c40);
   // The panes are painted by the wall now. Same draws as before, so the skyline keeps its heights.
   for(let j=1;j<height-1;j+=2.05){if(rnd()>.27){rnd();rnd();rnd()}rnd()}
 }
 // The road curls back on itself: a summit never stands on another stretch of it.
 const way=ice?Array.from({length:floor(lap/5)},(_,i)=>road(i*5)):[],clear=q=>min(...way.map(p=>Math.hypot(p.x-q.x,p.z-q.z)));
 for(let i=0;i<lap;i+=3){
   for(const side of [-1,1]){
    const off=cleared(i,side,9);mute(off);
    if(ice){
     const edge=road(i,side*13.7);
     // Keep the solid embankment below the continuous snow lip on steep grades.
     local(edge,0x69899d,-9.6,10,14,9);
     const x=side*(11.7+rnd()*3);
     const town=village(i);
     if((i%96)<69&&i%6===0){
       const h=3+rnd()*8;
       if(town===null)aside(i,side,()=>{fir(road(i,x),h);rootShade(i,x,h)});
     }
     if(town!==null){
       if(town%9===3){home(i,side*(15.9+chance(i,side)*.8))}
       if(town%9===0)lantern(i,side*10.1);
       if(town%9===6){home(i+chance(i)*2,side*(24.6+chance(i,side)*2),2.5);fir(road(i,side*19.7),4.4+chance(i,side)*2)}
       if(side>0&&(town===6||town===21))garland(i);
     }
     mute(false);
     if(i%9===0){
       const x=side*((town===null?23:33)+rnd()*8+(off?8:0)),bank=road(i,x);
       bank.yaw+=i*1.7+side;
       // Bare ground never rises above the snow that lies on it.
       const bare=16+rnd()*12,crest=12+rnd()*10;local(bank,0x7f97b5,-3,17,min(bare,crest+5),19,'hill');
       local(bank,0xe6f3ff,2,18.5,crest,20.5,'hill');
       for(let j=0;j<3;j++){
        const p=road(i+j*3.2-3,x+(chance(i,j+side)-.6)*7*side);p.y+=1.2+crest*.42;
        fir(p,4+chance(i,j+side*5)*4.5);
       }
     }
     if(i%18===0){
       const q=road(i,side*(63+50*rnd())),h=43+42*rnd();
       const k=min(1,(clear(q)-22)/33);
       q.yaw+=i*1.3;if(k>.3)rock(q,0,45*k,h*2*k,45*k,0xffffff,'alp');
     }
    }else{
     local(road(i,side*8.87),0x293147,-4.2,1.52,8.2,6.5);
     if(i%9===0){
      const onQuay=(i>102&&i<259)||(i>412&&i<636);
      if(side<0||onQuay)tower(i,side*(17+rnd()*8));
      else if(i%18===0){const h=5+rnd()*4;aside(i,side,()=>pine(road(i,10.4),h))}
     }
     mute(false);
     if(i%12===0){
      const hue=side>0?0x3ce9dc:0xf673e1;
      const reach=side*(36+rnd()*14),p=road(i,reach);
      const tall=23+rnd()*32;rock(p,tall*.25-2,7,tall*.5+16,8,0x252955,'tower');
      const q=road(i,side*(58+rnd()*30));
      const high=9+(28+rnd()*45)*.5;rock(q,high*.5-5,13,high+10,12,0x342d61,'tower');
      const r=road(i,side*(12+rnd()*20));
      place('box',hue,r.x,-.94,r.z,1+rnd()*6,.02,.14,r.yaw,0,0,true);
     }
    }
   }
 }
 // Repeating gates mark the station or the illuminated tunnel.
 for(const d of [135,360,608]){
  const count=ice?1:6;
  for(let j=0;j<count;j++){
    const along=d+j*6,neon=ice?0xf4ede1:(j%2?0xa786fd:0x35f0f3);
    for(const side of [-1,1]){
      at(along,side*8.67,4.1,.56,8.4,.71,ice?0x993e32:0x1a244b);
      at(along,side*8.31,4,.14,7,.42,neon,true);
      at(along,side*7.61,7,.29,3.26,.45,neon,true,side*.78);
    }
    at(along,0,8.47,17.92,1.1,.66,ice?hatch:0x262a51);
    at(along,0,7.87,17.21,.17,.58,neon,true);
    if(ice){
      at(along,0,9.12,18.3,.41,.98,0xe6faff);
      for(const x of [-6,-5,5,6])at(along,x,8.5,.51,1.08,.72,0xffefd7,true,.35);
    }
  }
 }
 if(!ice){
   for(let j=0;j<245;j++){
     const a=rnd()*PI*2,r=107+rnd()*60;
     stars.push([r*cos(a),28+rnd()*85,r*sin(a)]);
   }
 }
}
