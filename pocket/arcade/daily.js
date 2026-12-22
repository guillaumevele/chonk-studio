import {names} from './play.js';

// One course per local calendar day. Only finished legs can be restored.
export function calendar(date=new Date()){
  return date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate()
}
export function cleared(id,o){
  if(o.over)return false;
  switch(id){
    case 'fox':return o.passed>=5&&o.phase==='wait';
    case 'ray':return o.stars>=6;
    case 'bank':return o.crowns>=2&&o.frame===0;
    case 'claw':return o.bonuses>0&&o.stage>=2;
    default:return false;
  }
}
export function tour(day,level,raw,order=names){
  const valid=a=>Array.isArray(a)&&a.length<=names.length&&a.every(n=>Number.isSafeInteger(n)&&n>0&&n<=100000000);
  let snapshot={day,level,scores:[],best:0};
  try{
    const p=JSON.parse(raw);
    if(p.day===day&&p.level===level&&valid(p.scores)&&p.scores.length<names.length
      &&Number.isSafeInteger(p.best)&&p.best>=0&&p.best<=300000000)snapshot={day,level,scores:p.scores,best:p.best}
  }catch{}
  const points=()=>snapshot.scores.reduce((a,b)=>a+b,0);
  return {
    day,level,points,
    index:()=>snapshot.scores.length,
    best:()=>snapshot.best,
    current:()=>order[snapshot.scores.length],
    finish(id,o){
      if(id!==order[snapshot.scores.length]||!cleared(id,o)||!valid([o.score]))return false;
      snapshot.scores.push(o.score);
      if(snapshot.scores.length===names.length)snapshot.best=Math.max(snapshot.best,points());
      return true
    },
    serialize(){
      return JSON.stringify({...snapshot,scores:snapshot.scores.length===names.length?[]:snapshot.scores})
    }
  }
}
