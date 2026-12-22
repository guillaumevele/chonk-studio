import {z} from 'zod';
import {tales} from './tales.js';
import {talesEN} from './tales-en.js';
const text=n=>z.string().trim().min(1).max(n).regex(/^[^<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+$/u);
const tint=z.string().regex(/^#[0-9a-f]{6}$/i);
const kind=z.enum(['keeper','fox','cat','pilot','diver','mechanic','bird']);
const npc={name:text(12).optional(),role:text(22).optional(),kind:kind.optional(),color:tint.optional(),line:text(124).optional()};
const option=z.object({label:text(40),reply:text(120)}).strict();
const friend=z.object({...npc,
  help:option.optional().describe('The caring option and the witness’s reply. Earns their trust.'),
  solo:option.optional().describe('The solo option and the reaction. Collects a piece of gear.'),
  thanks:text(96).optional(),helpButton:z.enum(['A','B']).optional(),
  affinity:z.number().int().min(1).max(3).optional().describe('Trust earned by the caring reply.'),
  gift:z.enum(['tonic','charm','blade']).optional().describe('Item earned by helping this witness.')
}).strict();
export const adventure=z.object({
  biome:z.enum(['harbor','grove','summit']).optional().describe('A harbour, a forest or the peaks. Leave out for the harbour.'),
  duelStyle:z.enum(['3d','pixel']).optional().describe('3D duel by default. pixel keeps the walk in 3D and draws the fight in sprites. Pixel export needs a local Chrome or Chromium.'),
  workbench:z.boolean().optional().describe('A tilting-board trial before the duel.'),
  title:text(32).optional(),place:text(36).optional(),hero:text(14).optional(),kind:kind.optional(),
  seed:z.number().int().min(1).max(2147483647).optional(),difficulty:z.number().int().min(1).max(3).optional(),
  color:tint.optional(),sky:tint.optional(),accent:tint.optional(),story:text(155).optional(),
  first:friend.optional(),second:friend.optional(),rival:z.object({...npc,style:z.enum(['storm','guard','trick']).optional()}).strict().optional(),
  items:z.object({tonic:text(16).optional(),blade:text(16).optional(),charm:text(16).optional()}).strict().optional(),
  victory:text(155).optional(),peace:text(155).optional()
}).strict();
export const quick=adventure.extend({
  mode:z.literal('rpg'),projectId:z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/).optional(),name:text(32).optional()
  ,lang:z.enum(['fr','en']).optional().describe('Language of the story, dialogue and duel. French by default.')
}).strict();
export function amend(before,patch){
  const next={...before,...patch};
  for(const key of ['first','second','rival','items'])if(patch[key])next[key]={...before[key],...patch[key]};
  return next;
}
export function normalize({mode,name,projectId,lang,...input}){
  const base=(lang==='en'?talesEN:tales)[input.biome||'harbor'];
  return {projectId,name:name||input.title||base.title,...(lang?{lang}:{}),mode:'campaign',missions:[{id:'rpg',episode:input}]};
}
export function chapter(input={},lang){
  const en=lang==='en',biome=input.biome||'harbor',base=(en?talesEN:tales)[biome];
  const items={...base.items,...input.items};
  const friends=base.friends.map((f,i)=>{
    const {help,solo,...rest}=input[i?'second':'first']||{};
    if(rest.helpButton==='A')delete rest.helpButton; // Default, including a revision back from B.
    const gift=rest.gift||(i?'charm':'tonic');
    const first=gift===(i?'charm':'tonic')?f.choices[0]:{label:f.choices[0].label,reply:en?'Thank you for your help. Keep '+items[gift]+' for later.':'Merci pour ton aide. Garde '+items[gift]+' pour la suite.'};
    const choices=[help||first,solo||f.choices[1]];
    if(rest.helpButton==='B')choices.reverse();
    return {...f,affinity:1,gift:i?'charm':'tonic',...rest,choices};
  });
  const rival={...base.rival,...input.rival};
  const hero=input.hero||base.hero;
  const terms={...items,hero,rival:rival.name,first:friends[0].name,second:friends[1].name};
  const unique=list=>new Set(list.map(s=>s.normalize('NFKC').toLowerCase())).size===list.length;
  if(!unique([hero,terms.first,terms.second,terms.rival]))throw Error(en?'Each character needs their own name.':'Chaque personnage doit avoir son propre nom.');
  if(!unique(Object.values(items)))throw Error(en?'Give each item a different name.':'Donner un nom différent à chaque objet.');
  if(!friends.some(f=>f.gift==='charm'))throw Error(en?'For the truce, one of the two witnesses must offer the charm.':'Pour la trêve, un des deux témoins doit offrir le charme.');
  const fill=(s,limit)=>{
    const out=s.replace(/\{([a-z]+)\}/gi,(_,key)=>{
      if(!Object.hasOwn(terms,key))throw Error(en?'Unknown story variable: '+key:'Variable de récit inconnue : '+key);
      return terms[key];
    });
    if(/[{}]/.test(out)||out.length>limit)throw Error(en?'Invalid or too long text after customisation: '+out.slice(0,39):'Texte invalide ou trop long après personnalisation : '+out.slice(0,39));
    return out;
  };
  for(const f of friends){
    f.line=fill(f.line,138);if(f.thanks)f.thanks=fill(f.thanks,112);
    f.choices=f.choices.map(ch=>({label:fill(ch.label,48),reply:fill(ch.reply,130)}));
    if(!unique(f.choices.map(ch=>ch.label)))throw Error(en?'The two dialogue choices must be different.':'Les deux choix de dialogue doivent être différents.');
  }
  rival.line=fill(rival.line,138);
  const victory=fill(input.victory||base.victory,165),peace=fill(input.peace||base.peace,165);
  if(!unique([victory,peace]))throw Error(en?'Write a different ending for the truce.':'Écrire une fin différente pour la trêve.');
  return {
    id:'rpg',title:input.title||base.title,place:input.place||base.place,hero,kind:input.kind||base.kind,
    difficulty:input.difficulty||2,seed:input.seed||({harbor:127,grove:365,summit:852})[biome],
    color:input.color||base.color,sky:input.sky||base.sky,accent:input.accent||base.accent,
    companion:terms.first,story:fill(input.story||base.story,165),ending:victory,
    chapters:en?['Hear the witnesses','Find the other witness','Confront '+rival.name]:['Écouter les témoins','Retrouver l’autre témoin','Confronter '+rival.name],
    saga:{biome,...(input.duelStyle==='pixel'?{duelStyle:'pixel'}:{}),workbench:input.workbench===true,friends,rival,items,victory,peace}
  };
}
