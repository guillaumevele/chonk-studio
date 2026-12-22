import * as T from 'three'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// All dimensions in mm. Printed parts come from the centred kit.
// Coordinates follow pocket.py. Positive Z goes into the display.
const {sin,cos,PI}=Math,angle=16*PI/180
const el=id=>document.getElementById(id)
const en=new URLSearchParams(location.search).get('lang')==='en'
const t=(a,b)=>en?b:a
document.documentElement.lang=en?'en':'fr'
if(en)for(const e of document.querySelectorAll('[data-en]'))e.textContent=e.dataset.en
const code=location.hash.slice(1)
const valid=/^[0-9][0-9a-f]{54}$/i.test(code)
const palette=(valid?code.slice(1):'f0eadd303136343339ff6421343339ff6421f0eadd323238e35017').match(/.{6}/g).map(v=>parseInt(v,16))
el('return').href='index.html?lang='+t('fr','en')+(valid?'#'+code:'')
el('lang').href='?lang='+t('en','fr')+(valid?'#'+code:'')
const graphite=0x262a33, black=0x101523, steel=0xadb7c1, foil=0xe6e9eb, gold=0xefb345, pcb=0x147457
const sides=[-1,1]
const specs=[
 [t('Ensemble','Overview'),t('Prototype de table','Desktop prototype'),t('Pièces imprimées issues des STL. Électronique et visserie schématiques. Nappes et câbles à présenter sur le montage réel.','Printed parts from the STL files. Electronics and fasteners are illustrative. Check ribbon and cable routing on real hardware.'),'184 × 112 × 48.2 mm'],
 [t('Façade','Faceplate'),t('Façade et décors','Faceplate and trim'),t('La croix et les deux disques sont fixes. Le jeu se commande sur l’écran tactile. Essayer les deux témoins d’angle avant toute impression complète.','The cross and both caps are fixed. Use the touchscreen to play. Print and check both corner samples before making a full shell.'),'122 × 74 mm'],
 [t('Écran','Display'),'Touch Display 2',t('Tactile 5 pouces en paysage. Mesurer le bord réel du verre avec ses deux mousses. La lentille seule ne suffit pas à valider le serrage.','5-inch landscape touchscreen. Measure the actual glass edge with both pads. Lens thickness alone cannot confirm the fit.'),'143.4 × 91.46 mm'],
 [t('Châssis','Frame'),t('Cadre ouvert','Open frame'),t('Le cadre prend appui sur le pourtour. Vérifier le passage des prises par le haut et les côtés, sans contraindre la nappe.','The frame rests on the perimeter. Check connector access from the top and sides without stressing the ribbon.'),'184 × 112 × 39.9 mm'],
 [t('Carte','Board'),'Raspberry Pi 5',t('Quatre points de fixation M2,5 sur les entretoises de l’écran. Vérifier l’accès à l’USB-C, à la microSD et aux prises. Alimentation sur secteur.','Four M2.5 mounts on the display standoffs. Check USB-C, microSD and connector access. Mains power required.'),'85 × 56 mm'],
 [t('Ventilation','Cooling'),'Active Cooler',t('Vérifier la prise du ventilateur et le pli des câbles avant fermeture. La température en jeu reste à mesurer sur le prototype.','Check the fan plug and cable bends before closing. In-game temperatures still need to be measured on the prototype.'),'63.5 × 42.5 × 13.7 mm'],
 [t('Grille','Vent'),t('Grille arrière','Vented back'),t('Les quatre vis M3 retiennent aussi la façade. Contrôler leur engagement et la profondeur des écrous borgnes. Débrancher avant ouverture.','Four M3 bolts also hold the faceplate. Check thread engagement and cap nut depth. Disconnect power before opening.'),'184 × 112 × 3.2 mm'],
 [t('Pieds','Stands'),t('Deux appuis','Twin stands'),t('Lèvre courte vers l’avant. Poser les patins, détendre les câbles et vérifier la stabilité au toucher. Inclinaison prévue de 16°.','Short lip facing forward. Fit anti-slip pads, leave cable slack and test stability during touch input. Nominal tilt of 16°.'),'2 × 28 × 130 mm']
]
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2200)
const model=new T.Group()
scene.add(model)
const groups=specs.map(()=>new T.Group())
groups.slice(1).forEach(g=>model.add(g))
const [,face,display,frame,pi,cooler,lid,feet]=groups
const materials=new Map()
function mat(hex,metal=0){
 const key=hex+'-'+metal
 if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:hex,metalness:metal,roughness:metal?.36:.59}))
 return materials.get(key)
}
function add(parent,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m.isMaterial?m:mat(m))
 o.position.set(x,y,-z);o.castShadow=o.receiveShadow=true
 parent.add(o);return o
}
function box(a,m,x,y,z,w,h,d,r=0){
 return add(a,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)
}
function disc(a,m,x,y,z,r,h,n=32){
 const o=add(a,new T.CylinderGeometry(r,r,h,n),m,x,y,z)
 o.rotation.x=PI/2;return o
}
const loader=new STLLoader(),shapes=new Map()
function part(a,name,colour,x=0,y=0,z=0){
 if(!shapes.has(name)){
  const g=loader.parse(Uint8Array.from(atob(STLS[name]),c=>c.charCodeAt(0)).buffer)
  g.computeVertexNormals();shapes.set(name,g)
 }
 const o=add(a,shapes.get(name),colour,x,y,z)
 o.scale.z=-1;return o
}
part(face,'face',palette[0])
part(face,'cross',palette[2],0,0,-2)
part(face,'button',palette[3],0,0,-2)
part(face,'button',palette[4],3.2,18.4,-2)
part(face,'pixel',palette[5])
part(frame,'chassis',palette[1],0,0,5.1)
part(lid,'grille',palette[6],0,0,45)
const nickel=mat(steel,.45),silver=mat(foil,.38),brass=mat(gold,.44)
for(const s of sides){
 const x=s*56
 const f=part(feet,'stand',palette[7])
 f.matrixAutoUpdate=false
 f.matrix.set(0,0,1,x-14,sin(angle),cos(angle),0,-22*cos(angle)-56,-cos(angle),sin(angle),0,.6-22*sin(angle),0,0,0,1)
 for(const q of sides){
  const u=s*81,v=q*40
  disc(face,mat(0x606773,.47),u,v,-.94,3,1.88)
  disc(face,black,u,v,-1.89,1.25,.04,6)
  disc(face,nickel,u,v,27.5,1.5,55)
  disc(lid,nickel,u,v,48.45,3.55,.5)
  disc(lid,mat(0x646976,.32),u,v,50.35,3.18,3.3,6)
  add(lid,new T.SphereGeometry(2.83,20,10),nickel,u,v,52.4)
  for(const z of [3.5,4.8])box(display,0x444854,s*68.5,q*18,z,3,20,.6)
 }
}
// Rounded rectangular lens profile. Only the screen area carries the game image.
const lens=new T.Shape()
const W=71.7,H=45.73,R=5
lens.moveTo(-W+R,-H)
lens.lineTo(W-R,-H);lens.absarc(W-R,-H+R,R,-PI/2,0,false)
lens.lineTo(W,H-R);lens.absarc(W-R,H-R,R,0,PI/2,false)
lens.lineTo(-W+R,H);lens.absarc(-W+R,H-R,R,PI/2,PI,false)
lens.lineTo(-W,-H+R);lens.absarc(-W+R,-H+R,R,PI,PI*1.5,false)
add(display,new T.ExtrudeGeometry(lens,{depth:.7,bevelEnabled:false}),mat(0x121825,.22),0,0,4.5)
const glass=new T.TextureLoader().load(SCREEN,()=>window.dispatchEvent(new Event('screen-ready')))
glass.colorSpace=T.SRGBColorSpace;glass.anisotropy=4
add(display,new T.PlaneGeometry(110.4,62.1),new T.MeshBasicMaterial({map:glass}),0,0,3.77)
box(display,nickel,0,0,7.45,122.74,72.96,5.9,1)
box(display,0x28594e,-15,0,11.3,92.87,32.6,1.8,.5)
box(display,0x20282e,-3,0,12.6,14,14,.9)
for(const y of [-12,11])for(let i=0;i<18;i++)box(display,brass,-55+i*4.32,y,12.3,1.1,.62,.25)
box(display,0xe6dace,32,0,13,5,21,1.6)
box(display,graphite,34,0,14,1.9,22,.55)
// Touch controller passives on the rear board.
for(let k=0;k<5;k++)for(let j=0;j<4;j++){
 const u=7+k*4.05,v=6.9-j*4.52
 box(display,0xcac1ab,u,v,12.65,1.33,2.24,.76,.14)
 for(const s of sides)box(display,silver,u,v+s*.94,12.68,1.35,.42,.8)
}
const mounts=[-20.21,37.79]
for(const x of mounts)for(const y of [-24.5,24.5]){
 disc(display,nickel,x,y,15.05,2.4,9.3,6)
 disc(pi,brass,x,y,21.32,2.95,.09)
 disc(pi,nickel,x,y,22.17,2.3,1.6)
 for(let k=0;k<2;k++)box(pi,graphite,x,y,23,.5,2.76,.12).rotation.z=k*PI/2
}
// PCB and connector keep-outs are illustrative. The frame uses the kit axes.
box(pi,pcb,18.79,0,20.5,85,56,1.6,.64)
for(const [y,plastic,ether] of [[17.8,0x1a202b,true],[2.2,0x1372cb,false],[-14.9,0x171b26,false]]){
 box(pi,nickel,53.8,y,28.6,18.3,ether?15.6:13.6,14.57,.48)
 if(ether){
  box(pi,black,63,y,28.7,.45,12,10)
  for(let i=0;i<8;i++)box(pi,brass,63.26,y-3.5+i,31,.08,.32,3.2)
 }else for(const z of [25,31.9]){
  box(pi,black,63,y,z,.42,12,4.9)
  box(pi,plastic,63.25,y,z+.98,.3,11.1,1.66)
 }
 for(let i=-1;i<=1;i++)box(pi,silver,54,y+i*2.35,35.9,5,1,.16)
}
for(const [x,w] of [[-12.51,9],[2.09,7],[15.49,7]]){
 box(pi,silver,x,25.9,22.98,w,6,3.15,.66)
 box(pi,graphite,x,28.97,22.98,w-1,.28,2.15,.13)
 box(pi,brass,x,29.13,22.98,w-2,.1,.4)
}
box(pi,black,8.79,-24.5,22.5,50.9,5.1,2.4)
for(const r of sides)for(let i=0;i<20;i++)box(pi,brass,8.79+(i-9.5)*2.54,-24.5+r*1.27,26,.64,.64,9.4)
for(const x of [25.6,32.8]){
 box(pi,silver,x,16.3,22.7,2.7,13,2.7)
 box(pi,graphite,x,16.3,24.2,1.8,13.4,.74)
}
for(const [x,y,w,h,m] of [[-4,-3,16,16,nickel],[13,1,10,12,black],[31,-5,12,11,black],[-18,-9,7,9,graphite],[-14,12,8,7,black]])box(pi,m,x,y,21.98,w,h,1.26,.36)
for(let i=0;i<17;i++)for(const r of sides){
 const x=-16+3.46*i
 box(pi,0x24896a,x,r*17.82,21.33,.23,5.6,.06)
 box(pi,brass,x,r*19.7,21.49,.79,1.25,.36)
 box(pi,0xcbbb9b,x,r*19.7,21.71,.6,.81,.24)
}
box(pi,nickel,-17,0,18.76,13,12,1.88)
for(let i=0;i<24;i++){
 const x=(i%8)*5.5-18,y=-13.6+Math.floor(i/8)*12
 box(pi,0x259c78,x,y,21.32,.19,7,.035)
 box(pi,brass,x,y-3.5,21.36,.53,.53,.05)
}
for(const [x,y,a] of [[-17,-14,5],[21,11,8],[-1,11,5],[-5,-14,8]]){
 for(let j=0;j<a;j++){
  const u=x+j*1.50
  box(pi,0xdbc899,u,y,21.75,.78,2.24,.74,.1)
  for(const s of sides)box(pi,nickel,u,y+s*.91,21.76,.8,.49,.8)
 }
}
box(pi,0xe6e1d7,40.5,-11,22.64,4,7,2.7,.32)
for(let j=0;j<4;j++)box(pi,brass,40.5,-13.1+j*1.4,24,1.86,.51,.28)
box(pi,0x303038,-20.4,1,22.42,3,14,2.27,.28)
for(let j=0;j<12;j++)box(pi,silver,-21.95,-4.5+j,22.5,.4,.34,1.85)

