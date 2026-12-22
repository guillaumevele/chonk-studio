import {drawPost} from './roofs.js';

// A roof guarantees a delivery. The shorter gold strip pays a chain bonus.
// The envelope moves on later roofs. The dotted landing mark is deterministic.
export const aimTicks=level=>114-level*11;
export function post({random,en,level,sound}){
  const origin=155,ticks=43,period=aimTicks(level);
  const s={en,level,t:0,phase:'wait',charge:0,x:origin,y:391,vy:0,hold:0,
    current:{x:140,y:391,w:232,n:0},previous:null,scroll:0,
    passed:0,score:0,chain:0,perfect:0,stamps:0,pass:false,saves:0,
    age:0,elapsed:0,pan:0,effect:'',gain:0,over:false,night:0,seed:random()};
  function roof(){
    const n=s.current.n+1;
    const w=213-15*level-Math.min(39,4*(n-1));
    // Each block of five has a short hop and a long leap, in seeded order.
    // The safe landing intervals are disjoint, even on the widest roofs.
    const beat=(n-1)%5;
    const shortFirst=(Math.floor(s.seed*65536)+Math.floor((n-1)/5))%2===0;
    const roll=random();
    const dx=beat===1||beat===2
      ? (beat===1)===shortFirst?Math.round(302+11*roll):Math.round(501+19*roll)
      : Math.round(312+154*roll);
    const y=n===1?334:Math.round(318+random()*118);
    const airship=n%5===4;
    // A glider rescue advances to another roof without delivering the letter.
    return {n,toCat:s.passed===4,x:s.x+dx,y:airship?303:y,w,airship,sign:random()<.5?1:-1,offset:random()*Math.PI*2}
  }
  s.next=roof();
  const travel=k=>{
    const f=(Math.max(0,k)%(2*period))/period;
    return f>1?2-f:f
  };
  function aim(k){return s.x+104+474*travel(k)}
  function altitude(){
    if(s.next.airship)s.next.y=303+37*Math.sin(s.t*.041+s.next.offset);
  }
  function box(t){
    const r=s.next;
    const offset=r.n<3?r.sign*.48:Math.sin(r.offset+t*(.023+.0025*level))*.54;
    return r.x+offset*r.w/2
  }
  function judge(at){
    const safe=Math.abs(at-s.next.x)<=s.next.w*.5-7;
    return {safe,exact:safe&&Math.abs(at-box(s.t))<=radius()}
  }
  const radius=()=>36-level*4;
  function launch(){
    // Resolve against the last marker the player actually saw.
    const dest=aim(s.hold),{safe,exact}=judge(dest);
    s.jump={x:s.x,y:s.y,dest,safe,exact,box:box(s.t),glide:!safe&&s.pass};
    s.phase='fly';s.elapsed=0;s.charge=0;sound('launch')
  }
  function land(){
    const j=s.jump;
    if(!j.safe&&!s.pass){
      s.phase='fall';s.elapsed=0;return
    }
    s.effect=j.safe?(j.exact?'letter':'roof'):'plane';
    if(!j.safe){
      s.x=s.next.x;s.saves++;s.pass=false;s.chain=0;
      s.gain=0;sound('rescue')
    }else{
      s.passed++;
      s.chain=j.exact?s.chain+1:0;
      if(j.exact){
        s.perfect++;s.stamps++;
        if(s.stamps===3){s.stamps=0;s.pass=true}
      }
      s.gain=j.exact?40+10*Math.min(6,s.chain):15;
      s.score+=s.gain;
      sound(j.exact?'bonus':'land')
    }
    s.y=s.next.y;s.vy=0;s.previous=s.current;s.current=s.next;
    s.current.sent=j.safe;s.next=roof();altitude();
    s.from=s.scroll;s.to=s.x-origin;
    s.age=0;s.hold=0;s.phase='rest';s.pan=0
  }
  function step(held){
    if(s.over)return;
    if(held||s.phase!=='wait'||!s.hold)s.t++;
    s.age++;
    if(s.phase==='wait'||s.phase==='rest')altitude();
    s.night+=(Math.min(1,s.passed/8)-s.night)*.02;
    if(s.phase==='rest'){
      const f=Math.min(1,Math.max(0,(s.age-9)/25));
      s.pan=f*f*(3-2*f);s.scroll=s.from+(s.to-s.from)*s.pan;
      if(s.age<34)return;
      s.phase='wait';s.scroll=s.to
    }
    if(s.phase==='wait'){
      if(held){
        const prev=s.hold?safeNow():false;
        s.hold++;s.charge=travel(s.hold);
        if(!prev&&safeNow())sound('aim')
      }else if(s.hold)launch()
    }else if(s.phase==='fly'){
      const j=s.jump,f=++s.elapsed/ticks;
      const y=j.y+(s.next.y-j.y)*f-4*155*f*(1-f);
      const glide=j.glide?Math.max(0,2*f-1):0;
      s.x=j.x+(j.dest-j.x)*f+(s.next.x-j.dest)*glide*glide*(3-2*glide);
      s.vy=(y-s.y)*60;s.y=y;
      if(s.elapsed===ticks)land()
    }else if(s.phase==='fall'){
      s.vy+=44;s.y+=s.vy/60;
      if(s.y>665){s.over=true;sound('loss')}
    }
  }
  function safeNow(){return judge(aim(s.hold)).safe}
  function read(){
    const q=s.phase==='wait'&&s.hold?judge(aim(s.hold)):null;
    const letters=en?'Mail ':'Plis ';
    return {score:s.score,passed:s.passed,perfect:s.perfect,chain:s.chain,stamps:s.stamps,
      pass:s.pass,saves:s.saves,phase:s.phase,x:s.x,y:s.y,over:s.over,
      safe:!!q?.safe,exact:!!q?.exact,held:s.hold>0,airship:s.next.airship,
      status:letters+s.passed+' · '+(s.pass?(en?'Glider':'Planeur'):(en?'Stamps ':'Timbres ')+s.stamps+'/3'),
      reason:en?'Missed the roof':'Toit manqué'}
  }
  function bot(){
    if(s.phase!=='wait')return false;
    return !s.hold||Math.abs(aim(s.hold)-box(s.t))>4;
  }
  function draw(c,time,quiet){
    const waiting=s.phase==='wait',dest=waiting?aim(s.hold):null;
    const q=waiting?judge(dest):{};
    drawPost(c,s,time,quiet,{...q,dest,box:s.phase==='fly'?s.jump.box:box(s.t),radius:radius()})
  }
  return {step,read,bot,draw}
}
