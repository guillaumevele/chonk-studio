import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {propose,direct} from '../studio/direction.js'
import {design,prepare,examples} from '../studio/design.js'
import {chooseRoute,seedOf} from '../studio/seed.js'
import {run} from '../studio/robot.js'

const prompts=[
 {
  "idea": "Un escargot facteur livre des lettres sous la pluie sur les toits d'une ville",
  "reference": 1
 },
 {
  "idea": "Une abeille DJ remet le rythme dans une ruche devenue silencieuse",
  "reference": 5
 },
 {
  "idea": "Un astronaute boulanger perdu sur des lunes de pain, la gravité s'inverse",
  "reference": 6
 },
 {
  "idea": "Un pingouin pompier traverse une banquise qui fond",
  "reference": 2
 },
 {
  "idea": "Une sorcière jardinière chasse des limaces géantes à l'arc",
  "reference": 7
 },
 {
  "idea": "Un robot balayeur s'échappe d'une usine d'horloges",
  "reference": 3
 },
 {
  "idea": "Une grenouille samouraï traverse un marais de nénuphars au clair de lune",
  "reference": 4
 },
 {
  "idea": "Une taupe creuse vers un volcan de chocolat",
  "reference": 1
 },
 {
  "idea": "Une méduse lanterne guide des bateaux perdus dans le brouillard",
  "reference": 7
 },
 {
  "idea": "Un dragon minuscule doit rallumer quatre phares en plein hiver",
  "reference": 4,
  "identity": {
   "name": "Braise",
   "description": "petit dragon rouge"
  }
 },
 {
  "idea": "Une gardienne de phare livre le dernier fanal d'île en île, arc bandé sous la lune.",
  "reference": 7,
  "identity": {
   "name": "Néve",
   "description": "renarde bleue avec une couronne"
  }
 },
 {
  "idea": "Un train de nuit dont les marches n'apparaissent que si l'on frappe sur le temps.",
  "reference": 5,
  "identity": {
   "name": "Rail",
   "description": "chat gris avec une écharpe"
  },
  "oneButton": true
 },
 {
  "idea": "Une archiviste retourne la gravité pour classer les nuages trop hauts.",
  "reference": 6,
  "identity": {
   "name": "Alto",
   "description": "lapin bleu avec une couronne"
  }
 },
 {
  "idea": "Un renard porte l'étincelle du port jusqu'au phare, dans la brume.",
  "reference": 4,
  "identity": {
   "name": "Braise",
   "description": "renard orange"
  }
 },
 {
  "idea": "Une plongeuse compte les cloches d'une horloge engloutie avant minuit.",
  "reference": 3,
  "identity": {
   "name": "Cloche",
   "description": "oiseau bleu avec un collier"
  }
 },
 {
  "idea": "Une abeille mécanicienne répare la ruche qui orbite au-dessus du port.",
  "reference": 2,
  "identity": {
   "name": "Hexa",
   "description": "robot jaune avec une antenne"
  }
 },
 {
  "idea": "Un marin recoud la digue de cuivre avant que la marée n'emporte le quai.",
  "reference": 1,
  "identity": {
   "name": "Calfat",
   "description": "ours blanc avec un bandeau"
  }
 },
 {
  "idea": "Un enfant lâche son cerf-volant dans un jardin suspendu au crépuscule.",
  "reference": 1,
  "identity": {
   "name": "Lien",
   "description": "lapin rose avec une écharpe"
  }
 },
 {
  "idea": "Une forgeronne frappe le métal chaud pour ouvrir les portes de la mine.",
  "reference": 4,
  "identity": {
   "name": "Enclume",
   "description": "ours rouge avec un bandeau"
  }
 },
 {
  "idea": "Une luciole guide un convoi à travers une forêt de cristal, la nuit.",
  "reference": 6,
  "identity": {
   "name": "Lueur",
   "description": "oiseau jaune volant"
  }
 }
]
const subjects='escargot abeille astronaute pingouin sorcière robot grenouille taupe méduse dragon gardienne train archiviste renard plongeuse abeille marin enfant forgeronne luciole'.split(' ')
const actions='Livre Rythme Inverse Traverse Chasse Balaye Traverse Creuse Guide Rallume Livre Frappe Retourne Porte Compte Répare Recoud Lâche Frappe Guide'.split(' ')
const refs=[...examples,...['fog','pulse','rift','reef'].map(id=>JSON.parse(read(new URL('../examples/'+id+'.json',import.meta.url))))]
test('Ideas | twenty distinct titles, specified subjects, interactive goals and winning replays',()=>{
 const titles=new Set(),pairs=new Map(),shapes=new Map()
 for(const [i,{idea,identity,reference,oneButton}] of prompts.entries()){
   const base=refs[reference-1],seed=seedOf([idea,identity?.name||'',''].join('|'))
   const route=oneButton?null:chooseRoute(base,seed)
   const build=()=>direct(route?.trial??base,propose(idea,base.worlds.length,route?.accepted.seed??seed),identity)
   const input=build()
   assert.deepEqual(input,build())
   assert(!['Marée de nacre','Courrier orbital','Jardins volants','Les feux du port','Forges de braise'].includes(input.title),input.title)
   const {game,errors}=prepare(design.parse({...input,oneButton}))
   assert(!errors,JSON.stringify(errors))
   assert.equal(game.story.subject,subjects[i])
   assert.equal(game.story.action[0].split(' ')[0],actions[i])
   assert.equal(game.book[0].task[0],game.story.action[0])
   assert(run(game).report.won,idea)
   const shape=game.hero.join('/')
   if(shapes.has(shape))assert.equal(shapes.get(shape),subjects[i])
   shapes.set(shape,subjects[i])
   titles.add(game.title)
   const key=actions[i]+'/'+game.worlds[0].name
   pairs.set(key,(pairs.get(key)||0)+1)
 }
 assert.equal(titles.size,20)
 assert(Math.max(...pairs.values())<=2)
})
test('Ideas | unknown settings use prompt words and do not roll a replacement theme',()=>{
 for(const seed of [0,51,9823]){
   const plan=propose('Un tatou explore un dédale de confettis',4,seed)
   assert.equal(plan.match,'fallback')
   const game=direct(examples[0],plan)
   assert.match(game.title,/tatou/i)
   assert.match(game.worlds[0].name,/confettis/i)
   assert.match(game.story.action[0],/explore/i)
 }
})

test('Ideas | twenty settings outside the original themes keep their own words across seeds',()=>{
 const places='confettis coussins parchemins timbres dominos crayons lanternes rubans tapis lacets nuages biscuits boutons perles poupées bocaux géodes pages briques disques'.split(' ')
 const titles=new Set()
 for(const place of places){
   const idea='Un tatou explore un dédale de '+place
   const directed=seed=>direct(examples[0],propose(idea,4,seed))
   const a=directed(19),b=directed(23)
   assert.equal(a.title,b.title)
   assert.equal(a.story.subject,'tatou')
   assert.equal(a.story.action[0].split(' ')[0],'Explore')
   assert.equal(a.worlds[0].name.toLowerCase(),place)
   assert(prepare(design.parse(a)).game)
   titles.add(a.title)
 }
 assert.equal(titles.size,20)
})

test('Ideas | a single noun still yields three different drawings and a playable draft',()=>{
 for(const word of ['abeille','dragon','Panda','robot','Chonk','zzzx']){
  const input=direct(examples[0],propose(word,4))
  const {game,errors}=prepare(design.parse(input))
  assert(!errors,word+' '+errors)
  assert.equal(input.title.toLowerCase(),word.toLowerCase())
  assert(run(game).report.won)
 }
})
