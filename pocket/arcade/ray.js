import {drawRay} from './ocean.js';

// The leading edge, crest and trailing edge use the same slope as the artwork.
export function reefTop(r,x) {
  return 260-r.h+Math.max(0,Math.abs(x-r.x)-9)*1.12;
}
export function ray({random,en,level,sound}) {
  const x=170, sea=260, floor=494, dt=1/60;
  const s={x,y:278,vy:0,depth:0,lift:0,down:false,flight:false,cargo:0,
    score:0,streak:0,passed:0,travel:0,speed:210+level*16,over:false,reason:'',
    time:0,rocks:[],food:[],trail:[],splashes:[],text:[],wings:0,
    stars:0,sky:[],shield:false,saves:0,saveAge:10,litAge:10,landing:10,collectAge:10,
    sunlight:0,bestSky:0};
  let index=0;
  const offset=random();
  function stock(cx) {
    const n=index++,h= n===0 ? 41 : 42+Math.min(30,n*3)+random()*(21+level*4);
    s.rocks.push({x:cx,h,n,w:37+h*.26,paid:false,crown:n%3===2});
    const dip=n===0?offset*29:random()*40,side=n%3;
    // A lower, richer shoal and a high-value airborne pearl.
    for(let i=0;i<6;i++)s.food.push({x:cx-543+i*40,y:sea+54+dip+Math.sin((i+1)*.43)*128,
      value:1,phase:random()*6.28,sky:false});
    s.food.push({x:cx+14,y:sea-h-65,value:side===2?3:2,phase:0,sky:true});
  }
  stock(757+offset*28);
  function spray(a,kind,n=12){
    for(let i=0;i<n;i++){
      const v=Math.sin(i*53+s.time)*130;
      s.splashes.push({x,y:a,vx:v-66,vy:kind===0?-120-Math.abs(v):v,
        age:0,max:.31+i*.017,kind});
    }
  }
  function tag(label,y){s.text.push({x,y,age:0,label});}
  function settleSky(delta){
    for(const a of s.sky)a.age+=delta;
    s.sky=s.sky.filter(a=>a.age<1.6);
  }
  function step(held) {
    if(s.over)return;
    const edge=!held&&s.down;
    s.down=held;
    s.time+=dt;
    s.landing+=dt;s.litAge+=dt;s.saveAge+=dt;s.collectAge+=dt;
    s.sunlight+=(Math.min(1,s.stars/16)-s.sunlight)*.024;
    settleSky(dt);
    s.speed=210+level*16+Math.min(80,s.passed*5);
    const d=s.speed*dt;
    s.travel+=d;
    s.wings+=held?.128:.084;
    for(const a of s.text){a.age+=dt;a.y-=.91;a.x-=.4;}
    s.text=s.text.filter(a=>a.age<.84);
    for(const a of s.splashes){a.age+=dt;a.x+=dt*(a.vx-s.speed*.6);a.y+=dt*a.vy;a.vy+=dt*(a.kind?170:590);}
    s.splashes=s.splashes.filter(a=>a.age<a.max);
    for(const a of s.trail)a.x-=d;
    s.trail.unshift({x,y:s.y});s.trail.length=Math.min(48,s.trail.length);
    if(s.flight){
      s.vy+=(held?2150:1320)*dt;
      s.y+=s.vy*dt;
      if(s.y>=sea){
        spray(sea,0,20);
        s.flight=false;s.y=sea+1;s.depth=0;
        if(held){s.vy=337;s.streak=Math.min(4,s.streak+1);s.landing=0;sound('land',s.streak)}
        else{s.vy=82;s.streak=0;s.cargo=Math.floor(s.cargo*.5);}
      }
    }else{
      if(held){
        s.vy=Math.min(470,s.vy+1600*dt);
        if(s.vy>0)s.lift=0;
      }else if(edge&&s.y>sea+2){
        s.lift=Math.min(765,230+s.depth*2.35)*(1-.029*s.cargo);
        s.vy=-s.lift*.68;
      }else if(s.lift){
        s.vy=Math.max(-s.lift,s.vy-1010*dt);
      }else{
        s.vy+=((sea+21-s.y)*42-s.vy*11)*dt;
      }
      s.y+=s.vy*dt;
      if(s.y>=floor){s.y=floor;s.vy=0;}
      s.depth=Math.max(s.depth,s.y-sea);
      if(s.y<=sea){
        s.y=sea;
        s.flight=true;
        s.vy=-Math.max(165,s.lift||-s.vy);
        s.lift=0;s.depth=0;
        sound('launch');spray(sea,0);
      }
    }
    for(const p of s.food){
      p.x-=d;
      if(!p.taken && Math.hypot((p.x-x)*.76,p.y-s.y)<(p.sky?41:39)){
        p.taken=true;
        s.cargo=Math.min(8,s.cargo+p.value);
        s.collectAge=0;sound(p.sky?'bonus':'collect',s.cargo);
        if(p.sky)spray(s.y,1,7);
      }
    }
    s.food=s.food.filter(p=>p.x>-24&&!p.taken);
    for(const r of s.rocks){
      r.x-=d;
      const dx=x-r.x;
      // The visible bright leading edge is also the boundary under water.
      const hit=Math.abs(dx)<r.w+9 && s.y+13>=reefTop(r,x);
      if(r.saved)continue;
      if(hit&&s.shield){
        // Consume one shield for the whole reef, never a clear or points.
        r.saved=true;s.shield=false;s.saves++;s.saveAge=0;
        s.streak=0;s.cargo=0;s.flight=true;s.lift=0;s.depth=0;
        s.y=Math.min(sea-r.h-33,s.y);s.vy=-310;
        sound('rescue');spray(s.y,1,25);tag(en?'Saved!':'Sauvé !',Math.max(46,s.y-56));
        continue;
      }
      if(hit){
        s.over=true;
        s.reason=dx>0?(en?'You dived too soon':'Plonge un peu plus tard'):
          (s.y>sea+33||s.vy<0?(en?'Release earlier':'Relâche plus tôt'):(en?'Dive deeper before launch':'Prends plus de profondeur'));
        sound('loss');return;
      }
      if(!r.paid&&dx>r.w+10){
        r.paid=true;s.passed++;
        const earned=s.cargo?(3+s.cargo*s.cargo)*(s.streak+1)*(r.crown?2:1):1;
        // A rich haul lights two stars. Every six stars draw a guardian.
        const gain=s.cargo>=5?2:s.cargo?1:0;
        for(let i=0;i<gain;i++){
          s.sky.push({index:s.stars++,x,y:s.y,age:-i*.12});
          if(s.stars%6===0){
            s.shield=true;s.litAge=0;sound('sky',s.stars/6);
          }else sound('star',s.stars);
        }
        s.score+=earned;s.cargo=0;tag('+'+earned,Math.max(48,s.y-46));
        spray(s.y,1,12);
      }
    }
    s.rocks=s.rocks.filter(r=>r.x>-100);
    const last=s.rocks.at(-1);
    if(last.x<650)stock(last.x+670+random()*366);
  }
  // A short timing cue for the first two reefs. Leave a margin for release.
  function cue(){
    if(!s.down||s.passed>=2||s.flight||s.vy<0||s.depth<178||level===3)return false;
    const next=s.rocks.find(r=>!r.paid&&!r.saved);
    if(!next)return false;
    const v=Math.min(765,230+s.depth*2.35)*(1-.029*s.cargo);
    const lead=(s.depth/(.84*v)+v/1320)*s.speed;
    const delta=next.x-x-lead;
    return delta<s.speed*.154&&delta>-s.speed*.06;
  }
  function read(){
    return {score:s.score,over:s.over,reason:s.reason,
      stars:s.stars,shield:s.shield,saves:s.saves,
      status:(s.shield?(en?'Shield':'Bouclier'):(en?'Stars ':'Étoiles ')+s.stars%6+'/6')+(s.streak?'  ×'+(s.streak+1):''),
      passed:s.passed,cargo:s.cargo,streak:s.streak,x:s.x,y:s.y,flight:s.flight,vy:s.vy,cue:cue(),
      next:s.rocks.find(r=>!r.paid&&!r.saved)?.x};
  }
  function bot(direct=false){
    const next=s.rocks.find(r=>!r.paid&&!r.saved);
    if(!next)return true;
    if(s.flight)return s.vy>0 && s.y>190 && (direct||next.x>x+170);
    if(s.lift)return false;
    if(!direct && s.time>.04 && s.y<312 && next.x-x>600 && s.vy>=-20)return false;
    const v=Math.min(765,230+s.depth*2.35)*(1-.029*s.cargo);
    const lead=(s.depth/(.84*v)+v/1320)*s.speed;
    return s.depth<214 || next.x-x>lead;
  }
  return {read,step,bot,settleSky,rememberSky:count=>{s.bestSky=count},
    draw:(c,t,q)=>drawRay(c,s,t,q,reefTop,cue()?(en?'Release!':'Lâche !'):'')};
}
