// One choreography for the two cameras. Resolve the outcome first, then sample
// an immutable turn. Never interrupt the HUD, input log or fixed-step simulation.
import {ink} from './embers.js';
import {counterTime} from './parry.js';
const {sin,cos,PI,abs,sqrt}=Math;
const unit=x=>Math.max(0,Math.min(1,x));
const phase=(t,a,b)=>unit((t-a)/(b-a));
const ease=x=>x*x*(3-2*x);
const tau=PI*2,cream='#fffbd8',amber='#ffbd47',mint='#73ffe3',lilac='#b498ff';
export const strikeTime=.198;
export function responds(d){
  return d.outcome!=='won'&&d.outcome!=='peace'&&(d.taken>0||
    d.last==='guard'&&d.previousMove==='storm'||d.last==='assist'&&d.previousMove!=='rest');
}
export function beat(d,age,reduced=false){
  if(age>=.7||reduced||d.outcome==='peace')return age;
  const reply=age>=.36;
  if(reply?!responds(d):!d.dealt&&d.last!=='strike')return age;
  const point=reply?counterTime:strikeTime,end=reply?.685:.355;
  if(age<point||age>=end)return age;
  const hold=reply?(d.previousMove==='storm'?.048:.024):d.last==='power'||d.outcome==='won'?.072:.027;
  // Hold only the contact pose. Catch up before the answer and next command.
  return point+(end-point)*phase(age,point+hold,end);
}
// Use the full turn for unopposed actions. The reply still lands at .447 s
// when the opponent can act. Keep the 42 simulation ticks intact.
export function actionAge(d,age){
  if(age>=.7||age<0||responds(d)||!(d.last==='power'||d.last==='assist'&&d.dealt))return age;
  return age<.51?age*.66:.3366+(age-.51)*(.7-.3366)/.19;
}
export function motion(d,t){
  const k=phase(t,.018,.198),u=ease(k),back=ease(phase(t,.249,.558));
  const vault=d.last==='assist'&&d.dealt?u*(1-back):0;
  const sweep=d.last==='power'?ease(phase(t,.082,.198))*(1-ease(phase(t,.236,.361))):0;
  return {vault,sweep,altitude:vault?sin(vault*PI)*32+vault*4:0};
}
export function battleTime(){
  let round=-1,began=-10;
  return (s,t)=>{
    const d=s.duel;
    if(round!==d.round){
      began=round>=0&&d.round>round&&d.last?t:-10;
      round=d.round;
    }
    if(began===-10)return 1;
    return s.timer===undefined?Math.max(0,t-began):(42-s.timer)/60;
  };
}
export function wake(g,age,pose,aid,at){
  const pixels=ink(g);
  g.save();
  const cream='#fffbd8';
  const poly=(points,col,alpha)=>{
    g.globalAlpha=unit(alpha);g.fillStyle=col;g.beginPath();
    for(const [a,b] of points)g.lineTo(a,b);
    g.closePath();g.fill();
  };
    const leap=ease(phase(pose,.018,.198)),recover=phase(age,.236,.524);
    const behind=1-recover;
    if(leap>0&&behind){
      pixels.wake(aid,at-13,leap,age,behind);
      for(let i=0;i<16;i++){
        const u=(i*.382+age*.43)%1;
        if(u>leap)continue;
        const x=aid+(at-aid-10)*u,y=86-34*sin(PI*u)+sin(i*13.4)*12-14*recover;
        poly([[x-4,y],[x,y-2],[x+5,y-3],[x+2,y]],i%2?'#99e77e':cream,behind);
      }
    }

  g.restore();
}
export function spells(g,d,age,pose,{x,y,target,block,aid=33,guarded,accent,hero,foe,includeWake=true}){
  if(age<0||age>=.70)return;
  const action=d.last,storm=d.previousMove==='storm',reply=responds(d);
  const power=action==='power',assist=action==='assist',strike=action==='strike';
  const defense=action==='guard'||assist,peace=d.outcome==='peace';
  const at=guarded?block:target;
  g.save();
  const pixels=ink(g);
  function stroke(points,col,width,alpha=1){
    if(alpha<=0||width<=0)return;
    g.globalAlpha=unit(alpha);g.strokeStyle=col;g.lineWidth=width;g.beginPath();
    for(const [a,b] of points)g.lineTo(a,b);
    g.stroke();
  }
  function poly(points,col,alpha=1){
    if(alpha<=0)return;
    g.globalAlpha=unit(alpha);g.fillStyle=col;g.beginPath();
    for(const [a,b] of points)g.lineTo(a,b);
    g.closePath();g.fill();
  }
  function glow(a,b,r,col,alpha){
    if(r<=0||alpha<=0)return;
    const gradient=g.createRadialGradient(a,b,0,a,b,r);
    gradient.addColorStop(0,col);gradient.addColorStop(.51,col+'71');gradient.addColorStop(1,col+'00');
    g.globalAlpha=unit(alpha);g.fillStyle=gradient;g.fillRect(a-r,b-r,2*r,2*r);
  }
  function star(a,b,r,col,alpha=1){
    const p=[];
    for(let i=0;i<8;i++){
      const radius=i%2?r*.24:r;
      p.push([a+cos(i*PI/4)*radius,b+sin(i*PI/4)*radius*1.25]);
    }
    poly(p,col,alpha);
  }
  function ribbon(fn,r,col,alpha=1){
    const near=[],far=[];
    for(let i=0;i<=24;i++){
      const u=i/24,[a,b]=fn(u),[p,q]=fn(u+.001);
      const n=(sin(u*PI)**.65)*r/(Math.hypot(p-a,q-b)||1);
      near.push([a+(q-b)*n,b+(a-p)*n]);far.push([a+(b-q)*n,b+(p-a)*n]);
    }
    poly(near.concat(far.reverse()),col,alpha);
  }
  function burst(a,b,dt,strong,cold){
    const p=dt/(strong?.232:.152);
    if(p<0||p>=1)return;
    const size=strong?1.28:.89,col=cold?mint:amber;
    const count=strong?12:7;
    const rise=1-(1-p)**3;
    glow(a,b,25*size,col,.54*(1-p));
    for(let i=0;i<count;i++){
      const angle=i*2.4+.22,dx=cos(angle),dy=sin(angle),r=(6+(13+i%4*3)*rise)*size;
      const xx=a+r*dx,yy=b+r*dy+8*p*p,tail=(1-p)*(i%3?7:13)*size;
      poly([[xx,yy],[xx-dx*tail+dy,yy-dy*tail-dx],[xx-dx*tail*1.42,yy-dy*tail*1.42],
        [xx-dx*tail-dy,yy-dy*tail+dx]],i%2?col:cream,1-p*p);
    }
    if(p<.62)star(a,b,(1-p/.62)*15*size,cream);
    if(strong&&p>.1){
      for(const sign of [-1,1])ribbon(u=>{
        const aa=u*2.6+.17+p*.43;
        return [a+sign*cos(aa)*rise*23,b+sign*sin(aa)*rise*23];
      },(1-p)*1.8,cream,1-p);
    }
  }
  // Crescent sweeps from the hand through the actual point of contact.
  function slash(a,b,dir,when,swing){
    const p=phase(swing,when-.105,when+.105);
    if(!p||p===1)return;
    const end=-1.52+3.09*p,start=Math.max(-1.81,end-1.74);
    const curve=(u,r)=>{
      const aa=start+(end-start)*u;
      return [a+dir*(cos(aa)*r-28),b+sin(aa)*24];
    };
    const f=Math.sin(PI*p);
    ribbon(u=>curve(u,27),4*f,dir>0?'#fc7748':'#7374ff',.85);
    ribbon(u=>curve(u,30),2.1*f,cream);
    ribbon(u=>curve(u,21),.8*f,dir>0?amber:lilac);
    // Exaggerate the glove for a few frames, then taper back to the wrist.
    if(p>.16&&p<.78){
      const ext=ease(phase(p,.16,.47))*(1-ease(phase(p,.53,.78)));
      const base=dir>0?hero+8:foe-8,span=dir*Math.min(29,abs(a-base));
      const end=base+span*ext,h=b+3-ext*5;
      const r=2+3.4*ext;
      const hull=[[base,b+2],[end-dir*r,h-r],[end+dir*2,h-r],
        [end+dir*r,h-r*.45],[end+dir*r,h+r*.6],[end,h+r],[base,b+5]];
      poly(hull,'#182042',ext);
      stroke([[base,b+2],[end-dir*4,h-1],[end+dir*2,h-2]],dir>0?amber:mint,1.6,ext);
      stroke([[end-dir*5,h-2],[end-dir*3,h+3]],'#fff9cd',1.1,ext);
    }
    if(p<.68){
      const [ax,ay]=curve(1,29);
      const hand=dir>0?hero+14:foe-14;
      stroke([[hand,b+2],[ax,ay]],dir>0?amber:lilac,2.4*f);
      stroke([[hand,b+2],[ax,ay]],cream,1.3*f);
    }
  }
  if(strike)slash(at,y,1,strikeTime,pose);
  if(reply&&!storm)slash(x,y,-1,counterTime,pose);
  // A low dash releases a sunbird. The afterimage trails the fist.
  if(power&&age<.435){
    const wind=ease(phase(age,0,.112)),charge=1-phase(age,.098,.192);
    const launch=ease(phase(pose,.095,.198)),fall=phase(age,.266,.421);
    const fade=1-fall,fire='#ff5a28';
    const sx=hero+15,sy=y-1;
    glow(sx,sy,35,fire,wind*charge);
    // Inward sparks signal the charge before the dash starts.
    for(let i=0;i<9;i++){
      const a=i*2.4,r=7+32*(1-wind);
      stroke([[sx+cos(a)*r,sy+sin(a)*r],[sx+cos(a)*(r+9),sy+sin(a)*(r+9)]],cream,1.3,charge*wind);
    }
    if(launch>0){
      const peak=wind*fade,end=at+2+fall*26,front=sx+(end-sx)*launch;
      glow(front,sy,33,'#ff912a',.59*peak);
      pixels.fire(Math.max(hero+3,sx-12),front,sy,age,peak);
      // The trailing sparks cross the ground behind the hero, below the eyes.
      for(let j=0;j<12;j++){
        const f=(j*.618+age*2.8)%1,h=102+(j%2?-1:1)*(6+j*1.17);
        const pos=hero-15-62*f;
        stroke([[pos,h],[pos-5-(j%4)*3,h+1]],j%3?amber:cream,1+j%2,peak*(1-f));
      }
      const after=phase(age,strikeTime,.426);
      if(after>0){
        const x=at+6,rad=36*(1-(1-after)**3);
        for(let i=0;i<7;i++){
          const a0=i*tau/7+after*.83;
          ribbon(k=>[x+cos(a0+.74*k)*rad*.53,y+sin(a0+.74*k)*rad],2.7*(1-after),i%2?cream:amber);
        }
      }
    }
  }
  if(assist&&d.dealt){
    // A companion leaps forward. Three separate talon marks replace a projectile.
    if(includeWake)wake(g,age,pose,aid,at);
    for(let j=-1;j<=1;j++){
      const life=phase(age,.136+.029*j,.356+.029*j);
      if(!life||life===1)continue;
      const swoop=k=>{
        const u=unit(life*1.7-.85*(1-k));
        return [at-14+30*u+j*7+6*sin(PI*u),y-23+43*u-j*2];
      };
      const w=sin(life*PI);
      ribbon(swoop,5*w,'#11798d');ribbon(swoop,3.7*w,mint);ribbon(swoop,1.9*w,cream);
    }
  }
  if(action==='guard'&&age<.663){
    const open=ease(phase(age,0,.149)),tuck=ease(phase(age,d.taken?.264:.527,d.taken?.387:.663));
    const u=open*(1-tuck);
    const rebound=sin(PI*phase(age,counterTime,.63));
    const cx=x-3-rebound*6,cy=y-1;
    const project=([dx,dy])=>[cx+dx*u,cy+dy*u];
    pixels.ripple(x,cy,phase(age,counterTime,.698));
    const vertices=[[-9,-19],[0,-28],[10,-20],[10,2],[6,16],[0,28],[-6,16],[-9,2]];
    const crest=vertices.map(project);
    poly(crest,'#003b68',.82*u);stroke([...crest,crest[0]],'#79fce7',2.4,u);
    for(let i=0;i<8;i++){
      const a=crest[i],b=crest[(i+1)%8];
      poly([[cx,cy],a,b],['#32bfcf','#adfff8','#1f7bb1','#378bc0'][i%4],(.51+.25*rebound)*u);
    }
    const gem=[[0,-16],[6,0],[0,17],[-6,0]].map(project);
    poly(gem,'#174671',u);stroke([...gem,gem[0]],cream,1.3,u);
    star(cx,cy,5*u,cream);
    for(const dir of [-1,1]){
      const f=phase(age,counterTime,.68);
      if(f>0&&f<1){
        const rad=12+45*sqrt(f);
        const arc=k=>[cx+rad*cos(k*1.24),cy+dir*rad*sin(k*1.24)];
        ribbon(arc,4*(1-f),mint);ribbon(arc,1.6*(1-f),cream);
        for(let j=0;j<6;j++){
          const [a,b]=arc((j+.25)/6);
          star(a,b,3*(1-f),j%2?cream:mint);
        }
      }
    }
  }
  if(d.dealt||strike&&guarded)burst(at,y,age-strikeTime,power||d.outcome==='won',assist||!d.dealt);
  // A compressed gust rolls off the opponent's leading hand. Its bright lip
  // reaches the contact plane exactly when parryFrame enters frame three.
  if(reply&&storm&&age>.255&&age<.614){
    const charge=ease(phase(age,.255,.321)),hit=phase(age,counterTime,.60);
    const travel=phase(age,.321,counterTime),p=travel*(.88+.12*travel);
    const start=foe-17,front=start+(x-start)*p;
    const rose='#ff437f',coral='#ff9061',dark='#8f2851';
    const swell=charge*(1-.83*phase(age,counterTime,.501));
    const radius=(8+14*Math.sqrt(p))*swell;
    if(age<.501){
      const fade=1-phase(age,counterTime,.501);
      const curl=(u,delay)=>{
        const a=(u-.5)*2.87;
        return [front+(1-cos(a))*radius*.81+delay,y+sin(a)*radius];
      };
      glow(front+6,y,22*swell,coral,.57*fade);
      if(travel>0){
        const span=Math.min(start-front,46);
        for(const side of [-1,1]){
          const stream=(u,k)=>[front+3+u*span,y+side*(4+sin(u*PI)*6+k*4-4*u)];
          ribbon(u=>stream(u,0),3.7*fade,rose,.67*fade);
          ribbon(u=>stream(u,1),1.2*fade,cream,.86*fade);
        }
        for(let i=0;i<5;i++){
          const u=(p*1.6+i*.39)%1;
          star(front+span*u,y+(i%2?1:-1)*(8+i*3),2.6*(1-u)*fade,cream);
        }
      }
      ribbon(u=>curl(u,1),6.1*swell,dark,fade);
      ribbon(u=>curl(u,1),5.2*swell,rose,fade);
      ribbon(u=>curl(u,-1),2.2*swell,cream,fade);
      ribbon(u=>curl(u,4),.9*swell,coral,fade);
      if(travel<1)star(front+2,y,6*swell,cream);
    }
    if(hit>0){
      const scatter=1-(1-hit)**2;
      for(let i=0;i<8;i++){
        const side=i%2?1:-1;
        const a=x+5+scatter*(13+i*3),b=y+side*(3+scatter*(12+i%4*6));
        const l=(1-hit)*6;
        poly([[a-l,b],[a,b-2],[a+l,b+side*l],[a,b+2]],i%3?coral:cream,1-hit);
      }
      if(defense)glow(x,y,24,mint,sin(hit*PI)*.37);
    }
  }
  if(d.taken)burst(x,y,age-counterTime,storm,false);
  // A pair of shoots opens into five-petalled flowers. Their petals lift away.
  if(d.healed>0&&age<.66){
    const rise=ease(phase(age,0,.33)),fade=1-phase(age,.39,.66);
    glow(hero,y+9,33,mint,.39*rise*fade);
    for(let n=0;n<3;n++){
      const q=phase(age,.045*n,.45+.048*n);
      const arc=k=>[hero+26*cos(k*tau),122+4*sin(k*tau)-10*n*q];
      ribbon(arc,1.6*sin(PI*q),n===1?cream:mint);
    }
    for(let n=0;n<12;n++){
      const q=phase(age,.017*n,.37+.021*n);
      const a=hero+(n%2?1:-1)*(15+13*sin(PI*q+n)),b=123-q*62;
      poly([[a-4,b+2],[a-1,b-2],[a+5,b-3],[a+2,b+1]],n%3?'#7ded98':cream,sin(q*PI));
    }
    for(const dir of [-1,1]){
      const pos=u=>[hero+dir*(15+9*sin(u*3.1)),123-u*54];
      ribbon(k=>pos(k*rise),1.25,mint,fade);
      for(let j=0;j<3;j++){
        const f=phase(age,.036+j*.068,.163+j*.068);
        if(!f)continue;
        const [a,b]=pos((.25+j*.355)*f);
        const sep=phase(age,.36,.66);
        for(let i=0;i<5;i++){
          const z=i*tau/5+dir*(.35+sep);
          const cx=a+cos(z)*(3+sep*10),cy=b+sin(z)*(3+sep*10)-12*sep;
          const petal=(dist,w)=>[cx+cos(z)*dist-sin(z)*w,cy+sin(z)*dist+cos(z)*w];
          const shape=[[-3,0],[0,-2.5],[3,-2],[4,0],[3,2],[0,2.5]].map(([u,v])=>petal(u*f,v*f));
          poly(shape,'#db5979',fade);poly(shape.map(([p,q])=>[p,q-1]),i%2?cream:'#ffb2b1',fade);
        }
        star(a,b,2.8*f,amber,fade);
      }
    }
  }
  if(peace){
    const q=ease(phase(age,0,.32)),lift=phase(age,.29,.7);
    for(const side of [-1,1]){
      const arc=u=>[160+side*(1-u)*55,95-26*sin(PI*u)-9*u];
      ribbon(k=>arc(Math.max(0,q-(1-k)*.49)),1.6,side>0?accent:mint,1-lift);
      const [a,b]=arc(q);star(a,b,4,cream,1-lift);
    }
    if(q===1){
      const a=160,b=90-22*lift,spread=ease(unit(lift*5)),fade=1-phase(lift,.76,1);
      glow(a,b,40,amber,.54*fade);
      for(const dir of [-1,1]){
        // Fans of folded paper. Each feather opens on a different beat.
        for(let i=0;i<6;i++){
          const angle=-.95+lift*.5+i*.207+.3*sin(lift*9-i*.14);
          const len=(35-i*3.3)*spread;
          const feather=(distance,offset)=>[a+dir*(cos(angle)*distance-sin(angle)*offset),b+sin(angle)*distance+cos(angle)*offset];
          const p=[feather(1,1),feather(len*.62,-4),feather(len,0),feather(len*.66,4)];
          poly(p,i%2?'#fff5bf':'#fffef2',fade);
          poly([p[0],p[2],p[3]],i%2?amber:'#ffbb82',.73*fade);
        }
        for(let k=0;k<8;k++){
          const v=(lift*1.2+k*.21)%1;
          star(160+dir*(20+v*34),90+sin(k*3)*18-v*28,3*sin(v*PI),cream,fade);
        }
      }
      star(a,b,9,cream,fade);
    }
  }
  g.restore();
}

