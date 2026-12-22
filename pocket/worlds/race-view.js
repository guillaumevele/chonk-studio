import {snowSurface,powder} from './traces.js';
import {track,lap} from './circuits.js';
import {landscape} from './race-landscape.js';
import {rivalColors} from './race-hud.js';
import {raceCrates} from './race-crates.js';
import {kartEffects} from './race-effects.js';
import {motor} from './motors.js';

// Paint one repeating section of asphalt, in road coordinates. The tyre lines,
// ice fringe and reflected rails stay attached to the bends in both cameras.
function tarmac(T,ice,night){
 const width=256,height=512,rgba=new Uint8Array(width*height*4);
 const base=night?[36,34,65]:ice?[84,103,127]:[78,84,100];
 let seed=903;
 for(let row=0;row<height;row++){
   const phase=row*2*Math.PI/height;
   const bend=.66*Math.sin(phase)+.27*Math.cos(2*phase);
   const wear=.6+.4*Math.cos(phase*3);
   const light=.56+.27*Math.cos(phase*4)+.17*Math.sin(phase*7);
   for(let i=0;i<width;i++){
     const x=(i+.5)/16-8,edge=Math.abs(x)/8;
     seed=Math.imul(seed,1664525)+1013904223>>>0;
     const grit=seed/4294967296-.5;
     const wheel=Math.max(0,1-Math.abs(Math.abs(x-bend)-.86)*3.2);
     const rubber=wear*(wheel*wheel*12+Math.max(0,1-Math.abs(x-bend)/2.3)*5);
     const verge=edge**3;
     const snow=ice?Math.max(0,edge-.48+grit*.08+.038*bend)**2*310:0;
     const sheen=night?verge*(.54+light+grit*.33):0;
     const grain=grit*(ice?16:10)-rubber+light*4-verge*15;
     const j=(row*width+i)*4;
     rgba[j]=base[0]+grain+snow+sheen*(x<0?104:8);
     rgba[j+1]=base[1]+grain+snow+sheen*(x<0?19:83);
     rgba[j+2]=base[2]+grain+snow+sheen*(x<0?71:99);
     rgba[j+3]=255;
   }
 }
 const tex=new T.DataTexture(rgba,width,height);
 tex.colorSpace=T.SRGBColorSpace;tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;
 return tex;
}

