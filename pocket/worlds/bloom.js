export {view} from './bloom-view.js';

export const template={
  title:'Le jardin de Sève',place:'Les bassins de verre',hero:'Roux',kind:'fox',companion:'Sève',
  color:'#ff792e',sky:'#123856',accent:'#ffd777',seed:375,
  story:'Le givre a changé ma sœur en statue. Pour que Sève revienne, je dois faire fleurir chaque feuille du bassin en un seul fil.',
  chapters:['Un fil sans croisement','Le dédale des lys','Un ou deux fils'],
  ending:'Le verre se fend. Sève pose sa patte dans la mienne. Sur le chemin du retour, ses empreintes se remplissent de fleurs.',
  alternate:'Au milieu du bassin, nos deux fils font un nœud. Sous nos pattes naît une île. Sève veut y bâtir notre cabane.'
};
const near=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
export function garden(c,stage){
  const level=c.rules?.garden||2;
  const w=[5,6,7][stage],h=stage+3;
  const cells=[];
  for(let y=0;y<h;y++){
    const cut=stage&&y&&(!(y%2)||y<h-1)?level-1:0;
    for(let i=0;i<w-cut;i++)cells.push({x:y%2?w-1-i:cut+i,y});
  }
  let seed=(c.seed+stage*8191+level*13)>>>0;
  // Retourner la queue du chemin à partir d'une voisine de son extrémité.
  // Chaque tracé reste une solution complète, même après plusieurs détours.
  const turns=stage?(level+stage+(c.difficulty||1))*3:0;
  for(let i=0;i<turns;i++){
    const options=[];
    for(let j=0;j<cells.length-2;j++)if(near(cells[j],cells.at(-1)))options.push(j);
    if(!options.length)break;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    cells.push(...cells.splice(options[seed%options.length]+1).reverse());
  }
  for(const p of cells){
    if(c.seed%2)p.x=w-1-p.x;
    if((c.seed+stage)%3===0)p.y=h-1-p.y;
    p.x-=(w-1)/2;p.y-=(h-1)/2;
  }
  return cells;
}
function start(c,stage){
  const cells=garden(c,stage);
  return {stage,cells,left:[0],right:[cells.length-1],duo:false,choice:stage===2,
    jump:null,guide:0,blocked:0,wait:0,arrival:stage?42:0,perfect:true,queued:0};
}
export function create(c){
  return {...start(c,0),time:0,status:'playing',event:0,sound:[],fin:'',prevA:false,prevB:false,held:0,lotus:0};
}
const sound=(s,...notes)=>{s.event++;s.sound=notes};
export const other=s=>s.duo&&s.left.length>s.right.length;
export function advice(s){
  if(s.left.some((n,i)=>n!==i)||s.right.some((n,i)=>n!==s.cells.length-1-i))return -1;
  return other(s)?s.cells.length-1-s.right.length:s.left.length;
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time+=1/60;
  const a=u.a&&!s.prevA,b=u.b&&!s.prevB;
  s.prevA=u.a;s.prevB=u.b;
  // Un seul bond par impulsion, même si le stick reste incliné à l'arrivée.
  const dx=u.x||0,dy=u.y||0,ax=Math.abs(dx),ay=Math.abs(dy);
  const axis=Math.max(ax,ay)<.25?0:Math.max(ax,ay)<.52||Math.abs(ax-ay)<.13?s.held:
    ax>ay?Math.sign(dx):2*Math.sign(dy);
  const press=axis!==s.held?axis:0;
  s.held=axis;
  if(s.arrival){s.arrival--;return}
  if(s.wait){
    if(!--s.wait){
      if(s.stage===2){s.stage=3;s.status='won';s.fin=s.duo?'alt':'main'}
      else Object.assign(s,start(c,s.stage+1));
    }
    return;
  }
  if(s.choice){
    if(a||b){s.choice=false;s.duo=b;s.arrival=30;sound(s,392,b?659:523,784)}
    return;
  }
  if(s.guide)s.guide--;
  if(s.blocked)s.blocked--;
  if(a){s.perfect=false;s.guide=240+60*(3-c.difficulty)+(c.trait==='steady'?150:0);sound(s,880,1175)}
  if(s.jump){
    if(s.jump.life<=10&&(press||b))s.queued=b?3:press;
    if(--s.jump.life===0){
      s.jump=null;
      if(s.left.length+s.right.length===s.cells.length&&near(s.cells[s.left.at(-1)],s.cells[s.right.at(-1)])){
        s.wait=165;
        if(s.perfect){s.lotus++;sound(s,523,659,784,1047,1319,1568)}
        else sound(s,392,494,587,784,988,1175);
      }
    }
    return;
  }
  const who=other(s),move=b?3:press||s.queued;
  s.queued=0;
  if(move===3){
    const undo=s.duo&&!who;
    const path=undo?s.right:s.left;
    if(path.length>1){
      s.jump={from:path.pop(),to:path.at(-1),sister:undo,total:16,life:16};
      s.perfect=false;s.blocked=0;sound(s,392,294);
    }
    return;
  }
  const path=who?s.right:s.left,from=path.at(-1),p=s.cells[from];
  if(!move)return;
  const x=Math.abs(move)===1?move:0,y=x?0:move/2;
  const to=s.cells.findIndex(q=>q.x===p.x+x&&q.y===p.y+y);
  if(to<0||s.left.includes(to)||s.right.includes(to)){
    s.blocked=75;return;
  }
  const total=38-(c.trait==='swift'?5:c.trait==='agile'?3:0);
  s.jump={from,to,sister:who,total,life:total};path.push(to);s.blocked=0;
  if(who||path.length%4===0)sound(s,[523,587,659,784,880][path.length%5],1047);
}
export function hud(s,c){
  if(s.choice)return {hint:'Seul, ou chacun son tour depuis les deux rives ?',a:'Seul',b:'À deux',stat:'Le choix'};
  const n=s.left.length+s.right.length,p=s.cells[(other(s)?s.right:s.left).at(-1)];
  const stuck=!s.cells.some((q,i)=>near(p,q)&&!s.left.includes(i)&&!s.right.includes(i));
  const reunion=['Le givre recule…',c.companion+' se réveille !','Enfin réunis !'][Math.min(2,s.stage)];
  const hint=s.wait||s.stage===3?(s.perfect?'Lotus d’or ! '+reunion:reunion):
    s.guide&&advice(s)<0?'B pour défaire jusqu’au retour de la luciole':
    stuck?'Impasse. Déroule le fil avec B.':
    s.guide?'Suis la luciole dorée.':
    s.blocked?'Vise une feuille libre. B défait le dernier bond.':
    s.duo?'Au tour de '+(other(s)?c.companion:c.hero)+'. Vise une feuille libre.':
    n===2?'Un coup de stick par feuille. Vise '+c.companion+'.':
    s.perfect&&n<=5?'Lotus d’or si tu finis sans luciole ni retour.':
    'Fleuris tout et finis près de '+c.companion+'.';
  return {hint,stat:n+' / '+s.cells.length,a:'Luciole',b:'Défaire',bonus:s.lotus?s.lotus+' / 3 lotus d’or':s.stage===1?'Premier dégel':'Deux voix'};
}
export function solve(s,c,alternate=false){
  if(s.wait||s.arrival||s.jump)return {};
  if(s.choice)return alternate?{b:true}:{a:true};
  const p=s.cells[(other(s)?s.right:s.left).at(-1)],q=s.cells[advice(s)];
  return q?{x:q.x-p.x,y:q.y-p.y}:{b:true};
}
