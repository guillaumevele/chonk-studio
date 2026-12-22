import {manoeuvre,available} from './aerobatics.js';
import {freshCave,flyCave,inCave,kind,caveHint,caveRecap,caveAim} from './soar-secret.js';
export {view} from './soar-view.js';
export const template={
  title:'Le courrier des alizés',place:'Les îles de Safran',hero:'Nina',kind:'pilot',companion:'Élie',
  color:'#ed4632',sky:'#72cfea',accent:'#ffcf56',seed:263,
  story:'Élie a écrit une valse pour le mariage de sa sœur. Porte sa partition au piano du port ou aux violons du bac avant la cérémonie.',
  chapters:['Franchir les arches','Choisir les musiciens','Livrer la partition'],
  ending:'Au port, Élie tourne les pages pour la pianiste. Sur le quai, sa sœur ouvre le bal dans les bras de sa femme.',
  alternate:'Les violonistes du bac déplient la partition. Quand la passerelle tombe, les deux mariées dansent déjà.'
};
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const {sin,abs}=Math;
export function create(c){
  const k=c.seed%9-4;
  return {time:0,status:'playing',stage:0,fin:'',event:0,sound:[],d:0,x:0,y:4,vx:0,vy:0,speed:22,
    gates:[[175,k,10],[380,21+k,17],[610,-16+k,12]],index:0,route:0,
    wind:c.rules?.wind??(1+c.seed%3),phase:(c.seed%100)*.06,
    loop:null,loops:0,used:-1,pitch:0,
    retry:0,misses:0,note:'',life:0,drop:0,roll:0,land:0,
    ...(c.rules?.secret==='on'?{secret:freshCave()}:{})};
}
function signal(s,...notes){s.event++;s.sound=notes}
function again(s,note){
  s.retry=48;s.misses++;s.note=note;s.life=150;signal(s,294,220);
}
function restart(s){
  const prev=s.gates[s.index-1];
  s.d=s.stage===2?1350:s.stage===1?650:prev?prev[0]+15:0;
  s.x=s.stage===2?s.route*18:prev?prev[1]:0;
  s.y=s.stage===2?15:prev?prev[2]:4;
  s.vx=s.vy=s.land=0;s.speed=21;if(s.secret)s.secret.in=false;
}
export function ferry(s){return 19+12*sin(s.phase+s.time*.47)}
// La dérive du parachute est prévisible depuis le largage.
export function drift(s){return s.wind*1.6*sin(s.phase+s.time*.55)}
function gust(s){
  return s.wind*(s.stage===1?1.8:.94)*sin(s.d*.035+s.phase);
}
function win(s){
  s.fin=s.route<0?'main':'alt';s.stage=3;s.status='won';signal(s,330,415,494,659);
}
export function step(s,u,c){
  if(s.status!=='playing')return;
  s.time+=1/60;
  if(s.life)s.life--;
  if(s.retry){if(!--s.retry)restart(s);return}
  if(!inCave(s)&&manoeuvre(s,u,signal))return;
  if(s.drop){
    s.d+=s.speed/60;
    if(++s.drop>=96)win(s);
    return;
  }
  const port=s.stage===2&&s.route<0,boat=s.stage===2&&s.route>0;
  const power=u.a&&!boat,brake=u.b;
  const speed=brake?13:power?(c.trait==='swift'?39:35):24;
  s.speed+=(speed-s.speed)*.054;
  const response=c.trait==='agile'?.135:.09;
  s.vx+=(u.x*16+gust(s)*kind(s)*(c.trait==='steady'?.45:1)-s.vx)*response;
  s.vy+=(u.y*10-s.vy)*response;
  s.x=clamp(s.x+s.vx/60,-40,40);s.y=clamp(s.y+s.vy/60,1.3,36);
  s.d+=s.speed/60;s.roll+=(s.vx/24-s.roll)*.09;
  if(s.secret)flyCave(s,c,(...n)=>signal(s,...n));
  const margin=3-c.difficulty+Math.min(s.misses,3);
  if(s.stage===0){
    const [d,x,y]=s.gates[s.index];
    if(s.d<d)return;
    if(abs(s.x-x)>10+margin||abs(s.y-y)>7+margin*.55){
      again(s,abs(s.x-x)>10+margin?'Vise le milieu des deux fanions.':s.y>y?'Descends sous la voûte.':'Monte au niveau des fanions.');return;
    }
    if(++s.index===3)s.stage=1;
    signal(s,392,494,587);return;
  }
  if(s.stage===1){
    if(!s.route&&s.d>=900){
      if(abs(s.x)<10){again(s,'À gauche le piano, à droite les violons.');return}
      s.route=Math.sign(s.x);signal(s,440,554);
    }
    if(s.route&&s.d>=1070&&s.d<1280){
      const high=s.route<0;
      if(s.x*s.route<7|| (high?s.y<22-margin:s.y>12+margin)){
        s.route=0;again(s,high?'Côté port, monte au-dessus des pins.':'Côté bac, reste sous la brume.');return;
      }
    }
    if(s.d>=1340){s.stage=2;signal(s,392,523,659)}
    return;
  }
  if(port){
    const lined=abs(s.x+20)<8+margin;
    if(s.d>1620&&lined&&s.y<2.1&&brake&&s.speed<17){
      if(++s.land>=85){win(s);return}
    }else s.land=0;
    if(s.d>1760)again(s,'Entre les bouées, descends et maintiens B.');
  }else if(boat){
    if(u.a&&abs(s.d-1670)<31+margin*3&&s.y>=10&&s.y<=26&&abs(s.x+drift(s)-ferry(s))<9+margin){
      s.drop=1;s.dx=s.x;s.dy=s.y;s.dz=s.d;s.offset=drift(s);signal(s,523,784);
    }else if(s.d>1715)again(s,'Aligne le colis sur le bac et maintiens A.');
  }
}
export function hud(s,c){
  if(s.secret&&s.status==='won')return {recap:caveRecap(s,c)};
  const port=s.route<0,boat=s.stage===2&&!port;
  let hint='',d=0;
  if(s.stage===0){
    const [z,x,y]=s.gates[s.index];d=z;
    hint=abs(s.x-x)>7?(s.x<x?'Vire à droite':'Vire à gauche'):abs(s.y-y)>4?(s.y<y?'Monte':'Descends'):'Cap sur les fanions jaunes';
    hint+=' · Arche '+(s.index+1)+'/3';
  }else if(s.stage===1){
    d=s.route?1280:900;
    hint=!s.route?'Gauche : piano du port · Droite : violons du bac':
      port?'Tiens la gauche et monte au-dessus des pins.':'Tiens la droite sous la brume, à moins de 12 m.';
  }else if(boat){
    d=1670;
    hint=s.drop?'La partition descend sur le pont.':s.y<10?'Monte entre 10 et 26 m.':s.y>26?'Descends entre 10 et 26 m.':
      abs(s.x+drift(s)-ferry(s))>8?(s.x+drift(s)<ferry(s)?'Vire à droite vers le bac.':'Vire à gauche vers le bac.'):'Maintiens A pour larguer sur le bac.';
  }else{
    d=1620;
    hint=s.land?'Garde B · Amerrissage '+Math.floor(100*s.land/85)+' %':
      abs(s.x+20)>7?(s.x<-20?'À droite vers les bouées.':'À gauche vers les bouées.'):'Descends sur l’eau en maintenant B.';
  }
  if(s.secret)hint=caveHint(s,c)||hint;
  if(s.loop)hint='Looping · '+(s.loops+1)+'/3';
  return {loopReady:!inCave(s)&&available(s),stat:Math.ceil(Math.max(0,d-s.d))+' m · Alt. '+Math.round(s.y)+' m',hint:s.life&&!s.loop?s.note:hint,a:boat?'Larguer':'Gaz',b:'Frein',bonus:s.stage===1?'Port ou bac ?':port?'Piano du port':'Violons du bac'};
}
export function solve(s,c,alternate=false){
  let x,y,b=false;
  if(!s.stage)[,x,y]=s.gates[s.index];
  else if(s.stage===1){x=alternate?22:-22;y=alternate?7:29}
  else if(s.route<0){x=-20;y=1;b=s.d>1570}
  else{x=ferry(s)-drift(s);y=18}
  if(s.secret)[x,y]=caveAim(s,c.seed,x,y,alternate);
  const stick=v=>abs(v)<.65?0:Math.sign(v);
  return {x:stick(x-s.x-s.vx*.15),y:stick(y-s.y-s.vy*.15),a:!b,b};
}
