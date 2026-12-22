// node english-test.mjs : play every game in English and read every line a player can meet.
import assert from 'node:assert/strict';
import {compile,switches,engineIds} from './worlds/catalog.js';
import {pilot} from './worlds/prove.js';
import {englishHUD,englishDialog} from './worlds/game-en.js';
const french=/[àâçèéêëîïôùûœ]|\b(?:le|la|les|des|un|une|du|est|et|avec|pour|dans|sur|vers|puis|ton|ta|tes|ou|vie|essais?|vire|garde|maintiens|rejoins|reviens|appuie|évite)\b/i;
const names=/coupé|Kéo|Zélie|Véra|Ysée|Élie|Sève/g;
const extras={race:{secret:'on'},swim:{secret:'on'},soar:{secret:'on'},brawl:{secret:'on'},pulse:{secret:'on'},watch:{secret:'on'},village:{build:'on'}};
let lines=0,bad=0;
for(const id of engineIds.filter(x=>x!=='rpg')){
 const m=await import('./worlds/'+id+'.js'),seen=new Map();
 const read=(where,v)=>{if(typeof v==='string'&&v)seen.set(v,where)};
 for(const rules of [undefined,extras[id]].filter((r,i)=>!i||r))for(const difficulty of [1,3])for(const peace of [false,true]){
  const trait=['steady','agile','swift'][(difficulty+peace)%3];
  const c=compile({mode:'library',name:'English',projectId:'english-'+id,lang:'en',missions:[{id,difficulty,trait,...(rules?{rules}:{})}]}).games[0];
  for(const k of ['title','place','story','ending','alternate'])read(k,c[k]);
  for(const k of ['chapters','gear','finaleTitles'])for(const v of c[k]||[])read(k,v);
  const look=s=>{const h=id==='watch'?m.hud(s,c):englishHUD(id,m.hud(s,c),c);for(const k of ['hint','stat','bonus','a','b','gear','recap'])read(k,h?.[k]);
   const d=englishDialog(id,s.dialog,c);if(d)for(const k of ['speaker','text','a','b'])read('dialog '+k,d[k])};
  const run=await pilot(c,{record:true,peace}),s=m.create(c);
  for(const u of run.frames){m.step(s,u,c);look(s)}
  // Clumsy hands meet the warnings, the retries and the defeats a pilot never sees.
  for(let hand=0;hand<6;hand++){
   const t=m.create(c);let r=hand*7919+difficulty*31+1,u={x:0,y:0,a:false,b:false};const roll=()=>(r=(r*48271)%2147483647)/2147483647;
   for(let f=0;f<60*70&&t.status==='playing';f++){
    if(f%24===0)u=roll()<.55?{x:0,y:0,a:false,b:false,...m.solve(structuredClone(t),c,peace)}:{x:Math.floor(roll()*3)-1,y:Math.floor(roll()*3)-1,a:roll()<.4,b:roll()<.4};
    else if(u&&f%6===0&&roll()<.5)u={x:0,y:0,a:false,b:false,...m.solve(structuredClone(t),c,peace)};
    m.step(t,u,c);if(f%3===0)look(t);
   }
   look(t);
  }
 }
 const left=[...seen].filter(([v])=>french.test(v.replace(names,'')));lines+=seen.size;bad+=left.length;
 console.log(left.length?'FAIL':'ok  ',id,seen.size,'lines');for(const [v,w] of left)console.log('     '+w+': '+v);
}
assert.equal(bad,0,bad+' French lines left in English games');console.log('ENGLISH OK ·',lines,'lines read');
