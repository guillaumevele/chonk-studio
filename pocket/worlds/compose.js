import {z} from 'zod';
import {schema,atlas,crossing,adventures,canonical} from './catalog.js';
const mission=schema.shape.missions.element;
const bases={...adventures,crossing,...atlas};
export const remix=mission.omit({id:true,episode:true,routes:true}).strict();
const game=z.enum(Object.keys(bases));
export const brief=z.object({
  mode:z.literal('studio'),projectId:schema.shape.projectId,name:schema.shape.name.optional(),
  seed:mission.shape.seed,difficulty:mission.shape.difficulty,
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
export function compose(input){
  const b=brief.parse(input),format=b.format||(b.games?'library':'branches');
  const games=b.games||score;
  const missions=games.map((item,i)=>{
    const m=typeof item==='string'?{id:item}:{...item};
    if(b.seed!==undefined&&(typeof item==='string'||!b.games||m.seed===undefined))m.seed=1+(b.seed-1+7919*i)%2147483647;
    if(m.seed===undefined&&games.slice(0,i).some(g=>(g.id||g)===m.id))m.seed=1+(bases[m.id].seed-1+7919*i)%2147483647;
    if(b.difficulty&&!m.difficulty)m.difficulty=b.difficulty;
    return m;
  });
  if(format==='branches'){
    if(games.length<3||!adventures[missions[0].id])throw Error('Trois jeux minimum. Commencer par soar, bloom ou forge.');
    missions[0].routes=[{to:2,when:'main',gift:'steady',label:'Suivre la piste'},{to:3,when:'alt',gift:'swift',label:'Poursuivre'}];
    missions[1].routes=games.length>3?[{to:4,label:'Continuer',gift:'agile'}]:[];
  }
  return canonical({name:b.name||(b.games?(games.length===1?(missions[0].title||bases[missions[0].id].title):'Mes échappées'):'La lettre de Noé'),
    projectId:b.projectId,mode:format==='library'?'library':'campaign',missions});
}
