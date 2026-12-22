// Everything a car leaves on the road: rubber, smoke, a cast shadow or a neon
// underglow. It reads the game state and never writes it, so replays still match.
const RUBBER=1400,PUFFS=360,LIFE=1.15,STEP=.55;
const hash=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));

export function roadMarks(T,scene,road,{ice,night,lap,geometry,fleet,tracks}){
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ink=ice?[.10,.20,.34]:night?[.035,.03,.10]:[.085,.09,.135];
 const paint=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
   polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});

 // One ribbon section: two road points in, two out, with a weight at each end.
 function section(pos,col,o,a,b,wa,wb,width){
   const at=(p,side,k)=>{
     const x=p.x+Math.cos(p.yaw)*side*width,z=p.z-Math.sin(p.yaw)*side*width;
     pos[o*3+k*3]=x;pos[o*3+k*3+1]=p.y+.027;pos[o*3+k*3+2]=z;
   };
   at(a,-1,0);at(a,1,1);at(b,1,2);at(a,-1,3);at(b,1,4);at(b,-1,5);
   for(let k=0;k<6;k++){
     const j=(o+k)*4;col[j]=ink[0];col[j+1]=ink[1];col[j+2]=ink[2];
     col[j+3]=k===2||k===4||k===5?wb:wa;
   }
 }
 function ribbon(count){
   const geo=new T.BufferGeometry(),pos=new Float32Array(count*18),col=new Float32Array(count*24);
   geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,4));
   const mesh=new T.Mesh(geo,paint);mesh.frustumCulled=false;mesh.renderOrder=1;scene.add(mesh);
   return {geo,pos,col,mesh};
 }

 // Laps driven before yours: braking lines into each bend, slides through it,
 // wheelspin on the grid. The road looks used from the very first frame.
 if(!tracks){
   const runs=[];
   for(let d=6;d<lap-30;d+=9){
     const bend=road(d+16,0).curve??0,hard=clamp((Math.abs(bend)-.007)/.013);
     const n=hard>.08?(hash(d,2)<.35+hard*.6?2:1):hash(d,5)<.16?1:0;
     for(let k=0;k<n;k++){
       const from=(hash(d,k+11)-.5)*8.6,swing=-Math.sign(bend||1)*(1.1+2.7*hash(d,k+21))*hard;
       runs.push({d:d+hash(d,k+31)*7,length:9+hash(d,k+41)*(12+17*hard),x:from,to:from+swing,
         weight:(.30+.42*hash(d,k+51))*(.55+.45*hard),both:hash(d,k+61)<.74});
     }
   }
   for(let i=0;i<6;i++)runs.push({d:lap-9-i*4.1,length:7+3*hash(i,1),x:i%2?2.3:-2.3,to:(i%2?2.3:-2.3)+(hash(i,4)-.5)*.8,weight:.74,both:true});
   const sections=[];
   for(const r of runs)for(const wheel of r.both?[-.8,.8]:[.8]){
     const n=Math.ceil(r.length/1.1);let last=null;
     for(let i=0;i<=n;i++){
       const u=i/n,ease=u*u*(3-2*u),p=road(r.d+r.length*u,clamp(r.x+(r.to-r.x)*ease+wheel,-6.25,6.25));
       const w=r.weight*Math.min(1,u*5)*Math.min(1,(1-u)*2.4);
       if(last)sections.push([last.p,p,last.w,w]);last={p,w};
     }
   }
   const old=ribbon(sections.length);
   sections.forEach(([a,b,wa,wb],i)=>section(old.pos,old.col,i*6,a,b,wa,wb,.125));
 }

 const fresh=ribbon(RUBBER);let head=0,used=0;
 fresh.geo.setDrawRange(0,0);
 const smoke=plume(T,scene,{shade:ice?0x9fbcd8:night?0x5b4a9e:0xb9a9c9});
 const cloud=ice?[0xffffff,0xd5e8f7]:night?[0xff8fd0,0x86e4ff]:[0xfffaf0,0xe9e2dc],dust=ice?[0xf5fbff,0xc9dff0]:night?[0x8d79c8,0x6fb9e6]:[0xf0cf94,0xdfb878];
 const puffs=Array.from({length:PUFFS},()=>({born:-9}));let next=0;
 const tint=new T.Color();

 let glow=null;
 if(night){
   const n=64,px=new Uint8Array(n*n*4);
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const r=Math.hypot((i+.5)/n-.5,(j+.5)/n-.5)*2,o=4*(j*n+i),v=255*clamp(1-r)**1.6;
     px[o]=px[o+1]=px[o+2]=v;px[o+3]=255;
   }
   const map=new T.DataTexture(px,n,n);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
   glow=fleet.map((car,i)=>{
     const m=new T.Mesh(new T.PlaneGeometry(5.4,7.4),new T.MeshBasicMaterial({map,color:i%2?0xff3f9f:0x26c9ff,transparent:true,opacity:.62,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
     m.rotation.x=-Math.PI/2;m.position.y=-.012;m.renderOrder=2;car.add(m);return m;
   });
 }

 const memory=[];let lastAge=-1,lastD=0;
 return (s,cover)=>{
   const reset=s.age<lastAge||s.d<lastD-3||s.age-lastAge>.6;
   if(cover||reset){
     memory.length=0;
     if(s.age<lastAge||s.d<lastD-3){head=used=0;fresh.geo.setDrawRange(0,0);for(const p of puffs)p.born=-9}
   }
   const dt=s.age-lastAge;lastAge=s.age;lastD=s.d;
   fresh.mesh.visible=!cover;smoke.visible=!cover&&!calm;
   if(cover)return;
   const cars=[s,...s.cars];let dirty=false;
   if(dt>0&&!reset)for(const [i,p] of cars.entries()){
     const speed=p.v??p.speed,kart=!!p.kart,bend=Math.abs(road(p.d,0).curve??0),m=memory[i]??={d:p.d,v:speed,clock:0,wheels:null,w:0};
     const braking=clamp(((m.v-speed)/dt-9)/16);m.v=speed;
     const slide=p.slip?.92:clamp((bend*speed*speed-10)/9)*.62;
     const load=speed<5?0:Math.max(slide,braking*.85,p.stun>0?.8:0,clamp((Math.abs(p.dx)-4.6)/4)*.6);
     const ahead=((p.d-s.d+lap*1.5)%lap)-lap/2,near=ahead>-14&&ahead<75;
     m.w+=(load-m.w)*Math.min(1,dt*14);
     if(!tracks&&p.d-m.d>=STEP){
       m.d=p.d;
       const axle=p.d-(kart?.925:1.26),half=kart?.79:.836,now=[-half,half].map(x=>road(axle,p.x+x));
       if(m.wheels&&(m.w>.07||m.ink>.07))now.forEach((q,k)=>{
         section(fresh.pos,fresh.col,head*6,m.wheels[k],q,m.ink*.86,m.w*.86,kart?.15:.17);
         head=(head+1)%RUBBER;used=Math.min(RUBBER,used+1);dirty=true;
       });
       m.wheels=now;m.ink=m.w;
     }
     const verge=Math.abs(p.x)>5.75&&speed>9,burn=Math.max(p.slip?1:0,braking*.8,p.stun>0?.7:0,slide>.4?.45:0);
     m.clock+=dt;
     if(!calm&&!tracks&&near&&(burn>.2||verge)&&m.clock>(i?.05:.017)){
       m.clock=0;
       const sand=verge&&burn<=.2;
       for(const side of sand?[Math.sign(p.x)]:[-1,1]){
         const q=puffs[next];next=(next+1)%PUFFS;
         Object.assign(q,{born:s.age,d:p.d-(kart?.98:1.3),x:p.x+side*.82,side:side*(.2+.75*hash(next,5)),v:speed,
           size:(sand?.8:.86+.62*burn)*(.7+.6*hash(next,3)),spin:hash(next,7)*6.28,rise:.5+.7*hash(next,1),
           dense:sand?.5:.42+.4*burn,tint:(sand?dust:cloud)[hash(next,9)<.6?0:1]});
       }
     }
   }
   if(dirty){
     fresh.geo.attributes.position.needsUpdate=true;fresh.geo.attributes.color.needsUpdate=true;
     fresh.geo.setDrawRange(0,used*6);
   }
   let n=0;
   for(const q of puffs){
     const t=s.age-q.born;if(t<0||t>LIFE)continue;
     const u=t/LIFE,d=q.d+q.v*.42*(1-Math.exp(-t/.5));
     // Thin out before reaching the lens, so smoke never hides the road ahead.
     const behind=s.d-d,room=s.rear?1:clamp((5.2-behind)/2.4);
     const fade=q.dense*Math.min(1,u*9)*(1-u)**1.35*room;if(fade<.012)continue;
     const size=q.size*(.42+1.5*(1-(1-u)**2)),p=road(d,q.x+q.side*t*1.9);
     smoke.puff(n++,p.x,p.y+size*.34+t*q.rise,p.z,size,q.spin+t*(q.side>0?.5:-.5),fade,tint.setHex(q.tint));
   }
   smoke.draw(n);
 };
}

// Tyre smoke: soft puffs that face the lens, lit from above and mauve beneath.
function plume(T,scene,{shade}){
 const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1);
 geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);
 const at=new T.InstancedBufferAttribute(new Float32Array(PUFFS*4),4),look=new T.InstancedBufferAttribute(new Float32Array(PUFFS*2),2),
   hue=new T.InstancedBufferAttribute(new Float32Array(PUFFS*3),3);
 geo.setAttribute('at',at);geo.setAttribute('look',look);geo.setAttribute('hue',hue);geo.instanceCount=0;
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{shade:{value:new T.Color(shade)}},
   vertexShader:`attribute vec4 at;attribute vec2 look;attribute vec3 hue;varying vec2 v;varying vec2 l;varying vec3 h;
void main(){v=position.xy*2.;l=look;h=hue;vec4 c=viewMatrix*vec4(at.xyz,1.);c.xy+=position.xy*at.w*vec2(1.3,1.);gl_Position=projectionMatrix*c;}`,
   fragmentShader:`uniform vec3 shade;varying vec2 v;varying vec2 l;varying vec3 h;
float lobe(vec2 c,float r){vec2 d=v-c;return max(0.,1.-dot(d,d)/(r*r));}
void main(){float s=l.x,m=lobe(vec2(0.),.72);
for(int i=0;i<5;i++){float a=s+float(i)*1.2566;m+=lobe(vec2(cos(a),sin(a))*(.40+.08*sin(s*3.+float(i)*2.)),.46+.09*cos(s*5.+float(i)));}
float edge=smoothstep(.04,1.5,m)*smoothstep(1.,.35,length(v));if(edge*l.y<.008)discard;
float light=smoothstep(-.8,.55,v.y+.1*(m-.8));
gl_FragColor=vec4(mix(shade,h,light),edge*l.y);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));
 mesh.frustumCulled=false;mesh.renderOrder=4;scene.add(mesh);
 return {puff(i,x,y,z,size,spin,fade,c){at.setXYZW(i,x,y,z,size);look.setXY(i,spin,fade);hue.setXYZ(i,c.r,c.g,c.b)},
   draw(n){geo.instanceCount=n;at.needsUpdate=look.needsUpdate=hue.needsUpdate=true}};
}
