// Three linked chambers return the fishing boat to port. Operate the wheel above
// each gate, matching the water to the next basin. Depths depend on the seed.
// Difficulty narrows the seal tolerance. The pilot walks, trims and releases the valve.
import {eased,softBox,softRod,softStone} from './soft.js'
import {workingQuay} from './dressing.js'
const gate=[-5,1,7],berth=[-8.5,-2,4,9.6]
const low=-4.85,high=-1.52
const range=(s,c)=>s.stage&&c.trait==='agile'?2.15:1.04
const near=(s,c)=>Math.abs(gate[s.stage]-s.x)<range(s,c)
const tolerance=(s,c)=>[0,.21,.14,.088][c.difficulty]*(s.stage&&c.trait==='steady'?1.5:1)
const flow=(s)=>s.levels[s.stage+1]-s.levels[s.stage]
const aligned=(s,c)=>Math.abs(flow(s))<=tolerance(s,c)
export function create(c){
  let seed=(Math.imul(c.seed,2654435761)>>>0)
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const generated=rand()>.5,first=c.rules?.water?c.rules.water==='low':generated
  const levels=berth.map((_,i)=>((i%2===0)===first?-4.49:-2.5)+rand()*.63)
  return {status:'playing',time:0,stage:0,x:-10,y:.39,dir:1,speed:0,levels,
    depths:[...levels],phase:'adjust',turn:[0,0,0],settle:0,cycles:0,boat:berth[0],
    chances:5-c.difficulty,warning:'',valve:0}
}
export function step(s,u,c){
  if(s.status!=='playing')return
  s.time+=1/60
  const i=s.stage
  s.speed=Math.abs(u.x)
  if(u.x)s.dir=Math.sign(u.x)
  s.x=Math.max(-10.85,Math.min(10.85,s.x+u.x*(s.stage&&c.trait==='swift'?5.8:4.2)/60))
  s.valve=0
  if(s.phase==='reset'){
    s.levels[i]+=(s.depths[i]-s.levels[i])/16
    if(--s.cycles<=0){s.phase='adjust';s.warning='';s.levels[i]=s.depths[i]}
    return
  }
  if(s.phase==='cross'){
    const p=Math.max(0,Math.min(1,(++s.cycles-35)/135))
    s.boat=berth[i]+(berth[i+1]-berth[i])*p*p*(3-2*p)
    if(s.cycles>=175){
      s.stage++
      s.cycles=0
      s.phase='adjust'
      if(s.stage===3){s.phase='port';s.status='won'}
    }
    return
  }
  if(near(s,c)&&u.a!==u.b)s.valve=u.a?1:-1
  if(s.valve){
    s.settle=0
    s.turn[i]+=s.valve*.06
    s.levels[i]+=s.valve*.012
    if(s.levels[i]<low||s.levels[i]>high){
      s.warning=s.valve>0?'Trop haut':'Trop bas'
      s.phase='reset'
      s.cycles=88
      if(--s.chances<=0)s.status='lost'
    }
  }else if(aligned(s,c)){
    if(++s.settle>=33){
      s.levels[i]=s.levels[i+1]
      s.phase='cross'
      s.settle=0
    }
  }else s.settle=0
}
export function solve(s,c){
  const u={x:0,y:0,a:false,b:false}
  if(s.status!=='playing'||s.phase!=='adjust')return u
  if(!near(s,c))u.x=Math.sign(gate[s.stage]-s.x)
  else if(!aligned(s,c))u[flow(s)>0?'a':'b']=true
  return u
}
export function hud(s,c){
  const hint=s.status==='won'?'Les pêcheurs sont rentrés au port.':
    s.status==='lost'?s.warning+'. Les écluses sont bloquées.':
    s.phase==='reset'?s.warning+' ! Reprends au repère vert.':
    s.phase==='cross'?'Le sas est ouvert. Suis le bateau vers la droite.':
    aligned(s,c)?'Relâche les vannes pour ouvrir le sas.':
    !near(s,c)?'Rejoins la roue illuminée '+(s.x<gate[s.stage]?'→':'←'):
    flow(s)>0?'Maintiens A pour monter au repère vert.':'Maintiens B pour descendre au repère vert.'
  return {hint,a:'Remplir',b:'Vider',stat:s.chances+(s.chances>1?' essais':' essai'),
    bonus:c.trait==='agile'?'Portée accrue':c.trait==='swift'?'Marche accélérée':'Réglage plus souple'}
}
export function view({scene,camera,THREE:T,hero,actor,c}){
  camera.position.set(0,9,45)
  camera.lookAt(0,0,0)
  // Geometry is batched per moving part. Vertex colours keep the draw count low.
  const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.88})
  const lit=new T.MeshBasicMaterial({vertexColors:true})
  const cube=softBox(T), stone=softStone(T,new T.IcosahedronGeometry(1,0))
  const cylinder=softRod(T,1,1,1,20), peak=new T.ConeGeometry(1,1,18)
  const rim=new T.TorusGeometry(1,.085,10,32)
  const v=new T.Vector3(),e=new T.Euler(),tint=new T.Color()
  function batch(parent=scene,material=matte){
    const xyz=[],rgb=[],nor=[]
    function part(g,color,x,y,z,w=1,h=w,d=w,r=0,rx=0,ry=0){
      const p=g.attributes.position
      e.set(rx,ry,r,'ZXY')
      tint.set(color)
      for(let i=0;i<(g.index?.count??p.count);i++){
        const j=g.index?g.index.getX(i):i
        eased(v.fromBufferAttribute(p,j),g,j,[w,h,d])
        v.set(v.x*w,v.y*h,v.z*d).applyEuler(e)
        xyz.push(x+v.x,y+v.y,z+v.z)
        rgb.push(tint.r,tint.g,tint.b)
        v.fromBufferAttribute(g.attributes.normal,j);v.set(v.x/(w||1),v.y/(h||1),v.z/(d||1)).normalize().applyEuler(e);nor.push(v.x,v.y,v.z)
      }
    }
    function done(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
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
  sky('#59cbda','#ffecbe')
  const [p,end]=batch(),[q,light]=batch(scene,lit)
  const navy='#163953',red='#c74933',cream='#fff0c9',rope='#ffd075',wood='#904632'
  const sun=softRod(T,1,1,1,64)
  q(sun,'#fff2b0',7.9,.55,-17,2.1,.07,2.1,0,Math.PI/2)
  sun.dispose()
  const puff=new T.SphereGeometry(1,18,12)
  for(const [x,y,w] of [[-11,.94,1.4],[-6,2.28,1.18],[-3,1.06,1],[1.22,2.03,1.5],[5,1.47,.65],[12.33,1.92,.93]]){
    q(puff,'#e0f3f1',x,y,-15,w*2,.21*w,.43)
    q(puff,'#fffde8',x-w*.68,y+.17*w,-15,w*.78,w*.44,.42)
    q(puff,'#fffde8',x+w*.15,y+.28*w,-15,w*.74,w*.67,.44)
    q(puff,'#fffde8',x+w*.81,y+.15*w,-15,w*.61,w*.37,.39)
  }
  puff.dispose()
  for(let i=0;i<18;i++){
    q(stone,i%2?'#58859c':'#488290',-15+rnd()*30,-3,-9,2+rnd()*3,1+rnd()*4,1.3)
  }
  // Old harbour on the embankment, sunlit shutters on stepped terraces.
  for(let i=0;i<12;i++){
    const x=-12.5+i*2.15,h=.7+rnd()*2.2
    p(cube,[cream,'#f3a347','#f5815d','#fff8dc'][i%4],x,-1.45+h/2,-6.8,2.14,h,1.8)
    for(const k of [-1,1]){
      p(cube,red,x+k*.58,h-1.22,-6.8,1.36,.19,2.25,-k*.41)
      p(cube,navy,x+k*.47,h-2.1,-5.88,.45,.72,.07)
      p(cube,cream,x+k*.47,h-2.45,-5.81,.61,.09,.16)
    }
    p(cube,'#ffbc85',x+.6,h-1.25,-6.91,.37,1,.43)
  }
  // A red and white beacon at the end of the locks.
  for(let j=0;j<5;j++)p(cylinder,j%2?red:cream,10.05,-.8+j*.83,-4,1.15-.08*j,.85,1.15-.08*j)
  p(cylinder,navy,10.05,2.98,-4,1.16,.22,1.16)
  q(cylinder,'#fff9aa',10.05,3.54,-4,.64,.98,.64)
  for(const k of [-1,1])p(cube,navy,10.05+k*.6,3.54,-3.83,.08,1,.1)
  p(peak,red,10.05,4.35,-4,1.09,.86,1.09)
  p(cylinder,navy,10.05,4.97,-4,.057,.69,.057)
  p(cube,c.accent,10.45,5.13,-4,.78,.39,.07)
  p(cube,'#24627b',0,-2.61,-2.05,26,5.37,.54)
  for(let j=0;j<78;j++)p(cube,j%2?'#266c7a':'#2e6272',rnd()*25-12.5,-rnd()*5,-1.69,1,.42,.12)
  // Continuous walkable catwalk above water.
  p(cube,navy,0,.03,.15,26,.42,1.64)
  p(cube,rope,0,.08,1.01,26,.095,.07)
  for(let j=-20;j<=20;j++){
    const x=j*.63
    p(cube,j%2?'#bd6d44':'#dd9361',x,.315,.16,.598,.17,1.77)
    if(!(j%4)){
      p(cylinder,wood,x,.56,-.56,.116,1.58,.116)
      p(cylinder,rope,x,1.21,-.56,.14,.16,.14)
      p(cylinder,navy,x,-.4,-1.22,.21,1,.21)
    }
  }
  p(cube,wood,0,1.08,-.57,26,.095,.08)
  for(const x of gate){
    for(const z of [-1.12,2.13]){
      p(cube,navy,x,-4.1,z,.46,8.12,.52)
      p(cube,'#498598',x-.09,-4.1,z+.27,.1,8.1,.05)
      for(let j=0;j<3;j++)p(cube,rope,x,-.23-j*.24,z+.32,.42,.11,.08,.23)
    }
    p(cube,navy,x,.91,.35,.28,1.16,.21)
    p(cylinder,navy,x,1.43,.57,.72,.07,.72,0,Math.PI/2)
    p(cube,navy,x,-3.17,2.51,.66,3.62,.12)
    for(const y of [low,high])q(cube,'#ff6756',x,y,2.64,.62,.086,.049)
    for(let j=0;j<11;j++)q(cube,cream,x+.18,low+.265+j*.279,2.62,.18,.04,.05)
  }
  end();light()
  const locks=gate.map((x,i)=>{
    const [paint,bake]=batch()
    paint(rim,c.accent,0,0,0,.69)
    paint(cylinder,rope,0,0,.03,.219,.31,.219,0,Math.PI/2)
    for(let j=0;j<4;j++)paint(cube,c.accent,0,0,0,1.67,.105,.09,j*Math.PI/4)
    const wheel=bake()
    wheel.position.set(x,1.43,.88)
    const [glow,glowDone]=batch(scene,lit)
    glow(rim,'#fff4c4',0,0,.06,.87)
    glow(peak,'#fff7ad',0,1.46,0,.31,.5,.31,Math.PI)
    const halo=glowDone()
    halo.position.copy(wheel.position)
    const [draw,seal]=batch()
    for(let j=0;j<7;j++){
      draw(cube,j%2?'#d18b53':'#b96b4a',0,-.65-j*.69,0,.25,.68,3.4)
      draw(cube,j%2?'#d18b53':'#b96b4a',0,-.65-j*.69,1.79,.36,.68,.38)
    }
    const door=seal()
    door.position.set(x,0,.38)
    const [mark,markDone]=batch(scene,lit)
    mark(cube,'#087a61',0,0,-.045,1.9,.21,.03)
    mark(cube,'#86ff95',0,0,0,1.82,.122,.045)
    mark(peak,'#86ff95',.71,.19,0,.18,.29,.135,Math.PI)
    const target=markDone()
    const [needle,needleEnd]=batch(scene,lit)
    needle(cube,'#fffbe6',-.26,0,0,.73,.11,.08)
    needle(peak,'#fffbe6',.16,0,0,.147,.32,.115,-Math.PI/2)
    const level=needleEnd()
    return {wheel,halo,door,target,level}
  })
  // Dynamic strips express real chamber heights, with a moving crest and reflected light.
  const pools=berth.map((_,i)=>{
    const x0=i?gate[i-1]:-13,x1=gate[i]??13,w=x1-x0
    const g=new T.PlaneGeometry(w,1,48,3),pos=g.attributes.position
    const rgb=[]
    for(const hex of ['#75f5e8','#21b7cf','#1a729d','#103866']){
      tint.set(hex)
      for(let j=0;j<=48;j++)rgb.push(tint.r,tint.g,tint.b)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    const pool=new T.Mesh(g,lit)
    pool.position.set((x0+x1)*.5,0,1.98)
    pool.frustumCulled=false
    scene.add(pool)
    const [shine,done]=batch(scene,lit)
    for(let k=0;k<37;k++)shine(cube,k%2?'#aaf4ea':'#63d9d3',(rnd()-.5)*(w-.84),-(rnd()**2)*.99,.03,.095+rnd()*.43,.027+rnd()*.025,.032)
    const foam=done()
    foam.position.copy(pool.position)
    const [surface,close]=batch(scene,lit)
    surface(cube,'#42c5cd',0,0,0,w,.068,3.63)
    for(let k=0;k<23;k++)surface(cube,k%2?'#8bf7e7':'#4edfd4',(rnd()-.5)*(w-.57),.048,(rnd()-.5)*3.42,.09+rnd()*.49,.016,.06+rnd()*.1)
    const cap=close()
    cap.position.set(pool.position.x,0,.14)
    return {pos,foam,cap}
  })
  const vessel=new T.Group()
  scene.add(vessel)
  const [build,launch]=batch(vessel)
  // A launch with a raised bow: hull, waterline, gunwale, all from one outline.
  const plank=(draw,depth)=>{const p=new T.Shape();draw(p);return new T.ExtrudeGeometry(p,{depth,bevelEnabled:true,bevelSize:.035,bevelThickness:.05,bevelSegments:3,curveSegments:14}).translate(0,0,-depth/2)}
  build(plank(p=>{p.moveTo(-1.3,.28);p.quadraticCurveTo(-1.32,-.2,-1.08,-.4);p.lineTo(.86,-.4);p.quadraticCurveTo(1.34,-.18,1.62,.5);p.quadraticCurveTo(1.1,.29,.5,.28);p.lineTo(-1.3,.28)},1),cream,0,0,0)
  build(plank(p=>{p.moveTo(-1.3,.06);p.quadraticCurveTo(-1.3,-.24,-1.08,-.42);p.lineTo(.86,-.42);p.quadraticCurveTo(1.18,-.28,1.4,.06);p.lineTo(-1.3,.06)},1.03),red,0,0,0)
  build(plank(p=>{p.moveTo(-1.36,.29);p.lineTo(.5,.29);p.quadraticCurveTo(1.1,.3,1.68,.54);p.lineTo(1.7,.46);p.quadraticCurveTo(1.12,.22,.5,.21);p.lineTo(-1.36,.21)},1.08),navy,0,.01,0)
  build(cube,rope,-.91,.56,0,.5,.51,.76)
  build(cube,navy,-.69,.99,0,.11,1.56,.17)
  build(cube,c.accent,-.99,1.59,0,.68,.34,.08)
  // Three fenders on short lines.
  const tyre=new T.TorusGeometry(1,.4,12,32)
  for(const x of [-.72,.06,.84]){build(tyre,'#28384f',x,.02,.6,.125);build(cube,rope,x,.2,.61,.03,.2,.03)}
  launch()
  const sailor=actor('mechanic','#ffca54')
  vessel.add(sailor)
  sailor.scale.setScalar(.68)
  sailor.position.set(.34,.32,0)
  sailor.rotation.y=.55
  const [shade,shadeEnd]=batch()
  shade(cylinder,navy,0,0,0,.54,.026,.29)
  const shadow=shadeEnd()
  // A gull is one stroke of the pen: two bent wings, dark at the ends.
  const bent=draw=>{const p=new T.Shape();draw(p);return new T.ShapeGeometry(p,8)}
  const wing=bent(p=>{p.moveTo(-.5,.07);p.quadraticCurveTo(-.24,.26,0,.05);p.quadraticCurveTo(.24,.26,.5,.07);p.quadraticCurveTo(.24,.16,0,-.04);p.quadraticCurveTo(-.24,.16,-.5,.07)})
  const tip=bent(p=>{p.moveTo(.5,.07);p.quadraticCurveTo(.42,.14,.34,.172);p.quadraticCurveTo(.4,.12,.5,.07)})
  const gulls=Array.from({length:6},()=>{
    const [g,e]=batch(scene,lit)
    g(wing,'#fffaf0',0,0,0,1,1,1)
    for(const k of [-1,1])g(tip,navy,0,0,.01,k,1,1)
    g(stone,'#fffaf0',.02,.02,.03,.12,.05,.05);g(stone,'#ffb545',.15,.01,.03,.045,.018,.02)
    return e()
  })
  finish()
  const set=workingQuay({scene,T,c})
  return (s,t)=>{
    set.tick(t)
    hero.position.set(s.x,s.y,1.1)
    hero.rotation.y=s.dir*(s.speed?1.32:.49)
    hero.userData.speed=s.speed
    shadow.position.set(s.x,s.y+.019,.68)
    vessel.position.set(s.boat,s.levels[s.stage]+.034+.037*Math.sin(2.2*t),.77)
    vessel.rotation.z=.034*Math.sin(2.9*t)
    gulls.forEach((g,i)=>{
      g.position.set((i*4.83+t*.59)%27-13.5,3.1+.62*Math.sin(i+2*t),-4.4)
      g.scale.y=.75+.5*Math.sin(4.5*t+i)
    })
    pools.forEach(({pos,foam,cap},i)=>{
      const h=s.levels[i],a=i===s.stage&&s.valve?.087:.033
      cap.position.y=h-.028
      for(let j=0;j<=48;j++){
        pos.setY(j,h+Math.sin(j*.37+t*3)*a+.025*Math.cos(j*.81+t*3))
        pos.setY(j+49,h-.33)
        pos.setY(j+98,(h-7)*.5)
        pos.setY(j+147,-8)
      }
      pos.needsUpdate=true
      foam.position.set(cap.position.x+Math.sin(t*1.6+i)*.15,h-.07+.034*Math.sin(t*3+i),2.02)
    })
    locks.forEach(({wheel,halo,door,target,level},i)=>{
      const active=i===s.stage,open=i<s.stage||active&&s.phase==='cross'
      wheel.rotation.z=s.turn[i]
      halo.visible=active&&!open
      halo.scale.setScalar(1+.066*Math.sin(t*4.6))
      door.position.y=open?-8*Math.min(1,active?s.cycles/35:1):0
      target.visible=level.visible=active&&!open
      target.position.set(gate[i],s.levels[i+1]+.15,2.74)
      level.position.set(gate[i]-.16,s.levels[i]+.18,2.88)
    })
  }
}
