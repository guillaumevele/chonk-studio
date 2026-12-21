// Build an offline pixel sheet from the actual RPG rig. No uploaded models or scripts.
import * as T from 'three';
import {actor,sheetPose} from './actor.js';

// The palette is fitted once across all outfits and angles to avoid hue jumps during play.
function indexColors(bytes,budget){
  const hist=new Map();
  for(let i=0;i<bytes.length;i+=4){
    if(bytes[i+3]<128)continue;
    const r=bytes[i],g=bytes[i+1],b=bytes[i+2],key=r*65536+g*256+b;
    const bin=hist.get(key);
    if(bin)bin.count++;else hist.set(key,{rgb:[r,g,b],count:1});
  }
  if(!hist.size)throw Error('Personnage invisible');
  const box=colors=>{
    const lo=[255,255,255],hi=[0,0,0];let mass=0;
    for(const {rgb,count} of colors){
      mass+=count;
      for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],rgb[j]);hi[j]=Math.max(hi[j],rgb[j])}
    }
    const ranges=hi.map((v,j)=>v-lo[j]),width=Math.max(...ranges);
    return {colors,mass,axis:ranges.indexOf(width),score:width*Math.cbrt(mass)};
  };
  const boxes=[box([...hist.values()])];
  while(boxes.length<budget){
    boxes.sort((a,b)=>b.score-a.score);
    if(!boxes[0].score)break;
    const {colors,axis,mass}=boxes.shift();
    colors.sort((a,b)=>a.rgb[axis]-b.rgb[axis]);
    let cut=0,w=0;
    while(w<mass/2&&cut<colors.length-1)w+=colors[cut++].count;
    boxes.push(box(colors.slice(0,cut)),box(colors.slice(cut)));
  }
  const palette=boxes.map(({colors,mass})=>[0,1,2].map(j=>Math.round(colors.reduce((s,c)=>s+c.rgb[j]*c.count,0)/mass)));
  for(const entry of hist.values()){
    const [r,g,b]=entry.rgb;let best=Infinity;
    for(const color of palette){
      const error=2*(r-color[0])**2+3*(g-color[1])**2+(b-color[2])**2;
      if(error<best){best=error;entry.output=color}
    }
  }
  for(let i=0;i<bytes.length;i+=4){
    if(bytes[i+3]<128){bytes.fill(0,i,i+4);continue}
    const color=hist.get(bytes[i]*65536+bytes[i+1]*256+bytes[i+2]).output;
    bytes.set(color,i);bytes[i+3]=255;
  }
  return palette.map(c=>'#'+c.map(x=>x.toString(16).padStart(2,'0')).join(''));
}

