import {z} from 'zod';
import {schema,atlas,crossing,adventures,canonical,raceTitle} from './catalog.js';
import {storiesEN,tracksEN} from './stories-en.js';
const mission=schema.shape.missions.element;
const bases={...adventures,crossing,...atlas};
export const remix=mission.omit({id:true,episode:true,routes:true}).strict();
const game=z.enum(Object.keys(bases));
export const brief=z.object({
  mode:z.literal('studio'),lang:schema.shape.lang,projectId:schema.shape.projectId,name:schema.shape.name.optional(),
  seed:mission.shape.seed,difficulty:mission.shape.difficulty,
  adventure:z.literal('reef').optional().describe('La quatrième note (The Fourth Note) · a rescue and two routes that meet at the village'),
  format:z.enum(['library','campaign','branches']).optional(),
  games:z.array(z.union([game,remix.extend({id:game})])).min(1).max(24).optional()
}).strict();
// A handcrafted two-route adventure. Missions remain editable after creation.
export const score=[
 {id:'soar',title:'Le pli sous la porte',place:'La baie des heures',seed:991,hero:'June',companion:'Noé',
   story:'Le piano du port a joué tout seul cette nuit. Dans mon courrier, une lettre de Noé, disparu en mer. « Porte ma partition au port ou au bac. »',
   chapters:['Suivre les fanions','Port ou bac ?','Confier la partition'],finaleTitles:['La pédale secrète','La corde de cuivre'],
   ending:'La pianiste joue trois notes. Une trappe s’ouvre sous sa pédale. Tout en bas, dans le jardin gelé, un renard attend ton signal.',
   alternate:'Le dernier accord fait vibrer la coque. Une corde se tend entre le bac et le four. Dans les braises, un géant fredonne la suite.'},
 {id:'bloom',title:'Les touches sous la glace',place:'Sous le vieux piano',seed:781,hero:'Roux',companion:'Sève',
   color:'#ed793a',rules:{garden:3},story:'Chaque feuille est une touche. Roux connaît le début de la chanson. Sa sœur, prisonnière au bord du bassin, en connaît la fin.',
   chapters:['Éveiller le premier accord','Briser le silence','Jouer seul ou en duo'],finaleTitles:['Le passage','Le dernier accord'],
   ending:'La glace fond sous la dernière note. Sève se relève. Dessous, un escalier descend jusqu’à Noé. Il dort, sa lettre encore à la main.',
   alternate:'Le duo fait vibrer le port. Sous la glace, Noé répond en frappant trois coups. Les renards creusent. Au matin, le piano joue à quatre mains.'},
 {id:'forge',title:'Le ventre de la cloche',place:'La fonderie des marées',hero:'June',seed:283,companion:'Orso',
   story:'Le gardien a avalé la cloche du bac. De l’intérieur, Noé frappe trois coups. Si le four rougit encore, il n’y aura plus rien à sauver.',
   chapters:['Repousser la nuée','Ouvrir les quatre verrous','Répondre au gardien'],finaleTitles:['La cloche fendue','Les mains du géant'],
   ending:'La coque de bronze se fend. Noé tombe dans tes bras, couvert de suie. Le port est silencieux. Vous remontez la cloche ensemble.',
   alternate:'À la quatrième note, Orso tend ses mains. Noé y a dessiné au charbon votre maison. Le géant vous y dépose avant le jour.'}
];
// A complete, editable campaign. Resolve the preset before validation so
// the exported project can be revised like any other authored adventure.
const reef={
  fr:{name:"La quatrième note",missions:[
    {"id":"swim","rules":{"rescue":"expedition","current":2},"ending":"Au large, le petit passe devant Nacre. Alba fredonne les trois notes de la grotte. Du pont du bac, quelqu’un en siffle une quatrième.","alternate":"À la nurserie, le petit se glisse sous l’aile de Nacre. Les trois notes remontent par une faille. Dans le bassin des lys, une quatrième leur répond.","routes":[{"to":2,"when":"main","label":"Survoler le large","gift":"swift"},{"to":3,"when":"alt","label":"Remonter vers les lys","gift":"steady"}]},
    {"id":"soar","title":"Le siffleur du bac","place":"Les arches du large","story":"Élie, le siffleur, a noté les quatre notes au dos de son billet. Nina, porte sa partition au piano du port ou aux violons du bac.","chapters":["Passer sous les arches","Choisir les musiciens","Larguer la partition"],"finaleTitles":["Le piano du port","Les violons du bac"],"ending":"La pianiste joue trois notes. À la fenêtre du jardin, Lou finit l’air en sifflant. Élie reconnaît enfin la maison où il l’a appris.","alternate":"Les violons attaquent en plein vent. À la quatrième note, Élie voit Lou courir sur la grève, les deux doigts dans la bouche.","routes":[{"to":4,"label":"Rejoindre Lou au jardin","gift":"agile"}]},
    {"id":"bloom","title":"Le lys qui siffle","place":"Les bassins au-dessus du récif","story":"Le dernier lys a sifflé. Sève y posait le museau quand le givre l’a figée. Pour dégeler ma sœur, je dois relier les feuilles sans croiser mon fil.","chapters":["Relier les feuilles","Traverser le dédale","Un fil ou deux"],"finaleTitles":["Le dégel","L’île aux deux fils"],"ending":"Le verre se fend. Sève siffle la quatrième note au creux de ma patte. « Lou me l’a apprise. Viens, on va lui dire que les lys savent la faire. »","alternate":"Nos fils se nouent et une île émerge. Sève fait siffler un pétale entre ses pattes. Du jardin de Lou, la même note nous revient.","routes":[{"to":4,"label":"Suivre le sifflement de Lou","gift":"steady"}]},
    {"id":"village","title":"La place de mamie","place":"Le jardin des embruns","story":"Mamie sifflait pour rappeler les barques à la nuit tombée. Lou voudrait entendre tout le village lui répondre. Cultive son jardin et invite les voisins.","chapters":["Faire la première récolte","Gâter Lison et Malo","Préparer la fête"],"finaleTitles":["Les cuillères","Le bal des fleurs"],"ending":"Malo frappe trois fois son bol. La table entière siffle la suite. Lou glisse des cuillères dans des colis pour les cloches de la pointe.","alternate":"Trois pas, un sifflement. Même les petits savent danser. Lou emballe les grelots de la fête pour les cloches de la pointe.","routes":[{"to":5,"label":"Porter les colis à la pointe","gift":"swift"}]},
    {"id":"escale","title":"À toi de répondre","place":"La pointe des Lanternes","hero":"Alba","companion":"Mousse","difficulty":1,"chapters":["Retrouver Mousse","Récupérer les colis","Faire sonner les trois cloches"],"story":"Alba a quitté sa combinaison pour un ciré. À la pointe, les cloches ont perdu leurs battants. Les envois de Lou feront l’affaire.","stop":{"biome":"dusk","variant":"duet","item":"Colis de Lou","request":"La marée a dispersé les colis de Lou. Rapporte-les-moi. J’ai de la ficelle pour accrocher ce qu’il y a dedans.","optionA":"Siffler après les cloches","optionB":"Attendre la réponse","replyA":"Comme ta grand-mère. Regarde la pierre, puis joue les trois notes. Garde un peu de souffle.","replyB":"D’accord. La pierre te donnera les trois notes. Après, on tendra l’oreille ensemble.","treasure":"Un sifflet de liège","secret":"Deux petites marques de dents. Alba avait six ans quand sa grand-mère lui avait dit de le garder.","weather":"clear"},"finaleTitles":["Le souffle d’Alba","Au ras de l’eau"],"ending":"Alba siffle. Sa note tremble, exactement comme celle de mamie. Au large, une grande aile et une toute petite coupent ensemble le reflet de la lune.","alternate":"Les cloches se taisent. Un sifflement hésitant monte du canot. Lou aide sa petite sœur à placer ses doigts. Alba attend le deuxième essai.","routes":[]}
  ]},
  en:{name:"The Fourth Note",missions:[
    {"id":"swim","rules":{"rescue":"expedition","current":2},"ending":"Out at sea, the calf takes the lead. Alba hums the three notes from the cave. Someone on the ferry whistles a fourth.","alternate":"Back in the nursery, the calf slips under Nacre’s wing. Three notes rise through a crack in the rock. A fourth rings out across the lily pond.","routes":[{"to":2,"when":"main","label":"Fly out to sea","gift":"swift"},{"to":3,"when":"alt","label":"Climb up to the lilies","gift":"steady"}]},
    {"id":"soar","title":"The Whistler on the Ferry","place":"The Offshore Arches","story":"It was Élie whistling. He’s written all four notes on the back of his ticket. Nina, fly the music to the harbour piano or the ferry violins.","chapters":["Fly through the arches","Pick the musicians","Drop the music"],"finaleTitles":["The harbour piano","The ferry violins"],"ending":"The pianist plays three notes. Lou whistles the last one from a garden window. Now Élie remembers the house where he learnt the tune.","alternate":"The strings strike up in the wind. On the fourth note Élie spots Lou running along the beach, two fingers in his mouth.","routes":[{"to":4,"label":"Meet Lou in the garden","gift":"agile"}]},
    {"id":"bloom","title":"The Whistling Lily","place":"The Ponds Above the Reef","story":"The last lily whistled. Sève bent down to sniff it and the frost caught her. To thaw my sister I must join every leaf without crossing my thread.","chapters":["Join the leaves","Cross the maze","One thread or two"],"finaleTitles":["The thaw","An island of two threads"],"ending":"The glass cracks. Sève whistles the fourth note into my cupped paw. “Lou taught me that. Come on, let’s tell him the lilies can do it too.”","alternate":"Our threads knot and an island rises. Sève whistles through a petal held between her paws. The same note floats back from Lou’s garden.","routes":[{"to":4,"label":"Follow Lou’s whistle","gift":"steady"}]},
    {"id":"village","title":"Gran’s Place","place":"Salt Spray Gardens","story":"Gran used to whistle the boats home at dusk. Lou wants to hear the whole village whistle back. Tend her garden and invite the neighbours.","chapters":["Bring in the first harvest","Give Lison and Malo gifts","Plan the party"],"finaleTitles":["The spoons","The flower dance"],"ending":"Malo taps his bowl three times. The whole table whistles back. Lou wraps spoons in parcels for the bells on the point.","alternate":"Three steps and a whistle. Even the little ones can dance it. Lou wraps up the sleigh bells from the party for the bells on the point.","routes":[{"to":5,"label":"Take the parcels to the point","gift":"swift"}]},
    {"id":"escale","title":"Your Turn to Answer","place":"Lantern Point","hero":"Alba","companion":"Mousse","difficulty":1,"chapters":["Find Mousse","Bring back the parcels","Ring all three bells"],"story":"Alba has traded her dive suit for an oilskin. The bells on the point have lost their clappers. Lou’s parcels should do the trick.","stop":{"biome":"dusk","variant":"duet","item":"Lou’s parcel","request":"The tide scattered Lou’s parcels. Bring them back. I’ve got string to hang up whatever’s inside.","optionA":"Whistle after the bells","optionB":"Listen after the bells","replyA":"Just like your gran. Read the stone, then play the three notes. Save a little breath.","replyB":"All right. The stone will tell you which notes to play. Then we’ll listen together.","treasure":"A cork whistle","secret":"Two tiny tooth marks. Alba was six when Gran told her she could keep it.","weather":"clear"},"finaleTitles":["Alba’s breath","Across the water"],"ending":"Alba whistles. Her note wavers just like Gran’s. Out to sea, one great wing and one tiny one cut through the moon’s reflection together.","alternate":"The bells fall silent. A feeble whistle drifts over from the first boat. Lou helps his little sister place her fingers. Alba waits for her second try.","routes":[]}
  ]}
};
export function compose(input){
  const b=brief.parse(input),format=b.format||(b.games?'library':'branches');
  const en=b.lang==='en';
  if(b.adventure){
    if(b.games||b.format)throw Error(en?'Choose an adventure or a list of games.':'Choisir une aventure ou une liste de jeux.');
    const {name,missions}=reef[en?'en':'fr'];
    const episodes=missions.map((m,i)=>({...m,
      ...(b.difficulty?{difficulty:b.difficulty}:{}),
      ...(b.seed?{seed:1+(b.seed-1+7919*i)%2147483647}:{})}));
    return canonical({lang:b.lang||'fr',name:b.name||name,mode:'campaign',projectId:b.projectId,missions:episodes});
  }
  const games=b.games||(en?['soar','bloom','forge']:score);
  const missions=games.map((item,i)=>{
    const m=typeof item==='string'?{id:item}:{...item};
    if(b.seed!==undefined&&(typeof item==='string'||!b.games||m.seed===undefined))m.seed=1+(b.seed-1+7919*i)%2147483647;
    if(m.seed===undefined&&games.slice(0,i).some(g=>(g.id||g)===m.id))m.seed=1+(bases[m.id].seed-1+7919*i)%2147483647;
    if(b.difficulty&&!m.difficulty)m.difficulty=b.difficulty;
    return m;
  });
  if(format==='branches'){
    if(games.length<3||!adventures[missions[0].id])throw Error(en?'Three games minimum. Start with soar, bloom or forge.':'Trois jeux minimum. Commencer par soar, bloom ou forge.');
    missions[0].routes=[{to:2,when:'main',gift:'steady',label:en?'Follow the trail':'Suivre la piste'},{to:3,when:'alt',gift:'swift',label:en?'Carry on':'Poursuivre'}];
    missions[1].routes=games.length>3?[{to:4,label:en?'Continue':'Continuer',gift:'agile'}]:[];
  }
  const first=missions[0];
  const title=first.title||(en&&first.id==='race'?tracksEN[(first.rules?.circuit||1)-1]:en&&storiesEN[first.id]?storiesEN[first.id].title:first.id==='race'?raceTitle(first.rules?.circuit):bases[first.id].title);
  return canonical({...(b.lang?{lang:b.lang}:{}),name:b.name||(en?(games.length===1?title:'Pocket Adventures'):b.games?(games.length===1?title:'Mes échappées'):'La lettre de Noé'),
    projectId:b.projectId,mode:format==='library'?'library':'campaign',missions});
}
