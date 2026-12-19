// Pure data. The workshop rebuilds it when a cartridge is edited offline.
export function sceneBook(game){
  const hero=game.heroName||'Pico'
  const theme=game.direction?.theme||game.title
  return game.worlds.map((w,i)=>{
    const hour=w.hour??(w.sky==='night'?22:[8,14,18,21,6,12][i])
    const water=w.water??(['reef','mist','lilies'].includes(w.motif)||w.near==='ships'||
      /récif|recif|reef|tide|marée|lantern|lagon|harbou?r|quai|brume|coral|corail|fog/i.test(w.name+' '+theme))
    const task=game.story?.action||[['Rallume la balise','Relight the beacon'],['Rapporte la mèche','Bring back the wick'],['Guide le convoi','Guide the convoy']][i%3]
    const speaker=['Névé','Orme','Silex'][i%3]
    const nodes=[
      {id:'landed',when:'landed',lines:[[hero+', joli atterrissage !',hero+', nice landing!']]},
      {id:'return',when:'met',lines:[game.story?task:['La balise attend encore.','The beacon is waiting.']]},
      {id:'first',lines:[[hero+', cap sur '+w.name+' !',hero+', next stop: '+w.name+'!'],
        game.story?[task[0]+' !',task[1]+'!']:[task[0]+' pour '+theme+'.',task[1]+' for '+theme+'.']]}
    ]
    return {hour,task,accessory:'beacon',speaker,hero,nodes,
      water:water?{left:0,right:159,top:111,bottom:127}:null}
  })
}

export function conversation(scene,facts){
  return scene.nodes.find(node=>!node.when||facts[node.when])
}

// The same lookup drives integer canvas pixels, screenshots and robot replays.
export function lifeLayer(scene,palette){
  const night=scene.hour>=20||scene.hour<6
  const tile=night?[10,8,6]:scene.hour>=17?[8,6,4]:[6,4,5]
  const source=122,mask=scene.water
  const brightness=c=>c.slice(1).match(/../g).reduce((v,x,i)=>v+parseInt(x,16)*[.30,.59,.11][i],0)
  const tones=[...new Set([8,6,5,15,10,9,13,4,...palette.keys()].map(i=>palette[i]))]
    .slice(0,4).sort((a,b)=>brightness(a)-brightness(b))
  const [deep,body,crest,foam]=tones
  // Precompute the damped impulse response once. Every landing has its own
  // world coordinate and start tick. Sampling out of order is deterministic.
  const response=[]
  if(mask){
    let h=Array(65).fill(0),v=h.map((_,x)=>Math.max(0,5-Math.abs(x-32))*.84)
    for(let i=0;i<60;i++){
      v=v.map((speed,j)=>(speed-.17*h[j]+.19*((h[j-1]||0)+(h[j+1]||0)-2*h[j]))*.74)
      h=h.map((y,j)=>y+v[j])
      response.push(h)
    }
  }
  const height=(dt,x)=>response[dt]?.[32+x]||0
  const shift=(t,row)=>Math.round(Math.sin(Math.PI*2*((t%48)/48+row/8)))
  function water(rect,t,cam=0,contact){
    if(!mask)return
    const {left,right,top,bottom}=mask,phase=Math.floor((t%48)/6)
    const dt=contact&&t-contact.t<60?t-contact.t:-1,center=contact?Math.round(contact.x)-cam:0
    for(let y=top;y<=bottom;y++){
      const row=y-top,offset=shift(t,row)
      let from=left,prev
      for(let x=left;x<=right;x++){
        const d=row-(dt>=0?Math.round(height(dt,x-center)):0)
        const fleck=(x+cam+phase*3+row*11)%24
        let c=d<0?deep:d<3?crest:d<10?body:deep
        if(d>1&&d<14&&fleck<4&&row%3===0)c=d<9?crest:body
        if(d>=3&&d<9&&row%2&&((x+phase*2+row*7+cam)%37)<5)c=deep
        if(d>=0&&row<15&&(row+phase)%4!==2&&Math.abs(x-source-offset)<=1+(row%3))c=crest
        if(row===0&&(dt<0||Math.abs(x-center)>7)&&(x+cam+phase)%13<6)c=foam
        if(prev!==c){if(prev)rect(from,y,x-from,1,prev);from=x;prev=c}
      }
      rect(from,y,right-from+1,1,prev)
    }
    if(dt>=0&&dt<6){
      for(const q of [-1,1])rect(center+q*(3+dt),top-[2,5,7,6,4,2][dt],2,2,foam)
    }
  }
  function details(rect,t){
    const dot=(x,y,w,h,n)=>rect(x,y,w,h,palette[n])
    const f=Math.floor(t/12)%4
    // Beacon, pennant, two-winged insect. Each has a separate silhouette.
    dot(source-1,86,3,24,10);dot(source-4,83,9,10,10)
    dot(source-3,84,7,7,14);dot(source-2,85,5,5,15)
    dot(source+4+(f===2?1:0),86,1,2,14)
    dot(source-4-(f===0?1:0),86,1,2,14)
    dot(100,91,2,18,10);dot(102,92,6,4,12)
    dot(108,92+[0,1,2,1][f],3,3,12)
    dot(77,95,3,1,10)
    for(const dir of [-1,1])dot(78+dir*2,93+f%2,2,2,13)
  }
  function platform(rect,x,y,width,h){
    const [base,face,edge]=tile.map(i=>palette[i])
    rect(x,y,width,h,base);rect(x,y,width,2,edge)
    for(let j=3;j<h;j+=7)for(let u=1;u<width;u+=10)
      rect(x+u,y+j,Math.min(8,width-u),Math.min(5,h-j),face)
  }
  return {source,night,mask,tones,details,platform,water,shift,height}
}
