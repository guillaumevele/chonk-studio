import {lifeLayer,sceneBook,conversation} from './life.js'
import {livingWorld} from './landscape.js'
import {html} from './export.js'
import {physics} from './physics.js'
import {effectStrip} from './effects.js'
import {counted,painter} from './art.js'
import {run,canCrossChasm} from './robot.js'
import {skies} from './design.js'

// No file access and no service required in the downloaded workshop.
// Only fixed choices and a bounded title can replace fields in a validated cartridge.
function edit(base,template,skies){
 const $=id=>document.getElementById(id)
 const fr=navigator.language.startsWith('fr')
 const t=(en,frText)=>fr?frText:en
 document.documentElement.lang=fr?'fr':'en'
 if(fr)for(const e of document.querySelectorAll('[data-fr]'))e.textContent=e.dataset.fr
 const {frames,encounters,...input}=base
 const title=$('title'), weapon=$('weapon'),shell=$('shell'),sky=$('sky'),level=$('level')
 const style=$('style'),hour=$('hour'),water=$('water')
 style.value=base.blocks?'blocks':base.oneButton?'run':'classic'
 for(let i=0;i<24;i++)hour.add(new Option(String(i).padStart(2,'0')+':00',i))
 const loadWorld=()=>{
   const w=input.worlds[+level.value]
   sky.value=w.sky;hour.value=w.hour??''
   water.value=w.water===undefined?'':String(w.water)
 }
 title.value=base.title
 weapon.value=base.weapon?.kind||'none'
 base.worlds.forEach((w,i)=>level.add(new Option((i+1)+'   '+w.name,i)))
 const names={dawn:'Aube',polar:'Polaire',night:'Nuit',violet:'Violet',mint:'Menthe',ember:'Braise'}
 for(const name of Object.keys(skies))sky.add(new Option(fr?names[name]:name[0].toUpperCase()+name.slice(1),name))
 loadWorld()
 let clip=[],brush,current,stamp=0,stopped=false,valid=false
 const ctx=$('display').getContext('2d')
 function save(data,type,name){
   const url=URL.createObjectURL(new Blob([data],{type}))
   const link=document.createElement('a')
   link.href=url;link.download=name;link.click()
   setTimeout(()=>URL.revokeObjectURL(url),20000)
 }
 function update(){
   const i=+level.value
   if(style.value==='classic'){delete input.oneButton;delete input.blocks}
   else{input.oneButton=true;input.blocks=style.value==='blocks'}
   weapon.disabled=!!input.oneButton
   $('light').disabled=weapon.disabled||weapon.value==='none'
   const w=input.worlds[i]
   if(hour.value==='')delete w.hour
   else w.hour=Number(hour.value)
   if(water.value==='')delete w.water
   else w.water=water.value==='true'
   if(weapon.value==='none')delete input.weapon
   else input.weapon={...base.weapon,kind:weapon.value}
   input.skin={...base.skin}
   if(shell.value!=='stock'){input.skin.shell=shell.value;delete input.skin.paint}
   input.worlds[i].sky=sky.value
   input.inks=[...base.inks]
   input.inks[2]=$('accent').value
   if(input.weapon)input.weapon.color=$('light').value
   current={...input,frames,encounters,book:sceneBook(input)}
   const sim=physics(current),{report,timeline}=run(current,true)
   const take=timeline.filter(s=>s.l===i&&s.x>=sim.levels[i].intro)
   const strike=take.findIndex(s=>s.attack===22)
   const pos=strike<0?0:Math.max(0,strike-32)
   clip=take.slice(pos,pos+190)
   brush=painter(ctx,current,sim,skies,fr)
   valid=report.won&&!!clip.length
   $('test').textContent=valid?t('Robot cleared ','Robot arrivé en ')+report.seconds.toLocaleString(fr?'fr':'en')+' s'+(report.combat?'   /   '+counted(report.combat.hits,fr,t('hit','impact')):''):t('Robot stopped. Try another weapon.','Robot bloqué. Essaie une autre arme.')
   $('play').disabled=$('html').disabled=!valid
   stamp=performance.now()
   brush.paint(clip[0]||sim.fresh(i))
 }
 function draw(now){
   if(!stopped&&clip.length)brush.paint(clip[Math.floor((now-stamp)*.045)%clip.length]||clip[0])
   requestAnimationFrame(draw)
 }
 function gamePage(){
   if(!$('settings').reportValidity())return
   input.title=title.value.trim()
   current.title=input.title;current.book=sceneBook(input)
   const safe=JSON.stringify(current).replaceAll('<','\\u003c')
   return template[0]+input.title.replaceAll('&','&amp;')+template[1]+safe+template[2]
 }
 title.oninput=()=>title.setCustomValidity(!title.value.trim()||/[<>\x00-\x1f]/.test(title.value)?t('Enter a plain title.','Saisis un titre simple.'):'')
 level.onchange=()=>{loadWorld();update()}
 style.onchange=hour.onchange=water.onchange=update
 $('accent').value=input.inks[2]
 $('light').value=input.weapon?.color||input.inks[2]
 weapon.onchange=sky.onchange=shell.onchange=$('accent').onchange=$('light').onchange=update
 $('pause').onclick=()=>{
   stopped=!stopped
   $('pause').textContent=stopped?t('Resume','Reprendre'):'Pause'
   if(!stopped)stamp=performance.now()
 }
 $('settings').onsubmit=e=>{
   e.preventDefault()
   const page=gamePage()
   if(!page||!valid)return
   const url=URL.createObjectURL(new Blob([page],{type:'text/html;charset=utf-8'}))
   window.open(url,'_blank','noopener')
   setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
 $('html').onclick=()=>{const page=gamePage();if(valid&&page)save(page,'text/html;charset=utf-8','game.html')}
 $('json').onclick=()=>{if(gamePage())save(JSON.stringify(input,null,2),'application/json','creation.json')}
 update()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)$('pause').click()
 requestAnimationFrame(draw)
}
export function workshop({game,input}){
 const safe=x=>JSON.stringify(x).replaceAll('<','\\u003c')
 const source=html(game)
 const escaped=game.title.replaceAll('&','&amp;')
 const tag='<title>'+escaped+'</title>'
 const split=source.indexOf(tag)+7, at=source.indexOf('const studioGame='+safe(game))+17
 if(!source.includes(tag)||at<17)throw Error('Missing game template anchor')
 const template=[source.slice(0,split),source.slice(split+escaped.length,at),source.slice(at+safe(game).length)]
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chonk Studio</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f5f1;color:#21201f;font:16px -apple-system,BlinkMacSystemFont,Arial,sans-serif}
main{width:min(1020px,92vw);margin:4vh auto 0}header,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{border-bottom:2px solid;padding:12px 0 18px;font-size:23px;letter-spacing:-1px}
small,footer,output{font:12px ui-monospace,monospace;letter-spacing:0}
article{display:grid;grid-template-columns:1.15fr 1fr;gap:7%;align-items:center;margin:36px 0}
canvas{display:block;width:100%;height:auto;image-rendering:pixelated;background:#272637;border:9px solid #252428;border-radius:16px}
h1{font-size:clamp(34px,4vw,51px);line-height:1;letter-spacing:-.055em;margin:0 0 22px}
label{display:block;font-weight:600;font-size:14px;min-width:0;flex:1}
input[type=color]{padding:4px;cursor:pointer}input,select,button{font:inherit;color:inherit}input,select{width:100%;border:1px solid #b1b1aa;border-radius:7px;background:#fff;height:44px;padding:0 10px;margin:6px 0 15px;font-size:16px;font-weight:400;text-overflow:ellipsis}
button{border:0;cursor:pointer;background:transparent;text-decoration:underline;text-underline-offset:3px;min-height:44px}
button:disabled{opacity:.5;cursor:default}#play{font-weight:bold;width:100%;text-decoration:none;background:#fe642e;color:#221b14;border-radius:8px;margin:6px 0;height:52px}
#test{font-weight:bold}footer{border-top:1px solid #bfbeb6;padding:18px 0;line-height:1.6}
@media(max-width:740px){main{margin:0 auto}article{display:flex;flex-direction:column;gap:12px;margin:16px 0}form,section{width:100%}canvas{width:min(66vw,320px);margin:auto}h1{font-size:32px;margin:0 0 14px}small{font-size:11px}}
</style>
<main><header><b>Chonk Studio</b><small data-fr="ATELIER LOCAL  /  01">LOCAL WORKSHOP  /  01</small></header>
<article><section><canvas id="display" width="160" height="144" aria-label="Robot replay"></canvas>
<div class="row"><output aria-live="polite" id="test"></output><button type="button" id="pause">Pause</button></div></section>
<form id="settings"><h1 data-fr="À toi de jouer">Make it yours</h1>
<label><span data-fr="Titre du jeu">Game title</span><input id="title" maxlength="22" required></label>
<label><span data-fr="Action">Action</span><select id="style"><option value="classic" data-fr="Plateformes et pouvoirs">Platforms and powers</option><option value="blocks" data-fr="Course en blocs · une touche">Block run · one button</option><option value="run" data-fr="Course illustrée · une touche">Illustrated run · one button</option></select></label>
<div class="row"><label><span data-fr="Arme">Weapon</span><select id="weapon"><option value="blade" data-fr="Lame">Blade</option><option value="bow" data-fr="Arc">Bow</option><option value="orb" data-fr="Orbe">Orb</option><option value="none" data-fr="Sans arme">Unarmed</option></select></label>
<label><span data-fr="Coque">Shell</span><select id="shell"><option value="stock" data-fr="Originale">Original</option><option value="noire" data-fr="Noire">Black</option><option value="blanche" data-fr="Blanche">White</option></select></label></div>
<div class="row"><label><span data-fr="Monde à modifier">Edit world</span><select id="level"></select></label><label><span data-fr="Ciel">Sky</span><select id="sky"></select></label></div>
<div class="row"><label><span data-fr="Heure locale">Local time</span><select id="hour"><option value="" data-fr="Automatique">Automatic</option></select></label>
<label><span data-fr="Eau">Water</span><select id="water"><option value="" data-fr="Automatique">Automatic</option><option value="true" data-fr="Présente">On</option><option value="false" data-fr="Absente">Off</option></select></label></div>
<div class="row"><label><span data-fr="Couleur du héros">Hero colour</span><input id="accent" type="color"></label><label><span data-fr="Éclat de l’arme">Weapon glow</span><input id="light" type="color"></label></div>
<button id="play" data-fr="Jouer sur la console">Play on the console</button>
<div class="row"><button id="html" type="button" data-fr="Enregistrer le jeu">Save game</button><button id="json" type="button" data-fr="Projet modifiable">Editable project</button></div></form></article>
<footer data-fr="Le robot rejoue un extrait du monde choisi. La partie démarre au premier monde. Garde le JSON pour reprendre ton projet avec un agent.">The robot replays a section of the selected world. Play starts in world one. Keep the JSON to continue with an agent.</footer></main>
<script>${physics}
${canCrossChasm}
${run}
${effectStrip}
${livingWorld}
${sceneBook}
${lifeLayer}
${conversation}
${counted}
${painter}
(${edit})(${safe({...input,frames:game.frames,encounters:game.encounters,enemy:game.enemy,boss:game.boss})},${safe(template)},${safe(skies)})</script></html>`
}
