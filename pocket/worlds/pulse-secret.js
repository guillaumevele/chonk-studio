// A comet of ice crosses behind the guard. Break it and the sky opens: when the
// squadron is gone the ship dives through a rift of crystal and comes out with a
// second gun. For her last wings the queen raises a solar wind that pushes back.
const {abs,sin,cos,max,min,sign}=Math;
export const runLength=600,first=96,gap=32,count=15;
export const freshRift=()=>({hp:4,flash:0,open:false,run:0,visits:0,got:0,next:0,twin:false,bump:0,glad:0});
export const comet=(s,at=s.tick)=>s.secret.open||s.stage>1||s.tick<70?null:{x:8.4*sin(at*.0105+s.phase),y:5.15+.35*sin(at*.03)};
// Shards draw a line to follow. Every crystal stands beside it, never on it.
export function trail(seed){
 return Array.from({length:count},(_,i)=>{
  const r=abs(sin(seed*.19+i*17.3)*811.7)%1,x=6.4*sin(seed*.7+i*.62)+(r-.5)*1.2,side=x>0?-1:1;
  return {i,at:first+i*gap,x,rocks:[x+side*(3.7+r*2.6),x-side*(3.4+2*r)].filter(q=>abs(q)<11.2)};
 });
}
export function hitComet(s,p,ring){
 const k=comet(s);if(!k||abs(p.x-k.x)>1.05||abs(p.y-k.y)>.8)return false;
 s.secret.flash=8;if(--s.secret.hp<=0){s.secret.open=true;ring(523,784,1047,1568)}else ring([0,1047,880,698][s.secret.hp]);
 return true;
}
export const enterRift=s=>{const z=s.secret;if(!z.open||z.visits||z.run)return false;z.run=1;s.hits=[];s.shots=[];s.guarding=false;s.charge=0;return true};
// True while the ship is inside. The rift costs nothing but the shards you miss.
export function fly(s,u,c,ring){
 const z=s.secret;if(z.flash)z.flash--;if(z.glad)z.glad--;if(z.bump)z.bump--;
 if(!z.run)return false;
 z.run++;s.guarding=false;
 s.x=max(-10,min(10,s.x+(u.x||0)*(c.trait==='agile'?.205:.17)*(z.bump?.35:1)));
 const p=trail(c.seed)[z.next];
 if(p&&z.run>=p.at){
  z.next++;
  if(abs(p.x-s.x)<1.75){z.got++;z.glad=18;ring([392,440,494,587,659,784][z.got%6])}
  else if(p.rocks.some(x=>abs(x-s.x)<1.25)){z.bump=34;ring(147,98)}
 }
 if(z.run<runLength)return true;
 z.run=0;z.visits++;z.twin=z.got>=8;ring(392,523,659,988);return false;
}
export const wind=s=>s.stage<2||s.choice||s.queenPhase<2?0:(s.queenPhase===2?.034:.058)*sin(s.tick*.019+s.phase);
export function riftHint(s,c){
 const z=s.secret,en=c.lang==='en',say=(fr,uk,o={})=>({hint:en?uk:fr,...o});
 if(z.run)return {...say(z.bump?'Un cristal ! Reprends la ligne.':z.run<first?'La faille t’aspire. Suis les éclats.':'Suis la ligne d’éclats dorés.',z.bump?'A crystal! Get back on the line.':z.run<first?'The rift pulls you in. Follow the shards.':'Follow the line of golden shards.'),stat:(en?'Shards ':'Éclats ')+z.got+'/'+count,a:'',b:'',bonus:en?'Crystal rift':'Faille de cristal'};
 if(z.open&&!z.visits)return say('Le ciel s’est fendu. Finis l’escadrille.','The sky has split. Clear the squadron.');
 if(comet(s)&&z.hp<4)return say('La comète se fissure. Encore '+z.hp+'.','The comet is cracking. '+z.hp+' more.');
 if(comet(s)&&s.tick%420<170&&s.tick>120)return say('Une comète de glace passe au fond. Vise-la.','An ice comet drifts behind them. Hit it.');
 if(s.stage===2&&!s.choice&&s.queenPhase>1&&!s.warn&&s.tick%300<120)return say('Vent solaire ! Compense la dérive.','Solar wind! Steer against the drift.');
 if(s.stage===1&&z.twin&&s.tick<150)return say('Double canon. Balaie les deux lignes.','Twin guns. Sweep both lines.');
 return null;
}
export const riftRecap=(s,c)=>c.lang==='en'?s.secret.visits?'Crystal rift · Shards '+s.secret.got+'/'+count:'An ice comet still hides behind the guard':s.secret.visits?'Faille de cristal · Éclats '+s.secret.got+'/'+count:'Une comète de glace se cache derrière la garde';
export function solveRift(s,c,u,alternate){
 const z=s.secret;
 if(z.run){const p=trail(c.seed)[z.next],x=p?p.x:0;return {x:abs(x-s.x)<.16?0:sign(x-s.x),y:0,a:false,b:false}}
 const k=!alternate&&comet(s,s.tick+26);
 if(k&&!u.b){const x=max(-10,min(10,k.x));return {...u,x:abs(x-s.x)<.16?0:sign(x-s.x),a:true}}
 return u;
}
