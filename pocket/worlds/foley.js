// Un seul tampon mono pour les frottements. Les résonances sont synthétisées à l'impact.
export function foley(ac,output){
  const noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const voices=new Set(),clamp=x=>Math.max(-1,Math.min(1,x));
  let motor=[],last={},nextStep=0,nextWater=0,foot=1;
  function release(v){
    if(!voices.delete(v))return;
    v.src.disconnect();v.gain.disconnect();v.pan?.disconnect();v.filter?.disconnect();
  }
  function cut(v){
    v.src.stop();release(v);
  }
  function stop(){
    for(const v of voices)cut(v);
    motor=[];last={};nextStep=nextWater=0;
  }
  // Réserver des voix aux indices. Les pas ne peuvent pas couper une phrase musicale.
  function voice(kind,hz,pan,priority=false){
    if(!priority&&voices.size>=14)return;
    if(voices.size>=24)cut([...voices].find(v=>!v.priority)||voices.values().next().value);
    const gain=ac.createGain(),panner=ac.createStereoPanner?.();
    if(panner){
      panner.pan.value=clamp(pan);gain.connect(panner);panner.connect(output);
    }else gain.connect(output);
    const grain=kind==='grain';
    const src=grain?ac.createBufferSource():ac.createOscillator();
    const filter=grain?ac.createBiquadFilter():null;
    if(grain){
      src.buffer=noise;filter.type='bandpass';filter.Q.value=.85;
      src.connect(filter);filter.connect(gain);
    }else{src.type=kind;src.connect(gain)}
    const pitch=grain?filter.frequency:src.frequency;
    pitch.value=hz;
    const v={src,gain,pan:panner,filter,pitch,priority};
    voices.add(v);src.onended=()=>release(v);return v;
  }
  function play(kind,hz,end,len,level,pan=0,offset=0,attack=.005,priority=false){
    const v=voice(kind,hz,pan,priority);
    if(!v)return;
    const at=ac.currentTime+offset,g=v.gain.gain;
    if(hz!==end){
      v.pitch.setValueAtTime(hz,at);
      v.pitch.exponentialRampToValueAtTime(end,at+len*.85);
    }
    g.setValueAtTime(0,at);g.linearRampToValueAtTime(level,at+attack);
    g.exponentialRampToValueAtTime(.0001,at+len);
    if(v.filter)v.src.start(at,Math.random()*.38);
    else v.src.start(at);
    v.src.stop(at+len+.01);
  }
  function tone(hz,len=.19,level=.22,offset=0,type='sine'){
    play(type,hz,hz,len,level,0,offset,.012,true);
  }
  function wood(p,delay=0){
    play('grain',3200,480,.15,.31,p,delay,.002);
    play('triangle',244,147,.18,.21,p,delay);
    play('sine',527,471,.096,.11,p,delay+.016);
    play('grain',1750,840,.13,.14,p+.21,delay+.066);
    play('triangle',357,303,.11,.08,p-.21,delay+.129);
  }
  function thud(p){
    play('sine',162,45,.22,.33,p);
    play('grain',1240,148,.16,.28,p);
  }
  function water(p){
    play('grain',310,1530,.36,.15,p,0,.038);
    play('sine',322,812,.13,.068,p-.18,.055);
    play('sine',467,1024,.112,.046,p+.16,.133);
  }
  function door(open){
    const p=open?-.26:.26;
    play('grain',3200,1100,.07,.19,p);
    play('triangle',open?298:467,open?461:279,.27,.078,p,.024,.044);
    play('grain',630,260,.21,.115,p,.021,.032);
    wood(-p,.207);
  }
  function drive(s){
    const now=ac.currentTime,speed=Math.min(1,s.v/44);
    if(!motor.length){
      for(const type of ['triangle','sine','grain']){
        const v=voice(type,60,0,true);
        v.gain.gain.value=0;
        if(v.filter)v.src.loop=true;
        v.src.start();motor.push(v);
      }
    }
    const rev=(s.kart?57:42)+speed*96+(s.boost?17:0)+1.4*Math.sin(s.age*18);
    const road=Math.abs(s.x)>6.35;
    const pitch=[rev,rev*2.013,s.slip?2280:road?345:720];
    const volume=[.042+speed*.081,.022+speed*.032,s.slip?.155:road?.14*speed:.05*speed];
    motor.forEach((v,i)=>{
      v.pitch.setTargetAtTime(pitch[i],now,.052);
      v.gain.gain.setTargetAtTime(volume[i],now,.043);
      v.pan?.pan.setTargetAtTime(clamp(s.x/22),now,.07);
    });
  }
  // Le tir qui fait changer d’arme garde le timbre de l’arme de départ.
  function discharge(gun){
    if(gun===1){
      // Culasse courte. Même à quinze coups par seconde, pas de longue traîne.
      play('grain',4050,740,.057,.19,0,0,.002);
      play('triangle',294,107,.061,.17,0,0,.002);
      play('sine',1350,815,.032,.066,.12,.021,.002);
    }else if(gun===2){
      // Deux chambres, puis la glissière du garde-main.
      play('grain',1820,170,.216,.22,-.17,0,.002);
      play('grain',2490,300,.145,.16,.17,.012,.003);
      play('sine',137,46,.231,.196,0,0,.003);
      play('triangle',530,207,.086,.061,.09,.122,.003);
    }else if(gun===3){
      // Claquement net, résonance étroite et retour bref depuis le quai.
      play('grain',5140,820,.13,.245,0,0,.002);
      play('sine',224,69,.158,.205,0,0,.003);
      play('triangle',1850,1010,.242,.067,0,.006,.003);
      play('grain',2080,480,.15,.076,-.26,.105,.006);
    }else{
      play('grain',3200,290,.137,.24,0,0,.002);
      play('sine',178,51,.149,.22,0,0,.003);
      play('triangle',922,501,.055,.05,.22,.041);
    }
  }
  function step(id,s,prev){
    const p=clamp((s.x||0)/16);
    if(id==='race'&&s.mode==='race'){
      if(s.status!=='playing'){
        for(const v of motor)cut(v);
        motor=[];
      }else if(!motor.length||s.time-last.drive>.045){
        drive(s);last.drive=s.time;
      }
      if(s.clash&&!last.clash)thud(p);
      if(s.boost>0&&!last.boost)play('grain',260,3240,.42,.18,p,0,.09);
      last.clash=s.clash;last.boost=s.boost;
    }
    if(id==='watch'){
      if(s.fire===6){
        discharge(s.firedWeapon??s.weapon);
        if(s.hit===12)play('sine',1240,635,.084,.085,0,.024);
      }
      if(s.wave===26){
        play('grain',164,2900,.37,.19,0,0,.021);
        play('sine',72,342,.4,.21,0,0,.025);
      }
    }
    if(id==='pulse'){
      if(s.delay>(last.delay??0)&&s.shots.length){
        play('triangle',914,182,.115,.104,p);
        play('grain',3700,1330,.056,.076,p);
      }
      last.delay=s.delay;
      for(const a of s.sparks)if(!a.age){
        if(a.tone==='gold')thud(a.x/14);
        else play('sine',a.y<0?420:736,a.y<0?978:395,.103,.071,a.x/14);
      }
    }
    if(id==='swim'){
      if(Math.hypot(s.vx,s.vy)>1.4&&s.time>=nextWater){
        water(.21*s.face);nextWater=s.time+.58;
      }
      if(s.cut===1)play('grain',2300,880,.33,.15);
    }
    if(id==='soar'&&s.land===1)water(p);
    if(id==='brawl'){
      for(const f of s.fx)if(!f.age){
        const side=clamp((f.x-s.x)*.22);
        if(f.type==='wood')wood(side);
        else if(f.type==='shield')play('triangle',906,720,.215,.13,side);
        else thud(side);
      }
    }
    if(id==='forge'||id==='brawl'){
      if(s.dash&&!last.dash||s.attack&&!last.attack)play('grain',560,2200,.15,.13,.28*(s.dx||0),0,.035);
      last.dash=s.dash;last.attack=s.attack;
    }
    if(id==='village'||id==='escale'||id==='brawl'||id==='forge'){
      const pos=s.room||s,indoor=!!s.room;
      const walking=(s.walk||s.moving||s.speed)&&!s.dash&&!s.dialog;
      if(walking&&s.time>=nextStep&&(pos.x!==last.x||pos.z!==last.z)){
        foot*=-1;nextStep=s.time+((s.walk||s.speed) ? .235 : .315);
        play('grain',indoor?1180:1860,392,.107,.068,.12*foot);
        play(indoor?'triangle':'sine',indoor?196:125,85+foot*6,.113,.057,.12*foot);
      }
      last.x=pos.x;last.z=pos.z;
    }
  }
  function event(id,s,prev){
    if(prev.event===s.event)return;
    const notes=s.sound||[];
    // Garder les séquences du moteur, notamment les cloches à mémoriser.
    if(id==='village'){
      if(s.room&&notes.join()==='330,494')return door(true);
      if(!s.room&&notes.join()==='494,330')return door(false);
      if(s.room?.near==='bed'&&notes.join()==='392,523,659'){
        play('grain',960,216,.52,.094,0,0,.105);
        notes.forEach((h,i)=>play('sine',h,h,.76,.14,(i-1)*.3,.14*i,.065));
        return;
      }
      if(s.room?.near==='bench'&&s.mode==='paint')wood(-.14);
      else if(s.near?.startsWith('plot'))play('grain',1840,347,.21,.134,.15);
    }
    if(id==='race'&&s.clash&&notes[0]<200)return;
    if(id==='brawl'&&[95,145,125,117,260].includes(notes[0]))return;
    if(id==='pulse'&&notes[0]===196)return;
    for(const [i,hz] of notes.entries())tone(hz,.23,.17,.085*i,'triangle');
  }
  return {step,event,tone,stop};
}
