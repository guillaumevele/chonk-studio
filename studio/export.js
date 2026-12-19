import {lifeLayer,sceneBook,conversation} from './life.js'
import {livingWorld} from './landscape.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {encodeGIF} from './encoder.js'
import {previewBrowser} from '../src/browser.js'
import {physics} from './physics.js'
import {effectStrip} from './effects.js'
import {counted,painter} from './art.js'
import {skies} from './design.js'
import {birthSequence,withBirth} from './birth.js'
import {exportBirth} from '../src/birth.js'
import {cartridge} from './client.js'
import {run} from './robot.js'
import {encoderAPNG} from '../src/apng.js'
const read=name=>readFileSync(new URL('./console/'+name,import.meta.url),'utf8')
function replaceOnce(src,needle,value){
  if(src.split(needle).length!==2)throw Error('Console 0040 anchor changed: '+needle)
  return src.replace(needle,()=>value)
}
// Chrome on Windows can present a blank WebGPU canvas while input and
// animation continue. Keep the 3D view and use WebGL2 when it is available.
// This helper is serialized into the offline module, so it has no imports.
export function preferGL(query,host,doc){
  if(query.has('webgl'))return true
  if(query.has('webgpu')||!/^win/i.test(host.userAgentData?.platform||host.platform||''))return false
  try{return !!doc.createElement('canvas').getContext('webgl2')}catch{return false}
}
export function html(game){
  let scene=replaceOnce(read('console-3d-scene.js'),'V.color.set(N?"#1b1b1b":"#e9e7e1"),V.roughness=N?.52:.5',
    'V.color.set(a.paint||(N?"#1b1b1b":"#e9e7e1")),V.roughness=a.finish==="gloss"?.21:.65,V.map=a.pattern==="plain"?null:new xn(O2(128,128,(ctx)=>{ctx.fillStyle="#fff";ctx.fillRect(0,0,128,128);ctx.fillStyle="#bababa";for(let i=0;i<128;i+=12)for(let j=0;j<128;j+=12)ctx.fillRect(i,j,a.pattern==="dots"?3:12,3)}))')
  scene=replaceOnce(scene,'forceWebGL:rs.has("webgl")',`forceWebGL:(${preferGL})(rs,navigator,document)`)
  // Keep the original kit untouched. The renderer uses the same slot and hinge dimensions.
  scene=replaceOnce(scene,'return JA.forEach((kt,jt)=>','return (a.badge||JA).forEach((kt,jt)=>')
  scene=replaceOnce(scene,'Gx.forEach((fe,Se)=>','(a.pendant||Gx).forEach((fe,Se)=>')
  scene=replaceOnce(scene,'let vh=yt("chonk  \\xB7  radio retour",','let vh=yt(a.cartridgeTitle,')
  scene=replaceOnce(scene,'Me.fillText("chonk  \\xB7  radio retour",34,34)','Me.fillText(a.cartridgeTitle,34,34,680)')
  // Fit the tall shell more tightly on narrow portrait screens. Keep the
  // extra distance during rotation, including the swinging charm.
  scene=replaceOnce(scene,'+pl+.1)*1.15;ch.set(Se,fe)','+pl+.1)*(N<=600&&N<O?1.04:1.15);ch.set(Se,fe)')
  // The scene already rebuilds the shell in its resize observer. Resolve
  // orientation there so the game adapter, clock and 3D canvas stay alive.
  scene=replaceOnce(scene,'J=document.querySelector(".machine")?.dataset.forme',
    'J=innerWidth>innerHeight?"large":innerWidth<=600?"haut":document.querySelector(".machine")?.dataset.forme')
  // Blob URLs in the offline editor have no relative directory. Studio embeds all assets.
  const bundled=replaceOnce(read('console.js'),"const ICI = new URL('.', import.meta.url);","const ICI = location.protocol==='blob:'?null:new URL('.', import.meta.url);")
  const core=replaceOnce(bundled,"import(new URL('console-3d-scene.js?v=' + V, ICI).href)","import(document.querySelector('#scene').textContent)")
  const inline=x=>JSON.stringify(x).replaceAll('<','\\u003c')
  return `<!DOCTYPE html><html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${game.title.replaceAll('&','&amp;')}</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f5f1;color:#262624;text-align:center;font:13px/1.5 ui-monospace,monospace}
main{width:min(100%,1150px,136vh);margin:auto}p{margin:8px auto;padding:0 12px}nav button{font:inherit;background:none;border:0;text-decoration:underline;padding:12px;cursor:pointer}
.console-chonk.en-3d .cc-hote{height:min(78dvh,65vw);min-height:320px;aspect-ratio:auto}
@media(max-width:600px){.console-chonk.en-3d .cc-hote{height:min(75dvh,158vw)}}
@media(max-width:600px){
  main .console-chonk:not(.en-3d) .machine{width:min(100%,342px);padding:10px 6px 12px}
  main .console-chonk:not(.en-3d) .cadre{width:100%;padding:5px}
  main .console-chonk:not(.en-3d) .cadre canvas{width:100%;height:auto;aspect-ratio:10/9}
  main .console-chonk .manette{padding:0 4px}
  main .console-chonk .croix{--u:44px;flex-shrink:0}
  main .console-chonk .machine button{min-width:44px;min-height:44px}
  main .console-chonk .machine [data-k=start]{padding:4px;font-size:10px;letter-spacing:0}
  main .console-chonk .actions{gap:6px}
  main .console-chonk .actions button{width:46px}
  nav button{min-height:44px;min-width:44px}
}
#strike{display:block;margin:6px auto 0;background:#242427;color:#fff;border:0;border-radius:22px;padding:0 24px;min-height:44px;font:700 13px ui-monospace,monospace;touch-action:manipulation;cursor:pointer}
#strike[hidden]{display:none}#strike:active{transform:translateY(2px);background:#4b4b50}
#radio{position:fixed;inset:auto 0 0;margin:auto auto max(10px,env(safe-area-inset-bottom));width:min(94vw,480px);padding:14px;z-index:20;background:#fff9de;color:#1a2137;border:3px solid currentColor;box-shadow:0 4px #1a2137;text-align:left;font:700 16px/1.35 ui-monospace,monospace;overflow-wrap:anywhere;cursor:pointer}
#radio:not([hidden]){display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;min-height:110px;align-items:center}
#radio #line{display:block;white-space:normal;overflow-wrap:anywhere}
#radio canvas{image-rendering:pixelated;width:52px;height:52px}
#radio b,#radio small{display:block;color:#894425;font-size:12px}
#radio small{margin-top:5px}
@media(orientation:landscape) and (max-height:500px){
  body:has(.en-3d){display:grid;grid-template-columns:auto auto;justify-content:center;align-items:center}
  body:has(.en-3d) main{grid-column:1/-1;width:min(100vw,150dvh)}
  body:has(.en-3d) #help{grid-column:1/-1;grid-row:2;margin:0 auto;font-size:12px;line-height:16px}
  body:has(.en-3d) nav{grid-row:3;grid-column:1/-1;display:flex;justify-content:center}
  body:has(.en-3d) nav button{min-height:44px;padding:4px 10px}
  body:has(.en-3d) #strike:not([hidden]){grid-column:1;grid-row:3;margin:0 6px 0 auto}
  body:has(.en-3d) #strike:not([hidden])~nav{grid-column:2;justify-content:flex-start}
  main .console-chonk.en-3d .cc-hote{height:calc(100dvh - 78px);min-height:0}
}
main .console-chonk.en-3d .cc-hote:focus-within{outline:none}
main .console-chonk.en-3d .cc-hote canvas:focus-visible{outline:2px solid #252525;outline-offset:-3px;box-shadow:none}
</style><main></main><button hidden id=strike type=button></button><p id=help></p><button type="button" id="radio" hidden><canvas width="13" height="13"></canvas><span><b></b><span id="line"></span><small></small></span></button><nav><button id=talk type=button hidden></button><button id=view></button><button id=audio aria-pressed=true></button></nav>
<script type="text/plain" id=scene>data:text/javascript;base64,${Buffer.from(scene).toString('base64')}</script>
<script type=module>
${core}
${effectStrip}
${livingWorld}
${sceneBook}
${lifeLayer}
${conversation}
${counted}
const studioGame=${inline(game)}, fr=navigator.language.startsWith('fr')
document.documentElement.lang=fr?'fr':'en'
const portrait=matchMedia('(max-width: 600px) and (orientation: portrait)').matches
const flat=location.hash==='#flat'||(location.hash!=='#3d'&&portrait)
document.querySelector('#audio').textContent=fr?'Son ON':'Audio ON'
const view=document.querySelector('#view')
view.onclick=()=>{location.hash=flat?'3d':'flat';location.reload()}
const adapter=(${game.heroName?`(${withBirth})(${cartridge},${birthSequence})`:cartridge})(studioGame,(${physics}),(${painter}),${inline(skies)},fr)
window.consoleGame=await monter(document.querySelector('main'),{jeu:adapter,titre:studioGame.title,clavier:{portee:'page'},modele:{vue:flat?'plat':'3d',coque:studioGame.skin.shell,forme:studioGame.skin.form||'auto'},accessoires:{...studioGame.skin,cartridgeTitle:studioGame.title,antenne:studioGame.skin.antenna!==false,breloque:studioGame.skin.charm}})
if(studioGame.skin.paint)document.querySelector('.console-chonk').style.setProperty('--corps',studioGame.skin.paint)
view.textContent=flat?'3D':fr?'Vue plate':'Flat view'
if(!flat&&consoleGame.etat().moteur==='plat')view.hidden=true
</script><!--
${read("THREE-LICENSE.txt")}
--></html>`
}
export async function browser(){
  return previewBrowser()
}
const decode=url=>Buffer.from(url.split(',')[1],'base64')
export async function board(dir,game,shared){
  const {timeline,report}=run(game,true), b=shared||await browser()
  let p
  try{
    p=await b.newPage({offline:true})
    await p.addScriptTag({content:[physics,effectStrip,livingWorld,sceneBook,lifeLayer,counted,painter].join('\n')})
    const sim=physics(game)
    const frames=game.worlds.map((_,l)=>timeline.find(s=>s.l===l&&s.x>=sim.levels[l].intro+160)||null)
    const hit=timeline.findIndex(s=>s.spark===12)
    const start=timeline.findLastIndex((s,i)=>s.attack===22&&i<=hit)
    const combat=start<0?[]:timeline.slice(Math.max(0,start-7),hit+15)
    const data=await p.evaluate(({game,skies,frames,combat})=>{
      const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a.getContext('2d')}
      const sim=physics(game), single=canvas(160,144), art=painter(single,game,sim,skies,true)
      const board=canvas(960,432*Math.ceil(game.worlds.length/2))
      board.imageSmoothingEnabled=false
      frames.forEach((s,i)=>{
        if(!s)s={...sim.fresh(i),x:sim.levels[i].intro+160}
        art.paint(s);board.drawImage(single.canvas,i%2*480,Math.floor(i/2)*432,480,432)
      })
      const poses=canvas(640,216), brush=painter(poses,game,sim,skies,true)
      const animation=[]
      for(let f=0;f<10;f++){
        poses.fillStyle='#eeeae1';poses.fillRect(0,0,640,216)
        game.frames.forEach((g,i)=>brush.sprite(g,32+i*64,62,3,1,true))
        brush.sprite(game.frames[f],120,182,6,1,true)
        brush.sprite(game.enemy[f%2],314,180,5)
        brush.sprite(game.boss[f%2],507,182,6)
        const bytes=poses.getImageData(0,0,640,216).data
        let out=''
        for(let i=0;i<bytes.length;i+=16000)out+=String.fromCharCode(...bytes.subarray(i,i+16000))
        animation.push(btoa(out))
      }
      const attacks=combat.map(s=>{
        art.paint(s)
        const bytes=single.getImageData(0,0,160,144).data
        let out=''
        for(let i=0;i<bytes.length;i+=16000)out+=String.fromCharCode(...bytes.slice(i,i+16000))
        return btoa(out)
      })
      return {screens:board.canvas.toDataURL(),animation,attacks}
    },{game,skies,frames,combat})
    const attack=data.attacks.length?join(dir,'attack.png'):null
    if(attack)writeFileSync(attack,encoderAPNG(160,144,data.attacks.map(x=>Buffer.from(x,'base64')),data.attacks.map(()=>42)))
    const screens=join(dir,'screens.png'),poses=join(dir,'poses.png')
    writeFileSync(screens,decode(data.screens))
    const parts=data.animation
    writeFileSync(poses,encoderAPNG(640,216,parts.map(x=>Buffer.from(x,'base64')),Array(10).fill(170)))
    writeFileSync(join(dir,'playtest.json'),JSON.stringify(report,null,2))
    return {screens,poses,report,...(attack?{attack,attackFrames:combat.length}:{})}
  }finally{if(shared)await p?.close();else await b.close()}
}
// On Windows, headless WebGPU can return identical blank frames even when
// the renderer is drawing. Select WebGL2 only for the poster and GIF tab.
export function previewURL(page,platform=process.platform){
  const url=pathToFileURL(page)
  if(platform==='win32')url.searchParams.set('webgl','1')
  return url.href
}
export async function exportStudio(dir,checked,{htmlOnly=false,includeDialogue=false,progress=()=>{},signal}={}){
  const {game,input,derived}=checked
  signal?.throwIfAborted()
  const page=join(dir,'index.html'),poster=join(dir,'poster.png'),gif=join(dir,'trailer.gif')
  writeFileSync(page,html(game))
  const creation=join(dir,'creation.json')
  writeFileSync(creation,JSON.stringify(input,null,2))
  const dialogue=join(dir,'dialogue.json')
  const extra=game.heroName&&!game.blocks?{birth:exportBirth(dir,game)}:{}
  if(includeDialogue){
    writeFileSync(dialogue,JSON.stringify(game.book,null,2))
    extra.dialogue=dialogue
  }
  if(htmlOnly)return {dir,page,creation,...extra,derived,engine:'not-tested',report:run(game).report}
  await progress(8,'HTML and JSON saved, starting the browser')
  const b=await browser()
  const abort=()=>{b.close().catch(()=>{})}
  signal?.addEventListener('abort',abort,{once:true})
  let preview,engine,frames
  try{
    signal?.throwIfAborted()
    await progress(18,'Drawing worlds, poses and combat')
    preview=await board(dir,game,b)
    await progress(40,'Rendering the 3D console')
    const p=await b.newPage({offline:true,viewport:{width:800,height:640},locale:'fr-FR'})
    p.on('pageerror',err=>console.error(err.message))
    p.setDefaultTimeout(180000)
    await p.addInitScript(()=>{
      const next=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=fn=>{
        if(fn.name==='image'){
          window.advanceCartridge=dt=>fn((window.studioClock+=dt*1000))
          if(window.captureStudioFrame)return 0
          return next(t=>{if(!window.captureStudioFrame){window.studioClock=t;fn(t)}})
        }
        return next(t=>{
          fn(t)
          if(fn.name==='B8'&&window.captureStudioFrame)window.captureStudioFrame(document.querySelector('.cc-hote canvas'))
        })
      }
    })
    await p.goto(previewURL(page))
    await p.waitForFunction(()=>window.consoleGame)
    engine=await p.evaluate(()=>consoleGame.etat().moteur)
    if(engine==='plat')throw Error('3D unavailable for poster. HTML ready at '+page)
    // Let the opening sequence finish, then let the title reach the 3D display.
    await p.waitForFunction(()=>consoleGame.etat().jeu.birthFrame==null)
    const firstTitleFrame=await p.evaluate(()=>consoleGame.etat().scene.rendu)
    await p.waitForFunction(first=>consoleGame.etat().scene.rendu>=first+3,firstTitleFrame)
    await p.screenshot({path:poster})
    await progress(58,'Poster saved, capturing gameplay')
    // Sample the renderer immediately after each draw, before swap-chain release.
    // Virtual dates advance by 15 physics steps per capture. Gameplay still goes
    // through the cartridge's public keyboard input, including deaths and retries.
    const {inputs}=run(game,true)
    await p.evaluate(inputs=>{
      window.recordShots=[]
      const key=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code}))
      const tap=code=>{key('keydown',code);key('keyup',code)}
      document.querySelector('#audio').click()
      tap('Enter');key('keydown','ArrowRight')
      let i=0
      window.captureStudioFrame=canvas=>{
        if(recordShots.length>=24)return
        const rect=canvas.getBoundingClientRect()
        const frame=document.createElement('canvas')
        frame.width=600;frame.height=Math.round(600*rect.height/rect.width)
        const ctx=frame.getContext('2d')
        ctx.fillStyle='#f6f5f1';ctx.fillRect(0,0,600,frame.height)
        ctx.drawImage(canvas,0,0,600,frame.height)
        recordShots.push(frame.toDataURL())
        for(let q=0;q<15;q++){
          const k=inputs[i++]||{}
          if(k.a)tap('Space')
          if(k.b)tap('KeyX')
          if(k.attack)tap('KeyC')
          window.advanceCartridge(1/60)
        }
      }
    },inputs.slice(0,360))
    await p.waitForFunction(()=>window.recordShots.length===24,null,{polling:250})
    frames=(await p.evaluate(()=>recordShots)).map(decode)
    if(new Set(frames.map(f=>f.toString('base64'))).size<3)throw Error('Static capture')
  }finally{
    signal?.removeEventListener('abort',abort)
    await b.close()
  }
  signal?.throwIfAborted()
  await progress(84,'Encoding the animated GIF')
  await encodeGIF(frames,gif,{signal})
  return {dir,page,creation,...extra,poster,gif,engine,derived,...preview}
}
