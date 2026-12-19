import {lifeLayer,sceneBook} from './life.js'
import {livingWorld} from './landscape.js'
import {effectStrip} from './effects.js'

// Integer counters in the game and workshop. Also embedded in standalone HTML.
export function counted(n,fr,one,many=one+'s'){
  const singular=fr?n===0||n===1:n===1
  return n+' '+(singular?one:many)
}

export function painter(ctx,game,sim,skies,fr){
  // Extend the two authored body keys with stride and recoil, at the same foot pin.
  function cycle([a,b]){
    const shift=(row,left)=>left?row.slice(1)+'.':'.'+row.slice(0,-1)
    return [a,b,a.map((r,j)=>j>=a.length-2?shift(r,true):r),b.map((r,j)=>j<3?shift(r,false):r)]
  }
  const foes=cycle(game.enemy),guardian=cycle(game.boss)
  const seed=game.direction?.seed??[...game.title].reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,51)
  const plan=game.direction,p=plan?.palette
  const colors=p?{palette:[p[10],p[11],p[12],p[14]],core:p[15]}:{}
  const effects={}
  for(const kind of ['projectile','impact','pickup','aura','dust']){
    effects[kind]=effectStrip({kind,power:game.power,seed,...colors,size:{projectile:27,impact:35,pickup:24,aura:38,dust:24}[kind]})
  }
  const available=['kite','whale','windmill','manta','volcano','moth','jelly','comet','pulse'].filter(m=>!game.worlds.some(w=>w.motion===m))
  const motions=game.worlds.map((w,i)=>{
    if(w.motion)return w.motion
    if(plan)return plan.surprises[i]
    const preferred={ships:['whale','manta','jelly'],crystals:['comet','moth'],peaks:['windmill','kite'],
      city:['pulse','kite'],towers:['moth','comet'],clocks:['pulse','windmill']}[w.near]
    const chosen=preferred.find(m=>available.includes(m))||available[(w.seed??seed)%available.length]
    return available.splice(available.indexOf(chosen),1)[0]
  })
  const scenes=game.worlds.map((w,i)=>plan&&!w.landmark?{...w,landmark:plan.motifs[i%3].pixels}:w)
  const worlds=scenes.map((w,i)=>livingWorld(w,motions[i],w.seed??seed,plan))
  const book=game.book||sceneBook(game)
  const life=worlds.map((w,i)=>lifeLayer(book[i],w.palette))
  // Earth uses the actual floor shades, independently of the power colour.
  const soils=worlds.map(({palette:v})=>effectStrip({kind:'dust',seed,size:24,palette:[v[10],v[6],v[4],v[14]],core:v[15]}))
  effects.dust=soils[0]
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  function text(str,x,y,size,c,align='center',max=152){
    ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.fillStyle=c;ctx.fillText(str,x,y,max)
  }
  function sprite(a,x,y,scale=1,face=1,outfit=false,inks=game.inks){
    const w=a[0].length,h=a.length
    const px=(i,j,c)=>rect(x+((face===1?i:w-1-i)-Math.floor(w/2))*scale,y+(j-h)*scale,scale,scale,c)
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(a[j][i]!=='.'){
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])px(i+u,j+v,inks[0])
    }
    a.forEach((r,j)=>[...r].forEach((v,i)=>{if(v!=='.')px(i,j,inks[v])}))
    if(outfit){
      const o=game.skin.outfit
      const line=(u,v,n,c)=>rect(x+u*scale,y+v*scale,n*scale,scale,c)
      if(o==='scarf'){line(-4,-3,8,p?.[12]||'#e73518');line(-6,-2,4,p?.[14]||'#ffb32a')}
      if(o==='visor'){line(-4,2-h,8,p?.[13]||'#69e7ff');line(-2,2-h,2,p?.[15]||'white')}
      if(o==='band'){line(-4,1-h,8,p?.[12]||'#ff3826');line(-6,-h,3,inks[3])}
      if(o==='crown'){line(-3,-h,5,p?.[14]||'#ffad04');for(let i=-3;i<=1;i+=2)line(i,-h-1,1,p?.[15]||'#ffee83')}
    }
  }
  const label={
    saber:['Parade','Parry'],magnet:['Grappin','Grapple'],ice:['Glissade','Slide'],gravity:['Inversion','Invert'],beat:['Tambour','Drum']
  }[game.power][fr?0:1]
  function paint(s,mode='play',time=s.tick){
    const w=scenes[s.l], l=sim.levels[s.l], t=Math.floor(time),cam=Math.max(game.challenge&&mode==='play'?-10:0,Math.floor(s.x)-45)
    const world=worlds[s.l],age=Math.min(1,Math.max(t/1800,cam/(l.end-120)))
    const [,sky,,,far,,mid,,,,ink,bark,leaf,rim,gold,light]=world.palette
    const env=life[s.l]
    if(game.blocks&&mode!=='landscape')rect(0,0,160,144,mid)
    else world.back(rect,t,cam,s.x-cam,age)
    // Give the first world depth behind the interactive foreground object.
    // These silhouettes scroll more slowly than the playable strip.
    if(!game.blocks&&!w.biome&&game.story&&plan&&s.l===0){
      const offset=Math.floor(cam/3)
      if(w.name==='Ruche'){
        for(let i=-1;i<12;i++){
          const x=i*15-offset%15,y=59+((i+Math.floor(offset/15))%2)*8
          for(let row=0;row<3;row++)for(let j=-7;j<=7;j++){
            const edge=8-Math.max(0,Math.abs(j)-3)
            rect(x-edge,y+row*16+j,edge*2,1,j===-7?gold:mid)
            if(Math.abs(j)<6)rect(x-edge+2,y+row*16+j,edge*2-4,1,bark)
          }
        }
      }else if(w.name==='Cristal'){
        for(let i=0;i<8;i++){
          const x=i*27-offset%27,y=40+(i*19+Math.floor(offset/27)*19)%31
          rect(x-1,y,3,111-y,ink)
          for(let j=0;j<3;j++)for(let r=0;r<17;r++){
            const span=Math.floor((j+2)*r/6)
            rect(x-span,y+r+j*10,span+1,1,mid)
            if(span)rect(x+1,y+r+j*10,span,1,r%7===0?rim:far)
          }
          rect(x,y-2,1,3,light)
        }
      }
    }
    const foreground=()=>world.weather(rect,t,cam,true)
    function disk(x,y,r,c){
      for(let j=-r;j<=r;j++){const v=Math.round(Math.sqrt(r*r-j*j));rect(x-v,y+j,2*v+1,1,c)}
    }
    const power=game.power, intro=s.x<l.intro
    const action=game.story?.action[fr?0:1]||{
      saber:['Renvoie les boulets','Return the shots'],gravity:['Vise les sommets','Reach the ceiling'],
      ice:['Brise les prismes','Shatter the prisms'],magnet:['Accroche les étoiles','Hook the stars'],beat:['Frappe sur le temps','Play on the beat']
    }[power][fr?0:1]
    function line(x1,y1,x2,y2,c,r=1){
      const len=Math.max(1,Math.ceil(Math.hypot(x1-x2,y1-y2)))
      for(let j=0;j<=len;j++)rect(x1+(x2-x1)*j/len,y1+(y2-y1)*j/len,r,r,c)
    }
    function star(x,y,c,size=3){
      rect(x-size,y,2*size+1,1,c);rect(x,y-size,1,2*size+1,c);rect(x-1,y-1,3,3,c)
    }
    function actor(frame,x,y,scale,face){
      const a=s.attack, weapon=game.weapon, dir=a?s.aim:face
      const phase=a>16?0:a>=10?1:2
      const pose=a?(weapon?.poses?.[phase]||game.frames[[1,4,2][phase]]):game.frames[frame]
      const lean=a?[ -1,2,0 ][phase]*dir*scale:0
      sprite(pose,x+lean,y,scale,dir,true)
      if(!a)return
      const c=weapon.color||gold, hand=x+lean+dir*6*scale,h=y-6*scale
      if(weapon.kind==='blade'){
        const angle=a>16?-1.35-(22-a)*.09:a>=10?-1.4+(16-a)*.31:.46+(10-a)*.08
        const tip=hand+dir*Math.cos(angle)*20*scale,v=h+Math.sin(angle)*20*scale
        if(phase===1)for(let i=0;i<14;i++){
          const r=angle-i*.073
          rect(hand+dir*Math.cos(r)*20*scale,h+Math.sin(r)*20*scale,2*scale,2*scale,i<6?light:c)
        }
        line(hand,h,tip,v,ink,4*scale);line(hand,h,tip,v,c,2*scale);star(tip,v,light,2*scale)
      }else if(weapon.kind==='bow'){
        const pull=phase===0?6:1
        for(const sign of [-1,1]){
          line(hand-dir*pull*scale,h,hand,h+sign*8*scale,light)
          line(hand,h+sign*8*scale,hand+dir*4*scale,h,c,2*scale)
        }
      }else{
        line(hand-dir*2*scale,h+5*scale,hand+dir*2*scale,h-4*scale,ink,2*scale)
        disk(hand+dir*2*scale,h-4*scale,(phase===0?4:2)*scale,c);star(hand+dir*2*scale,h-4*scale,light,2*scale)
      }
    }
    function emit(kind,x,y,age,face=1){
      const strip=kind==='dust'?soils[s.l]:effects[kind], [ox,oy]=strip.anchor
      for(const [u,v,width,color] of strip.images[Math.floor(age/2)%strip.frames]){
        rect(x+(face===1?u-ox:ox-u-width+1),y+v-oy,width,1,color)
      }
    }
    function particles(){
      if(s.shot)emit('projectile',s.shot.x-cam,s.shot.y,t,Math.sign(s.shot.dx))
      if(s.power)emit('aura',s.x-cam,s.y+(s.inverted?1:-1)*(intro?10:7),t)
      for(const b of s.bursts)emit(b.kind,b.x-cam,b.y,s.tick-b.start)
      if(game.weapon){
        rect(99,16,27,3,ink)
        rect(100,17,25*(1-s.reload/sim.recovery),1,game.weapon.color||gold)
      }
    }
    // A world owns its animated silhouette. The two parallax layers stay independent.
    function scenery(reveal=1){
      const drop=plan?Math.round((1-reveal)*90):0
      const kind=motions[s.l],u=t/12,flap=Math.sin(u)
      const x=plan?40+Math.sin(u/5+s.l)*17:(w.landmark?34:105)+Math.sin(u/5+s.l)*22,y=49+Math.sin(u/2)*4-drop
      if(kind==='whale'||kind==='manta'){
        const manta=kind==='manta'
        for(let i=-13;i<=13;i++){
          const r=manta?(13-Math.abs(i))*.7:Math.sqrt(1-(i/13)**2)*6
          const v=y+Math.sin(i*.22+u)*2
          rect(x+i,v-r,1,1+2*r,ink);rect(x+i,v,1,1+r,mid)
        }
        for(const d of [-1,1])line(x-12,y,x-20,y+d*5+3*flap,ink,3)
        if(manta)for(const d of [-1,1])line(x,y,x+d*14,y-6-6*flap,gold,2)
        else for(let j=0;j<5;j++)rect(x+5+j%3*3,y-9-(t/4+j*5)%14,2,2,light)
        rect(x+8,y-2,2,2,light)
      }else if(kind==='windmill'){
        const cx=plan?38:102,cy=49-drop
        for(let j=0;j<32;j++)rect(cx-3-j/6,cy+j,7+j/3,1,mid)
        for(let j=0;j<4;j++){
          const a=u/3+j*Math.PI/2
          line(cx,cy,cx+17*Math.cos(a),cy+17*Math.sin(a),ink,2)
          line(cx+8*Math.cos(a),cy+8*Math.sin(a),cx+16*Math.cos(a),cy+16*Math.sin(a),light,3)
        }
        disk(cx,cy,3,gold)
      }else if(kind==='volcano'){
        const x=plan?40:108,y=47-drop
        for(let j=0;j<29;j++){
          rect(x-5-j,y+j+8,10+2*j,1,mid);rect(x+2+j*.4,y+j+8,3+j*.6,1,bark)
          if(j<19)rect(x+Math.sin(j*.5)*2+j*.32,y+j+8,2,1,j<4?gold:leaf)
        }
        for(let j=0;j<11;j++){
          const q=(t/35+j*.21)%1
          rect(x+(j-5)*q*4,y+9-Math.sin(q*3.14)*(12+j),2,3,j%3?gold:light)
        }
      }else if(kind==='jelly'){
        for(let j=0;j<5;j++)for(let k=0;k<14;k++)rect(x-8+j*4+Math.sin(k/3+u+j)*2,y+k,1,2,light)
        for(let j=0;j<10;j++)rect(x-j-2,y-9+j,4+2*j,1,j<3?light:mid)
        rect(x-11,y,23,2,gold);rect(x-4,y-4,2,2,ink);rect(x+4,y-4,2,2,ink)
      }else if(kind==='kite'||kind==='moth'){
        if(kind==='kite'){
          for(let j=0;j<27;j++)rect(x+Math.sin(u+j/4)*4,y+6+j,1,2,j%6?ink:gold)
          for(let j=-9;j<=9;j++){const v=9-Math.abs(j);rect(x-v,y+j,2*v+1,1,j<0?light:gold)}
        }else{
          for(const d of [-1,1])for(let j=0;j<12;j++){
            const span=3+(12-j)*(.72+.34*flap)
            if(plan)rect(x+(d<0?-span-1:0),y-6+j,span+1,1,ink)
            rect(x+(d<0?-span:0),y-6+j,span,1,j%4?gold:light)
          }
          rect(x-1,y-6,3,14,ink)
        }
      }else if(kind==='comet'){
        const a=(t*.7+40)%215-20
        for(let i=0;i<24;i++)rect(a-i,32-drop+i*.4+Math.sin(i*.4+u),2,i<8?4:2,i<8?light:gold)
        star(a,32-drop,light,4)
      }else{
        for(let i=-9;i<=9;i++){
          const a=3+Math.round(11*(1+Math.sin(u*2+i*.68))/2)
          rect(x+i*3,y-a,2,a*2,mid);rect(x+i*3,y-a,2,2,light);rect(x+i*3,y+a,2,1,gold)
        }
      }
    }
    const family=game.challenge
    const cue=({push:['>','Maintiens droite','Hold right'],deliver:['B','B au relais','B at the post'],
      slide:['B','B pour glisser','B to slide'],leap:['A','A pour sauter','A to jump'],
      climb:['A','A à l’échelle','A at the ladder'],collect:['A','A sous la cible','A below target'],
      escape:['A','Cours et saute','Run and jump'],mend:['B','B à proximité','B up close']})[family]
    function stage(){
      const hero=s.x-cam,base=111
      if(power==='gravity'){
        for(const y of [26,111]){
          rect(0,y,160,6,ink);rect(0,y+1,160,1,gold)
          for(let j=-cam%10;j<160;j+=10)rect(j,y+2,5,3,mid)
        }
      }
      if(power==='saber'){
        for(let i=0;i<10;i++){
          const x=i*19-cam%19
          rect(x,111,18,14,bark);rect(x,111,18,3,gold);rect(x+3,119,2,2,ink)
          rect(x,125+3*Math.sin(t/12+i),19,20,mid)
        }
        rect(0,104,160,2,ink)
      }
      if(power==='ice'){
        rect(0,111,160,33,mid);rect(0,111,160,3,light)
        for(let i=0;i<20;i++)rect((i*47+800-cam)%182-22,116+i%6*4,7+i%13,1,light)
      }
      if(power==='magnet'){
        for(let j=0;j<6;j++){
          const x=j*39-cam%39
          rect(x,111,37,8,ink);rect(x,111,37,2,light);rect(x+2,114,11,2,gold)
          for(let k=0;k<3;k++)rect(x+5+k*10,120,4,5+Math.sin(k+t/8)*3,sky)
        }
      }
      if(power==='beat'){
        const b=t%36
        for(let j=0;j<8;j++){
          const x=j*24-cam%24, on=(Math.floor((cam+x)/24)-Math.floor(t/18))%4===0
          rect(x,111,22,10,on?rim:ink);rect(x,111,22,2,on?light:leaf)
          rect(x,123,22,22,mid)
        }
        for(let j=-2;j<=2;j++){
          const x=hero+36*j-b
          rect(x,134,3,5,gold)
        }
        rect(hero-2,130,7,3,light);rect(hero,131,3,11,light)
      }
      if(w.biome)world.ground(rect,0,111,160,power==='beat'&&!cue?12:33,cam,t)
      if(family==='leap'){
        for(const x of l.targets){
          const u=x-cam
          if(u< -120||u>240)continue
          if(w.biome==='space'||w.biome==='kitchen'){
            rect(u-107,111,98,17,ink)
            if(w.biome==='space'){
              for(let j=0;j<16;j++)rect(u-107+j*2,111+j,98-4*j,1,j<3?rim:mid)
              for(let j=0;j<5;j++)rect(u-93+j*14,115+(j%3)*3,7,2,bark)
            }else{
              rect(u-107,111,98,4,gold)
              for(const p of [u-102,u-20])rect(p,115,5,14,bark)
            }
          }
        }
      }
      if(env.mask)env.water(rect,t,cam,s.contact)
      if(family==='escape'&&game.story)
        sprite(game.story.prop,s.chaser-cam,111,2,1,false,[ink,bark,leaf,light])
      if(s.cargo&&game.story)sprite(game.story.prop,hero-5,s.y-28,1)
      for(const [i,target] of l.targets.entries()){
        const x=target-cam
        if(x< -36||x>198)continue
        const hit=s.wins.includes(i)
        if(game.story){
          // Reuse the collision zones of the chosen power. The prop responds
          // only once the physics engine has actually recorded the hit.
          const {prop,effect}=game.story
          if(cue){
            const draw=(u,y,scale=2)=>sprite(prop,u,y,scale,1,false,[ink,mid,hit?rim:gold,light])
            if(family==='push'){
              rect(x+29,109,19,3,hit?rim:gold)
              draw(x+(hit?38:i===s.wins.length?s.pushed:0),110)
            }else if(family==='deliver'){
              if(!hit&&!(s.cargo&&i===s.wins.length))draw(x-38,99,1)
              rect(x-2,85,5,26,ink);rect(x-9,82,19,12,ink);rect(x-8,83,17,10,hit?rim:gold)
              rect(x-5,86,11,3,ink);rect(x+7,76,2,12,bark);rect(x+9,76,6,5,leaf)
              if(hit)draw(x,77,1)
            }else if(family==='climb'){
              for(const d of [-7,6])rect(x+d,49,3,62,ink)
              for(let j=0;j<8;j++)rect(x-5,51+j*8,11,3,gold)
              rect(x-16,46,33,4,bark)
              if(!hit)draw(x,44,1)
            }else if(family==='leap'){
              rect(x-9,111,18,33,ink)
              for(const d of [-1,1])rect(x+(d<0?-27:9),110,18,4,light)
              if(!hit)draw(x,75,1)
            }else if(family==='escape'){
              for(let j=0;j<9;j++)rect(x-9+j,110-j,18-j*2,2,j%2?gold:ink)
            }else if(family==='slide'){
              rect(x-10,63,20,23,ink);rect(x-9,79,18,6,gold)
              if(!hit)draw(x,76,1)
            }else if(family==='mend'){
              draw(x,109)
              if(!hit)line(x-4,85,x+4,108,ink,2)
              else star(x,80,rim)
            }else if(!hit)draw(x,84+Math.round(2*Math.sin(t/12)))
            continue
          }
          const y=power==='gravity'?(i%2?108:53):power==='magnet'?48:105
          const q=hit?Math.min(1,(42-(s.fxX===target?s.fx:0))/42):0
          const dx=effect==='send'?Math.round(q*54):0
          const dy=effect==='lift'?-Math.round(q*48):effect==='send'?-Math.round(Math.sin(q*3.14)*24):0
          if(hit&&effect==='break'){
            for(let j=0;j<7;j++)rect(x+(j-3)*q*8,y-5-Math.sin(q*3.14)*(12+j),3,3,j%2?mid:gold)
          }else{
            if(hit&&effect==='light')disk(x,y-9,13+Math.floor(2*Math.sin(t/6)),gold)
            if(!hit&&effect==='mend')line(x-3,y-20,x+3,y,ink,2)
            sprite(prop,x+dx,y+dy,2,1,false,[ink,mid,hit?rim:gold,light])
            if(hit&&effect==='mend')for(let d=-1;d<=1;d++)line(x-5,y-9+d*5,x+5,y-6+d*5,light,2)
            if(hit&&effect==='pulse')for(const sign of [-1,1])for(let n=0;n<3;n++)rect(x+sign*(12+n*3),y-6-n*2,2,4+n*2,(t>>2)%2?rim:light)
          }
          if(!hit&&power==='gravity')text(i%2?'v':'^',x,i%2?80:68,11,light)
          if(!hit&&power==='beat'){rect(x-5,69,11,11,ink);text('B',x,78,10,gold)}
          continue
        }
        if(power==='saber'){
          const y=96
          if(!hit){
            disk(x,y,7,ink);disk(x-2,y-2,2,light)
            for(let k=1;k<5;k++)rect(x+6+k*3,y+(k%2)*2,4,2,k%2?gold:light)
            sprite(foes[(t>>3)%4],x+34,108,2,-1)
          }else if(s.fx&&s.fxX===target){
            const q=x+(42-s.fx)*1.6
            disk(q,y-(42-s.fx)*.35,6,ink);star(q,y-(42-s.fx)*.35,gold)
            line(x,y,q-6,y-(42-s.fx)*.35,light,2)
          }
        }else if(power==='gravity'){
          const y=i%2?98:47
          if(!hit){for(let j=-8;j<=8;j++){const r=8-Math.abs(j);rect(x-r,y+j,r*2+1,1,ink)}star(x,y,gold,4)}
          text(i%2?'v':'^',x,i%2?82:68,11,light)
        }else if(power==='ice'&&!hit){
          for(let j=0;j<16;j++){
            const width=Math.min(j,15-j)*1.3
            rect(x-width,80+j*2,width+1,2,plan?light:'#eeffff');rect(x,80+j*2,width,2,plan?mid:'#19aade')
          }
          star(x-2,89,gold)
        }else if(power==='magnet'){
          if(!hit){disk(x,41,9,ink);disk(x,41,6,gold);star(x,41,light,5)}
          if(!hit)for(let k=0;k<4;k++)star(x-20+k*12,60-Math.sin(k)*9,light)
        }else if(power==='beat'&&!hit){
          rect(x-8,90,17,14,ink);rect(x-8,91,17,3,plan?rim:'#58fff0');rect(x-8,99,17,3,plan?leaf:'#ff5fd4')
          text('B',x,84,10,gold)
        }
      }
      if(s.fx){
        for(let j=0;j<12;j++){
          const r=(42-s.fx)*.8, a=j*6.28/12
          rect(s.fxX-cam+Math.cos(a)*r,s.fxY-12+Math.sin(a)*r,3,3,j%2?light:gold)
        }
        const points=power==='beat'&&s.sync?'SYNC +10':'+5'
        const tx=Math.min(128,hero+15),ty=62-Math.floor((42-s.fx)/3)
        rect(tx-(points.length>2?26:9),ty-10,points.length>2?52:18,13,ink)
        text(points,tx,ty,10,gold)
      }
      if(s.power&&(!cue||family==='slide')){
        if(power==='saber')for(let j=0;j<30;j++){
          const a=j*.07-1.6
          rect(hero+24*Math.cos(a),s.y-12+24*Math.sin(a),3,3,light)
        }
        if(power==='ice')for(let j=0;j<6;j++)rect(hero-j*7-8,106-j%3*3,8,2,light)
        if(power==='magnet'){line(hero,s.y-8,s.hook-cam,41,ink,3);line(hero,s.y-9,s.hook-cam,41,light)}
        if(power==='beat')for(let j=0;j<5;j++){
          const block=Math.floor(s.x/16)-2+j,x=block*16-cam,y=111-6*(block%5)
          rect(x,y,14,4,plan?rim:'#46ffe5');rect(x,y+3,14,2,plan?leaf:'#ff55d0')
        }
      }
      const frame=!s.ground?s.v<0?6:7:s.walk?2+Math.floor(t/6)%4:Math.floor(t/28)%2
      const lift=s.walk&&s.ground?Math.floor(Math.abs(Math.sin(t/4))*3):0
      ctx.save()
      ctx.translate(Math.floor(hero),Math.round(s.y))
      if(s.inverted)ctx.scale(1,-1)
      if(s.power&&power==='ice')ctx.scale(1.13,.7)
      if(s.power&&power==='magnet')ctx.rotate(Math.sin((57-s.power)/57*Math.PI*2)*.4)
      if(s.power&&power==='beat')ctx.scale(1,1+.12*Math.sin(t/3))
      actor(frame,0,-lift,2,s.face)
      ctx.restore()
      foreground()
      particles()
      rect(0,0,160,16,ink);text((cue?.[0]||'B')+'  '+action,5,11,8,light,'left',122)
      text(game.requirePower?(s.marks?'OK':'0/1'):s.wins.length+'/'+l.targets.length,156,11,8,gold,'right')
      rect(0,15,160*s.x/l.intro,1,gold)
      if(cue||power!=='beat'){
        rect(0,128,160,16,ink)
        text('+'+s.score,5,139,8,gold,'left')
        const message=game.story?.action||{saber:['PARADE','PARRY'],beat:['TEMPO','BEAT'],ice:['GLISSADE','SLIDE'],gravity:['INVERSION','FLIP'],magnet:['GRAPPIN','GRAPPLE']}[power]
        text(cue?cue[fr?1:2]:s.fx?message[fr?0:1]+' !':s.cool?'...':'B',80,139,8,light,'center',100)
        for(let j=0;j<2;j++){rect(136+10*j,132,7,7,mid);if(s.shield>j)star(139+10*j,135,gold)}
      }
    }
    if(game.oneButton&&mode!=='landscape'){
      const title=mode==='title', preview=title&&!game.reduced, phase=t%84
      const x=title?46:s.x-cam
      const leap=preview&&phase<42?Math.max(0,Math.round(3.85*phase-.09*phase*(phase+1))):0
      const y=title?111-leap:Math.round(s.y)
      if(w.biome)world.ground(rect,0,111,160,33,cam,t)
      else env.platform(rect,0,111,160,33)
      if(!game.blocks){
        if(game.story&&w.landmark)sprite(w.landmark,116,76,2,1,false,[ink,mid,gold,light])
        if(!w.biome)env.details(rect,t)
        env.water(rect,t,cam,s.contact)
      }
      for(const e of l.events){
        const u=title?66-phase:e.x-cam
        if(u>=-6&&u<=165&&e.i>=s.cleared){
          rect(u-4,102,9,9,ink);rect(u-3,103,7,2,gold)
          // Two teeth distinguish the hazard from a pickup.
          rect(u-3,99,2,4,leaf);rect(u+2,99,2,4,leaf)
        }
        if(title)break
      }
      if(game.blocks)rect(x-5,y-12,11,12,light)
      else sprite(game.frames[s.won?9:leap||!s.ground?6:2+(t>>3)%4],x,y,1,1,true)
      if(!s.saveUsed){rect(x-6,y-7,5,5,ink);rect(x-5,y-6,3,3,gold)}
      if(s.saveFlash){
        const lift=Math.floor(s.saveFlash/4)%2
        for(const q of [-1,1])for(let a=1;a<=5;a++){
          const wing=x+q*(5+2*a),top=y-6-a*(1+lift)
          rect(wing-1,top-1,4,a+4,ink);rect(wing,top,2,a+2,gold);rect(wing,top,2,1,light)
        }
      }
      if(s.flash)text('+'+s.near,x+12,y-17,9,light)
      rect(0,0,160,15,ink)
      if(!title||t>=12||!preview)text(title?game.title:w.name,4,11,9,light,'left',117)
      text('+'+s.score,156,11,9,gold,'right')
      if(title||s.won||s.hit||mode==='pause'){
        rect(0,128,160,16,ink)
        text(s.won?game.ending[fr?0:1]:s.hit?(fr?'Reprise':'Retry'):title?(game.story?'A   '+action:fr?'A   SAUTER':'A   JUMP'):'PAUSE',80,139,9,light)
      }
      return
    }
    if(w.landmark&&(!family||!w.biome||mode==='landscape')){
      const offset=113-Math.floor(cam/3.5)%192
      for(const x of [offset,offset+192]){
        if(x < -20 || x > 180)continue
        const radius=w.landmark[0].length+1
        if(w.biome){
          rect(x-radius,82,2*radius,2,ink);rect(x-radius,82,2*radius,1,rim)
          rect(x-1,84,3,23,ink);rect(x+1,84,1,23,mid)
        }else if(world.motif==='mist'){
          // Stone pier with water visible through its supports.
          rect(x-radius-2,82,2*radius+4,4,ink)
          rect(x-radius-2,82,2*radius+4,1,gold)
          for(const d of [-1,0,1]){
            const u=x+d*(radius-2)
            rect(u-2,86,5,16,ink);rect(u+1,86,2,13,bark)
            rect(u-4+Math.sin(t/19+d)*2,101,9,1,mid)
          }
        }else if(!plan){
          for(let j=0;j<21;j++)rect(x-radius-j,82+j,radius*2+2*j,1,j===0?gold:far)
        }else{
          const grain=plan.materials.join(' ').toLowerCase()
          if(/mousse|wood|bois|moss/.test(grain)){
            for(let j=-radius;j<=radius;j++){
              const length=3+Math.floor((radius-Math.abs(j))*.54)+Math.abs(j*17)%4
              rect(x+j,82,1,length,bark);rect(x+j,82,1,1+Math.abs(j)%3,leaf)
              if(j%5===0)for(let k=0;k<8;k++)rect(x+j+world.wind(t)*k*.36,81+length+k,1,1,k%3?leaf:rim)
            }
          }else if(/cuivre|metal|basalte|copper/.test(grain)){
            for(let j=-3;j<=3;j++){
              const height=82+Math.max(0,Math.abs(j)-1)*3
              rect(x+5*j-2,height,5,106-height,bark);rect(x+5*j+1,height,2,106-height,mid)
              rect(x+5*j-2,height,5,1,gold)
              if(j===0||j===-2)rect(x+5*j-1,height+1,1,5+Math.round(Math.sin(t/20)*3),leaf)
            }
          }else if(/sel|nacre|perle|salt|pearl/.test(grain)){
            for(let j=0;j<5;j++)rect(x-radius-2*j,82+j,radius*2+4*j,1,j<2?mid:bark)
            for(let j=0;j<8;j++){
              const width=radius+8-j*2
              rect(x-width+Math.sin(t/10+j)*3,88+j*2,width*2,1,j%3?rim:light)
            }
          }else{
            for(let j=0;j<7;j++)rect(x-radius+j,82+j,2*(radius-j),1,j%3?mid:rim)
            rect(x-1,91+Math.sin(t/18)*2,3,3,gold)
          }
        }
        sprite(w.landmark,x,82,2,1,false,[ink,mid,gold,light])
      }
    }
    // A resident arrives after the establishing shot. Animate its entrance
    // and let it leave before the next cycle, even when the player is idle.
    if(w.biome){
      if(mode==='landscape')world.ground(rect,0,111,160,33,cam,t)
    }else if(plan){
      const phase=(t+17*s.l)%320
      const reveal=Math.max(0,Math.min(1,(phase-60)/26,(282-phase)/26))
      if(reveal>0)scenery(reveal)
    }else if(!world.motif||w.motion)scenery()
    if(!w.biome){
      if(world.motif)world.vignette(rect,t,cam)
      env.details(rect,t)
    }
    if(mode==='landscape'){foreground();env.water(rect,t,cam);return}
    if(intro&&mode!=='title'){
      stage()
      if(s.hit){rect(4,51,152,22,ink);text(cue?cue[fr?1:2]:power==='gravity'?(fr?'B   Vise le plafond':'B   Touch the ceiling'):fr?'B   Réussis une cible':'B   Hit a target',80,65,10,light)}
      if(mode==='pause'){rect(25,49,110,24,ink);text('PAUSE',80,65,11,light)}
      return
    }
    if(intro&&mode==='title'){rect(0,111,160,33,ink);rect(0,105,160,6,gold)}
    for(const [start,end,y] of l.floor){
      const x=Math.ceil(start)-cam,b=Math.ceil(end)-cam
      if(b<0||x>160)continue
      const h=end-start<26?8:144-y
      if(w.biome)world.ground(rect,x,y,b-x,h,cam,t)
      else env.platform(rect,x,y,b-x,h)
    }
    if(l.spring&&!s.saveUsed&&Math.abs(l.spring.x-cam-80)<95){
      const x=l.spring.x-cam,y=l.spring.y+6
      for(let j=0;j<3;j++)rect(x-6+j%2*3,y+3+j*3,10,2,mid)
      rect(x-9,y,18,3,gold);rect(x-8,y,16,1,light)
    }
    if(mode==='title'||s.won){
      rect(0,11,160,27,ink);text(game.title,80,29,16,light)
      sprite(game.frames[s.won?9:(t>>5)%2],80,99+Math.floor(2*Math.sin(t/12)),3,1,true)
      foreground()
      rect(0,111,160,33,ink)
      text(s.won?game.ending[fr?0:1]:(fr?'START   JOUER':'START   PLAY'),80,125,10,gold)
      text(s.won?('+'+s.score+'   /   '+counted(s.dead,fr,fr?'chute':'fall')):(cue?.[0]||'B')+'   '+action,80,137,8,light)
      return
    }
    l.loot.forEach(([x,y],i)=>{
      if(s.coins.includes(i)||Math.abs(x-cam-80)>86)return
      const z=x-cam,h=y+Math.round(Math.sin(t/12+i)*2)
      rect(z-3,h-2,7,5,ink);rect(z-2,h-3,5,7,ink);rect(z-2,h-1,5,3,gold);rect(z-1,h-2,3,5,gold);rect(z,h-1,1,2,light)
    })
    for(const e of l.events){
      if(s.kills.includes(e.i)||Math.abs(e.x-cam-80)>146)continue
      const [world,h]=sim.enemy(e,s),x=world-cam,k=e.t
      if(k==='!'||k==='c'&&game.power!=='saber'){
        for(let i=-1;i<=1;i++)for(let j=0;j<5;j++)rect(x+i*6-2+Math.floor(j/2),h-2-j*2,5-2*Math.floor(j/2),2,j>2?light:plan?leaf:'#ef423a')
      }else if('whfcB'.includes(k)){
        const boss=k==='B'
        sprite((boss?guardian:foes)[(t>>3)%4],x,h,boss?3:1,1,false,[ink,plan?leaf:'#ee472e',gold,light])
        if(boss){for(let i=0;i<s.boss;i++)rect(x-15+i*11,h-48,9,3,gold);text(game.requirePower&&power==='saber'&&game.weapon?'C':'B',x-24,h-22,9,light)}
        if(k==='c'||boss){const q=sim.projectile(e,s)-cam;disk(q,h-5,4,ink);disk(q,h-5,2,gold)}
        if(k==='f'){rect(x-9,h-7,4,2,light);rect(x+6,h-7,4,2,light)}
      }
      if(k==='X'||k==='p'){
        if(s.power&&game.power==='beat')rect(x-42,h,84,3,gold)
        if(k==='X')text('B',x,h-12,10,light)
      }
    }
    const x=s.x-cam
    if(game.requirePower&&power==='beat'){
      const phase=s.tick%36
      rect(99,20,27,3,ink)
      rect(100,21,Math.floor(25*(1-phase/36)),1,phase<8||phase>28?light:gold)
      if(s.chain)text('x'+s.chain,133,25,8,light)
    }
    if(s.power){
      if(game.power==='saber')for(let j=0;j<17;j++)rect(x+j,s.y-4-j,3,2,light)
      if(game.power==='magnet'){
        const hook=Math.min(153,x+Math.floor((s.y-28)*.4))
        line(x,s.y-9,hook,21,ink,2);line(x,s.y-9,hook,21,light)
        disk(hook,21,5,ink);star(hook,21,gold)
      }
      if(game.power==='ice')for(let j=1;j<=6;j++)rect(x-j*4,s.y-j%3,3,1,light)
    }
    const pose=s.hit?8:!s.ground?s.v<0?6:7:s.walk?2+(t>>3)%4:(t>>5)%2
    actor(pose,x,s.hit?Math.min(s.y,128)-10:s.y,family?1.5:1,s.face)
    foreground()
    particles()
    rect(0,0,160,15,ink);text((s.l+1)+' '+w.name,4,10,8,light,'left',74)
    text('+'+s.score,156,10,8,gold,'right');rect(0,14,160*s.x/l.end,1,gold)
    rect(98,5,28,5,mid);rect(98,5,28*(1-s.cool/108),5,s.cool?sky:gold)
    for(let i=0;i<s.shield;i++)star(92-i*7,7,gold,2)
    if(mode==='pause'||s.hit){rect(25,49,110,24,ink);text(s.hit?(fr?'Reprise':'Retry'):'PAUSE',80,65,11,light)}
  }
  return {paint,sprite,label,worlds,effects,life}
}
