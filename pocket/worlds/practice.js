import {mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {pilot,variants} from './prove.js';
import {progress} from './progress.js';
import {render} from './render.js';
import * as race from './race.js';

export async function practice(root,config,{number,stage,vehicle,art}){
  const game=config.games[number-1];
  if(game?.id!=='race')throw Error('Choose a race mission.');
  const en=config.lang==='en',coupe=vehicle==='coupe';
  const car=coupe?(en?'Coupe':'Coupé'):'Kart';
  const name=en?'Practice · Lap '+stage:'Entraînement · Tour '+stage;
  const c={...game,routes:[],carry:false,trait:variants(config,number-1)[0],
    place:car+(en?' · Unranked':' · Hors classement'),
    story:en?'Take over at speed. Pause and restart to try this lap again. No progress is saved.':
      'Prends le volant en pleine course. En pause, choisis Recommencer pour retrouver ce tour. Aucun résultat enregistré.'};
  const book={mode:'library',name,lang:config.lang,games:[c]};
  const run=await pilot(c,{record:true,peace:coupe});
  if(!run.won||!run.restored)throw Error('The run could not be verified. No practice file was written.');
  const steps=run.stages[stage-2];
  const entries=new Map(),storage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)};
  const open=()=>progress(book,'practice',msg=>{throw Error(msg)},storage).setup(0,race);
  const live=open();
  for(const u of run.frames.slice(0,steps)){
    race.step(live.state,u,live.c);
    live.append(u);
  }
  live.checkpoint();
  const replay=open(),s=replay.state;
  if(!replay.resumed||s.stage!==stage-1||s.kart===coupe||!isDeepStrictEqual(live.state,s))
    throw Error('The resumed run does not match. No practice file was written.');
  const checkpoint=entries.get('pocket.u1.practice');
  const html=await render({...book,practice:{checkpoint,stage,vehicle}},{art});
  const base='practice-'+randomUUID(),page=join(root,base+'.html'),temp=join(root,'.'+base+'.tmp');
  mkdirSync(root,{recursive:true});
  writeFileSync(temp,html,{flag:'wx'});
  renameSync(temp,page);
  return {page,number,stage,vehicle,trait:c.trait,steps,rank:s.rank,speedKmh:Math.round(s.v*3.6),
    packedCells:s.snow?.filter(v=>v>0).length,ranked:false};
}
