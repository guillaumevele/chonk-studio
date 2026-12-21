// Read only the resolved turn. Restored actions never replay and the battle
// clock stops with the game. This compositor is only bundled for pixel stories.
import {wake,spells,responds,beat,battleTime,motion,actionAge} from './spells.js';
import {arena as original} from './arena.js';
import {landscape} from './paysage.js';
import {cast} from './cast.js';
import {parryFrame,makeParry,counterTime} from './parry.js';

const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const pulse=(t,a,b,c)=>ease((t-a)/(b-a))*ease((c-t)/(c-b));
function strip(part){
  const {palette,runs}=POCKET_CAST[JSON.stringify(part)];
  const row=document.createElement('canvas');
  row.width=9*80;row.height=80;
  const g=row.getContext('2d'),image=g.createImageData(row.width,80);
  const bytes=atob(runs),data=image.data;
  let p=0;
  for(let i=0;i<bytes.length;i+=2){
    const len=bytes.charCodeAt(i),rgb=palette[bytes.charCodeAt(i+1)];
    if(rgb===null){p+=len*4;continue}
    for(let n=0;n<len;n++){
      data[p++]=rgb>>16;data[p++]=(rgb>>8)&255;data[p++]=rgb&255;data[p++]=255;
    }
  }
  g.putImageData(image,0,0);
  return row;
}
export function arena(ctx){
  const {scene,THREE:T,hero,c,medal}=ctx;
  if(c.saga.duelStyle!=='pixel')return original(ctx);
  hero.visible=false;
  const rows=cast(c,medal).map(strip),paint=landscape(c.saga.biome,c.seed);
  const parry=makeParry(c.accent);
  const panel=document.createElement('canvas');panel.width=320;panel.height=200;
  const g=panel.getContext('2d',{alpha:false});
  g.imageSmoothingEnabled=false;
  const tex=new T.CanvasTexture(panel);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;
  tex.minFilter=tex.magFilter=T.NearestFilter;
  scene.add(new T.Mesh(new T.PlaneGeometry(24,15),new T.MeshBasicMaterial({map:tex,toneMapped:false})));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const light='#fffbd6',gold='#ffc95a',blue='#6cfbe5',ink='#242240';
  function rect(x,y,w,h,tint){
    g.fillStyle=tint;g.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(a,b,x,y,w,tint){
    const count=Math.ceil(Math.max(1,Math.abs(x-a),Math.abs(y-b)));
    for(let i=0;i<=count;i++)rect(a+(x-a)*i/count,b+(y-b)*i/count,w,w,tint);
  }
  function star(x,y,r,color){
    rect(x-r,y,2*r+1,1,color);rect(x,y-r,1,2*r+1,color);
    if(r>2)rect(x-1,y-1,3,3,light);
  }
  function draw(n,i,x,dy=0){
    g.save();g.translate(Math.round(x),122);
    if(n===1)g.scale(-1,1);
    rect(-18,-1,36,3,'#21152f65');rect(-13,-3,26,6,'#261e395a');rect(-8,0,16,2,'#16172e84');
    g.drawImage(rows[n],i*80,0,80,80,-40,-68-Math.round(dy),80,80);
    g.restore();
  }
  function shield(x,dir,tint){
    for(let i=-22;i<=22;i++){
      const dx=dir*Math.round(7*Math.sqrt(1-i*i/510));
      rect(x+Math.min(0,dx),97+i,Math.abs(dx)+1,1,tint+'67');
      rect(x+dx,97+i,2,1,tint);
    }
    star(x+dir*6,97,5,light);
  }
  const clock=battleTime();
  let key='';
  return s=>{
    const d=s.duel;
    if(!d)return;
    const age=actionAge(d,clock(s,s.time));
    const calm=reduced.matches,t=calm?0:Math.floor(s.time*30)/30;
    const next=[t,d.round,s.attempt,calm,s.timer?calm?1:s.timer:0].join('/');
    if(next===key)return;
    key=next;
    const pose=beat(d,age,calm);
    const {sweep,vault,altitude}=motion(d,calm?1:pose);
    const active=age<.70,peace=d.outcome==='peace',act=d.last;
    const helped=i=>s.answers[i]===(c.saga.friends[i].helpButton==='B'?1:0);
    paint(g,t,{first:helped(0),second:helped(1),peace});
    const assist=active&&act==='assist',guard=active&&act==='guard';
    const thrust=active&&act==='strike',power=active&&act==='power';
    const storm=d.previousMove==='storm';
    const reply=active&&responds(d);
    if(!calm&&active&&!thrust){
      g.save();g.globalAlpha=(peace?.25:d.healed?.20:.33)*pulse(age,0,.14,.67);
      rect(0,0,320,200,'#121531');g.restore();
    }
    const move=thrust&&!calm?pulse(pose,.04,.198,.35):0;
    const counter=reply&&!calm&&!storm?pulse(pose,.317,counterTime,.63):0;
    const cast=reply&&!calm&&storm?pulse(age,.252,.335,.516):0;
    const hurt=!calm&&d.taken?pulse(pose,.44,.495,.64):0;
    const hit=!calm&&d.dealt?pulse(pose,.195,.248,.376):0;
    const meet=peace?(calm?1:ease(age/.53)):0;
    const left=87+move*102+sweep*74+29*meet-hurt*8,right=233-counter*102-6*cast-29*meet+hit*(power?16:9);
    const won=d.outcome==='won'&&(calm||age>.28),lost=d.outcome==='lost'&&(calm||age>.51);
    const step=1+Math.floor(pose*13)%4;
    const helpX=31+155*vault;
    if(assist&&d.dealt&&!calm)wake(g,age,pose,33,d.previousMove==='guard'?205:214);
    if(assist&&vault<.5)draw(2+d.helper,calm?8:step,helpX,calm?0:altitude+3);
    if(peace&&(calm||age>.59)){
      for(let j=0;j<10;j++){
        const a=t*.66+j*.628;
        star(160+23*Math.cos(a),88+14*Math.sin(a),j%3?1:2,j%2?gold:light);
      }
      const y=85+Math.round(2*Math.sin(t*3));
      for(let j=-7;j<=7;j++){
        const r=7-Math.abs(j);
        rect(160-r,y+j,r*2+1,1,ink);
        if(r)rect(161-r,y+j,r*2-1,1,j<0?light:gold);
      }
      rect(158,y-2,5,5,blue);
    }
    if(move||counter)for(let k=0;k<6;k++){
      const dir=move?-1:1,base=move?left:right;
      const x=base+dir*(18+4*k);
      line(x,101+k*4,x+dir*(3+k%3*3),101+k*4,1,k%2?light:gold);
    }
    const recoil=active&&calm;
    draw(0,peace||won?6:lost||d.taken&&age>=counterTime&&age<.603||recoil&&d.taken?7:guard||assist||power?5:move?step:0,
      left,move*6+sweep*5+hurt*3);
    if(assist&&vault>=.5)draw(2+d.helper,step,helpX,altitude+3);
    const wall=active&&d.previousMove==='guard'&&(thrust||power)&&(calm||age<.27);
    draw(1,peace||lost?6:won||d.dealt&&age>=.198&&age<.37||recoil&&d.dealt?7:wall||cast>.2?5:counter?step:0,
      right,counter*4+hit*3);
    if(assist&&reply&&!calm&&age>.32&&age<.57)shield(111,1,blue);
    if(wall)shield(211,-1,gold);
    if((guard||assist)&&calm)shield(111,1,blue);
    if(!calm&&active)spells(g,d,age,pose,{x:guard||assist?117:104,y:95,target:214,block:205,
      guarded:d.previousMove==='guard',hero:left,foe:right,accent:c.accent,includeWake:false});
    if(calm&&active&&d.healed)for(const x of [left-23,left+23]){
      rect(x-4,93,9,3,blue);rect(x-1,90,3,9,blue);
    }
    const i=parryFrame(d,calm&&active?.51:age,calm);
    if(i>=0){
      const f=parry.atlas.frames[i];
      g.drawImage(parry.canvas,f.x,f.y,128,128,82,61,72,72);
    }
    tex.needsUpdate=true;
  };
}
