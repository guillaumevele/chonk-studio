import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {make,names,run,list} from './play.js';
import {earned} from './goals.js';
import {cleared} from './daily.js';
import {aimTicks} from './post.js';
import {fileURLToPath} from 'node:url';

const read=(p,encoding='utf8')=>readFileSync(new URL(p,import.meta.url),encoding);
// Try every distinct charge length. The return sweep mirrors the outward one.
// Re-arm on the first idle frame of each roof so bad timing cannot mask a win.
function fixedJumps(recipe){
  const tested=aimTicks(recipe.level);
  let maxDelivered=0;
  for(let ticks=1;ticks<=tested;ticks++){
    const g=make('fox',recipe);
    let held=0;
    for(let i=0;i<1800;i++){
      const o=g.read();
      maxDelivered=Math.max(maxDelivered,o.passed);
      if(o.over||o.passed>=5)break;
      const push=o.phase==='wait'&&held<ticks;
      held=push?held+1:0;
      g.step(push)
    }
  }
  return {tested,maxDelivered}
}
// Check the first two crowns using only visible, actionable release cues.
function buttonRoute(recipe){
  const game=make('bank',recipe),holds=[];
  let usedGold=false;
  for(let n=0;n<2;n++){
    const gated=game.read().gate>=0;
    for(let ticks=1;ticks<=420;ticks++){
      game.step(true);
      if(!game.read().onCrown)continue;
      if(gated&&game.forecast().banks[0]?.id===game.read().gate)usedGold=true;
      holds.push(ticks);
      break
    }
    if(holds.length!==n+1)break;
    game.step(false);
    while(game.read().frame)game.step(false);
    if(game.read().over)break
  }
  return {holds,usedGold,cleared:cleared('bank',game.read())}
}
export function testArcade(recipe){
  const trials=[];
  for(const id of list(recipe.game)){
    if(id!=='fox'&&!names.includes(id))throw Error('Unknown cartridge');
    const play=(policy)=>{
      const game=make(id,recipe);
      let goals=0,firstClear=null,firstMastery=null;
      for(let i=0;i<1800;i++){
        run(game,policy==='pilot'?game.bot():policy==='hold'?true:policy==='tap'?i%12<6:false);
        const info=game.read();
        if(!Number.isSafeInteger(info.score)||info.score<0)throw Error('Invalid score');
        goals=earned(id,goals,info);
        if(firstClear===null&&cleared(id,info))firstClear=i+1;
        if(firstMastery===null&&goals===3&&!info.over)firstMastery=i+1;
        if(info.over)break;
      }
      const {score,over,passed,shots,stage}=game.read();
      return {score,goals,over,passed,shots,stage,firstClear,firstMastery};
    };
    const pilot=play('pilot'),idle=play('idle'),hold=play('hold'),tap=play('tap');
    const repeated=id==='fox'?fixedJumps(recipe):null;
    const button=id==='bank'&&recipe.cushion==='gold'?buttonRoute(recipe):null;
    trials.push({id,pilot,idle,hold,tap,...(repeated?{repeated}:{}),...(button?{button}:{}),
      ok:(!button||button.cleared&&button.usedGold)&&(!repeated||repeated.maxDelivered<5)&&pilot.firstMastery!==null&&pilot.firstClear!==null&&
        pilot.score>0&&idle.score===0&&hold.score===0&&
        JSON.stringify(pilot)===JSON.stringify(play('pilot'))});
  }
  return {passed:trials.length>0&&trials.every(r=>r.ok),recipe,stepsPerSecond:60,limitSteps:1800,
    scope:'Seeded simulation of each free-play goal and relay target. No human playtest or campaign evaluation.',trials};
}
export async function renderArcade(recipe){
  const code=(await build({entryPoints:[fileURLToPath(new URL('./cabinet.js',import.meta.url))],bundle:true,
    write:false,platform:'browser',format:'iife',minify:true,target:'es2020',legalComments:'inline'})).outputFiles[0].text;
  const en=recipe.lang==='en';
  const tokens={font:read('../console/dm-sans.woff2','base64'),
    license:read('../console/FONT-LICENSE.txt').replaceAll('&','&amp;').replaceAll('<','&lt;'),
    lang:recipe.lang,project:JSON.stringify(recipe).replaceAll('<','\\u003c'),code:code.replace(/<\/script/gi,'<\\/script')};
  return read('cabinet.html').replace(/@@([^@|]+)\|([^@|]+)@@/g,(_,fr,english)=>en?english:fr)
   .replace(/@@(font|license|lang|project|code)@@/g,(_,name)=>tokens[name]);
}
