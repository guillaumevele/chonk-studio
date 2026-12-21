import {track,lap} from './race.js';
import {motor} from './motors.js';
export function view({scene,hero,THREE:T,c}){
 const {sin,cos,PI,abs}=Math;
 const eye=new T.PerspectiveCamera(55,1.6,.1,420);
 const sky=new T.Color(0x9fe0fa);
 scene.background=sky;scene.fog=new T.FogExp2(0xffefd9,.0061);
 const tmp=new T.Object3D(),v=new T.Vector3(),a=new T.Vector3(),color=new T.Color();
 const geometry={box:new T.BoxGeometry(),cone:new T.ConeGeometry(.5,1,7),ball:new T.DodecahedronGeometry(.5),disc:new T.CylinderGeometry(.5,.5,1,12),peak:new T.ConeGeometry(.4,1,5)};
 let n=c.seed;const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 const lambert=new T.MeshLambertMaterial({side:T.DoubleSide}),flat=new T.MeshBasicMaterial({side:T.DoubleSide});
 const bins={};
 function place(kind,tint,x,y,z,w,h,d,yaw=0,rx=0,rz=0,basic=false){
   tmp.position.set(x,y,z);tmp.rotation.set(rx,yaw,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
   const bin=bins[kind+basic]??={kind,basic,list:[]};bin.list.push([tmp.matrix.clone(),tint]);
 }
 const road=(z,x=0)=>{const p=track(z,c.seed);p.x+=x*cos(p.yaw);p.z-=x*sin(p.yaw);return p};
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
 const pts=[],cols=[];
 function strip(i,l,r,y,col){
   const b=[road(i,l),road(i,r),road(i+1,r),road(i+1,l)];
   color.setHex(col);
   for(const k of [0,1,2,0,2,3]){
     const p=b[k];pts.push(p.x,p.y+y,p.z);cols.push(color.r,color.g,color.b)
   }
 }
 for(let i=0;i<lap;i++){
   strip(i,-8,8,0,Math.floor(i/6)%2?0x4a5061:0x494f60);
   if(i%8<4)strip(i,-.08,.08,.019,0xf8eabc);
   for(const side of [-1,1]){
     strip(i,side*6.32,side*6.51,.019,0xfffbef);
     strip(i,side*6.51,side*7.65,.017,i%6<3?0xff542b:0xfff3d9);
     strip(i,side*7.65,side*(side<0?17:13.9),-.025,side<0?0x93b344:0xe9ba79);
     if(i%4===0){
       const p=road(i,side*8.46);
       local(p,cream,.49,.21,1.12,.21);
       local(p,0x203e52,.9,.29,.26,.29);
       if(i%12===0)local(p,0xffad39,1.17,.23,.22,.23,'ball');
     }
     if(i%2===0){
       const p=road(i,side*8.52);
       local(p,side>0?0xf9e4b7:0x167974,.57,.23,.22,3.54);
     }
   }
   if(i%3===0){
    const p=road(i,-15);
    local(p,0xc28355,-6.7,14,11.8,10,'box');local(p,0x94b74f,-.7,13,.22,8);
    const q=road(i,10);
    local(q,0xdd9664,-6.8,5.3,11.8,8);
    if(i>145&&i<317||i>490&&i<625){
      local(q,0xeeba77,-.8,7,.28,8);
      if(i%9===0)citrus(road(i,11.8),3+rnd()*2.9);
    }else if(i%27===0){
      local(q,0xd38756,-2,7,5,7,'ball');
    }
    const hill=road(i,-26-rnd()*9);
    local(hill,0xc26840,-3,27,17+rnd()*10,21,'ball');
    local(hill,0x499250,2,28,8+rnd()*13,20,'ball');
    if(i%6===0){
      const on=road(i,-11.2-rnd()*2);
      if(i%18===0)citrus(on,3+rnd()*3);
      else pine(on,4+rnd()*5);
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
 for(let i=0;i<60;i++){
   const p=road(i*12,32+rnd()*61);p.y=0;
   local(p,cream,.14,1.83,.77,5.32,'ball');
   local(p,0x43324b,3,.1,6,.1);
   local(p,palette[i%5],3.14,.35,5.33,2.59,'peak',.1);
   const land=road(i*12,97+rnd()*28);
   local(land,0x7299ae,-5,57,38+rnd()*49,58,'ball');
   place('ball',0x7196ad,land.x+17,0,land.z-9,43,18+rnd()*30,47);
 }
 for(let i=0;i<35;i++){
   const p=road(18*i,41+rnd()*64);
   for(let j=0;j<4;j++)place('ball',0xfff8ea,p.x+7*j,42+rnd()*4,p.z,24,7+rnd()*8,14);
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(pts,3));mesh.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 scene.add(new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
 const sea=new T.Mesh(new T.PlaneGeometry(800,800),new T.MeshBasicMaterial({color:0x14b8cf}));sea.rotation.x=-PI/2;sea.position.y=-1;scene.add(sea);
 for(let i=0;i<900;i++){
   const p=road(rnd()*lap,14+rnd()*100);p.y=-.972;
   local(p,i%4?0x79e9e9:0xe4fdff,0,1+rnd()*4,.024,.18);
 }
 for(let i=0;i<2;i++){
   local(road(0,i?7.34:-7.34),0x183648,3.2,.53,6.6,.6);
   for(let j=0;j<22;j++){
     const p=road(0,(j-10.5)*.665),co=(i+j)%2?0x1c3455:0xfff7db;
     local(p,co,6.52+.66*i,.68,.67,.5);
     local(road(i*.68,(j-10.5)*.665),co,.033,.67,.035,.68);
   }
 }
 for(const {list,kind,basic} of Object.values(bins)){
   const inst=new T.InstancedMesh(geometry[kind],basic?flat:lambert,list.length);
   list.forEach(([m,col],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,color.setHex(col))});
   scene.add(inst);
 }
 const fleet=[motor(T,c.color,true,hero),motor(T,c.color,false,null),...['#1b8ddd','#ffae34','#954ee3','#2dd7a9'].map((col,i)=>motor(T,col,i%2===1,null))];
 for(const car of fleet){
   const shadow=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x192031,transparent:true,opacity:.58,depthWrite:false}));
   shadow.rotation.x=-PI/2;shadow.position.y=.044;shadow.scale.set(1.16,1.77,1);
   car.add(shadow);scene.add(car);
 }
 function drive(car,d,x,speed,turn,t){
   const p=road(d,x),front=road(d+1,x),back=road(d-1,x);
   car.position.set(p.x,p.y+.055,p.z);
   car.rotation.set(Math.atan2(front.y-back.y,Math.hypot(front.x-back.x,front.z-back.z)),p.yaw-turn*.18,0,'YXZ');
   car.userData.drive(speed,turn,t);
 }
 const crates=Array.from({length:5},()=>{
   const g=new T.Group();scene.add(g);
   for(const [w,h,d,col,y,rz,z] of [[1.52,1.5,1.5,0xff8824,.76,0,0],[1.61,.14,1.59,cream,1.44,0,0],[1.61,.14,1.59,cream,.14,0,0],[1.25,.25,.07,cream,.79,.8,.79],[1.25,.25,.07,cream,.79,-.8,.79]]){
     const m=new T.Mesh(geometry.box,new T.MeshLambertMaterial({color:col}));m.scale.set(w,h,d);m.position.set(0,y,z);m.rotation.z=rz;g.add(m);
   }
   return g;
 });
 const parts=new T.InstancedMesh(geometry.box,lambert,22);parts.frustumCulled=false;scene.add(parts);
 for(let j=0;j<22;j++)parts.setColorAt(j,color.setHex(j%3?0xff9421:cream));
 const follow=new T.Vector3();
 return function paint(s,clock,dt,mode){
  const cover=mode==='cover',kart=s.kart,car=fleet[kart?0:1];
  fleet[0].visible=kart;fleet[1].visible=!kart;
  drive(car,s.d,s.x,s.v,s.turn,clock);
  s.cars.forEach((op,i)=>{const m=fleet[i+2];m.visible=!cover;drive(m,op.d,op.x,op.speed,0,clock)});
  const head=s.boxes.findIndex(b=>b.d>s.d);
  crates.forEach((g,i)=>{
    const b=s.boxes[head+i];g.visible=!cover&&head!==-1&&!!b&&b.d-s.d<108;
    if(g.visible){const p=road(b.d,b.lane);g.position.set(p.x,p.y+.045,p.z);g.rotation.y=p.yaw}
  });
  const f=s.burst?s.age-s.burst.t:1;
  parts.visible=f<.84;
  if(parts.visible){
    const p=road(s.burst.d,s.burst.lane);
    for(let i=0;i<22;i++){
     const dx=sin(i*7)*f*6,dz=cos(i*7)*f*7-f*13,dy=Math.max(.08,1+f*(3+i%8)-16*f*f);
     tmp.position.set(p.x+dx*cos(p.yaw)+dz*sin(p.yaw),p.y+dy,p.z+dz*cos(p.yaw)-dx*sin(p.yaw));
     tmp.rotation.set(f*8,i+f*7,i*f*3);tmp.scale.set(.24,.21,.56).multiplyScalar(Math.min(1,(.84-f)*3));tmp.updateMatrix();parts.setMatrixAt(i,tmp.matrix);
    }parts.instanceMatrix.needsUpdate=true;
  }
  if(cover){
   eye.fov=38.5;eye.position.copy(car.position).add(v.set(3.9,2.42,-5.7).applyAxisAngle(a.set(0,1,0),car.rotation.y));
   eye.lookAt(car.position.clone().add(v.set(1.40,.89,1.11).applyAxisAngle(a.set(0,1,0),car.rotation.y)));
  }else{
   const rear=road(s.d-7.9,s.x*.89),ahead=road(s.d+6.6,s.x*.94);
   eye.position.set(rear.x,rear.y+4.4,rear.z);
   eye.lookAt(follow.set(ahead.x,ahead.y+1.04,ahead.z));
   eye.fov=54+s.v*.14+s.boost*1.12;
  }
  eye.updateProjectionMatrix();return {camera:eye};
 };
}
