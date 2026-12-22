// Reef Patrol — hold A on the target lane to deflect two volleys, B to free
// both hatchlings, then escort them back through the jellyfish to the anemone.
// Seed sets the lock, nest and home depths. Difficulty changes shot speed,
// jellyfish cycles, stamina and reach. solve only steers with digital inputs.
import {eased,softBox,softRod,softStone} from './soft.js'
import {bell,coral as branch,drownedTemple,grove,mound,ridge,rounded} from './dressing.js'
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
  const randAt=i=>rand(c.seed,i+61),accent=c.accent,gold='#ffd367',night='#082e46'
  sky(new T.Color(c.sky).lerp(new T.Color('#25d5de'),.55),'#012344')
  const bed=group(scene),rock=softStone(T,new T.DodecahedronGeometry(1,0))
  // Two far reliefs, then the bank the corals grow on: rock with sand on its back.
  const land=(z,peaks,o)=>{const g=ridge(T,peaks,{from:-13,to:13,foot:-8.2,cols:170,rows:9,...o});g.position.z=z;scene.add(g)}
  land(-12,Array.from({length:11},(_,i)=>[-13+i*2.6,-5.4+randAt(i)*2.9+Math.cos(i*1.2)*.9,2.4+randAt(i+20)]),{fat:1.5,lean:.3,rock:'#2791a4',shade:'#12627c',haze:'#1f93a8',air:.75,low:-8,high:2,seed:4})
  land(-9,Array.from({length:12},(_,i)=>[-12.6+i*2.3,-6.2+randAt(i+40)*2,1.8+randAt(i+60)]),{fat:1.6,lean:.3,rock:'#1b7288',shade:'#0b4a63',haze:'#167a92',air:.6,low:-8,high:0,seed:9})
  land(-1.2,Array.from({length:12},(_,i)=>[-13+i*2.4+randAt(i+80),-6.3+randAt(i+120)*.42,3.3]),{fat:2.2,lean:.32,rock:'#2b7f8e',shade:'#0c3a50',cap:'#d3c18d',line:.72,torn:.7,strata:1.5,rough:.16,haze:'#07384f',air:.75,low:-7.8,high:-6.1,seed:14})
  // A flooded arch, worn thicker at the foot.
  {
    const path=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>{const a=-.12+i/12*(Math.PI+.24);return new T.Vector3(-7+Math.cos(a)*3.25,-4.6+Math.sin(a)*7.1,-10)}))
    const g=new T.TubeGeometry(path,72,1.15,22),p=g.attributes.position,n=g.attributes.normal
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.17*Math.sin(x*2.3+y*1.1)+.12*Math.sin(y*3.1-z*2)+.07*Math.sin(x*6+z*5+y*2)+Math.max(0,-y-1)*.12
      p.setXYZ(i,x+n.getX(i)*k,y+n.getY(i)*k,z+n.getZ(i)*k*.5)
    }
    g.computeVertexNormals();const arch=make(scene,g,'#1f7f92',0,0,0);arch.castShadow=false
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
  // Four corals, each a single branching skin, rooted in the bank.
  const reefs=[['#a8323f','#ff8d7c'],['#b9545c','#ffb9a8'],['#5d2f86','#c78be6'],['#b5803f','#ffe3a0']].map(([low,high],i)=>branch(T,{low,high,seed:i*3+2,arms:3+(i===1),thick:[.1,.084,.092,.1][i]}))
  reefs.forEach((g,k)=>{
    const list=[]
    for(let i=k;i<19;i+=4){const x=i*1.35-12,h=(.5+randAt(91+i)*.93)*1.32;list.push([x,-6.42-randAt(i+7)*.1,-1.62,[h*(i%8<4?1:-1)*1.02,h,h],0])}
    grove(T,scene,g,list)
  })
  batch(bed)
  const fish=[]
  for(let i=0;i<13;i++){
    const f=group(scene)
    ell(f,'#4cc3cb',0,0,0,.3,.125,.08);ell(f,'#c9f7ee',.03,-.045,.012,.23,.075,.075)
    for(const k of [-1,1])ell(f,'#38a9b8',-.34,.065*k,0,.13,.05,.02).rotation.z=-.6*k
    ell(f,'#38a9b8',-.02,.12,0,.13,.05,.02).rotation.z=-.25;ell(f,night,.19,.025,.066,.022,.026,.02,false)
    batch(f);fish.push(f)
  }
  const net=group(scene),mesh=group(net),locks=[]
  // Two posts with floats at the head and weights at the foot, real mesh between.
  const twine=new T.CylinderGeometry(1,1,1,5,1,true)
  for(const dir of [-1,1]){
    rod(mesh,'#8a6544',[dir*.43,-6.9,0],[dir*.43,6.5,0],.08)
    for(let y=-5.5;y<6.5;y+=2)rod(mesh,'#e0c091',[dir*.43,y,0],[dir*.43,y+.16,0],.1)
    ell(mesh,'#ff7a45',dir*.43,6.66,0,.25,.3,.25);ell(mesh,'#fff0d2',dir*.43,6.68,0,.258,.09,.258)
    block(mesh,'#33505f',dir*.43,-6.72,0,.52,.5,.5);block(mesh,'#466a78',dir*.43,-6.44,0,.36,.12,.36)
  }
  for(let i=0;i<31;i++)for(const dir of [-1,1]){
    const y=-6.5+i*.41,o=make(mesh,twine,'#ecd0a0',0,y+.41,dir*.012,.02,1.19,.02);o.rotation.z=dir*.8063
  }
  for(let i=0;i<32;i++)ell(mesh,'#c9a06c',0,-6.09+i*.41,.01,.034,.034,.034)
  batch(mesh)
  for(let i=0;i<2;i++){
    const o=group(net)
    // A sealed launcher: hull, brass collar, a barrel that faces the diver.
    block(o,'#2b4250',0,0,.44,1.2,1.2,.72);block(o,'#38566a',.03,0,.8,.92,.92,.06)
    block(o,'#a9814f',-.56,0,.47,.22,1.3,.86)
    const barrel=make(o,pole,'#38566a',-.84,0,.47,.34,.42,.34);barrel.rotation.z=Math.PI/2
    const collar=make(o,pole,gold,-1.02,0,.47,.39,.1,.39);collar.rotation.z=Math.PI/2
    const mouth=make(o,pole,'#0b1d29',-1.08,0,.47,.26,.03,.26,false);mouth.rotation.z=Math.PI/2
    const dial=make(o,pole,'#a9814f',.03,0,.83,.36,.07,.36);dial.rotation.x=Math.PI/2
    const face=make(o,pole,'#173040',.03,0,.86,.29,.05,.29);face.rotation.x=Math.PI/2
    block(o,gold,.03,0,.9,.27,.27,.06,false).rotation.z=.785
    for(const x of [-1,1])for(const y of [-1,1])ell(o,'#c9d6dc',.03+x*.38,y*.38,.84,.045,.045,.03)
    for(const y of [-1,1]){block(o,'#a9814f',.05,y*.63,.42,.8,.08,.5);block(o,'#33505f',.05,y*.7,.2,1.15,.1,.3)}
    batch(o);locks.push(o)
  }
  const guide=group(scene)
  for(let i=0;i<23;i++)block(guide,gold,-.95-i*.47,0,.53,.2,.043,.045,false)
  batch(guide)
  const shot=group(scene)
  ell(shot,night,0,0,0,.38,.38,.38);ring(shot,gold,.4,.055)
  const sanctuary=group(scene)
  const reefDepth=create(c).home.y
  // A coral head: a shelf with an overhang on a worn stem that widens in the sand.
  const drop=6.75+reefDepth-1.5
  grove(T,sanctuary,mound(T,[[.02,-.84],[1.15,-.88],[1.66,-.97],[1.74,-1.14],[1.3,-1.42],[.98,-1.5-drop*.2],[.92,-1.5-drop*.5],[1.2,-1.5-drop*.8],[1.75,-1.5-drop],[1.9,-3.1-drop]],{low:'#0f4154',high:'#3f8f9b',weed:'#3fae97',cover:2.6,lean:-1.1,seed:5}),[[0,0,-.3]])
  const nest=(k,list)=>grove(T,sanctuary,reefs[k],list)
  nest(0,[[-1.12,-.95,-.45,1.02,0],[1.1,-.95,-.42,[-1,.98,1],0]]);nest(1,[[-.55,-.92,-.62,.74,.4],[.58,-.92,-.6,[-.7,.7,.7],0],[.02,-.92,-.75,.62,.2]])
  grove(T,sanctuary,branch(T,{low:'#0f7f80',high:'#7ff0d8',seed:8,arms:3,thick:.08}),[[.88-drop*.02,-1.62-drop*.2,.05,.72,0,-.75],[.62,-1.5-drop*.62,.18,.66,0,-.6],[-1.75,-1.5-drop*.7,.1,.6,0,.7]])
  const home=ring(sanctuary,accent,1.14,.074);home.position.z=.35
  const dome=new T.SphereGeometry(1,26,10,0,Math.PI*2,0,Math.PI/2),hex=softRod(T,.78,1,1,6),flap=new T.SphereGeometry(1,14,10);flap.scale(.13,.3,.06);flap.translate(0,-.24,0)
  const babies=[0,1].map(i=>{
    const root=group(scene),o=group(root),head=group(o),skin=i?'#b3dc66':'#74eca2'
    const deep=i?'#7fae3d':'#43b878'
    ell(head,skin,.4,-.01,0,.22,.17,.19);ell(head,skin,.62,.1,0,.3,.28,.29);ell(head,skin,.76,.03,0,.19,.17,.2)
    for(const z of [-1,1]){
      ell(head,'#ffffff',.69,.18,.215*z,.1,.115,.07,false);ell(head,night,.715,.18,.262*z,.066,.082,.04,false)
      ell(head,'#ffffff',.74,.215,.297*z,.024,.026,.014,false);ell(head,'#ff9d8a',.6,.02,.27*z,.055,.035,.025)
    }
    const smile=make(head,new T.TorusGeometry(.09,.014,6,14,Math.PI*.75),night,.79,.03,.185,1,1,1,false);smile.rotation.z=-2.75
    // Shell: a dome, a rolled rim, a pale belly, plates that follow the curve.
    ell(head,'#ffe79a',-.02,-.13,0,.57,.15,.38);make(head,dome,'#12806a',-.04,-.08,0,.62,.47,.44)
    const rim=make(head,new T.TorusGeometry(1,.085,8,40),'#6fd08a',-.04,-.08,0,.6,.43,.8);rim.rotation.x=Math.PI/2
    for(const z of [-1,1])for(const [x,e,r] of [[-.36,.5,.13],[0,.52,.155],[.34,.5,.13],[-.18,1.02,.13],[.17,1.02,.13]]){
      const w=Math.sqrt(1-(x/.62)**2),p=make(head,hex,'#2fae82',-.04+x,-.08+.47*Math.sin(e)*w,.44*Math.cos(e)*w*z,r,.035,r)
      p.rotation.order='ZXY';p.rotation.set((Math.PI/2-e)*z,Math.PI/6,-x*.9)
    }
    ell(head,skin,-.68,-.12,0,.13,.05,.05).rotation.z=.25
    for(const z of [-1,1])ell(head,deep,-.42,-.22,.24*z,.15,.06,.1).rotation.z=.5
    batch(head)
    const fins=[-1,1].map(dir=>make(o,flap,dir>0?skin:deep,.3*dir,-.1,dir>0?.33:.3))
    const trap=group(root);ring(trap,gold,1,.05)
    // A round cage: hoops from pole to pole, one belt, a ring to hang it by.
    for(const a of [.62,1.12,-.62,-1.12]){const h=make(trap,new T.TorusGeometry(.985,.026,7,40),'#e49157',0,0,0);h.rotation.y=a}
    const belt=make(trap,new T.TorusGeometry(.985,.03,7,44),'#e49157',0,0,0);belt.rotation.x=1.36
    for(const y of [-1,1])ell(trap,gold,0,y*1.01,0,.13,.08,.13,false)
    make(trap,new T.TorusGeometry(.12,.03,7,18),gold,0,1.17,0,1,1,1,false)
    batch(trap)
    return {root,o,fins,trap}
  })
  // A stroke, not a pipe: it swells in the middle and dies at both ends.
  const crescent=()=>{
    const p=[],n=[],k=[]
    for(let i=0;i<=48;i++){const f=i/48,a=f*3.8,w=.012+.19*Math.sin(Math.PI*f**1.25);for(const r of [1.55,1.55-w]){p.push(Math.cos(a)*r,Math.sin(a)*r,0);n.push(0,0,1)}if(i)k.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(k.reverse());return g
  }
  const jellyBell=bell(T,{low:'#e8468c',high:'#ffa6d2',spot:'#ffd3ea'}),jellySkin=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide})
  const medusae=[0,1,2].map(()=>{
    const o=group(scene),cap=group(o),tendrils=group(o)
    const dome=new T.Mesh(jellyBell,jellySkin);o.add(dome)
    for(const i of [-1,1]){ell(cap,night,i*.17,.17,.5,.052,.08,.04,false);ell(cap,'#ffffff',i*.17+.016,.2,.535,.018,.022,.012,false);ell(cap,'#ffc2dc',i*.29,.06,.485,.05,.028,.02,false)}
    make(cap,new T.TorusGeometry(.06,.014,6,12,Math.PI*.8),night,0,.09,.555,1,1,1,false).rotation.z=-2.83
    // Trailing arms: thin curls outside, two frilled ones in the middle.
    for(let i=-3;i<=3;i++){
      const l=1-Math.abs(i)*.09+(i&1)*.12,frill=Math.abs(i)===1,path=Array.from({length:7},(_,j)=>new T.Vector3(i*.135+Math.sin(j*1.25+i)*.05*(1+j*.12),-.02-l*j/6,-.1*(i&1)+Math.cos(j*1.1+i)*.05))
      make(tendrils,new T.TubeGeometry(new T.CatmullRomCurve3(path),16,frill?.046:.024,7),frill?'#ffb9e6':'#f07fce',0,0,0)
      ell(tendrils,frill?'#ffb9e6':'#f07fce',path[6].x,path[6].y,path[6].z,frill?.05:.034,frill?.06:.04,frill?.05:.034)
    }
    batch(cap);batch(tendrils);return {o,tendrils}
  })
  const blade=make(scene,crescent(),'#fcffd1',0,0,2,1,1,1,false)
  const shield=ring(scene,'#ff9298',1.16,.045)
  const call=ring(scene,accent,1,.033)
  const bubbles=new T.BufferGeometry(),dots=new Float32Array(210)
  bubbles.setAttribute('position',new T.BufferAttribute(dots,3))
  const points=new T.Points(bubbles,rounded(new T.PointsMaterial({color:'#d8fff8',size:4.2,transparent:true,opacity:.6})))
  points.frustumCulled=false;scene.add(points)
  const burst=group(scene)
  for(let i=0;i<11;i++)ell(burst,gold,Math.cos(i*6.28/11),Math.sin(i*6.28/11),0,.055,.055,.055,false)
  batch(burst)
  const set=drownedTemple({scene,T,c})
  return (s,t)=>{
    set.tick(t)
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
