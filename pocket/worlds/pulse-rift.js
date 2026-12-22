// The ice comet, the crystal rift and the solar storm. The sky is one shader;
// everything that flies goes through the scene's own four instanced pools.
import {comet,trail,runLength,wind} from './pulse-secret.js';
import {floorY} from './pulse.js';
const {sin,cos,PI,max,min,abs,hypot}=Math;
export const riftUniforms=()=>({rift:{value:0},storm:{value:0},sway:{value:0},coma:{value:0},core:{value:0},wake:{value:1},high:{value:0},gash:{value:0}});
export const riftHead='uniform float rift,storm,sway,coma,core,wake,high,gash;float dice(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}';
export const riftSky=`
 if(storm>0.){
  vec2 p=(v-.5)*vec2(24.2,15.2)-vec2(0.,3.3);float r=length(p*vec2(.8,1.15)),a=atan(p.y,p.x);
  float arm=.5+.5*sin(a*5.+log(r+.3)*4.6-clock*1.1),fine=.5+.5*sin(a*23.+log(r+.3)*13.-clock*2.3);
  vec3 bow=.5+.5*cos(vec3(0.,2.1,4.2)+a*2.+r*.35-clock*.4);
  col+=(bow*vec3(.5,.75,.8)+vec3(.05,.1,.12))*pow(arm,3.)*(.55+.45*fine)*smoothstep(.6,3.,r)*exp(-r*.085)*1.05*storm*smoothstep(.12,.42,v.y);
  col+=vec3(.62,.9,.85)*exp(-r*1.25)*.5*storm;
 }
 if(coma>0.){
  // The comet's breath: a soft coma instead of a disc.
  vec2 p=(v-.5)*vec2(24.2,15.2)-vec2(core,high);float r=length(p),l=p.x*wake;
  if(l>0.){float w=.62*exp(-l*.2),q=p.y-.09*l-.13*sin(l*1.7-clock*6.),f=exp(-q*q/(w*w*.5))*smoothstep(0.,.7,l)*exp(-l*.24)*coma;
   col+=mix(vec3(.08,.72,.86),vec3(.5,.24,.95),smoothstep(.5,5.,l+.6*sin(q*9.+l*2.-clock*5.)))*f*.95+vec3(.8,1.,1.)*exp(-q*q/(w*w*.05))*smoothstep(0.,.7,l)*exp(-l*.6)*.5*coma;}
  col+=vec3(.1,.62,.78)*exp(-r*.95)*.95*coma+vec3(.5,.9,1.)*exp(-r*2.1)*.5*coma;
 }
 if(gash>0.){
  // The wound in the sky: a torn edge, light along the lip, depth inside.
  vec2 p=(v-.5)*vec2(24.2,15.2)-vec2(0.,5.15);float a=atan(p.y*3.,p.x);
  float r=length(p*vec2(.5,1.7))*(1.+.07*sin(a*5.+clock)+.045*sin(a*11.-clock*1.7)+.02*sin(a*23.));
  vec3 deep=mix(vec3(.62,1.,.96),vec3(.015,.12,.32),smoothstep(.02,.8,r));
  deep*=.86+.2*sin(a*13.+r*7.-clock*2.3)*smoothstep(.15,.6,r);deep+=vec3(.3,.9,1.)*exp(-abs(r-.98)*20.)*.8;
  col+=vec3(.16,.62,.74)*exp(-max(0.,r-1.)*2.6)*.6*gash;
  col=mix(col,deep,cov(r-1.)*gash);
 }
 if(rift>0.){
  vec2 p=(v-.5)*vec2(24.2,15.2)-vec2(sway,1.35);float r=length(p)+.02,a=atan(p.y,p.x)+.22*sin(clock*.5)+.5/r;
  float d=9./r+clock*5.2,s=fract(a/6.28318+.5)*13.,lane=floor(s),x=fract(s),off=dice(vec2(lane,3.))*3.,band=floor(d+off),y=fract(d+off);
  float h=dice(vec2(mod(lane,13.),mod(band,61.)));
  // Two facets per crystal, one catching the light, and a bright cut between them.
  float cut=x-(.28+.44*h)-(y-.5)*(.5-h)*.9,face=step(0.,cut);
  vec3 ice=mix(vec3(.035,.05,.24),mix(vec3(.02,.55,.62),vec3(.62,.16,.62),dice(vec2(lane,band+9.))),.18+.62*h);
  ice*=.62+.55*face;ice+=vec3(.5,.95,1.)*exp(-abs(cut)*26.)*.5;
  float edge=min(min(x,1.-x)*2.,min(y,1.-y)*1.4);ice*=smoothstep(0.,.09,edge)*.8+.2;
  float depth=smoothstep(.35,7.5,r);ice=ice*ice*1.25*(.12+.95*depth);
  float ribbon=pow(.5+.5*sin(a*3.+d*.45-clock*1.7),9.);ice+=vec3(.12,.9,.68)*ribbon*depth*.55;
  ice+=vec3(.75,1.,.95)*exp(-r*1.05)*1.5+vec3(.2,.45,.8)*exp(-r*.34)*.6;
  float gate=smoothstep(rift*17.,rift*17.-2.2,r);
  col=mix(col,ice,gate);col+=vec3(.6,1.,.93)*exp(-abs(r-rift*17.+1.)*1.7)*step(rift,.985);
 }`;
