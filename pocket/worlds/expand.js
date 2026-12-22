import {z} from 'zod';
import {readFileSync as read} from 'node:fs';
import {canonical,compile,schema} from './catalog.js';
import {normalize} from './author.js';
import {saveKey,stamp,priorRaces,priorPulse} from './render.js';
import {variants} from './stops.js';
const example=file=>JSON.parse(read(new URL('../'+file,import.meta.url),'utf8'));
const page=schema.shape.missions.element.pick({title:true,place:true,story:true,chapters:true,hero:true,kind:true,companion:true,color:true,ending:true,alternate:true,finaleTitles:true,stop:true,difficulty:true,seed:true});
export const extendOptions={
  name:schema.shape.name.optional(),
  before:z.array(z.number().int().min(1).max(24)).min(1).max(12).optional().describe('Numéros croissants des missions à enrichir. Par défaut toutes, dans la limite de douze.'),
  pages:z.array(page).min(1).max(12).optional().describe('Une escale écrite par numéro. À défaut le moteur construit des rencontres à partir des personnages.'),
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
function generated(c,i){
 const [title,item,request,optionA,optionB,treasure,secret]=motives[i%motives.length];
 const [one,two]=[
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
 ][i%motives.length];
 return {title,place:c.place,hero:c.hero,kind:c.kind,companion:c.companion,color:c.color,
  story:c.hero+' arrive à '+c.place+'. '+c.companion+' attend près des cloches, un petit mot à la main. « '+title+' ». ',
  ending:one+' '+c.companion+' te raccompagne. La suite du voyage peut commencer.',
  alternate:two+' '+c.companion+' t’indique le chemin avant de rejoindre les autres.',
  finaleTitles:[optionA,optionB],
  stop:{variant:variants[i%4],biome:['bay','forest','snow','dusk'][i%4],item,request,optionA,optionB,treasure,secret,
    replyA:'Les pierres nous indiquent comment lancer le premier appel.',replyB:'L’autre sanctuaire porte encore la vieille inscription. Lis-la bien.'}};
}
export function expand(input,{name,seed,before,pages}={}){
 const source=input||example('roman.json');
 const p=canonical(source.mode==='rpg'?normalize(source):source),config=compile(p);
 const N=p.missions.length;
 const targets=before||Array.from({length:Math.min(N,12,24-N)},(_,i)=>i+1);
 if(!targets.length||targets.some((n,i)=>n>N||(i&&n<=targets[i-1]))||targets.length+N>24)
   throw Error('Sélectionner des chapitres distincts et croissants, pour un total de 24 au plus.');
 if(pages&&pages.length!==targets.length)throw Error('Fournir une page par escale.');
 const story=input?null:example('escales.json');
 const used=new Set(config.games.filter(c=>c.stop).map(c=>c.seed)),offset=used.size;
 const missions=[],remap=n=>n+targets.filter(v=>v<n).length;
 for(const [i,m] of p.missions.entries()){
   const j=targets.indexOf(i+1);
   if(j!==-1){
     const c=config.games[i];
     const custom=pages?.[j]||story?.[i];
     const t={...generated({...c,...custom},j+offset),...custom};
     const n=seed??(input?c.seed:137);
     const variant=t.stop.variant||variants[(j+offset)%4];
     let selected=t.seed??1+(n-1+j*349)%2147483647;
     if(!t.seed)while(used.has(selected))selected=1+(selected+7918)%2147483647;
     used.add(selected);
     missions.push({...t,id:'escale',carry:true,stop:{...t.stop,variant},seed:selected,
       difficulty:t.difficulty??Math.min(3,1+Math.floor(j/4)),trait:c.trait,
       gear:['Carnet','Boussole','Diapason'],
       chapters:t.chapters||['Retrouver '+t.companion,({courier:'Retrouver les objets',relay:'Livrer aux sanctuaires',memory:'Mémoriser la suite',duet:'Préparer le duo'})[variant],'Faire sonner les cloches']});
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
 if(pulseKeys.length)prior.pulseUpgradeKeys=pulseKeys;
 if(priorKeys.length)prior.raceUpgradeKeys=priorKeys;
 const project=canonical({...p,prior,name:name||p.name,mode:'campaign',missions});
 compile(project);return project;
}
