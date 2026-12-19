import {conversation} from './life.js'
export function cartridge(game,physics,painter,skies,fr){
  return api=>{
    const sim=physics(game), art=painter(api.ctx,{...game,reduced:api.reduit},sim,skies,fr)
    let s=sim.fresh(), mode='title', ticks=0, keys={}, acc=0, audio, sound=true
    // Each event starts and ends at zero. No sampled instruments.
    const scoreData=game.score,period=scoreData?1800/scoreData.tempo:18
    const voice=(node,length,peak)=>{
      const now=audio.currentTime,gain=audio.createGain()
      gain.gain.setValueAtTime(0,now)
      gain.gain.linearRampToValueAtTime(peak,now+.004)
      gain.gain.exponentialRampToValueAtTime(.0001,now+length-.005)
      gain.gain.linearRampToValueAtTime(0,now+length)
      node.connect(gain);gain.connect(audio.destination);node.start(now);node.stop(now+length)
    }
    const tone=(n,length=.08,type='square')=>{
      if(!n||!sound||!audio)return
      const osc=audio.createOscillator()
      osc.type=type;osc.frequency.value=440*2**((n-69)/12)
      voice(osc,length,type==='triangle'?.048:.028)
    }
    const beat=(level,i)=>{
      if(!level||!audio||!sound)return
      const length=level===2?.095:.043
      const node=audio.createBufferSource(),buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate)
      const channel=buffer.getChannelData(0)
      let h=scoreData.seed^i,value=0
      for(let j=0;j<channel.length;j++){
        h=(Math.imul(h,1664525)+1013904223)>>>0
        if(level===1||j%6===0)value=(h>>>28)/7.5-1
        channel[j]=value
      }
      node.buffer=buffer;voice(node,length,level===2?.063:.027)
    }
    const talk=document.querySelector('#talk'),panel=document.querySelector('#radio')
    const line=panel.querySelector('#line'),seen=new Set()
    let chat=null
    const change=v=>{
      mode=v;api.emettre('ecran',{ecran:mode});keys={}
      talk.hidden=v!=='play'||!!game.blocks
      if(v!=='talk'){panel.hidden=true;chat=null}
    }
    const resume=()=>{change('play');panel.blur()}
    const showReply=()=>{
      const text=chat.node.lines[chat.index][fr?0:1]
      line.textContent=text
      chat.remaining=Math.ceil(text.length*1.5)+54
      tone(74+s.l,.028)
    }
    const advance=()=>{
      if(++chat.index===chat.node.lines.length)resume()
      else showReply()
    }
    function openRadio(){
      if(mode!=='play'||game.blocks)return
      if(!audio&&window.AudioContext)audio=new AudioContext()
      const scene=game.book[s.l],node=conversation(scene,{met:seen.has(s.l),landed:s.landed})
      seen.add(s.l)
      chat={node,index:0}
      change('talk');panel.hidden=false;talk.blur()
      panel.querySelector('b').textContent=scene.speaker+'  /  '+String(scene.hour).padStart(2,'0')+':00'
      panel.querySelector('small').textContent=fr?'Suite · Échap pour fermer':'Next · Esc to close'
      showReply()
      const portrait=panel.querySelector('canvas').getContext('2d')
      const inks=art.worlds[s.l].palette
      portrait.fillStyle=inks[10];portrait.fillRect(0,0,13,13)
      portrait.fillStyle=inks[13];portrait.fillRect(2,4,9,7);portrait.fillRect(6,1,1,4)
      portrait.fillStyle=inks[14];portrait.fillRect(5,1,3,2)
      portrait.fillStyle=inks[10];portrait.fillRect(4,6,1,2);portrait.fillRect(8,6,1,2);portrait.fillRect(5,9,3,1)
    }
    const outside=e=>{
      if(!chat||panel.contains(e.target))return
      e.preventDefault();e.stopImmediatePropagation();resume()
    }
    const dialogKey=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
      if(chat&&e.code==='Escape'){e.preventDefault();resume()}
      else if(e.code==='KeyT')chat?advance():openRadio()
    }
    talk.textContent='Radio · T'
    talk.onclick=openRadio;panel.onclick=advance
    for(const button of [talk,panel])button.onkeydown=e=>{
      if(['Space','Enter'].includes(e.code))e.stopPropagation()
    }
    addEventListener('keydown',dialogKey)
    addEventListener('pointerdown',outside,true)
    const press=(b,down)=>{
      if(down&&!audio&&window.AudioContext)audio=new AudioContext()
      if(chat){if(down&&(b==='a'||b==='start'))advance();return}
      if(down&&b==='a'&&game.oneButton&&(mode==='title'||s.won)){
        if(s.won){seen.clear();s=sim.fresh()}
        change('play');keys.a=true;return
      }
      if(down&&(b==='start'||b==='a'&&mode==='title')){
        if(s.won){seen.clear();s=sim.fresh();change('title')}
        else change(mode==='play'?'pause':'play')
        return
      }
      if(game.oneButton){
        if(b==='a'&&down&&mode==='play')keys.a=true
        return
      }
      if(b==='droite')keys.right=down
      if(b==='gauche')keys.left=down
      if(down&&mode==='play'){
        if(b==='a'||b==='haut')keys.a=true
        if(b==='b')keys.b=true
      }
    }
    const pause=()=>{if(mode==='play'&&!s.won)change('pause')}
    addEventListener('blur',pause)
    const mute=document.querySelector('#audio')
    mute.onclick=()=>{sound=!sound;mute.setAttribute('aria-pressed',String(sound));mute.textContent=(fr?'Son ':'Audio ')+(sound?'ON':'OFF');mute.blur()}
    document.querySelector('#help').textContent=fr?'Flèches · Espace pour sauter · X pour '+art.label+' · Entrée pour jouer ou faire pause':'Arrows · Space to jump · X for '+art.label+' · Enter to play or pause'
    const strike=document.querySelector('#strike')
    const fire=()=>{if(mode==='play'&&!s.hit)keys.attack=true}
    const key=e=>{
      if(e.code==='KeyC'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)fire()
    }
    if(game.oneButton)document.querySelector('#help').textContent=fr?'A ou Espace pour sauter · Entrée pour la pause':'A or Space to jump · Enter to pause'
    if(game.weapon&&!game.oneButton){
      const name={blade:['Lame','Blade'],bow:['Arc','Bow'],orb:['Orbe','Orb']}[game.weapon.kind][fr?0:1]
      strike.hidden=false
      strike.textContent='C   '+name
      strike.onclick=()=>{fire();strike.blur()}
      strike.onkeydown=e=>{if(['Space','Enter'].includes(e.code))e.stopPropagation()}
      document.querySelector('#help').textContent+=fr?' · C pour attaquer':' · C to attack'
      addEventListener('keydown',key)
    }
    if(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches){
      talk.textContent='Radio'
      const jump=fr?'A pour sauter':'A to jump'
      const move=fr?'Flèches tactiles':'Touch arrows'
      const attack=game.weapon?(fr?' · C pour attaquer':' · C to attack'):''
      const controls=game.oneButton?jump:move+' · '+jump+(fr?' · B pour ':' · B for ')+art.label+attack
      document.querySelector('#help').textContent=controls+(fr?' · START pour jouer ou faire pause':' · START to play or pause')
    }
    function image(dt){
      acc+=dt
      while(acc>=1/60){
        acc-=1/60;ticks++
        if(chat){
          if(--chat.remaining===0)advance()
          continue
        }
        if(mode!=='play'||s.won)continue
        const score=s.score,dead=s.dead,level=s.l
        if(keys.a&&s.ground)tone(74)
        if(!game.oneButton&&keys.b&&!s.cool)tone(55,.2)
        if(!game.oneButton&&!art.life[level].night&&!scoreData&&game.power==='beat'&&(game.requirePower||s.x<sim.levels[s.l].intro)&&s.tick%36===0)tone(38,.16)
        const hits=s.hits
        if(keys.attack&&!s.reload&&!s.hit)tone({blade:66,bow:80,orb:72}[game.weapon.kind],.14)
        sim.step(s,keys);keys.a=keys.b=keys.attack=false
        if(s.hits>hits)tone(88,.09)
        if(s.score>score)tone(s.sync?91:84)
        if(s.dead>dead)tone(32,.3)
        if(s.l!==level||s.won)tone(79,.5)
        const melody=game.worlds[s.l].music
        if(!art.life[s.l].night&&!s.hit&&s.tick%period===1){
          const step=Math.floor(s.tick/period)
          tone(melody[step%melody.length],.15)
          if(scoreData){
            tone(scoreData.bass[step%16],.21,'triangle')
            beat(scoreData.drums[step%16],step%16)
          }
        }
        if(s.won)change('won')
      }
      art.paint(s,chat?'play':mode,mode==='title'?ticks:s.tick)
    }
    return {image,bouton:press,etat:()=>({mode,...s,dialogue:chat?.node.id??null}),arreter:()=>{
      removeEventListener('pointerdown',outside,true);removeEventListener('keydown',dialogKey)
      panel.hidden=true;talk.hidden=true;talk.onclick=panel.onclick=talk.onkeydown=panel.onkeydown=null
      removeEventListener('blur',pause);removeEventListener('keydown',key);strike.onclick=strike.onkeydown=null;audio?.close()}}
  }
}
