// Fold the Sky · Les deux relais d'une rive déploient son demi-pont.
// La nacelle magnétique transporte le héros, le renard ne peut marcher que sur
// les deux travées jointes. Le pilote lit les mêmes balises et inverse à la main.
// Graine : emplacement des sceaux et alternance des obstacles dans la brèche.
// Difficulté : vitesse de la nacelle, largeur des sceaux, portée de l'appel.
const Y=3.45,edge=3.75,dt=1/60
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const sign=x=>Math.abs(x)<.1?0:Math.sign(x)
function move(x,g,d){return x+clamp(g-x,-d,d)}
export function create(c){
  // La forme des deux arches change le trajet, le hasard fin déplace les sceaux.
  // Les trois choix sont indépendants : arche gauche, arche droite et porte initiale.
  const bits=c.rules?.arches
  const layout=bits?2*Number(bits[0])+4*Number(bits[1])+Number(bits[2]):c.seed^(c.seed>>>4)^(c.seed>>>8)
  let seed=Math.imul(c.seed,2654435761)>>>0
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function arch(side,innerFirst){
    const inner=side*(5.08+rnd()*1.14),outer=side*(8.78+rnd()*1.21)
    return [[innerFirst?inner:outer,1],[innerFirst?outer:inner,-1]]
  }
  const pads=[...arch(-1,layout&2),...arch(1,layout&4)]
  const first=layout&1?-1:1
  const gates=[[-1.42,first],[1.37,-first]]
  if(c.difficulty===3)gates.push([2.94,first])
  return {status:'playing',time:0,stage:0,x:-9.91,y:-Y,face:1,speed:0,dir:-1,flip:0,
    pads,gates,gate:0,relay:0,active:0,ride:false,crossed:false,cart:-edge,
    chances:[0,8,5,3][c.difficulty],steered:false,
    fox:-7.19,following:false,home:0,misses:0,warning:0,a:false,b:false,joined:-1,anchored:-1}
}
const reach=(s,c)=>1.15-c.difficulty*.14+(s.stage&&c.trait==='steady'?.32:0)
const radius=(s,c)=>5.1-c.difficulty*.43+(c.trait==='agile'?1.1:0)
const lit=s=>s.relay===4&&s.time-s.joined>=.89
function near(s,c){
  const [x,y]=s.pads[s.relay]
  return s.y===y*Y&&Math.abs(s.x-x)<=reach(s,c)
}
function drive(s,c,a){
  if(a){s.dir*=-1;s.steered=true}
  s.flip=move(s.flip,s.dir>0?1:0,.085)
  s.cart+=dt*(1.55+c.difficulty*.12)*(s.b?.44:1)
  const g=s.gates[s.gate]
  if(g&&s.cart>=g[0]){
    if(s.dir!==g[1]){
      // Aucun essai consommé si le joueur a simplement laissé passer la porte.
      if(s.steered&&--s.chances===0)s.status='lost'
      s.steered=false;s.misses++;s.warning=s.time+2.25
      s.cart=-edge;s.dir=-1;s.flip=0;s.gate=0;s.ride=false
      s.x=-edge;s.y=-Y;return
    }
    s.steered=false;s.gate++
  }
  s.x=s.cart;s.y=.22*(1-s.flip*2)
  if(s.cart>=edge){
    s.x=s.cart=edge;s.ride=false;s.crossed=true
  }
}
export function step(s,u,c){
  if(s.status!=='playing')return
  const a=!!u.a&&!s.a,b=!!u.b&&!s.b
  s.a=!!u.a;s.b=!!u.b;s.time+=dt
  s.speed=0;s.following=false
  if(s.ride){drive(s,c,a);return}
  if(a&&Math.abs(s.y)===Y&&Math.abs(s.x)>=edge)s.dir*=-1
  s.y=move(s.y,s.dir*Y,dt*(c.trait==='agile'&&s.stage?11.2:9))
  s.flip=move(s.flip,s.dir>0?1:0,.043)
  const old=s.x,dx=clamp(u.x||0,-1,1)*dt*(s.stage&&c.trait==='swift'?4.48:3.85)
  const joined=lit(s)&&s.y===-Y
  const left=old<0
  s.x=clamp(old+dx,!joined&&!left?edge:-10.44,!joined&&left?-edge:10.44)
  s.speed=Math.abs(s.x-old)*14
  if(s.speed>.001)s.face=Math.sign(dx)
  if(s.stage===1&&!s.crossed&&s.y===-Y&&s.x<=-edge&&s.x>=-edge-1.08&&b){
    s.ride=true;s.y=.22;s.x=s.cart;s.warning=0;return
  }
  if(s.relay<4&&(s.stage!==1||s.crossed)&&near(s,c)&&b){
    s.relay++;s.active=s.time
    if(s.relay===2){s.stage=1;s.anchored=s.time}
    if(s.relay===4){s.stage=2;s.joined=s.time}
  }
  if(s.stage>0&&!lit(s))s.fox=move(s.fox,-edge-.42,1.58*dt)
  if(lit(s)){
    const gap=s.x-s.fox
    if(u.b&&s.y===-Y&&gap>.52&&gap<=radius(s,c)){
      s.fox=move(s.fox,s.x-.47,(c.trait==='swift'?3.09:2.68)*dt);s.following=true
    }
    if(s.fox>=8.19){s.home+=dt;if(s.home>=.65){s.stage=3;s.status='won'}}
  }
}
export function hud(s,c){
  const friend=c.companion||'Rune'
  let hint
  if(s.status==='lost')hint='Nacelle bloquée. Rejouer relance la mission.'
  else if(s.status==='won')hint=friend+' a retrouvé sa maison !'
  else if(s.ride){
    const g=s.gates[s.gate]
    hint=!g?'La nacelle rejoint la rive droite.':g[1]===s.dir?'Garde cette position pour passer la porte.':g[1]===1?'A pour passer sous la nacelle.':'A pour passer sur la nacelle.'
  }else if(s.stage===1&&!s.crossed){
    hint=s.warning>s.time?'Obstacle ! B pour repartir, puis A pour pivoter.':s.dir>0?'A pour rejoindre le sol.':s.x< -edge-1?'Va au bord droit de cette île.':'B pour monter dans la nacelle.'
  }else if(s.relay<4){
    const [x,dir]=s.pads[s.relay]
    hint=s.dir!==dir?(dir>0?'A pour rejoindre le plafond.':'A pour rejoindre le sol.'):near(s,c)?'B pour fixer le sceau.':(x<s.x?'Va à gauche':'Va à droite')+' vers le cristal qui brille.'
  }else if(!lit(s))hint='Les deux parties du pont se rejoignent.'
  else if(s.dir>0)hint='A pour redescendre sur le pont.'
  else if(s.home)hint=friend+' est à la maison !'
  else if(s.x-s.fox>radius(s,c))hint='Retourne à gauche, près de '+friend+'.'
  else hint='B maintenu, guide '+friend+' vers la droite.'
  return {hint,a:'Inverser',b:s.stage===2?'Appeler':s.ride?'Freiner':s.stage===1&&!s.crossed?'Embarquer':'Ancrer',
    stat:s.stage===1&&!s.crossed?s.gate+'/'+s.gates.length+' · '+s.chances+(s.chances===1?' essai':' essais'):
      s.stage>=2?'Pont relié':s.relay+' / 4 sceaux',
    bonus:s.ride?'Garde B enfoncé pour ralentir':s.stage?({steady:'Sceaux plus larges',agile:'Appel plus lointain',swift:'Marche accélérée'}[c.trait]||'Adhérence à la nacelle'):''}
}
export function solve(s,c){
  if(s.ride){const g=s.gates[s.gate];return {x:0,a:!!g&&s.dir!==g[1]&&!s.a}}
  if(s.stage===1&&!s.crossed)return {x:1,a:s.dir>0,b:s.x>=-edge-.12&&s.y===-Y&&!s.b}
  if(s.relay<4){
    const [x,dir]=s.pads[s.relay]
    return {x:sign(x-s.x),a:s.dir!==dir&&!s.a&&Math.abs(s.y)===Y,b:near(s,c)&&!s.b}
  }
  if(!lit(s))return {x:0}
  const gap=s.x-s.fox
  return {x:gap>radius(s,c)?-1:gap<2.2?1:0,b:true,a:s.dir===1}
}

