import {z} from 'zod'
import {identify,identitySchema} from './identity.js'
import {design, guide} from './design.js'

export const instructions = [
  'For an original handheld game, call start with the player idea, mode="studio" and direct=true. Inspect studio.direction before editing. If the match is fallback or inaccurate, design new motifs and a palette using edit.direction. Omit direct to inspect a reference and its proposed direction first. Use the tool names exposed by your client, including any server prefix. Respond in the player language.',
  'For a rhythm run, start with oneButton:true and blocks:true. Edit blocks:false after a winning playtest. A jumps, the score places obstacles and the clasp acts once. For the standard platformer omit both. T calls the local radio guide. Set world.hour 0..23 to light the tiles and world.water to place or remove the shallows.',
  'You are the designer. The reference is an editable example. Choose a visual motif, a verb for the power, an ending and a reason to cross each world. Replace the sample title, art, skin, worlds and music. Never claim the example was generated from the idea.',
  'Use validate_creation with edit (draft plus changed fields), or with studio (full cartridge, 3 to 6 worlds). Keep the newest draft and its studio JSON. Set compact=true alongside edit for short replies and save creation.json via export_creation at milestones. Revalidate that JSON after reconnecting. Never mix studio, edit and the legacy character/level tools.',
  'Call playtest with metricsOnly=true, then critique. Inspect the attached PNG at 100%. Check at least five possible defects against the image and review.checks. Name only observed defects. passes is the export gate. Inspect advice and meetsRecommendations even for a playable draft. Repair major findings and retest. Report actual results. Use export_creation with htmlOnly=true for the playable page and JSON without a browser. Set workshop=true as well to let the player remix a local copy. Use render_creation for previews or a full export for a poster and GIF when available.'
]

