export {view} from './pulse-view.js';
import {freshRift,hitComet,enterRift,fly,wind,riftHint,riftRecap,solveRift} from './pulse-secret.js';

export const template={
  title:'La reine des aurores',gear:['Réacteur','Bouclier','Prisme'],place:'Le cirque des pôles',hero:'Iona',kind:'pilot',companion:'Alba',
  color:'#ff642e',sky:'#100e36',accent:'#55ffe9',seed:397,
  story:'Alba a replié toutes les aurores dans ses ailes de cuivre. Son armure se referme sur elle. Iona met le cap sur les essaims de garde.',
  chapters:['Percer la garde de cuivre','Désarmer les deux escadrilles','Libérer les ailes d’Alba'],
  finaleTitles:['Le ciel pour tous','La grande migration'],
  ending:'Iona disperse les aurores. Un ruban de lumière se pose sur chaque toit. Pour la première fois, même les enfants du sud veillent toute la nuit.',
  alternate:'Iona rend les aurores à Alba. La reine les déroule derrière elle pour baliser la nuit. Au matin, les oiseaux égarés sont tous rentrés.'
};

const {abs,sin,cos,min,max}=Math;
export const floorY=-4.55,coverY=-2.65;
function signal(s,...notes){s.event++;s.sound=notes}
function wave(s,c){
  s.tick=0;s.round=0;s.warn=null;s.hits=[];s.shots=[];s.foes=[];s.nextVolley=48;
  s.shields=[-6.7,0,6.7].map(x=>({x,hp:5}));
  s.health=s.maxHp;s.energy=100;s.lock=0;s.inv=48;s.guarding=false;
  s.charge=0;s.flare=0;s.queenPhase=1;s.echo=null;
  const boss=s.stage===2,count=boss?1:s.stage?10:5;
  for(let i=0;i<count;i++){
    const hp=boss?42+c.difficulty*8:i>=5?4:2+s.stage;
    const x=boss?0:(i%5-2)*4,y=boss?3.5:i>=5?4.6:2.1;
    s.foes.push({i,x,y,hp,maxHp:hp,flash:0});
  }
}
export function create(c){
  const s={time:0,status:'playing',stage:0,fin:'',event:0,sound:[],x:0,phase:(c.seed%997)*.017,
    maxHp:8-c.difficulty,delay:0,inv:0,misses:0,choice:false,ready:false,sparks:[]};
  if(c.rules?.secret==='on')s.secret=freshRift();
  wave(s,c);return s;
}
function burst(s,x,y,tone){
  s.sparks.push({x,y,tone,age:0});
  if(s.sparks.length>16)s.sparks.shift();
}
function fire(s,x,y,vx,vy){s.hits.push({x,y,vx,vy})}
// The shield stores hostile fire. Spread out first, then curve towards
// different surviving targets. Keep only numeric IDs for deterministic replay.
function counter(s){
  const targets=s.foes.slice().sort((a,b)=>abs(a.x-s.x)-abs(b.x-s.x));
  const span=s.charge;
  for(let i=-span;i<=span;i++){
    const target=targets[(i+span)%targets.length];
    s.shots.push({x:s.x,y:floorY+.65,prism:true,target:target.i,vx:i*.155,vy:.22,age:0});
  }
  s.charge=0;s.flare=22;
  signal(s,523,659,784,1047);
}
function guide(p,foes){
  if(++p.age>5){
    const f=foes.find(f=>f.i===p.target&&f.hp)||foes.find(f=>f.hp&&f.y>=p.y);
    if(f){
      const dx=f.x-p.x,dy=f.y-p.y;
      const rate=.46/max(.46,Math.hypot(dx,dy));
      p.vx+=(dx*rate-p.vx)*.37;p.vy+=(dy*rate-p.vy)*.37;
    }
  }
  p.x+=p.vx;p.y+=p.vy;
}
function attack(s,c){
  const d=c.difficulty,t=s.tick;
  if(s.stage<2){
    if(t%(60-d*6-s.stage*11))return;
    const f=s.foes[(c.seed+s.round*7)%s.foes.length];
    s.round++;
    const speed=.084+d*.009;
    const aim=max(-.085,min(.085,(s.x-f.x)*speed/(f.y-floorY)));
    fire(s,f.x,f.y,aim,-speed);
    if(s.stage)for(const dir of [-1,1])fire(s,f.x,f.y,aim+.052*dir,-speed);
    return;
  }
  const queen=s.foes[0];
  // Echoes leave the exact same marked lanes, even if the ship has moved.
  // In the last movement, the centre line gives a full three-charge parry.
  if(s.echo&&!--s.echo.left){
    const {rays,speed,remaining}=s.echo;
    for(const {x,y,slope} of rays)fire(s,x,y,slope*speed,-speed);
    s.echo=remaining>1?{rays:[rays[1]],speed,remaining:1,left:7}:null;
  }
  // Les trajectoires restent fixées à leur annonce, même si la cible bouge.
  if(!s.warn&&t>=s.nextVolley){
    const fan=c.rules?.volley===3||c.rules?.volley!==1&&(s.round+c.seed)%2===0;
    const rays=[];
    if(fan){
      for(let i=-3;i<=3;i++)rays.push({x:queen.x,y:queen.y,slope:(s.x-queen.x)/(queen.y-floorY)+i*.33});
    }else{
      for(let i=-3;i<=3;i++)rays.push({x:max(-10,min(10,s.x))+i*3,y:6,slope:0});
    }
    const duration=62-d*6-(s.queenPhase-1)*4;
    s.warn={fan,rays,left:duration,duration,phase:s.queenPhase};
  }
  if(!s.warn||--s.warn.left>0)return;
  const {rays,phase,fan}=s.warn;
  const speed=.16+d*.012+(phase-1)*.012;
  for(const {x,y,slope} of rays){
    fire(s,x,y,slope*speed,-speed);
    if(!fan&&phase===1)fire(s,x,y+.95,0,-speed);
  }
  if(phase>1)s.echo={rays:[rays[1],rays[3],rays[5]],speed,remaining:phase-1,left:7};
  s.warn=null;s.round++;s.nextVolley=t+32-(s.queenPhase-1)*6;
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time+=1/60;
  s.sparks=s.sparks.filter(p=>++p.age<23);
  if(s.choice){
    if(!u.a&&!u.b)s.ready=true;
    if(s.ready&&!!u.a!==!!u.b){
      s.fin=u.a?'main':'alt';s.stage=3;s.status='won';
      signal(s,392,494,587,784);
    }
    return;
  }
  if(s.secret?.run){
    if(!fly(s,u,c,(...n)=>signal(s,...n))){s.stage++;wave(s,c)}
    return;
  }
  if(s.secret)fly(s,u,c,(...n)=>signal(s,...n));
  s.tick++;
  if(s.inv)s.inv--;
  if(s.delay)s.delay--;
  if(s.lock)s.lock--;
  if(s.flare)s.flare--;
  s.x=max(-10,min(10,s.x+(u.x||0)*(c.trait==='agile'?.205:.17)+(s.secret?wind(s):0)));
  s.guarding=!!u.b&&!s.lock;
  if(!s.guarding&&s.charge)counter(s);
  if(s.guarding){
    s.energy=max(0,s.energy-1);
    if(!s.energy)s.lock=96;
  }else s.energy=min(100,s.energy+.68);
  const boss=s.stage===2;
  for(const f of s.foes){
    if(f.flash)f.flash--;
    const p=s.phase+s.tick*(boss?.017:.024)+f.i*.28;
    if(boss){
      const phase=f.hp*3>f.maxHp*2?1:f.hp*3>f.maxHp?2:3;
      if(s.queenPhase!==phase){
        s.queenPhase=phase;
        signal(s,330,494,phase===2?659:880);
      }
      if(!s.warn){
        const speed=.13+.022*(phase-1);
        f.x+=max(-speed,min(speed,(5.7+.48*(phase-1))*sin(p)-f.x));
        f.y+=(3.45+.53*cos(p*2)-f.y)*.15;
      }
    }else{
      f.x=(f.i%5-2)*4+sin(p)*(s.stage?1.55:1);
      f.y=(f.i>=5?4.6:2.1)+cos(p+f.i)*.62;
      if(s.stage===1&&f.i<5){
        // A single escort dives and returns while the rear line covers it.
        const dive=max(0,sin(s.tick*.023+f.i*1.257)-.8)*5;
        f.y-=2.25*dive;
        f.x+=dive*sin(p)*.75;
      }
    }
  }
  if(u.a&&!s.delay){
    if(s.secret?.twin)s.shots.push({x:s.x-.42,y:floorY+.65},{x:s.x+.42,y:floorY+.65});
    else s.shots.push({x:s.x,y:floorY+.65});
    s.delay=c.trait==='swift'?6:8;
  }
  s.shots=s.shots.filter(p=>{
    if(p.prism)guide(p,s.foes);else p.y+=.36;
    if(s.secret&&hitComet(s,p,(...n)=>signal(s,...n))){burst(s,p.x,p.y,'ice');return false}
    const f=s.foes.find(q=>q.hp&&abs(p.x-q.x)<(boss?1.45:c.trait==='steady'?.99:.8)&&abs(p.y-q.y)<(boss?1.03:.7));
    if(!f)return p.y<7&&(!p.prism||p.age<48);
    f.flash=5;f.hp--;
    burst(s,p.x,p.y,f.hp?'ice':'gold');
    return false;
  });
  s.foes=s.foes.filter(f=>f.hp);
  if(!s.foes.length){
    if(boss){
      s.choice=true;s.hits=[];s.shots=[];s.warn=null;s.echo=null;s.guarding=false;s.charge=0;s.flare=0;
    }else if(!s.secret||!enterRift(s)){
      s.stage++;wave(s,c);
    }
    signal(s,392,523,659);return;
  }
  attack(s,c);
  s.hits=s.hits.filter(p=>{
    p.x+=p.vx;p.y+=p.vy;
    if(p.y<floorY-1||abs(p.x)>12)return false;
    const shelter=s.shields.find(q=>q.hp&&abs(q.x-p.x)<1.17&&abs(p.y-coverY)<.22);
    if(shelter){
      shelter.hp--;burst(s,p.x,p.y,'ice');return false;
    }
    const r=s.guarding?1.03:.48;
    if((p.x-s.x)**2+(p.y-floorY)**2>r*r)return true;
    burst(s,p.x,p.y,s.guarding?'ice':'gold');
    if(s.guarding&&s.charge<3){
      s.charge++;
      signal(s,440,[659,784,988][s.charge-1]);
    }
    if(!s.inv&&!s.guarding){s.health--;s.inv=70;signal(s,196,147)}
    return false;
  });
  if(!s.health){
    // Reprise sur place avec une réserve accrue, sans annuler les impacts acquis.
    s.misses++;s.health=s.maxHp;s.inv=150;s.energy=100;s.lock=0;s.hits=[];s.echo=null;
    s.shields.forEach(q=>q.hp=5);
  }
}
export function hud(s,c){
  if(s.secret&&s.status==='won')return {recap:riftRecap(s,c)};
  if(s.choice)return {stat:'Aurores libres',hint:s.ready?'A disperse les aurores · B les rend à '+c.companion:'Relâche A et B pour choisir.',
    a:'Disperser',b:'Rendre',bonus:'Le dernier vol'};
  const boss=s.stage===2,found=s.secret?riftHint(s,c):null;
  if(s.secret?.run)return found;
  const hint=s.inv>80?'Renforts en place. Reprends le tir.':
    s.charge?'Prisme '+s.charge+'/3 · Relâche B pour riposter.':
    s.flare?'Riposte du prisme !':
    s.warn?(s.warn.fan?'Éventail annoncé':'Salve verticale')+' · Quitte les lignes roses.':
    s.lock?'Bouclier vide · Glisse derrière un abri bleu.':
    !s.stage&&s.tick<330?'Gauche et droite pour viser · Maintiens A pour tirer.':
    boss?'Phase '+s.queenPhase+'/3 · Vise le cœur doré.':
    'B absorbe les tirs roses · Relâche pour riposter.';
  return {stat:'Coque '+s.health+' · B '+Math.ceil(s.energy)+' %',hint,a:'Tirer',b:'Bouclier',
    bonus:boss?'Armure '+s.foes[0].hp:'Gardes '+s.foes.length,...(s.inv>80||s.charge||s.warn||s.lock?null:found)};
}
export function solve(s,c,alternate=false){
  const u=aim(s,c,alternate);
  return s.secret&&!s.choice?solveRift(s,c,u,alternate):u;
}
function aim(s,c,alternate){
  if(s.secret?.run)return {x:0,y:0,a:false,b:false};
  if(s.choice)return s.ready?{a:!alternate,b:alternate,x:0,y:0}:{a:false,b:false,x:0,y:0};
  const target=s.foes[0];
  const x=abs(target.x-s.x)<.11?0:Math.sign(target.x-s.x);
  const b=s.charge<3&&s.hits.some(p=>p.y<floorY+1.5&&abs(p.x-s.x)<1.7);
  return {x,y:0,a:true,b};
}
