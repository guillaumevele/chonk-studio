import {z} from 'zod';
import {identityOf} from './identity.js';
import {defaultsFor,tracksEN} from './stories-en.js';
import {template as watch} from './watch.js';
import {adventure,chapter,quick,normalize} from './author.js';

export const outfits = {
  keeper:['Ciré','Frontale','Caban'], fox:['Foulard','Lunettes','Couronne'],
  cat:['Écharpe','Lanterne','Couronne'], pilot:['Casque','Ailerons','Ailes ivoire'],
  diver:['Scaphandre','Bouteilles or','Casque doré'], mechanic:['Salopette','Clé','Casque rouge'],bird:['Plumage','Ailerons','Couronne']
};
const outfitsEN = {
  keeper:['Oilskin','Headlamp','Pea coat'], fox:['Scarf','Glasses','Crown'],
  cat:['Scarf','Lantern','Crown'], pilot:['Helmet','Fins','Ivory wings'],
  diver:['Diving suit','Gold tanks','Golden helmet'], mechanic:['Overalls','Wrench','Red helmet'],bird:['Plumage','Fins','Crown']
};
export const atlas = {
  fog: {
    title:'Veille de brume',place:'Le col des Ondes',hero:'Alba',kind:'mechanic',companion:'Tao',
    color:'#f69832',sky:'#283f69',accent:'#ffbd49',seed:179,
    story:'Le dernier téléphérique est suspendu dans la brume. Un appel grésille au poste de secours.',
    chapters:['Remettre le poste sous tension','Accorder la radio','Secourir la cabine'],
    ending:'Un déclic, puis le ronron des câbles. Les passagers descendent enfin à la gare.'
  },
  fold: {
    title:'Fold the Sky',place:'Les arches inversées',hero:'Aile',kind:'pilot',companion:'Rune',
    color:'#fe6c43',sky:'#54458f',accent:'#ffd663',seed:241,
    story:'Le ciel a plié la vallée en deux. De l’autre côté du vide, une petite silhouette attend ton signal.',
    chapters:['Rejoindre le premier ancrage','Rattacher la seconde arche','Guider la traversée'],
    ending:'Le pont retrouve son ombre. Deux traces de pas traversent à nouveau la vallée.'
  },
  reef: {
    title:'Reef Patrol',place:'La baie de Nacre',hero:'Sol',kind:'diver',companion:'Lume',
    color:'#ff8438',sky:'#087591',accent:'#ffc33e',seed:53,
    story:'Des filets barrent le passage de deux jeunes tortues. Retourne les tirs contre les mailles et guide-les à l’abri.',
    chapters:['Renvoyer les tirs','Couper les liens','Escorter les tortues'],
    ending:'Les deux carapaces passent le récif. Plus loin, la lumière dessine un chemin dans le bleu.'
  },
  beat:{
    title:'Bassline Express',place:'La ligne de minuit',hero:'Kit',kind:'fox',companion:'Lou',
    color:'#ff7937',sky:'#301354',accent:'#42e7cf',seed:161,
    story:'Le train file vers le dernier concert de l’été. À chaque gare, un musicien attend que tu prennes la bonne voie.',
    chapters:['Trouver le premier tempo','Former un duo','Réunir le groupe'],
    ending:'Les portes s’ouvrent au terminus. Les trois voix du train emplissent la place.'
  },
  moon:{
    title:'Moon Paws',place:'Les toits de Minuit',hero:'Moka',kind:'cat',companion:'Pip',
    color:'#f5ad5c',sky:'#2d235c',accent:'#ffce62',seed:301,
    story:'Un chaton s’est perdu sur les toits. Garde des étoiles pour rallumer les lanternes qui le ramèneront au refuge.',
    chapters:['Éclairer les toits','Tracer la route','Retrouver le refuge'],
    ending:'Une dernière patte franchit le seuil. Deux museaux se pressent derrière le carreau.'
  },
  echo:{
    title:'L’île des échos',place:'Le détroit des Cloches',hero:'Nori',kind:'bird',companion:'Sio',
    color:'#e76845',sky:'#20134f',accent:'#ffb549',seed:787,
    story:'La mer a emporté les notes du pont. Écoute les sanctuaires, puis réponds-leur pour rentrer avant le jour.',
    chapters:['Retenir le premier chant','Répondre au second','Réunir les deux chants'],
    ending:'Les cloches se répondent par-delà les vagues. Le détroit a retrouvé sa voix.'
  },
  tide:{
    title:'Les marées',place:'Les salines d’Opale',hero:'Ysée',kind:'keeper',companion:'Malo',
    color:'#ffad29',sky:'#165269',accent:'#ff6a30',seed:1117,
    story:'Malo et son équipage sont pris entre les bassins des salines. Égalise les niveaux pour les ramener au port.',
    chapters:['Ajuster le premier bassin','Régler la seconde écluse','Ouvrir la passe'],
    ending:'Le bateau a franchi la dernière écluse. Au pied du phare, les pêcheurs retrouvent le quai.'
  }
};
export const ids=Object.keys(atlas);
export const crossing={
  title:'Le gant rouge',place:'La rade des Souffleurs',hero:'Mina',kind:'keeper',companion:'Pia',
  color:'#ffb634',sky:'#504778',accent:'#ff684d',seed:703,
  story:'Le bac dérive vers les récifs. Au hublot, ta sœur agite son gant rouge. Entre vous, quelqu’un appelle sous les vagues.',
  chapters:['Rejoindre la plongeuse','Traverser les filets','Sauver le bac'],
  ending:'L’hélice cale enfin. Ta sœur saute sur le quai. Elle t’enfile son gant rouge. Au large, une baleine appelle encore.'
};
import {template as soar} from './soar.js';
import {template as bloom} from './bloom.js';
import {template as forge} from './forge.js';
import {escale,variants} from './stops.js';
import {template as village} from './village.js';
import {template as swim,rescueStory} from './swim.js';
import {template as pulse} from './pulse.js';
import {template as brawl} from './brawl.js';
import {template as race} from './race.js';
import {circuitNames} from './circuits.js';
export const raceTitle=(circuit=1)=>circuit===1?race.title:circuitNames[circuit-1];
export const adventures={soar,bloom,forge,escale,village,swim,pulse,brawl,race,watch};
export const engineIds=[...ids,'rpg','crossing',...Object.keys(adventures)];
const line=n=>z.string().trim().min(1).max(n).regex(/^[^<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+$/u);
const hex=z.string().regex(/^#[0-9a-f]{6}$/i);
const persona={
  hero:line(14).optional(),kind:z.enum(Object.keys(outfits)).optional(),companion:line(14).optional(),
  color:hex.optional(),gear:z.array(line(18)).length(3).optional(),
  trait:z.enum(['agile','steady','swift']).optional()
};
export const switches={
  race:['turbo','circuit','snow','pit','secret'],swim:['current','rescue','secret'],village:['climate','build'],brawl:['supplies','secret'],pulse:['volley','secret'],watch:['horde','arsenal','station','survival','secret'],
  soar:['wind','secret'],bloom:['garden'],forge:['armor','style'],crossing:['signal'],fog:['coil','frequency','grip'],fold:['arches'],reef:['firstShot','shelter'],
  beat:['tempo','tracks','instruments'],moon:['healing'],echo:['songs'],tide:['water']
};
const side=z.enum(['high','low']);
const level=z.number().int().min(1).max(3);
const settings=z.object({
  turbo:level.optional().describe('race · turbo length from crates: 1 short, 2 classic, 3 long'),
  pit:z.literal('crew').optional().describe('race · three jobs by hand before the start: pump a tyre, tighten a wheel, wipe the visor'),
  build:z.literal('on').optional().describe('village · a hamlet to rebuild: gather wood and stone, find three hidden notebook pages, raise the ruined mill and choose what stands on two empty lots (well or henhouse, bandstand or treehouse). Each building changes the days that follow. Recommended'),
  secret:z.literal('on').optional().describe('race, swim, soar, brawl, pulse, watch · one clue, one place to enter, one last act where the world changes. race: a plate opens a cellar to drive through, then obstacles roll on the last lap. swim: a wheel opens a sunken ferry, its bell calls a whale, then night falls. soar: a singing cave with four bells, then dusk and wish lanterns to fly between. brawl: a boarded door hides a workshop with golden gloves, then a blackout drops lanterns on everyone. pulse: an ice comet opens a crystal rift and a second gun, then the queen raises a solar wind. watch: a grate leads under the quay to tram 13 and its passengers, then it runs through the fog and sweeps the rails. Recommended for a new game.'),
  snow:z.literal('tracks').optional().describe('race · tyre tracks in the snow, circuit 2 only'),
  circuit:level.optional().describe('race · 1 Tangerine Coast (default), 2 Pine Pass, 3 Neon Bay'),
  rescue:z.literal('expedition').optional().describe('swim · expedition with mooring, a call to the ray and an escort. Leave out for the classic dive.'),
  current:level.optional().describe('swim · 1 weak, 2 changing, 3 strong current'),
  climate:level.optional().describe('village · 1 sun, 2 alternating, 3 rain with double harvest'),
  supplies:level.optional().describe('brawl · health restored by a crate'),
  horde:level.optional().describe('watch · 1 slow, 2 mixed, 3 fast zombies'),
  arsenal:z.enum(['classic','ladder','rapid','scatter','precision']).optional().describe('watch · carbine, switch weapon on each elimination, automatic, spread or precision'),
  station:z.enum(['platform','hall']).optional().describe('watch · platform alone or platform with a ticket hall'),
  survival:z.boolean().optional().describe('watch · one life, no second chance'),
  volley:level.optional().describe('pulse · 1 vertical, 2 alternating, 3 fan volleys'),
  wind:level.optional().describe('soar · wind strength'),
  garden:level.optional().describe('bloom · pool size'),
  style:z.enum(['choice','pulse','guard','dodge']).optional().describe('forge · choose during play, or require pulse, guard or dodge'),
  armor:level.optional().describe('forge · armour'),
  signal:z.string().regex(/^[AB]{3,6}$/).optional().describe('crossing · whale notes to answer in rhythm, 3 to 6 letters A or B.'),
  grip:z.number().int().min(0).max(8).optional().describe('fog · forgiveness when A or B is released by accident, in frames'),
  coil:z.number().int().min(1).max(3).optional().describe('fog · position of the coil from the left'),
  frequency:z.number().int().min(-6).max(6).optional().describe('fog · radio frequency'),
  arches:z.string().regex(/^[01]{3}$/).optional().describe('fold · order of the left and right arches, then polarity'),
  firstShot:side.optional().describe('reef · height of the first shot'),
  shelter:side.optional().describe('reef · height of the shelter'),
  tempo:z.number().int().min(80).max(132).optional().describe('beat · tempo in beats per minute'),
  tracks:z.string().regex(/^[UD]{9}$/).optional().describe('beat · nine switches, U up, D down'),
  instruments:z.enum(['012','021','102','120','201','210']).optional().describe('beat · order of bass 0, keyboard 1, brass 2'),
  healing:z.string().regex(/^[UD]{3}$/).optional().describe('moon · position of the green paths, U up, D down'),
  songs:z.array(z.string().regex(/^[AB]{2,4}$/)).length(2).optional().describe('echo · two melodies, played together on the bridge'),
  water:side.optional().describe('tide · first level of the lagoon')
}).strict();
export const stopSpec=z.object({
  weather:z.enum(['showers','clear']).optional(),biome:z.enum(['bay','forest','snow','dusk']),variant:z.enum(variants).optional(),
  item:line(18),request:line(125),optionA:line(26),optionB:line(26),
  replyA:line(110),replyB:line(110),treasure:line(25),secret:line(125)
}).strict();
const mission=z.object({
  stop:stopSpec.optional(),carry:z.literal(true).optional(),
  rules:settings.optional(),
  id:z.enum(engineIds),episode:adventure.optional().describe('Only for id=rpg: the written story. For a single game, prefer the mode=rpg shortcut.'),title:line(32).optional(),place:line(36).optional(),...persona,
  chapters:z.array(line(36)).length(3).optional(),story:line(155).optional(),ending:line(155).optional(),alternate:line(155).optional(),
  seed:z.number().int().min(1).max(2147483647).optional(),difficulty:z.number().int().min(1).max(3).optional(),
  finaleTitles:z.array(line(30)).length(2).optional(),
  sky:hex.optional(),accent:hex.optional(),routes:z.array(z.object({
    to:z.number().int().min(1).max(24).describe('Destination number, counted from 1 and later than the current mission.'),
    when:z.enum(['main','alt']).optional(),label:line(30),gift:z.enum(['agile','steady','swift'])
  }).strict()).max(2).optional().describe('Campaign. Leave out to continue in order. An empty array marks an ending.')
}).strict();
export const schema=z.object({
  lang:z.enum(['fr','en']).optional().describe('Language of the controls and built-in stories. French by default, en for English. Text you provide is kept as is.'),
  projectId:z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/).optional().describe('Permanent identity of the save. Keep it when you revise.'),
  prior:z.object({key:z.string().regex(/^[a-f0-9]{32}$/),mode:z.enum(['library','campaign']),
    villageUpgradeKey:z.string().regex(/^[a-f0-9]{32}$/).optional(),
    pulseUpgradeKeys:z.array(z.object({key:z.string().regex(/^[a-f0-9]{32}$/),resetStops:z.boolean()}).strict()).max(2).optional(),
    raceUpgradeKeys:z.array(z.object({key:z.string().regex(/^[a-f0-9]{32}$/),resetStops:z.boolean()}).strict()).max(6).optional(),
    slots:z.array(z.object({at:z.number().int().min(0).max(23),id:z.enum(engineIds),circuit:z.number().int().min(1).max(3).optional(),stamp:z.string().regex(/^[a-f0-9]{32}$/)}).strict()).min(1).max(23)}).strict().optional(),
  name:line(32),mode:z.enum(['library','campaign']),...persona,
  missions:z.array(mission).min(1).max(24)
}).strict();
// RPG-specific overrides belong to episode. Accept legacy mission-level fields
// but migrate them before editing so a stored override cannot hide a revision.
export function canonical(project){
  if(project.mode==='rpg')return quick.parse(project);
  const p=schema.parse(project);
  for(const m of p.missions)if(m.id==='rpg'){
    for(const key of Object.keys(adventure.shape)){
      if(m[key]===undefined)continue;
      m.episode??={};
      if(m.episode[key]!==undefined&&m.episode[key]!==m[key])throw Error((p.lang==='en'?'Duplicate RPG field: ':'Champ RPG en double : ')+key);
      m.episode[key]=m[key];delete m[key];
    }
  }
  return p;
}
// Both the shelf and the MCP compare playable courses, independent of title or paint.
export function courseKey(game){
  const {id,seed,rules={}}=game;
  const settings=switches[id]?.filter(k=>!['snow','pit','secret','build'].includes(k)||rules[k]!==undefined).map(k=>rules[k]??(
    k==='arsenal'?'classic':k==='station'?'platform':k==='survival'?false:k==='circuit'?1:k==='wind'?1+seed%3:k==='style'?'choice':k==='signal'?(seed%2?'BAAB':'ABBA'):
    ['turbo','current','climate','supplies','volley','horde','armor','garden'].includes(k)?2:null
  ));
  return identityOf({games:[{...game,rules:settings,carry:undefined,routes:[]}]});
}
export function compile(project){
  if(project.mode==='rpg')project=normalize(quick.parse(project));
  const {projectId,name,mode,missions,prior,lang,...defaults}=canonical(project);
  const en=lang==='en';
  const seen=new Set([1]),exact=new Set();
  const games=missions.map((m,i)=>{
    if(m.carry&&m.id!=='escale')throw Error(en?'Only port calls (escale) can carry a trait.':'Seules les escales peuvent transmettre un trait.');
    if(m.stop&&m.id!=='escale')throw Error(en?'The stop field needs a port call (escale).':'Une escale est requise pour le champ stop.');
    if(m.stop&&m.stop.optionA===m.stop.optionB)throw Error(en?'Two different answers are required.':'Deux réponses différentes sont nécessaires.');
    if((m.alternate||m.finaleTitles)&&!adventures[m.id])throw Error(en?'Use alternate only for a game with two endings.':'Utiliser alternate pour un jeu à deux fins.');
    if(m.id!=='rpg'&&m.episode)throw Error(en?'The episode field is only for RPGs.':'Le champ episode est réservé aux RPG.');
    if(m.id==='rpg'&&['companion','story','ending','chapters'].some(k=>m[k]!==undefined))throw Error(en?'Write the dialogue, the story and both endings inside episode.':'Écrire les dialogues, le récit et les deux fins dans episode.');
    if(Object.keys(m.rules||{}).some(p=>!switches[m.id]?.includes(p)))throw Error(en?'Rule not supported by '+m.id:'Règle incompatible avec '+m.id);
    if(m.rules?.secret&&m.rules.rescue)throw Error(en?'rules.secret belongs to the classic dive. Leave out rules.rescue.':'rules.secret se joue dans la plongée classique, sans rules.rescue.');
    if(m.rules?.snow&&m.rules.circuit!==2)throw Error(en?'rules.snow needs the Pine Pass circuit (rules.circuit = 2).':'rules.snow nécessite le Col des sapins (rules.circuit = 2).');
    if(m.rules?.songs?.[0]&&m.rules.songs[0]===m.rules.songs[1])throw Error(en?'Two different songs are required.':'Deux chants distincts attendus.');
    const source=m.id==='rpg'?chapter({hero:defaults.hero,color:defaults.color,kind:defaults.kind,...m.episode},lang):m.id==='crossing'?crossing:adventures[m.id]||atlas[m.id], standard=defaultsFor(m.id,source,lang);
    const base=m.rules?.rescue?{...standard,...rescueStory(lang)}:standard;
    const kind=base.saga?base.kind:m.kind||defaults.kind||base.kind;
    if(mode==='library'&&m.routes)throw Error(en?'Branches need campaign mode.':'Les embranchements demandent le mode campaign.');
    const routes=m.routes??(mode==='campaign'&&i+1<missions.length?[{to:i+2,label:en?'Continue':'Continuer',gift:missions[i+1].trait||defaults.trait||'agile'}]:[]);
    if(new Set(routes.map(r=>r.to)).size!==routes.length||new Set(routes.map(r=>r.label)).size!==routes.length)throw Error(en?'The two choices must be different.':'Deux choix doivent être distincts.');
    if(routes.some(r=>r.when)&&(!adventures[m.id]||routes.length!==2||!routes.every(r=>r.when)||routes[0].when===routes[1].when))throw Error(en?'Give one main route and one alt route, on an adventure with two endings.':'Indiquer une route main et une route alt sur une aventure à deux fins.');
    for(const r of routes){
      if(r.to<=i+1||r.to>missions.length)throw Error(en?'Missing destination, or a route that goes backwards.':'Destination absente ou retour en arrière.');
      seen.add(r.to);
    }
    const c={difficulty:2,trait:'agile',...base,...defaults,...m,...(lang?{lang}:{}),gear:m.gear||defaults.gear||base.gear||(en?outfitsEN:outfits)[kind],routes};
    if(c.id==='race'&&c.rules?.circuit>1){
      c.title=m.title??(en?tracksEN[c.rules.circuit-1]:raceTitle(c.rules.circuit));
      c.place=m.place??(en?(c.rules.circuit===2?'Summit Grand Prix':'Midnight Grand Prix'):c.rules.circuit===2?'Le Grand Prix des cimes':'Le Grand Prix de minuit');
    }
    if(c.alternate){
      const person=t=>t.replace(/\{(hero|companion)\}/g,(_,key)=>c[key]);
      // Only resolve proper names in the stock stories. Custom text is literal except for tokens.
      const resolve=(t,stock)=>person(stock?t.replace(/(?<![\p{L}])(?:Élie|Sève|Orso|Nell|Nina|Mina|Jo|Nacre|Alba|Iona|Lou|Lison|Tao|Basile)(?![\p{L}])/gu,n=>n===base.companion?'{companion}':n===base.hero?'{hero}':n):t);
      for(const field of ['story','ending','alternate'])c[field]=resolve(c[field],!m[field]);
      c.chapters=c.chapters.map(t=>resolve(t,!m.chapters));
      if(c.ending===c.alternate)throw Error(en?'Two different endings are required.':'Deux fins distinctes attendues.');
      if([c.story,c.ending,c.alternate].some(t=>t.length>155)||c.chapters.some(t=>t.length>36))throw Error(en?'Text too long after substitution.':'Texte trop long après substitution.');
    }
    if(c.saga){c.hero=base.hero;c.kind=base.kind;c.color=base.color;c.companion=c.saga.friends[0].name;delete c.episode}
    const identity=courseKey(c);
    if(exact.has(identity))throw Error(en?'Same course twice. Change the rules, the seed or the difficulty.':'Même parcours deux fois. Modifier les règles, la graine ou la difficulté.');
    exact.add(identity);
    if(new Set(c.gear).size!==3||new Set(c.chapters).size!==3)throw Error(en?'Give three different upgrades and three different goals.':'Préciser trois évolutions et trois objectifs distincts.');
    return c;
  });
  if(mode==='campaign'&&seen.size!==games.length)throw Error(en?'One mission in the campaign cannot be reached.':'Une mission de la campagne est inaccessible.');
  if(prior&&prior.slots.some(({at},i)=>!games[at]||(i&&at<=prior.slots[i-1].at)))throw Error(en?'Inconsistent chapter transfer.':'Transfert de chapitres incohérent.');
  return {projectId,name,mode,games,...(lang?{lang}:{}),...(prior?{prior}:{})};
}
