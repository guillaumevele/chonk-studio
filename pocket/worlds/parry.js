// The impact is derived from the completed turn. The image strip has no gameplay state.
export const counterTime=.447;
export function parryFrame(d,age,reduced=false){
  if(d.last!=='guard'||d.previousMove!=='storm'||d.taken!==0||d.riposte!==2)return -1;
  const frame=Math.floor((age-counterTime)*40+3+1e-8);
  if(frame<0||frame>=12)return -1;
  return reduced?5:frame;
}
// Also run as an isolated Canvas 2D painter by the MCP. All inputs are plain data.
export function makeParry(accent){
  const cell=128,cols=4,rows=3,canvas=document.createElement('canvas');
  canvas.width=cols*cell;canvas.height=rows*cell;
  const ctx=canvas.getContext('2d',{willReadFrequently:true}),frames=[],tau=Math.PI*2;
  const mint='#7ff7df',white='#fffbe2';
  function shard(x,y,w,h,angle,fill){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(w*.18,-h);ctx.lineTo(w,0);ctx.lineTo(w*.18,h);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.restore();
  }
  for(let i=0;i<cols*rows;i++){
    const x=(i%cols)*cell,y=Math.floor(i/cols)*cell;
    frames.push({x,y,w:cell,h:cell,durationMs:25});
    if(i===0||i===11)continue;
    ctx.save();ctx.translate(x+64,y+64);
    const f=i-3,p=Math.max(0,f/8),lift=1-(1-p)**2,fade=1-p*p;
    ctx.globalAlpha=fade;
    const glow=ctx.createRadialGradient(0,0,1,0,0,31+lift*21);
    glow.addColorStop(0,'rgba(200,255,236,.58)');glow.addColorStop(.4,'rgba(52,224,193,.22)');glow.addColorStop(1,'rgba(72,235,216,0)');
    ctx.fillStyle=glow;ctx.fillRect(-63,-63,126,126);
    if(f<0){
      const size=i===1?10:21;
      shard(0,0,size,2.1,-.28,mint);shard(0,0,size*.75,2.6,1.29,white);
    }else{
      const radius=14+lift*34;
      ctx.lineWidth=1+3*(1-p);ctx.lineCap='round';
      for(let j=0;j<3;j++){
        const a=tau*j/3+lift*.79;
        ctx.beginPath();ctx.arc(0,0,radius,a,a+1.84-p*.79);
        ctx.strokeStyle=j===1?accent:mint;ctx.stroke();
      }
      for(let j=0;j<8;j++){
        const a=tau*j/8-.27+.092*lift;
        const r=(j%2?14:20)+lift*(j%2?23:33);
        const length=(1-p)*(j%2?8:15);
        shard(Math.cos(a)*r,Math.sin(a)*r,length,length*.19,a,j%3===0?accent:white);
      }
      const core=29*(1-p)**2;
      shard(0,0,core,core*.27,-.23,white);
      shard(0,0,core*.92,core*.26,1.34,white);
    }
    ctx.restore();
  }
  return {canvas,atlas:{id:'parry',format:1,columns:cols,rows,origin:'top-left',pivot:{x:64,y:64},impactFrame:3,loop:false,accent,frames}};
}
export function parrySprite(T,scene,accent){
  const {canvas,atlas}=makeParry(accent);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  texture.repeat.set(1/atlas.columns,1/atlas.rows);
  const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:false}));
  sprite.renderOrder=12;sprite.scale.setScalar(4.5);sprite.visible=false;
  scene.add(sprite);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  return (duel,age,x)=>{
    const i=parryFrame(duel,age,motion.matches);
    sprite.visible=i>=0;
    if(sprite.visible){
      const cell=atlas.frames[i];
      texture.offset.set(cell.x/canvas.width,1-(cell.y+cell.h)/canvas.height);
      sprite.position.set(x,.64,5.06);
    }
    return sprite.visible;
  };
}