// A shared ink, a pinpoint and a single iris colour stay outside the adaptive ramp.
function portraitInks(kind){
  return [0x171629,0xf5fbff,({diver:0x42f1d2,fox:0xffbc53,cat:0x70decb,bird:0x366794})[kind]||0x5586ad];
}
function markEyes(bytes,width,{x,y,row,guard,glad,eyes,yaw=0,hurt=false,duel=false},inks,kind){
  if(row===3)return;
  const [ink,light,iris]=inks,diver=kind==='diver',base=diver?iris:ink;
  const mark=(a,b,color)=>{
    const i=4*((y+b)*width+x+a);
    if(bytes[i+3]!==255)return;
    bytes[i]=(color>>16)&255;bytes[i+1]=(color>>8)&255;bytes[i+2]=color&255;
  };
  for(const eye of eyes){
    const side=Math.sign(eye.x);
    if((row===1&&side<0)||(row===2&&side>0))continue;
    const profile=row!==0;
    const cx=duel?40+Math.round(30*(eye.x*Math.cos(yaw)+eye.z*Math.sin(yaw)))-(side>0&&yaw?1:0):32+(profile?(row===1?-1:1)*Math.round(eye.z*25-1.6):side*Math.round(eye.x*side*25));
    const cy=duel?Math.round(68-eye.y*30):Math.round(56-eye.y*25);
    if(hurt){
      mark(cx-side,cy,base);mark(cx,cy,base);mark(cx+side,cy-1,base);
      continue;
    }
    if(glad){
      mark(cx-1,cy,base);mark(cx,cy-1,base);mark(cx+1,cy,base);
      continue;
    }
    if(profile){
      mark(cx,cy-1,base);mark(cx,cy,base);mark(cx,cy+1,base);
      mark(cx+(row===1?1:-1),cy,base);
      mark(cx,cy-1,light);
      continue;
    }
    if(duel&&!diver){
      for(const dy of [-1,0,1])for(const dx of [-1,0,1])mark(cx+dx,cy+dy,ink);
      mark(cx,cy-2,ink);mark(cx,cy+1,iris);mark(cx,cy-1,light);
      if(guard){mark(cx-side,cy-2,ink);mark(cx,cy-3,ink);mark(cx+side,cy-3,ink)}
      continue;
    }
    if(guard){
      mark(cx-side,cy-1,base);mark(cx,cy-2,base);mark(cx+side,cy-2,base);
      mark(cx-1,cy,base);mark(cx,cy,base);mark(cx+1,cy,base);
      mark(cx,cy-1,light);mark(cx,cy+1,base);
      continue;
    }
    // Rounded eyes. The catchlight stays inside the upper edge on both sides.
    if(diver){
      for(const dy of [-1,0,1]){mark(cx,cy+dy,iris);mark(cx-side,cy+dy,iris)}
      mark(cx,cy-1,light);continue;
    }
    mark(cx,cy-2,base);
    for(let i=-1;i<=1;i++){mark(cx+i,cy-1,base);mark(cx+i,cy,base)}
    mark(cx,cy+1,base);
    mark(cx,cy-1,light);
    mark(cx,cy+1,iris);
  }
}

export function paint({kind,color,medal,stage,hero,gear}){
  const size=64,columns=9,rows=4,w=columns*size,h=rows*size;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
  renderer.setSize(w,h*3,false);renderer.setClearColor(0,0);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.28,1.28,2.24,-.32,.1,30);
  camera.position.z=10;
  const model=actor(kind,color,medal);scene.add(model);
  scene.add(new T.HemisphereLight(0xfff8ee,0x9cadcf,1.76));
  const key=new T.DirectionalLight(0xffefd8,2.1);key.position.set(-5,9,7);scene.add(key);
  const rim=new T.DirectionalLight(0x9aceff,1.2);rim.position.set(1,2,-4);scene.add(rim);
  const frames=[],marks=[],directions=['down','left','right','up'];
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h*3;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  try{
    renderer.setScissorTest(true);
    for(let level=0;level<3;level++)for(let row=0;row<rows;row++){
      model.rotation.y=[0,-Math.PI/2,Math.PI/2,Math.PI][row];
      for(let col=0;col<columns;col++){
        const walk=col>0&&col<=6,guard=col===7,glad=col===8;
        model.userData.speed=walk?1:0;model.userData.pose=guard?'guard':'stand';
        model.userData.mood=guard?'brave':glad?'glad':'idle';
        const eyes=sheetPose(model,level,walk?(col-1)*Math.PI*2/6/9.6:glad?.24:0,size/2.56);
        const x=col*size,y=row*size,bottom=h*3-level*h-y-size;
        marks.push({x,y:level*h+y,row,guard,glad,eyes});
        renderer.setScissor(x,bottom,size,size);renderer.setViewport(x,bottom,size,size);
        renderer.render(scene,camera);
        if(stage===level)frames.push({x,y,w:size,h:size,direction:directions[row],action:walk?'walk':guard?'guard':glad?'glad':'idle',ms:walk?109:guard?320:glad?640:800});
      }
    }
    if(renderer.getContext().isContextLost())throw Error('Rendu 3D interrompu');
    ctx.drawImage(renderer.domElement,0,0);
    const all=ctx.getImageData(0,0,w,h*3),inks=portraitInks(kind);
    const ramp=indexColors(all.data,48-inks.length);
    for(const entry of marks)markEyes(all.data,w,entry,inks,kind);
    const palette=[...new Set([...ramp,...inks.map(c=>'#'+c.toString(16).padStart(6,'0'))])];
    canvas.height=h;ctx.putImageData(all,0,-stage*h);
    for(const {x,y} of frames){
      const pixels=ctx.getImageData(x,y,size,size).data;
      let solid=0;
      for(let i=0;i<size*size;i++)if(pixels[i*4+3]){
        if(i%size===0||i%size===size-1||i<size||i>=size*(size-1))throw Error('Personnage hors cadre');
        solid++;
      }
      if(solid<210)throw Error('Image de personnage incomplète');
    }
    const atlas={id:'sprites',format:1,kind,hero,stage,gear:gear[stage],origin:'top-left',pivot:{x:32,y:56},columns,rows,palette,frames};
    return {atlas,data:canvas.toDataURL('image/png').split(',')[1]};
  }finally{renderer.dispose()}
}


