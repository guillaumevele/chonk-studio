import * as T from 'three'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {FACE,paintShell,unpackShell,finishes,screens} from './shells.mjs'

// All dimensions in mm. Printed parts come from the centred kit.
// Coordinates follow pocket.py. Positive Z goes into the display.
const {sin,cos,PI}=Math,angle=16*PI/180
const el=id=>document.getElementById(id)
const en=new URLSearchParams(location.search).get('lang')==='en'
const t=(a,b)=>en?b:a
document.documentElement.lang=en?'en':'fr'
if(en)for(const e of document.querySelectorAll('[data-en]'))e.textContent=e.dataset.en
const code=location.hash.slice(1)
const design=unpackShell(code),valid=!!design,shell=design??finishes[0],clear=shell.material==='clear'
const palette=shell.colors.map(v=>parseInt(v,16))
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
// Pressed metal is never perfectly flat. A slight bow lets reflections slide across it.
function bowed(m){
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 sheet;').replace('#include <begin_vertex>','#include <begin_vertex>\nsheet=position;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 sheet;').replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+.2*vec3(sin(sheet.x*.19+sheet.z*.11),sin(sheet.y*.23+sheet.z*.13+1.),0.));`)
 }
 return m
}
function mat(hex,metal=0){
 const key=hex+'-'+metal
 if(!materials.has(key))materials.set(key,metal?
  bowed(new T.MeshStandardMaterial({color:hex,metalness:.55+metal*.7,roughness:.4-metal*.3,envMapIntensity:1.1})):
  new T.MeshPhysicalMaterial({color:hex,roughness:.42,clearcoat:.35,clearcoatRoughness:.24}))
 return materials.get(key)
}
// Printed parts keep the fine horizontal lines a nozzle leaves, one every 0.2 mm.
// They fade out before they can shimmer.
// Clear plastic lets a share of the samples through, a different share each time.
// Averaged, that is exact transparency, with no sorting and with lighter shadows.
const veils=[]
const sieve=(phase,share)=>`if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+${phase})>${share})discard;`
function veil(m,step,share){
 const phase={value:0},before=m.onBeforeCompile;veils.push([phase,step])
 const cut=(s,at,part)=>{s.uniforms.veil=phase;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float veil;').replace(at,at+'\n'+sieve('veil',part))}
 m.onBeforeCompile=s=>{before(s);cut(s,'#include <normal_fragment_maps>',share)}
 m.customProgramCacheKey=()=>share
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=s=>cut(s,'#include <clipping_planes_fragment>','.55')
 return depth
}
// The artwork, one texture over the whole face: ink on plastic, and where the ink is.
const art=shell.pattern?(()=>{
 const S=11,w=FACE[0]*S,h=FACE[1]*S,c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d',{willReadFrequently:true});paintShell(g,S,shell)
 const d=g.getImageData(0,0,w,h).data,base=[16,8,0].map(n=>palette[0]>>n&255),out=new Uint8Array(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,o=((h-1-y)*w+x)*4,a=d[i+3]/255
  for(let n=0;n<3;n++)out[o+n]=d[i+n]*a+base[n]*(1-a)
  out[o+3]=d[i+3]
 }
 const map=new T.DataTexture(out,w,h);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=8;map.needsUpdate=true;return map
})():null
function print(hex,name){
 const front=name==='face'
 const m=new T.MeshPhysicalMaterial({color:hex,roughness:clear&&name!=='stand'?.24:.5,clearcoat:clear&&name!=='stand'?.7:.22,clearcoatRoughness:clear?.12:.36})
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float layer;').replace('#include <begin_vertex>','#include <begin_vertex>\nlayer=position.z/.6;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float layer;').replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   float fade=1.-smoothstep(.16,.5,fwidth(layer)),groove=abs(fract(layer)-.5)*2.;
   roughnessFactor+=.16*fade*groove;diffuseColor.rgb*=1.-.085*fade*smoothstep(.55,1.,groove);`)
 }
 if(!front||!art)return m
 const layers=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  layers(s);s.uniforms.art={value:art}
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 spot;varying float outward;').replace('#include <begin_vertex>',`#include <begin_vertex>\nspot=position.xy/vec2(${FACE[0]}.,${FACE[1]}.)+.5;outward=-normal.z;`)
  // Only the front of the plate takes ink, not its edges or the window reveal.
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D art;varying vec2 spot;varying float outward;float inked;').replace('#include <map_fragment>',`#include <map_fragment>
   vec4 paint=texture2D(art,spot);float flatness=smoothstep(.55,.8,outward);inked=paint.a*flatness;diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb,flatness);`)
 }
 return m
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
  shapes.set(name,toCreasedNormals(g,.6))
 }
 const m=print(colour,name),step={face:.61803,chassis:.7548777,grille:.5698403}[name]
 const o=add(a,shapes.get(name),m,x,y,z)
 if(clear&&step)o.customDepthMaterial=veil(m,step,name==='face'&&art?'max(inked,mix(.86,.4,abs(normal.z)))':'mix(.86,.4,abs(normal.z))')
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
add(display,new T.ExtrudeGeometry(lens,{depth:.7,bevelEnabled:false}),new T.MeshPhysicalMaterial({color:0x0b0f18,roughness:.3,specularIntensity:.22,clearcoat:.06,clearcoatRoughness:.12,envMapIntensity:.35}),0,0,4.5)
const glass=new T.TextureLoader().load('data:image/webp;base64,'+SCREENS[screens[shell.screen??0][0]],()=>window.dispatchEvent(new Event('screen-ready')))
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

// Copper under the solder mask, and the white print that names each socket.
const sheet=document.createElement('canvas');sheet.width=1700;sheet.height=1120
{
 const g=sheet.getContext('2d',{willReadFrequently:true}),X=x=>(42.5-x)*20,Y=y=>(28-y)*20
 g.lineCap=g.lineJoin='round';g.strokeStyle='#2f9a74'
 for(let i=0;i<64;i++){
  const a=(i*37)%80-40,b=(i*23)%48-24,k=i%2?1:-1,l=7+(i*11)%15,q=2+(i*5)%6
  g.lineWidth=i%5?3.2:7;g.globalAlpha=.75
  g.beginPath();g.moveTo(X(a),Y(b));g.lineTo(X(a+l),Y(b));g.lineTo(X(a+l+q),Y(b+k*q));g.lineTo(X(a+l+q+4),Y(b+k*q));g.stroke()
  g.globalAlpha=1;for(const [u,v] of [[a,b],[a+l+q+4,b+k*q]]){g.fillStyle='#d9ac4e';g.beginPath();g.arc(X(u),Y(v),6.4,0,7);g.fill();g.fillStyle='#0c3b2e';g.beginPath();g.arc(X(u),Y(v),2.8,0,7);g.fill()}
 }
 g.strokeStyle=g.fillStyle='#edf6ef';g.lineWidth=3.4;g.font='600 34px sans-serif';g.textAlign='center'
 const frame=(x,y,w,h,name,ty)=>{g.strokeRect(X(x+w/2),Y(y+h/2),w*20,h*20);if(name)g.fillText(name,X(x),Y(ty))}
 frame(-22.8,-3,17.4,17.4);frame(-5.8,1,11.4,13.4);frame(12.2,-5,13.4,12.4);frame(-10,-24.5,52.4,6.4,'GPIO',-19.6)
 frame(6.8,16.3,4.2,14.6);frame(14,16.3,4.2,14.6);g.fillText('CAM/DISP',X(10.4),Y(6.2))
 for(const [x,w,n] of [[-31.3,10,''],[-16.7,8,'HDMI0'],[-3.3,8,'HDMI1']])frame(x,25.2,w,7,n,14.6)
}
const ink=new T.CanvasTexture(sheet);ink.colorSpace=T.SRGBColorSpace;ink.anisotropy=8
const print2=new T.Mesh(new T.PlaneGeometry(84,55),new T.MeshPhysicalMaterial({map:ink,transparent:true,roughness:.4,clearcoat:.5,clearcoatRoughness:.2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
print2.rotation.y=PI;print2.position.set(18.79,0,-21.33);print2.receiveShadow=true;pi.add(print2)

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
 // A photo studio in a box: one large window, a strip on each side, a pale floor.
 const room=new T.Scene()
 room.add(new T.Mesh(new T.SphereGeometry(40,24,16),new T.MeshBasicMaterial({color:0x9a968f,side:T.BackSide})))
 for(const [x,y,z,w,h,power,tint] of [[0,24,-9,26,18,9,0xfff4e2],[-24,7,-12,7,22,6,0xe9f1ff],[25,9,6,8,24,5,0xffeedd],[4,8,26,22,9,3.2,0xffffff]]){
  const lamp=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(power),side:T.DoubleSide}))
  lamp.position.set(x,y,z);lamp.lookAt(0,0,0);room.add(lamp)
 }
 const floor=new T.Mesh(new T.CircleGeometry(38,32),new T.MeshBasicMaterial({color:0xc9c2b6}));floor.rotation.x=-PI/2;floor.position.y=-14;room.add(floor)
 // The reflections live on the graphics card: rebuild them if the browser takes it back.
 const reflect=()=>{const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(room,.03).texture;scene.environmentIntensity=.8;pmrem.dispose()}
 reflect()
 // Both lights move a little for every sample. Averaged, the first becomes a wide
 // window and the second the whole sky: soft shadows and true shade in the corners.
 const lamp=(tint,power,soft)=>{
  const l=new T.DirectionalLight(tint,power);l.castShadow=true;l.shadow.mapSize.set(1536,1536)
  Object.assign(l.shadow.camera,{left:-370,right:370,top:340,bottom:-340,near:60,far:1150});l.shadow.normalBias=.3;l.shadow.bias=-.0002;l.shadow.radius=soft;scene.add(l);return l
 }
 const sun=lamp(0xfff5e8,2.15,3.5),sky=lamp(0xf3f5ff,2.4,6)
 model.updateMatrixWorld(true)
 const bounds=groups.map(g=>new T.Box3().setFromObject(g))
 // The table sits under the two stands, wherever the STL puts them.
 const contact=new T.Mesh(new T.PlaneGeometry(1400,1400),new T.ShadowMaterial({color:0x2c2723,opacity:.48}))
 contact.rotation.x=-PI/2;contact.receiveShadow=true
 contact.position.y=probeTable()
 function probeTable(){return new T.Vector3(39,-.06,14).applyMatrix4(feet.children[0].matrix).applyAxisAngle(new T.Vector3(1,0,0),-angle).y}
 scene.add(contact)
 // Low enough for the lips to clear the bottom edge of the front panel.
 const DROP=Math.max(39,bounds[7].max.y-bounds[1].min.y+4)
 const probe=new T.Vector3(),extent=new T.Box3()
 const offsets=[0,-244,-145,-47,62,135,229,-30]
 let sample=0,partID=0,mode='open',az=2.14,elevation=.45,zoom=1,request=0,drag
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
  sample=0
  if(!request)request=requestAnimationFrame(draw)
 }
 // One sample per frame while the view is still, then nothing: no permanent loop.
 // The first frames already show the scene, the next ones refine it.
 let total=matchMedia('(max-width:620px)').matches?48:144
 // Full precision when the card can blend it, or a hundred faint shadows leave a marbled table.
 const deep=renderer.extensions.has('EXT_color_buffer_float')&&renderer.extensions.has('EXT_float_blend')
 const options={type:T.HalfFloatType,depthBuffer:true},shot=new T.WebGLRenderTarget(2,2,{...options,samples:4}),sum=new T.WebGLRenderTarget(2,2,{type:deep?T.FloatType:T.HalfFloatType,depthBuffer:false})
 const flat=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2)),paper=new T.Scene();paper.add(quad);quad.frustumCulled=false
 const across='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const blend=new T.ShaderMaterial({uniforms:{image:{value:shot.texture}},vertexShader:across,fragmentShader:'uniform sampler2D image;varying vec2 at;void main(){gl_FragColor=texture2D(image,at);}',
  depthTest:false,depthWrite:false,transparent:true,toneMapped:false,blending:T.CustomBlending,blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor})
 const develop=new T.ShaderMaterial({uniforms:{image:{value:sum.texture}},vertexShader:across,depthTest:false,depthWrite:false,blending:T.NoBlending,
  fragmentShader:`uniform sampler2D image;varying vec2 at;void main(){vec4 t=texture2D(image,at);gl_FragColor=vec4(t.rgb/max(t.a,1e-4),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor=vec4(gl_FragColor.rgb*t.a,t.a);}`})
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.98
 const upward=new T.Vector3(0,1,0)
 const halton=(i,b)=>{let f=1,v=0;while(i>0){f/=b;v+=f*(i%b);i=Math.floor(i/b)}return v}
 const show=()=>{renderer.setRenderTarget(null);quad.material=develop;renderer.render(paper,flat)}
 function expose(w,h,half){
  const W=canvas.width,H=canvas.height;if(shot.width!==W||shot.height!==H){shot.setSize(W,H);sum.setSize(W,H);sample=0}
  const n=drag?(clear?6:3):sample?1:clear?6:2
  scene.environmentRotation.y=az
  for(let i=0;i<n;i++){
   const k=sample+1;for(const [phase,step] of veils)phase.value=k*step%1
   const a=halton(k,2)*2*PI,b=halton(k,3),c=halton(k,5)*2*PI,d=halton(k,7)
   // The studio follows the viewer, and leans towards the face being looked at.
   sun.position.set(95*Math.sqrt(b)*cos(a),340,450+95*Math.sqrt(b)*sin(a)).applyAxisAngle(upward,az-.75*sin(2*az))
   const y=.2+.8*d,q=Math.sqrt(Math.max(0,1-y*y));sky.position.set(q*cos(c),y,q*sin(c)).multiplyScalar(560)
   const px=(halton(k,2)-.5)*2*half/H,py=(halton(k,3)-.5)*2*half/H
   camera.left+=px;camera.right+=px;camera.top+=py;camera.bottom+=py;camera.updateProjectionMatrix()
   renderer.setRenderTarget(shot);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera)
   camera.left-=px;camera.right-=px;camera.top-=py;camera.bottom-=py
   blend.blendAlpha=1/k;quad.material=blend;const keep=renderer.autoClear;renderer.autoClear=false
   renderer.setRenderTarget(sum);renderer.render(paper,flat);renderer.autoClear=keep;sample++
  }
  show()
  canvas.dataset.samples=sample
  if(sample<total&&!request)request=requestAnimationFrame(draw)
 }
 function draw(){
  request=0
  const w=canvasWidth(),h=stage.clientHeight
  if(!w||!h||renderer.getContext().isContextLost())return
  const spread=Number(el('space').value)/100
  const free=mode==='open'||mode==='custom'
  // The table fades as the console lifts apart.
  const lift=Math.min(1,spread/.2)
  contact.visible=!partID&&lift<1&&mode!=='inside';contact.material.opacity=.48*(1-lift)
  model.rotation.x=partID?0:-angle*(1-spread)
  for(let i=1;i<groups.length;i++){
   const g=groups[i]
   g.visible=partID?partID===i:mode!=='inside'||[2,4,5].includes(i)
   // The stands leave first and return last: their lips never cross the front panel.
   const gap=partID?0:Math.max(0,(spread-.14)/.86),drop=partID?0:Math.min(1,spread/.14)
   g.position.set(0,i===7?-DROP*drop+(DROP-39)*gap:0,-offsets[i]*gap)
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
  expose(w,h,half)
  el('shade').style.opacity=partID?.12:free?.15*lift:mode==='inside'?.34:0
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
 canvas.addEventListener('webglcontextrestored',()=>{el('lost').hidden=true;reflect();schedule()})
 window.addEventListener('screen-ready',schedule)
 new ResizeObserver(schedule).observe(stage)
 if(matchMedia('(max-width:620px)').matches)mode='front'
 update(0)
 // For scripts: views.mjs takes the configurator pictures through this.
 window.pocket={set samples(n){total=n},T,glass,renderer,scene,camera,groups,show,again:schedule,look(view,turn,tilt,gap){mode=view;update(0);if(gap)el('space').value=gap;az=turn;elevation=tilt;schedule()}}
}
