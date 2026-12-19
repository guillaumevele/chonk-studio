import {physics} from './physics.js'
export function canCrossChasm(power){return !['ice','saber'].includes(power)}
// Observe a local window, retry with a longer lead after a missed landing.
export function run(game, record=false){
  const sim=physics(game), s=sim.fresh(), timeline=[], inputs=[], failures={}, stats=game.worlds.map(w=>({name:w.name,deaths:0,frames:0,actions:0}))
  let quiet=0,longest=0,frames=0
  // Automatic runs advance exactly one pixel per tick, including long slow scores.
  const limit=game.oneButton?sim.levels.reduce((sum,l,i)=>sum+l.end-sim.fresh(i).x,0):60*230
  while(!s.won&&frames<limit&&s.dead<24){
    const level=sim.levels[s.l], stat=stats[s.l]
    const e=level.events.find(o=>o.x>=s.x-(o.t==='p'?13:4)&&!s.kills.includes(o.i))
    const id=s.l+'-'+(e?.i??'exit'),retry=failures[id]||0
    const k=game.oneButton?{}:{right:true}
    if(game.oneButton){
      if(e&&!s.hit&&s.ground&&e.x-s.x===20&&!(s.l===0&&e.i===2&&!s.saveUsed))k.a=true
    }else if(s.x<level.intro){
      const target=level.targets.find(x=>x>s.x), distance=target-s.x
      const gap=level.targets[s.wins.length]-s.x
      if(['leap','escape','collect','climb'].includes(game.challenge))k.a=s.ground&&gap<=(game.challenge==='climb'?9:22)
      else if(['deliver','mend','slide'].includes(game.challenge))k.b=gap<=(game.challenge==='slide'?26:12)&&!s.cool
      else if(game.challenge==='push')k.a=false
      else if(game.power==='beat')k.b=s.tick%36===35
      else k.b=distance<=(game.power==='ice'?36:30)&&distance>20&&!s.cool
    }else if(e&&!s.hit){
      const d=e.x-s.x
      if(game.weapon&&!s.reload&&'whfB'.includes(e.t)&&d>0&&d<=({blade:29,bow:64,orb:62})[game.weapon.kind])k.attack=true
      if(e.t==='B'){ k.b=d<=52&&!s.cool; const shot=sim.projectile(e,s)-s.x; k.a=d<95&&s.ground&&shot>6&&shot<32 }
      else if(e.t==='X'&&canCrossChasm(game.power))k.b=d<=43&&!s.cool
      else if('whfc'.includes(e.t))k.b=d<=(game.power==='ice'?31:game.power==='saber'?36:25)&&!s.cool
      if(e.t==='p'&&s.ground&&d<12&&s.y<=e.y-14)k.a=true
      if((s.ground||s.coyote)&&!s.power&&d>0&&d<=({g:18,G:19,p:35,X:41,c:34}[e.t]||21)+Math.min(3,retry)*3-(e.t==='G'?Math.round(4+4*Math.sin(e.i*31+s.l*7)):0)&&e.t!=='.'&&!k.b)k.a=true
    }
    if(k.a||k.b||k.attack){stat.actions++;quiet=0}
    else if(!s.hit)longest=Math.max(longest,++quiet)
    const dead=s.dead, pos=s.x, index=s.l
    if(record){timeline.push(structuredClone(s));inputs.push(k)}
    sim.step(s,k);stat.frames++;frames++
    if(dead!==s.dead){
      stat.deaths++
      const nearest=level.events.reduce((a,b)=>Math.abs(a.x-pos)<Math.abs(b.x-pos)?a:b)
      const key=index+'-'+nearest.i
      failures[key]=(failures[key]||0)+1
    }
  }
  const hard=Object.entries(failures).sort((a,b)=>b[1]-a[1]).map(([key,deaths])=>{
    const [world,i]=key.split('-').map(Number)
    return {world:world+1,event:i+1,type:sim.levels[world].events[i].t,deaths}
  })
  const impossible=sim.levels.flatMap((l,i)=>l.events.filter(e=>e.t==='X'&&!canCrossChasm(game.power)).map(e=>[i+1,e.i+1]))
  return {timeline,inputs,report:{...(game.weapon&&!game.oneButton?{combat:{kind:game.weapon.kind,attacks:s.attacks,hits:s.hits}}:{}),won:s.won,frames,seconds:+(frames/60).toFixed(2),deaths:s.dead,worlds:stats,hard,longestNoAction:+(longest/60).toFixed(2),impossible,score:s.score,stopped:s.won?null:[s.l+1,s.x]}}
}
