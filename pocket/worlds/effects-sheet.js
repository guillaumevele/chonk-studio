import {beat,spells,motion,actionAge} from './spells.js';
import {makeParry,parryFrame} from './parry.js';

// Standalone VFX layers. Fixed preview coordinates, no combat state or scores.
export function paintEffects(accent){
  const cellW=320,cellH=128,cropY=24,columns=7,count=21;
  const canvas=document.createElement('canvas'),cell=document.createElement('canvas');
  const clips=['guard','power','strike','tonic','assist','peace'];
  canvas.width=columns*cellW;canvas.height=clips.length*3*cellH;
  cell.width=cellW;cell.height=cellH;
  const g=cell.getContext('2d',{willReadFrequently:true}),dest=canvas.getContext('2d');
  g.translate(0,-cropY);g.imageSmoothingEnabled=false;
  const parry=makeParry(accent),frames=[],tags=[];
  for(const last of clips){
    const guard=last==='guard',peace=last==='peace';
    const cue={last,previousMove:guard?'storm':'rest',outcome:peace?'peace':'fight',
      dealt:Number(['strike','power','assist'].includes(last)),taken:0,healed:Number(last==='tonic'),riposte:guard?2:0};
    const first=frames.length;
    let visible=0;
    for(let i=0;i<count;i++){
      const age=actionAge(cue,i/30),pose=beat(cue,age),t=frames.length;
      const x=t%columns*cellW,y=Math.floor(t/columns)*cellH;
      g.clearRect(0,cropY,cellW,cellH);
      const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
      const step=last==='strike'?102*ease((pose-.04)/.158)*ease((.35-pose)/.152):0;
      spells(g,cue,age,pose,{x:117,y:95,target:214,block:205,hero:87+step+74*motion(cue,pose).sweep,foe:233,accent});
      const p=parryFrame(cue,age);
      if(p>=0){
        const f=parry.atlas.frames[p];
        g.drawImage(parry.canvas,f.x,f.y,128,128,82,61,72,72);
      }
      if(g.getImageData(0,0,cellW,cellH).data.some((v,j)=>j%4===3&&v>0))visible++;
      dest.drawImage(cell,x,y);
      frames.push({x,y,w:cellW,h:cellH,tick:i*2,durationTicks:2});
    }
    if(visible<5)throw Error('Effet manquant pour '+last);
    tags.push({name:last,from:first,to:frames.length-1,loop:false});
  }
  return {atlas:{id:'spells',format:1,accent,ticksPerSecond:60,origin:'top-left',offset:{x:0,y:cropY},
    stage:{w:320,h:200},tags,frames},data:canvas.toDataURL('image/png').split(',')[1]};
}
