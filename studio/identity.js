import {z} from 'zod'
import {compose,seedOf} from './seed.js'
import {creerPersonnage} from '../src/generateur-personnage.js'

export const nameField=z.string().trim().min(1).max(22).regex(/^[^<>\x00-\x1f]+$/u)
export const identitySchema=z.object({
  name:nameField.optional().describe('Stable hero name. Overrides autoName.'),
  description:z.string().max(600).optional().describe('Hero only. Explicit animal, colour and accessory override the name.'),
  autoName:z.boolean().optional(),autoTitle:z.boolean().optional(),
  seed:z.number().int().min(0).max(4294967295).optional()
}).strict().refine(v=>v.name||v.autoName||v.autoTitle,'Supply name, autoName or autoTitle.')

const normalize=s=>s.trim().normalize('NFC').toLowerCase()
export function frenchName(seed,used=[],title=false){
  const first=title?['Brume','Lune','Aube','Nuit','Île','Perle','Étoile','Vague','Flèche','Plume','Danse','Flamme']:
    ['Lu','Mé','So','Ma','No','Li','Ta','Pi','Zo','É','Fa','Ca','Ro','Mi','Sé','Ti','Na','Vi','Ba','Lo']
  const last=title?['de Jade','sauvage','de Sel','de Givre','de Velours','des Dunes','de Verre','des Bois','de Minuit','d’Opale']:
    ['lou','line','sette','ron','mie','rin','nelle','lune','son','rie','lette','ne','tin','lo','na','rou']
  const blocked=new Set(used.map(normalize))
  const n=first.length*last.length
  for(let i=0;i<n;i++){
    const slot=((Math.imul(seed,2654435761)>>>0)+i)%n
    const name=first[slot%first.length]+(title?' ':'')+last[Math.floor(slot/first.length)]
    if(!blocked.has(normalize(name)))return name
  }
  throw Error('Name pool exhausted')
}

// Materialise once. Later edits of pixels, inks and poses remain authoritative.
export function identify(base,identity){
  const {name,autoName,autoTitle,description='',seed=51}=identitySchema.parse(identity)
  const used=base.worlds.map(w=>w.name)
  if(!autoTitle)used.push(base.title)
  if(base.heroName&&!name&&!autoName)used.push(base.heroName)
  const input={...base}
  if(name||autoName){
    const heroName=name||frenchName(seed,used)
    const p=creerPersonnage(description,undefined,heroName)
    input.heroName=heroName
    input.hero=p.pixels
    input.inks=p.palette
    input.skin={...base.skin,outfit:'none'}
    delete input.poses
    if(base.weapon?.poses){
      const {poses,...weapon}=base.weapon
      input.weapon=weapon
    }
    used.push(heroName)
  }
  if(autoTitle)input.title=frenchName(seed,used,true)
  return name||autoName?compose(input,seedOf(input.heroName)):input
}
