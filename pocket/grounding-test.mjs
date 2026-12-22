// node grounding-test.mjs [engine ...] : every character stands on something, or flies for a reason.
// Two of the seven characters per engine by default. --all tries every one of them in every world.
import {compile} from './worlds/catalog.js';
import {grounding,sideOn} from './worlds/stage-check.js';
const cast=['keeper','fox','cat','pilot','diver','mechanic','bird'];
const all=process.argv.includes('--all'),named=process.argv.slice(2).filter(a=>a!=='--all'),ids=named.length?named:sideOn;let bad=0;
for(const id of ids)for(const [difficulty,seed,kind] of [[1,11],[3,407],...cast.map((k,i)=>[1+i%3,900+i*37,k]).filter((_,i)=>all||(i+sideOn.indexOf(id))%4===0)]){
 const c=compile({mode:'library',name:'Ground',projectId:'ground-'+id,lang:'en',missions:[{id,seed,difficulty,...(kind?{kind}:{})}]}).games[0];
 const r=await grounding(c);if(!r.passed||r.loose.length)bad++;
 for(const l of r.loose)console.log('     loose',l.x,l.y,l.z,l.code);
 console.log(r.passed&&!r.loose.length?'ok  ':'FAIL',id,'d'+difficulty,kind||'',r.looks,'looks',r.props,'props',r.loose.length,'loose',...r.floating.map(f=>`\n     ${f.who} (${f.pose}) at ${f.second}s, stage ${f.stage}: ${f.gap} above anything, ${f.times} samples`));
}
if(bad)process.exitCode=1;else console.log('GROUNDING OK');
