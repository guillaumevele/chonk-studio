import {run,canCrossChasm} from './robot.js'

// Independent streams prevent a musical change from shifting a platform.
export function seedOf(text){
  let h=2166136261
  for(const c of text.trim().normalize('NFC').toLowerCase())h=Math.imul(h^c.codePointAt(0),16777619)>>>0
  return h
}
export function stream(seed,part){
  let x=(seed^seedOf(part))>>>0
  return limit=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*limit)}
}

export function ramps(source,seed){
  const next=stream(seed,'ramps'),tilt=next(21)-10,glow=next(9)-4
  // Rotate each ramp around the grey axis. The shadow end leans cool and
  // the lit end warm. Reduce chroma first on the most distant plane.
  return source.map((c,i)=>{
    const rgb=c.slice(1).match(/../g).map(s=>parseInt(s,16))
    const y=rgb.reduce((a,b)=>a+b)/3
    const light=[0,1,5,7,9,13,14,15].includes(i)?1:-1
    const angle=(tilt+light*3)*Math.PI/180
    const saturation=([4,5].includes(i)?.8:[6,7].includes(i)?.94:1)
    return '#'+rgb.map((v,k)=>{
      const chroma=(v-y)*Math.cos(angle)+(rgb[(k+1)%3]-rgb[(k+2)%3])*Math.sin(angle)/Math.sqrt(3)
      const n=y+chroma*saturation+glow+(k===0?light*3:k===2?-light*3:0)
      return Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0')
    }).join('')
  })
}

export function compose(input,seed){
  const next=stream(seed,'score')
  const modes={dorian:[0,2,3,5,7,9,10],major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],mixolydian:[0,2,4,5,7,9,10]}
  const mode=Object.keys(modes)[next(4)],scale=modes[mode],root=60+next(8)
  // Beat games use the physics clock (one beat every 36 ticks).
  const tempo=input.power==='beat'?100:[75,90,100,120][next(4)]
  const phrase=[0,2+next(2),4,1+next(3),0,4,5+next(2),1]
  const bass=[0,4,5,4].flatMap(i=>[root-24+scale[i],0,root-12+scale[i],0])
  const drums=Array.from({length:16},(_,i)=>i%4===0?2:i%2===0?1:next(3)===0?1:0)
  const worlds=input.worlds.map((w,j)=>({...w,music:Array.from({length:16},(_,i)=>{
    if(i===15||i===7)return 0
    const degree=i===14?0:(phrase[i%8]+(i===11?2:0)+(i%4?j:0))%7
    return root+scale[degree]+(i===12?12:0)
  })}))
  return {...input,worlds,score:{seed,mode,tempo,bass,drums}}
}

// Change only event order and one crossing. Do not build art or audio until
// the same 60 Hz simulation used by the exported game reaches its exit.
export function candidate(base,seed){
  const next=stream(seed,'crossings')
  const worlds=base.worlds.map(w=>{
    const row=[...w.track],i=next(row.length),j=next(row.length)
    ;[row[i],row[j]]=[row[j],row[i]]
    const gaps=row.flatMap((c,k)=>'gpGX'.includes(c)?[k]:[])
    const crossings=base.challenge&&!canCrossChasm(base.power)?'gGp':'gGpX'
    if(gaps.length)row[gaps[next(gaps.length)]]=crossings[next(crossings.length)]
    // Teach movement on solid ground before the first crossing.
    if(base.challenge&&w===base.worlds[0]){row[0]='.';row[1]='g'}
    return {...w,track:row.join('')}
  })
  return {...base,worlds}
}
export function audition(base,seed){
  const trial=candidate(base,seed)
  const report=run({...trial,encounters:true}).report
  return {trial,seed,won:report.won&&!report.impossible.length,frames:report.frames,
    stopped:report.stopped,impossible:report.impossible}
}
export function chooseRoute(base,seed,tries=12){
  const rejected=[]
  for(let n=0;n<tries;n++){
    const {trial,...proof}=audition(base,(seed+Math.imul(n,0x9e3779b9))>>>0)
    if(proof.won)return {trial,accepted:proof,rejected}
    rejected.push(proof)
  }
  return {rejected}
}