// A single strip per costume, drawn from the actual rig. The walking frames
// share the same eye anchors even when the feet change their leading side.
export function battleSheets(parts){
  const w=9*80,h=80,renderer=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
  renderer.setSize(w,h,false);renderer.setClearColor(0,0);renderer.setScissorTest(true);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-40/30,40/30,68/30,-12/30,.1,30);
  camera.position.z=10;
  scene.add(new T.HemisphereLight(0xfff8ee,0x9cadcf,1.76));
  const key=new T.DirectionalLight(0xffefd8,2.1);key.position.set(-5,9,7);scene.add(key);
  const rim=new T.DirectionalLight(0x9aceff,1.2);rim.position.set(1,2,-4);scene.add(rim);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  try{
    return parts.map(({kind,color,medal,stage})=>{
      const model=actor(kind,color,medal),marks=[],inks=portraitInks(kind);
      scene.add(model);
      for(let i=0;i<9;i++){
        const walk=i>=1&&i<=4,guard=i===5,glad=i===6,hurt=i===7;
        const yaw=glad||i===8?0:.385,x=i*80;
        model.rotation.y=yaw;
        Object.assign(model.userData,{speed:walk?1:0,pose:guard?'guard':'stand',
          mood:guard?'brave':glad?'glad':hurt?'hurt':'idle'});
        const eyes=sheetPose(model,stage,walk?((i-1)*Math.PI/2+.5)/9.6:0,30);
        marks.push({x,y:0,row:0,guard,glad,hurt,eyes,yaw,duel:true});
        renderer.setScissor(x,0,80,h);renderer.setViewport(x,0,80,h);renderer.render(scene,camera);
      }
      if(renderer.getContext().isContextLost())throw Error('Rendu du duel interrompu.');
      ctx.clearRect(0,0,w,h);ctx.drawImage(renderer.domElement,0,0);
      const bytes=ctx.getImageData(0,0,w,h).data;
      indexColors(bytes,48-inks.length);
      for(const entry of marks)markEyes(bytes,w,entry,inks,kind);
      scene.remove(model);
      model.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
      // Palette index zero is the only transparent colour. Runs never cross
      // the end of the buffer and are decoded synchronously at the first duel.
      const palette=[null],indices=new Map(),lengths=[],solid=new Array(9).fill(0);
      for(let j=0;j<w*h;j++){
        const i=j*4,x=j%80,y=Math.floor(j/w),frame=Math.floor((j%w)/80);
        let id=0;
        if(bytes[i+3]){
          if(!x||x===79||!y||y===79)throw Error('Duel hors cadre pour '+kind+' / '+frame);
          solid[frame]++;
          const rgb=bytes[i]*65536+bytes[i+1]*256+bytes[i+2];
          if(!indices.has(rgb)){indices.set(rgb,palette.length);palette.push(rgb)}
          id=indices.get(rgb);
        }
        const n=lengths.length;
        if(n&&id===lengths[n-1]&&lengths[n-2]<255)lengths[n-2]++;
        else lengths.push(1,id);
      }
      if(solid.some(n=>n<210))throw Error('Pose de duel absente pour '+kind);
      return {palette,runs:btoa(String.fromCharCode(...lengths))};
    });
  }finally{renderer.dispose()}
}
