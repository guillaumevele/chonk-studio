// Veille de brume. Bobine d'or, fréquence de détresse, secours par hélitreuillage.
// Pas de 1/60 s. La difficulté règle la portée, la dérive et la marge de visée.
// solve lit l'état courant et renvoie exclusivement les commandes de la croix et A/B.
import {eased,softBox,softRod} from './soft.js'
import {blot,bubble,fir,grove,ridge,rounded,stormPost} from './dressing.js'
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
  const boxGeo=softBox(T),ballGeo=new T.SphereGeometry(1,18,12)
  const tubeGeo=softRod(T,1,1,1,24)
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
  function bar(p,col,x,y,X,Y,z,r){
    const m=box(p,col,(x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),r,r)
    m.rotation.z=Math.atan2(Y-y,X-x);return m
  }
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
  shape(moon,new T.CircleGeometry(1.52,64),new T.MeshBasicMaterial({color:'#fff1bf',fog:false}),0,0,0,1,1,1)
  for(const [x,y,r] of [[-.5,.45,.42],[.42,.62,.24],[.2,-.42,.5],[-.66,-.5,.26],[.86,.05,.22]])shape(moon,new T.CircleGeometry(r,40),new T.MeshBasicMaterial({color:'#e4c98b',transparent:true,opacity:.34,fog:false}),x,y,.05,1,.86,1)
  // Stars stand behind the moon and behind every summit.
  const night=new T.BufferGeometry()
  night.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:170},()=>[-16+rand()*62,-2.4+rand()*8.4,-46]).flat(),3))
  scene.add(new T.Points(night,rounded(new T.PointsMaterial({color:snow,size:1.9,opacity:.8,fog:false}))))
  const tones=[['#7f98cf','#6379b8','#c6d6f4'],['#6479b0','#4b5b93','#a5b9e2'],['#465a88','#32436e','#8299c9']]
  for(let row=0;row<3;row++){
    const peaks=[]
    for(let x=-19;x<37;x+=3.6+rand()*3.4)peaks.push([x,1.6+rand()*4.5-row*.9,3.9+rand()*2.5])
    const [rock,shade,cap]=tones[row],range=ridge(T,peaks,{from:-17,to:36,foot:-6,cols:320,rows:15,rock,shade,cap,line:.74+row*.05,haze:'#9ab0dd',air:.55,low:-5,high:5-row,seed:row*7+3})
    range.position.z=-30+row*8;scene.add(range)
  }
  // Two stands of firs, each grown once.
  const stand=[[],[]]
  for(let i=0;i<96;i++){
    const x=-19+rand()*64,z=-5-rand()*7,h=2+rand()*6
    if(x>-15&&x<34)stand[i%2].push([x,-2,z,[h*1.16,h,h*1.16],i*1.7])
  }
  grove(T,scene,fir(T,{low:'#101c34',high:'#263f64',snow:'#93abd2',seed:3}),stand[0])
  grove(T,scene,fir(T,{low:'#0c2939',high:'#1c4c59',snow:'#90b8c6',seed:8}),stand[1])
  // Banks of cloud with no outline, only a density.
  const veil=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;void main(){float r=max(0.,1.-dot(p,p));gl_FragColor=vec4(.45,.66,.95,r*r*.3);\n#include <colorspace_fragment>\n}'})
  const banks=Array.from({length:12},(_,i)=>{const o=new T.Mesh(new T.PlaneGeometry(26,2.6+rand()*3),veil);o.position.set(-18+i*5,3+rand()*4,-13-rand()*6);scene.add(o);return o})
  const deck='#486683'
  box(land,ink,10,-.52,0,54,.95,4)
  box(land,deck,10,-.16,0,54,.32,4.2)
  box(land,'!'+c.accent,10,-.35,2.13,54,.045,.04)
  // The girder: two flanges and a stiffener every metre.
  box(land,'#22385c',10,-.52,2.08,54,.09,.2)
  box(land,'#22385c',10,-.95,2.08,54,.11,.24)
  for(let i=-14;i<=35;i++){
    box(land,'#273b52',i,.006,0,.03,.02,4)
    box(land,'#1b2d4d',i+.5,-.74,2.05,.09,.36,.14)
    if(i%4===0){
      box(land,ink,i,-3,1,.48,5,.5)
      bar(land,deck,i,-3,i+3,-.87,1,.25)
      box(land,deck,i,.63,-1.85,.13,1.26,.13)
      oval(land,'!'+gold,i,1.28,-1.85,.095,.095,.095)
    }
  }
  box(land,deck,10,1.1,-1.85,54,.09,.09)
  box(land,deck,10,.62,-1.85,54,.05,.05)
  // Poste en bardage rouge, antenne treillis, haubans et balise de tête.
  const tower=group(land,7.8,0,-3)
  for(const side of [-1,1]){
    bar(tower,red,1.35*side,0,.26*side,9,0,.18)
    for(let i=0;i<6;i++)bar(tower,i%2?snow:red,(1.35-i*.18)*side,i*1.5,-(1.17-i*.18)*side,(i+1)*1.5,0,.11)
    bar(tower,ink,side*4,0,side*.4,7.8,-.2,.045)
    box(tower,ink,side*1.36,.08,0,.5,.16,.5)
    for(let i=1;i<6;i++)box(tower,'#c8432c',(1.35-i*.18)*side,i*1.5,.1,.3,.24,.06)
  }
  box(tower,red,0,8.75,0,2,.19,.4)
  box(tower,snow,0,9.3,0,.095,1.45,.1)
  const beacon=oval(scene,'!'+red,7.8,10.05,-3,.24,.24,.24)
  const hut=group(land,5.75,0,-1.7)
  box(hut,'#ae3837',0,1.46,0,5,2.9,1.7)
  box(hut,'#3a4d68',0,.13,0,5.16,.26,1.86)
  for(let i=-9;i<=9;i++)box(hut,'#8f2b33',i*.26,1.55,.86,.035,2.6,.05)
  for(const side of [-1,1]){
    box(hut,snow,side*2.43,1.55,.84,.17,2.7,.14)
    bar(hut,ink,0,4.05,side*3,2.86,0,1.9).scale.y=.29
    bar(hut,snow,0,4.19,side*3,3,1,.16)
  }
  box(hut,ink,0,2.92,0,5.2,.3,1.9)
  // Clapboards close the gable up to the ridge.
  for(let i=0;i<6;i++)box(hut,i%2?'#9c3037':'#a63539',0,3.12+i*.15,.0,2*(4.0-3.12-i*.15)/.397,.16,1.68+i%2*.03)
  // A door to come in by, a window to be seen from.
  box(hut,snow,-1.7,1.13,.9,1.18,2.24,.1)
  box(hut,'#2f6f86',-1.7,1.08,.95,.98,2.1,.1)
  for(const y of [.62,1.52])box(hut,'#3f8aa0',-1.7,y,1,.7,.66,.05)
  box(hut,'!'+gold,-1.7,1.62,1.03,.5,.42,.03)
  box(hut,'#2f6f86',-1.7,1.62,1.05,.05,.44,.03)
  oval(hut,gold,-1.34,1.06,1.06,.06,.06,.06)
  box(hut,'#4a5f7c',-1.7,.07,1.2,1.3,.14,.6)
  box(hut,snow,-.56,1.75,.9,1,1.12,.1)
  box(hut,'!#f2a53a',-.56,1.75,.94,.86,.92,.06)
  box(hut,'!#ffd980',-.56,1.62,.975,.86,.5,.02)
  for(const x of [-.82,-.3])box(hut,'!#d9694a',x,1.98,.985,.3,.42,.02)
  box(hut,snow,-.56,1.75,1,.055,.94,.05)
  box(hut,snow,-.56,1.75,1,.88,.05,.05)
  box(hut,'#eaf3fb',-.56,1.16,1.02,1.08,.1,.24)
  box(hut,ink,.98,1.36,.98,1.93,2.45,.28)
  const receiver=box(scene,'!'+red,radio,1.98,-.53,1.33,.58,.22)
  // Wound wire: every turn is modelled, so the light runs along it.
  const wire=new T.LatheGeometry(Array.from({length:50},(_,i)=>new T.Vector2(.4+.075*Math.abs(Math.sin(i/49*7*PI))**.6,-.37+i/49*.74)),36)
  const bright=new T.MeshStandardMaterial({color:gold,roughness:.34,emissive:'#c26a00',emissiveIntensity:.75}),dull=new T.MeshStandardMaterial({color:'#7f9fb6',roughness:.42})
  const wound=[]
  const coils=Array.from({length:3},(_,i)=>{
    const p=group(scene),own=i===coil(c)
    for(const dir of [-1,1]){
      shape(p,tubeGeo,dir===1?snow:'#24395c',0,dir*.44,0,.63,.12,.63)
      shape(p,tubeGeo,own?gold:'#9fb6c8',0,dir*.52,0,.2,.08,.2)
    }
    shape(p,wire,own?bright:dull,0,0,0,1,1,1)
    if(own){
      wound.push(p)
      for(const sign of [-1,1])bar(p,'!'+gold,0,1,sign*.43,1.4,0,.15)
    }
    box(land,ink,slot(i),.3,-1,1.65,.6,1.1)
    return p
  })
  const magnet=group(scene)
  const bend=shape(magnet,new T.TorusGeometry(.2,.085,14,28,PI),red,0,0,0,1,1,1.1);bend.rotation.z=PI
  for(const side of [-1,1]){
    shape(magnet,tubeGeo,red,side*.2,.08,0,.085,.18,.094)
    shape(magnet,tubeGeo,snow,side*.2,.24,0,.09,.15,.1)
  }
  const link=box(scene,'!'+cyan,0,0,0,.05,1,.05)
  const dial=group(scene,radio,5.25,.8)
  box(dial,ink,0,0,0,9,2.15,.42)
  box(dial,'#315470',0,.1,.24,8.3,1.35,.1)
  for(let i=-10;i<=10;i++)box(dial,'!'+snow,i*.38,.44,.33,.045,i%5?.21:.51,.07)
  const target=box(dial,'!'+mint,0,0,.36,7.6*tolerance(c),1.2,.07)
  const needle=box(dial,'!'+red,0,0,.43,.115,1.55,.14)
  const meter=box(dial,'!'+gold,0,-.82,.33,1,.15,.1)
  const shield=bubble(T,cyan);shield.scale.set(1.17,1.34,1.17);scene.add(shield)
  const shadow=blot(T,1.7,1);scene.add(shadow)
  const car=group(scene,17,5,-2)
  box(car,red,0,0,0,3.36,2,1.58)
  box(car,ink,0,.84,0,3.7,.34,1.8)
  for(const x of [-1,0,1])box(car,'!#e8962f',x,.12,.8,.85,.96,.08)
  box(car,ink,0,1.47,0,.18,1,.22)
  // The carrying cable runs from the mast to the far station; the car hangs in its fold.
  const spans=[[8.55,8.62],[46,12.4]].map(end=>({end,line:box(scene,ink,0,0,-2,1,.085,.085)}))
  const survivor=actor('keeper','#ffac27')
  scene.add(survivor)
  survivor.scale.setScalar(.68)
  const heli=group(scene,0,0,0)
  const rotor=group(heli,0,1.42,0)
  const rope=box(scene,'!'+snow,0,0,0,.06,1,.06)
  const lens=group(scene,lamp,1.8,-.25)
  const mark=group(scene)
  for(const n of [-1,1])bar(mark,'!'+gold,0,0,.45*n,.44,0,.15)
  const flakes=new T.BufferGeometry()
  flakes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:630},(_,i)=>i%3===0?rand()*60-18:i%3===1?rand()*24-5:rand()*8-5),3))
  const dust=new T.Points(flakes,rounded(new T.PointsMaterial({color:snow,size:2.3,opacity:.75})))
  scene.add(dust)
  // Regrouper les triangles fixes sans charger de module externe.
  land.updateMatrixWorld(true)
  const batches=new Map()
  land.traverse(m=>{
    if(!m.isMesh)return
    if(!batches.has(m.material))batches.set(m.material,[[],[]])
    const [arr,nor]=batches.get(m.material),g=m.geometry,v=new T.Vector3(),turn=new T.Matrix3().getNormalMatrix(m.matrixWorld)
    for(let i=0;i<g.index.count;i++){
      eased(v.fromBufferAttribute(g.attributes.position,g.index.getX(i)),g,g.index.getX(i),m.matrixWorld).applyMatrix4(m.matrixWorld)
      arr.push(v.x,v.y,v.z)
      v.fromBufferAttribute(g.attributes.normal,g.index.getX(i)).applyNormalMatrix(turn);nor.push(v.x,v.y,v.z)
    }
  })
  for(const [mat,[pos,nor]] of batches){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
    scene.add(new T.Mesh(g,mat))
  }
  scene.remove(land)
  const light=new T.PointLight('#ffad51',8,7)
  light.position.set(5,2,1);scene.add(light)
  const live=new T.PointLight(cyan,9,7)
  scene.add(live)
  const set=stormPost({scene,T,c,heli,rotor,lens,lamp,car,dial}),beam=set.beam
  set.halo('#ffdfae',0,0,-.3,9.5,9.5,.55,moon)
  const pulse=set.halo('#ff7a4a',7.8,10.05,-2.6,2.6,2.6,.8)
  for(const p of wound)set.halo('#ffb84a',0,0,-.7,3.1,3.1,.6,p)
  return (s,t)=>{
    const focus=clamp(s.x,-1,19.5)
    set.tick(t,focus)
    camera.position.set(focus,11.1,44)
    camera.lookAt(focus,3.8,0)
    moon.position.x=focus*.64-5.8
    banks.forEach((g,i)=>g.position.x=-18+i*5+Math.sin(.19*t+i)*2.8)
    dust.position.set(focus-9+Math.sin(t*.52),-(t*.53%7),0)
    hero.position.set(s.x,s.y,.57)
    hero.rotation.y=s.moving?s.dir*1.35:s.aim?-1.4:0
    hero.userData.speed=s.moving?1:0
    shadow.position.set(s.x,.03,.57)
    // Both arms round the coil once it is won, one hand on the magnet before.
    const facing=hero.rotation.y,fx=Math.sin(facing),fz=Math.cos(facing),pulling=s.stage===0&&s.grab>=0&&!s.carrying
    hero.userData.pose=s.carrying?'guard':'stand'
    hero.userData.reach=pulling||s.aim?1:0
    shield.position.set(s.x,1,.57)
    shield.visible=s.shield||s.shock>0&&Math.sin(t*23)>0
    beacon.scale.setScalar(.2+.025*Math.sin(5*t));pulse.scale.setScalar(1+.12*Math.sin(5*t))
    receiver.material=mats.get(s.stage?'!'+mint:'!'+red)
    coils.forEach((p,i)=>{
      const held=s.carrying&&i===s.gold,k=held?1:s.grab===i?s.progress:0
      p.visible=i!==s.gold||s.stage===0
      p.position.set(slot(i)*(1-k)+(s.x+fx*.62)*k,(2.75+.25*Math.sin(t*2+i))*(1-k)+.98*k,-.8*(1-k)+(.57+fz*.62)*k)
      p.rotation.y=t*1.2
      p.scale.setScalar(1-.48*k)
    })
    magnet.visible=s.stage===0&&!s.carrying
    // Local hand of the leading arm, stretched out or hanging at the side.
    const hx=pulling?.2:.36,hy=pulling?1.02:.56,hz=pulling?.56:.06
    magnet.position.set(s.x+hx*fz+hz*fx,hy+(pulling?.16:0),.57-hx*fx+hz*fz)
    magnet.rotation.set(0,facing,pulling?0:-.5)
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
    const angle=cabin(s,c),h=1.8+9*Math.tan(angle)
    car.position.y=h
    car.rotation.z=.08*Math.sin(t*2)
    for(const {end:[x,y],line} of spans){
      const dx=x-17,dy=y-h-1.94
      line.position.set(17+dx/2,h+1.94+dy/2,-2);line.scale.x=Math.hypot(dx,dy);line.rotation.z=Math.atan2(dy,dx)
    }
    lens.rotation.z=-s.angle
    beam.visible=s.aim
    beam.material.uniforms.a.value=Math.abs(angle-s.angle)<tolerance(c)*.67?.42:.24
    const f=s.aim?s.progress:0,lift=clamp((f-.62)/.38,0,1)
    heli.visible=rope.visible=s.aim
    heli.position.set(12.7-14*Math.max(0,1-f*2),8.28,.36)
    rotor.rotation.y=t*41
    survivor.position.set(17-4.3*lift,(h-.98)*(1-lift)+7.01*lift,-1+1.4*lift)
    survivor.visible=s.status!=='won'
    survivor.userData.pose=lift>0?'leap':'stand'
    survivor.userData.mood=lift>0?'glad':'listen'
    rope.visible=s.aim&&f>.49&&f<1
    // From the winch to the harness, behind the shoulders.
    const rx=survivor.position.x-12.7,ry=survivor.position.y+.66-7.3
    rope.position.set(12.7+rx/2,7.3+ry/2,.1)
    rope.rotation.z=Math.atan2(-rx,ry)
    rope.scale.y=Math.hypot(rx,ry)
  }
}
