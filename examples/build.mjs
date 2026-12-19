import {lifeLayer,sceneBook} from '../studio/life.js'
import {livingWorld} from '../studio/landscape.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {design,prepare,skies} from '../studio/design.js'
import {html} from '../studio/export.js'
import {effectStrip} from '../studio/effects.js'
import {counted,painter} from '../studio/art.js'
import {physics} from '../studio/physics.js'
import {run,canCrossChasm} from '../studio/robot.js'

const files=name=>new URL(name,import.meta.url)
const entries=[
  ['pulse','Rythme','Frappe sur le temps pour faire surgir les marches. Enchaîne les temps justes pour multiplier les points de collecte.','Orbe','#65e8c1'],
  ['rift','Gravité','Inverse le sol et le plafond pour saisir le premier losange en hauteur. Garde une inversion pour le gouffre.','Lame','#ff9965'],
  ['reef','Tir et parade','Renvoie les boulets, puis décoche tes flèches. Le dernier gardien ne cède que sous les coups de ton arme.','Arc','#ffcc5f']
]
const games=entries.map(([id])=>{
  const input=design.parse(JSON.parse(readFileSync(files(id+'.json'))))
  const {game,errors}=prepare(input)
  if(errors)throw Error(errors.join(', '))
  if(!run(game).report.won)throw Error(id+' failed playtest')
  writeFileSync(files(id+'.html'),html(game))
  return game
})
function gallery(games,skies){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const button=document.querySelector('button')
  const plays=games.map((game,i)=>{
    const sim=physics(game),state=sim.fresh(),steps=run(game,true).inputs
    const ctx=document.querySelectorAll('canvas')[i].getContext('2d')
    const brush=painter(ctx,game,sim,skies,true)
    let step=0
    function next(){
      if(step===steps.length){Object.assign(state,sim.fresh());step=0}
      sim.step(state,steps[step++])
    }
    const start=[48,56,41][i]
    for(let n=0;n<start;n++)next()
    brush.paint(state)
    return n=>{while(n-->0)next();brush.paint(state)}
  })
  let paused=reduced.matches,prev=0,raf
  const loop=t=>{
    const n=Math.min(5,Math.floor((t-prev)*.06))
    if(n>=2){for(const play of plays)play(n);prev=t-(t-prev)% (1000/60)}
    raf=requestAnimationFrame(loop)
  }
  function toggle(value){
    paused=value;cancelAnimationFrame(raf)
    button.textContent=paused?'Animer les aperçus':'Suspendre les aperçus'
    if(!paused){prev=performance.now();raf=requestAnimationFrame(loop)}
  }
  reduced.onchange=()=>toggle(reduced.matches)
  button.onclick=()=>toggle(!paused)
  toggle(paused)
}
const inline=data=>JSON.stringify(data).replaceAll('<','\\u003c')
const sections=entries.map(([id,genre,description,weapon,accent],i)=>`
<article style="--ink:${accent}">
<header><span>0${i+5} / ${genre}</span><span>${weapon}</span></header>
<canvas width="160" height="144" aria-label="Partie automatique de ${games[i].title}"></canvas>
<h2>${games[i].title}</h2><p>${description}</p>
<nav><a href="${id}.html" aria-label="Jouer à ${games[i].title}">Jouer</a><a href="${id}.json" download aria-label="Télécharger ${games[i].title} en JSON">Projet JSON</a></nav>
</article>`).join('')
writeFileSync(files('GALERIE.html'),`<!doctype html>
<html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cartouches / Chonk Studio</title>
<style>
*{box-sizing:border-box}body{background:#101116;color:#fbf8ef;margin:0;font:16px/1.45 system-ui,sans-serif}
main{width:min(1160px,94%);margin:0 auto;padding:32px 0}
header,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.brand,article header,footer{font:600 14px/1.5 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.055em}
h1{font-size:clamp(42px,6.6vw,88px);line-height:1;letter-spacing:-.06em;margin:28px 0 34px}
section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(16px,3vw,40px)}
article{border-top:3px solid var(--ink);display:flex;flex-direction:column}
article header{padding:12px 0;color:var(--ink)}canvas{display:block;width:100%;height:auto;image-rendering:pixelated}
h2{font-size:clamp(21px,2.1vw,30px);letter-spacing:-.04em;margin:18px 0 6px}
p{margin:0 0 22px;color:#ceced7;max-width:44ch}
nav{margin-top:auto}a,button{font:600 15px/1.3 system-ui;color:inherit;cursor:pointer;background:none;padding:12px 0;text-underline-offset:5px;border:none}
nav a:first-child{background:var(--ink);color:#101116;text-decoration:none;padding:12px 26px}
button{text-decoration:underline}a:focus-visible,button:focus-visible{outline:3px solid white;outline-offset:4px}
footer{border-top:1px solid #474956;margin-top:32px;padding:18px 0;color:#dddde6;font-size:12px}
@media(max-width:800px){main{width:min(90%,460px)}section{grid-template-columns:1fr;gap:40px}.brand{font-size:12px}button{font-size:14px}}
</style>
<main><header><span class="brand">Chonk Studio</span><button type="button">Suspendre les aperçus</button></header>
<h1>Trois cartouches</h1><section>${sections}</section>
<footer><span>Entrée / Jouer et pause</span><span>Flèches / Marcher</span><span>Espace / Sauter</span><span>X / Pouvoir</span><span>C / Arme</span></footer>
</main><script>
${[physics,canCrossChasm,run,effectStrip,livingWorld,lifeLayer,sceneBook,counted,painter].join('\n')}
(${gallery})(${inline(games)},${inline(skies)})
</script></html>`)
