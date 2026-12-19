import {courses} from './adventure.js'
import {sceneBook} from './life.js'
import {z} from 'zod'
import {readFileSync} from 'node:fs'
import {run} from './robot.js'
import {nameField} from './identity.js'
const sprite=name=>JSON.parse(readFileSync(new URL('../kit/sprites/'+name+'.json',import.meta.url))).grille
const color=z.string().regex(/^#[0-9a-f]{6}$/i)
const word=z.string().trim().min(1).max(22).regex(/^[^<>\x00-\x1f]+$/u)
const pair=z.array(word).length(2)
const pixels=z.array(z.string().regex(/^[.0123]{8,18}$/)).min(8).max(16)
// These dimensions and the centre pin match the raised blocks on the 3D shell.
const badge=z.array(z.string().regex(/^[.x]{7}$/)).length(5)
const pendant=z.array(z.string().regex(/^[.x]{5}$/)).length(4)
function attached(rows){
  if(rows[0][2]!=='x')return false
  const queue=[[0,2]],seen=new Set()
  for(const [y,x] of queue){
    if(rows[y]?.[x]!=='x'||seen.has(y*5+x))continue
    seen.add(y*5+x)
    queue.push([y,x+1],[y,x-1],[y-1,x],[y+1,x])
  }
  return seen.size===rows.join('').split('x').length-1
}
const trackLegend='6 to 14 events. g short gap, G wide gap, p stepping stone, ! spikes, w patrol, f flying enemy, h hopping enemy, c crystal or cannon, . rest, X chasm for magnet, beat or gravity. Match heights length.'
const motion=z.enum(['kite','whale','windmill','manta','volcano','moth','jelly','comet','pulse'])
const sky=z.enum(['dawn','polar','night','violet','mint','ember'])
const seedValue=z.number().int().min(0).max(4294967295)
const score=z.object({
  seed:seedValue,mode:z.enum(['dorian','major','minor','mixolydian']),tempo:z.union([z.literal(75),z.literal(90),z.literal(100),z.literal(120)]),
  bass:z.array(z.number().int().min(0).max(90)).length(16),drums:z.array(z.number().int().min(0).max(2)).length(16)
}).strict()
const direction=z.object({
  seed:seedValue.optional(),rules:z.object({mirror:z.boolean(),glint:z.number().int().min(2).max(6),phase:z.number().int().min(0).max(3)}).strict().optional(),
  theme:word,materials:z.array(word).min(1).max(4),sky,light:z.enum(['moon','daybreak','sunset']),
  palette:z.array(color).length(16).describe('16 slots. Sky 0..3, shadow and light 4..9, ink, bark, leaf, rim, gold and snow 10..15.'),
  motifs:z.array(z.object({name:word,pixels}).strict()).length(3),
  surprises:z.array(motion).min(3).max(6).describe('One distinct animated reveal per world, in order.')
}).strict()
const world=z.object({
  biome:z.enum(['snow','desert','ocean','forest','city','volcano','space','night','kitchen','library','museum','workshop','metro','club','hall','garden']).optional(),
  weather:z.literal('rain').optional(),
  hour:z.number().int().min(0).max(23).optional().describe('Local hour. Night from 20 to 5 mutes the music, keeping cues.'),
  water:z.boolean().optional().describe('Shallow water on the opening stretch. Automatic on coasts.'),
  motif:z.enum(['teapot','lilies','moonrise','reef','mist']).optional().describe('Animated setting, also inferred from French and English world names. For an underwater reef choose reef with polar sky. For a foggy harbour choose mist with night sky. Draw your own landmark for other ideas.'),
  seed:z.number().int().min(0).max(4294967295).optional().describe('Stable scenery seed. Keep sky, motion and world name to reproduce the same weather, layers and resident.'),
  motion:motion.optional().describe('Animated local wildlife or scenery. Pick a different one for each world.'),
  landmark:pixels.optional().describe('Optional original scenery in .0123 using the hero grid limits. Draw a tower, island or other silhouette. Decorative only.'),
  name:word,sky,
  far:z.enum(['clouds','planets','aurora','sun','moon','gears']),
  near:z.enum(['city','peaks','ships','clocks','crystals','towers']),
  track:z.string().regex(/^[.gGpwfhc!X]{6,14}$/).describe(trackLegend),
  heights:z.string().regex(/^[0123]{6,14}$/),
  music:z.array(z.number().int().min(0).max(90)).min(4).max(16)
}).strict()
export const design=z.object({
  challenge:z.enum(Object.keys(courses)).optional().describe('Opening interaction. Remove for the original power challenge.'),
  storyReview:z.array(z.enum(['setting','hero','mission','prop'])).min(1).max(4).optional(),
  story:z.object({
    subject:word,action:z.array(z.string().trim().min(1).max(64).regex(/^[^<>\x00-\x1f]+$/u)).length(2),effect:z.enum(['send','lift','pulse','break','light','mend']),prop:pixels
  }).strict().optional().describe('Hero, French and English action, target response and interactive object for the opening challenge.'),
  oneButton:z.boolean().optional().describe('Run automatically and jump with A. Music places the obstacles. Replaces combat and power challenges.'),
  blocks:z.boolean().optional().describe('Test the rhythm run with rectangles before drawing sprites.'),
  score:score.optional().describe("Synthesized theme. The melody stays editable in each world music array."),
  direction:direction.optional().describe('Editable art direction. World landmark, motion and a different sky override it locally.'),
  requirePower:z.boolean().optional().describe('Repeat the opening challenge until the player earns a mark with B. Rhythm requires an on-beat mark.'),
  heroName:nameField.optional().describe('Display name for a materialised hero, enables the hatching intro. Generate pixels with start.identity or edit.identity.'),
  title:word,ending:pair,power:z.enum(['saber','magnet','ice','gravity','beat']),
  weapon:z.object({
    kind:z.enum(['blade','bow','orb']).describe('C attacks independently of the B power. Close slash, straight arrow or arcing light.'),
    color:color.optional(),cooldown:z.number().int().min(30).max(90).optional(),
    poses:z.array(pixels).length(3).optional().describe('Three hero grids, wind-up, release, recovery. Match hero size and keep the feet anchored.')
  }).strict().optional(),
  hero:pixels,poses:z.array(pixels).length(9).optional(),
  enemy:z.array(pixels).length(2).optional(),boss:z.array(pixels).length(2).optional(),
  inks:z.array(color).length(4),
  skin:z.object({
    form:z.enum(['auto','large','haut']).optional().describe('Adaptive, landscape or portrait console body.'),
    antenna:z.boolean().optional(),
    badge:badge.optional().describe('Front and back relief. Five rows of seven x or . characters.'),
    pendant:pendant.optional().describe('Charm relief. Four rows of five x or . characters. Centre of first row attaches to ring. Connect all x by edges.'),
    shell:z.enum(['noire','blanche']).default('noire'),paint:color.optional(),
    finish:z.enum(['matte','gloss']),pattern:z.enum(['stripes','dots','plain']),
    charm:z.boolean(),outfit:z.enum(['scarf','crown','visor','band','none'])}).strict(),
  worlds:z.array(world).min(3).max(6)
}).strict()
function L(c){
  return c.slice(1).match(/../g).reduce((a,v,i)=>{
    const x=parseInt(v,16)/255
    return a+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  },0)
}
export const ratio=(a,b)=>+((Math.max(L(a),L(b))+.05)/(Math.min(L(a),L(b))+.05)).toFixed(2)
function check(frames,key,errors){
  const first=frames[0], w=first[0].length,h=first.length
  const area=a=>a.join('').replaceAll('.','').length
  if(area(first)<16||new Set(first.join('').replaceAll('.','')).size<2)errors.push(key+' needs at least 16 solid pixels and 2 inks')
  for(const [i,f] of frames.entries()){
    if(f.length!==h||f.some(r=>r.length!==w)){errors.push(key+' '+i+' use '+w+' x '+h);continue}
    const overlap=f.reduce((a,r,y)=>a+[...r].filter((v,x)=>v!=='.'&&first[y][x]!=='.').length,0)
    if(overlap<.63*Math.max(area(first),area(f)))errors.push(key+' '+i+' silhouette shifts too far')
    if(i&&f.join('')===frames[i-1].join(''))errors.push(key+' '+i+' identical adjacent frames')
  }
}
function derive(a){
  const h=a.length,w=a[0].length,blank='.'.repeat(w)
  const shift=(row,d)=>d<0?row.slice(1)+'.':d>0?'.'+row.slice(0,-1):row
  const stride=d=>a.map((r,i)=>shift(r,i>=h-2?d:i<h/2?-d:0))
  const crouch=[blank,...a.slice(0,h-2),a[h-1]]
  const tuck=[...a.slice(0,h-3),shift(a[h-2],1),shift(a[h-1],-1),blank]
  const fall=a.map((r,i)=>shift(r,i<h/2?1:0))
  const win=[...a.slice(1),blank]
  return [a,crouch,stride(1),crouch,stride(-1),a,tuck,fall,a.map(r=>r.replaceAll('2','3')),win]
}
export function prepare(input){
  const errors=[]
  if(input.blocks&&!input.oneButton)errors.push('Enable oneButton for the block prototype.')
  if(input.challenge&&!input.story)errors.push('A challenge needs a story with a target drawing and two mission lines.')
  if(input.story)check([input.story.prop],'story.prop',errors)
  check([input.hero,...input.poses||[]],'hero',errors)
  if(input.weapon?.poses)check([input.hero,...input.weapon.poses],'weapon.poses',errors)
  for(const k of ['enemy','boss'])if(input[k])check(input[k],k,errors)
  if(input.score&&input.power==='beat'&&input.score.tempo!==100)errors.push('Set score.tempo to 100 for the rhythm challenge.')
  const plan=input.direction
  if(plan){
    if(plan.surprises.length!==input.worlds.length||new Set(plan.surprises).size!==plan.surprises.length)
      errors.push('direction.surprises needs one unique motion per world.')
    if(new Set(plan.motifs.map(m=>m.pixels.join('/'))).size!==3||new Set(plan.motifs.map(m=>m.name)).size!==3)
      errors.push('Draw three different named motifs.')
    for(const m of plan.motifs)check([m.pixels],m.name+' motif',errors)
    if(ratio(plan.palette[10],plan.palette[15])<5)errors.push('Use 5:1 contrast between ink and snow.')
  }
  const motifs=input.worlds.map((w,i)=>w.motion??plan?.surprises[i]).filter(Boolean)
  if(new Set(motifs).size!==motifs.length)errors.push('Use different motion values across worlds.')
  for(const w of input.worlds){
    if(w.landmark)check([w.landmark],w.name+' landmark',errors)
    if(w.track.length!==w.heights.length)errors.push(w.name+' track has '+w.track.length+' events. Supply '+w.track.length+' height digits, for example '+ '0'.repeat(w.track.length)+'.')
    const jump=[...w.heights].findIndex((v,i)=>Math.abs(+v-Number(w.heights[i-1]))>1)
    if(jump>=0)errors.push(w.name+' heights at events '+jump+' and '+(jump+1)+' differ by more than one. Use 0..3 in steps of at most one.')
  }
  const {paint,shell,pendant,badge}=input.skin
  if(badge&&!badge.join('').includes('x'))errors.push('skin.badge must contain at least one x.')
  if(pendant&&!attached(pendant))errors.push('skin.pendant needs x at the top centre and a connected shape. Use edge neighbours, not diagonal contacts.')
  if(pendant&&!input.skin.charm)errors.push('Enable skin.charm for a custom pendant, or clear pendant in the edit.')
  if(paint&&ratio(paint,shell==='noire'?'#ddddee':'#202020')<3)errors.push('Use dark paint for noire, light for blanche.')
  if(ratio(input.inks[0],input.inks[3])<5||L(input.inks[0])>.14)errors.push('Darken outline, lighten highlights (5:1).')
  if(errors.length)return {errors}
  const crab=[0,1].map(i=>sprite('monstre_pas'+i))
  const game={...input,book:sceneBook(input),encounters:true,frames:input.poses?[input.hero,...input.poses]:derive(input.hero),
    enemy:input.enemy||crab,boss:input.boss||crab.map(a=>['.0220220..',...a])}
  return {game,input,derived:input.poses?[]:['idle2','walk1-4','jump','fall','hurt','win']}
}
export function critique(game,r=run(game).report){
  const advice=[]
  if(!r.won)advice.push('Robot blocked near '+r.stopped+'; simplify '+JSON.stringify(r.hard[0]))
  if(r.impossible.length)advice.push('Replace X with p for saber and ice.')
  if(r.seconds<60||r.seconds>180)advice.push('Target 60-180 seconds. Each event adds about 2 seconds.')
  if(!r.deaths&&!game.oneButton)advice.push('No retries. Introduce wide gaps G at different positions.')
  if(r.longestNoAction>5)advice.push('Break up empty runs with a jump or timed power.')
  if(game.weapon&&r.combat&&!r.combat.hits)advice.push('No weapon hits. Try a walking patrol w on flat ground or shorten the cooldown.')
  const diversity=new Set(game.worlds.map(w=>w.far+w.near)).size
  if(diversity<game.worlds.length)advice.push('Change the distant or middle layer in repeated scenes.')
  for(const [i,w] of game.worlds.entries()){
    if(!game.oneButton&&new Set(w.track).size<4)advice.push(w.name+' mix four obstacle types.')
    if(!game.oneButton&&i&&game.worlds.slice(0,i).some(v=>v.track===w.track))advice.push(w.name+' repeats an earlier route.')
  }
  const contrast=game.worlds.map(w=>{
    const haze=game.direction?.sky===w.sky?game.direction.palette[1]:skies[w.sky][1]
    return {name:w.name,fill:ratio(game.inks[2],haze),outline:ratio(game.inks[0],haze)}
  })
  if(contrast.some(c=>Math.max(c.fill,c.outline)<3))advice.push('Raise ink 2 contrast against the lower sky.')
  return {passes:!advice.length,advice,contrast,diversity}
}
export const skies={
  dawn:['#f58456','#ffe6ab','#e69569','#ac5555','#542e43','#ffca65'],
  polar:['#14325b','#89dfea','#43a6d5','#32609d','#102a54','#b9ffef'],
  night:['#121332','#49457e','#393271','#282253','#171332','#ffd871'],
  violet:['#43235f','#e694c7','#ab62a4','#663b88','#2e234b','#ffca84'],
  mint:['#256279','#bcf3c1','#68bcab','#347e86','#193951','#fae595'],
  ember:['#631946','#ff9860','#df5147','#8f3543','#42213c','#ffe382']
}
const routes=['gwhGp!fcG','pGfg!whGc','wfGcphG!g','h!GgpfcGw']
export const examples=['Pavillon cuivre','Orbite de miel','Minuit moins un'].map((title,i)=>{
  const hero=sprite(['chaton_pose0','chaton_pose1','chaton_pose2'][i])
  return {title,ending:[['Le port est libre','Clear seas'],['Étoile réparée','Star restored'],['Une minute à toi','A minute for you']][i],
    power:['saber','magnet','gravity'][i],hero,
    inks:[['#21182a','#ee4719','#ffb438','#fff7cc'],['#15132c','#e17e3e','#ffe074','#fffcef'],['#201327','#e95d72','#ffc589','#fff9de']][i],
    skin:{shell:i===1?'blanche':'noire',finish:i?'matte':'gloss',pattern:['stripes','dots','plain'][i],outfit:['band','visor','scarf'][i],charm:true},
    worlds:routes.map((track,j)=>({name:[['Digue','Alizés','Détroit','Armada'],['Ruche','Halo','Noyau','Éclipse'],['Ressort','Balancier','Carillon','Minuit']][i][j],
      track:track.slice(i)+track.slice(0,i),heights:['001210012','123212100','012101232','012321010'][j],
      sky:['dawn','polar','violet','night','mint','ember'][(j+2*i)%6],
      far:['clouds','sun','moon','aurora','planets','gears'][(j+2*i)%6],
      near:[['ships','peaks','towers','ships'],['crystals','peaks','city','towers'],['clocks','city','towers','clocks']][i][j],
      music:[48,55,60,64,67,64,60,55].map(n=>n+i+j)}))}
})
export const guide={example:examples[0],instructions:[
'Each world begins with a skill challenge before the authored track. B parries cannonballs, shatters ice, swings to stars, flips to ceiling clocks or creates steps on the beat. Up to two shields absorb enemy contact. Falls still cost a retry.',
'Use validate_creation({studio:...}). Draw hero in 8-18 columns by 8-16 rows of .0123 dark to light. Optional poses are 9 additional grids: idle2, four walks, jump, fall, hurt, victory. If absent, declared derivatives. Optional enemy and boss have two poses each. A constant outline is added.',
'Write a short title, ending [French,English], 3-6 unique worlds each with 6-14 events. Set skin and power for the idea. Every world has three depth planes and a melody of MIDI numbers. Choose a sky, a unique motion and optionally a seed. Weather, vegetation and a watchful resident animate automatically. Track: g short gap G wide gap p stepping stone ! spikes w patrol f flying h hopping c crystal or cannon . rest X chasm for magnet, beat or gravity only. Use several G per world. Heights one digit per event 0..3, change by at most one. Final guardian automatic.',
'Call playtest then critique with draft. Fix issues and repeat until won, 60-180 s, >=1 death, no impossible jumps, idle <=5s, distinct scenes, sufficient contrast. Then render_creation and export_creation with draft.']}
