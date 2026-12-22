// Dream Claw. Coordinates refer to the centre of the open jaws.
// The curve used by the fur is also the collision surface.
export function claw({random,en,level,sound}) {
  const tau=Math.PI*2, sin=Math.sin, cos=Math.cos, max=Math.max, min=Math.min;
  const ink='#411938',milk='#fff2ca',red='#cb2342',gold='#ffbd44';
  const home=115, left=106, right=694;
  let x=400,y=home,v=1,phase='swing',tick=0,stage=1,points=0,strikes=0;
  let frames=2700,combo=0,over=false,was=false,bag=null,delay=0,blink=0,flare=0;
  let prizes=[],puffs=[],label='',lx=0,ly=0,life=0,deep=false,bonuses=0;
  let fed=0,purr=0,breathTime=0;
  const breath=(after=0)=>sin((breathTime+after)*(.029+.003*level+.001*min(stage,8)));
  function fur(u) {
    const d=Math.abs(u-400);
    return 361+breath()*(16+level*3)+.00158*d*d-111*Math.exp(-(((d-265)/45)**2));
  }
  function stock(){
    const rare=random()<.5?1:3;
    // Alternate banks. The carp only appears after the first clear, when
    // the player has already had time to learn how the winch behaves.
    const carp=stage===1?-1:stage%2?0:4;
    prizes=[];
    for(let i=0;i<5;i++){
      const kind=stage===1&&i===2?0:i===rare?2:(i+stage)%2;
      prizes.push({x:128+i*136+(stage===1&&i===2?0:Math.round((random()-.5)*24)),
        y:kind===2?282:(kind===1?283:236)+Math.round((random()-.5)*14),
        kind,carp:i===carp,value:[10,25,60][kind]});
    }
  }
  stock();
  const speed=()=>3.6+min(1,(stage-1)*.16);
  // Wide enough to pick at the inner edge of either jaw. Keep a little
  // more slack on easy, but never let two prize zones overlap.
  const reach=()=>48-level*3;
  const under=()=>prizes.find(p=>Math.abs(p.x-x)<=reach());
  const fall=()=>{
    const p=under();
    if(!p||y<p.y-34)return 4.2;
    // Give the player time to react to the second, deeper target.
    if(p.kind===2)return extra() ? .6+level*.15 : 3.25;
    if(p.carp)return .72+level*.15;
    return 2.05+level*.24;
  };
  const goldStar=()=>prizes.find(p=>p.kind===2);
  const pawTop=()=>338+76*max(0,min(1,(breath()+.2)*1.6));
  const surface=()=>{
    const p=goldStar();
    return p&&Math.abs(p.x-x)<=45?min(fur(x),pawTop()):fur(x);
  };
  // A shallow grip always takes the star. Reach for the charm below it
  // during the inhale to claim both in the same trip.
  const extra=()=>y>=322&&y<=358;
  const sweet=p=>p.carp&&Math.abs(y-p.y)<=18-level*2;
  const cash=p=>p.carp&&strikes>0&&y<p.y-18+level*2;
  const deeper=p=>p?.kind===2&&y<322&&breath(Math.ceil((322-y)/3.25)+1)>.14;
  // One launch frame, 32 free descent frames, then 23 across the star.
  const opening=()=>breath(phase==='swing'?56:Math.ceil((248-y)/4.2)+24)>=.18;
  function target(){
    const p=under();
    if(!p||y+18>=surface())return;
    if(Math.abs(p.y-y)<=37-level*2||p.kind===2&&y>p.y&&y<=358)return p;
  }
  function spark(u,w,color){
    for(let i=0;i<14;i++){
      const a=i*tau/14,r=2+(i*7%5);
      puffs.push({x:u,y:w,vx:r*cos(a),vy:r*sin(a)-1,n:27,color});
    }
  }
  function note(text){label=text; lx=x; ly=y; life=44}
  function step(held){
    if(over)return;
    tick++;
    // Slow the whole breathing cycle during the grab, including collisions.
    breathTime+=phase==='down'&&under()?.kind===2&&extra() ? .1 : 1;
    const pressed=held&&!was;
    was=held;
    blink=max(0,blink-1); flare=max(0,flare-1); life=max(0,life-1);purr=max(0,purr-1);
    for(const p of puffs){p.x+=p.vx;p.y+=p.vy;p.vy+=.19;p.n--}
    puffs=puffs.filter(p=>p.n>0);
    if(phase==='swing'){
      if(pressed){phase='down';deep=false;sound('launch')}
      else {
        x+=v*speed();
        if(x>=right||x<=left){v*=-1;x=min(right,max(left,x))}
      }
    } else if(phase==='down'){
      const aligned=under();
      if(held){
        // The sliding head settles over the selected pendant as it descends.
        if(aligned)x+=max(-2,min(2,aligned.x-x));
        y+=fall();
      }
      if(y+18>=surface()){
        strikes++;blink=46;combo=0;delay=11;phase='lift';
        spark(x,y+20,'#ff665e');note(en?'Ouch!':'Aïe !');sound('hit');
      }else if(!held){
        bag=target()||null;delay=5;phase='lift';
        if(bag){
          prizes=prizes.filter(p=>p!==bag);
          combo=min(combo+1,4);
          deep=bag.kind===2&&extra();
          if(deep){bonuses++;frames=min(3600,frames+180)}
          const meal=sweet(bag),sold=cash(bag);
          const soothed=meal&&strikes>0;
          if(meal){fed++;if(soothed)strikes--}
          if(meal||deep){purr=78;sound('purr')}
          const gain=bag.value*combo+(deep?100:0)+(sold||meal&&!soothed?50:0);
          points+=gain;flare=17;
          spark(x,y,meal?'#9fffe0':gold);
          note('+'+gain+(deep?'  +3 s':soothed?(en?'  −1 hit':'  −1 choc'):''));
          sound(bag.kind===2||meal||sold?'bonus':'collect');
        }else{
          combo=0;note(en?'Miss':'Raté');
        }
      }
    } else if(delay>0)delay--;
    else {
      y=max(home,y-(bag?6.6-bag.kind*.55:9));
      if(y===home){
        bag=null; phase='swing';
        if(!prizes.length){
          const seconds=10-level*2;
          stage++;frames=min(3600,frames+seconds*60);stock();sound('bonus');
          note('+'+seconds+' s');spark(x,y,milk);
        }
      }
    }
    if(--frames<=0||strikes===3){over=true;sound('loss')}
  }
  function read(){
    const s=Math.ceil(frames/60),p=phase==='down'?target():null;
    const star=p?.kind===2;
    return {score:points,over,status:s+' s · '+strikes+'/3'+(combo>=2?' · ×'+combo:''),
      reason:strikes>=3?(en?'The cat woke up!':'Le chat se réveille !'):(frames<=0?(en?'Time’s up':'Temps écoulé'):''),
      stage,frames,strikes,phase,x,y,combo,bonuses,fed,remaining:prizes.length,
      cashReady:!!p&&cash(p),carpReady:!!p&&sweet(p),carpHold:!!p?.carp&&!strikes&&y<p.y-18+level*2,
      ready:!!p,deeper:deeper(p),bonusReady:star&&extra()};
  }
  function bot(){
    const p=prizes.find(p=>Math.abs(p.x-x)<=23);
    if(phase==='swing'){
      // Wait for the first charm instead of taking the shallow star every time.
      if(p?.kind===2&&!bonuses&&frames>900&&!opening())return false;
      return !!p&&!was;
    }
    if(phase==='down'&&p){
      if(p.kind===2&&y>255)return deeper(p);
      return y<p.y-(p.carp?5:15);
    }
    return false;
  }
  function draw(c,t,quiet){
    const sec=quiet?0:t,night=stage%2===0,dawn=stage>1&&!night;
    const jade='#73ffbb';
    const rect=(u,w,a,b,r,color)=>{
      c.fillStyle=color;c.beginPath();c.roundRect(u,w,a,b,r);c.fill();
    };
    const oval=(u,w,a,b,color,rot=0)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(u,w,a,b,rot,0,tau);c.fill();
    };
    function path(d,color,weight=0){
      const shape=new Path2D(d);
      if(weight){c.lineWidth=weight;c.strokeStyle=color;c.stroke(shape)}
      else{c.fillStyle=color;c.fill(shape)}
    }
    function grad(top,end,...colors){
      const g=c.createLinearGradient(0,top,0,end);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
    }
    function star(u,w,r,col){
      c.save();c.translate(u,w);c.scale(r,r);
      path('M0 -1Q.1 -.13 .8 0Q.1 .13 0 1Q-.1 .13 -.8 0Q-.1 -.13 0 -1',col);c.restore();
    }
    c.save();c.lineCap='round';c.lineJoin='round';
    rect(0,0,800,600,0,night?grad(0,440,'#110f39','#343c80','#5e70ab','#cb91a4'):
      dawn?grad(0,440,'#1c5168','#49b2bc','#ffd5a1','#ffeabf'):
      grad(0,440,'#6d284d','#dc5461','#ffa963','#ffe1a0'));
    // Sunset behind the lacquered cabinet.
    const sun=night?624:564,r=night?59:90;
    const glow=c.createRadialGradient(sun,177,r*.8,sun,177,r*1.72);
    glow.addColorStop(0,night?'#bfebff8c':'#ffb94598');glow.addColorStop(1,'#ffcb5400');
    oval(sun,177,r*1.73,r*1.73,glow);
    oval(sun,177,r,r,night?'#fff7dd':'#ffe9a8');
    if(night){
      for(let j=0;j<35;j++){
        const u=(j*239)%682+58,w=65+j*73%215;
        if(Math.hypot(u-sun,w-177)>75)star(u,w,2.7+1.6*sin(j+sec*2),'#fff9decc');
      }
      oval(606,151,12,10,'#eae2d0');oval(633,146,6,6,'#eae2d0');oval(593,170,7,5,'#eae2d0');
    }
    for(let i=0;i<8;i++){
      const u=(i*173+sec*4)%1000-140,w=100+(i*47)%180;
      const mist=night?'#b4d7ff32':'#fff0bb66';
      rect(u,w,125,6,3,mist);rect(u+40,w-7,37,8,4,mist);
    }
    path('M0 398L191 305L301 199L357 199L466 289L699 383L800 364V600H0Z',night?'#373364':dawn?'#688791':'#bd5b67');
    path('M235 263L301 199H357L430 266L378 243L390 267L335 234L310 271L313 247Z',night?'#adbfe0':dawn?'#edfff2':'#ffd4ae');
    path('M0 284Q73 261 172 349Q275 296 399 350Q509 310 605 341Q705 255 800 296V580H0Z',night?'#252048':dawn?'#346472':'#883758');
    if(night){
      for(const u of [88,184,706]){
        const w=u===184?100:156;
        rect(u-2,49,4,w-49,1,ink);
        oval(u,w,33,39,'#ff9b4825');oval(u,w,17,25,ink);
        oval(u,w,14,22,grad(w-21,w+21,'#d12145','#ffce60','#ea354a'));
        rect(u-9,w+20,18,5,2,gold);rect(u-3,w+25,6,15,2,red);
      }
    }
    for(const u of [34,762]){
      c.save();c.translate(u,0);
      rect(-3,185,6,170,3,ink);
      for(let j=0;j<4;j++){
        const w=226+j*34,dx=35+11*j;
        rect(-dx*.65,w,dx*1.3,36,1,'#672747');
        for(let k=-1;k<=1;k++)rect(k*14-3,w+8,6,13,1,'#feb268');
        path('M0 '+(w-26)+' Q'+dx*.62+' '+(w-1)+' '+dx+' '+(w-9)+' L'+(dx-9)+' '+(w+3)+' H'+(9-dx)+' L'+(-dx)+' '+(w-9)+' Q'+(-dx*.62)+' '+(w-1)+' 0 '+(w-26),ink);
      }c.restore();
    }
    if(!quiet)for(let i=0;i<20;i++){
      const a=sec+i*39;oval((i*146+sec*18)%820,60+(i*53+sec*31)%363,5,2,'#ffd7bc94',a);
    }
    // Plush sleeper. The ears move with the forehead.
    const head=fur(400),hot=blink>0||over&&strikes>=3;
    const ready=phase==='down'?target():null;
    const locked=phase==='lift'?null:under();
    const charm=ready?.kind===2&&extra();
    const wait=deeper(ready)||(ready?.carp&&!strikes&&y<ready.y-18+level*2);
    const signal=wait?milk:charm||ready&&cash(ready)?gold:ready?jade:milk;
    const rumble=purr&&!quiet?sin(tick*.7)*min(2,purr/8):0;
    const shock=quiet?0:blink/46;
    const flinch=shock*shock*sin((46-blink)*.35);
    const prize=goldStar();
    const b=breath();
    c.beginPath();c.moveTo(32,600);
    for(let u=32;u<=768;u+=2)c.lineTo(u,fur(u));
    c.lineTo(768,600);c.closePath();
    c.fillStyle=night?grad(head-10,584,'#7894b9','#494178','#221c40'):
      dawn?grad(head-10,584,'#ffb474','#ca6053','#752d48'):grad(head-10,584,'#865581','#512b59','#2a1c3e');c.fill();
    c.save();c.clip();c.fillStyle='#2d173c65';
    for(const p of prizes){
      for(let i=-30;i<=30;i+=2){
        const u=p.x+i;
        c.fillRect(u,fur(u),2,18*Math.sqrt(1-i*i/961));
      }
    }
    c.restore();
    c.strokeStyle=ink;c.lineWidth=8;c.stroke();
    c.save();c.translate(400,head);
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      const twitch=hot?19+flinch*14:rumble*3+(dir*(x-400)>150&&phase==='down'?10:0);
      path('M226 64Q262 '+(-43+twitch)+' 275 34L304 106Q270 74 226 64','#ef7781');
      path('M237 52L258 '+(19+twitch*.52)+'L260 36L274 31L278 63Z','#a33a5c');
      path('M221 75Q245 45 284 71L257 64L261 76L240 67Z',night?'#a1a7ce':dawn?'#ffc18d':'#ac6993');
      path('M216 109L260 111L225 125M216 137L258 142L219 150','#391e49');
      // Move the eye just clear of the lifted paw on the same side.
      const covered=prize&&dir*(prize.x-400)>0;
      c.save();c.translate((covered?-9:0)+dir*flinch*4,rumble-6*flinch);
      oval(111,107,53,35,night?'#a6aedb':dawn?'#ffbf95':'#995781',-.12);
      oval(151,133,33,13,'#ec829b',-.12);
      path('M135 130L131 137M149 128L145 135M163 126L159 133','#ffd3b7',3);
      if(hot){
        const gaze=111+dir*(x-400)/36;
        oval(111,98,36,42,milk);oval(gaze,94,25,32,ink);
        oval(gaze-7,81,8,10,'white');oval(gaze+9,103,4,4,milk);
        oval(gaze+6,115,9,3,'#dc917aaa');
      }else if(purr){
        path('M77 106Q104 67 145 100',ink,11);
        star(160,77,13,gold);
      }else if(locked?.carp&&phase==='down'&&dir*(x-400)>0){
        oval(111,100,36,17,milk);oval(122,98,18,16,ink);oval(126,91,5,5,milk);
      }else{
        const lid=127+6*b;
        path('M74 98Q106 '+(lid+9)+' 147 91','#ffbb94',10);
        path('M74 98Q106 '+lid+' 147 91',ink,12);
        path('M135 100L155 100',ink,7);
      }
      if(strikes>0&&!purr)path('M82 61L134 '+(46-4*strikes),ink,8);
      c.restore();
      c.translate(0,rumble);
      const flick=18*flinch+3*b;
      path('M181 119Q205 109 242 '+(110-flick)+'M184 132Q222 128 252 '+(135-flick)+'M179 145L230 '+(164-flick),'#ffdfbfe6',4);
      c.restore();
    }
    c.translate(0,rumble-5*flinch);
    oval(0,139,84,53,'#ffe2bc');
    for(const dir of [-1,1]){
      oval(dir*47,126,37,33,'#ffe2bc');
      for(const [u,w] of [[48,121],[62,131],[43,137]])oval(dir*u,w,3,3,'#ce866e');
    }
    oval(0,125,16,10,ink);
    oval(-3,122,6,2,'#cd7180');
    path('M0 134C-3 167 -39 161 -44 148M0 134C3 167 39 161 44 148',ink,6);
    if(hot){
      oval(0,168,16,12+5*shock,ink);
      oval(0,174,10,5,'#ff7782');
    }
    else if(purr){
      oval(0,165,14,14,'#de5072');rect(-1,152,2,13,1,'#8b3151');
      for(const u of [-63,63])star(u,85,12,milk);
    }
    else {
      const r=8+12*(1+b),u=17+4*b,w=119-r;
      const bubble=c.createRadialGradient(u-5,w-4,0,u,w,r);
      bubble.addColorStop(0,'#defafa60');bubble.addColorStop(.82,b>.4?'#74ffdad6':'#acd7f59c');
      bubble.addColorStop(1,'#eaffff');
      oval(u,w,r,r,bubble);oval(u-r*.33,w-r*.5,r*.28,r*.15,'white',-.39);
      oval(u+r*.43,w+r*.43,r*.1,r*.1,milk);
    }
    // Three warning lamps in the fur.
    for(let i=-1;i<=1;i++)star(i*32,42-Math.abs(i)*3,i?13:18,i+1<strikes?'#ff5257':'#ffd472');
    c.restore();
    for(let i=0;i<2;i++)for(let j=0;j<20;j++){
      const u=(j*257)%837,w=530+i*40+(j*67)%36;
      oval(u,w,36,23,ink);oval(u,w-5,33,21,'#e78338');oval(u,w-11,32,16,gold);
      rect(u-12,w-14,24,7,3,'#c7723a');
    }
    const retract=bag?.kind===2&&!quiet?Math.min(1,(17-flare)/16):1;
    for(const u of [200,600]){
      if(prize&&(prize.x<400)===(u<400))continue;
      const drop=retract<1&&(bag.x<400)===(u<400)?100*(1-retract):0;
      oval(u,567+drop,98,48,ink);oval(u,560+drop,94,46,'#ffdbb9');
      for(const d of [-27,27])oval(u+d,580+drop,4,19,'#cd8d7f');
    }
    // Gold-edged porcelain side rails and illuminated countdown.
    for(const u of [0,748]){
      rect(u,0,52,600,0,ink);rect(u+4,0,44,600,0,red);
      rect(u+9,4,7,594,3,'#ff8270');rect(u+37,3,5,590,2,gold);
      for(let j=0;j<8;j++){
        oval(u+24,80+j*64,10,10,'#871932');oval(u+24,78+j*64,7,7,j%2?milk:gold);
      }
    }
    rect(0,0,800,57,0,ink);rect(0,0,800,39,0,red);
    rect(38,11,724,14,7,ink);rect(41,14,718*frames/3600,8,4,frames<360?'#ff6960':gold);
    rect(50,41,700,7,3,'#e1c2a3');
    rect(0,574,800,26,0,ink);rect(0,579,800,21,0,red);
    rect(38,583,724,5,2,'#ff9b74');
    // Keep the first three charms on the rim between boards.
    for(let i=0;i<3;i++){
      const u=400+(i-1)*38;
      oval(u,585,15,15,ink);
      if(i<bonuses){
        oval(u,585,12,12,gold);star(u,585,10,ink);
      }else oval(u,585,9,9,'#803649');
    }
    function jewel(p,u,w){
      c.save();c.translate(u,w);
      const col=['#48e6cc','#71c8ff','#ffc432'][p.kind];
      if(p.kind===2) {
        for(let i=0;i<8;i++){
          c.rotate(tau/8);rect(-3,-47,6,8,3,milk);
        }
      }
      c.rotate(quiet?0:.075*sin(sec*3+p.x));
      if(p.carp){
        c.scale(p.x<400?1:-1,1);
        const fish='M-17 -6Q9 -38 33 -3Q22 28 -17 9L-36 19L-30 1L-36 -17Z';
        path(fish,ink,11);path(fish,milk,5);path(fish,grad(-22,17,'#41f3c7','#009c84','#a3ffdb'));
        path('M1 -16Q-5 -3 3 14L18 10Q12 2 15 -15Z',milk);
        oval(18,-3,5,5,ink);oval(19,-4,2,2,milk);
        path('M-17 1Q-9 -6 2 3L-9 11Z',gold);
        star(-24,-23,10,milk);c.restore();return;
      }
      const d=p.kind===0?'M-30 -8L-16 -23H16L30 -8L0 25Z':p.kind===1?'M-26 -13L0 -29L26 -13V13L0 29L-26 13Z':'M0 -31L12 -13L32 -8L20 9L20 28L0 21L-20 28L-20 9L-32 -8L-12 -13Z';
      path(d,ink,10);path(d,milk,5);path(d,col);
      path('M-17 -8L0 -20L17 -8L0 14Z','#ffffff92');
      path('M-17 -8L0 14L17 -8L0 -4Z','#54175c43');
      if(!p.kind){
        path('M-28 -8H28L0 24L16 -7H-16L0 24Z','#32238044');
        path('M-15 -21L-9 -8L0 -21L11 -8L16 -21','#fffbd9ac',2);
      }else if(p.kind===1)path('M-24 -11L-13 9L0 28L24 11L2 15L-11 0Z','#373b9169');
      star(-11,-11,10,'white');c.restore();
    }
    function medal(u,w){
      oval(u,w+2,32,29,ink);oval(u,w+2,28,24,'#c55836');
      oval(u,w-2,28,24,grad(w-26,w+22,milk,gold,'#ffd56d'));
      oval(u,w-2,23,19,'#9b253e');
      c.font='900 21px system-ui';c.fillStyle=milk;c.textAlign='center';c.fillText('100',u,w+5);
    }
    if(prize||retract<1){
      const source=prize||bag;
      const a=source.x<400?-1:1;
      const ease=prize?0:retract*retract*(3-2*retract);
      const u=source.x+(400+a*200-source.x)*ease,w=pawTop()+(525-pawTop())*ease;
      const open=w>376;
      // The charm sits behind a furry paw. Its top follows the collision
      // surface, exposing the charm as the breath bubble grows.
      if(prize){
        medal(u,346);
        if(open){star(u-36,347,14,milk);star(u+34,335,11,milk)}
      }
      c.save();c.translate(u,w);c.scale(a,1);
      if(ease>.55)c.globalAlpha*=max(0,(1-ease)/.45);
      const base=574-w;
      const arm='M-42 41Q-51 -6 -20 5Q-4 -5 14 4Q46 -3 48 32Q'+(106-55*ease)+' '+base*.6+' '+(125-74*ease)+' '+base+'H'+(38-87*ease)+'Q'+(25-68*ease)+' '+base*.47+' -42 41Z';
      path(arm,ink,8);path(arm,grad(0,base,'#ffecbc','#ffbc9b','#865581','#512b59'));
      path('M-20 6Q-13 12 -14 27M14 5Q21 14 17 26','#c3736d',5);
      oval(3,55,20,14,'#ec837d',-.15);
      for(const d of [-22,0,22])oval(d,36+Math.abs(d)*.18,7,8,'#ec837d');
      oval(0,51,10,4,'#ffb8a2',-.24);
      c.restore();
      // The gate anticipates the paw at arrival, not just its current position.
      if(prize&&locked===prize&&y<322){
        const dive=ready?deeper(ready):opening();
        for(const d of [-1,1]){
          c.save();c.translate(u+d*43,346);c.scale(d,1);
          const cue=dive?'M-8 -22L0 -15L8 -22M-8 -8L0 -1L8 -8':'M-6 -16L6 -4M6 -16L-6 -4';
          path(cue,ink,10);path(cue,dive?gold:'#ff7064',5);c.restore();
        }
      }
    }
    for(const p of prizes){
      if(locked===p){
        const tint=ready?signal:p.kind===2&&opening()?gold:milk;
        const aim=charm?346:p.y;
        if(ready&&!charm&&!wait)oval(p.x,p.y,55,55,cash(ready)?'#ffd15a85':'#16dd9a85');
        for(const dir of [-1,1]){
          c.save();c.translate(p.x,aim);c.scale(dir,1);
          const d='M54 -13L44 0L54 13';
          path(d,ink,10);path(d,tint,6);
          c.restore();
        }
      }
      jewel(p,p.x,ready===p&&p.kind!==2?max(p.y,y-16):p.y);
    }
    c.save();c.translate(x,0);
    if(phase!=='lift'){
      c.strokeStyle=locked?milk:'#fffad89c';c.lineWidth=3;c.setLineDash([5,11]);
      const end=locked?locked.y-40:surface()-6;
      if(end>y+18){c.beginPath();c.moveTo(0,y+18);c.lineTo(0,end);c.stroke()}
      c.setLineDash([]);
    }
    rect(-7,45,14,y-90,4,ink);rect(-3,45,5,y-90,2,'#c09ba3');
    rect(-28,29,56,28,8,ink);rect(-24,33,48,20,6,milk);rect(-17,41,34,6,3,red);
    c.translate(0,y);
    const curl=quiet?1:min(1,(5-delay)/5);
    if(bag){
      c.save();
      const swing=quiet?0:sin((17-flare)*.32)*flare/98;
      c.rotate(swing);
      jewel(bag,0,deep?-15:0);
      if(deep){medal(0,35);star(28,27,17,milk)}
      c.restore();
    }
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      const spread=bag?43-13*curl:phase==='lift'?14+32*(quiet?0:delay/(blink?11:5)):charm?44:ready?43:46;
      const d='M10 -46L'+spread+' -20L'+(spread-3)+' 14L'+(spread-16)+' 20';
      path(d,ink,20);path(d,signal,11);
      oval(spread,-20,11,11,ink);oval(spread,-20,6,6,ready?jade:gold);
      c.restore();
    }
    const shell=ready?signal:red;
    for(const dir of [-1,1]){
      c.save();c.scale(dir,1);
      const ear='M9 -57L23 -70L24 -49Z';
      path(ear,ink,7);path(ear,shell);c.restore();
    }
    rect(-26,-62,52,34,11,ink);rect(-22,-58,44,26,8,shell);
    if(charm){
      const d='M0 -59L5 -50L15 -48L7 -40L9 -31L0 -36L-9 -31L-7 -40L-15 -48L-5 -50Z';
      path(d,ink,5);path(d,milk);
    }else if(wait)path('M-8 -47L0 -40L8 -47',ink,5);
    else if(ready){
      if(sweet(ready))star(0,-45,12,ink);
      else path('M-10 -45L-3 -38L11 -52',ink,5);
    }else if(locked)path('M-8 -47L0 -40L8 -47',milk,5);
    else if(bag)path('M-15 -44Q-10 -52 -5 -44M5 -44Q10 -52 15 -44',milk,4);
    else {for(const d of [-10,10])oval(d+v*2,-45,3,5,milk)}
    c.restore();
    const approach=!ready&&locked?.kind===2&&y<248&&opening();
    if(approach||ready&&(ready.kind===2||ready.carp)){
      const u=x<400?491:309;
      const hold=approach||(ready.carp?y<ready.y-18+level*2:deeper(ready));
      const text=ready?.carp?(cash(ready)?(en?'Sell +50':'Vendre +50'):
        hold?(en?'Hold for +50':'Maintiens · +50'):
        !sweet(ready)?(en?'Release':'Lâche'):
        strikes?(en?'Soothe −1':'Apaiser −1'):(en?'Feed +50':'Nourrir +50')):
        charm?(en?'Release +100':'Lâche +100'):hold?(en?'Hold for +100':'Maintiens · +100'):(en?'Take the star':'Prends l’étoile');
      rect(u-148,110,296,62,24,ink);
      c.font='900 29px system-ui';c.textAlign='center';c.fillStyle=hold?milk:charm?gold:jade;
      c.fillText(text,u,150,269);
      if(charm){
        rect(u-116,158,232*max(0,min(358,surface()-18)-y)/36,6,3,gold);
      }
    }
    if(!quiet)for(const p of puffs)star(p.x,p.y,p.n*.38,p.color);
    if(life){
      c.globalAlpha=min(1,life/10);c.font='900 33px system-ui';c.textAlign='center';
      c.strokeStyle=ink;c.lineWidth=8;c.fillStyle=flare?gold:milk;
      const h=min(179,max(106,ly-24))-(quiet?0:(44-life)*.65),u=lx<400?min(620,lx+172):max(180,lx-172);
      c.strokeText(label,u,h);c.fillText(label,u,h);
    }
    c.restore();
  }
  return {step,draw,read,bot};
}