// Heatsink with a recessed fan and exposed stack of fins.
const alum=mat(0xb9c2c9,.48)
box(cooler,alum,8,2,24.66,63.5,39.5,2.1,1)
for(let i=0;i<12;i++){
 const y=-15.3+i*3.06
 box(cooler,alum,26.5,y,30.23,26.5,.92,9.52,.38)
}
const hub=-5.4
disc(cooler,graphite,hub,2,29.94,17.1,7.85,56)
disc(cooler,black,hub,2,33.97,15.38,.26,56)
for(let i=0;i<21;i++){
 const u=i*2*PI/21
 box(cooler,0x4c5460,hub+10.98*cos(u),2+10.98*sin(u),34.42,8,1.23,.7,.21).rotation.z=u+.33
}
disc(cooler,graphite,hub,2,34.5,7.3,.96,40)
disc(cooler,0x596271,hub,2,35,3.4,.08,32)
for(const s of sides)disc(cooler,nickel,hub+s*14.9,2+s*15.3,26.6,1.9,2)

// Bake small rigid parts by material. No permanent animation loop.
for(const parent of [face,display,frame,pi,cooler,lid]){
 const bins=new Map()
 for(const o of parent.children.slice()){
  if(o.scale.z<0||o.material.map)continue
  const list=bins.get(o.material)||[]
  o.updateMatrix()
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  geo.applyMatrix4(o.matrix)
  list.push(geo);bins.set(o.material,list)
  parent.remove(o);o.geometry.dispose()
 }
 for(const [m,list] of bins){
  add(parent,mergeGeometries(list),m)
  for(const g of list)g.dispose()
 }
}
const canvas=el('canvas'),stage=el('stage')
let renderer
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}
catch{el('fallback').hidden=false;canvas.hidden=true;el('controls').hidden=true;el('choices').hidden=true;el('info').hidden=true}
if(renderer){
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const sun=new T.DirectionalLight(0xfff6e8,2.25)
 sun.position.set(160,450,-240)
 scene.add(sun,new T.HemisphereLight(0xfffaff,0xd1d4e4,1.63))
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-360,right:360,top:330,bottom:-330,near:100,far:1050})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.24;sun.shadow.bias=-.00015
 const fill=new T.DirectionalLight(0xeaf0ff,1.83)
 fill.position.set(-80,110,220);scene.add(fill)
 const rim=new T.DirectionalLight(0xffead3,.88)
 rim.position.set(-190,50,-40);scene.add(rim)
 model.updateMatrixWorld(true)
 const bounds=groups.map(g=>new T.Box3().setFromObject(g))
 // Sample the actual 28 × 130 mm footprint of the two STL stands. Keep
 // the table in world space so it never changes the framing of a part.
 const mask=document.createElement('canvas')
 mask.width=192;mask.height=396
 const ctx=mask.getContext('2d')
 ctx.fillStyle=ctx.shadowColor='#272333'
 for(const [blur,opacity] of [[25,.30],[10,.32],[3,.48]]){
  ctx.shadowBlur=blur;ctx.globalAlpha=opacity
  ctx.fillRect(68,68,56,260)
 }
 const contact=new T.Group()
 const plane=new T.PlaneGeometry(96,198)
 const ink=new T.MeshBasicMaterial({map:new T.CanvasTexture(mask),transparent:true,depthWrite:false})
 for(const stand of feet.children){
  const patch=new T.Mesh(plane,ink)
  patch.rotation.x=-PI/2
  patch.position.set(39,-.06,14).applyMatrix4(stand.matrix).applyAxisAngle(new T.Vector3(1,0,0),-angle)
  contact.add(patch)
 }
 scene.add(contact)
 const probe=new T.Vector3(),extent=new T.Box3()
 const offsets=[0,-244,-145,-47,62,135,229,-30]
 let partID=0,mode='open',az=2.14,elevation=.45,zoom=1,request=0,drag
 const canvasWidth=()=>stage.clientWidth
 const buttons=[]
 const title=(i)=>String(i).padStart(2,'0')
 function update(i){
  partID=i;zoom=1
  const [name,heading,description,dims]=specs[i]
  el('desc').textContent=description;el('heading').textContent=heading
  el('dims').textContent=t(dims.replaceAll('.',','),dims)
  el('count').textContent=title(i)
  for(const [j,b] of buttons.entries())b.setAttribute('aria-pressed',j===i)
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',!i&&b.dataset.mode===mode)
  el('space').disabled=!!i||mode==='inside'
  el('zoom').value=100
  el('space').value=mode==='open'?100:mode==='custom'?el('space').value:0
  az=i===1||i===2||i===7||!i&&mode==='front'?.57:!i&&mode==='open'?2.14:2.64
  elevation=i===7?.49:i===2?.18:i===0&&mode==='open'?.26:.32
  if(i===2)az=.31
  if(!i&&mode==='inside'){az=2.84;elevation=.05}
  if(i===3)az=.89
  schedule()
 }
 function schedule(){
  if(!request)request=requestAnimationFrame(draw)
 }
 function draw(){
  request=0
  const w=canvasWidth(),h=stage.clientHeight
  if(!w||!h||renderer.getContext().isContextLost())return
  const spread=Number(el('space').value)/100
  const free=mode==='open'||mode==='custom'
  contact.visible=!partID&&!spread&&mode!=='inside'
  model.rotation.x=partID?0:-angle*(1-spread)
  for(let i=1;i<groups.length;i++){
   const g=groups[i]
   g.visible=partID?partID===i:mode!=='inside'||[2,4,5].includes(i)
   const gap=partID?0:spread
   g.position.set(0,i===7?-39*gap:0,-offsets[i]*gap)
  }
  camera.position.set(sin(az)*cos(elevation),sin(elevation),cos(az)*cos(elevation)).multiplyScalar(1100)
  camera.lookAt(0,0,0);camera.updateMatrixWorld();model.updateMatrixWorld()
  extent.makeEmpty()
  for(let i=1;i<groups.length;i++)if(groups[i].visible){
   const b=bounds[i]
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])
    extent.expandByPoint(probe.set(x,y,z).applyMatrix4(groups[i].matrixWorld).applyMatrix4(camera.matrixWorldInverse))
  }
  const mid=extent.getCenter(new T.Vector3()),size=extent.getSize(new T.Vector3())
  const half=Math.max(size.y,size.x*h/w)*.549/zoom
  camera.left=mid.x-half*w/h;camera.right=mid.x+half*w/h
  camera.top=mid.y+half;camera.bottom=mid.y-half
  camera.updateProjectionMatrix()
  if(canvas.clientWidth!==w||canvas.clientHeight!==h||canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
  renderer.render(scene,camera)
  el('shade').style.opacity=contact.visible?0:partID?.12:free?.15:.34
  el('shade').style.width=partID?'46%':free?'83%':'57%'
 }
 for(const [i,[name]] of specs.entries()){
  const b=document.createElement('button')
  b.type='button';b.textContent=name;b.dataset.index=title(i)
  b.onclick=()=>{if(!i)mode='open';update(i)}
  buttons.push(b);el('choices').append(b)
 }
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;update(0)}
 el('space').oninput=e=>{
  mode='custom'
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',false)
  schedule()
 }
 el('zoom').oninput=e=>{zoom=Number(e.target.value)/100;schedule()}
 function rotate(x,y){
  az+=x;elevation=T.MathUtils.clamp(elevation+y,-1.36,1.36)
  schedule()
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  drag=[e.clientX,e.clientY,e.pointerId]
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(!drag||drag[2]!==e.pointerId)return
  rotate((drag[0]-e.clientX)*.009,(e.clientY-drag[1])*.007)
  drag[0]=e.clientX;drag[1]=e.clientY
 }
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{if(drag?.[2]===e.pointerId)drag=null}
 canvas.onkeydown=e=>{
  if(e.key==='Home'){update(partID);return}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault()
  rotate(e.key==='ArrowLeft'?-.18:e.key==='ArrowRight'?.18:0,e.key==='ArrowUp'?.12:e.key==='ArrowDown'?-.12:0)
 }
 el('reset').onclick=()=>{if(!partID&&mode==='custom')mode='open';update(partID)}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();el('lost').hidden=false})
 canvas.addEventListener('webglcontextrestored',()=>{el('lost').hidden=true;schedule()})
 window.addEventListener('screen-ready',schedule)
 new ResizeObserver(schedule).observe(stage)
 if(matchMedia('(max-width:620px)').matches)mode='front'
 update(0)
}