const field=design.shape
const world=field.worlds.element
export const editSchema=design.omit({worlds:true,skin:true}).partial().extend({
  identity:identitySchema.optional().describe('Generate a named hero or French title, as in start.'),
  draft:z.string().min(1).describe('Current studio draft ID. Include only fields to change.'),
  weapon:field.weapon.nullable().optional().describe('Replace the whole weapon or set null to disarm.'),
  skin:field.skin.partial().extend({
    shell:z.enum(['noire','blanche']).optional(),
    badge:field.skin.shape.badge.nullable().optional(),
    pendant:field.skin.shape.pendant.nullable().optional(),
    paint:z.string().regex(/^#[0-9a-f]{6}$/i).nullable().optional().describe('Set null to restore the stock shell colour.')
  }).optional(),
  world:world.partial().extend({biome:world.shape.biome.nullable().optional(),weather:world.shape.weather.nullable().optional(),motif:world.shape.motif.nullable().optional(),track:world.shape.track.optional().describe(world.shape.track.description),landmark:world.shape.landmark.nullable().optional(),number:z.number().int().min(1).max(6).describe('One-based world number from the current draft.')}).optional()
}).strict()

export function revise(base,edit){
  const {draft,world,skin,identity,...fields}=edit
  if(world){
    const {number,...changes}=world
    if(number>base.worlds.length)return {errors:['world.number must be between 1 and '+base.worlds.length]}
    const updated={...base.worlds[number-1],...changes}
    if(changes.landmark===null)delete updated.landmark
    if(changes.motif===null)delete updated.motif
    if(changes.biome===null)delete updated.biome
    if(changes.weather===null)delete updated.weather
    base={...base,worlds:base.worlds.map((w,i)=>i===number-1?updated:w)}
  }
  if(identity){
    // Resolve occupied names after the world rename and before applying hand-drawn overrides.
    if(fields.title)base={...base,title:fields.title}
    if(!fields.title||identity.name||identity.autoName)base=identify(base,fields.title?{...identity,autoTitle:false}:identity)
  }
  if(!identity&&!Object.keys(fields).length&&!Object.keys(skin||{}).length&&Object.keys(world||{}).length<=1)
    return {errors:['Include a change, for example skin: {charm: true} or world: {number: 1, name: "Dawn"}.']}
  const input={...base,...fields}
  if(base.storyReview&&!fields.storyReview){
    const changed={hero:fields.hero,mission:fields.story,prop:fields.story,setting:fields.direction||world?.biome}
    const pending=base.storyReview.filter(key=>!changed[key])
    if(pending.length)input.storyReview=pending
    else delete input.storyReview
  }
  if(fields.direction){
    const p=fields.direction.palette
    if(!fields.inks)input.inks=[p[10],p[11],p[13],p[15]]
    if(input.weapon&&!fields.weapon)input.weapon={...input.weapon,color:p[14]}
    if(!base.direction){
      // A reference already carries explicit signs. Clear those defaults on
      // first adoption, preserving any world override supplied in this edit.
      input.worlds=base.worlds.map(({motion,landmark,motif,...w},i)=>{
        const local=world?.number===i+1?world:{}
        return {...w,sky:local.sky||fields.direction.sky,
          ...(local.motion?{motion}:{}),...(local.landmark?{landmark}:{}),...(local.motif?{motif}:{})}
      })
    }else if(base.direction.sky!==fields.direction.sky)
      input.worlds=base.worlds.map(w=>w.sky===base.direction.sky?{...w,sky:fields.direction.sky}:w)
  }
  if(input.score&&fields.power==='beat'&&!fields.score)input.score={...input.score,tempo:100}
  if(fields.hero&&!fields.poses) delete input.poses
  if(fields.weapon===null)delete input.weapon
  if(fields.hero&&!fields.weapon&&input.weapon?.poses){
    const {poses,...weapon}=input.weapon
    input.weapon=weapon
  }
  if(skin){
    input.skin={...base.skin,...skin}
    for(const key of ['paint','badge','pendant'])if(skin[key]===null)delete input.skin[key]
  }
  // Apply the same strict full-cartridge validation after every edit.
  const parsed=design.safeParse(input)
  return parsed.success?{input:parsed.data}:{errors:parsed.error.issues.map(x=>x.path.join('.')+' '+x.message)}
}

export function lesson(idea,draft,studio){
  return {status:'REFERENCE TEMPLATE',warning:'This sample predates the request. Design the requested game with validate_creation. To export the unchanged demo only, set asExample:true.',referenceOnly:true,idea,draft,studio,instructions,steps:[
    'For a quick remix keep the requested parts. For a new game create original art. Reference 4 includes an animated fox, light orbs, a raised badge and four illustrated locations.',
    '1. Identity: title and ending [French, English] up to 22 characters each. saber parries, ice shatters, magnet grapples, gravity flips and beat makes steps.',
    '2. Console: choose skin.shell noire or blanche, matching dark or light hex paint, matte or gloss finish, plain, dots or stripes pattern, charm boolean and outfit scarf, crown, visor, band or none. Set form auto, large or haut and antenna true or false. Geometry stays the original Chonk handheld.',
    'Hardware art: use x for raised blocks and . for empty. Badge: 5 rows of 7. Pendant: 4 rows of 5, with x at the top centre and every x connected by edges. Set charm true. An edit with null resets a badge, pendant or paint.',
    'Optional: start or edit with identity:{name:"Léon",description:"lapin bleu"} or identity:{autoName:true,autoTitle:true,seed:51}. Name generates art, explicit hero details win. Use render_creation with draft and birth:true for the hatching APNG. The offline console also plays it.',
    '3. Cast: four hex inks, darkest first. Draw a new hero. Replacing hero alone regenerates its poses. Supply nine poses together for hand-drawn animation.',
    'Combat is optional. Give weapon a kind blade (short slash), bow (straight arrow) or orb (arc), optional color #RRGGBB and cooldown 30..90 ticks at 60 Hz. C attacks, X uses the power. Optional weapon.poses are three hero grids for wind-up, release and recovery. Supply the entire weapon each time. Use null to disarm. A new hero resets any omitted poses. Patrols w make good practice targets.',
    ...guide.instructions,
    '4. Edit one world at a time with edit.world.number starting at 1. Change name, sky, far, near, track and music to fit the story. Match each setting to its name. Choose biome snow, desert, ocean, forest, city, volcano, space, night, garden, kitchen, library, museum, workshop, hall, metro or club for animated terrain. Set weather to rain for rain. Clear either with null. With no biome, choose motif teapot, lilies, moonrise, reef (polar sky, whale) or mist (night sky, optional lighthouse landmark). Set motif to null to restore inference from the name. Draw a different landmark in .0123 behind each course for other ideas, using the hero grid limits. Use null in an edit to clear it. Edit track and heights together when changing length. MIDI 0 is silence, 1..90 are pitches, 4..16 steps. Give the last world a distinct guardian using boss.',
    '5. Use the latest draft in each call. If the robot fails, read stopped, impossible and hard. Critique can suggest a repair call. Inspect combat.hits and the slowed attack preview if armed. Inspect artwork separately. Only a browser test can confirm 3D rendering.',
    'Check the living backdrop with render_creation({draft,landscape:1}). Use a one-based world number. Compare the start and 30-second PNGs, then watch the five-second idle APNG. A world seed keeps the layout stable when retitling. Choose motion to match the setting, e.g. comet for snow, whale for coral, kite for a railway.',
    'Preview standalone effects with render_creation({effect:{kind:"projectile",size:40,frames:8,seed:51}}). Kinds: projectile, impact, pickup, aura, dust. The engine triggers them automatically. Give each world a different motion. Set requirePower=true to require a successful skill challenge in each world.'
  ],options:{motif:world.shape.motif.unwrap().options,sky:world.shape.sky.options,far:world.shape.far.options,near:world.shape.near.options},
  exampleCalls:[
    {name:'validate_creation',arguments:{edit:{draft,weapon:{kind:'orb',color:'#ff9b45',cooldown:42}}}},
    {name:'validate_creation',arguments:{edit:{draft:'LATEST_DRAFT',skin:{shell:'blanche',paint:'#f3ede0',finish:'matte',charm:true,form:'auto',pendant:['..x..','.xxx.','xxxxx','..x..']}}}},
    {name:'validate_creation',arguments:{edit:{draft:'LATEST_DRAFT',world:{number:1,name:'Tide pools',sky:'dawn',far:'clouds',near:'ships',track:'gwhGp!fcG',heights:'001210012',music:[60,64,67,0,69,67,64,60]}}}},
    {name:'export_creation',arguments:{draft:'LATEST_DRAFT',htmlOnly:true,workshop:true}}
  ]}
}
