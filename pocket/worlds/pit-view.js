import {green,quarters,strokes,pitting} from './pit.js';
import {modeller} from './kit.js';
// The garage has its own framing, props and dial. Nothing here runs without the crew rule.
const ease=(dt,k)=>1-Math.exp(-k*dt);
const working=s=>pitting(s)&&!s.dialog;

export function pitStage(T,scene,car,road){
 const wheels=car.userData.wheels,front=wheels.find(w=>w.k>0&&w.j<0),rear=wheels.find(w=>w.k>0&&w.j>0);
 const at=[front,rear].map(w=>w.pivot.position.clone()),R=at[0].y;
 const flat=(color,emissive=0)=>new T.MeshLambertMaterial({color,emissive});
 const steel=flat(0xc9d6e2),dark=flat(0x232d42),amber=flat(0xffac3a),red=flat(0xe4454f);
 const kit=new T.Group();car.add(kit);kit.visible=false;
 const add=(geometry,material,x,y,z,parent=kit)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;};
 const px=at[0].x+.8,pz=at[0].z-1.02;
 // A squat compressor, its piston and the hose which reaches the front valve.
 const model=modeller(T),painted=new T.MeshLambertMaterial({vertexColors:true,emissive:0x14100c}),{PI,cos,sin}=Math;
 const made=(draw,x,y,z)=>add(model(draw).solid,painted,x,y,z);
 made(k=>{
  k.lathe(0xffac3a,[0,0,0],[[0,.07],[.17,.07],[.215,.1],[.235,.15],[.235,.33],[.215,.38],[.16,.42],[.07,.44],[0,.44]],undefined,{seg:36});
  for(const y of [.15,.33])k.ring(0x232d42,[0,y,0],[.235,.013],[PI/2,0,0],{seg:36});k.rod(0x232d42,[0,.455,0],[.075,.05],undefined,{seg:20});k.rod(0xc9d6e2,[0,.49,0],[.055,.04],undefined,{seg:18});
  for(let j=0;j<3;j++){const a=j*2.1+.4;k.rod(0x232d42,[cos(a)*.17,.045,sin(a)*.17],[.045,.09],undefined,{seg:12})}
  // Its gauge faces the player.
  k.rod(0x232d42,[.245,.25,-.05],[.085,.05],[0,.35,-PI/2],{seg:24});k.rod(0xfff6df,[.262,.25,-.056],[.068,.04],[0,.35,-PI/2],{seg:24});k.box(0xe4454f,[.288,.262,-.064],[.006,.06,.012],[.6,.35,0],{cut:0});
 },px,0,pz);
 const piston=add(new T.CylinderGeometry(.032,.032,.3,24),steel,px,.55,pz);
 const grip=add(new T.CapsuleGeometry(.036,.3,8,20).rotateZ(PI/2),dark,px,.7,pz);
 const face=at[0].x+.2;
 const hose=new T.CatmullRomCurve3([[px,.31,pz+.2],[px+.02,.07,pz+.42],[face+.3,.05,at[0].z-.1],[face+.14,.17,at[0].z],[face,R-.1,at[0].z]].map(p=>new T.Vector3(...p)));
 const pipe=add(new T.TubeGeometry(hose,64,.026,16),dark,0,0,0);
 const swell=add(new T.SphereGeometry(.052,24,16),amber,0,0,0);
 // Spare tyres and the jack fill the garage side without hiding either job.
 const spare=model(k=>{
  const groove=[-.052,-.017,.017,.052].flatMap(y=>[[.325,y-.012],[.309,y-.007],[.309,y+.007],[.325,y+.012]]);
  k.lathe(0x2a3448,[0,1,0],[[.15,-.06],[.165,-.088],[.2,-.1],[.27,-.098],[.308,-.088],[.322,-.072],...groove,[.322,.072],[.308,.088],[.27,.098],[.2,.1],[.165,.088],[.15,.06]],undefined,{seg:44});
  k.ring(0xfff0cc,[0,1.099,0],[.236,.006],[PI/2,0,0],{seg:40});
  k.lathe(0xc9d6e2,[0,1,0],[[.155,.075],[.15,.085],[.14,.07],[.12,.03],[.05,.045],[0,.05]],undefined,{seg:32});
  for(let j=0;j<5;j++)k.ball(0x3a465c,[.088*cos(j*PI*.4),1.036,.088*sin(j*PI*.4)],[.05,.02,.05],undefined,{seg:10,rows:5});k.rod(0xe4454f,[0,1.05,0],[.028,.03],undefined,{seg:14});
 }).solid.translate(0,-1,0);
 for(const [i,turn] of [0,.4,-.3].entries()){const tyre=add(spare,painted,at[0].x+.98+.02*turn,.1+i*.196,.02+turn*.05);tyre.rotation.y=turn;}
 made(k=>{
  k.box(0xe4454f,[0,.075,0],[.22,.09,.72],undefined,{cut:.03});k.box(0x232d42,[0,.135,.2],[.12,.05,.26],undefined,{cut:.02});k.rod(0xc9d6e2,[0,.18,.27],[.05,.05],undefined,{seg:16});
  for(const x of [-.11,.11])for(const z of [-.27,.27])k.rod(0x232d42,[x,.045,z],[.045,.05],[0,0,PI/2],{seg:14});k.rod(0xc9d6e2,[0,.24,-.42],[.018,.5],[-.75,0,0],{seg:10});
 },at[1].x-.34,0,at[1].z-.45);
 const brace=new T.Group();kit.add(brace);
 for(const spin of [0,Math.PI/2])add(new T.CylinderGeometry(.027,.027,.66,28),steel,0,0,0,brace).rotation.x=spin;
 add(new T.CylinderGeometry(.05,.05,.17,32),amber,-.06,0,0,brace).rotation.z=Math.PI/2;
 for(const [y,z] of [[.33,0],[-.33,0],[0,.33],[0,-.33]])add(new T.SphereGeometry(.043,24,16),red,0,y,z,brace);
 // The escaped wheel is the same wheel, under a small marker that can be read from the kart.
 const runaway=new T.Group(),rolling=rear.rim.clone();runaway.add(rolling);runaway.visible=false;scene.add(runaway);
 const sign=new T.Mesh(new T.ConeGeometry(.24,.42,4),new T.MeshBasicMaterial({color:0xffdf8a}));sign.rotation.x=Math.PI;runaway.add(sign);
 let level=.12,turned=0,out=1,near=0,angle=0;
 const shot=new T.Vector3(),aim=new T.Vector3(),wantShot=new T.Vector3(),wantAim=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3();
 const shots=[
  [[face+2.02,1.02,at[0].z-1.62],[at[0].x-.05,.56,at[0].z+.22],46],
  [[face+2.12,1,at[1].z+1.3],[at[1].x-.05,.56,at[1].z-.2],44],
  [[0,1.4,-.62],[0,.92,-9],62]
 ];
 let fov=40,posed=false;
 return {
  // Runs after drive, which has just reset the car on the road.
  dress(s,mine,clock,dt){
   const pit=mine&&s.pit,busy=mine&&working(s);kit.visible=!!busy&&pit.job<2;
   for(const [i,w] of [front,rear].entries()){w.pivot.position.copy(at[i]);w.pivot.visible=true;w.pivot.rotation.z=0;w.rim.scale.setScalar(1);}
   runaway.visible=!!(pit&&pit.loose);
   if(!pit)return;
   if(busy){
    const pumping=pit.job===0,k=ease(dt||1,14);
    level+=((pumping?pit.level:pit.good[0]?.75:.4)-level)*k;turned+=(pit.turns-turned)*ease(dt||1,11);
    const fill=.84+.16*Math.min(1,level/green[0]),over=Math.max(0,level-green[1]);
    front.rim.scale.set(1+(1-fill)*1.3+over*1.6,fill+over*.5,fill+over*.5);front.pivot.position.y=at[0].y*(fill+over*.5);
    car.rotation.z-=(1-fill)*.2;
    out=Math.max(0,1-turned/quarters);
    rear.pivot.position.x=at[1].x+out*.15;rear.pivot.rotation.z=Math.sin(clock*9)*out*.05-out*.09;
    if(pit.job===1&&pit.angle!==null)angle+=Math.atan2(Math.sin(pit.angle-angle),Math.cos(pit.angle-angle))*ease(dt||1,20);
    brace.visible=pit.job===1;brace.position.set(rear.pivot.position.x+.29,at[1].y,at[1].z);brace.rotation.x=-angle;
    pipe.visible=pumping;
    const stroke=pumping&&pit.held?Math.abs(Math.sin(clock*11)):.12;piston.position.y=.44+stroke*.13;grip.position.y=piston.position.y+.15;
    swell.visible=pumping&&pit.held;if(swell.visible)hose.getPointAt((clock*2.1)%1,swell.position);
    // A finished job lifts the car once; a skipped one lets it drop.
    if(pit.rest>0)car.position.y+=Math.sin(Math.PI*Math.min(1,pit.rest/.55))*(pit.good.at(-1)?.055:-.018);
    return;
   }
   if(pit.good[1]===false&&!pit.home&&!pit.loose)rear.pivot.rotation.z=Math.sin(clock*17)*.1;
   if(pit.loose){
    const {d,x}=pit.loose,g=road(d,x);
    rear.pivot.visible=false;
    runaway.position.set(g.x,g.y+at[1].y,g.z);runaway.rotation.y=g.yaw;
    rolling.rotation.x=-d/at[1].y;rolling.rotation.z=Math.sin(clock*5)*.12;
    sign.position.y=1.15+Math.sin(clock*6)*.1;sign.rotation.y=clock*2;
   }
  },
  // Blend towards the job, then ease back into the chase as the crew lets go.
  frame(s,eye,dt,still){
   const busy=working(s);
   if(!busy&&near<.004){near=0;posed=false;return;}
   const [a,b,f]=shots[Math.min(2,s.pit?.job??2)];
   // A completed gesture keeps its framing for the short rest that shows the result.
   if(busy||!posed){wantShot.set(...a);wantAim.set(...b);}
   const k=still||!posed?1:ease(dt,7);shot.lerp(wantShot,k);aim.lerp(wantAim,k);fov+=((busy?f:fov)-fov)*k;posed=true;
   near=still?+busy:busy?near+(1-near)*ease(dt,6):near*Math.exp(-4.2*dt);
   const n=near*near*(3-2*near);
   p.copy(shot).applyQuaternion(car.quaternion).add(car.position);
   // Rise over the driver's head on the way back instead of passing through it.
   p.y+=Math.sin(Math.PI*n)*(busy?0:1.5);
   eye.getWorldDirection(q).multiplyScalar(6).add(eye.position);
   const chase=eye.position.clone();eye.position.lerpVectors(chase,p,n);
   q.lerp(p.copy(aim).applyQuaternion(car.quaternion).add(car.position),n);
   eye.lookAt(q);eye.fov+=(fov-eye.fov)*n;
  }
 };
}