// The projected layer is camera-aligned. It never writes depth or obscures the HUD.
export function spellLayer(T,scene,accent){
  const panel=document.createElement('canvas');panel.width=640;panel.height=400;
  const g=panel.getContext('2d');g.scale(2,2);
  const map=new T.CanvasTexture(panel);map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=false;map.minFilter=T.LinearFilter;
  const mesh=new T.Mesh(new T.PlaneGeometry(24,15),new T.MeshBasicMaterial({
    map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
  }));
  scene.add(mesh);mesh.renderOrder=10;mesh.position.z=6;
  // Composite the wake at world depth, behind all four moving rigs.
  let rear=null;
  return (d,age,pose,counter,hero,foe,calm)=>{
    mesh.visible=age<.70&&!calm;
    if(rear)rear.mesh.visible=false;
    if(!mesh.visible)return;
    if(d.last==='assist'&&d.dealt&&age<.524){
      if(!rear){
        const layer=document.createElement('canvas');layer.width=320;layer.height=200;
        const trail=new T.CanvasTexture(layer);trail.colorSpace=T.SRGBColorSpace;
        trail.generateMipmaps=false;trail.minFilter=trail.magFilter=T.NearestFilter;
        const plane=new T.Mesh(mesh.geometry,new T.MeshBasicMaterial({
          map:trail,transparent:true,depthWrite:false,toneMapped:false
        }));
        plane.position.z=.01;scene.add(plane);
        rear={mesh:plane,ctx:layer.getContext('2d'),trail};
      }
      rear.mesh.visible=true;rear.ctx.clearRect(0,0,320,200);
      wake(rear.ctx,age,pose,40,d.previousMove==='guard'?209:221);
      rear.trail.needsUpdate=true;
    }
    const px=x=>160+x*320/24;
    g.clearRect(0,0,320,200);
    spells(g,d,age,pose,{x:px(counter),y:91,target:221,block:209,guarded:d.previousMove==='guard',
      hero:px(hero),foe:px(foe),accent,aid:40,includeWake:false});
    map.needsUpdate=true;
  };
}