export function view({scene,hero,THREE:T,c}){
 const {sin,cos,PI,abs}=Math;
 const eye=new T.PerspectiveCamera(55,1.6,.1,420);
 const course=c.rules?.circuit??1,ice=course===2,night=course===3;
 const sky=new T.Color(night?0x141331:ice?0x659cd3:0x36a9eb);
 const mist=night?0x6a468d:ice?0xffe6d1:0xffeed3;
 scene.background=sky;scene.fog=new T.FogExp2(mist,night?.0088:.0061);
 const horizon=new T.Color(mist),skyGeo=new T.SphereGeometry(290,40,22),rgb=[];
 for(let i=0;i<skyGeo.attributes.position.count;i++){
   const h=skyGeo.attributes.position.getY(i)/290;
   const shade=horizon.clone().lerp(sky,Math.min(1,Math.max(0,h*3.1)));
   // A warm band on the sunward side turns with the world, not the camera.
   const facing=(skyGeo.attributes.position.getZ(i)*.81-skyGeo.attributes.position.getX(i)*.58)/290;
   if(!night)shade.lerp(new T.Color(0xffebad),.92*Math.pow(Math.max(0,facing+h*.18),12));
   if(night)shade.lerp(new T.Color(0x0d102e),Math.min(1,Math.max(0,h-.3)));
   rgb.push(shade.r,shade.g,shade.b);
 }
 skyGeo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 const dome=new T.Mesh(skyGeo,new T.MeshBasicMaterial({side:T.BackSide,vertexColors:true,fog:false}));
 scene.add(dome);
 if(night)for(const l of scene.children)if(l.isLight){
   l.intensity*=.68;l.color.setHex(l.isHemisphereLight?0xbccaff:0xffc7ea);
 }
 const tmp=new T.Object3D(),v=new T.Vector3(),color=new T.Color();
 const geometry={box:new T.BoxGeometry(),cone:new T.ConeGeometry(.5,1,7),ball:new T.DodecahedronGeometry(.5),disc:new T.CylinderGeometry(.5,.5,1,12),peak:new T.ConeGeometry(.4,1,5)};
 let n=c.seed;const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 const lambert=new T.MeshLambertMaterial({side:T.DoubleSide}),flat=new T.MeshBasicMaterial({side:T.DoubleSide});
 const bins={};
 function place(kind,tint,x,y,z,w,h,d,yaw=0,rx=0,rz=0,basic=false){
   tmp.position.set(x,y,z);tmp.rotation.set(rx,yaw,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
   const bin=bins[kind+basic]??={kind,basic,list:[]};bin.list.push([tmp.matrix.clone(),tint]);
 }
 const road=(z,x=0)=>{const p=track(z,c.seed,course);p.x+=x*cos(p.yaw);p.z-=x*sin(p.yaw);return p};
 const palette=[0xff613e,0xffcf34,0x098887,0xff8054,0x177db3];
 const cream=0xfff0cc,terra=0xd14e30;
 function local(p,tint,y,w,h,d,shape='box',rot=0){
   place(shape,tint,p.x,p.y+y,p.z,w,h,d,p.yaw,0,rot);
 }
 function pine(p,h){
   local(p,0x915237,h*.31,.4,h*.62,.4,'disc');
   local(p,0x08594d,h*.64,h*.41,h*.88,h*.41,'cone');
   local(p,0x20785e,h*.78,h*.34,h*.68,h*.34,'cone');
 }
 function citrus(p,h){
   local(p,0x82423b,h*.3,.42,h*.58,.42,'disc');
   local(p,0x367535,h*.69,h*.91,h*.8,h*.91,'ball');
   local(p,0x7eaa39,h*.85,h*.7,h*.59,h*.7,'ball');
   for(let i=0;i<7;i++){
     const ph=PI*2*i/7;
     place('ball',0xff8a15,p.x+cos(ph)*.414*h,p.y+h*(.6+rnd()*.23),p.z+sin(ph)*.414*h,.36,.36,.36);
   }
 }
 // Join adjacent samples with shared corners to keep the verge flush through bends.
 const pts=[],cols=[],surface=[],uv=[],light=[];
 function pavement(i){
   const corners=[road(i,-7.65),road(i,7.65),road(i+1,7.65),road(i+1,-7.65)];
   for(const k of [0,1,2,0,2,3]){
     const p=corners[k],side=k===0||k===3?-1:1;
     const d=i+(k>1?1:0);
     surface.push(p.x,p.y,p.z);
     uv.push(side<0?0:1,d/36);
     // Directional shade from the uphill verge, or real light pools at neon gates.
     if(night){
       let gate=0;
       for(const entry of [135,360,608]){
         const delta=d-entry;
         if(delta>=-2&&delta<=32)gate=.5+.5*cos(delta*PI/3);
       }
       light.push(1+.26*gate,1+1.1*gate,1+.88*gate);
     }else{
       const across=.58*cos(p.yaw)+.81*sin(p.yaw);
       const rhythm=.53+.27*cos(d*PI/3)+.2*sin(d*PI/9);
       const shadow=Math.max(0,-side*across)*rhythm;
       light.push(1-.55*shadow,1-.42*shadow,1-.25*shadow);
     }
   }
 }
 function strip(i,l,r,y,col,rightColor=col,height=y,length=1){
   const b=[road(i,l),road(i,r),road(i+length,r),road(i+length,l)];
   color.setHex(col);
   const c1=color.clone().setHex(rightColor);
   for(const k of [0,1,2,0,2,3]){
     const p=b[k],isRight=k===1||k===2,tone=isRight?c1:color;
     pts.push(p.x,p.y+(isRight?height:y),p.z);cols.push(tone.r,tone.g,tone.b);
   }
 }
 // Joined rails follow the rise of the road. No overlapping boxes in the bends.
 function railing(i,side){
   const inside=side*8.39,outside=side*8.63;
   const face=night?0x494768:ice?0x476387:side>0?0xffdda2:0x14796b;
   const top=night?0x79779f:ice?0xb3d9ee:side>0?0xfff1cc:0x61b197;
   const trim=night?0x1d1b3e:ice?0x243b62:side>0?0xc38652:0x064844;
   strip(i,inside,inside,.46,trim,face,.68,2);
   strip(i,inside,outside,.68,top,face,.68,2);
   strip(i,outside,outside,.46,trim,face,.68,2);
 }
 // Bake a soft root shadow into the verge batch. Sample the track rise at
 // each fan vertex so the contact stays anchored on both sides of the pass.
 function rootShade(d,x,h){
   const side=Math.sign(x),radius=Math.min(2.15,h*.32),center=road(d,x);
   const shade=ice?0x6888a9:side<0?0x365433:0x9c5d42;
   const inner=ice?0xeaf9ff:side<0?0x99b84d:0xf2c178;
   const outer=ice?0xadc4e7:side<0?0x416846:0xe2a971;
   const edge=ice||side<0?17:13.9;
   const rim=[];
   for(let j=0;j<8;j++){
     const a=j*PI/4,offset=Math.max(9.5,Math.min(edge-.05,abs(x)+radius*cos(a)));
     const p=road(d+sin(a)*radius*.76,side*offset);
     const tint=new T.Color(inner).lerp(new T.Color(outer),(offset-9.5)/(edge-9.5));
     rim.push({p,tint});
   }
   color.setHex(shade);
   for(let j=0;j<8;j++){
     pts.push(center.x,center.y+.037,center.z);
     cols.push(color.r,color.g,color.b);
     for(const {p,tint} of [rim[j],rim[(j+1)%8]]){
       pts.push(p.x,p.y+.027,p.z);
       cols.push(tint.r,tint.g,tint.b);
     }
   }
 }
 let nextKerb=0,coloured=false;
 for(let i=0;i<lap;i++){
   pavement(i);
   // Shorter dashes on the approach to a tight bend. Use the same turn
   // threshold as the roadside arrows and change length only on a join.
   if(i===nextKerb){
     coloured=!coloured;
     nextKerb+=abs(road(i+11).curve)>.016?2:3;
   }
   if(i%8<4)strip(i,-.08,.08,.019,0xf8eabc);
   for(const side of [-1,1]){
     strip(i,side*6.32,side*6.51,.019,0xfffbef);
     strip(i,side*6.51,side*7.65,.017,coloured?(night?0xff408a:ice?0x126397:0xff542b):(night?0x25cfdf:0xfff3d9));
     const verge=night?0x343150:ice?0xeaf9ff:side<0?0x99b84d:0xf2c178;
     const railShade=night?(side<0?0x80365d:0x235578):ice?0x94b9d1:side<0?0x627c39:0xbb8651;
     const flank=night?0x1b1937:ice?0xadc4e7:side<0?0x416846:0xe2a971;
     strip(i,side*7.65,side*8.52,0,verge,railShade);
     strip(i,side*8.52,side*9.5,0,railShade,verge);
     strip(i,side*9.5,side*(ice||side<0?17:13.9),0,verge,flank);
     if(ice)strip(i,side*17,side*17,0,flank,0x69899d,-4);
     if(i%5===0){
       const p=road(i,side*9.34);
       if(p.curve*side>.016){
         // Outside kerb. Point toward the apex when approaching on the racing line.
         local(p,0x293d53,.69,.14,1.46,.14);
         place('box',0x1b2b41,p.x,p.y+2.01,p.z,1.58,1.6,.15,p.yaw);
         // Steel back and reflective cross rail, visible when checking behind.
         for(const [tint,w,h,z] of [[0x90a7b3,1.48,1.5,.09],[0xc5d5d9,1.43,.13,.13]])
           place('box',tint,p.x-sin(p.yaw)*z,p.y+2.01,p.z-cos(p.yaw)*z,w,h,.05,p.yaw);
         for(const j of [-1,1])place('box',night?0xff64b1:0xffda49,p.x+sin(p.yaw)*.12,p.y+2.01+.28*j,p.z+cos(p.yaw)*.12,.85,.25,.08,p.yaw,0,side*j*.75,true);
       }
     }
     if(i%4===0){
       const p=road(i,side*8.46);
       local(p,cream,.49,.21,1.12,.21);
       local(p,0x203e52,.9,.29,.26,.29);
       if(i%12===0)local(p,0xffad39,1.17,.23,.22,.23,'ball');
     }
     if(i%2===0)railing(i,side);
   }
   if(course!==1)continue;
   if(i%3===0){
    const p=road(i,-15);
    local(p,0xc28355,-6.7,14,11.8,10,'box');local(p,0x94b74f,-.7,13,.22,8);
    const q=road(i,10);
    local(q,0xdd9664,-6.8,5.3,11.8,8);
    if(i>145&&i<317||i>490&&i<625){
      local(q,0xeeba77,-.8,7,.28,8);
      if(i%9===0){
        const h=3+rnd()*2.9;
        citrus(road(i,11.8),h);rootShade(i,11.8,h);
      }
    }else if(i%27===0){
      local(q,0xd38756,-2,7,5,7,'ball');
    }
    const hill=road(i,-26-rnd()*9);
    local(hill,0xc26840,-3,27,17+rnd()*10,21,'ball');
    local(hill,0x499250,2,28,8+rnd()*13,20,'ball');
    if(i%6===0){
      const x=-11.2-rnd()*2,orange=i%18===0,h=orange?3+rnd()*3:4+rnd()*5;
      (orange?citrus:pine)(road(i,x),h);rootShade(i,x,h);
    }
    if(i%12===0){
      const home=road(i,-18);home.y+=1.2;
      const h=4+rnd()*5;
      local(home,i%24?0xffdeb0:cream,h*.36,6,h+4,7);
      local(home,terra,h*.86+2.25,7,.54,8);
      local(home,cream,h*.86+2.9,1,1.55,1.2);
      for(const row of [0,1])for(const offset of [-2,0,2]){
        const face=road(i,-14.94);
        place('box',0x1e696e,face.x+sin(face.yaw)*offset,home.y+h*.86+.41-row*2.35,face.z+cos(face.yaw)*offset,.14,1.46,1.08,face.yaw);
      }
      const ledge=road(i,-14.78);
      local(ledge,cream,h*.86+.83,.57,.15,6.42);
      local(ledge,i%36?0xec6533:0x25888d,h*.86+.65,.56,.27,6.42);
    }
   }
   if(i%24===0){
     const p=road(i,8.94);
     local(p,0x28374e,2.1,.12,4,.12);local(p,palette[i/24%5],3.64,.07,1.33,2.4);
   }
   if(i%120===36){
     const p=road(i,48);p.y=-.3;
     local(p,0xe79162,-.3,25,5,23,'ball');
     for(let j=0;j<5;j++)local(p,j%2?0xf66138:cream,3+j*3,6-j*.53,3.05,6-j*.53,'disc');
     local(p,0x263e52,16.3,5,.65,5,'disc');
     local(p,0xffc833,17.4,3.35,1.77,3.35,'disc');
     local(p,terra,19.5,4.65,2.65,4.65,'cone');
   }
 }
 if(course!==1)landscape(course,{road,place,local,rnd,lap,pine,rootShade});
 if(course===1)for(let i=0;i<60;i++){
   const p=road(i*12,32+rnd()*61);p.y=0;
   local(p,cream,.14,1.83,.77,5.32,'ball');
   local(p,0x43324b,3,.1,6,.1);
   local(p,palette[i%5],3.14,.35,5.33,2.59,'peak',.1);
   const land=road(i*12,97+rnd()*28);
   local(land,0x7299ae,-5,57,38+rnd()*49,58,'ball');
   place('ball',0x7196ad,land.x+17,0,land.z-9,43,18+rnd()*30,47);
 }
 if(!night)for(let i=0;i<35;i++){
   const p=road(18*i,41+rnd()*64);
   for(let j=0;j<4;j++)place('ball',j%2?0xfff9f0:0xfff2e3,p.x+7*j,42+rnd()*4,p.z,24,7+rnd()*8,14,0,0,0,true);
 }
 const surfaceGeo=new T.BufferGeometry();
 surfaceGeo.setAttribute('position',new T.Float32BufferAttribute(surface,3));
 surfaceGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 surfaceGeo.setAttribute('color',new T.Float32BufferAttribute(light,3));
 const asphalt=new T.MeshBasicMaterial({map:tarmac(T,ice,night),vertexColors:true});
 const tracks=ice&&c.rules?.snow==='tracks';
 const imprint=tracks?snowSurface(T,asphalt):null;
 const spray=tracks?powder(T,scene,road,geometry):null;
 scene.add(new T.Mesh(surfaceGeo,asphalt));
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(pts,3));mesh.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 scene.add(new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
 const sea=new T.Mesh(new T.PlaneGeometry(800,800),new T.MeshBasicMaterial({color:night?0x191d3a:ice?0xb5cfe3:0x14b8cf}));sea.rotation.x=-PI/2;sea.position.y=-1;scene.add(sea);
 if(course===1)for(let i=0;i<900;i++){
   const p=road(rnd()*lap,14+rnd()*100);p.y=-.972;
   local(p,i%4?0x79e9e9:0xe4fdff,0,1+rnd()*4,.024,.18);
 }
 for(let i=0;i<2;i++){
   local(road(0,i?8.62:-8.62),0x183648,3.2,.53,6.6,.6);
   for(let j=0;j<22;j++){
     const p=road(0,(j-10.5)*.79),co=(i+j)%2?0x1c3455:0xfff7db;
     local(p,co,6.52+.66*i,.80,.67,.5);
     local(road(i*.68,(j-10.5)*.665),co,.033,.67,.035,.68);
   }
 }
 for(const {list,kind,basic} of Object.values(bins)){
   const inst=new T.InstancedMesh(geometry[kind],basic?flat:lambert,list.length);
   list.forEach(([m,col],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,color.setHex(col))});
   scene.add(inst);
 }
 const fleet=[motor(T,c.color,true,hero),motor(T,c.color,false,null),...rivalColors.map((col,i)=>motor(T,col,i%2===1,null))];
 // A soft contact patch at each wheel and a broader falloff under the chassis.
 const decals=new Map();
 function tyreShadow(kart){
   if(decals.has(kart))return decals.get(kart);
   const texels=new Uint8Array(96*128*4);
   for(let j=0;j<128;j++)for(let i=0;i<96;i++){
     const x=abs((i+.5)/96-.5)*3.6,z=abs((j+.5)/128-.5)*(kart?4.8:5.7);
     const tyre=Math.exp(-(((x-(kart?.79:.836))/.255)**2+((z-(kart?.925:1.26))/.32)**2));
     const body=Math.exp(-((x/.98)**4+(z/(kart?1.38:1.84))**4));
     const o=4*(96*j+i);
     texels[o]=texels[o+1]=texels[o+2]=255;texels[o+3]=255*Math.min(.94,body*.66+.7*tyre);
   }
   const tex=new T.DataTexture(texels,96,128);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
   const shade=new T.MeshBasicMaterial({map:tex,color:0x0b1326,transparent:true,depthWrite:false});
   decals.set(kart,shade);return shade;
 }
 for(const [i,car] of fleet.entries()){
   const kart=i===0||i>1&&i%2===1;
   const shadow=new T.Mesh(new T.PlaneGeometry(3.6,kart?4.8:5.7),tyreShadow(kart));
   shadow.rotation.x=-PI/2;shadow.position.y=.005;
   car.add(shadow);scene.add(car);
 }
 const lamps=scene.children.filter(n=>n.isDirectionalLight).map(l=>({l,pos:l.position.clone(),power:l.intensity}));
 let garage=false;
 function portraitLight(visible,car){
   if(visible===garage)return;
   garage=visible;
   lamps.forEach(({l,pos,power},i)=>{
     if(visible)l.position.set(...(i?[-4,3,4]:[4,6,-5])).applyQuaternion(car.quaternion);
     else l.position.copy(pos);
     l.intensity=visible?(i?1.48:2.28):power;
   });
 }
 function drive(car,d,x,speed,turn,t){
   const p=road(d,x),front=road(d+1,x),back=road(d-1,x);
   car.position.set(p.x,p.y+.055,p.z);
   car.rotation.set(Math.atan2(front.y-back.y,Math.hypot(front.x-back.x,front.z-back.z)),p.yaw-turn*.145,-turn*Math.min(.062,speed*.002),'YXZ');
   car.userData.drive(speed,turn,t);
 }
 const crates=raceCrates(T,scene,road);
 const effects=kartEffects(T,scene,road,geometry);
 const follow=new T.Vector3();
 return function paint(s,clock,dt,mode){
  const cover=mode==='cover',kart=cover||s.kart,car=fleet[kart?0:1];
  fleet[0].visible=kart;fleet[1].visible=!kart;
  if(cover)drive(car,0,0,0,0,0);
  else drive(car,s.d,s.x,s.v,s.turn,clock);
  portraitLight(cover,car);
  s.cars.forEach((op,i)=>{
    const m=fleet[i+2];m.visible=!cover;
    drive(m,op.d,op.x,op.speed,Math.max(-1,Math.min(1,op.dx/7)),clock);
  });
  const direction=s.rear?-1:1;
  crates(s,cover);
  effects(s,car,cover);
  imprint?.(s);spray?.(s,cover);
  if(cover){
   // Camera, aim and up share the whole local frame, including road pitch.
   eye.fov=36;eye.up.set(0,1,0).applyQuaternion(car.quaternion);
   eye.position.copy(car.position).add(v.set(4.38,2.68,-6.27).applyQuaternion(car.quaternion));
   eye.lookAt(follow.set(1.36,.91,1.12).applyQuaternion(car.quaternion).add(car.position));
  }else{
   eye.up.set(0,1,0);
   // The rear view has its own chase point. It never flips steering or changes the simulation.
   const rear=road(s.d-direction*(s.rear?6.95:7.9),s.x*.89);
   const ahead=road(s.d+direction*(s.rear?8.2:6.6),s.x*.94);
   eye.position.set(rear.x,rear.y+(s.rear?4.1:4.4),rear.z);
   eye.lookAt(follow.set(ahead.x,ahead.y+1.04,ahead.z));
   eye.fov=(s.rear?63:54)+s.v*.14+Math.min(s.boost,1)*1.12;
  }
  dome.position.copy(eye.position);eye.updateProjectionMatrix();return {camera:eye};
 };
}
