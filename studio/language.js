// Small offline bilingual lexicon. Entries only describe one verb, never its target.
// Regular -er verbs use their imperative. Other entries include present forms.
export const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const verbs=new Map()
function register(effect,entries){
  for(const entry of entries.trim().split(/\s+/)){
    const [forms,english]=entry.split(':')
    const [fr,...extra]=forms.split('/')
    const en=english.replaceAll('_',' ')
    const regular=fr.endsWith('e')&&!extra.length
    const action={fr,en,effect}
    for(const word of [fr,...extra,...(regular?[fr+'r',fr+'nt',fr+'s']:[])])verbs.set(fold(word),action)
    const third=/[^aeiou]y$/.test(en)?en.slice(0,-1)+'ies':en+(/(ch|sh|ss|x|o)$/.test(en)?'es':'s')
    for(const word of [en,third])if(!verbs.has(fold(word)))verbs.set(fold(word),{...action,english:true})
  }
}
register('send',`
Emporte:Carry Livre:Deliver Transporte:Transport Porte:Carry Rapporte:Bring_back Ramène/ramener/ramènent:Bring
Envoie/envoyer/envoient:Send Dépose:Drop Offre/offrir/offrent:Offer Lance:Throw Pousse:Push
Roule:Roll Distribue:Distribute Déplace/déplacer/déplacent:Move Escorte:Escort Accompagne:Accompany
Expédie/expédier:Send Vends/vend/vendre:Sell Convoie/convoyer:Transport
`)
register('lift',`
Traverse:Cross Inverse:Invert Retourne:Flip Lâche/lâcher/lâchent:Release
Libère/libérer/libèrent:Free Ouvre/ouvrir/ouvrent:Open Empile:Stack Vole:Steal Dérobe:Steal
Attrape:Catch Capture:Capture Ramasse:Pick_up Collecte:Collect
Récupère/récupérer/récupèrent:Retrieve Cueille/cueillir/cueillent:Pick Rassemble:Gather
Récolte:Harvest Escalade:Climb Saute:Jump Survole:Fly_over Rattrape:Catch
Prends/prend/prendre/prennent:Take Ratisse:Rake Avale:Swallow Mange:Eat Dévore:Devour Chipe:Snatch
Saisis/saisit/saisir:Grab Amène/amener:Bring Soulève/soulever:Lift Empare:Seize
Franchis/franchit/franchir:Cross Glisse:Slide Nage:Swim Grimpe:Climb
`)
register('break',`
Chasse:Hunt Balaye/balayer/balaie/balaient:Sweep Creuse:Dig Casse:Break Brise:Shatter
Détruis/détruit/détruire/détruisent:Destroy Évite/éviter/évitent:Avoid Esquive:Dodge Coupe:Cut
Fuis/fuit/fuir/fuient:Flee Bats/bat/battre/battent:Beat Élimine:Eliminate Attaque:Attack
Affronte:Face Combats/combat/combattre/combattent:Fight Repousse:Repel Désamorce:Defuse
Découpe:Slice Dévie/dévier:Deflect Délivre:Free Pourchasse:Chase Repère/repérer:Spot
Dégage/dégager:Clear Renverse:Knock_over Bloque:Block Stoppe:Stop Arrête:Stop
`)
register('mend',`
Répare:Repair Recoud/recoudre/recous/recousent:Stitch
Construis/construit/construire/construisent:Build Reconstruis/reconstruit/reconstruire:Rebuild
Protège/protéger/protègent:Protect Sauve:Save Secours/secourt/secourir:Rescue
Défends/défend/défendre:Defend Soigne:Heal Plante:Plant Arrose:Water Cultive:Grow Fabrique:Craft
Tisse:Weave Restaure:Restore Assemble:Assemble Nourris/nourrit/nourrir:Feed
Nettoie/nettoyer/nettoient:Clean Ferme:Close Réunis/réunit/réunir:Unite Relie:Connect Alimente:Power
Remonte:Wind Renforce:Reinforce Prépare:Prepare Cuisine:Cook Remplis/remplit/remplir:Fill
Range:Store Trie:Sort Recycle:Recycle Réchauffe:Warm Gèle/geler:Freeze Guéris/guérit/guérir:Heal
Ressuscite:Revive
`)
register('pulse',`
Compte:Count Frappe:Strike Réveille:Wake Charme:Charm Mélange:Mix Fais_danser/danser/danse:Make
Rythme:Conduct Joue:Play Chante:Sing Actionne:Activate Active:Activate
`)
register('light',`
Rallume:Relight Allume:Light Éclaire:Illuminate Illumine:Light Guide:Guide Explore:Explore
Cherche:Find Retrouve:Find Trouve:Find Découvre/découvrir/découvrent:Discover
Suis/suit/suivre/suivent:Follow Cache:Hide Surveille:Watch Observe:Observe
Poursuis/poursuit/poursuivre:Chase Trace:Trace Conduis/conduit/conduire:Lead Aide:Help Dessine:Draw
Peins/peint/peindre:Paint Photographie:Photograph Éteins/éteint/éteindre:Extinguish Récite:Recite
Décode:Decode Scanne:Scan Examine:Examine Inspecte:Inspect Résous/résout/résoudre:Solve
Révèle/révéler:Reveal Détecte:Detect Déchiffre:Decipher Cartographie:Map
Traduis/traduit/traduire:Translate Admire:Admire Flaire:Sniff Entretiens/entretient/entretenir:Tend
`)
register('light','Veille:Watch_over Rejoins/rejoint/rejoindre/rejoignent:Reach Atteins/atteint/atteindre:Reach')
register('lift','Glisse/glissant/glisser/glissent:Slide Saute/sautant/sauter/sautent:Jump Bondis/bondit/bondir/bondissant:Leap')
register('break','Évite/évitant/éviter/évitent:Avoid')
for(const [alias,fr] of Object.entries({fix:'répare',fixes:'répare',mend:'répare',mends:'répare',seeks:'cherche',gathers:'rassemble',saves:'sauve',rescues:'secours',guides:'guide',carries:'porte'})){
  verbs.set(alias,{...verbs.get(fold(fr)),english:true})
}
const nouns=new Map(),french=new Map(),spelling=new Map(),plurals=new Set()
const feminineNouns=new Set(fold('vallée épée balise route abeille aiguille amie banquise barque bille bombe boule bouteille boîte bulle cachette carotte carte caverne cité clef cloche clochette clé comète couronne digue eau flamme fleur flotte forêt fusée gemme glace graine gravité horloge lampe lanterne lettre limace luciole lumière lune machine montagne montre neige noix ombre perle pierre pieuvre piste pièce planète pomme porte potion relique ruche ruine source tortue tour usine vague ville écharpe épave étincelle étoffe étoile île table flaque goutte pousse médaille musique statue cuisine bibliothèque pluie salle note caisse plume trousse plante roue chaussure fève rose torche serre tasse bobine corde girouette vitre échelle dune clepsydre tempête grille maison valise sirène photo aile flèche boussole banane haie harpe hache hélice huile heure histoire entrée sortie gare rivière plage colline grotte baleine roche').split(' '))
// The initial h is silent by default. Aspirated h blocks both l’ and d’.
const aspirated=new Set(fold('haie hache harpe haricot hangar hibou hérisson hameau').split(' '))
const elides=key=>/^[aeiouyœ]/.test(key)||key.startsWith('h')&&!aspirated.has(key)
const vocabulary=`
haie:hedge hache:axe harpe:harp haricot:bean hangar:hangar hibou:owl hérisson:hedgehog hameau:hamlet
hélice:propeller huile:oil heure:hour histoire:story hôpital:hospital hôtel:hotel homme:man hiver:winter
entrée:entrance sortie:exit sommet:summit gare:station orage:storm rivière:river plage:beach colline:hill grotte:cavern
lac:lake ravin:ravine océan:ocean port:harbor sentier:trail
mur:wall fantôme:ghost tambour:drum table:table robinet:tap marché:market flaque:puddle goutte:drop pousse:shoot médaille:medal
propriétaire:owner immeuble:building vaisseau:spacecraft musique:music potager:garden toit:roof
croissant:croissant cadran:dial rouage:gear statue:statue bocal:jar astéroïde:asteroid
cuisine:kitchen bibliothèque:library pluie:rain salle:room note:note caisse:crate plume:feather
musée:museum atelier:workshop couloir:corridor plante:plant roue:wheel
tasse:cup bobine:spool corde:rope girouette:weathervane torche:torch
grenier:attic rail:rail verger:orchard échelle:ladder dune:dune
colis:parcel parapluie:umbrella banane:banana maison:house valise:suitcase
piano:piano chaton:kitten aile:wing flèche:arrow
biscuit:cookie minerai:ore lapin:rabbit wagon:wagon

vallée:valley épée:sword balise:beacon navire:ship route:road bandit:bandit bouclier:shield
abeille:bee aiguille:hand ami:friend amie:friend animal:animal arbre:tree baleine:whale ballon:balloon
banquise:ice barque:boat bateau:boat bille:marble bombe:bomb boule:ball boussole:compass
bouteille:bottle boîte:box bulle:bubble cachette:hideout cadeau:gift carotte:carrot carte:map
caverne:cave cerf-volant:kite champignon:mushroom chat:cat chemin:path chien:dog château:castle
cité:city clef:key cloche:bell clochette:bell clé:key coeur:heart coffre:chest
collier:necklace comète:comet convoi:convoy coquillage:shell couronne:crown cristal:crystal cœur:heart
diamant:diamond digue:seawall dragon:dragon dédale:maze désert:desert eau:water enfant:child
ennemi:enemy fanal:beacon feu:fire flamme:flame fleur:flower flocon:snowflake flotte:fleet forêt:forest
fruit:fruit fusée:rocket gemme:gem glace:ice gland:acorn graine:seed gravité:gravity horloge:clock
instrument:instrument jardin:garden lait:milk lampe:lamp lanterne:lantern lettre:letter limace:slug
livre:book luciole:firefly lumière:light lune:moon légume:vegetable machine:machine marais:marsh
message:message miel:honey miroir:mirror monde:world monstre:monster montagne:mountain montre:watch
moteur:engine métal:metal neige:snow nid:nest noix:nut nuage:cloud obstacle:obstacle oignon:onion
oiseau:bird oisillon:chick ombre:shadow pain:bread paquet:parcel perle:pearl phare:lighthouse
pierre:stone pieuvre:octopus piste:trail pièce:coin planète:planet poisson:fish pomme:apple pont:bridge
porte:door potion:potion puzzle:puzzle quai:dock randonneur:hiker relique:relic robot:robot roche:rock
rocher:rock ruban:ribbon ruche:hive ruine:ruin temps:beat sable:sand sablier:hourglass sac:bag
satellite:satellite serpent:snake soleil:sun source:spring talisman:talisman rythme:beat tortue:turtle
tour:tower train:train trésor:treasure tunnel:tunnel usine:factory vague:wave village:village
villageois:villager ville:city volcan:volcano voyageur:traveller écharpe:scarf écran:screen épave:wreck
équipement:equipment étincelle:spark étoffe:cloth étoile:star île:island œuf:egg
`
for(const pair of vocabulary.trim().split(/\s+/)){
  const [fr,en]=pair.split(':')
  const plural=fr==='hibou'?'hiboux':/^(cristal|animal|metal|bocal|hopital)$/.test(fold(fr))?fr.slice(0,-2)+'aux':fr+(/(eu|eau)$/.test(fr)?'x':/[sx]$/.test(fr)?'':'s')
  nouns.set(fold(fr),en)
  spelling.set(fold(fr),fr)
  spelling.set(fold(plural),plural)
  const many=({man:'men',story:'stories',spacecraft:'spacecraft',roof:'roofs',child:'children',fish:'fish',enemy:'enemies',scarf:'scarves',city:'cities',firefly:'fireflies',factory:'factories'})[en]||en+(/(s|ch|sh|x)$/.test(en)?'es':'s')
  if(fr!==plural){nouns.set(fold(plural),many);plurals.add(fold(plural))}
  french.set(en,{noun:fr,plural:false})
  if(many!==en)french.set(many,{noun:plural,plural:true})
}
// English synonyms use one canonical label in both directions.
const synonyms=new Map(Object.entries({
  top:'summit',tops:'summits',harbour:'harbor',harbours:'harbors',
  pathway:'path',pathways:'paths',raindrop:'drop',raindrops:'drops',
  doorway:'entrance',doorways:'entrances',chasm:'ravine',chasms:'ravines'
}))
const article=/^(un|une|les?|des|du|la|l|son|sa|ses|mon|ma|mes|ton|ta|tes|ce|cette|ces|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|\d+|the|a|an|some|their|his|her|its)$/
// Normalize a relation before looking for a noun. Multiword links must
// consume their own particles, including contracted French determiners.
const relations=new Map()
for(const [fr,en,...aliases] of [
  ['dans','in','inside','into'],['sur','on','onto'],['sous','under','beneath'],
  ['entre','between'],['vers','toward','towards'],['derrière','behind'],['devant','in front of'],
  ['par-dessus','over'],['au-dessus de','above'],['au-dessous de','below'],
  ['autour de','around'],['le long de','along'],['près de','near'],['à côté de','beside'],
  ['à travers','through'],['sur','across'],['à','to','at'],['de','from','d']
]){
  for(const name of [fr,en,...aliases]){
    const key=fold(name)
    if(!relations.has(key))relations.set(key,{fr,en})
  }
}
const prep=/^(a|au|aux|en|sur|dans|vers|sous|avec|pour|qui|de|d|entre|pres|par|avant|au-dessus|autour|contre|jusqu|puis|ou|et|dont|sans|chez|apres|in|of|to|on|at|with|and|from|under|through|across|over|by|for)$/
const preposition=word=>prep.test(word)||relations.has(word)
function relationAt(words,start){
  for(let n=Math.min(3,words.length-start);n>0;n--){
    const parts=words.slice(start,start+n)
    const last=parts[n-1]
    const contract={du:'de',des:'de',d:'de',au:'a',aux:'a'}[last]
    if(contract&&!(n===1&&['du','des'].includes(last)))parts[n-1]=contract
    const relation=relations.get(parts.join(' '))
    if(relation)return {relation,j:start+n,det:contract&&last!=='d'?(['des','aux'].includes(last)?'les':'le'):''}
  }
}
function linkedNoun(fr,art,noun){
  const prefix=fr.endsWith(' de')||fr==='de'?'de':fr==='à'?'à':''
  if(prefix&&(art==='le '||art==='les ')){
    const plural=art==='les '
    return fr.slice(0,-prefix.length)+(prefix==='de'?(plural?'des':'du'):(plural?'aux':'au'))+' '+noun
  }
  return fr+' '+art+noun
}
const phrasal=new Map()
for(const [forms,fr] of [['look for|looks for','cherche'],['fly over|flies over','survole'],['pick up|picks up','ramasse'],['watch over|watches over','veille'],['bring back|brings back','rapporte']]){
  for(const form of forms.split('|'))phrasal.set(form,{...verbs.get(fr),english:true})
}
const modifier=/^(tout|tres|petit|grand|dernier|premier|gros|joli|vieil|vieux|nouveau|jeune|minuscule|mysterieux|bel|beau|ancien|tiny|little|lost|small|big|old|last|red|blue|frozen|magic)(e|s|es)?$/
export function parseAction(tokens){
  const words=tokens.map(fold)
  const useful=i=>i>=0&&i<tokens.length&&!article.test(words[i])&&!preposition(words[i])&&!modifier.test(words[i])&&!/^(d|s|j|n|il|elle|doit|peut|veut|fait|part|lui|eux|that|who|must|can)$/.test(words[i])
  const indices=words.map((_,i)=>i).filter(useful)
  function complement(i){
    let j=i+1
    // An English indefinite article is not the French directional à.
    const relation=tokens[j]?.toLowerCase()==='a'?null:relationAt(words,j)
    const link=relation?.relation.fr||(prep.test(words[j])&&words[j]!=='a'?words[j]:'')
    if(['pour','qui','puis','et','avant','and','with'].includes(link))return
    j=relation?.j??(link?j+1:j)
    const det=relation?.det||(article.test(words[j])?words[j++]:'')
    while(modifier.test(words[j]))j++
    if(!useful(j)||tokens[j].length>40||verbs.has(words[j])&&!det&&!nouns.has(words[j])&&!french.has(words[j]))return
    return {j,det,link,spatial:relation?.relation}
  }
  function mission(i,verb,{j,det,link,spatial}){
    const key=synonyms.get(words[j])||words[j]
    const english=french.has(key)&&(!nouns.has(key)||verb.english||['a','an','the'].includes(det))
    const reverse=english&&french.get(key)
    const noun=reverse?.noun||spelling.get(key)||tokens[j].toLowerCase()
    const plural=reverse?.plural||plurals.has(key)||/^(des|les|ses|mes|tes|ces|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|\d+)$/.test(det)
    const feminine=/^(une|la|sa|ma|ta|cette)$/.test(det)||feminineNouns.has(fold(noun))
    const art=plural?'les ':elides(fold(noun))?'l’':feminine?'la ':'le '
    const translated=english?key:nouns.get(key)
    const result=(action,needsReview=false)=>({i,j,object:noun,action,verb:verb.fr,effect:verb.effect,indices,needsReview})
    if(verb.guess||!translated)return result(['Suis les repères','Follow the markers'],true)
    if(['Saute','Bondis'].includes(verb.fr)&&link==='de'&&(words[j+2]===key||words[j+3]===key))
      return result([verb.fr+(elides(fold(noun))?' d’':' de ')+noun+' en '+noun,'Jump from '+translated+' to '+translated])
    if(['Grimpe','Escalade'].includes(verb.fr)&&link==='sur')return result(['Grimpe sur '+art+noun,'Climb the '+translated])
    if(verb.fr==='Veille')return result(['Veille sur '+art+noun,'Watch over the '+translated])
    if(verb.fr==='Rythme'&&link==='dans')return result(['Rythme la danse','Keep the beat'])
    let fr=verb.fr+' '+art+noun,en=verb.en+(translated==='gravity'?' ':' the ')+translated
    if(verb.fr==='Fais_danser'){fr='Fais danser '+art+noun;en='Make the '+translated+' dance'}
    if(words[i-1]==='fait'&&words[i]==='pousser'){fr='Fais pousser '+art+noun;en='Grow the '+translated}
    if(link==='dans'&&verb.effect==='pulse')en='Set the pace in the '+translated
    if(['Glisse','Nage','Grimpe'].includes(verb.fr)&&!link){
      fr=verb.fr+' '+(verb.fr==='Nage'?'dans':'sur')+' '+art+noun
      en=verb.en+(verb.fr==='Grimpe'?' the ':verb.fr==='Nage'?' in the ':' on the ')+translated
    }else if(spatial&&['Glisse','Nage','Grimpe','Escalade','Saute','Bondis'].includes(verb.fr)){
      const climb=['Grimpe','Escalade'].includes(verb.fr)
      fr=(climb?'Grimpe':verb.fr)+' '+linkedNoun(spatial.fr,art,noun)
      en=verb.en+' '+spatial.en+' the '+translated
    }else if(['Glisse','Nage','Grimpe'].includes(verb.fr)&&link){
      return result(['Suis les repères','Follow the markers'],true)
    }else if(link==='vers'||link==='sur'){
      fr=verb.fr+' '+link+' '+art+noun
      en=verb.en+' '+(link==='vers'?'toward':'on')+' the '+translated
    }
    return result([fr,en])
  }
  for(const i of indices){
    const compound=phrasal.get(words[i]+' '+words[i+1])
    const verb=compound||verbs.get(words[i])
    if(!verb)continue
    if(article.test(words[i-1])&&!['a','l'].includes(words[i-1])){
      // Nominal actions can govern a location, e.g. « le rythme dans ... ».
      if(verb.effect!=='pulse'||!['dans','sur'].includes(words[i+1]))continue
    }
    if(words[i+1]==='a'&&words[i+2]==='rentrer')
      return {i,indices,object:'maison',action:['Rentre chez toi','Find your way home'],effect:'light'}
    const target=complement(i+(compound?1:0))
    if(target)return mission(i,verb,target)
    if(words[i-1]==='s'&&useful(i-2)&&article.test(words[i-3]))return mission(i,verb,{j:i-2,det:words[i-3]})
  }
  // With no transitive predicate, try a productive agent noun or a regular
  // verb immediately before a determiner. Never promote a positional adjective.
  for(const i of indices.slice(1)){
    const key=words[i],agent=key.replace(/(eur|euse)$/,'er')
    if(agent!==key&&verbs.has(agent)){
      const j=indices.find(k=>k>i&&article.test(words[k-1]))
      if(j&&nouns.has(words[j]))return mission(i,verbs.get(agent),{j,det:words[j-1]})
    }
    if(!article.test(words[i+1])||article.test(words[i-1])||!/(er|e)$/.test(key)||modifier.test(key)||verbs.has(key))continue
    const target=complement(i)
    if(target){
      const stem=key.endsWith('er')?tokens[i].slice(0,-1):tokens[i]
      return mission(i,{fr:stem[0].toUpperCase()+stem.slice(1),en:'Reach',effect:'light',guess:true},target)
    }
  }
  return {indices}
}
