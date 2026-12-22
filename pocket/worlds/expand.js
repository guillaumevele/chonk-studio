import {z} from 'zod';
import {readFileSync as read} from 'node:fs';
import {canonical,compile,schema} from './catalog.js';
import {normalize} from './author.js';
import {saveKey,stamp,priorRaces,priorPulse,priorVillage} from './render.js';
import {variants} from './stops.js';
const example=file=>JSON.parse(read(new URL('../'+file,import.meta.url),'utf8'));
const page=schema.shape.missions.element.pick({title:true,place:true,story:true,chapters:true,hero:true,kind:true,companion:true,color:true,ending:true,alternate:true,finaleTitles:true,stop:true,difficulty:true,seed:true});
export const extendOptions={
  name:schema.shape.name.optional(),
  before:z.array(z.number().int().min(1).max(24)).min(1).max(12).optional().describe('Mission numbers to enrich, in increasing order. All of them by default, up to twelve.'),
  pages:z.array(page).min(1).max(12).optional().describe('One written stopover per number. Without it, the engine builds encounters from the characters, in the project language.'),
  seed:z.number().int().min(1).max(2147483647).optional()
};
const motives=[
 ['Les lumières du quai','lanterne','Les bateaux rentrent dans la brume. Il manque des lanternes au quai.','Guider les bateaux','Signaler le récif','Une mèche usée','La mèche sent le bois de cèdre. Quelqu’un rallume la lampe chaque nuit.'],
 ['La chanson effacée','partition','Des feuillets se sont envolés. Peux-tu retrouver les morceaux dans le bon ordre ?','Rejouer le refrain','Inventer la fin','Une clé de boîte','Cette clé remonte un mécanisme qui ne joue que les trois dernières notes.'],
 ['Le courrier perdu','lettre','La tournée s’est arrêtée ici. Des lettres attendent encore leur destinataire.','Prévenir le village','Frapper aux portes','Un sceau de cire','Au dos du sceau on distingue les initiales de deux familles longtemps brouillées.'],
 ['L’atelier des cloches','diapason','Les petites fourches de cuivre ont roulé dans le village. Sans elles, impossible d’accorder le carillon.','Jouer ensemble','Appeler les voisins','Un petit marteau','Le manche a été raccourci pour qu’un enfant puisse s’en servir.'],
 ['La maison des oiseaux','plume','Les hirondelles ont quitté le clocher. Leurs plumes sont partout. Ramène-les pour dessiner une carte.','Suivre la migration','Préparer leur retour','Un anneau d’argent','Le numéro est celui d’une hirondelle revenue douze fois au même balcon.'],
 ['Le rouleau du pianiste','ruban','L’orgue jouait chaque soir une promenade. Retrouve ses rubans dans l’ordre avant la fermeture du jardin.','Jouer la promenade','Changer la dernière note','Un carton perforé','Les trous dessinent une main qui salue.'],
 ['Le linge au soleil','étoffe','Le vent a décroché les drapeaux des quatre tours. Rapporte à chaque guetteur ce qui lui revient.','Hisser les couleurs','Signaler le retour','Un dé de cuivre','La couture à l’intérieur porte la date du premier jour sans guerre.'],
 ['Les deux horloges','rouage','L’horloge de la gare et celle du quai ont une minute d’écart. Retrouve les pièces et donne-moi la mesure.','Attendre le dernier bus','Avancer la grande aiguille','Une montre arrêtée','Il est sept heures moins une. Dans le boîtier dort le billet d’un train de sept heures.'],
 ['Le jardin dans la poche','graine','Le vieux verger va être inondé. Gardons un pépin de chaque arbre pour le replanter ailleurs.','Planter sur la colline','Partager les graines','Une pomme en bois','On peut ouvrir le fruit. Un tout petit ver taillé à la main veille sur la dernière graine.'],
 ['Les négatifs du dimanche','cliché','Le photographe a perdu le film de la fête. Retrouve les clichés dans l’ordre pour revoir le défilé.','Projeter sur le mur','Rendre les portraits','Un cadre vide','Le photographe était toujours derrière l’objectif. Quelqu’un lui a gardé une place.'],
 ['Les clés de la ville','clé','Les voisins ont laissé leurs clés au gardien. Le trousseau a cassé. Peux-tu les distribuer avant la nuit ?','Ouvrir les maisons','Réunir les voisins','Une clé minuscule','Elle ouvre la boîte à musique qui était accrochée au trousseau.'],
 ['Le dernier rappel','clochette','Le théâtre ferme ce soir. Retrouve les clochettes et viens jouer avec moi pour les machinistes.','Rappeler la troupe','Saluer les coulisses','Un billet déchiré','Au dos du billet, une date pour la prochaine répétition. Ils ont trouvé une autre salle.']
];
const motivesEn=[
 ['The Harbour Lights','lantern','The boats are coming home through the fog. The quay is missing its lanterns.','Guide the boats in','Mark the reef','A worn wick','The wick smells of cedar. Someone relights this lamp every night.'],
 ['The Faded Song','music sheet','Some pages blew away. Can you find the pieces and put them back in order?','Play the chorus again','Make up the ending','A music box key','This key winds a mechanism that only plays the last three notes.'],
 ['The Lost Mail','letter','The mail round stopped here. Some letters are still waiting for their readers.','Tell the village','Knock on every door','A wax seal','On the back are the initials of two families who did not speak for years.'],
 ['The Bell Workshop','tuning fork','The little copper forks have rolled all over the village. Without them, nobody can tune the bells.','Play together','Call the neighbours','A small hammer','The handle was cut short so that a child could use it.'],
 ['The House of Birds','feather','The swallows have left the bell tower. Their feathers are everywhere. Bring them back and we’ll draw a map.','Follow the migration','Prepare for their return','A silver ring','The number belongs to a swallow that came back to the same balcony twelve times.'],
 ['The Pianist’s Roll','ribbon','The organ played a tune here every evening. Find its ribbons in order before the garden closes.','Play the evening tune','Change the last note','A punched card','The holes draw a hand waving hello.'],
 ['Washing in the Sun','flag','The wind took the flags from all four towers. Bring each lookout the one that belongs there.','Raise the colours','Signal the way home','A copper thimble','The stitching inside bears the date of the first day of peace.'],
 ['The Two Clocks','cogwheel','The station clock and the quay clock are one minute apart. Find the parts and give me the beat.','Wait for the last bus','Move the minute hand','A stopped watch','It says one minute to seven. Inside the case is a ticket for the seven o’clock train.'],
 ['The Pocket Garden','seed','The old orchard will soon be under water. Let’s save a seed from every tree and plant them elsewhere.','Plant them on the hill','Share the seeds','A wooden apple','The fruit opens. A tiny hand-carved worm is guarding the last seed.'],
 ['Sunday’s Negatives','photo','The photographer lost the film of the fair. Find the photos in order and we can watch the parade again.','Show it on the wall','Give the portraits back','An empty frame','The photographer was always behind the camera. Someone saved them a place.'],
 ['The Keys to the Town','key','The neighbours left their keys with the caretaker and the ring broke. Can you return them before dark?','Open up the houses','Gather the neighbours','A tiny key','It opens the music box that used to hang on the key ring.'],
 ['The Last Curtain Call','hand bell','The theatre closes tonight. Find the hand bells and come and play with me for the stagehands.','Call the cast back','Salute the stagehands','A torn ticket','On the back is a date for the next rehearsal. They found another theatre.']
];
const endingsEn=[
 ['The boats come home one by one.','Out at sea, a sail steers clear of the rocks.'],
 ['The oldest neighbours remember the words.','The children add a verse.'],
 ['Candles appear in the windows.','One door opens. Then another.'],
 ['A third voice joins your duet.','The whole street comes down to the square.'],
 ['A line of feathers heads south.','The first nest waits under the balcony.'],
 ['Couples turn between the trees.','The pianist laughs and plays the new chord.'],
 ['The towers answer each other in colour.','Three lookouts can finally go home.'],
 ['The last passenger comes running.','Two clocks strike with one voice.'],
 ['Little stakes cover the hill.','Everyone goes home with an orchard in a pocket.'],
 ['The parade crosses the wall.','Families swap their portraits.'],
 ['The street is itself again.','One huge table fills the road.'],
 ['The actors walk back on stage.','The stagehands get the longest ovation.']
];
function generated(c,i,en=false){
 const [title,item,request,optionA,optionB,treasure,secret]=(en?motivesEn:motives)[i%motives.length];
 const [one,two]=(en?endingsEn:[
  ['Les bateaux rentrent un à un.','Au large, une voile évite les rochers.'],
  ['Les plus vieux retrouvent les paroles.','Les enfants ajoutent une strophe.'],
  ['Des bougies apparaissent aux fenêtres.','Une porte s’ouvre. Puis une autre.'],
  ['Une troisième voix se joint à votre duo.','Le quartier descend sur la place.'],
  ['Une ligne de plumes file vers le sud.','Le premier nid attend sous le balcon.'],
  ['Les couples tournent entre les arbres.','Le pianiste rit et reprend ce nouvel accord.'],
  ['Les tours se répondent en couleurs.','Trois guetteurs rendent enfin leur tablier.'],
  ['Le dernier passager arrive en courant.','Deux horloges sonnent d’une seule voix.'],
  ['La colline se couvre de petits piquets.','Chacun rentre avec un verger en poche.'],
  ['Le défilé traverse le mur.','Les familles échangent leurs portraits.'],
  ['Le quartier reprend ses habitudes.','Une table immense barre la rue.'],
  ['Les comédiens remontent sur les planches.','Les machinistes reçoivent la plus longue ovation.']
 ])[i%motives.length];
 return {title,place:c.place,hero:c.hero,kind:c.kind,companion:c.companion,color:c.color,
  story:en?c.hero+' reaches '+c.place+'. '+c.companion+' is waiting by the bells with a small note. “'+title+'”. ':c.hero+' arrive à '+c.place+'. '+c.companion+' attend près des cloches, un petit mot à la main. « '+title+' ». ',
  ending:en?one+' '+c.companion+' walks you back. The rest of the journey can begin.':one+' '+c.companion+' te raccompagne. La suite du voyage peut commencer.',
  alternate:en?two+' '+c.companion+' shows you the way before joining the others.':two+' '+c.companion+' t’indique le chemin avant de rejoindre les autres.',
  finaleTitles:[optionA,optionB],
  stop:{variant:variants[i%4],biome:['bay','forest','snow','dusk'][i%4],item,request,optionA,optionB,treasure,secret,
    ...(en?{replyA:'The stones will show us how to start the first call.',replyB:'The other shrine still has the old inscription. Read it carefully.'}:
     {replyA:'Les pierres nous indiquent comment lancer le premier appel.',replyB:'L’autre sanctuaire porte encore la vieille inscription. Lis-la bien.'})}};
}
export function expand(input,{name,seed,before,pages}={}){
 const source=input||example('roman.json');
 const p=canonical(source.mode==='rpg'?normalize(source):source),config=compile(p);
 const N=p.missions.length;
 const targets=before||Array.from({length:Math.min(N,12,24-N)},(_,i)=>i+1);
 if(!targets.length||targets.some((n,i)=>n>N||(i&&n<=targets[i-1]))||targets.length+N>24)
   throw Error('before: choose distinct chapters in increasing order, for a total of 24 missions at most.');
 if(pages&&pages.length!==targets.length)throw Error('pages: provide one page per stopover.');
 const en=p.lang==='en',story=input?null:example('escales.json');
 const used=new Set(config.games.filter(c=>c.stop).map(c=>c.seed)),offset=used.size;
 const missions=[],remap=n=>n+targets.filter(v=>v<n).length;
 for(const [i,m] of p.missions.entries()){
   const j=targets.indexOf(i+1);
   if(j!==-1){
     const c=config.games[i];
     const custom=pages?.[j]||story?.[i];
     const t={...generated({...c,...custom},j+offset,en),...custom};
     const n=seed??(input?c.seed:137);
     const variant=t.stop.variant||variants[(j+offset)%4];
     let selected=t.seed??1+(n-1+j*349)%2147483647;
     if(!t.seed)while(used.has(selected))selected=1+(selected+7918)%2147483647;
     used.add(selected);
     missions.push({...t,id:'escale',carry:true,stop:{...t.stop,variant},seed:selected,
       difficulty:t.difficulty??Math.min(3,1+Math.floor(j/4)),trait:c.trait,
       gear:en?['Notebook','Compass','Tuning fork']:['Carnet','Boussole','Diapason'],
       chapters:t.chapters||(en?['Find '+t.companion,({courier:'Find the lost things',relay:'Deliver to the shrines',memory:'Remember the order',duet:'Prepare the duet'})[variant],'Ring the bells']:['Retrouver '+t.companion,({courier:'Retrouver les objets',relay:'Livrer aux sanctuaires',memory:'Mémoriser la suite',duet:'Préparer le duo'})[variant],'Faire sonner les cloches'])});
   }
   const next={...m};
   if(m.routes)next.routes=m.routes.map(r=>({...r,to:remap(r.to)}));
   missions.push(next);
 }
 const old=input?config:compile(example('roman-v.json'));
 const prior={key:saveKey(old),mode:old.mode,slots:old.games.map((g,i)=>({
   id:g.id,at:remap(i+1)-1+Number(targets.includes(i+1)),stamp:stamp(g),
   ...(g.id==='race'?{circuit:g.rules?.circuit??1}:{})
 }))};
 const priorKeys=priorRaces(old);
 const pulseKeys=priorPulse(old);
 const villageKey=priorVillage(old);
 if(villageKey)prior.villageUpgradeKey=villageKey;
 if(pulseKeys.length)prior.pulseUpgradeKeys=pulseKeys;
 if(priorKeys.length)prior.raceUpgradeKeys=priorKeys;
 const project=canonical({...p,prior,name:name||p.name,mode:'campaign',missions});
 compile(project);return project;
}
