// Bassline Express · Trois quais, trois instruments. Choisir la branche à l'aiguillage
// puis frapper A quand les deux cercles coïncident. Une erreur laisse revenir le signal.
// Tempo, distance entre deux coups et marge varient avec la difficulté. Le pilote choisit
// la voie proposée et frappe au temps fort, comme avec une croix directionnelle.
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v))
const ease=v=>{v=clamp(v);return v*v*(3-2*v)}
const names=['Basse','Clavier','Cuivres']
const inks=['#ff8270','#52ecce','#ffdc66']
const beat=s=>s.time*s.bpm/60
function pattern(seed){
  let x=seed
  return Array.from({length:12},()=>{
    x=(Math.imul(x,1664525)+1013904223)>>>0
    return (x>>>23)&1 ? 1 : -1
  })
}
export function create(c){
  const signs=pattern(c.seed), start=c.seed%3, step=signs[10]===1?1:2
  if(c.rules?.tracks)Array.from(c.rules.tracks,(v,i)=>{signs[i]=v==='U'?1:-1})
  return {status:'playing',time:0,stage:0,x:-2.6,y:-1.25,bpm:c.rules?.tempo??84+12*c.difficulty,
    band:0,hits:0,misses:0,chances:[0,8,5,3][c.difficulty],route:signs,order:c.rules?.instruments?Array.from(c.rules.instruments,Number):[start,(start+step)%3,(start+2*step)%3],
    lane:0,target:signs[0],origin:signs[0],moved:0,due:8,last:0,from:0,to:0,arrival:0,drive:0,late:0,
    failed:'',flash:0,previousA:false,previousB:false}
}
function interval(c){return 7-c.difficulty}
function margin(s,c){return (.38-.055*c.difficulty+(s.stage&&c.trait==='steady'?.08:0))*s.bpm/60}
function open(s,c,now){
  s.origin=s.target;s.moved=now
  s.due=Math.ceil(now+.00001)+interval(c)
  s.target=s.route[s.hits]
  s.lane=0
}
function pass(s,c,n){
  s.last=n;s.from=s.to;s.to=s.target;s.hits++
  s.late=0;s.failed='';s.flash=s.time+.65
  if(s.hits%3===0){s.arrival=n;s.due=0}
  else {s.due=Math.round(n)+interval(c);s.origin=s.target;s.moved=n;s.target=s.route[s.hits];s.lane=0}
}
// Un temps passé sans appuyer ne coûte rien. Après la première gare, le
// rattrapage doit avoir expiré avant de décompter une mauvaise voie.
function retry(s,c,n){
  s.late=0
  if(s.failed==='lane'&&--s.chances===0){s.status='lost';return}
  open(s,c,n)
}
export function step(s,u,c){
  if(s.status!=='playing')return
  s.time+=1/60
  const n=beat(s),a=!!u.a&&!s.previousA,b=!!u.b&&!s.previousB
  s.previousA=!!u.a;s.previousB=!!u.b
  const turn=Math.abs(u.y)>.3?u.y:u.x
  if(Math.abs(turn)>.3)s.lane=Math.sign(turn)
  const speed=s.arrival?1-ease((n-s.arrival)/2.5):1
  s.drive+=speed*s.bpm/3600
  s.y=-1.25+1.6*(s.from+(s.to-s.from)*ease((n-s.last)/1.8))
  if(s.arrival){
    if(n-s.arrival>=6)s.band|=1<<s.order[s.stage]
    if(n-s.arrival>=(s.stage===2?14:6)){
      s.stage++;s.arrival=0
      if(s.stage===3){s.status='won';return}
      s.last=n;s.from=s.to;s.to=0
      open(s,c,n)
    }
    return
  }
  if(s.late){
    if(s.lane===s.target&&b){pass(s,c,n);return}
    if(n>s.late)retry(s,c,n)
    return
  }
  const m=margin(s,c)
  if(a&&n<s.due-m){s.failed='early';s.flash=s.time+.75}
  else if(a&&Math.abs(n-s.due)<=m&&s.lane===s.target)pass(s,c,n)
  else if(n>s.due+m||a){
    s.misses++;s.failed=a&&n<=s.due+m&&s.lane!==s.target?'lane':'late';s.flash=s.time+1.25
    if(s.stage)s.late=n+(c.trait==='agile'?2.7:c.trait==='swift'?2.5:2)
    else retry(s,c,n)
  }
}
export function hud(s,c){
  const dir=s.target>0?'haut':'bas',rem=s.due-beat(s)
  let hint
  if(s.status==='lost')hint='Aiguillages manqués. Rejouer relance la mission.'
  else if(s.status==='won')hint='Groupe au complet. Le concert commence !'
  else if(s.arrival)hint=s.band===7?'Les trois voix jouent ensemble !':!s.stage?(c.companion||'Lou')+' rejoint le groupe !':names[s.order[s.stage]]+' en approche. Le train ralentit.'
  else if(s.late)hint='Rattrape le signal ! Vers le '+dir+' puis B.'
  else if(s.flash>s.time&&s.failed)hint=s.failed==='early'?'Trop tôt. Attends que les cercles se touchent.':s.failed==='lane'?'Mauvaise voie. Choisis le '+dir+'.':'Temps manqué. Nouvel essai au prochain signal.'
  else if(s.lane!==s.target)hint='Vers le '+dir+' pour choisir la voie éclairée.'
  else if(rem<=margin(s,c))hint='Maintenant ! Appuie sur A.'
  else hint='Appuie sur A quand les cercles se rejoignent.'
  return {hint,a:'Aiguiller',b:'Rattraper',stat:(s.band===7?3:s.stage)+'/3 · '+s.chances+(s.chances===1?' essai':' essais'),
    bonus:s.stage?(c.trait==='steady'?'Tempo plus souple et seconde chance':'Seconde chance avec B après un raté'):''}
}
export function solve(s,c){
  return {x:0,y:s.target,a:!s.arrival&&!s.late&&beat(s)>=s.due-.01,b:!!s.late}
}

