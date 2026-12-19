// One pixel timeline for the APNG and the console. No browser dependencies.
export function birthSequence(game){
  const p=game.direction?.palette
  const colors=[...game.inks,...(p?[p[10],p[11],p[6],p[15],p[14]]:['#13162f','#363760','#969bdb','#fff9ec','#ffbe57'])]
  const frames=[],width=32,height=28
  const delays=[120,120,130,200,160,130,120,120,80,80,100,130,150,240,100,460]
  const keys={trait:3,oeuf:6,eclosion:10,repos:15}
  // Keep the constellation fixed while the hero moves. This function is also
  // serialized alone in the exported console, so it has no module dependencies.
  let seed=2166136261
  for(const c of (game.heroName||'').trim().normalize('NFC').toLowerCase())
    seed=Math.imul(seed^c.codePointAt(0),16777619)>>>0
  const zenith=[6+seed%20,2+(seed>>>30)]
  const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  const side=pick(2),edge=i=>((side+i)%2?27:3)+pick(2)
  const stars=[[edge(0),9+pick(10)],[edge(1),3+pick(4)],[edge(1),13+pick(7)],
    [edge(0),21+pick(3)],[20+pick(4),24+pick(2)],zenith,[edge(0),3+pick(3)]]
  for(let f=0;f<delays.length;f++){
    const grid=Array.from({length:height},()=>Array(width).fill(4))
    const put=(x,y,v)=>{if(x>=0&&x<width&&y>=0&&y<height)grid[y][x]=v}
    const stamp=(x,y,rows)=>rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(v!=='.')put(x+i,y+j,+v)}))
    const sparkle=(x,y,k)=>{
      if(k<0||k>4)return
      put(x,y,7)
      for(let j=1;j<=Math.min(k,4-k);j++)for(const d of [1,-1]){
        put(x+j*d,y,k===2?8:6);put(x,y+j*d,k===2?8:6)
      }
    }
    stars.forEach(([x,y],i)=>sparkle(x,y,(f+(i===4?10:i*3))%13))
    for(let x=8;x<24;x++)put(x,23,5)
    for(let x=11;x<21;x++)put(x,24,5)
    if(game.challenge||f<4||f>=9){
      const pose=f===14?game.frames[1]:game.hero
      const x0=16-Math.floor(pose[0].length/2),y0=23-pose.length-([2,4,2][f-9]||0)
      const solid=(x,y)=>pose[y]?.[x]!=null&&pose[y][x]!=='.'
      pose.forEach((row,y)=>[...row].forEach((v,x)=>{
        if(v==='.')return
        if(f<4&&!game.challenge){
          if(y<pose.length*(3-f)/4)return
          if(!solid(x+1,y)||!solid(x-1,y)||!solid(x,y+1)||!solid(x,y-1))put(x+x0,23-pose.length+y,6)
          return
        }
        for(const [u,w] of [[0,1],[0,-1],[1,0],[-1,0]])
          if(!solid(x+u,y+w))put(x0+x+u,y0+y+w,6)
        put(x0+x,y0+y,f===9?7:+v)
      }))
      if(f>=9&&f<14){
        const d=f-9
        for(const side of [-1,1]){
          sparkle(16+side*(9+d),9-d,d+1)
          sparkle(16+side*(10+d),17+d,d)
          if(d<3)stamp(15+side*(7+d*2),19+d,['73','6.'])
        }
      }
    }else{
      const dx=[0,-1,1,0,0][f-4],dy=f===7?1:0
      stamp(10+dx,9+dy,['....6666....','...677776...','..67777776..','.6777777736.','.6778777336.','677888773336','677787773336','677777773336','677773333336','677333333366','.6333333366.','.6633333666.','..66666666..','....5555....'])
      if(f>=6)stamp(13+dx,10+dy,['...4..','..4...','...4..','....4.','...4..'])
      if(f>=7)stamp(10+dx,14+dy,['4....4....44','.4..4.4..4..','..44...44...'])
      if(f===8){
        for(let y=5;y<23;y++)for(let x=6;x<26;x++)if(Math.abs(x-16)+Math.abs(y-14)<9)put(x,y,7)
        for(let x=1;x<31;x++)put(x,14,7)
        for(let y=1;y<27;y++)put(16,y,7)
      }
    }
    frames.push(grid.map(row=>row.join('')))
  }
  return {colors,width,height,frames,delays,keys}
}

// Wrap the title only. Starting immediately still reaches the game on the first input.
export function withBirth(mount,sequence){
  return (game,physics,painter,skies,fr)=>api=>{
    const base=mount(game,physics,painter,skies,fr)(api)
    if(game.oneButton)return base
    const {colors,frames,delays}=sequence(game),ctx=api.ctx
    const replay=document.createElement('button')
    replay.textContent=fr?'Revoir la naissance':'Replay hatching'
    replay.id='birth'
    document.querySelector('nav').append(replay)
    let frame=0,elapsed=0
    const reset=()=>{frame=0;elapsed=0;replay.blur()}
    replay.onclick=reset
    replay.onkeydown=e=>{if(['Enter','Space'].includes(e.code))e.stopPropagation()}
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)frame=frames.length
    return {...base,
      image(dt){
        const title=base.etat().mode==='title'
        replay.hidden=!title
        if(!title)frame=frames.length
        elapsed+=dt*1000
        while(frame<frames.length&&elapsed>=delays[frame])elapsed-=delays[frame++]
        if(frame===frames.length)return base.image(dt)
        ctx.fillStyle=colors[4];ctx.fillRect(0,0,160,144)
        frames[frame].forEach((row,y)=>[...row].forEach((v,x)=>{
          if(v!=='4'){ctx.fillStyle=colors[v];ctx.fillRect(16+x*4,2+y*4,4,4)}
        }))
        ctx.textAlign='center';ctx.font='bold 13px monospace';ctx.fillStyle=colors[7]
        ctx.fillText(game.heroName,80,121,150)
        ctx.font='bold 8px monospace';ctx.fillStyle=colors[8]
        ctx.fillText(fr?'START   JOUER':'START   PLAY',80,136)
      },
      etat:()=>({...base.etat(),birthFrame:frame<frames.length?frame:null}),
      arreter(){replay.remove();base.arreter()}
    }
  }
}