export function riftArt({put,line,box,gem,ball,ring,c,depths}){
 const path=trail(c.seed),ink=0x140f38,ice=0x7ff6ff,milk=0xfffbe6,gold=0xffc83d,teal=0x1f9fc2,violet=0x8f5bff,pink=0xff7ac8;
 const crystal=(x,y,z,k,lean,hue)=>{
  // Five prisms around a core, each with a lit and a shaded side, then the rock they grew from.
  for(let i=0;i<5;i++){
   const a=lean+(i-2)*.52,h=k*(1.75-.3*abs(i-2)),w=k*.52,cx=x+sin(a)*h*.45,cy=y+cos(a)*h*.45;
   const o=z+[0,2,4,3,1][i]*.02;
   put(gem,ink,cx,cy,o,w*1.24,h*1.12,-a,.004);put(gem,hue,cx,cy,o+.005,w,h,-a,.004);
   put(gem,ice,cx-w*.1*cos(a),cy+w*.1*sin(a),o+.01,w*.46,h*.8,-a,.004);put(gem,milk,cx-w*.12*cos(a)+sin(a)*h*.1,cy+w*.12*sin(a)+cos(a)*h*.1,o+.015,w*.13,h*.46,-a,.004);
  }
  put(ball,ink,x,y-k*.02,z+.105,k*1.16,k*.5,-lean,.004);put(ball,0x2a2468,x,y,z+.11,k*1.04,k*.38,-lean,.004);
  for(let i=0;i<4;i++)put(gem,i%2?hue:ice,x+k*(i-1.5)*.24,y+k*(.06+.05*(i%2)),z+.115+i*.003,k*.2,k*.34,(i-1.5)*-.35-lean,.004);
 };
 const shard=(x,y,z,k,t,i)=>{
  const turn=sin(t*3+i);put(ring,gold,x,y,z-.03,k*2.5+.1*sin(t*5+i),k*2.5+.1*sin(t*5+i));put(gem,0x8a3d12,x,y,z,k*1.12*max(.3,abs(turn)),k*1.9);put(gem,gold,x,y,z+.02,k*.94*max(.26,abs(turn)),k*1.66);put(gem,milk,x-k*.1*turn,y+k*.12,z+.04,k*.34,k*.98);
 };
 return (s,t,still)=>{
  const z=s.secret,k=comet(s);
  depths.coma.value=k?1:0;depths.gash.value=z.open&&!z.visits&&!z.run?.94+(still?0:.06*sin(t*3)):0;
  if(k){
   const dx=sin(s.tick*.0105+s.phase+1.57)>0?-1:1,x=k.x+(z.flash&&!still?.08*sin(z.flash*3):0),y=k.y;
   for(let i=0;i<13;i++){const u=i/13;if(i%2)put(gem,milk,x+dx*(1+u*5.4),y+.55*sin(i*2.3+t*2)*(.4+u),-3.7,.16*(1-u)+.05,.16*(1-u)+.05,t+i)}
   depths.wake.value=dx;depths.core.value=x;depths.high.value=y;
   // Crystals round a ball of ice, lit from above, with its craters.
   for(let i=0;i<9;i++){const a=i*PI*2/9+t*.5,r=.74,l=.86+.2*sin(i*2.7),w=.4+.1*cos(i*1.9);put(gem,ink,x+cos(a)*r,y+sin(a)*r*.86,-3.3+i*.004,l+.16,w+.12,a,.003);put(gem,i%2?ice:0x58c8ef,x+cos(a)*r,y+sin(a)*r*.86,-3.25+i*.004,l,w,a,.003);put(gem,milk,x+cos(a)*(r+.06),y+sin(a)*(r+.06)*.86,-3.2+i*.004,l*.6,w*.22,a,.003)}
   put(ball,ink,x,y,-3.1,1.72,1.52);put(ball,z.flash?milk:0x2f8fc0,x,y,-3.05,1.6,1.4);put(ball,z.flash?milk:0x5fcdf0,x-.07,y+.07,-3,1.36,1.18);put(ball,z.flash?milk:0xa8f2ff,x-.17,y+.17,-2.95,.92,.78);put(ball,milk,x-.3,y+.32,-2.9,.34,.24,.5);
   for(const [u,v,r] of [[.36,-.2,.3],[-.12,-.38,.22],[.3,.26,.17],[-.45,-.12,.16]]){put(ball,0x2a7fb4,x+u,y+v,-2.86,r,r*.84);put(ball,0x7fe0fa,x+u+r*.07,y+v-r*.09,-2.83,r*.76,r*.6)}
   for(let i=z.hp;i<4;i++){const a=i*2.2+.4;line(0x1b2a78,x+cos(a)*.15,y+sin(a)*.12,x+cos(a)*.76,y+sin(a)*.62,-2.6,.07);line(0x1b2a78,x+cos(a)*.55,y+sin(a)*.42,x+cos(a+.5)*.72,y+sin(a+.5)*.56,-2.6,.05)}
  }
  if(z.open&&!z.visits&&!z.run){
   // The wound in the sky waits above the fight.
   const p=still?0:.12*sin(t*3);for(let i=0;i<9;i++){const a=i*PI*2/9+t*.3,r=1.25+p,X=cos(a)*r*1.9,Y=5.15+sin(a)*r*.62,k=.8+.3*sin(i*2.3);put(gem,ink,X,Y,-4,.86*k+.14,.36,a);put(gem,i%2?ice:violet,X,Y,-3.96,.86*k,.27,a);put(gem,milk,X-.03,Y+.03,-3.92,.5*k,.07,a)}
  }
  if(z.run){
   // Everything leaves one point and lands on the ship's own line.
   const vx=1.1*sin(t*.35),vy=1.35;
   for(const p of path){
    const left=(p.at-z.run)/60;if(left>2.4||left<-.22)continue;
    const q=1/(1+max(-.18,left)*2.6),far=min(1,(2.4-left)*3),x=vx+(p.x-vx)*q,y=vy+(floorY-vy)*q,order=.3+q*.9;
    for(const [j,w] of p.rocks.entries())crystal(vx+(w-vx)*q,vy+(floorY-.7-vy)*q,order+j*.14,1.75*q*far,.12*(w>p.x?1:-1),(p.i+j)%2?teal:violet);
    if(p.i>=z.next)shard(x,y,order+.3,.82*q*far,t,p.i);
   }
   if(!still)for(let i=0;i<34;i++){const u=((t*1.35+i*.381)%1)**2,a=i*2.4,r=.6+13*u;put(gem,i%4?ice:milk,vx+cos(a)*r,vy+sin(a)*r*.8,.2,.08+.9*u,.035+.03*u,Math.atan2(sin(a)*.8,cos(a)))}
   if(z.glad)for(let i=0;i<8;i++){const u=1-z.glad/18,a=i*PI/4;put(gem,i%2?gold:milk,s.x+cos(a)*(.7+1.7*u),floorY+.3+sin(a)*(.7+1.7*u),2.4,.42*(1-u),.12,a)}
   if(z.bump&&!still)for(let i=0;i<9;i++){const u=1-z.bump/34,a=i*.7;put(gem,i%2?ice:violet,s.x+cos(a)*(.5+2.2*u),floorY+sin(a)*(.5+1.8*u)-u*u,2.4,.34*(1-u),.2*(1-u),a+u*6)}
  }
  if(z.twin&&!z.run)for(const d of [-1,1]){put(gem,ink,s.x+d*.42,floorY+.5,.7,.34,1.05);put(gem,gold,s.x+d*.42,floorY+.52,.76,.22,.86);put(ball,milk,s.x+d*.42,floorY+.92,.8,.14,.14)}
  const w=wind(s);
  if(s.stage===2&&!s.choice&&s.queenPhase>1&&!still)for(let i=0;i<46;i++){
   const lane=(i*.618)%1,speed=.8+.7*((i*.377)%1),x=((i*3.1+t*speed*(w>0?9:-9))%25+25)%25-12.5,y=-5+lane*10.5,k=min(1,abs(w)*24);
   put(gem,[ice,0xb7ffdf,pink,milk][i%4],x,y,-1.5,(1.1+1.7*speed)*k,.05+.03*lane);
  }
 };
}
