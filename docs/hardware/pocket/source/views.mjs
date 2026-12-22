// Pictures for the shell designer: node docs/hardware/pocket/source/views.mjs <folder>
// For each view: neutral light, a map saying which part owns each pixel, what a clear shell
// lets through, and the transform from pixels to millimetres on the face. The page paints from those three.
import {createRequire} from 'node:module'
import {writeFileSync as write,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const here=fileURLToPath(new URL('.',import.meta.url)),out=resolve(process.argv[2]??'views')
const {chromium}=createRequire(resolve(here,'../../../../pocket/package.json'))('playwright')
mkdirSync(out,{recursive:true})
const W=1650,H=1122,neutral='#0'+'b9b9b9'.repeat(9)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11']})
const page=await browser.newPage({viewport:{width:1700,height:1300}})
page.on('pageerror',e=>{throw e})
await page.goto(pathToFileURL(resolve(here,'../assembly.html')).href+'?lang=en'+neutral)
await page.addStyleTag({content:`#stage{width:${W}px!important;height:${H}px!important}`})
await page.waitForTimeout(600)
// The page adds the game itself, so the display is photographed switched off.
await page.evaluate(()=>{pocket.groups[2].children.find(o=>o.material.map===pocket.glass).material.color.set(0)
 window.shellParts=()=>[1,3,6].map(i=>pocket.groups[i].children.find(o=>o.scale.z<0))
 window.onPaper=(W,H,flat)=>{
  const c=document.createElement('canvas');c.width=W;c.height=H
  const g=c.getContext('2d',{willReadFrequently:true})
  g.fillStyle='#eeede7';g.fillRect(0,0,W,H)
  if(flat){g.save();g.translate(W/2,H*.93);g.scale(1,.075);const s=g.createRadialGradient(0,0,0,0,0,W*.42);s.addColorStop(0,'#2c272338');s.addColorStop(1,'#2c272300');g.fillStyle=s;g.fillRect(-W/2,-W/2,W,W);g.restore()}
  pocket.show();g.drawImage(canvas,0,0)
  return c
 }
})
const info={}
for(const [name,mode,turn,tilt,gap] of [['front','front',.55,.27],['back','front',2.62,.42],['parts','custom',.88,.33,80]]){
 await page.evaluate(([m,a,b,g])=>{pocket.samples=320;pocket.look(m,a,b,g);canvas.dataset.samples=0},[mode,turn,tilt,gap])
 await page.waitForTimeout(80)
 const settle=()=>page.waitForFunction(w=>canvas.width===w&&+canvas.dataset.samples>=320,W,{timeout:60000})
 await settle()
 const shot=await page.evaluate(([W,H,flat])=>{
  const {T,renderer,scene,camera,groups}=pocket,[,face,,frame,,,lid,feet]=groups
  const c=onPaper(W,H,flat),g=c.getContext('2d')
  const light=c.toDataURL('image/png')
  // Flat numbers instead of colours, four by four per pixel.
  const n=4,target=new T.WebGLRenderTarget(W*n,H*n),old=[]
  const ids=new Map([frame,lid,feet].flatMap((g,i)=>g.children.filter(o=>o.scale.z<0||g===feet).map(o=>[o,[2,7,8][i]])))
  face.children.filter(o=>o.scale.z<0).forEach((o,i)=>ids.set(o,[1,3,4,5,6][i]))
  scene.traverse(o=>{if(o.isMesh){old.push([o,o.material,o.visible]);if(o.material.isShadowMaterial)o.visible=false
   o.material=new T.MeshBasicMaterial({color:new T.Color().setRGB((ids.get(o)??0)/255,0,0,T.LinearSRGBColorSpace)})}})
  camera.updateProjectionMatrix()
  renderer.setRenderTarget(target);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,camera)
  const px=new Uint8Array(W*n*H*n*4);renderer.readRenderTargetPixels(target,0,0,W*n,H*n,px);renderer.setRenderTarget(null)
  for(const [o,m,v] of old){o.material=m;o.visible=v}
  const map=g.createImageData(W,H)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const seen=new Array(9).fill(0)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++)seen[px[(((H-1-y)*n+j)*W*n+x*n+i)*4]]++
   let p=0,q=-1
   for(let i=1;i<9;i++)if(seen[i]>seen[p])p=i
   for(let i=0;i<9;i++)if(i!==p&&seen[i]&&(q<0||seen[i]>seen[q]))q=i
   const k=(y*W+x)*4;map.data[k]=p;map.data[k+1]=q<0?0:q;map.data[k+2]=q<0?0:Math.round(255*seen[q]/(seen[p]+seen[q]));map.data[k+3]=255
  }
  g.putImageData(map,0,0)
  // Three points of a plane give the affine map from pixels to its millimetres.
  const spot=(group,z)=>{
   const at=(x,y)=>{const v=new T.Vector3(x,y,z).applyMatrix4(group.matrixWorld).project(camera);return [(v.x+1)/2*W,(1-v.y)/2*H]}
   const o=at(0,0),a=at(10,0),b=at(0,10),e=[(a[0]-o[0])/10,(a[1]-o[1])/10,(b[0]-o[0])/10,(b[1]-o[1])/10],d=e[0]*e[3]-e[2]*e[1],m=[e[3]/d,-e[2]/d,-e[1]/d,e[0]/d]
   return [m[0],m[1],-(m[0]*o[0]+m[1]*o[1]),m[2],m[3],-(m[2]*o[0]+m[3]*o[1])]
  }
  return {light,mask:c.toDataURL('image/png'),screen:spot(groups[2],-3.77),uv:spot(face,0)}
 },[W,H,!!gap])
 // Once more without the plastic that can be clear: what such a shell lets through.
 await page.evaluate(()=>{shellParts().forEach(o=>{o.visible=false});canvas.dataset.samples=0;pocket.again()})
 await page.waitForTimeout(80);await settle()
 shot.inner=await page.evaluate(([W,H,flat])=>{const c=onPaper(W,H,flat);shellParts().forEach(o=>{o.visible=true});return c.toDataURL('image/png')},[W,H,!!gap])
 for(const k of ['light','mask','inner'])write(resolve(out,name+'-'+k+'.png'),Buffer.from(shot[k].split(',')[1],'base64'))
 const round=v=>+v.toFixed(7);info[name]={uv:shot.uv.map(round),...(name==='back'?{}:{screen:shot.screen.map(round)})}
}
write(resolve(out,'uv.json'),JSON.stringify(info))
await browser.close()
console.log(info)