export function view({scene,camera,THREE:T,hero,actor,c}){
  const PI=Math.PI,night='#241e4b',gold='#ffd97f',paper='#fff2d6',red='#df494a'
  camera.position.set(0,7,45);camera.lookAt(0,0,0)
  scene.background=new T.Color(c.sky)
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,14,10),wheel=new T.CylinderGeometry(1,1,1,20)
  const materials=new Map()
  function mat(color,bright=false){
    const key=color+bright
    if(!materials.has(key))materials.set(key,bright?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.72}))
    return materials.get(key)
  }
  function at(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
  function group(p,x=0,y=0,z=0){return at(p,new T.Group(),x,y,z)}
  function part(p,g,col,x,y,z,w,h,d,glow=false){
    const o=at(p,new T.Mesh(g,mat(col,glow)),x,y,z);o.scale.set(w,h,d);return o
  }
  const box=(p,...v)=>part(p,cube,...v)
  function disk(p,col,x,y,z,r,d,glow=false){
    const q=part(p,wheel,col,x,y,z,r,d,r,glow);q.rotation.x=PI/2;return q
  }
  function halo(p,col,x,y,z,r,d){
    return at(p,new T.Mesh(new T.TorusGeometry(r,d,8,56),mat(col,true)),x,y,z)
  }
  const back=new T.PlaneGeometry(46,27,1,2),colors=[]
  for(const col of [c.sky,'#d67098','#ffbd76']){
    const a=new T.Color(col);colors.push(a.r,a.g,a.b,a.r,a.g,a.b)
  }
  back.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  at(scene,new T.Mesh(back,new T.MeshBasicMaterial({vertexColors:true})),0,-5,-25)
  disk(scene,'#ffe7a7',7,.8,-17,3.55,.03,true)
  halo(scene,'#ffd7af',7,.8,-17,3.93,.028)
  const skyline=[]
  let seed=c.seed
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function district(z,tint,factor){
    const city=group(scene,0,-6,z),blocks=[]
    for(let i=0;i<20;i++){
      const x=-14+i*1.52,h=1.2+rnd()*6.1
      blocks.push([x,h/2,0,1.45,h,1,tint],[x,h+.14,0,.92,.28,.8,tint])
      if(i%4===0)blocks.push([x,h+.82,0,.07,1.64,.1,tint])
      for(let j=0;j<Math.floor(h*1.7);j++)for(let k=-1;k<=1;k++)if(rnd()>.49)
        blocks.push([x+k*.36,h-.38-j*.54,.53,.2,.29,.04,rnd()<.7?'#fec181':'#ff8b89'])
    }
    const mesh=new T.InstancedMesh(cube,mat('#ffffff',true),blocks.length*2),o=new T.Object3D()
    for(let i=0;i<blocks.length*2;i++){
      const [x,y,z,w,h,d,col]=blocks[i%blocks.length]
      o.position.set(x+(i>=blocks.length?30.4:0),y,z);o.scale.set(w,h,d);o.updateMatrix()
      mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(col))
    }
    city.add(mesh);skyline.push({city,factor})
  }
  district(-13,'#845184',.23);district(-8,'#413567',.58)
  const sleepers=group(scene),train=group(scene),wheels=[]
  for(let i=0;i<9;i++){
    box(sleepers,night,i*3.4-14,-6,-2,.54,4,.9)
    box(sleepers,'#54406a',i*3.4-14,-4.58,-2,3.5,.4,.9)
  }
  function rail(p,x,y,l,a,lit){
    const r=group(p,x,y,-.15);r.rotation.z=a
    box(r,night,0,-.45,0,l,.85,1.85)
    box(r,lit,0,-.07,.95,l,.14,.08,true)
    box(r,'#714a64',0,-.65,.95,l,.11,.08)
    return r
  }
  const base=rail(scene,-8,0,16,0,gold)
  const branches=[-1,1].map(n=>{
    const lead=rail(scene,2,0,4,0,night),line=rail(scene,9,-2.62+1.6*n,10,0,night)
    const lights=[lead.children[1],line.children[1]]
    const sign=group(scene,4,-1.34+1.6*n,1)
    disk(sign,night,0,0,0,.58,.14);const lamp=halo(sign,gold,0,0,.1,.52,.056)
    for(const k of [-1,1])box(sign,paper,k*.125,.05*n,.16,.41,.13,.06,true).rotation.z=-k*n*.78
    return {n,lead,line,lights,lamp}
  })
  const mast=group(scene,1.1,2.77,.4)
  box(mast,night,0,-2.26,-1.6,.19,4.52,.23)
  disk(mast,night,0,0,0,1.12,.28)
  const target=halo(mast,gold,0,0,.16,.96,.068),ring=halo(mast,c.accent,0,0,.16,.96,.055),arrow=group(mast,0,0,.25)
  for(const k of [-1,1])box(arrow,paper,k*.21,.12,0,.7,.21,.08,true).rotation.z=-k*.76
  box(arrow,paper,0,-.05,0,.2,.8,.08,true)
  const dots=Array.from({length:3},(_,i)=>disk(mast,gold,(i-1)*.52,-1.42,.1,.135,.1,true))
  for(let i=0;i<4;i++){
    const x=-2.6-i*2.52
    box(train,night,x,-.6,0,2.55,.41,1.66)
    box(train,i?red:c.accent,x,-.2,0,2.35,.72,1.51)
    box(train,gold,x,-.03,.82,2.34,.105,.1,true)
    for(const k of [-1,1]){
      const axle=group(train,x+k*.72,-.94,.76);wheels.push(axle)
      disk(axle,night,0,0,0,.47,.35);disk(axle,red,0,0,.19,.34,.05)
      box(axle,gold,0,0,.25,.58,.085,.04);disk(axle,paper,0,0,.29,.11,.04)
    }
  }
  box(train,night,-2.6,2.08,0,2.64,.22,1.8)
  box(train,gold,-2.6,1.93,0,2.57,.1,1.74)
  for(const k of [-1,1])box(train,red,-2.6+k*1.02,1,-.38,.14,2,.19)
  box(train,red,-.8,0,0,1.3,1.27,1.47)
  box(train,night,-.78,.98,0,.42,.8,.65)
  box(train,gold,-.78,1.38,0,.65,.16,.75)
  disk(train,gold,-.67,.02,.78,.28,.07,true)
  const steam=Array.from({length:7},()=>part(train,ball,paper,0,0,-.44,.2,.2,.2,true))
  const platform=group(scene)
  box(platform,night,0,-.27,-1,4.2,.54,1.6)
  box(platform,paper,0,-.03,-.15,4.2,.12,.08,true)
  for(const k of [-1,1])box(platform,night,k*1.72,1.18,-1.56,.14,2.5,.15)
  for(const k of [-1,1])box(platform,night,k*1.72,-.93,-.7,.22,1.08,.24)
  box(platform,red,0,2.42,-.8,4.3,.25,1.87)
  box(platform,gold,0,2.24,.15,4.32,.1,.13,true)
  const notes=inks.map(color=>{
    const g=group(scene)
    part(g,ball,color,0,0,0,.14,.1,.07,true).rotation.z=.34
    box(g,color,.12,.17,0,.047,.35,.05,true)
    box(g,color,.195,.309,0,.18,.07,.05,true).rotation.z=-.42
    return g
  })
  const players=inks.map((col,i)=>{
    const g=group(scene),p=actor(['cat','bird','fox'][i],col);g.add(p)
    p.rotation.y=-.3
    if(i===0){
      part(g,ball,red,.41,.59,.56,.38,.43,.13)
      box(g,gold,.67,1.02,.58,.11,1.12,.09).rotation.z=-.49
    }else if(i===1){
      box(g,night,0,.74,.56,1.25,.44,.28)
      for(let j=-3;j<=3;j++)box(g,paper,j*.162,.7,.72,.125,.25,.03)
    }else{
      part(g,new T.CylinderGeometry(.13,.41,.88,14),gold,.52,1.12,.56,1,1,1).rotation.z=PI*.5
      box(g,gold,.4,.94,.55,.44,.12,.13)
    }
    return g
  })
  hero.rotation.y=.72
  return (s,t)=>{
    const n=beat(s),v=clamp((n-s.arrival-2.4)/3.6),ride=s.arrival?ease(v):0
    for(const {city,factor} of skyline)city.position.x=-(s.drive*factor%30.4)
    sleepers.position.x=-(s.drive*3.4%3.4)
    train.position.y=s.y;base.position.y=s.y-1.37
    hero.position.set(s.x,s.y+.17+.05*Math.sin(n*2*PI),.12)
    hero.userData.pose='stand';hero.userData.speed=0
    for(const a of wheels)a.rotation.z=-s.drive*7
    for(let i=0;i<steam.length;i++){
      const f=(t*.72+i/steam.length)%1
      steam[i].position.set(-.8-f*3.9,1.58+2*f+.15*Math.sin(t*5+i),-.46)
      steam[i].scale.setScalar(.06+.36*Math.sin(PI*f))
    }
    for(const {n:dir,lead,line,lights,lamp} of branches){
      const dy=line.position.y-base.position.y
      lead.position.y=base.position.y+dy*.5;lead.rotation.z=Math.atan2(dy,4)
      lead.scale.x=Math.hypot(4,dy)/4
      for(const q of lights)q.material=mat(s.target===dir?gold:'#8b7097',true)
      lamp.material=mat(s.lane===dir?'#77ffce':'#b589ae',true)
    }
    mast.visible=!s.arrival&&s.stage<3
    arrow.rotation.z=s.target<0?PI:0
    target.material=mat(s.lane===s.target?'#77ffce':gold,true)
    ring.material=mat(s.late?'#ff7552':c.accent,true)
    ring.scale.setScalar(1+clamp((s.due-n-margin(s,c))/3)*.84)
    for(let i=0;i<3;i++)dots[i].material=mat(s.hits%3>i?gold:night,true)
    const py=-.79+1.6*(s.origin+(s.target-s.origin)*ease((n-s.moved)/1.44))
    platform.visible=s.stage<3
    platform.position.set(8.43-(s.arrival?2.45*ease((n-s.arrival)/2.4):0),py,2.4)
    for(let i=0;i<3;i++){
      const p=players[s.order[i]],on=i<s.stage,f=on?1:ride
      const x=-5.12-i*2.52,run=2.06/(platform.position.x-x)
      const leap=Math.sin(clamp((f-run)/(1-run))*PI)
      p.visible=i<=s.stage
      p.position.set(platform.position.x*(1-f)+x*f,py*(1-f)+(s.y+.16)*f+leap*2.79+.05*Math.cos(2*PI*n),2.24-f*2.12)
      p.rotation.y=-.32+.91*f
      const note=notes[s.order[i]],phase=(n*.5+i*.33)%1
      note.visible=!!(s.band&(1<<s.order[i]))
      note.position.set(x+.38*Math.sin(phase*PI*2),s.y+2.35+phase*1.83,.42)
      note.scale.setScalar(Math.sin(phase*PI)*1.48)
    }
  }
}
