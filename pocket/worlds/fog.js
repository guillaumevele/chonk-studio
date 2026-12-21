// Veille de brume. Bobine d'or, fréquence de détresse, secours par hélitreuillage.
// Pas de 1/60 s. La difficulté règle la portée, la dérive et la marge de visée.
// solve lit l'état courant et renvoie exclusivement les commandes de la croix et A/B.
const radio=6.5, lamp=26, dt=1/60
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const near=(x,ref)=>Math.abs(x-ref)<1.4
const coil=c=>c.rules?.coil!==undefined?c.rules.coil-1:c.seed%3
const slot=i=>-9+5*i
const sign=v=>Math.abs(v)<.07?0:Math.sign(v)
const tolerance=(c)=>.22-.037*c.difficulty+(c.trait==='steady'?.055:0)
function channel(s,c){
  return s.band+(.02+.025*c.difficulty)*Math.sin(s.time*1.52)
}
function cabin(s,c){
  return .41+.145*Math.sin(s.time*(.46+.12*c.difficulty)+s.phase)
}
export function create(c){
  return {status:'playing',time:0,stage:0,x:-6.5,y:0,dir:1,moving:false,
    gold:coil(c),phase:c.seed%23,band:(c.rules?.frequency??(c.seed*7%13-6))/9,
    carrying:false,grab:-1,progress:0,dial:0,angle:0,shield:false,aim:false,
    shock:0,wrong:0,hearts:6-c.difficulty}
}
function advance(s){
  s.stage++
  s.progress=0
  if(s.stage===3)s.status='won'
}
function hurt(s,shock){
  s.hearts--
  s.progress=0
  if(shock){s.x=9;s.shock=1.35}
  else {s.grab=-1;s.wrong=1.2}
  if(!s.hearts)s.status='lost'
}
export function step(s,u,c){
  if(s.status!=='playing')return
  s.time+=dt
  s.shock=Math.max(0,s.shock-dt)
  s.wrong=Math.max(0,s.wrong-dt)
  const x=u.x||0,y=u.y||0
  // Optional tolerance only for sustained actions. Do not start a hold or carry it into the next stage.
  const grace=c.rules?.grip||0
  if(grace){
    if(s.stage===2&&!s.aim&&u.b)s.protection=grace
    else if(s.protection&&!s.aim&&s.stage===2){s.protection--;u={...u,b:true}}
    if(s.stage===0&&u.a)s.fingers=grace
    else if(s.stage===0&&s.fingers&&s.progress>0&&!x){s.fingers--;u={...u,a:true}}
    else s.fingers=0
  }
  s.shield=s.stage===2&&!!u.b&&!s.aim
  s.moving=false
  if(s.stage===1){
    s.dial=clamp(s.dial+(x||y)*dt*.83,-1,1)
    if(u.a&&Math.abs(channel(s,c)-s.dial)<tolerance(c))s.progress+=dt/3.3
    else s.progress=Math.max(0,s.progress-dt*.17)
    if(s.progress>=1)advance(s)
    return
  }
  if(s.aim){
    s.angle=clamp(s.angle+(y||-x)*dt*.63,0,.95)
    if(u.a&&Math.abs(cabin(s,c)-s.angle)<tolerance(c)*.67)s.progress+=dt/6
    else s.progress=Math.max(0,s.progress-dt*.08)
    if(s.progress>=1)advance(s)
    return
  }
  const pace=s.shield?(c.trait==='agile'?2.15:1.55):u.b?5:3.3
  const old=s.x
  s.x=clamp(s.x+x*dt*pace*(s.stage===2&&c.trait==='swift'?1.28:1),-10.6,s.stage===0?8.5:27)
  s.moving=old!==s.x
  if(x)s.dir=Math.sign(x)
  if(s.stage===0){
    if(s.carrying){
      if(u.a&&near(s.x,radio)){
        s.progress+=dt/1.35
        if(s.progress>=1){s.carrying=false;advance(s)}
      }else s.progress=0
    }else{
      const i=clamp(Math.round((s.x+9)/5),0,2)
      if(!u.a||s.wrong||Math.abs(s.x-slot(i))>2.25-c.difficulty*.22){
        s.grab=-1;s.progress=0
      }else{
        if(s.grab!==i)s.progress=0
        s.grab=i
        s.progress+=dt/1.45
        if(s.progress>=1){
          if(i!==s.gold)hurt(s,false)
          else {s.carrying=true;s.grab=-1;s.progress=0}
        }
      }
    }
  }else if(s.x>10&&s.x<22&&!s.shield)hurt(s,true)
  else if(near(s.x,lamp)&&u.a){s.aim=true;s.dir=-1;s.shield=false}
}
export function solve(s,c){
  const u={x:0,y:0,a:false,b:false}
  if(s.stage===1)return {...u,x:sign(channel(s,c)-s.dial),a:true}
  if(s.aim)return {...u,y:sign(cabin(s,c)-s.angle),a:true}
  const dest=s.stage===2?lamp:s.carrying?radio:slot(s.gold)
  const x=Math.abs(dest-s.x)<.29?0:Math.sign(dest-s.x)
  return {...u,x,a:x===0,b:s.stage===2&&s.x>9&&s.x<23}
}
export function hud(s,c){
  let a='Attirer',b='Courir',hint='Radio en panne ! Maintiens A sous la bobine dorée'
  if(s.carrying){a='Réparer';hint=near(s.x,radio)?'Maintiens A pour réparer la radio':'Porte la bobine au poste à droite'}
  if(s.wrong)hint='Court-circuit ! Reprends la bobine dorée'
  if(s.stage===1){
    a='Écouter';b='—'
    hint=Math.abs(channel(s,c)-s.dial)<tolerance(c)?'SOS cabine ! Maintiens A dans la zone verte':'Gauche et droite pour viser la fréquence verte'
  }
  if(s.stage>=2){
    b='Isoler';a='Allumer'
    hint=s.x<22?'Gants isolants ! Garde B et traverse vers la droite':'Au projecteur à droite, appuie sur A'
    if(s.shock)hint='Décharge ! Garde B jusqu’au bout du câble'
    if(s.aim){a='Éclairer';b='—';hint='Haut et bas pour éclairer la cabine avec A'}
  }
  if(s.status==='won')hint='Sauvetage réussi ! La cabine est vide'
  if(s.status==='lost')hint=s.shock?'Décharge fatale. Traverse avec B enfoncé':'Panne totale. Vise la bobine dorée'
  const bonus=s.stage===0?'':c.trait==='steady'?'Visée plus tolérante':c.trait==='agile'?'Gants plus souples':'Marche accélérée'
  return {a,b,hint,bonus,stat:s.progress>0?Math.floor(s.progress*100)+' %':'Énergie '+s.hearts}
}

