// Pure, serializable pixel renderer shared by the console, editor and Node exporter.
// Each frame is a list of opaque horizontal runs. A projectile points to the right.
export function effectStrip({kind,size=40,frames=8,seed=51,palette,core='#fffef5',power='magnet'}){
  const themes={
    projectile:['#17265d','#265ee7','#35d4ff','#a2faff'],
    impact:['#822235','#ef4829','#ff9e26','#ffe475'],
    pickup:['#7b317e','#e85cb8','#ffb737','#fff19b'],
    dust:['#483850','#9f6b67','#daa978','#ffebbc'],
    aura:{saber:['#842846','#e95028','#ffae28','#ffec93'],ice:['#245797','#2482db','#51e4fd','#bbfffa'],
      magnet:['#37359c','#5954eb','#42d1f6','#b8fbff'],gravity:['#511f87','#ad42dc','#ff8bef','#ffcefe'],
      beat:['#075859','#12b094','#52edbc','#e3ff76']}[power]
  }
  const colors=[...(palette||themes[kind]),core]
  const ink=i=>Math.round(i*(colors.length-1)/4)
  const grid=new Uint8Array(size*size),unit=size/40
  const pixel=(u,v,i)=>{
    if(u>=0&&u<size&&v>=0&&v<size)grid[v*size+u]=ink(i)+1
  }
  const paint=(x,y,i)=>pixel(Math.floor((20+x)*unit),Math.floor((20+y)*unit),i)
  function dot(x,y,r,i){
    const R=Math.round(r*unit),u=Math.floor((20+x)*unit),v=Math.floor((20+y)*unit)
    for(let j=-R;j<=R;j++)for(let k=-R;k<=R;k++)
      if(j*j+k*k<=R*R+R*.4)pixel(u+k,v+j,i)
  }
  function line(x,y,a,b,r,i){
    const steps=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)*unit*1.6))
    for(let j=0;j<=steps;j++)dot(x+(a-x)*j/steps,y+(b-y)*j/steps,r,i)
  }
  function star(x,y,r,i){
    line(x-r*.7,y,x+r*.7,y,0,i);line(x,y-r,x,y+r,0,i)
    if(r>2)dot(x,y,1,i)
    paint(x,y,4)
  }
  let state=seed>>>0
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
  const tau=Math.PI*2
  const sparks=Array.from({length:16},(_,i)=>({a:(i+.55*random())*tau/16,length:11+6*random(),lag:random()*.24,drift:random()*2-1}))
  const images=[]
  for(let f=0;f<frames;f++){
    grid.fill(0)
    const p=f/frames,t=f/(frames-1),phase=p*tau
    if(kind==='projectile'){
      for(let j=0;j<3;j++){
        let a=10,b=0
        for(let i=1;i<=8;i++){
          const x=10-i*3.4,y=(j-1)*i*.52+Math.sin(phase*2+i*2.7+j*3)*2.1+sparks[i+j].drift
          line(a,b,x,y,i<5&&j===1?1:0,j===1?(i<5?3:2):1)
          if(i%3===0)line(x,y,x-3,y+(j?2:-2),0,2)
          a=x;b=y
        }
      }
      for(let i=0;i<8;i++){
        const s=sparks[i],q=(p+s.lag*4)%1
        dot(7-24*q,s.drift*(4+6*q),q<.25?1:0,i%3+1)
      }
      for(let j=0;j<3;j++){
        const d=6-2*j
        for(let i=-d;i<=d;i++)line(4+j+Math.abs(i)*.45,i,16-j-Math.abs(i)*1.6,i,0,1+j)
      }
      line(1,0,15,0,0,4);star(10,0,3+Math.sin(phase),4)
    }else if(kind==='impact'||kind==='pickup'){
      const hit=kind==='impact',q=Math.max(0,(t-.12)/.88)
      if(t<.12){star(0,0,3,2);dot(0,0,1,4)}
      else{
        const r=(hit?8:5)*(1-q)**2
        for(const [i,s] of sparks.entries()){
          const a=hit?s.a:i*Math.PI/2+.18
          const d=(1-(1-q)**3)*s.length,base=d*(.13+.84*q)
          if((hit||i<4)&&q<.85-s.lag*.6){
            const x=Math.cos(a),y=Math.sin(a)
            line(x*base,y*base,x*d,y*d,(1-q)*(i%2?1:2),i%2?1:2)
            line(x*base,y*base,x*d*.85,y*d*.85,0,3)
          }
          if(q>s.lag&&q<.8+s.lag&&i%2===0){
            const l=(s.length+1)*Math.sqrt(q-s.lag)
            star(Math.cos(s.a)*l,Math.sin(s.a)*l+(hit?2:-4)*q,Math.max(0,2.4-2*q),i%4?2:3)
          }
        }
        if(q<.72){dot(0,0,r,2);dot(0,0,r*.7,4)}
        if(!hit)star(0,1-7*q,Math.max(0,12*Math.sin(Math.PI*(q+.07))),3)
        if(q>.85)star(8,-11,1,2)
      }
    }else if(kind==='dust'){
      for(let j=0;j<12;j++){
        const s=sparks[j],q=Math.max(0,t-s.lag*.7),side=j%2?1:-1
        const x=side*(2+s.length*(1-(1-q)**2)*.86),y=-Math.sin(q*Math.PI*.85)*(3+j%3*3)+s.drift
        const r=(3+j%3)*Math.sin(Math.PI*Math.min(1,q*1.14))**.65
        if(q<.86){dot(x,y,r,0);dot(x,y-1,r*.8,1);dot(x-side,y-r*.56,r*.42,2)}
        if(q>.22&&q<.95)dot(x+side*2,y-2-j%3,0,j%3===0?4:3)
      }
      if(t<.5)line(-4-21*t,0,4+21*t,0,0,3)
      else paint(-16,-5,2)
    }else{
      const lobes={beat:8,saber:2,magnet:3,gravity:4,ice:6}[power]
      for(let j=0;j<lobes;j++){
        const theta=phase+j*tau/lobes
        let prev
        for(let i=0;i<=14;i++){
          const q=i/14,a=theta-q*4.6/lobes
          const r=power==='ice'?15-4*q:power==='beat'?12+3*Math.sin(phase*2+j*1.57):14+1.6*Math.sin(a*3+phase)
          const x=r*Math.cos(a),y=r*Math.sin(a)*(power==='gravity'?.72:1)
          if(prev)line(...prev,x,y,q<.38?1:0,q<.2?3:q<.55?2:1)
          else star(x,y,power==='ice'?3:1,4)
          prev=[x,y]
        }
      }
      for(const s of sparks){
        const q=(p+s.lag*4)%1
        paint(Math.cos(s.a)*(10+q*7),Math.sin(s.a)*(10+q*7),q<.3?4:2)
      }
    }
    const runs=[]
    for(let y=0;y<size;y++)for(let x=0;x<size;){
      const start=x,v=grid[y*size+x++]
      while(x<size&&grid[y*size+x]===v)x++
      if(v)runs.push([start,y,x-start,colors[v-1]])
    }
    images.push(runs)
  }
  return {kind,size,frames,seed,colors,images,anchor:[Math.floor(size*(kind==='projectile'?.75:.5)),Math.floor(size/2)]}
}
