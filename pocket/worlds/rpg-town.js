import {animate} from './actor.js'

// The camera looks down on the XZ plane. Y in the story is projected height.
export function view({scene,camera,THREE:T,hero,actor,c}){
  const pitch=.636, fall=Math.sin(pitch), up=Math.cos(pitch), Z=y=>-y/fall
  camera.position.set(0,45*fall,45*up)
  camera.lookAt(0,0,0)
  const {biome,friends,rival}=c.saga
  const port=biome==='harbor', snow=biome==='summit', woods=!port&&!snow
  let seed=c.seed>>>0
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pi=Math.PI, TAU=2*pi, S=[-1,1]
  const ink=0x253858, dark=0x183249, wood=0x955134, oak=0xd98b50, gold=0xffbb39,
    red=0xe44938, ivory=0xffe6ad, cream=0xfff0cc, ice=0xe4f6ff, lamp=0xffca4e,
    roof=snow?0x46628a:port?0x257788:0xb64644, accent=c.accent,
    grass=snow?0xc2e3f1:port?0x73be8c:0x82c74e, pine=snow?0x31647d:0x167965,
    sand=snow?0xd4e9ef:port?0xe2bb83:0xefbc73, path=snow?0xabc8df:port?0xf0cd91:0xf8d78e
  const material=new T.MeshStandardMaterial({roughness:.92,flatShading:true})
  const basic=new T.MeshBasicMaterial()
  const shapes={
    box:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(.5),
    cone:new T.CylinderGeometry(.025,.5,1,8),disc:new T.CylinderGeometry(.5,.5,1,20),
    taper:new T.CylinderGeometry(.34,.5,1,12), gem:new T.OctahedronGeometry(.5),
    hoop:new T.TorusGeometry(.465,.035,5,32)
  }
  const batches=new Map(),tmp=new T.Object3D(),tint=new T.Color()
  function draw(shape,color,x,y,z,w,h,d,ry=0,rz=0,rx=0,lit=true){
    const id=shape+(lit?'':'Light')
    if(!batches.has(id))batches.set(id,{geo:shapes[shape],mat:lit?material:basic,items:[]})
    tmp.position.set(x,y,z)
    tmp.scale.set(w,h,d)
    tmp.rotation.set(rx,ry,rz,'YXZ')
    tmp.updateMatrix()
    batches.get(id).items.push([tmp.matrix.clone(),tint.set(color).clone()])
  }
  const box=draw.bind(null,'box'),disc=draw.bind(null,'disc'),stone=draw.bind(null,'stone'),
    cone=draw.bind(null,'cone'),taper=draw.bind(null,'taper')
  function flush(parent=scene){
    for(const {geo,mat,items} of batches.values()){
      const mesh=new T.InstancedMesh(geo,mat,items.length)
      items.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,col)})
      parent.add(mesh)
    }
    batches.clear()
  }
  function group(parent=scene,x=0,y=0,z=0){
    const g=new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    return g
  }
  const drops=[]
  function shade(x,z,w,d=w*.74){
    drops.push([x+w*.163,z+.281,w*1.27,d*1.29])
  }
  // Beyond the island, distant peaks and horizontal ribbons of light.
  const water=new T.Color(port?0x1694b6:snow?0x548db3:0x1d927b).lerp(new T.Color(c.sky),.18)
  box(water,0,-.8,0,58,.28,56)
  for(let i=0;i<32;i++){
    const x=rand()*32-16, z=-12-rand()*3, h=1+rand()*4
    cone(new T.Color(c.sky).lerp(new T.Color(snow?0x6a89ad:0x4c958c),rand()*.63),x,h*.5-2,z,7,h,4)
  }
  for(let i=0;i<175;i++){
    const x=rand()*27-13.5,z=(rand()>.51?-1:1)*(6+rand()*9)
    box(i%5?0x7ad6cd:ice,x,-.646,z,.16+rand()*1.14,.017,.024+rand()*.071)
  }
  // Turf, a stone retaining wall, the square and its intersecting paths.
  box(ink,0,-.658,0,26,1,14.4)
  box(grass,0,-.204,0,26,.388,14.48)
  for(let i=-13;i<=13;i++){
    const z=7.21+rand()*.23
    box(i%2?0x687088:0x535f77,i,-.523,z,1.016,.86,.54)
    box(grass,i,-.104,z,1.015,.181,.64)
    stone(i%2?0x466281:0x507987,i+.34,-.661,z+.278,1.24,.71,.83)
  }
  for(let i=-12;i<=12;i++){
    const a=2.28+.18*Math.cos(i*.83)
    box(sand,i,-.027,0,1.01,.058,a*2)
    for(const s of S) disc(sand,i,.001,s*(a-.04),1.04,.012,.31+rand()*.39)
  }
  for(const x of [-6.9,.13,7.36]) box(sand,x,-.019,0,2.38,.054,14.5)
  disc(sand,0,.009,0,10.6,.01,8.48)
  disc(path,0,.017,0,9.86,.009,7.91)
  for(let i=0;i<46;i++){
    const a=i/46*TAU
    box(i%2?ivory:sand,5.08*Math.sin(a),.024,4.07*Math.cos(a),.534,.022,.253,a)
  }
  for(let i=0;i<8;i++){
    const a=i*pi/4
    box(sand,Math.sin(a)*1.12,.025,Math.cos(a)*1.12,.115,.011,i%2?1.18:1.75,a)
  }
  disc(sand,0,.028,0,1.68,.012,1.68)
  disc(path,0,.037,0,1.37,.012,1.37)
  for(let i=0;i<420;i++){
    const x=rand()*24-12,z=rand()*13.8-6.9
    if(Math.hypot(x,z)<2.57) continue
    const road=Math.abs(z)<2.2||Math.hypot(x*.8,z)<3.8||[-6.9,.13,7.36].some(k=>Math.abs(k-x)<1.07)
    if(road) box(i%3?path:ivory,x,.029,z,.196+rand()*.474,.017,.1+rand()*.16,rand()*.18)
    else{
      const leaf=snow?ice:i%2?0xadd863:pine
      for(const s of S) box(leaf,x+.046*s,.041,z,.039,.096+rand()*.083,.048,0,-s*.44)
      if(!snow&&i%4===0) stone(i%8===0?cream:gold,x,.114,z,.154,.139,.163)
    }
  }

  function tree(x,z,h){
    shade(x,z,h*.69)
    taper(wood,x,.27*h,z,.152*h,.61*h,.159*h)
    if(woods){
      const base=rand()>.5?0xf47953:0x52ac54
      for(const s of [-1,0,1]){
        const w=h*(s?.461:.602),y=h*(s?.61:.82)
        stone(base,x+s*h*.201,y,z,w,w*.98,w,rand())
        stone(s===0?0xffbe5b:0xa8d746,x+h*s*.22,y+.121*h,z+.03,w*.78,w*.63,w*.79)
      }
    }else{
      for(let i=0;i<3;i++){
        const w=(.6-.102*i)*h
        cone(i===0?pine:snow?0x468c99:0x3da77b,x,h*(.416+i*.182),z,w,.443*h,w)
        if(snow) cone(ice,x,h*(.48+i*.182),z,w*.86,.367*h,w*.859)
      }
    }
  }
  function shrub(x,z,h){
    shade(x,z,h*1.63)
    for(const s of [-1,0,1])stone(snow?ice:s?pine:0x53ac5d,x+s*.387*h,h*.326,z,h,h*(s?.79:1.2),h,rand())
    if(!snow) for(const s of S) stone(s>0?red:ivory,x+s*h*.259,h*.75,z+.19,.207,.19,.207)
  }
  for(const s of S){
    for(let i=0;i<9;i++){
      const z=6.7-i*1.66
      tree(s*(11.12+rand()*.95),z,1.68+rand()*(z< -3?1.26:2.49))
      shrub(s*(10.23+rand()*.45),z+.66,.74+rand()*.53)
    }
    for(let i=0;i<5;i++) shrub(s*(2.45+i*.79),6.79,.537+rand()*.546)
  }
  for(const x of [-10.36,-6.27,-3.18,-1.03,3.54,7.88,11.02]){
    disc(grass,x,-.335,-8.92,2.351,.671,2.45)
    tree(x,-8.92,1.49+rand()*1.54)
  }

  function house(x,z,k,color){
    shade(x,z,3.8*k,3*k)
    function b(c,u,v,w,l,h,d,a=0){box(c,x+u*k,v*k,z+w*k,l*k,h*k,d*k,0,a)}
    b(wood,0,.22,0,2.91,.4,2.21)
    b(snow?oak:cream,0,1.283,0,2.86,2,2.16)
    b(color,0,2.326,0,1.97,1.969,2.12,pi/4)
    for(const s of S){
      b(color,s*.835,2.825,0,2.31,.246,2.84,-s*.683)
      if(snow)b(ice,s*.85,2.979,0,2.353,.22,2.9,-s*.683)
      b(wood,s*.842,2.793,1.413,2.314,.177,.146,-s*.683)
      b(wood,s*1.327,1.24,1.084,.154,2.071,.11)
      b(ink,s*.898,1.343,1.114,.587,.782,.092)
      b(lamp,s*.898,1.346,1.175,.451,.613,.062)
      b(wood,s*.898,1.348,1.215,.049,.72,.041)
      b(wood,s*.898,1.289,1.221,.508,.054,.044)
      b(oak,s*.897,.91,1.203,.741,.121,.281)
      for(let j=0;j<4;j++) b(snow?ice:color,s*.842,2.914,1.079-j*.709,2.367,.184,.076,-s*.683)
    }
    b(ink,0,.931,1.109,.793,1.766,.132)
    b(color,0,.931,1.198,.647,1.613,.061)
    b(gold,.217,.881,1.258,.106,.106,.087)
    b(wood,0,2.123,1.165,2.972,.177,.221)
    b(snow?ivory:red,-.842,3.175,-.44,.423,1.505,.515)
    b(ink,-.842,3.948,-.44,.524,.179,.618)
    b(oak,0,.13,1.341,1.162,.258,.634)
    disc(ink,x,2.665*k,z+1.12*k,.539*k,.091*k,.539*k,0,0,pi/2)
    disc(lamp,x,2.665*k,z+1.19*k,.389*k,.061*k,.389*k,0,0,pi/2)
  }
  house(-8.14,-7.014,.953,red)
  house(-4.75,-7.059,.764,roof)
  house(2.033,-7.063,.779,woods?0x388776:red)
  house(9.475,-7.092,.762,roof)

  // The waterfront and an animated landmark on the right.
  const lx=5.63,lz=-6.099
  shade(lx,lz,3.98,2.539)
  disc(ink,lx,.173,lz,3.169,.349,2.387)
  taper(ivory,lx,1.477,lz,2.41,2.583,2.123)
  box(wood,lx,.826,lz+.994,.77,1.162,.19)
  box(ink,lx,1.418,lz+.992,1.113,.154,.44)
  for(const s of S){
    box(ink,lx+s*.703,1.215,lz+.758,.381,.564,.153,s*.551)
    box(lamp,lx+s*.724,1.215,lz+.819,.254,.433,.088,s*.551)
  }
  if(port){
    taper(red,lx,1.923,lz,2.063,.639,1.826)
    disc(ink,lx,2.811,lz,2.504,.239,2.413)
    disc(lamp,lx,3.254,lz,1.38,.784,1.349)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      box(ink,lx+.714*Math.sin(a),3.254,lz+.714*Math.cos(a),.101,.784,.094)
    }
    cone(red,lx,3.929,lz,2.193,.805,2.19)
  }else if(woods){
    cone(red,lx,3.103,lz,2.921,1.291,2.793)
    disc(wood,lx,2.551,lz,2.767,.207,2.721)
  }else{
    disc(ink,lx,2.451,lz,2.895,.391,2.693)
    stone(roof,lx,2.614,lz,2.61,2.793,2.483)
    for(const s of S)box(ice,lx+s*.327,3.33,lz+.77,.17,1.391,.339,0,0,-.489)
    disc(oak,lx+.775,3.554,lz+.557,.784,2.189,.784,0,-1.099)
    disc(ink,lx+1.702,4.027,lz+.557,.963,.302,.963,0,-1.099)
    disc(0x7ef5e0,lx+1.864,4.108,lz+.557,.721,.052,.721,0,-1.099)
  }
  for(const x of (port?[-6.9,.12,7.36]:[.12])){
    box(wood,x,-.16,9.73,2.36,.349,5.63)
    for(let j=0;j<12;j++)box(j%3?oak:0xc57948,x,.017,7.243+j*.443,2.329,.078,.422)
    for(const s of S)for(const z of [7.4,9.77,12.075]){
      disc(wood,x+s*1.092,.041,z,.309,1.549,.303)
      disc(ivory,x+s*1.092,.697,z,.334,.136,.346)
    }
  }
  for(const s of S)for(const i of [0,1,2]){
    const x=s*(2.14+i*1.57),z=6.299
    box(wood,x,.37,z,.151,.748,.153)
    if(i<2)for(const h of [.223,.513]) box(oak,x+s*.788,h,z,1.58,.108,.103)
  }
  function lamppost(x,z){
    shade(x,z,.77)
    disc(ink,x,.74,z,.132,1.48,.132)
    disc(ink,x,.149,z,.312,.299,.318)
    disc(gold,x,1.421,z,.315,.113,.315)
    box(lamp,x,1.724,z,.352,.543,.357)
    cone(ink,x,2.164,z,.703,.369,.673)
    for(const s of S) box(ink,x+.172*s,1.734,z+.173,.044,.567,.044)
  }
  for(const x of [-9.79,-3.063,3.448,9.71])lamppost(x,-5.918)
  for(const x of [-9.78,9.78])lamppost(x,5.891)
  for(let i=0;i<3;i++){
    const x=-2.56+i*1.27
    for(const s of S) box(wood,x+s*.387,.461,-6.483,.098,.913,.099)
    box(oak,x,.603,-6.381,1.196,.571,.768)
    for(let j=0;j<5;j++) box(j%2?cream:accent,x+(j-2)*.253,1.208,-6.383,.254,.105,1.041,0,0,.127)
  }
  flush()
  const shadeMat=new T.MeshBasicMaterial({color:0x152338,transparent:true,opacity:.2,depthWrite:false})
  const shadows=new T.InstancedMesh(shapes.disc,shadeMat,drops.length)
  drops.forEach(([x,z,w,d],i)=>{
    tmp.rotation.set(0,-.385,0)
    tmp.position.set(x,.05,z)
    tmp.scale.set(w,.005,d)
    tmp.updateMatrix()
    shadows.setMatrixAt(i,tmp.matrix)
  })
  scene.add(shadows)
  const rotor=group(scene,lx,woods?2.387:3.202,lz+(woods?1.39:0))
  if(woods){
    for(let j=0;j<4;j++){
      const a=j*pi/2
      box(wood,-Math.sin(a),Math.cos(a),0,.136,2.224,.134,0,a)
      box(ivory,-1.36*Math.sin(a)+.255*Math.cos(a),1.36*Math.cos(a)+.255*Math.sin(a),-.064,.48,1.278,.062,0,a)
      box(accent,-1.874*Math.sin(a)+.21*Math.cos(a),1.874*Math.cos(a)+.21*Math.sin(a),.002,.383,.166,.071,0,a)
    }
    disc(gold,0,0,.126,.467,.252,.458,0,0,pi/2)
  }else if(port){
    box(cream,0,0,.715,.485,.391,.089,0,0,0,false)
    box(cream,0,0,-.715,.485,.391,.089,0,0,0,false)
  }else{
    draw('hoop',gold,0,.47,0,3.39,3.39,1.091,0,.163,1.264)
    stone(cream,1.55,.47,0,.286,.286,.286)
  }
  flush(rotor)
  const upgrades=[]
  for(let j=1;j<=3;j++){
    const g=group()
    const xa=[0,-9.715,-3.076,3.45][j],xb=[0,-3.076,3.45,9.711][j]
    for(let i=0;i<13;i++){
      const t=i/12, x=xa+(xb-xa)*t, h=2.171-.618*Math.sin(t*pi)
      box(ink,x,h,-5.91,.558,.034,.037,0,-.295*Math.cos(t*pi))
      if(i&&i<12) cone([red,accent,ivory,gold][i%4],x,h-.243,-5.91,.394,.523,.145,0,pi)
    }
    flush(g)
    upgrades.push(g)
  }
  const boat=group(scene,4,-.562,9.64)
  if(port){
    taper(red,0,0,0,2.966,.643,1.319,0,pi)
    disc(wood,0,.328,0,2.884,.091,1.284)
    box(ink,0,1.239,0,.071,2.341,.069)
    for(const s of S) for(let j=0;j<13;j++){
      const w=(13-j)*(s<0?.069:.049)
      box(s<0?cream:accent,s*(w*.5+.059),.562+j*.131,0,w,.134,.064)
    }
  }else{
    for(let i=0;i<17;i++){
      const x=(i%2?1:-1)*(2.35+rand()*9.52)-4,z=rand()*3-1.6
      if(snow)disc(ice,x,-.108,z,1.779,.236,1.141)
      else{
        disc(pine,x,-.068,z,1.124,.045,.993)
        for(const s of S)stone(0xff91aa,x+s*.089,.013,z,.21,.286,.269)
      }
    }
  }
  flush(boat)
  const flock=[]
  for(let i=0;i<3;i++){
    const gull=group()
    for(const s of S) box(cream,s*.174,0,0,.399,.078,.109,0,s*.394)
    flush(gull)
    flock.push(gull)
  }

  function mesh(parent,geo,mat,x,y,z,w,h,d){
    const obj=new T.Mesh(geo,mat)
    obj.position.set(x,y,z);obj.scale.set(w,h,d)
    parent.add(obj)
    return obj
  }
  const glow=new T.MeshBasicMaterial({color:accent})
  const hot=new T.MeshBasicMaterial({color:0xfff1a4})
  const alert=new T.MeshStandardMaterial({color:0xff543e,flatShading:true,emissive:0x8e190b})
  const ally=new T.MeshStandardMaterial({color:accent,flatShading:true,emissive:new T.Color(accent).multiplyScalar(.41)})
  const shadow=new T.MeshBasicMaterial({color:0x152338,transparent:true,opacity:.32,depthWrite:false})
  function ground(){
    return mesh(scene,shapes.disc,shadow,0,.061,0,1.228,.008,.757)
  }
  // Story props are driven by the two answers, never by the stage or the
  // amount of trust earned later. The first reveal waits for the dialogue to
  // close; reinstating a save restores the settled state without a second launch.
  const clamp=x=>Math.max(0,Math.min(1,x))
  const ease=x=>{const f=clamp(x);return f*f*(3-2*f)}
  const branch=[0,1].map(i=>({choice:friends[i].helpButton==='B'?1:0,since:null}))
  const initial=[false,false]
  function response(s,t,i){
    const b=branch[i],on=s.answers?.[i]===b.choice
    if(!on)b.since=null
    else if(!initial[i])b.since=t-8
    else if(b.since===null&&s.mode==='walk')b.since=t
    initial[i]=true
    return b.since===null?0:ease((t-b.since)/1.44)
  }
  // Lit windows and lamplight projected onto the path. The lamp halos face
  // the camera, so their visible radii stay stable through the orthographic view.
  const panel=new T.PlaneGeometry(2,2)
  function bloom(x,y,z,color,w,h,intensity,flat=false){
    const mat=new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      uniforms:{tone:{value:new T.Color(color)},opacity:{value:intensity}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform vec3 tone;uniform float opacity;void main(){float a=1.-smoothstep(0.,1.,length(v-.5)*2.);gl_FragColor=vec4(tone,a*a*opacity);}'
    })
    const plane=mesh(scene,panel,mat,x,y,z,w,h,1)
    plane.rotation.x=flat?-pi/2:-pitch
    return plane
  }
  for(const [x,z] of [[-9.79,-5.918],[-3.063,-5.918],[3.448,-5.918],[9.71,-5.918],[-9.78,5.891],[9.78,5.891]]){
    bloom(x,1.813,z+.27,0xffcb69,1.02,1.13,.53)
    bloom(x,.079,z,0xffdb78,1.89,1.77,.27,true)
  }
  const scatter=new T.InstancedMesh(shapes.gem,basic,28)
  const sparks=[]
  for(let i=0;i<scatter.count;i++){
    sparks.push([rand()*24-12,rand()*12-6,rand()*TAU])
    scatter.setColorAt(i,tint.set(snow?ice:port?cream:i%3?0xffbe53:0xff8151))
  }
  scatter.frustumCulled=false;scene.add(scatter)
  const neighbors=[]
  for(const [i,x] of [-3.61,3.54].entries()){
    const b=group(),z=i?-.56:.57,bird=group(b)
    const coat=snow?0x405479:port?ivory:i?red:0xffb521
    stone(coat,0,.26,0,.51,.39,.39)
    stone(coat,.167,.41,0,.33,.31,.33)
    stone(ink,.233,.445,.137,.064,.071,.061)
    stone(gold,.357,.367,0,.225,.089,.111)
    for(const dir of S){
      stone(ink,-.22,.31,dir*.061,.26,.092,.13,0,-.34)
      box(oak,dir*.091,.081,.013,.043,.157,.046)
    }
    flush(bird)
    const wings=group(b)
    for(const dir of S)stone(ink,-.053,.29,dir*.177,.336,.13,.142)
    flush(wings)
    neighbors.push({b,x,z,wings})
  }
  function life(s,t,dt){
    const slow=1-Math.exp(-7*Math.min(dt||1/60,.14))
    for(const {b,x,z,wings} of neighbors){
      const dx=x-s.x,dz=z-Z(s.y),avoid=clamp((2.44-Math.hypot(dx,dz))/.99)
      const n=b.userData
      n.away=(n.away||0)+(avoid-(n.away||0))*slow
      const dir=x<0?-1:1,flap=n.away
      b.position.set(x+dir*1.41*flap,.069+flap*(1.12+.071*Math.sin(t*16)),z-.91*flap)
      b.rotation.y=dir>0?pi:0
      b.rotation.z=Math.sin(t*2.7+dir)*.074
      wings.rotation.x=flap*.83*Math.sin(t*18)
    }
    sparks.forEach(([x,z,a],i)=>{
      const q=(t*(snow?.21:.137)+a)%1,r=snow?.071:port?.056:.096
      const far=port?8.21+Math.abs(z)*.44:z
      tmp.position.set(x+.38*Math.cos(a+t),port?-.618:.31+3.84*(1-q),far)
      tmp.rotation.set(t+a,i,port?pi/2:t+a)
      tmp.scale.set(r*(port?.33:1),r*(port?4.6:1.55),r*.62).multiplyScalar(Math.sin(pi*q))
      tmp.updateMatrix();scatter.setMatrixAt(i,tmp.matrix)
    })
    scatter.instanceMatrix.needsUpdate=true
  }
  // A foreground prop must not swallow a player walking behind it. Give only
  // those meshes a local material; shared village instances stay opaque.
  function clearance(objects,x,radius){
    const materials=[]
    for(const obj of objects)obj.traverse(o=>{
      if(!o.isMesh)return
      const m=o.material.clone()
      o.material=m
      materials.push(m)
    })
    return s=>{
      const a=1-.78*ease((radius-Math.abs(x-s.x))/.73)*ease((-s.y-1.11)/.74)
      for(const m of materials){
        m.opacity=a
        m.transparent=a<1
        m.depthWrite=a===1
      }
      return a
    }
  }
  function harborDetails(){
    const launch=group()
    taper(ink,0,0,0,2.38,.55,1.06,0,pi)
    disc(red,0,.25,0,2.42,.155,1.09)
    disc(oak,0,.33,0,2.11,.102,.89)
    for(const d of S){
      box(wood,d*.44,.41,0,.21,.091,.99)
      draw('hoop',ivory,d*.51,.221,.505,.53,.53,1.58)
      box(gold,d*.51,.226,.529,.081,.48,.093)
    }
    box(ink,-.79,.75,0,.061,1.02,.054)
    box(red,-.99,1.073,.003,.411,.254,.05)
    flush(launch)
    const wake=group(launch)
    for(const d of S)for(let k=0;k<4;k++)box(ice,-1.13-k*.246,.033,d*(.29+k*.079),.29,.033,.059,-d*.29,0,0,false)
    flush(wake)
    const whales=[0,1].map(i=>{
      const g=group(),color=i?0x6982a1:0x354977
      stone(color,0,.044,0,1.84,.96,1.11)
      stone(0x9bd5ed,-.13,-.085,.14,1.67,.66,1)
      stone(ink,-.498,.239,.405,.159,.165,.14)
      stone(ice,-.515,.273,.462,.056,.059,.055)
      stone(color,.77,.145,0,.81,.41,.42,0,.23)
      for(const d of S)stone(color,1.02,.36,d*.188,.39,.165,.53,d*.45,.67)
      flush(g)
      const spray=group(g,-.21,.42,0)
      for(let j=0;j<6;j++)for(const d of S){
        const q=j/6
        stone(ice,d*.44*q*q,2.38*q*(1.34-q),.04*d,.102,.164,.108)
      }
      flush(spray)
      return {g,spray}
    })
    const lampGlow=bloom(lx,3.62,lz+.71,0xffda73,1.99,1.68,.64)
    return (a,b,t)=>{
      launch.position.set(-5.09+a*2.12+.077*Math.sin(t*1.1),-.528+.069*Math.sin(t*2),8.35+a*.71)
      launch.rotation.y=-.09-.13*Math.sin(t*.92)
      launch.rotation.z=.049*Math.sin(t*2);wake.visible=a>0&&a<1
      whales.forEach(({g,spray},i)=>{
        const lift=.12*Math.sin(t*1.74+i*.71)
        g.visible=b>.02;g.position.set(i?11.04:9.51,-1.71+b*1.22+lift,8.37+i*.53)
        g.scale.setScalar(i?.614:1.02)
        const q=((t+i*.63)%2.87)/2.87
        spray.scale.setScalar(.41+.78*Math.sin(pi*q))
        spray.rotation.z=.12*Math.sin(t+i)
      })
      lampGlow.material.uniforms.opacity.value=.48+.31*Math.cos(t*1.686)
    }
  }
  function groveDetails(){
    const cx=-4.15,cz=4.44,hearth=group(),pots=group()
    for(const d of S)disc(wood,cx,.202,cz, .269,1.69,.258,d*.66,pi/2)
    for(let i=0;i<11;i++)stone(0x736962,cx+.9*Math.cos(i*.571),.19,cz+.72*Math.sin(i*.571),.42,.356,.41)
    taper(ink,cx,.833,cz,1.64,.736,1.43,0,pi)
    disc(wood,cx,1.23,cz,1.688,.092,1.5)
    disc(0xd19c69,cx,1.281,cz,1.534,.076,1.33)
    for(const d of S)draw('hoop',ink,cx+d*.85,1.04,cz,.5,.5,.89)
    flush(hearth)
    for(let i=0;i<4;i++){
      const x=7.89+i*.52
      taper(0xb55235,x,.24,4.6,.587,.471,.591,0,pi)
      disc(wood,x,.475,4.6,.538,.078,.544)
    }
    flush(pots)
    const flames=group(scene,cx,.31,cz+.59)
    for(let j=-2;j<=2;j++)cone(j%2?red:gold,.257*j,0,0,.47,.86-.135*Math.abs(j),.42,0,.18*j,0,false)
    flush(flames)
    const fire=bloom(cx,.53,cz+1.18,0xff9031,2.03,1.66,.94)
    const smoke=[]
    for(let i=0;i<7;i++){
      const mat=new T.MeshBasicMaterial({color:cream,transparent:true,opacity:.43,depthWrite:false})
      smoke.push(mesh(scene,shapes.stone,mat,cx,1.21,cz,.22,.21,.21))
    }
    const garden=group(scene,8.69,.516,4.6)
    for(let i=0;i<4;i++){
      const x=i*.52-.8,h=i%2?.91:.62
      disc(pine,x,h*.5,0,.079,h,.071)
      for(let d of S)stone(d>0?0x9dda39:0x378942,x+d*.141,h-.28+.102*d,0,.47,.184,.314,0,d*.63)
      stone(i%2?gold:red,x,h,0,.321,.31,.342)
    }
    flush(garden)
    const embers=clearance([hearth,flames],cx,1.86),plants=clearance([pots,garden],8.69,1.85)
    return (a,b,t,s)=>{
      const visibility=embers(s);plants(s)
      flames.visible=fire.visible=a>.001;flames.scale.y=a*(1+.19*Math.sin(t*14))
      fire.material.uniforms.opacity.value=visibility*a*(.76+.08*Math.sin(t*11))
      smoke.forEach((v,i)=>{
        const q=(t*.47+i/7)%1
        v.visible=a>.01;v.position.set(cx+.63*q+.11*Math.cos(i+t*2),1.31+1.96*q,cz)
        v.material.opacity=visibility*a*.68*(1-q)
        v.scale.setScalar(.19+.52*q)
      })
      garden.visible=b>.001;garden.scale.y=b;garden.rotation.z=.036*Math.cos(t*3)
    }
  }
  function summitDetails(){
    const plane=group(scene,-4.01,.57,4.48),prop=group(plane,1.444,0,0),frost=group(plane)
    stone(red,0,0,0,3.03,.86,.784);stone(ink,.2,.39,0,1.06,.617,.634)
    stone(0x7ae1f0,.28,.447,.041,.874,.568,.661)
    box(red,-1.13,.226,0,.551,.73,.147,0,-.38)
    box(cream,-1.13,.358,0,.533,.104,.158,0,-.38)
    box(red,-1.14,.176,0,.71,.13,1.47)
    box(gold,.156,.025,0,.89,.152,3.11)
    for(const d of S){
      box(ink,.58,-.332,d*.32,.076,.571,.081)
      disc(ink,.58,-.461,d*.32,.32,.14,.32,0,0,pi/2)
      box(red,.151,.04,d*1.38,.886,.161,.163)
    }
    flush(plane)
    disc(ink,0,0,0,.231,.251,.231,0,pi/2)
    box(ink,0,0,0,.136,1.62,.109)
    flush(prop)
    for(let i=-2;i<=2;i++)stone(ice,.103,.16,i*.578,.99,.42,.71)
    stone(ice,.26,.59,0,1.12,.34,.92)
    flush(frost)
    const shade=ground();shade.position.set(-4,.076,4.51);shade.scale.x=2.6
    const pole=group(scene,8.52,.04,4.89)
    disc(wood,0,.76,0,.107,1.53,.1)
    draw('hoop',gold,0,1.49,0,.348,.348,.84)
    flush(pole)
    const kite=group(pole),thread=group(pole)
    const facets=new T.BufferGeometry(),vertices=[],colors=[]
    for(const d of S)for(const h of S){
      vertices.push(0,.07,.155,d*.87,.07,0,0,h>0?.81:-.94,0)
      const tone=new T.Color(h>0?d>0?gold:0xff9a34:d>0?0xfd5736:0xd43a3e)
      for(let j=0;j<3;j++)colors.push(tone.r,tone.g,tone.b)
    }
    facets.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    facets.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh(kite,facets,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),0,0,0,1,1,1)
    box(ivory,0,0,.181,.042,1.82,.051)
    box(ivory,0,.071,.181,1.78,.047,.051)
    for(let j=0;j<3;j++)box(j%2?gold:red,-.079*j,-.97-j*.193,.052,.245,.097,.083,0,.14*j)
    flush(kite)
    box(cream,0,.5,0,.042,1,.038);flush(thread)
    const flight=clearance([plane],-4.1,2.13),rigging=clearance([pole],9.29,1.27)
    return (a,b,t,s)=>{
      flight(s);rigging(s)
      plane.position.y=.69+a*(.23+.065*Math.sin(t*4));plane.position.x=-4.1+.36*a*Math.sin(t)
      plane.rotation.y=-.23+.045*Math.sin(t*.91);plane.rotation.z=.09+a*.071*Math.sin(t*3.1)
      shade.position.x=plane.position.x
      frost.visible=a<1;frost.scale.setScalar(Math.max(.01,1-a))
      prop.rotation.x=t*(.39+a*21)
      const x=1.061+.24*Math.sin(t*1.31),y=1.61+b*(1.97+.19*Math.sin(t*2.78))
      kite.position.set(x,y,0);kite.rotation.z=.29*Math.sin(t*1.74)
      thread.position.y=1.47;thread.rotation.z=-Math.atan2(x,y-1.47)
      thread.scale.y=Math.hypot(x,y-1.47)
    }
  }
  const details=port?harborDetails():woods?groveDetails():summitDetails()
  const feet=ground()
  const people=[...friends.slice(0,2),rival].map(({kind,color},i)=>{
    const g=group(), npc=actor(kind,color), shade=ground()
    g.add(npc)
    npc.scale.setScalar(i===2?1.194:1.021)
    const ring=mesh(g,shapes.hoop,i===2?alert:glow,0,.096,0,1.673,1.673,1.186)
    ring.rotation.x=pi/2
    const flag=group(g)
    mesh(flag,shapes.gem,i===2?alert:ally,0,0,0,.38,.593,.38)
    mesh(flag,shapes.gem,hot,0,.022,.014,.194,.637,.179)
    return {g,npc,shade,ring,flag}
  })
  return function update(s,t,dt){
    const first=response(s,t,0),second=response(s,t,1)
    details(first,second,t,s)
    life(s,t,dt)
    hero.userData.mood=s.mode==='talk'?'listen':s.mode==='reply'?(s.trust?.[s.speaker]?'glad':'doubt'):s.near===2?'brave':'idle'
    hero.position.set(s.x,0,Z(s.y))
    hero.rotation.y=(s.facing||1)*.719
    hero.userData.speed=Math.min(1,Math.abs(s.speed||0))
    feet.visible=hero.visible
    feet.position.set(s.x,.061,Z(s.y))
    for(let i=0;i<people.length;i++){
      const {g,npc,shade,ring,flag}=people[i],p=s.people[i],near=s.near===i
      g.position.set(p.x,0,Z(p.y))
      shade.position.set(p.x,.061,Z(p.y))
      const talking=s.speaker===i&&(s.mode==='talk'||s.mode==='reply')
      const happy=i<2&&(s.trust?.[i]||0)>0
      npc.userData.mood=talking&&s.mode==='reply'?(happy?'glad':'doubt'):i===2?(near?'brave':'doubt'):near||talking?'listen':happy?'glad':'idle'
      const look=near||talking?Math.max(-1.21,Math.min(1.21,Math.atan2(s.x-p.x,Z(s.y-p.y)))):(p.x>0?-.393:.393)+.112*Math.sin(t*.77+i)
      npc.rotation.y+=(look-npc.rotation.y)*(1-Math.exp(-11*Math.min(dt||1/60,.14)))
      const jump=talking&&happy?.103*Math.max(0,Math.sin(t*5.7)):0
      npc.position.y=jump
      animate(npc,i===2?2:Math.min(2,s.trust?.[i]||0),t+i*1.41)
      flag.visible=hero.visible&&!talking&&(near||!s.visited[i])
      flag.position.y=(i===2?2.789:2.536)+.105*Math.sin(t*3+i)
      flag.rotation.y=t*1.72+i
      flag.scale.setScalar(near?1.69:1)
      ring.visible=hero.visible&&(near||i===2)
      ring.scale.setScalar(near?2.29+.126*Math.sin(t*4):1.636)
      if(near)ring.material=hot
      else ring.material=i===2?alert:glow
    }
    upgrades.forEach((g,i)=>g.visible=s.stage>i)
    if(woods)rotor.rotation.z=t*.455
    else rotor.rotation.y=t*.843
    boat.position.y=-.562+.038*Math.cos(t*1.89)
    if(port){
      boat.rotation.z=.063*Math.sin(t*2.47)
      boat.position.x=4.123+.37*Math.sin(t*.72)
    }
    flock.forEach((g,i)=>{
      g.position.set(((t*1.52+14+i*.873)%29)-14,3.682+.23*Math.sin(t*2+i)+i*.177,-4.915-i*.465)
      g.rotation.z=.303*Math.sin(t*3.1+i)
    })
  }
}
