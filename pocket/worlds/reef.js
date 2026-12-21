// Reef Patrol — hold A on the target lane to deflect two volleys, B to free
// both hatchlings, then escort them back through the jellyfish to the anemone.
// Seed sets the lock, nest and home depths. Difficulty changes shot speed,
// jellyfish cycles, stamina and reach. solve only steers with digital inputs.
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const towards=(v,t=.09)=>Math.abs(v)<t?0:Math.sign(v)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const rand=(seed,i)=>{const v=Math.sin(seed*13.187+i*47.736)*43758.545;return v-Math.floor(v)}
const reach=(s,c)=>1.4+(s.stage&&c.trait==='agile'?.58:0)
const guard=(s,c)=>1.17+.12*(3-c.difficulty)+(s.stage&&c.trait==='steady'?.6:0)
const jelly=(s,i,c)=>({x:4.7-i*4.3,y:Math.sin(c.seed%17+i*2.7+s.time*(.75+c.difficulty*.11))*3.65-.3})
export function create(c){
  const height=(name,high)=>name?(name==='high'?1:-1):(high?1:-1)
  const first=height(c.rules?.firstShot,rand(c.seed,0)>.5)
  const depth=i=>1.5+rand(c.seed,i)*2.12
  const lanes=[first*depth(1),-first*depth(2)]
  return {status:'playing',time:0,stage:0,x:-7,y:-.5,lanes,home:{x:-9.65,y:height(c.rules?.shelter,rand(c.seed,6)<=.5)*depth(7)},
    turtles:[0,1].map(i=>({x:6.8+2.6*i,y:(i?1:-1)*depth(i+3),free:false,home:false})),
    lock:0,shot:null,reload:1.55,slash:0,flash:0,stun:0,hp:8-c.difficulty,face:1,speed:0,
    flare:0,fx:0,fy:0,calling:false,cut:[0,0,0],miss:0}
}
function spark(s,p){s.fx=p.x;s.fy=p.y;s.flare=.65}
export function step(s,u,c){
  if(s.status!=='playing')return
  const dt=1/60
  s.time+=dt
  for(const k of ['flash','slash','stun','flare','miss'])s[k]=Math.max(0,s[k]-dt)
  if(u.a&&!s.slash&&!s.stun)s.slash=.49
  const m=Math.max(1,Math.hypot(u.x,u.y))
  const v=(s.stun?.4:s.calling?3.15:4.25)+(s.stage&&c.trait==='swift'?.95:0)
  s.x=clamp(s.x+u.x/m*v*dt,-10.65,s.stage?10.65:-1.45)
  s.y=clamp(s.y+u.y/m*v*dt,-4.75,4.35)
  s.speed=Math.min(1,Math.hypot(u.x,u.y))
  if(u.x)s.face=Math.sign(u.x)
  s.calling=!!(s.stage&&u.b&&!s.stun)
  const hit=()=>{
    if(s.flash)return
    s.flash=1.6;s.stun=.38;s.hp--
    if(!s.hp)s.status='lost'
  }
  if(!s.stage){
    s.reload-=dt
    if(!s.shot&&s.reload<=0)s.shot={x:-.66,y:s.lanes[s.lock],back:false}
    const p=s.shot
    if(!p)return
    p.x+=dt*(p.back?10:-3.2-.84*c.difficulty)
    if(!p.back&&s.slash>.07&&Math.abs(p.y-s.y)<guard(s,c)&&p.x>=s.x-.65&&p.x<=s.x+1.85){
      p.back=true;s.face=1;spark(s,p)
    }else if(!p.back&&dist(p,s)<.87){hit();s.shot=null;s.reload=1.25;s.miss=1.8}
    else if(p.x<-12.4){s.shot=null;s.reload=1.25;s.miss=1.8}
    else if(p.back&&p.x>=0){
      spark(s,p);s.lock++;s.shot=null;s.reload=1.45
      if(s.lock===2)s.stage=1
    }
    return
  }
  for(let i=0;i<3;i++){
    s.cut[i]=Math.max(0,s.cut[i]-dt)
    if(s.cut[i])continue
    const h=jelly(s,i,c),d=dist(h,s)
    if(d<guard(s,c)+.82&&s.slash>.07){s.cut[i]=5.6;spark(s,h)}
    else if(d<.95)hit()
  }
  if(s.status==='lost')return
  for(const [i,p] of s.turtles.entries()){
    if(!p.free&&s.calling&&dist(p,s)<reach(s,c)){p.free=true;spark(s,p)}
    if(!p.free||p.home)continue
    const goal=s.stage===2&&dist(s,s.home)<1.5?s.home:s
    const d=dist(goal,p)
    if(s.calling&&d>(goal===s.home?.15:1.24+i*.61)){
      const move=dt*(3.25+(c.trait==='swift'?.95:0)+(d>3?1:0))/d
      p.x+=(goal.x-p.x)*move;p.y+=(goal.y-p.y)*move
    }
    if(s.stage===2&&dist(p,s.home)<1.25){p.home=true;spark(s,p)}
  }
  if(s.stage===1&&s.turtles.every(p=>p.free))s.stage=2
  if(s.turtles.every(p=>p.home)){s.status='won';s.stage=3}
}
export function solve(s,c){
  const p=!s.stage?{x:-7,y:s.lanes[s.lock]}:s.turtles.find(p=>!p.free)||s.home
  return {x:towards(p.x-s.x),y:towards(p.y-s.y),a:true,b:s.stage>0}
}
export function hud(s,c){
  const bonus=!s.stage?'':c.trait==='swift'?'Banc plus rapide':c.trait==='agile'?'Appel élargi':'Sabre élargi'
  const hint=s.status==='lost'?'Évite les chocs ou protège-toi avec A.':
    s.status==='won'?'Les deux tortues ont retrouvé le récif !':s.stun?'Garde A enfoncé pour te défendre.':
    !s.stage?s.miss?'Rejoins le trait doré puis maintiens A.':'Aligne-toi sur le boulet et maintiens A.':
    s.stage===1?'B près de chaque tortue. A écarte les méduses.':'Maintiens B et guide-les au corail à gauche.'
  return {hint,a:'Sabre',b:s.stage?'Appeler':'',stat:'Vie '+s.hp+' ' +(!s.stage?'Filet '+s.lock:s.stage===1?'Libres '+s.turtles.filter(p=>p.free).length:'Abri '+s.turtles.filter(p=>p.home).length)+'/2',bonus}
}
export function view({scene,THREE:T,hero,c}){
  const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
  const cache=new Map()
  const ball=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,8)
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
          v.fromBufferAttribute(pos,j).applyMatrix4(world);positions.push(v.x,v.y,v.z)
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
  const ring=(g,col,r,thick=.045)=>make(g,new T.TorusGeometry(r,thick,6,40),col,0,0,0,1,1,1,false)
  const randAt=i=>rand(c.seed,i+61),accent=c.accent,gold='#ffd367',night='#082e46'
  sky(new T.Color(c.sky).lerp(new T.Color('#25d5de'),.55),'#012344')
  const bed=group(scene),rock=new T.DodecahedronGeometry(1,0)
  for(let i=0;i<32;i++){
    const x=-13+i*.86,h=1.6+randAt(i)*2.8+Math.cos(x*.46)*.95
    make(bed,rock,'#116078',x,-6,-12,1.9,h,1,false).rotation.z=i*.6
    make(bed,rock,'#0c485e',x,-7,-9,1,randAt(i+40)*4,1,false)
    make(bed,rock,i%2?'#165066':'#175669',x,-7,-2,1.4,.74+randAt(120+i),1.2)
  }
  // Flooded arch and distant spires.
  for(let i=0;i<=16;i++){
    const a=i/16*Math.PI
    make(bed,rock,'#146579',-7+Math.cos(a)*3.2,-4.5+Math.sin(a)*7,-10,1.4,1.6,.9,false).rotation.z=a
  }
  const shafts=[]
  for(let i=0;i<7;i++){
    const plane=new T.PlaneGeometry(1.7+randAt(370+i)*3.2,21)
    const ray=new T.Mesh(plane,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec2 v;void main(){float a=1.-smoothstep(.0,.50,abs(v.x-.5));gl_FragColor=vec4(.71,1.,.96,.21*a*v.y);}'
    }))
    ray.position.set(-11+i*3.9,1,-7);ray.rotation.z=-.42;scene.add(ray);shafts.push(ray)
  }
  function coral(g,x,y,z,col,size){
    const base=group(g,x,y,z);base.scale.setScalar(size)
    for(let i=-1;i<=1;i++){
      const tx=.55*i,ty=i?.58:.93
      rod(base,col,[0,0,0],[tx,ty,0],.115)
      rod(base,col,[tx,ty,0],[tx,ty+.42,0],.105)
      ell(base,col,tx,ty+.44,0,.103,.119,.1)
      rod(base,col,[tx,ty+.1,0],[tx+.26,ty+.31,0],.075)
    }
  }
  for(let i=0;i<19;i++){
    const x=i*1.35-12
    coral(bed,x,-6.71,-1.2,['#ed655f','#ef9288','#a05cc4','#ffd386'][i%4],.5+randAt(91+i)*.93)
    for(let j=0;j<3;j++)ell(bed,j%2?'#22b1a3':'#00888f',x+j*.22,-6.08,-1.9,.18,.44+randAt(230+i*3+j)*1.5,.14).rotation.z=(j-1)*.34
  }
  batch(bed)
  const fish=[]
  for(let i=0;i<13;i++){
    const f=group(scene)
    ell(f,'#64d6d3',0,0,0,.29,.12,.08,false)
    make(f,new T.ConeGeometry(.15,.23,3),'#64d6d3',-.29,0,0,1,1,1,false).rotation.z=-Math.PI/2
    batch(f);fish.push(f)
  }
  const net=group(scene),mesh=group(net),locks=[]
  for(let dir of [-1,1]){
    rod(mesh,'#765941',[dir*.43,-6,0],[dir*.43,6,0],.083)
    for(let j=-7;j<6;j++)rod(mesh,'#deb88b',[dir*.43,j,0],[-dir*.43,j+1,0],.038)
  }
  batch(mesh)
  for(let i=0;i<2;i++){
    const o=group(net)
    block(o,'#293943',0,0,.44,1.25,1.2,.72)
    block(o,'#997755',-.61,0,.49,.28,1.32,.93)
    block(o,gold,0,0,.85,.39,.39,.18,false).rotation.z=.785
    batch(o);locks.push(o)
  }
  const guide=group(scene)
  for(let i=0;i<23;i++)block(guide,gold,-.95-i*.47,0,.53,.2,.043,.045,false)
  batch(guide)
  const shot=group(scene)
  ell(shot,night,0,0,0,.38,.38,.38);ring(shot,gold,.4,.055)
  const sanctuary=group(scene)
  const reefDepth=create(c).home.y
  for(let i=0;i<8;i++){
    const f=i/7
    make(sanctuary,rock,i%2?'#164457':'#185565',-2*f,-1.55-f*(6+reefDepth),-1.6,1.34+.95*f,1.08+f,1.1).rotation.z=i*.65
    if(i===2||i===4)coral(sanctuary,1.13-2*f,-1.37-f*(6+reefDepth),-1,'#29c8b8',.8)
  }
  for(let i=-2;i<=2;i++)coral(sanctuary,i*.57,-.88+Math.abs(i)*.12,-.38,i%2?'#ff8573':'#e95476',.52+.22*Math.abs(i))
  ell(sanctuary,'#3b5f6a',0,-.96,-.3,1.8,.34,.58)
  batch(sanctuary)
  const home=ring(sanctuary,accent,1.14,.074)
  const babies=[0,1].map(i=>{
    const root=group(scene),o=group(root),head=group(o),skin=i?'#b3dc66':'#74eca2'
    ell(head,skin,.59,.1,0,.33,.31,.32)
    ell(head,night,.72,.19,.28,.092,.102,.056,false)
    ell(head,'#ffffff',.75,.22,.33,.025,.025,.03,false)
    ell(head,'#ffec99',0,-.11,0,.63,.24,.41)
    ell(head,'#117962',0,.08,0,.61,.36,.44)
    for(let j=-1;j<=1;j++)make(head,rock,'#57c577',j*.29,.16,.41-Math.abs(j)*.08,.17,.145,.05)
    batch(head)
    const fins=[-1,1].map(dir=>ell(o,skin,.37*dir,-.17,.23,.14,.29,.13))
    const trap=group(root);ring(trap,gold,1,.04)
    for(let j=-1;j<2;j++)rod(trap,'#e49157',[j*.49,-.86,.55],[j*.49,.86,.55],.036)
    batch(trap)
    return {root,o,fins,trap}
  })
  const medusae=[0,1,2].map(()=>{
    const o=group(scene),cap=group(o),tendrils=group(o)
    make(cap,new T.SphereGeometry(.55,16,8,0,Math.PI*2,0,Math.PI*.56),'#ea5793',0,0,0,1,1.13,1)
    ell(cap,'#ffb4db',0,-.06,0,.57,.11,.46)
    for(let i of [-1,1])ell(cap,night,i*.17,.14,.5,.049,.075,.05,false)
    for(let i=-2;i<=2;i++)rod(tendrils,'#f891e2',[i*.18,-.08,0],[i*.21,-.86+Math.abs(i)*.12,0],.043,false)
    batch(cap);batch(tendrils);return {o,tendrils}
  })
  const blade=make(scene,new T.TorusGeometry(1.48,.073,6,32,3.8),'#fcffd1',0,0,2,1,1,1,false)
  const shield=ring(scene,'#ff9298',1.16,.045)
  const call=ring(scene,accent,1,.033)
  const bubbles=new T.BufferGeometry(),dots=new Float32Array(210)
  bubbles.setAttribute('position',new T.BufferAttribute(dots,3))
  const points=new T.Points(bubbles,new T.PointsMaterial({color:'#c6faf3',size:2.6,transparent:true,opacity:.66}))
  points.frustumCulled=false;scene.add(points)
  const burst=group(scene)
  for(let i=0;i<11;i++)ell(burst,gold,Math.cos(i*6.28/11),Math.sin(i*6.28/11),0,.055,.055,.055,false)
  batch(burst)
  return (s,t)=>{
    hero.position.set(s.x-s.face*.28,s.y-.94+.065*Math.sin(t*4),1);hero.rotation.y=s.face*.91
    hero.rotation.z=-s.face*(.17+.28*s.speed);hero.scale.setScalar(1.13)
    if(s.status==='won'){
      hero.position.set(s.home.x+2.42,s.home.y-.87+.09*Math.sin(t*3),1)
      hero.rotation.y=-.64;hero.rotation.z=0
    }
    hero.userData.pose='swim';hero.userData.speed=s.speed
    shield.visible=s.status==='playing'&&s.flash>0
    shield.position.set(s.x,s.y,2.3);shield.scale.setScalar(1+.06*Math.sin(t*7))
    for(let i=0;i<70;i++){
      dots[i*3]=-12+randAt(i+361)*24+.23*Math.sin(t+i)
      dots[i*3+1]=(randAt(i+452)*16+t*(.4+randAt(i+546)))%16-8
      dots[i*3+2]=-3+randAt(i+643)*3
    }
    bubbles.attributes.position.needsUpdate=true
    shafts.forEach((v,i)=>{v.rotation.z=-.42+.028*Math.sin(t*.6+i)})
    fish.forEach((f,i)=>{f.position.set((i*1.42+t*1.27)%28-14,3.7+.58*Math.sin(i+t*2)+(i%3)*.52,-5);f.rotation.y=.3*Math.sin(t*6+i)})
    net.visible=!s.stage||s.stage===1&&s.flare>0&&s.fx===0
    net.scale.x=!s.stage?1:Math.max(.001,s.flare/.65);net.position.y=s.stage?-(.65-s.flare)*21:0
    guide.visible=!s.stage;guide.position.y=s.lanes[s.lock]??0
    locks.forEach((o,i)=>{o.position.y=s.lanes[i];o.visible=i>=s.lock})
    shot.visible=!!s.shot
    if(s.shot)shot.position.set(s.shot.x,s.shot.y,.92)
    sanctuary.position.set(s.home.x,s.home.y,-.6);home.visible=s.stage===2
    home.scale.setScalar(1+Math.sin(t*4)*.06)
    babies.forEach(({root,o,trap,fins},i)=>{
      const p=s.turtles[i]
      root.position.set(p.home?s.home.x+(i-.5)*1.3:p.x,(p.home?s.home.y:p.y)+.11*Math.sin(t*3+i),.6)
      o.scale.x=p.home?i?1:-1:p.free&&s.x>p.x?1:-1;trap.visible=!p.free
      trap.rotation.z=.14*Math.sin(t*2+i)
      fins.forEach((f,j)=>{f.rotation.z=(j?1:-1)*(.84+.46*Math.sin(t*7+i))})
    })
    medusae.forEach(({o,tendrils},i)=>{
      const h=jelly(s,i,c);o.visible=!!s.stage&&!s.cut[i]
      o.position.set(h.x,h.y,.72);o.scale.y=1+.1*Math.sin(t*4+i);tendrils.rotation.z=Math.sin(t*4+i)*.2
    })
    blade.visible=s.status==='playing'&&s.slash>.07;blade.position.set(s.x,s.y,2.1);blade.rotation.z=-1.9+(s.slash-.29)*6
    call.visible=s.status==='playing'&&s.calling;call.position.set(s.x,s.y,1.1);call.scale.setScalar(.68+(t*1.6)%1*1.1)
    burst.visible=s.flare>0;burst.position.set(s.fx,s.fy,2.4);burst.scale.setScalar(.36+(1-s.flare/.65)*1.6)
  }
}
