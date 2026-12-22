import {build} from 'esbuild';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {engineIds as ids} from './catalog.js';
const require=createRequire(import.meta.url);
const dir=dirname(fileURLToPath(import.meta.url));
// Physics and replay changes require an engine version change. Copy edits keep the same save.
import {identityOf,replayKeys,previousRaces,previousPulse,previousVillage} from './identity.js';
const digest=identity=>createHash('sha256').update(identity).digest('hex').slice(0,32);
export function saveKey(config,engine=1,stopEdition=2){
  return digest(identityOf(config,engine,stopEdition));
}
export const priorRaces=config=>previousRaces(config).map(([id,resetStops])=>({key:digest(id),resetStops}));
export const priorPulse=config=>previousPulse(config).map(([id,resetStops])=>({key:digest(id),resetStops}));
export const priorVillage=config=>config.games.some(g=>g.id==='village')?digest(previousVillage(config)):undefined;
export const stamp=g=>saveKey({name:'solo',mode:'library',games:[{...g,routes:[]}]});
export async function render(config,{art}={}){
  const names=[...new Set(config.games.map(c=>c.id))];
  if(!names.every(n=>ids.includes(n)))throw Error('Moteur non disponible');
  const imports=names.map(n=>n==='rpg'?'import {create as rpgC,step as rpgS,hud as rpgH} from "./rpg.js";import {view as rpgV} from "./scene-rpg.js";':'import {create as '+n+'C,step as '+n+'S,hud as '+n+'H,view as '+n+'V} from "./'+n+'.js";').join('\n');
  const modules=names.map(n=>n+':{create:'+n+'C,step:'+n+'S,hud:'+n+'H,view:'+n+'V}').join(',');
  const pixel=config.games.some(g=>g.saga?.duelStyle==='pixel');
  const extra=pixel?await (await import('./bake.js')).duelPlugin(config,dir):{};
  const pressed=art==='print';
  const finish=pressed?'import {press} from "./press.js";':'';
  const js=await build({...extra,stdin:{contents:imports+finish+'\nimport {run} from "./player.js";run({'+modules+'}'+(pressed?',press':'')+');',resolveDir:dir},bundle:true,format:'iife',platform:'browser',minify:true,target:'es2020',legalComments:'inline',write:false});
  // Style was never part of a recording. Keep pre-versioned saves reachable too.
  const legacyGames=pixel?config.games.map(g=>{
    if(!g.saga?.duelStyle)return g;
    const {duelStyle,...saga}=g.saga;
    return {...g,saga};
  }):config.games;
  const legacyKey=createHash('sha256').update('univers-v1:'+JSON.stringify({name:config.name,mode:config.mode,games:legacyGames})).digest('hex').slice(0,32);
  const prior=config.prior&&{...config.prior,slots:config.prior.slots.map(slot=>({...slot,compatible:stamp(config.games[slot.at])===slot.stamp}))};
  const {key,...migration}=await replayKeys(config,digest);
  const data=JSON.stringify({...config,prior,legacyKey,...migration});
  const fonts=['@fontsource/fraunces','@fontsource-variable/dm-sans'].map(name=>dirname(require.resolve(name+'/package.json')));
  const licenses=[join(dirname(require.resolve('three')),'..'),...fonts].map(p=>read(join(p,'LICENSE'),'utf8')).join('\n');
  return read(join(dir,'screen.html'),'utf8')
    .replace('</style>',()=>names.includes('rpg')?read(join(dir,'rpg.css'),'utf8')+'</style>':'</style>')
    .replace('FRAUNCES_DATA',read(join(fonts[0],'files/fraunces-latin-800-italic.woff2')).toString('base64'))
    .replace('DM_DATA',read(join(fonts[1],'files/dm-sans-latin-wght-normal.woff2')).toString('base64'))
    .replace('<!--game-->',()=>'<script type="application/json" id="project" data-key="'+key+'">'+data.replace(/</g,'\\u003c')+'</script><script>/* '+licenses+' */\n'+js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>');
}
