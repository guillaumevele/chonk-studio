// Moon Paws — choose high/low at each gate. A leaps over a shadow on the
// chosen roof. Carry its star to the hanging lantern and use B to kindle the
// crossing for the kitten. A green route restores a heart, but has two shadows.
// Seed shapes slopes, lantern positions and safe lanes. Difficulty affects shadows and lamp duration.
// The digital pilot takes the shorter route and jumps; it never mutates state.
import {eased,softBox,softRod} from './soft.js'
import {catRoofs} from './dressing.js'
const gap=6.6,gate=i=>(i-1.5)*gap
const random=(seed,i)=>{const a=Math.sin(seed*17.35+65.127*i)*32031.325;return a-Math.floor(a)}
const choose=(s)=>s.paths[s.stage][s.lane>0?0:1]
const slope=(p,r)=>p.height*Math.min(1,r/(p.peak-.12),(1-r)/(.88-p.peak))
const roof=(s,x,lane=s.lane)=>{
  if(s.stage===3)return 0
  const rel=Math.max(0,Math.min(1,(x-gate(s.stage))/gap))
  return slope(s.paths[s.stage][lane>0?0:1],rel)
}
const pace=(s,c)=>1.88+(s.stage&&c.trait==='swift'?.52:0)
const duration=(s,c)=>7.6-c.difficulty*.86+(s.stage&&c.trait==='steady'?2:0)
const range=(s,c)=>s.stage&&c.trait==='agile'?.91:.64
const shadowX=(c,stage,path,j,t)=>gate(stage)+path.shadows[j]+.28*Math.sin(t*(1+c.difficulty*.36)+stage*2+j)
export function create(c){
  const paths=Array.from({length:3},(_,k)=>{
    const healing=c.rules?.healing?(c.rules.healing[k]==='U'?1:-1):(random(c.seed,10+k)>.5?1:-1)
    return [1,-1].map((lane,i)=>({
      height:lane*(2.25+random(c.seed,k*2+i)*1.12),peak:.34+random(c.seed,61+k*2+i)*.32,
      heal:lane===healing,shadows:lane===healing?[1.23,5.1]:[random(c.seed,31+k)>.5?1.31:5.07]
    }))
  })
  return {status:'playing',time:0,stage:0,x:gate(0),y:0,paths,lane:1,chosen:[],heart:6-c.difficulty,
    star:false,charge:0,light:0,kit:gate(0),lift:0,air:0,held:false,flash:0,face:1,speed:0,expired:false,glow:0}
}
export function step(s,u,c){
  if(s.status!=='playing')return
  const dt=1/60,k=s.stage,start=gate(k),end=gate(k+1)
  s.time+=dt
  s.flash=Math.max(0,s.flash-dt);s.glow=Math.max(0,s.glow-dt)
  if(s.x<=start+.1&&!s.star&&Math.abs(u.y)>.3)s.lane=Math.sign(u.y)
  const path=choose(s),mid=start+path.peak*gap
  if(u.a&&!s.held&&!s.air)s.air=.91
  s.held=!!u.a
  s.air=Math.max(0,s.air-dt)
  s.lift=1.28*Math.sin(s.air/.91*Math.PI)
  s.speed=Math.abs(u.x)
  if(u.x)s.face=Math.sign(u.x)
  s.x=Math.max(start,Math.min(end,s.x+u.x*pace(s,c)*dt))
  s.y=roof(s,s.x)+s.lift
  for(let i=0;i<path.shadows.length;i++){
    const d=Math.abs(s.x-shadowX(c,k,path,i,s.time))
    if(d<.35+.04*c.difficulty&&s.lift<.54&&!s.flash){
      s.flash=1.7;s.heart--
      if(s.light&&s.kit<end-.1){s.light=0;s.expired=true}
      if(s.heart===0){s.status='lost';return}
    }
  }
  if(Math.abs(s.x-mid)<.84&&!s.star){s.star=true;s.glow=.6}
  // A healing lantern must be fed until its green ring is full. A standard
  // lantern opens immediately. Players may retry at the same star indefinitely.
  const charging=s.star&&u.b&&Math.abs(s.x-mid)<range(s,c)&&!s.light
  s.charge=charging?Math.min(1,s.charge+(path.heal?dt/.55:1)):0
  if(s.charge>=1){
    s.glow=.8;s.light=duration(s,c);s.expired=false;s.charge=0
  }
  if(s.light){
    if(s.kit<end-.1)s.light=Math.max(0,s.light-dt)
    if(!s.light&&s.kit<end-.1)s.expired=true
    // A lit path is safe for the kitten. It waits where the light went out.
    s.kit=Math.min(end,s.kit+dt*(1.46+(s.stage&&c.trait==='swift'?.21:0)))
  }
  if(s.kit>=end-.1&&s.x>=end-.1){
    if(path.heal)s.heart=Math.min(6-c.difficulty,s.heart+1)
    s.chosen.push(s.lane);s.stage++;s.star=false;s.light=0;s.expired=false
    s.x=s.kit=end;s.y=s.lift=s.air=0;s.glow=.74
    if(s.stage===3)s.status='won'
  }
}
export function solve(s,c){
  if(s.stage===3)return {x:0,y:0,a:false,b:false}
  const start=gate(s.stage)
  if(s.expired){
    const dx=start+choose(s).peak*gap-s.x
    return {x:Math.abs(dx)<.3?0:Math.sign(dx),y:s.lane,a:!s.air,b:true}
  }
  const lane=!s.paths[s.stage][0].heal?1:-1
  const p=s.paths[s.stage][lane>0?0:1]
  const jump=p.shadows.some((_,j)=>{
    const dx=shadowX(c,s.stage,p,j,s.time+.45)-s.x
    return dx>0&&dx<pace(s,c)*.47
  })
  return {x:s.x>=start+gap-.05?0:1,y:lane,a:jump&&!s.air,b:!s.light&&Math.abs(start+p.peak*gap-s.x)<.09}
}
export function hud(s,c){
  const bonus=!s.stage?'':c.trait==='swift'?'Duo accéléré':c.trait==='agile'?'Flamme élargie':'Flamme durable'
  const start=gate(s.stage)
  const heal=s.stage<3&&choose(s).heal
  const hint=s.status==='lost'?'Saute au-dessus des ombres avec A.':
    s.status==='won'?'Le chaton a retrouvé la maison.':
    s.charge?'Garde B enfoncé pour remplir le cercle vert.':
    s.expired?'Reviens à la lanterne et garde B enfoncé.':
    s.flash?'A pour sauter. Le chemin vert rend un cœur.':
    !s.star&&s.x<=start+.1?'Haut ou bas, puis droite. Le vert rend un cœur.':
    !s.star?'Vers l’étoile. A saute les ombres.':
    !s.light?(s.x>start+choose(s).peak*gap+range(s,c)?'Reviens sous la lanterne et appuie sur B.':heal?'Reste sous la lanterne verte et maintiens B.':'Allume la lanterne avec B pour le chaton.'):
    s.x<start+gap-.1?'Vers la porte à droite. A saute les ombres.':'Attends le chaton sous la porte.'
  return {hint,a:'Sauter',b:'Allumer',stat:'Vie '+s.heart+' · '+s.stage+'/3',bonus}
}
export function view({scene,THREE:T,hero,actor,c}){
  const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
  const cache=new Map()
  const ball=new T.SphereGeometry(1,18,12),box=softBox(T),pole=softRod(T,1,1,1,20)
  const make=(g,geo,col,x,y,z,w=1,h=1,d=1,lit=true)=>{
    const key=col+':'+lit
    if(!cache.has(key))cache.set(key,lit?new T.MeshStandardMaterial({color:col,roughness:.75}):new T.MeshBasicMaterial({color:col}))
    const o=new T.Mesh(geo,cache.get(key));g.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o
  }
  const ell=(g,col,...a)=>make(g,ball,col,...a)
  const block=(g,col,...a)=>make(g,box,col,...a)
  const rod=(g,col,a,b,r=.04,lit=true)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p)
    const o=make(g,pole,col,...p.lerp(q,.5).toArray(),r,v.length(),r,lit)
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
  }
  // Batch repeated scenery in local space, with one material per shading mode.
  function batch(g){
    g.updateMatrixWorld(true)
    const inv=new T.Matrix4().copy(g.matrixWorld).invert(),parts=[]
    for(const lit of [false,true]){
      const positions=[],colors=[],normals=[]
      g.traverse(o=>{
        if(!o.isMesh||!!o.material.isMeshStandardMaterial!==lit)return
        const world=inv.clone().multiply(o.matrixWorld),nmat=new T.Matrix3().getNormalMatrix(world)
        const geo=o.geometry,pos=geo.attributes.position,n=geo.attributes.normal,v=new T.Vector3(),col=o.material.color
        for(let i=0;i<(geo.index?.count??pos.count);i++){
          const j=geo.index?geo.index.getX(i):i
          eased(v.fromBufferAttribute(pos,j),geo,j,world).applyMatrix4(world);positions.push(v.x,v.y,v.z)
          v.fromBufferAttribute(n,j).applyNormalMatrix(nmat);normals.push(v.x,v.y,v.z)
          colors.push(col.r,col.g,col.b)
        }
      })
      if(!positions.length)continue
      const geo=new T.BufferGeometry()
      for(const [name,data] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
      parts.push(new T.Mesh(geo,lit?new T.MeshStandardMaterial({vertexColors:true,roughness:.75}):new T.MeshBasicMaterial({vertexColors:true})))
    }
    g.clear();g.add(...parts)
  }
  const sky=(top,base)=>{
    const panel=new T.PlaneGeometry(26,16)
    const tint=new T.Color(top),shade=new T.Color(base)
    panel.setAttribute('color',new T.Float32BufferAttribute([tint,tint,shade,shade].flatMap(a=>a.toArray()),3))
    const o=new T.Mesh(panel,new T.MeshBasicMaterial({vertexColors:true}));o.position.z=-27;scene.add(o)
  }
  const ring=(g,col,r,thick=.045)=>make(g,new T.TorusGeometry(r,thick,10,40),col,0,0,0,1,1,1,false)
  const config=create(c),accent=c.accent,gold='#ffe08e',ink='#17193d',jade='#59ffd2',pink='#f57d89'
  sky(new T.Color(c.sky).lerp(new T.Color('#1d215d'),.52),'#9e6196')
  // A tiled roof seen from the front: a ridge, hollow slopes, lifted eaves.
  function eaves(){
    const p=new T.Shape();p.moveTo(-.84,.17);p.quadraticCurveTo(-.62,-.1,-.4,-.13);p.lineTo(.4,-.13);p.quadraticCurveTo(.62,-.1,.84,.17)
    p.quadraticCurveTo(.5,.12,.32,.52);p.lineTo(-.32,.52);p.quadraticCurveTo(-.5,.12,-.84,.17)
    return new T.ExtrudeGeometry(p,{depth:1,bevelEnabled:false,curveSegments:10}).translate(0,0,-.5)
  }
  const night=group(scene),roofGeo=eaves()
  make(night,new T.CircleGeometry(1.81,64),'#ffecb3',3.31,4.61,-18,1,1,1,false)
  for(let i=0;i<5;i++){
    const g=group(night,3.31,4.61,-18.5)
    ring(g,'#ecad9c',1.98+i*.13,.014)
  }
  for(let i=0;i<8;i++){
    const x=random(c.seed,110+i)*26-13,y=1+random(c.seed,170+i)*4
    for(let j=0;j<3;j++)ell(night,'#745e9d',x+j*.48,y+.11*Math.sin(j*3),-21,.7+.33*j,.115,.15,false)
  }
  function house(g,x,y,z,w,h,col,lit){
    block(g,col,x,y-h/2,z,w,h,1,false)
    make(g,roofGeo,lit?'#3a335e':'#2b2959',x,y,z,w,1,1.16,false)
    block(g,lit?'#4c4274':'#35326a',x,y+.55,z+.3,w*.68,.1,.7,false)
    block(g,lit?'#2a2349':'#232149',x,y-.16,z+.53,w*.84,.05,.1,false)
    for(const dir of [-1,1]){
      if(lit)for(let j=0;j<2;j++)block(g,j?'#f99e79':'#ffc17b',x+dir*w*(.12+j*.14),y-.59,z+.53,.12,.43,.09,false)
    }
  }
  for(let i=0;i<14;i++){
    const x=i*2-13
    house(night,x,-2.4+random(c.seed,i+44)*2.32,-12,2.22,10,'#39325c',false)
    house(night,x+.8,-4.62+random(c.seed,i+78)*1.3,-7,2.26,7,'#27244b',true)
  }
  for(let i=0;i<4;i++)house(night,-8.2,-1.7+i*1.36,-11,3.82-i*.58,1.35,'#423462',true)
  rod(night,ink,[-8.2,2.5,-11],[-8.2,4.32,-11],.06)
  for(let i=0;i<5;i++)ell(night,'#36305f',-8.2,3.06+i*.2,-11,.21-i*.026,.066,.15,false)
  for(let i=0;i<4;i++){
    const x=gate(i)
    if(i===3){
      house(night,x,2.57,-3,2.5,2.7,'#6a3251',true)
      block(night,gold,x,.86,-2.36,1.5,1.7,.12,false)
      block(night,ink,x,.86,-2.15,.095,1.7,.12,false)
      block(night,ink,x,1.01,-2.15,1.5,.095,.12,false)
    }
    for(let d of [-1,1]){
      block(night,'#b13f4b',x+d*.72,1.01,-1.14,.19,2.17,.23)
      block(night,'#442e56',x+d*.72,.12,-1.12,.29,.45,.32)
      rod(night,'#311e45',[x,2.18,-1.12],[x+d*1.29,2.3,-1.12],.126)
    }
    block(night,'#d85853',x,1.81,-1.14,2.31,.16,.28)
    block(night,gold,x,1.93,-.9,.27,.39,.09,false)
    block(night,ink,x,-.21,0,2.28,.39,.89)
    block(night,'#8e566d',x,-.03,.22,2.44,.15,.97)
    for(let j=-1;j<2;j++)block(night,'#a64956',x+j*.65,-.48,.12,.15,.48,.46)
  }
  batch(night)
  const stars=new T.BufferGeometry(),dots=[]
  for(let i=0;i<139;i++)dots.push(random(c.seed,820+i)*24-12,random(c.seed,1020+i)*8-.5,-20)
  stars.setAttribute('position',new T.Float32BufferAttribute(dots,3))
  const dust=new T.Points(stars,new T.PointsMaterial({color:'#fff1df',size:2.5,transparent:true}));scene.add(dust)
  const starShape=new T.Shape()
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5+.5*Math.PI,r=i%2?.215:.475
    if(!i)starShape.moveTo(0,r);else starShape.lineTo(Math.cos(a)*r,Math.sin(a)*r)
  }
  starShape.closePath()
  const starGeo=new T.ExtrudeGeometry(starShape,{depth:.13,bevelSize:.04,bevelThickness:.03,bevelSegments:1})
  const branches=[]
  for(let k=0;k<3;k++)for(let i=0;i<2;i++){
    const p=config.paths[k][i],lane=i?-1:1,base=gate(k),mid=base+gap*p.peak,y=p.height
    const platform=group(scene),trail=group(scene)
    const top=x=>slope(p,x)
    for(const [a,b] of [[0,p.peak-.12],[p.peak-.12,p.peak+.12],[p.peak+.12,1]]){
      const x=base+gap*(a+b)/2,h=(top(a)+top(b))/2
      const w=Math.hypot((b-a)*gap,top(b)-top(a))
      const angle=Math.atan2(top(b)-top(a),(b-a)*gap)
      block(platform,ink,x,h-.18,.06,w+.08,.28,.67).rotation.z=angle
      block(platform,'#b06980',x,h-.092,.38,w+.07,.11,.08).rotation.z=angle
      block(trail,p.heal?jade:accent,x,h-.018,.48,w+.05,.08,.14,false).rotation.z=angle
      for(let j=1;j<=4;j++){
        const f=a+(b-a)*j/5
        block(platform,'#6b425c',base+gap*f,top(f)-.19,.44,.066,.235,.11).rotation.z=angle
      }
    }
    const post=group(platform,mid,y,-.68)
    block(post,ink,0,1.01,0,.108,2.04,.12)
    block(post,'#cf6566',0,2.09,0,1.04,.13,.17)
    for(let d of [-1,1])block(post,ink,0,1.44+d*.42,.23,.55,.13,.58)
    if(p.heal){
      for(let d of [-1,1])ell(post,jade,.5+d*.09,.58,.67,.092,.218,.08,false).rotation.z=d*.66
    }
    batch(platform);batch(trail)
    const lantern=ell(scene,'#cb4c62',mid,y+1.44,-.45,.38,.43,.34,false)
    const bright=ell(scene,gold,mid,y+1.44,-.43,.39,.44,.36,false)
    const gleam=ring(scene,accent,.54,.035)
    gleam.position.set(mid,y+1.44,-.39)
    const star=make(scene,starGeo,gold,mid,y+.59,.69,1,1,1,false)
    const shadows=p.shadows.map(()=>{
      const body=group(scene)
      ell(body,'#161333',0,0,0,.44,.38,.31,false)
      for(const d of [-1,1]){
        make(body,new T.ConeGeometry(.15,.43,4),'#161333',.24*d,.28,0,1,1,1,false).rotation.z=-d*.56
        ell(body,pink,.15*d,.02,.31,.05,.101,.034,false)
      }
      batch(body);return body
    })
    branches.push({k,p,lane,platform,trail,lantern,bright,gleam,star,shadows,mid,y})
  }
  const kit=actor('cat',accent);scene.add(kit);kit.scale.setScalar(.72);kit.rotation.y=.73
  const rider=make(scene,starGeo,gold,0,0,1.5,.57,.57,.57,false)
  const halo=ring(scene,accent,.51,.025)
  const lanternGlows=branches.map(b=>{
    const mesh=new T.Mesh(new T.PlaneGeometry(3,3),new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec2 v;void main(){float a=max(0.0,1.0-length(v-.5)*2.0);gl_FragColor=vec4(1.,.51,.1,.51*a*a);}'
    }))
    mesh.position.set(b.mid,b.y+1.44,.22);scene.add(mesh);return mesh
  })
  const guard=ring(scene,pink,.97,.042)
  const charge=make(scene,new T.RingGeometry(.58,.71,40,1,Math.PI/2),jade,0,0,0,1,1,1,false)
  const petals=[]
  for(let i=0;i<20;i++)petals.push(ell(scene,i%2?pink:'#ffd1cb',0,0,0,.114,.044,.032,false))
  const set=catRoofs({scene,T,c})
  return (s,t)=>{
    set.tick(t)
    hero.position.set(s.x,s.y,1.3);hero.rotation.y=s.face*.65;hero.scale.setScalar(1.09)
    hero.userData.speed=s.speed;hero.userData.pose=s.air?'fly':'stand'
    guard.visible=s.flash>0&&s.status==='playing'
    guard.position.set(s.x,s.y+.94,2.1);guard.scale.setScalar(1+.06*Math.sin(t*7))
    const waiting=Math.abs(s.kit-s.x)<.47||s.stage===3
    const kx=s.kit-(waiting?.77:0)
    kit.position.set(kx,roof(s,kx)+(s.light?.086*Math.abs(Math.sin(t*9)):0),1.09)
    kit.userData.speed=s.light?1:0;kit.userData.pose=s.light?'stand':'sit'
    rider.visible=s.star&&!s.light;rider.position.set(s.x-.63,s.y+1.53+.12*Math.sin(t*4),1.62)
    halo.visible=s.glow>0;halo.position.set(s.x,s.y+.9,1.83);halo.scale.setScalar(.65+2.3*(.8-s.glow))
    charge.visible=s.charge>0
    if(charge.visible){
      charge.position.set(gate(s.stage)+choose(s).peak*gap,choose(s).height+1.44,2.4)
      charge.geometry.setDrawRange(0,Math.floor(40*s.charge)*6)
    }
    for(const b of branches){
      const active=s.stage===b.k&&s.lane===b.lane,past=s.chosen[b.k]===b.lane,on=past||active&&s.light>0
      b.trail.visible=active||past
      b.bright.visible=on;b.lantern.visible=!on;lanternGlows[b.k*2+(b.lane<0?1:0)].visible=on
      b.gleam.visible=on||active&&s.star
      b.gleam.scale.setScalar(1+Math.sin(t*4)*.1)
      b.star.visible=b.k>=s.stage&&!(b.k===s.stage&&s.star)
      b.star.position.y=b.y+.63+.12*Math.sin(t*3+b.k)
      b.star.rotation.y=.5*Math.sin(t*2)
      b.shadows.forEach((v,j)=>{
        v.visible=b.k>=s.stage
        const x=shadowX(c,b.k,b.p,j,s.time)
        v.position.set(x,slope(b.p,(x-gate(b.k))/gap)+.33+.07*Math.sin(t*5),.79)
      })
    }
    dust.material.opacity=.61+.23*Math.sin(t*2)
    petals.forEach((o,i)=>{
      o.position.set((random(c.seed,i+1200)*24+t*.48)%24-12,7.5-(random(c.seed,i+1250)*15+t*.54)%15,1.87)
      o.rotation.set(i+t,0,i+t*.72)
    })
  }
}