const point=(r,a)=>`${(100+Math.sin(a)*r).toFixed(1)} ${(100-Math.cos(a)*r).toFixed(1)}`;
const arc=(r,a,b)=>`M${point(r,a)}A${r} ${r} 0 ${b-a>Math.PI?1:0} 1 ${point(r,b)}`;
const sweep=2.15,turn=level=>-sweep+2*sweep*Math.min(1,Math.max(0,level));

export function pitPanel(el){
 const dial=el('pitDial'),ice=el('pitIce'),g=ice.getContext('2d'),W=ice.width,H=ice.height;
 const sheet=Object.assign(document.createElement('canvas'),{width:W,height:H}),f=sheet.getContext('2d');
 let mode='',drawn=0,progress=1,frosted='',last=0,kept=0;
 function frost(){
  let seed=2212;const r=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  f.globalCompositeOperation='source-over';f.clearRect(0,0,W,H);
  const haze=f.createRadialGradient(W/2,H*.52,H*.1,W/2,H/2,W*.62);
  haze.addColorStop(0,'#cfe3f2d6');haze.addColorStop(.55,'#dcecf7ee');haze.addColorStop(1,'#f6fbff');
  f.fillStyle=haze;f.fillRect(0,0,W,H);
  // Feathered crystals grow inwards from the rim, where a real visor freezes first.
  const branch=(x,y,a,n,w)=>{
   if(n<5)return;const u=x+Math.cos(a)*n,v=y+Math.sin(a)*n;
   f.lineWidth=w;f.beginPath();f.moveTo(x,y);f.lineTo(u,v);f.stroke();
   for(let i=1;i<5;i++){const t=i/5,s=n*.42*(1-t*.6);for(const k of [-1,1]){f.lineWidth=w*.6;const bx=x+(u-x)*t,by=y+(v-y)*t;f.beginPath();f.moveTo(bx,by);f.lineTo(bx+Math.cos(a+k*1.02)*s,by+Math.sin(a+k*1.02)*s);f.stroke();}}
   if(r()<.7)branch(u,v,a+(r()-.5)*.8,n*.66,w*.8);
  };
  for(let i=0;i<74;i++){
   const e=r()*2*(W+H),[x,y,a]=e<W?[e,0,Math.PI/2]:e<W+H?[W,e-W,Math.PI]:e<2*W+H?[e-W-H,H,-Math.PI/2]:[0,e-2*W-H,0];
   f.strokeStyle=r()<.6?'#ffffffd0':'#a9c8e080';branch(x,y,a+(r()-.5)*1.1,26+r()*44,1+r()*1.4);
  }
  for(let i=0;i<260;i++){f.fillStyle=r()<.5?'#ffffff90':'#b7d2e666';f.fillRect(r()*W,r()*H,1+r()*2,1+r()*2);}
 }
 const row=k=>H*((k+.5)/strokes);
 function rub(k,from,to){
  const y=row(k),dir=k%2?-1:1,x=t=>dir>0?-30+(W+60)*t:W+30-(W+60)*t;
  f.globalCompositeOperation='destination-out';f.lineCap='round';
  for(const [width,alpha] of [[H/strokes*1.5,.35],[H/strokes*1.22,.7],[H/strokes,1]]){
   f.lineWidth=width;f.strokeStyle=`rgba(0,0,0,${alpha})`;f.beginPath();
   for(let i=0;i<=8;i++){const t=from+(to-from)*i/8,q=x(t);f[i?'lineTo':'moveTo'](q,y+Math.sin(t*Math.PI)*-9);}
   f.stroke();
  }
  f.globalCompositeOperation='source-over';return [x(to),y+Math.sin(to*Math.PI)*-9,dir];
 }
 function mitt(x,y,dir,color){
  g.save();g.translate(x,y);g.scale(dir,1);g.rotate(-.16);
  g.lineWidth=5;g.strokeStyle='#142239';g.lineJoin='round';
  g.fillStyle='#fff3da';g.beginPath();g.roundRect(-30,30,60,30,10);g.fill();g.stroke();
  g.fillStyle=color;g.beginPath();g.moveTo(-29,34);g.lineTo(-31,-10);g.quadraticCurveTo(-29,-44,2,-43);g.quadraticCurveTo(30,-42,29,-8);g.lineTo(27,34);g.closePath();g.fill();g.stroke();
  g.beginPath();g.ellipse(35,4,11,21,.55,0,Math.PI*2);g.fill();g.stroke();
  g.strokeStyle='#ffffff66';g.lineWidth=4;g.beginPath();g.moveTo(-17,-12);g.quadraticCurveTo(-15,-28,-2,-30);g.stroke();
  g.restore();
 }
 function paintDial(p){
  const next=p.job===0?'tyre':p.job===1?'wheel':'';
  if(next!==mode){
   mode=next;dial.toggleAttribute('hidden',!mode);
   const track=(a,b,color,w=17)=>`<path d="${arc(76,a,b)}" stroke="${color}" stroke-width="${w}" fill="none"/>`;
   if(mode==='tyre')dial.innerHTML='<circle cx="100" cy="100" r="96" fill="#101c32ee" stroke="#fff4" stroke-width="2"/>'+track(-sweep,sweep,'#ffffff2b')+track(turn(green[0]),turn(green[1]),'#55e4d3',23)+track(turn(green[1])+.05,sweep,'#e4454f')+'<g id="pitNeedle"><path d="M94 104L98 40Q100 34 102 40L106 104Z" fill="#fff9df"/></g><circle cx="100" cy="100" r="13" fill="#ffdf8a"/>';
   if(mode==='wheel')dial.innerHTML='<circle cx="100" cy="100" r="96" fill="#101c32ee" stroke="#fff4" stroke-width="2"/>'+Array.from({length:quarters},(_,i)=>`<path class="q" d="${arc(76,i*Math.PI*2/quarters+.07,(i+1)*Math.PI*2/quarters-.07)}" stroke="#ffffff2b" stroke-width="17" fill="none"/>`).join('')+'<g id="pitNeedle"><path d="M100 60A40 40 0 1 1 64 82" fill="none" stroke="#ffdf8a" stroke-width="10" stroke-linecap="round"/><path d="M104 41L104 79L78 60Z" fill="#ffdf8a" transform="rotate(8 100 60)"/></g>';
  }
  if(!mode)return;
  const needle=dial.querySelector('#pitNeedle');
  if(mode==='tyre')needle.style.transform=`rotate(${turn(p.level)}rad)`;
  else{needle.style.transform=`rotate(${p.angle??0}rad)`;dial.querySelectorAll('.q').forEach((q,i)=>q.setAttribute('stroke',i<Math.floor(p.turns+1e-6)?'#55e4d3':'#ffffff2b'));}
  dial.classList.toggle('good',p.rest>0&&p.good.at(-1)===true);dial.classList.toggle('bad',p.burp>0);
 }
 return function update(c,s,dialog,now=performance.now()){
  const p=c.id==='race'&&!dialog&&s.pit||null,dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  const wiping=!!p&&!p.done&&p.job>=2,haze=!!p&&p.done&&p.frost>.01,finishing=!!p&&p.done&&p.good[2]&&kept>0;
  el('pitHud').hidden=!(p&&!p.done)&&!haze&&!finishing;
  if(el('pitHud').hidden){mode='';dial.setAttribute('hidden','');frosted='';drawn=0;progress=1;kept=0;return;}
  if(p.done){mode='';dial.setAttribute('hidden','');}else paintDial(p);
  ice.hidden=!wiping&&!haze&&!finishing;if(ice.hidden)return;
  if(haze){
   if(frosted!=='rim'){frost();f.globalCompositeOperation='destination-out';const hole=f.createRadialGradient(W/2,H*.56,H*.2,W/2,H*.52,W*.58);hole.addColorStop(0,'#000');hole.addColorStop(.62,'#000000e8');hole.addColorStop(1,'#0000');f.fillStyle=hole;f.fillRect(0,0,W,H);f.globalCompositeOperation='source-over';frosted='rim';g.clearRect(0,0,W,H);g.drawImage(sheet,0,0);}
   ice.style.opacity=Math.min(1,p.frost*1.5).toFixed(2);return;
  }
  if(frosted!=='full'||p.wipes<drawn){frost();frosted='full';drawn=0;progress=1;kept=1;}
  // The last pass melts what is left before the car joins the lights.
  const clear=p.good[2]&&drawn>=strokes;
  if(clear||finishing)kept=Math.max(0,kept-dt*5);
  ice.style.opacity=kept.toFixed(2);
  let hand=null;
  if(drawn<p.wipes){
   if(progress>=1)progress=0;
   const from=progress;progress=Math.min(1,progress+dt/(p.wipes-drawn>1?.05:.12));hand=rub(drawn,from,progress);if(progress>=1)drawn++;
  }
  g.clearRect(0,0,W,H);g.drawImage(sheet,0,0);
  if(hand)mitt(...hand,c.color);
  else if(wiping&&p.rest<=0)mitt(drawn%2?W-52:52,row(Math.min(strokes-1,drawn))+Math.sin(now/260)*3,drawn%2?-1:1,c.color);
 };
}
