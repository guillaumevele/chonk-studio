// Two island keepers teach a melody. Replay their calls, then combine them at the bridge.
// Seed chooses phrases, difficulty sets tempo, length and retries. The pilot uses only
// physical directions and button presses. The host sounds each change of noteID once:
// note 0 = A (D4), 1 = B (A4), -1 = missed note.
const altars=[8,-8,0]
const path=x=>-1.42+.92*Math.max(0,1-x*x/23)
const period=c=>[0,53,45,38][c.difficulty]
const reach=(s,c)=>s.stage&&c.trait==='agile'?2.35:1.28
const nearby=(s,c)=>Math.abs(altars[s.stage]-s.x)<=reach(s,c)
function score(seed,n){
  let k=(Math.imul(seed,2654435761)>>>0)
  const call=()=>{ k=(Math.imul(k,1664525)+1013904223)>>>0;return k>>>31 }
  const a=Array.from({length:n},call),b=Array.from({length:n},call)
  if(a.every(x=>x===a[0]))a[n-1]=1-a[0]
  if(a.every((x,i)=>x===b[i]))b[0]=1-b[0]
  return [a,b,a.concat(b)]
}
export function create(c){
  let songs=score(c.seed,1+c.difficulty)
  if(c.rules?.songs){
    const [a,b]=c.rules.songs.map(song=>Array.from(song,v=>v==='A'?0:1))
    songs=[a,b,a.concat(b)]
  }
  return {status:'playing',time:0,stage:0,x:3.1,y:path(3.1),dir:1,speed:0,
    phase:'walk',chances:6-c.difficulty,songs,
    noteID:0,note:0,pulse:0,index:0,ticks:0,pressed:false}
}
function play(s,n){
  s.note=n
  s.noteID++
  s.pulse=21
}
function listen(s){
  s.phase='listen'
  s.index=0
  s.ticks=19
}
export function step(s,u,c){
  if(s.status!=='playing')return
  s.time+=1/60
  const press=(u.a||u.b)&&!s.pressed
  s.pressed=!!(u.a||u.b)
  s.pulse=Math.max(0,s.pulse-1)
  s.speed=0
  const song=s.songs[s.stage]
  if(s.phase==='walk'){
    s.speed=Math.abs(u.x)
    if(u.x)s.dir=Math.sign(u.x)
    const speed=s.stage&&c.trait==='swift'?5.7:4.15
    s.x=Math.max(-10.2,Math.min(10.2,s.x+speed*u.x/60))
    s.y=path(s.x)
    if(press&&u.a&&nearby(s,c))listen(s)
  }else if(s.phase==='listen'){
    if(--s.ticks<=0){
      if(s.index===song.length){
        s.phase='answer'
        s.index=0
      }else{
        play(s,song[s.index++])
        s.ticks=period(c)
      }
    }
  }else if(s.phase==='error'){
    if(--s.ticks<=0)listen(s)
  }else if(s.phase==='answer'){
    if(u.y<-.6){listen(s);return}
    if(!press)return
    if((u.a?0:1)!==song[s.index]||(u.a&&u.b)){
      play(s,-1)
      s.phase='error'
      s.ticks=57
      if(--s.chances<=0)s.status='lost'
      return
    }
    play(s,song[s.index++])
    if(s.index===song.length){
      s.stage++
      s.index=0
      if(s.stage===1&&c.trait==='steady')s.chances+=2
      if(s.stage===3){s.phase='signal';s.status='won'}
      else s.phase='walk'
    }
  }
}
export function solve(s,c){
  const u={x:0,y:0,a:false,b:false}
  if(s.status!=='playing')return u
  if(s.phase==='walk'){
    if(nearby(s,c))u.a=!s.pressed
    else u.x=Math.sign(altars[s.stage]-s.x)
  }else if(s.phase==='answer'&&!s.pressed&&!s.pulse){
    u[s.songs[s.stage][s.index]?'b':'a']=true
  }
  return u
}
export function hud(s,c){
  const friend=c.companion||'Sio'
  const go=[friend+' te montre le sanctuaire','Traverse le pont vers le second sanctuaire','Rallume le signal au milieu du pont']
  const action=['Écoute le chant de '+friend,'Écoute le chant de la seconde île','Réunis les deux chants pour éclairer le pont']
  const hint=s.status==='lost'?'Le chant s’est éteint. Reprends les deux airs.':
    s.status==='won'?'Les deux îles se répondent de nouveau.':
    s.phase==='error'?'Fausse note. Écoute à nouveau le motif.':
    s.phase==='listen'?'Mémorise les notes qui s’allument.':
    s.phase==='answer'?'À toi de jouer avec A et B. Bas pour réécouter.':
    nearby(s,c)?action[s.stage]+' · A':go[s.stage]+(s.x<altars[s.stage]?' →':' ←')
  return {hint,a:s.phase==='walk'?'Écouter':'A grave',b:'B aigu',
    stat:s.chances+(s.chances>1?' essais':' essai'),
    bonus:c.trait==='swift'?'Pas plus rapide':c.trait==='agile'?'Portée accrue':'Deux essais de plus'}
}
export function view({scene,camera,THREE:T,hero,c}){
  camera.position.set(0,9,45)
  camera.lookAt(0,0,0)
  // Geometry is batched per moving part. Flat vertex colours keep the draw count low.
  const matte=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88})
  const lit=new T.MeshBasicMaterial({vertexColors:true})
  const cube=new T.BoxGeometry(), stone=new T.IcosahedronGeometry(1,0)
  const cylinder=new T.CylinderGeometry(1,1,1,12), peak=new T.ConeGeometry(1,1,8)
  const rim=new T.TorusGeometry(1,.085,6,24)
  const v=new T.Vector3(),e=new T.Euler(),tint=new T.Color()
  function batch(parent=scene,material=matte){
    const xyz=[],rgb=[]
    function part(g,color,x,y,z,w=1,h=w,d=w,r=0,rx=0,ry=0){
      const p=g.attributes.position
      e.set(rx,ry,r,'ZXY')
      tint.set(color)
      for(let i=0;i<(g.index?.count??p.count);i++){
        v.fromBufferAttribute(p,g.index?g.index.getX(i):i)
        v.set(v.x*w,v.y*h,v.z*d).applyEuler(e)
        xyz.push(x+v.x,y+v.y,z+v.z)
        rgb.push(tint.r,tint.g,tint.b)
      }
    }
    function done(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      g.computeVertexNormals()
      const m=new T.Mesh(g,material)
      parent.add(m)
      return m
    }
    return [part,done]
  }
  let seed=c.seed
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function sky(mid,low){
    const g=new T.PlaneGeometry(33,22,1,2),col=[]
    for(const color of [c.sky,mid,low]){
      tint.set(color)
      col.push(tint.r,tint.g,tint.b,tint.r,tint.g,tint.b)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    const plane=new T.Mesh(g,lit)
    plane.position.set(0,-5,-25)
    scene.add(plane)
  }
  function finish(){
    for(const g of [cube,stone,cylinder,peak,rim])g.dispose()
  }
  sky('#885295','#ff9474')
  const [put,bake]=batch(),[shine,light]=batch(scene,lit)
  const ink='#27203e',beams='#703049',gold='#ffd588',tile='#264467'
  // Light above the sea of clouds.
  const disc=new T.CylinderGeometry(1,1,1,64)
  shine(disc,'#fff2c0',6,1.18,-18,2.26,.05,2.26,0,Math.PI/2)
  disc.dispose()
  for(let i=0;i<165;i++){
    const x=rnd()*26-13,y=rnd()*8-1
    shine(stone,'#ffe1ac',x,y,-16,.016+rnd()*.038)
    if(i%11===0)shine(stone,'#fff2ca',x,y,-16,.012,.17,.025)
  }
  for(let i=0;i<42;i++){
    const x=rnd()*30-15
    shine(peak,i<22?'#a16a9d':'#694a88',x,-5,i<22?-15:-10,1.8+rnd()*4,3+rnd()*9,2.1)
  }
  // A sea of reflected dusk, well behind the piers.
  for(let i=0;i<48;i++){
    const t=i/48
    const dye=new T.Color('#faaba5').lerp(new T.Color('#423571'),Math.sqrt(t))
    shine(cube,dye,0,-3.18-t*7,-7,26,.17,.1)
    for(let j=0;j<3;j++){
      const x=rnd()*24-12
      shine(stone,Math.abs(x-5)<2?'#ffe9a7':'#fbac9f',x,-3.24-t*7,-6.8,.26+rnd()*.79,.008+rnd()*.026,.07)
    }
  }
  for(let i=0;i<17;i++){
    const dye=new T.Color('#935684').lerp(new T.Color('#443573'),i/17)
    shine(cube,dye,0,-4.41-i*.22,3.54,26,.238,.12)
    for(let j=0;j<5;j++)shine(stone,j%2?'#cd799d':'#ed9a9d',rnd()*26-13,-4.49-i*.22,3.72,.24+rnd()*.63,.018,.062)
  }
  for(const sign of [-1,1]){
    for(let i=0;i<18;i++){
      const x=sign*(4.7+rnd()*8),y=-4.15-rnd()*.4
      put(stone,i%2?'#423656':'#675483',x,y,-.6,1.5,2.39+rnd()*.53,1.91)
    }
    put(cylinder,'#3f5464',sign*9,-1.92,-.1,4.62,.75,3.8)
    put(cylinder,'#43867b',sign*9,-1.47,-.1,4.65,.24,3.85)
    for(let i=0;i<26;i++){
      const x=sign*(4.8+rnd()*7)
      put(stone,i%3?'#3e6e74':'#82be8e',x,-1.54,1.2+rnd()*1.5,.4+rnd()*.7,.21+rnd()*.3,.67)
      if(i%2)put(stone,gold,x,-1.24,2.2,.09,.16,.09)
    }
    for(const x of [5.4,6.1,10.6,11.8]){
      const h=1.6+rnd()*3.8
      put(cylinder,ink,x*sign,-1+h*.28,-1.9,.14,h*.9,.14)
      for(let j=0;j<3;j++)put(peak,['#244060','#276169','#3d9282'][j],x*sign,-1+h*(.35+j*.21),-1.9,(1.27-j*.21),h*.55,(1.27-j*.21))
    }
    // Paired timber bell towers.
    const x=sign*8
    for(const dx of [-1.23,1.23]){
      put(cube,beams,x+dx,.34,-1.04,.24,3.9,.25)
      put(cube,gold,x+dx,1.54,-1.04,.35,.18,.35)
      put(cube,ink,x+dx,-.95,-1.04,.46,.86,.54)
    }
    for(let j=0;j<2;j++){
      const width=j?1.37:2.05,y=1.93+j*.84
      put(cube,beams,x,y,-1,width*1.86,.23,1.57)
      put(cube,gold,x,y+.14,-1,width*2,.09,1.82)
      put(peak,tile,x,y+.53,-1,width*1.18,1.06,1.38)
    }
    shine(stone,c.accent,x,3.87,-1,.17,.38,.17)
    put(cube,beams,x,.8,-1,.078,2,.08)
  }
  for(let i=-11;i<=11;i++){
    const x=i*.43,y=path(x)
    put(cube,i%2?'#c06c54':'#f6986c',x,y-.1,.28,.41,.19,1.94,-x*.075)
    for(const z of [-.57,1.14]){
      put(cube,beams,x,y-.31,z,.46,.24,.14,-x*.075)
      if(!(i%5)){
        put(cylinder,beams,x,y+.19,z,.084,.84,.084)
        shine(stone,gold,x,y+.63,z,.11,.14,.11)
      }
    }
  }
  bake();light()
  // The travelling owl has its own amber silhouette, even for a bird protagonist.
  const [plume,fledge]=batch(),cream='#ffebca'
  const ball=new T.SphereGeometry(1,14,9)
  plume(ball,'#c6753b',0,0,0,.54,.58,.41)
  plume(ball,cream,0,-.074,.34,.39,.39,.1)
  for(const d of [-1,1]){
    plume(peak,'#7d4636',d*.33,.45,0,.21,.51,.22,-d*.35)
    plume(ball,'#f3bb64',d*.23,.16,.29,.29,.26,.18)
    plume(ball,cream,d*.23,.16,.34,.255,.24,.14)
    plume(ball,ink,d*.2,.18,.45,.116,.147,.06)
    plume(ball,'#fff5b9',d*.18,.24,.52,.039)
    plume(ball,'#ac5934',d*.49,-.13,0,.19,.33,.15,-d*.3)
    plume(ball,'#ffb23a',d*.23,-.52,.16,.13,.08,.08)
  }
  plume(peak,'#ffa82b',0,.012,.51,.122,.21,.135,Math.PI)
  ball.dispose()
  const owl=fledge()
  const bells=altars.map((x,i)=>{
    const [p,end]=batch()
    p(cylinder,c.accent,0,0,0,.49,.75,.49)
    p(cylinder,gold,0,-.35,0,.57,.17,.57)
    p(stone,c.accent,0,.31,0,.52,.41,.52)
    p(stone,ink,0,-.55,0,.17)
    const bell=end()
    bell.position.set(x,i===2?1.12:.84,-.88)
    const [q,finishRing]=batch(scene,lit)
    q(rim,'#fff4bf',0,0,0,.86)
    q(stone,gold,0,1.14,0,.13,.29,.12)
    const ring=finishRing()
    ring.position.copy(bell.position)
    return {bell,ring}
  })
  // Musical notation is built from strokes so it also works offline and muted.
  const cards=Array.from({length:8},()=>{
    const [p,end]=batch(scene,lit)
    p(cylinder,ink,0,0,0,.57,.1,.57,0,Math.PI/2)
    p(rim,gold,0,0,.04,.57)
    const base=end()
    function letter(b){
      const [paint,done]=batch(scene,lit)
      const stroke=(x,y,w,h,r=0)=>paint(cube,b?'#72faff':'#ffce78',x,y,.11,w,h,.03,r)
      if(!b){stroke(-.119,0,.111,.65,-.34);stroke(.119,0,.111,.65,.34);stroke(0,-.09,.34,.1)}
      else{
        stroke(-.17,0,.105,.64)
        for(const y of [-.27,0,.27])stroke(-.016,y,.32,.1)
        for(const y of [-.135,.135])stroke(.16,y,.11,.21)
      }
      return done()
    }
    return [base,letter(0),letter(1)]
  })
  const specks=Array.from({length:29},()=>{
    const [p,e]=batch(scene,lit)
    p(stone,'#ffe7a7',0,0,0,.051,.088,.051)
    return [e(),rnd()*24-12,rnd()*7-5,rnd()*6]
  })
  const [pShadow,eShadow]=batch()
  pShadow(cylinder,'#54314c',0,0,0,.52,.02,.28)
  const shadow=eShadow()
  finish()
  return (s,t)=>{
    hero.position.set(s.x,s.y+.049,.4)
    hero.rotation.y=s.dir*(s.speed?1.32:.4)
    hero.userData.speed=s.speed
    shadow.position.set(s.x,s.y+.075,.4)
    const side=s.stage===1?1:-1
    const perch=s.x+side*1.32
    owl.position.set(Math.max(-11.49,Math.min(11.49,perch)),s.y+1.61+.19*Math.sin(t*3),.15)
    owl.scale.setScalar(.91)
    owl.rotation.y=-side*.33
    for(const [i,{bell,ring}] of bells.entries()){
      ring.visible=i<=s.stage
      ring.scale.setScalar(i===s.stage?1+.13*Math.sin(t*4):.75)
      ring.rotation.z=i===s.stage?0:t*.42
      bell.rotation.z=i===s.stage&&s.pulse?Math.sin(s.pulse*.33)*.27:0
      if(i===2)bell.visible=ring.visible
    }
    const song=s.songs[s.stage]??[]
    for(const [i,card] of cards.entries()){
      const present=i<song.length&&s.phase!=='walk'
      const active=i===s.index-1&&s.pulse>0
      for(const [k,m] of card.entries()){
        m.visible=present&&(!k||i<s.index&&song[i]===k-1)
        m.scale.setScalar(active?1.24:1)
        m.position.set((i-(song.length-1)/2)*1.57,4.8+(active?.18:0),2)
      }
    }
    for(const [m,x,y,r] of specks){
      const beam=s.stage===3
      m.position.set(beam?x*.14:x+.53*Math.cos(r+t),beam?(t*2+r)%6:y+.75*Math.sin(t*.66+r),2)
      m.scale.setScalar(1+Math.sin(r+t*2)*.57)
    }
  }
}
