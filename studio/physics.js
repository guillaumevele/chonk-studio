// Fixed 60 Hz simulation. No DOM or rendering dependencies. Feet are the anchor.
export function physics(game) {
  function build(w, last, index) {
    const floor=[], events=[], loot=[]
    if(game.oneButton){
      // A regular four-beat bar with a syncopated pickup, on the audio clock.
      const unit=1800/(game.score?.tempo||100)
      for(let i=0;i<w.track.length;i++){
        const step=8+i*8
        const pickup=w.music[step%w.music.length]%2
        events.push({i,t:'!',x:14+(step+pickup)*unit+1,y:111,step:step+pickup})
      }
      const end=events.at(-1).x+72
      return {events,end,floor:[[0,end+160,111]],loot,intro:0,targets:[]}
    }
    const count={push:3,slide:5,climb:4,escape:6,deliver:4,leap:5,collect:4,mend:3,rhythm:5,defend:4}[game.challenge]
    const intro=game.encounters?(count?116*Math.max(2,count-(index?1:0)):index===0?580:348):0
    const targets=Array.from({length:intro/116},(_,i)=>i*116+71)
    let cursor=intro
    for(const [i,t] of [...w.track].entries()){
      const x=cursor+59, y=116-Number(w.heights[i])*8
      const gap=({g:20,G:35,p:57,X:76})[t]||0
      if(gap){
        floor.push([cursor,x-gap/2,y],[x+gap/2,cursor+116,y])
        if(t==='p') floor.push([x-12,x+12,y-14])
      } else floor.push([cursor,cursor+116,y])
      events.push({t,x,y,i})
      loot.push([x,y-('wfh'.includes(t)?31:19)])
      cursor+=116
    }
    floor.push([cursor,cursor+(last?184:60),116])
    if(last) events.push({x:cursor+115,y:116,t:'B',i:events.length})
    const spring=game.challenge&&index===0&&events[1]?.t==='g'?events[1]:null
    return {floor,events,loot,intro,targets,spring,end:cursor+(last?154:36)}
  }
  const levels=game.worlds.map((w,i)=>build(w,i===game.worlds.length-1,i))
  const fresh=(l=0)=>({l,drift:0,pushed:0,chaser:-24,cargo:false,started:false,x:14,y:levels[l].intro?111:levels[l].floor[0][2],wins:[],shield:0,fx:0,stars:0,inverted:false,sync:0,v:0,ground:true,tick:0,hit:0,score:0,
    near:0,cleared:0,saveUsed:false,saveFlash:0,landed:false,
    bursts:[],marks:0,chain:0,attack:0,reload:0,aim:1,shot:null,spark:0,attacks:0,hits:0,
    dead:0,checkpoint:14,kills:[],coins:[],power:0,cool:0,boss:3,won:false,flash:0,face:1,walk:false,buffer:0,coyote:0})
  function enemy(e,s){
    const t=s.tick/17+e.i
    return [e.x+(e.t==='w'?Math.sin(t)*11:0),e.y-(e.t==='h'?Math.abs(Math.sin(t))*22:e.t==='f'?19+Math.sin(t)*10:0)]
  }
  function projectile(e,s){
    const d=e.x-s.x
    if(e.t==='B')return e.x-(s.tick%92)*1.32
    return e.x-Math.max(0,66-d)*.75
  }
  const weapon=game.weapon
  const recovery=weapon?.cooldown??({blade:30,bow:36,orb:42})[weapon?.kind]
  // Attack frames count down. A shot keeps its launch direction through turns.
  function attack(s,k){
    if(!weapon)return
    if(s.spark)s.spark--
    if(s.reload)s.reload--
    if(s.attack)s.attack--
    if(k.attack&&!s.reload){
      s.attack=22;s.reload=recovery;s.aim=s.face;s.attacks++;s.connected=false
    }
    if(s.shot){
      const q=s.shot
      q.x+=q.dx;q.y+=q.dy;q.dy+=q.gravity
      if(!--q.life)s.shot=null
    }
    if(s.attack===16&&weapon.kind!=='blade'){
      const arc=weapon.kind==='orb'
      s.shot={x:s.x+s.aim*9,y:s.y-(s.inverted?-8:8),dx:s.aim*(arc?3:4),dy:arc?-1.8:0,gravity:arc?.18:0,life:arc?28:23}
    }
  }
  function burst(s,kind,x,y){
    s.bursts.push({kind,x,y,start:s.tick})
  }
  function strike(s,x,y,boss){
    if(!weapon||s.connected)return false
    const blade=weapon.kind==='blade', q=s.shot
    if(blade){
      const d=(x-s.x)*s.aim
      if(s.attack>16||s.attack<10||d<0||d>30||Math.abs(s.y-y)>17)return false
    }else if(!q||Math.abs(q.x-x)>(boss?13:7)||q.y<y-(boss?34:16)||q.y>y+2)return false
    s.connected=true;s.hits++;s.spark=12;s.impactX=q?.x??x;s.impactY=q?.y??y-8;s.shot=null
    return true
  }
  function runStep(s,k){
    const l=levels[s.l]
    if(s.hit){
      if(!--s.hit)Object.assign(s,fresh(s.l),{dead:s.dead,score:s.entryScore||0,entryScore:s.entryScore||0,saveUsed:s.saveUsed})
      return
    }
    s.tick++;s.x++;s.walk=true
    if(s.saveFlash)s.saveFlash--
    if(s.flash)s.flash--
    if(k.a&&s.ground){s.v=-3.85;s.ground=false}
    s.v+=.18;s.y+=s.v
    if(s.y>=111){if(!s.ground){s.landed=true;s.contact={x:s.x,t:s.tick}}s.y=111;s.v=0;s.ground=true}
    const e=l.events[s.cleared]
    if(e&&s.x===e.x){
      const height=111-s.y
      if(!s.saveUsed&&s.l===0&&e.i===2){
        // The carried clasp unfolds for just one crossing.
        s.saveUsed=true;s.saveFlash=24;s.v=-4.5;s.ground=false
      }else if(height<9){s.hit=32;s.dead++;return}
      s.near=height>=9&&height<24?3:1
      s.score+=s.near;s.flash=26;s.cleared++
    }
    if(s.x>=l.end){
      if(s.l===levels.length-1)s.won=true
      else Object.assign(s,fresh(s.l+1),{dead:s.dead,score:s.score,entryScore:s.score,saveUsed:s.saveUsed})
    }
  }
  // Challenge progress is stored on the hero, never in the level data.
  // This keeps an input replay and a fresh attempt independent.
  function challengeStep(s,k,level,die){
    const type=game.challenge
    const dx=Number(!!k.right)-Number(!!k.left)
    const previous=s.x
    if(dx)s.face=dx
    if(dx||k.a||k.b)s.started=true
    if(type==='slide')s.drift=Math.max(-1.85,Math.min(1.85,s.drift*.975+dx*.115))
    const speed=type==='slide'?s.drift:dx*(type==='escape'?1.32:1)
    s.x=Math.max(6,s.x+speed)
    s.walk=Math.abs(speed)>.05
    if(k.a&&s.ground){s.v=-3.85;s.ground=false}
    s.v+=.18
    s.y+=s.v
    if(s.y>=111){if(!s.ground){s.landed=true;s.contact={x:s.x,t:s.tick}}s.y=111;s.v=0;s.ground=true}
    if(type==='escape'&&s.started){
      s.chaser=Math.max(s.chaser+1.04,s.x-31)
      if(s.chaser>=s.x-9)return die()
    }
    const i=s.wins.length,x=level.targets[i],d=x-s.x
    let done=false
    if(x!==undefined){
      if(type==='push'){
        const edge=x-18+s.pushed
        if(s.x>=edge){
          s.x=edge
          if(dx>0&&s.ground){s.pushed+=.66;s.x+=.66}
          if(s.pushed>=38){done=true;s.pushed=0}
        }
      }else if(type==='climb'){
        if(k.a)s.buffer=12
        if(Math.abs(d)<12&&s.buffer){s.climbing=true;s.buffer=0}
        if(s.climbing){
          s.x=x;s.ground=false;s.v=0;s.y-=1.55
          if(s.y<=54){done=true;s.climbing=false;s.v=-1.1}
        }else s.x=Math.min(s.x,x+6)
      }else if(type==='deliver'){
        if(Math.abs(d-38)<10)s.cargo=true
        if(s.cargo&&Math.abs(d)<18&&k.b){done=true;s.cargo=false}
        else s.x=Math.min(s.x,x+4)
      }else if(type==='leap'||type==='escape'){
        if(Math.abs(d)<9&&s.y>103)return die()
        done=d< -9
      }else if(type==='slide'){
        if(k.b&&!s.cool){s.power=34;s.cool=40}
        if(Math.abs(d)<9&&!s.power&&s.y>86)return die()
        done=d< -9
      }else if(type==='collect'){
        done=Math.abs(d)<15&&s.y<=88
        if(!done)s.x=Math.min(s.x,x+6)
      }else if(type==='mend'){
        if(Math.abs(d)<20&&k.b){s.power=18;done=true}
        else s.x=Math.min(s.x,x+5)
      }
      if(done){
        s.wins.push(i);s.fx=32;s.fxX=x;s.fxY=s.y;s.marks++;s.stars++
        s.shield=Math.min(2,s.shield+1);s.score+=5
        burst(s,'pickup',s.x,s.y-10)
      }
    }
    if(previous===s.x)s.walk=false
    attack(s,k)
    if(s.x>=level.intro){
      Object.assign(s,{x:level.intro+7,y:level.floor[0][2],checkpoint:level.intro+7,
        ground:true,inverted:false,power:0,cool:0,v:0,fx:0,shot:null,attack:0,reload:0})
    }
  }
  function step(s,k){
    if(s.won)return
    if(game.oneButton)return runStep(s,k)
    if(s.hit){
      if(!--s.hit){
        if(game.challenge&&s.checkpoint<levels[s.l].intro){
          const score=s.score-5*s.wins.length
          Object.assign(s,fresh(s.l),{dead:s.dead,score,hits:s.hits,attacks:s.attacks,climbing:false})
          return
        }
        const x=s.checkpoint, y=x<levels[s.l].intro?111:levels[s.l].floor.find(f=>f[0]<=x&&x<f[1])[2]
        Object.assign(s,{x,y,v:0,ground:true,buffer:0,coyote:0,power:0,cool:0})
      }
      return
    }
    s.tick++
    if(s.bursts.length)s.bursts=s.bursts.filter(b=>s.tick-b.start<16)
    const wasGround=s.ground
    const level=levels[s.l], {events,floor,loot,end}=level, mode=game.power
    // Armour absorbs contact, never teleports the player over an unmade jump.
    const die=()=>{s.bursts=[];s.hit=38;s.dead++;s.attack=s.reload=s.spark=0;s.shot=null}
    for(const key of ['flash','power','cool','buffer','coyote','fx']) if(s[key])s[key]--
    // The opening section of each world is a score challenge. Every successful
    // action earns a charge that can rescue a missed landing later in the world.
    if(s.x<level.intro){
      if(game.challenge&&!['rhythm','defend'].includes(game.challenge))return challengeStep(s,k,level,die)
      const index=Math.min(level.targets.length-1,Math.floor(s.x/116))
      const target=level.targets[index], d=target-s.x
      if(k.b&&!s.cool){
        s.power=mode==='beat'?40:mode==='gravity'?68:mode==='magnet'?57:43
        s.cool=s.power+5
        s.cast=s.x;s.castY=s.y;s.hook=target
        if(mode==='gravity'){s.inverted=!s.inverted;s.v=0;s.cool=25}
        if(mode==='magnet')s.v=-3.3
      }
      const dx=Number(!!k.right)-Number(!!k.left)
      if(dx)s.face=dx
      s.walk=!!dx
      const skate=s.power&&mode==='ice'
      s.x=Math.max(6,s.x+dx*(skate?1.65:1))
      const flip=s.inverted?-1:1
      if(k.a&&s.ground)s.v=-3.85*flip
      s.v=Math.min(5,Math.max(-5,s.v+flip*.18))
      s.y+=s.v
      s.ground=false
      if(mode==='magnet'&&s.power){
        const pct=(57-s.power)/57
        s.y=s.castY+(111-s.castY)*pct-55*Math.sin(Math.PI*pct)
        s.v=0
      }
      if(skate){s.y=111;s.v=0}
      if(s.y>=111){s.y=111;s.v=0;s.ground=!s.inverted}
      if(s.y<=36){s.y=36;s.v=0;s.ground=s.inverted}
      attack(s,k)
      const phase=s.tick%36
      if(mode==='beat'&&k.b&&(phase<8||phase>28)){s.sync=36;s.v=-4.2;s.cool=19;s.power=40}
      if(mode==='beat'&&s.power&&s.v>0){
        const step=111-6*(Math.floor(s.x/16)%5)
        if(s.y>=step&&s.y-s.v<=step){s.y=step;s.v=0;s.ground=true}
      }
      if(!wasGround&&s.ground){
        burst(s,'dust',s.x,s.y)
        if(s.y===111){s.landed=true;s.contact={x:s.x,t:s.tick}}
      }
      if(s.sync)s.sync--
      for(const [i,x] of level.targets.entries()){
        if(s.wins.includes(i))continue
        const diff=x-s.x
        const caught=mode==='saber'?s.power&&diff<33&&diff>-8:
          mode==='gravity'?Math.abs(diff)<15&&(i%2?s.y>87:s.y<54):
          mode==='magnet'?s.power&&Math.abs(diff)<32&&s.y<81:
          mode==='beat'?Math.abs(diff)<24&&(s.sync||s.power):
          skate&&Math.abs(diff)<19
        if(!caught)continue
        if(game.requirePower&&mode==='beat'&&!s.sync)continue
        if(mode!=='gravity'||s.inverted)s.marks++
        burst(s,mode==='saber'||mode==='ice'?'impact':'pickup',x,s.y-10)
        s.wins.push(i);s.fx=42;s.fxX=x;s.fxY=s.y;s.stars++;s.shield=Math.min(2,s.shield+1)
        s.score+=mode==='beat'&&s.sync?10:5
      }
      if(s.x>=level.intro){
        if(game.requirePower&&!s.marks){
          Object.assign(s,fresh(s.l),{score:s.score,dead:s.dead+1,hits:s.hits,attacks:s.attacks,hit:38})
          return
        }
        Object.assign(s,{x:level.intro+7,y:level.floor[0][2],checkpoint:level.intro+7,
          ground:true,inverted:false,power:0,cool:0,v:0,fx:0,shot:null,attack:0,reload:0})
      }
      return
    }
    if(k.b&&!s.cool){
      if(game.requirePower&&mode==='beat'){
        const phase=s.tick%36
        s.chain=phase<8||phase>28?Math.min(8,s.chain+1):0
      }
      s.power={gravity:69,magnet:56,beat:86,ice:44,saber:33}[mode]
      s.cool=s.power+22
      if(mode==='magnet')s.v=-2.65
    }
    const active=s.power>0
    if(k.a)s.buffer=7
    if(s.ground)s.coyote=5
    if(s.buffer&&s.coyote){
      s.v=-4.05;s.buffer=s.coyote=0
    }
    const dx=Number(!!k.right)-Number(!!k.left)
    s.walk=!!dx
    if(dx)s.face=dx
    const speed=active&&mode==='ice'?1.5:1
    s.x=Math.max(level.intro+6,Math.min(end,s.x+dx*speed))
    const y=s.y, grounded=s.ground
    s.ground=false
    s.v=Math.min(5,s.v+(active&&mode==='gravity'?-.27:active&&mode==='magnet'?.052:.179))
    s.y+=s.v
    if(s.y<34){s.y=34;s.v=0}
    function land(a,b,h){
      if(s.x>=a-2&&s.x<b+2&&(y<=h||grounded&&s.v>0&&y-h<=8)&&s.y>=h){s.y=h;s.ground=true;s.v=0}
    }
    for(const f of floor)land(...f)
    if(active&&mode==='beat')for(const e of events)land(e.x-42,e.x+42,e.y)
    // A single visible spring catches the first missed gap on generated
    // courses. It costs the safety net and never changes the horizontal input.
    const spring=level.spring
    if(spring&&!s.saveUsed&&s.v>0&&s.y>=spring.y+5&&Math.abs(s.x-spring.x)<11){
      s.saveUsed=true;s.v=-3.9;s.ground=false;s.flash=18
      burst(s,'pickup',s.x,s.y)
    }
    if(s.y>152)return die()
    if(!wasGround&&s.ground){s.landed=true;burst(s,'dust',s.x,s.y)}
    attack(s,k)
    const boss=events.at(-1)
    if(boss.t==='B'&&s.boss)s.x=Math.min(s.x,boss.x-23)
    if(s.ground&&s.x>s.checkpoint+210&&s.x%116<13&&s.x<level.intro+events.length*116-115)
      s.checkpoint=Math.floor(s.x/116)*116+7
    loot.forEach(([x,h],i)=>{
      if(!s.coins.includes(i)&&Math.hypot(s.x-x,s.y-6-h)<(active&&mode==='magnet'?54:11)){
        burst(s,'pickup',x,h);s.coins.push(i);s.score+=1+(s.power?s.chain:0);s.flash=12
      }
    })
    for(const e of events){
      if(s.kills.includes(e.i)||Math.abs(s.x-e.x)>126)continue
      const [x,h]=enemy(e,s), d=x-s.x, t=e.t
      const kill=()=>{if(t!=='B')burst(s,'impact',s.spark===12?s.impactX:x,s.spark===12?s.impactY:h-8);s.kills.push(e.i);s.flash=16;s.score+=2}
      if(t==='B'){
        if(!s.boss||d>68)continue
        const shot=projectile(e,s)
        if(!s.flash&&strike(s,x,h,true)){
          burst(s,'impact',s.impactX,s.impactY)
          s.boss--;s.flash=18;s.score+=5
          if(!s.boss)kill()
        }else if(active&&d<=53&&!s.flash&&!(game.requirePower&&mode==='saber'&&weapon)){
          burst(s,'impact',x,h-12)
          s.power=0;s.cool=46;s.boss--;s.flash=18;s.score+=5
          if(!s.boss)kill()
        }else if(Math.abs(s.x-shot)<5&&s.y>h-7&&!s.flash){
          if(s.shield){burst(s,'impact',s.x,s.y-5);s.shield--;s.flash=24}else return die()
        }
      }else if('whfc!'.includes(t)){
        if(('whf'.includes(t)||t==='c'&&mode==='saber')&&strike(s,x,h,false)){kill();continue}
        const ball=t==='c'&&mode==='saber'
        const dist=ball?projectile(e,s)-s.x:d
        if(active&&Math.abs(dist)<(mode==='saber'?25:17)&&Math.abs(s.y-h)<32){
          kill();continue
        }
        if(Math.abs(dist)<(t==='!'?8:9)&&s.y>h-9&&s.y<h+12){
          if(s.shield){s.shield--;kill();continue}
          if(t!=='!'&&!ball&&s.v>0&&y<=h-7){kill();s.v=-2.7}
          else return die()
        }
      }
    }
    if(s.x>=end){
      if(s.l===levels.length-1)s.won=true
      else Object.assign(s,fresh(s.l+1),{score:s.score,dead:s.dead,hits:s.hits,attacks:s.attacks})
    }
  }
  return {levels,fresh,step,enemy,projectile,recovery}
}