export function view({scene,camera,THREE:T,hero,actor,c}){
  const PI=Math.PI,ink='#2e2345',stone='#554267',gold='#ffd77d',jade='#64e8ca',snow='#fff7e2'
  camera.position.set(0,3.8,45);camera.lookAt(0,0,0)
  scene.background=new T.Color(c.sky)
  const slab=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1),gem=new T.OctahedronGeometry(1),taper=new T.CylinderGeometry(.56,1,1,6)
  const mats=new Map()
  function material(color,glow=false){
    const key=color+glow
    if(!mats.has(key))mats.set(key,glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,flatShading:true,roughness:.84}))
    return mats.get(key)
  }
  function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
  const group=(p,x=0,y=0,z=0)=>put(p,new T.Group(),x,y,z)
  function piece(p,g,col,x,y,z,w,h,d,glow=false){
    const o=put(p,new T.Mesh(g,material(col,glow)),x,y,z);o.scale.set(w,h,d);return o
  }
  const box=(p,...v)=>piece(p,slab,...v)
  function ring(p,col,x,y,z,r,d){
    return put(p,new T.Mesh(new T.TorusGeometry(r,d,6,56),material(col,true)),x,y,z)
  }
  let seed=c.seed
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const back=new T.PlaneGeometry(45,28,1,3),colors=[]
  for(const col of [c.sky,'#8e84cb','#ffbaa0','#ffdfa0']){
    const a=new T.Color(col);colors.push(a.r,a.g,a.b,a.r,a.g,a.b)
  }
  back.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  put(scene,new T.Mesh(back,new T.MeshBasicMaterial({vertexColors:true})),0,-2,-27)
  const moon=group(scene,1.76,.54,-15)
  piece(moon,new T.CircleGeometry(2.87,72),'#fff1c1',0,0,0,1,1,1,true)
  ring(moon,'#fff4d2',0,0,.1,3.21,.025)
  ring(moon,'#ffe8c7',0,0,.1,3.73,.014)
  const mountains=new T.InstancedMesh(new T.ConeGeometry(1,1,5),material('#ffffff',true),34)
  const obj=new T.Object3D()
  for(let i=0;i<34;i++){
    const far=i<17
    obj.position.set((i%17-8)*1.94,-8,far?-12:-8)
    obj.scale.set(1.7+rnd()*3,5+rnd()*(far?13:7),2)
    obj.updateMatrix();mountains.setMatrixAt(i,obj.matrix);mountains.setColorAt(i,new T.Color(far?'#a181ac':'#7b669b'))
  }
  scene.add(mountains)
  const cloud=group(scene)
  for(let i=0;i<15;i++){
    piece(cloud,rock,'#ffe1cf',rnd()*30-15,rnd()*8-4,-10,1+rnd()*3,.05+rnd()*.16,.18,true)
  }
  for(const side of [-1,1])for(const gravity of [-1,1]){
    const p=group(scene,side*edge,gravity*Y,0)
    p.rotation.z=gravity===1?PI:0
    const d=-side*gravity
    box(p,stone,d*4,-.54,-.27,8,1,3)
    box(p,gravity===1?'#6599ba':'#569e98',d*4,-.16,-.26,8,.31,3.17)
    box(p,gravity===1?'#92dbfc':jade,d*4,-.055,1.33,8,.11,.08,true)
    box(p,gold,d*4,-.56,1.26,8,.07,.08,true)
    for(let i=0;i<7;i++){
      const h=1.28+rnd()*3,x=d*(.58+i*1.16)
      const block=piece(p,taper,[stone,ink,'#714c79'][i%3],x,-.71-h/2,0,1,h,1.55)
      block.rotation.z=PI;block.rotation.y=i
      if(i%2===0)piece(p,gem,gold,x,-1.03,1.44,.15,.23,.13,true)
    }
    for(let i=0;i<7;i++){
      const x=d*(.4+rnd()*7.32)
      piece(p,rock,i%2?'#549e9c':'#38848f',x,.13,-1.26,.42,.3+rnd()*.28,.39)
    }
    for(let i=0;i<3;i++){
      const x=d*(1.34+i*2.7),v=.42+rnd()*.91
      box(p,ink,x,v/2,-1.53,.1,v,.1)
      piece(p,rock,i%2?'#ff8b76':'#dc657e',x,v,-1.53,.5,.49,.48)
      piece(p,rock,'#ffb389',x-.15,v+.18,-1.65,.42,.41,.38)
    }
  }
  const house=group(scene,9.42,-Y,-1.19)
  box(house,'#ffb578',0,1,0,3.47,2,.63)
  box(house,ink,0,.93,.35,1.31,1.86,.13)
  for(const k of [-1,1]){
    box(house,ink,k*.92,2.38,0,2.47,.31,1.35).rotation.z=-k*.42
    box(house,gold,k*1.22,1.15,.42,.48,.69,.15,true)
    box(house,ink,k*1.22,1.15,.52,.056,.7,.08)
  }
  const {pads,gates}=create(c)
  const jewels=pads.map(([x,dir])=>{
    const p=group(scene,x,Y*dir,0);if(dir===1)p.rotation.z=PI
    box(p,ink,0,.06,0,1.37,.13,1.53)
    const lamp=box(p,gold,0,.07,.8,1.16,.11,.05,true)
    const jewel=piece(p,gem,c.accent,0,.94,0,.43,.69,.47)
    const rim=ring(p,gold,0,.94,-.4,.74,.057)
    const marker=group(p,0,2,0)
    for(const k of [-1,1])box(marker,snow,k*.13,0,0,.43,.13,.11,true).rotation.z=.73*k
    return {jewel,lamp,rim,marker}
  })
  const halves=[-1,1].map(side=>{
    const p=group(scene,side*edge,-Y,.1)
    box(p,ink,-side*edge/2,-.37,0,edge,.49,1.36)
    for(let i=0;i<6;i++)box(p,'#da8855',-side*(i+.5)*edge/6,-.09,0,edge/6-.035,.19,1.85)
    box(p,gold,-side*edge/2,-.34,.71,edge,.085,.09,true)
    for(let i=0;i<3;i++)piece(p,gem,gold,-side*(i+.5)*edge/3,-.67,0,.1,.25,.13,true)
    return p
  })
  const shuttle=group(scene)
  box(shuttle,ink,0,0,0,1.89,.44,1.27)
  for(const k of [-1,1])box(shuttle,c.accent,0,.185*k,.67,1.87,.087,.07,true)
  piece(shuttle,gem,gold,0,0,.72,.24,.14,.13,true)
  const lasers=gates.map(([x,dir])=>{
    const gate=group(scene,x,0,-.16)
    box(gate,ink,0,1.59*dir,-.39,.31,2.09,.49)
    box(gate,'#ff4a44',0,1.59*dir,.12,.17,2.09,.26,true)
    for(let i=0;i<3;i++)piece(gate,gem,'#ff9065',0,dir*(.59+i*.94),.25,.25,.34,.23,true)
    for(const k of [-1,1])box(gate,jade,k*.15,-dir*.94,.28,.48,.13,.08,true).rotation.z=k*dir*.76
    return gate
  })
  const fox=actor('fox','#ff7a47');scene.add(fox)
  fox.scale.setScalar(.78);fox.rotation.y=.96
  const call=ring(scene,gold,0,0,-.54,1,.038)
  const dots=new T.InstancedMesh(gem,material('#fff3cf',true),54)
  const dust=Array.from({length:54},()=>[rnd()*25-12.5,rnd()*15,rnd()*.054+.025])
  scene.add(dots)
  return (s,t)=>{
    hero.position.set(s.x,s.y,.31)
    hero.rotation.order='ZXY';hero.rotation.y=.87*s.face*(1-s.flip*2);hero.rotation.z=PI*s.flip
    hero.userData.speed=s.speed;hero.userData.pose=!s.ride&&Math.abs(s.y)!==Y?'fly':'stand'
    fox.position.set(s.fox,-Y+(s.following?.09*Math.abs(Math.sin(t*9)):0),-.27)
    fox.userData.speed=s.following?1:0
    fox.rotation.y=s.home?-.51:.95
    call.visible=lit(s)&&s.b;call.position.set(s.x,s.y+.79,-.54)
    call.scale.setScalar(.3+(t%1)*1.5)
    shuttle.visible=s.stage===1&&!s.crossed
    shuttle.position.set(s.cart,s.ride?0:-Y+.39+.09*Math.sin(t*4),0)
    lasers.forEach((g,i)=>{g.visible=shuttle.visible&&i>=s.gate})
    jewels.forEach(({jewel,lamp,rim,marker},i)=>{
      const active=i===s.relay&&(s.stage!==1||s.crossed)
      marker.visible=active;marker.position.y=2+Math.sin(t*4)*.11
      lamp.material=material(i<s.relay?jade:active?gold:ink,true)
      jewel.visible=active;rim.visible=active
      jewel.rotation.y=t*2;jewel.position.y=.94+.09*Math.cos(t*3)
      rim.scale.setScalar(1+.058*Math.sin(t*5))
    })
    for(let i=0;i<2;i++){
      const start=i?s.joined:s.anchored
      halves[i].visible=start>=0;halves[i].scale.x=start>=0?Math.max(.001,ease((s.time-start)/.89)):1
    }
    cloud.position.x=2*Math.sin(t*.09)
    dust.forEach(([x,y,r],i)=>{
      obj.position.set(x+Math.sin(t+i)*.16,(y+t*.4)%15-7.5,-2.4)
      obj.scale.set(r,r*1.97,r);obj.updateMatrix();dots.setMatrixAt(i,obj.matrix)
    })
    dots.instanceMatrix.needsUpdate=true
  }
}
