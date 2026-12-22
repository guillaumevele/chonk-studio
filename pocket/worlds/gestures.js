// The portrait is a second actor with the same rig. It never advances the adventure.
import {animate} from './actor.js';
const poses=[['idle','Gestes'],['walk','Marche'],['guard','Garde'],['glad','Joie']];
export function previewActor(T,scene,model,shade,biome,button,en=false){
  const motionNames=['Poses','Walk','Guard','Joy'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const base=new T.Group();scene.add(base);
  base.position.set(5.8,-3.69,1);base.rotation.x=.19;
  model.position.y=-3.63;
  const enamel={harbor:0x17606c,grove:0x356348,summit:0x40537e}[biome];
  function disc(top,bottom,height,y,color){
    const part=new T.Mesh(new T.CylinderGeometry(top,bottom,height,56),new T.MeshStandardMaterial({color,roughness:.72}));
    part.position.y=y;base.add(part);
  }
  disc(2.84,2.7,.16,-.34,0x1b253c);
  disc(2.86,2.85,.2,-.18,enamel);
  disc(2.84,2.86,.057,-.052,0xfab96b);
  disc(2.77,2.78,.036,-.006,enamel);
  disc(2.47,2.47,.014,.021,0xffd584);
  disc(2.41,2.41,.016,.034,0x325264);
  base.add(shade);shade.rotation.x=-Math.PI/2;shade.position.set(0,.052,0);shade.scale.set(1.81,1.27,1);
  // A soft vignette separates the foreground from the active village.
  const sheet=document.createElement('canvas');sheet.width=sheet.height=128;
  const brush=sheet.getContext('2d',{willReadFrequently:true}),wash=brush.createRadialGradient(64,64,16,64,64,64);
  wash.addColorStop(0,'rgba(9,20,36,.57)');wash.addColorStop(.64,'rgba(9,20,36,.36)');wash.addColorStop(1,'rgba(9,20,36,0)');
  brush.fillStyle=wash;brush.fillRect(0,0,128,128);
  const texture=new T.CanvasTexture(sheet);
  const halo=new T.Mesh(new T.PlaneGeometry(18,21),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  halo.position.set(5.8,.4,-4);halo.renderOrder=-2;scene.add(halo);
  let index=0,age=0,turn=-.43;
  function select(i){
    index=i;age=0;
    const [key,label]=poses[i];
    button.dataset.pose=key;
    button.querySelector('span').textContent=en?motionNames[i]:label;
    if(en){
      button.setAttribute('aria-label',(i?motionNames[i]:'At rest')+'. Next pose, '+(i===3?'rest':motionNames[i+1]));
      return;
    }
    button.setAttribute('aria-label',(i?label:'Au repos')+'. Geste suivant, '+(i===3?'repos':poses[i+1][1]));
  }
  select(0);
  return {
    next(){select((index+1)%poses.length)},
    leave(){
      select(0);
      model.position.set(5.8,-4.18,1);model.scale.setScalar(4.7);
      model.userData.speed=0;model.userData.pose='stand';model.userData.mood='idle';
      base.visible=halo.visible=false;
      scene.add(shade);shade.rotation.x=0;shade.position.set(5.82,-4.18,-1.7);
      shade.scale.set(2.26,.24,1);shade.material.opacity=.42;
    },
    draw(t,dt,level,centered){
      const still=reduced.matches;
      const x=centered?0:5.74;
      const scale=centered?5.8:4.7;
      model.scale.setScalar(scale);
      base.scale.setScalar(scale/4.7);
      model.position.y=centered?-5.1:-3.63;
      base.position.y=model.position.y-.06;
      model.position.x=base.position.x=halo.position.x=x;
      const walking=index===1,guard=index===2;
      age+=dt;
      const yaw=walking?-.84:guard?-.57:-.36;
      turn=still?yaw:turn+(yaw-turn)*(1-Math.exp(-dt*11));
      model.rotation.y=turn+(still?0:.048*Math.sin(t*1.6));
      const data=model.userData;
      data.speed=walking?1:0;data.pose=guard?'guard':'stand';
      data.mood=guard?'brave':index===3?'glad':'idle';
      const phase=still?(walking?.16:index===3?.24:0):walking?age:t;
      animate(model,level,phase);
      shade.material.opacity=.46-(walking?.13*Math.abs(Math.sin(phase*9.6)):0);
    }
  };
}