// Décor en volumes. Les éléments immobiles sont regroupés par matériau.
export function view({scene,camera,THREE:T,hero,actor,c}){
  const PI=Math.PI,cyan='#5cfaff',gold='#ffbc30',ink='#122342',red='#ff5a37',snow='#dbf4ff',mint='#78ffab'
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
  }
  const land=group(scene), mats=new Map()
  const boxGeo=new T.BoxGeometry(),ballGeo=new T.SphereGeometry(1,16,10)
  const coneGeo=new T.ConeGeometry(1,1,7),tubeGeo=new T.CylinderGeometry(1,1,1,12)
  function shape(p,geo,col,x,y,z,w,h,d){
    if(typeof col==='string'){
      if(!mats.has(col))mats.set(col,col.startsWith('!')?
        new T.MeshBasicMaterial({color:col.slice(1)}):new T.MeshStandardMaterial({color:col,roughness:.72}))
      col=mats.get(col)
    }
    const m=new T.Mesh(geo,col)
    m.position.set(x,y,z);m.scale.set(w,h,d);p.add(m);return m
  }
  const box=(p,...v)=>shape(p,boxGeo,...v)
  const oval=(p,...v)=>shape(p,ballGeo,...v)
  const cone=(p,...v)=>shape(p,coneGeo,...v)
  function bar(p,col,x,y,X,Y,z,r){
    const m=box(p,col,(x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),r,r)
    m.rotation.z=Math.atan2(Y-y,X-x);return m
  }
  const glow=(col,alpha)=>new T.MeshBasicMaterial({color:col,transparent:true,opacity:alpha,depthWrite:false,blending:T.AdditiveBlending})
  const halo=glow('#ffb461',.17),haze=glow('#8bcfff',.1)
  scene.fog=new T.Fog('#7096c0',48,83)
  scene.background=new T.Color(c.sky)
  const sky=new T.PlaneGeometry(125,31,1,8)
  const colors=[]
  for(let i=0;i<9;i++){
    const color=new T.Color(c.sky).lerp(new T.Color('#100e38'),.64).lerp(new T.Color('#fd9980'),Math.pow(i/8,4.2))
    if(i>3&&i<6)color.lerp(new T.Color('#6565bc'),.24)
    colors.push(...color.toArray(),...color.toArray())
  }
  sky.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  shape(scene,sky,new T.MeshBasicMaterial({vertexColors:true,fog:false}),10,1,-49,1,1,1)
  let seed=c.seed
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const moon=group(scene,0,1.42,-42)
  oval(moon,new T.MeshBasicMaterial({color:'#fff1bf',fog:false}),0,0,0,1.52,1.52,.1)
  for(const size of [1.8,2.45,3.8])oval(moon,glow('#ffd59b',.09),0,0,-.2,size,size,.1)
  for(let i=0;i<140;i++)box(land,'!'+snow,-20+rand()*67,-1+rand()*7,-37,.05,.05,.05)
  for(let row=0;row<3;row++){
    const z=-30+row*8
    for(let x=-25;x<55;x+=4+rand()*4){
      const h=8+rand()*5-row*1.14
      const peak=group(land,x,-6,z)
      peak.rotation.y=rand()*2
      cone(peak,['#653f8f','#373c77','#1d3052'][row],0,h*.5,0,8,h,5)
      cone(peak,['#ffd1c5','#a1b4ef','#7797cc'][row],0,h*.89,0,1.85,h*.225,1.16)
    }
  }
  for(let i=0;i<96;i++){
    const x=-19+rand()*64,z=-5-rand()*7,h=2+rand()*6
    const tree=group(land,x,-2,z)
    box(tree,ink,0,h*.32,0,.2,h*.64,.2)
    for(let j=0;j<3;j++)cone(tree,i%2?'#123453':'#122241',0,h*(.42+.18*j),0,h*(.22-.04*j),h*.49,h*(.22-.04*j))
  }
  const banks=Array.from({length:12},(_,i)=>oval(scene,haze,-18+i*5,3+rand()*4,-13-rand()*6,9,.6+rand(),.5))
  const deck='#486683'
  box(land,ink,8,-.52,0,42,.95,4)
  box(land,deck,8,-.16,0,42,.32,4.2)
  box(land,'!'+c.accent,8,-.35,2.13,42,.055,.05)
  for(let i=-12;i<=28;i++){
    box(land,'#273b52',i,.006,0,.025,.02,4)
    if(i%4===0){
      box(land,ink,i,-3,1,.48,5,.5)
      bar(land,deck,i,-3,i+3,-.87,1,.25)
      box(land,deck,i,.63,-1.85,.13,1.26,.13)
      oval(land,'!'+gold,i,1.28,-1.85,.095,.095,.095)
    }
  }
  box(land,deck,8,1.1,-1.85,42,.09,.09)
  // Poste en bardage rouge, antenne treillis, haubans et balise de tête.
  const tower=group(land,7.8,0,-3)
  for(const side of [-1,1]){
    bar(tower,red,1.35*side,0,.26*side,9,0,.18)
    for(let i=0;i<6;i++)bar(tower,i%2?snow:red,(1.35-i*.18)*side,i*1.5,-(1.17-i*.18)*side,(i+1)*1.5,0,.11)
    bar(tower,ink,side*4,0,0,8,-.2,.045)
  }
  box(tower,red,0,8.75,0,2,.19,.4)
  box(tower,snow,0,9.3,0,.095,1.45,.1)
  const beacon=oval(scene,'!'+red,7.8,10.05,-3,.24,.24,.24)
  oval(scene,halo,7.8,10.05,-3,.6,.6,.6)
  const hut=group(land,5.75,0,-1.7)
  box(hut,'#ae3837',0,1.46,0,5,2.9,1.7)
  for(let i=-2;i<=2;i++)box(hut,'#722233',i,1.4,.86,.06,2.8,.08)
  for(const side of [-1,1]){
    bar(hut,ink,0,4.05,side*3,2.86,0,1.9).scale.y=.29
    bar(hut,snow,0,4.19,side*3,3,1,.16)
  }
  box(hut,ink,0,2.92,0,5.6,.38,1.95)
  box(hut,'#892938',0,3.44,0,2.6,.7,1.7)
  box(hut,'!'+gold,-1.4,1.8,.94,1.35,1.23,.1)
  box(hut,ink,-1.4,1.8,1,.11,1.25,.1)
  box(hut,ink,.98,1.36,.98,1.93,2.45,.28)
  const receiver=box(scene,'!'+red,radio,1.98,-.53,1.33,.58,.22)
  for(const x of [6.24,6.94])oval(land,snow,x,1.36,-.45,.17,.17,.11)
  const coils=Array.from({length:3},(_,i)=>{
    const p=group(scene),col=i===coil(c)?gold:'#7398af'
    for(const dir of [-1,1])shape(p,tubeGeo,dir===1?snow:ink,0,dir*.44,0,.63,.13,.63)
    for(let k=-2;k<=2;k++)shape(p,tubeGeo,'!'+col,0,k*.155,0,.48,.125,.48)
    if(i===coil(c)){
      oval(p,halo,0,0,0,1.1,1.1,.95)
      for(const sign of [-1,1])bar(p,'!'+gold,0,1,sign*.43,1.4,0,.15)
    }
    box(land,ink,slot(i),.3,-1,1.65,.6,1.1)
    return p
  })
  const magnet=group(scene)
  for(const side of [-1,1]){
    box(magnet,red,side*.21,0,0,.17,.45,.2)
    box(magnet,snow,side*.21,.24,0,.17,.16,.2)
  }
  box(magnet,red,0,-.2,0,.56,.14,.21)
  const link=box(scene,'!'+cyan,0,0,0,.05,1,.05)
  const dial=group(scene,radio,5.25,.8)
  box(dial,ink,0,0,0,9,2.15,.42)
  box(dial,'#315470',0,.1,.24,8.3,1.35,.1)
  for(let i=-10;i<=10;i++)box(dial,'!'+snow,i*.38,.44,.33,.045,i%5?.21:.51,.07)
  const target=box(dial,'!'+mint,0,0,.36,7.6*tolerance(c),1.2,.07)
  const needle=box(dial,'!'+red,0,0,.43,.115,1.55,.14)
  const meter=box(dial,'!'+gold,0,-.82,.33,1,.15,.1)
  for(const x of [10,22]){
    box(land,ink,x,1.66,-.8,.46,3.32,.4)
    for(let i=0;i<5;i++)box(land,gold,x,i*.55+.33,-.55,.47,.23,.06)
    oval(land,'!'+cyan,x,3.4,-.8,.32,.32,.32)
  }
  const bolts=Array.from({length:24},()=>box(scene,'!'+cyan,0,0,-.7,1,.08,.08))
  const shield=oval(scene,glow(cyan,.28),0,1,0,1.17,1.34,1.17)
  const shadow=oval(scene,'#0b172e',0,.035,0,.79,.035,.43)
  const car=group(scene,17,5,-2)
  box(car,red,0,0,0,3.36,2,1.58)
  box(car,ink,0,.84,0,3.7,.34,1.8)
  for(const x of [-1,0,1])box(car,'!'+gold,x,.12,.8,.85,.96,.08)
  box(car,ink,0,1.47,0,.18,1,.22)
  const cable=box(scene,ink,22,0,-2,28,.09,.09)
  const survivor=actor('keeper','#ffac27')
  scene.add(survivor)
  survivor.scale.setScalar(.68)
  const heli=group(scene,0,0,0)
  oval(heli,red,0,0,0,1.61,.91,.92)
  oval(heli,'#233954',-.72,.19,.1,.97,.72,.86)
  bar(heli,red,1,0,4,.63,0,.34)
  bar(heli,red,4,.63,4.35,1.48,0,.27)
  box(heli,ink,0,.92,0,.2,.77,.24)
  const rotor=box(heli,ink,0,1.33,0,6.6,.1,.16)
  box(heli,snow,0,-1.15,0,2.96,.14,.15)
  for(const x of [-.78,.78])box(heli,ink,x,-.92,0,.11,.61,.12)
  oval(heli,'!'+gold,-1.41,-.33,0,.18,.18,.18)
  const rope=box(scene,'!'+snow,0,0,0,.06,1,.06)
  box(land,ink,lamp,.8,-.4,.4,1.6,.5)
  const lens=group(scene,lamp,1.8,-.25)
  box(lens,c.accent,0,0,0,1.46,1.31,1.17)
  box(lens,'!'+snow,-.75,0,0,.15,1.17,1.23)
  const beam=cone(lens,glow('#ffe899',.23),-5.8,0,0,1.57,11.6,1.57)
  beam.rotation.z=-PI/2
  const mark=group(scene)
  for(const n of [-1,1])bar(mark,'!'+gold,0,0,.45*n,.44,0,.15)
  const flakes=new T.BufferGeometry()
  flakes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:630},(_,i)=>i%3===0?rand()*60-18:i%3===1?rand()*24-5:rand()*8-5),3))
  const dust=new T.Points(flakes,new T.PointsMaterial({color:snow,size:.062,transparent:true,opacity:.64}))
  scene.add(dust)
  // Regrouper les triangles fixes sans charger de module externe.
  land.updateMatrixWorld(true)
  const batches=new Map()
  land.traverse(m=>{
    if(!m.isMesh)return
    if(!batches.has(m.material))batches.set(m.material,[])
    const arr=batches.get(m.material),g=m.geometry,v=new T.Vector3()
    for(let i=0;i<g.index.count;i++){
      v.fromBufferAttribute(g.attributes.position,g.index.getX(i)).applyMatrix4(m.matrixWorld)
      arr.push(v.x,v.y,v.z)
    }
  })
  for(const [mat,pos] of batches){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.computeVertexNormals()
    scene.add(new T.Mesh(g,mat))
  }
  scene.remove(land)
  const light=new T.PointLight('#ffad51',8,7)
  light.position.set(5,2,1);scene.add(light)
  const live=new T.PointLight(cyan,9,7)
  scene.add(live)
  return (s,t)=>{
    const focus=clamp(s.x,-1,19.5)
    camera.position.set(focus,11.1,44)
    camera.lookAt(focus,3.8,0)
    moon.position.x=focus*.64-5.8
    banks.forEach((g,i)=>g.position.x=-18+i*5+Math.sin(.19*t+i)*2.8)
    dust.position.set(Math.sin(t*.52),-(t*.53%7),0)
    hero.position.set(s.x,s.y,.57)
    hero.rotation.y=s.moving?s.dir*1.35:s.aim?-1.4:0
    hero.userData.speed=s.moving?1:0
    shadow.position.set(s.x,.035,.57)
    shield.position.set(s.x,1,.57)
    shield.visible=s.shield||s.shock>0&&Math.sin(t*23)>0
    beacon.scale.setScalar(.19+.08*Math.sin(5*t))
    receiver.material=mats.get(s.stage?'!'+mint:'!'+red)
    coils.forEach((p,i)=>{
      const held=s.carrying&&i===s.gold,k=held?1:s.grab===i?s.progress:0
      p.visible=i!==s.gold||s.stage===0
      p.position.set(slot(i)*(1-k)+(s.x+.75)*k,(2.75+.25*Math.sin(t*2+i))*(1-k)+1.62*k,-.8+1.6*k)
      p.rotation.y=t*1.2
      p.scale.setScalar(1-.48*k)
    })
    magnet.visible=s.stage===0&&!s.carrying
    magnet.position.set(s.x+.76,1.06,1)
    link.visible=s.grab>=0
    if(link.visible){
      const p=coils[s.grab].position,q=magnet.position
      link.position.lerpVectors(q,p,.5)
      link.scale.y=p.distanceTo(q)
      link.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),p.clone().sub(q).normalize())
    }
    dial.visible=s.stage===1
    target.position.x=channel(s,c)*3.8
    needle.position.x=s.dial*3.8
    meter.scale.x=Math.max(.001,s.progress*8)
    meter.position.x=-4+meter.scale.x/2
    mark.visible=(s.carrying||s.stage===2&&!s.aim)
    mark.position.set(s.carrying?radio:lamp,3.38+.23*Math.sin(t*4),1.2)
    live.position.set(16+5*Math.sin(t*2),1,.5)
    let last=3.4
    bolts.forEach((p,i)=>{
      const end=i===23?3.4:2.55+.67*Math.sin(i*17+Math.floor(t*13))
      p.position.set(10.25+i*.5,(last+end)/2,-.7)
      p.rotation.z=Math.atan2(end-last,.5)
      p.scale.x=Math.hypot(.5,end-last)
      last=end
    })
    const angle=cabin(s,c),h=1.8+9*Math.tan(angle)
    car.position.y=h
    car.rotation.z=.08*Math.sin(t*2)
    cable.position.y=h+1.94
    lens.rotation.z=-s.angle
    beam.visible=s.aim
    beam.material.opacity=Math.abs(angle-s.angle)<tolerance(c)*.67?.44:.17
    const f=s.aim?s.progress:0,lift=clamp((f-.62)/.38,0,1)
    heli.visible=rope.visible=s.aim
    heli.position.set(12.7-14*Math.max(0,1-f*2),8.28,.36)
    rotor.rotation.y=t*41
    survivor.position.set(17-4.3*lift,(h-.51)*(1-lift)+7.01*lift,-1+1.4*lift)
    survivor.visible=s.status!=='won'
    rope.visible=s.aim&&f>.49&&f<1
    const rx=survivor.position.x-12.7,ry=survivor.position.y-6.64
    rope.position.set(12.7+rx/2,7.54+ry/2,.4)
    rope.rotation.z=Math.atan2(-rx,ry)
    rope.scale.y=Math.hypot(rx,ry)
  }
}
