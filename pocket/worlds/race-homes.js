// The hill town above the coast. Three houses, drawn once and repeated.
// Local axes: +x is the road side, +z faces the arriving kart.
import {modeller} from './kit.js';
const cream=0xfff0cc,terra=0xd14e30,teal=0x25888d,leaf=0x2c7a4b,glass=0x1d5563;
const chance=(a,b=0)=>{const n=Math.sin(a*19.71+b*47.3)*21733.17;return n-Math.floor(n)};
const plans=[
 {wall:0xffdcab,shut:teal,floors:3,awning:terra,balcony:1},
 {wall:0xf7b48b,shut:0x3f7f5a,floors:2,awning:teal,climber:true},
 {wall:0xfff1d8,shut:0xd8603c,floors:3,awning:0xf5a93a,balcony:2,climber:true},
 {wall:0xf6cf78,shut:0x2f6f9c,floors:2,awning:terra,balcony:1},
];
// The far build drops what is thinner than a pixel up there.
function house(k,{wall,shut,floors,awning,balcony,climber},far){
 const H=floors*2.75;
 k.box(wall,[0,H/2-1,0],[6,H+2,7],undefined,{cut:.14});
 k.box(0xd7a878,[0,.1,0],[6.2,1.1,7.2],undefined,{cut:.1});
 k.box(cream,[0,H+.02,0],[6.6,.26,7.6],undefined,{cut:.08});
 // Tiles in four courses, each one overhanging the next.
 for(let j=0;j<4;j++)k.rod(j%2?0xe2683f:terra,[0,H+.38+j*.44,0],[5.35-j*1.15,.5,4.3-j*1.15],[0,Math.PI/4,0],{seg:4,flat:true});
 k.box(cream,[-1.3,H+1.7,1.2],[.8,1.7,.8]);k.box(terra,[-1.3,H+2.6,1.2],[1,.16,1]);
 // A window, on the road side (`road`) or on the gable.
 const window=(road,u,y,tall=1.35)=>{
  const at=(o,v,h=0)=>road?[3+o,y+h,u+v]:[u+v,y+h,3.5+o],size=(t,w,h)=>road?[t,h,w]:[w,h,t],flat={cut:0};
  k.box(cream,at(.02,0),size(.14,1.16,tall+.26),undefined,{cut:.04});k.box(glass,at(.09,0),size(.06,.86,tall),undefined,flat);
  if(!far)k.box(0x5fa3a8,at(.125,-.2,.22),size(.01,.3,tall*.5),undefined,flat);k.box(cream,at(.14,0),size(.03,.06,tall),undefined,flat);
  for(const v of [-.86,.86])k.box(shut,at(.07,v),size(.09,.5,tall+.12),undefined,flat);
  if(!far)k.box(cream,at(.16,0,-tall/2-.14),size(.34,1.5,.11),undefined,flat);
 };
 for(let f=0;f<floors;f++){
  const y=1.75+f*2.75;
  for(const u of [-2.3,0,2.3])if(f||u)window(true,u,y);
  for(const u of [-1.5,1.5])window(false,u,y);
  if(f)for(const u of [-1.5,1.5]){k.box(0xb5562f,[u,y-.98,3.78],[1.3,.26,.34],undefined,{cut:.04});k.ball(leaf,[u,y-.82,3.82],[1.28,.34,.42],undefined,{seg:9,rows:4});for(let j=0;j<(far?0:5);j++)k.ball([0xf2557e,0xffd2dc,0xff8a5c][(j+f)%3],[u-.5+j*.25,y-.7+.07*Math.sin(j*2.7+u),3.86+.08*Math.cos(j*3.1)],.22+.05*(j%2),undefined,{seg:6,rows:4})}
 }
 k.box(0x7a3420,[3.05,1.3,0],[.12,2.2,1.15],undefined,{cut:.03});k.box(cream,[3.02,1.42,0],[.1,2.5,1.5],undefined,{cut:.03});k.box(0x7a3420,[3.08,1.3,0],[.12,2.2,1.1],undefined,{cut:.03});
 for(let j=0;j<6;j++)k.box(j%2?cream:awning,[3.62,2.95,-1.12+j*.45],[1.35,.09,.45],[0,0,-.42],{cut:0});
 if(balcony){
  const y=.42+balcony*2.75;
  k.box(cream,[3.55,y,0],[1.15,.16,3.6],undefined,{cut:.05});k.box(0x2c4658,[4.06,y+.88,0],[.07,.07,3.5],undefined,{cut:0});
  for(let j=0;j<(far?0:13);j++)k.box(0x2c4658,[4.06,y+.46,-1.7+j*.283],[.045,.8,.045],undefined,{cut:0});
  for(const z of [-1.4,1.45]){k.rod(0xc9572f,[3.8,y+.25,z],[.17,.34,.23],undefined,{seg:8});k.ball(leaf,[3.8,y+.62,z],[.62,.55,.62],undefined,{seg:8,rows:6})}
 }
 // Bougainvillea: one trunk at the corner, leaves flat against both walls, bracts in clusters on the leaves.
 if(climber){
  k.tube(0x6b4a35,[0,0,0],[[3.12,-.6,3.62],[3.16,1.2,3.6],[3.06,2.6,3.66],[3.14,4.2,3.58]],.075,undefined,{long:6,seg:6});
  for(let j=0;j<13;j++){
   const up=j/12,y=.9+up*4.3,on=j%2,away=.15+chance(j)*(.5+up*1.15),s=.95+chance(j,3)*.5,at=on?[3.06,y,3.45-away]:[2.95-away,y,3.56];
   k.ball([leaf,0x3b8a55,0x256c43][j%3],at,on?[.34,s*.95,s*1.15]:[s*1.15,s*.95,.34],undefined,{seg:far?6:8,rows:far?4:5});
   if(j)for(let q=0;q<(far?1:2);q++){const u=(chance(j,q+5)-.5)*s*.85,v=(chance(j,q+9)-.5)*s*.7,w=.36+chance(j,q+13)*.16+(far?.12:0);k.ball([0xe0457a,0xff86ae,0xd23a72][(j+q)%3],on?[at[0]+.13,y+v,at[2]+u]:[at[0]+u,y+v,at[2]+.13],on?[.2,w*.8,w]:[w,w*.8,.2],undefined,{seg:6,rows:4})}
  }
 }
}
export function raceHomes(T,scene,{road,lap,levels,open=()=>true}){
 const model=modeller(T),[built,plain]=[false,true].map(far=>plans.map(plan=>model(k=>house(k,plan,far)).solid)),spots={},dummy=new T.Object3D(),shade=new T.Color();
 for(let i=0;i<lap;i+=12){
  if(!open(i,-1))continue;
  const p=road(i,-18.2-chance(i)*.9),kind=Math.floor(i/12)%7%4;
  (spots[kind+'|'+Math.floor(p.x/90)+','+Math.floor(p.z/90)]??=[]).push([p,i]);
 }
 const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 for(const [key,list] of Object.entries(spots)){
  const mesh=new T.InstancedMesh(built[key[0]],paint,list.length);
  list.forEach(([p,i],j)=>{
   dummy.position.set(p.x,p.y-.62+chance(i,2)*.9,p.z);dummy.rotation.set(0,p.yaw+(chance(i,3)-.5)*.16,0);dummy.scale.set(1,.94+chance(i,4)*.22,.96+chance(i,5)*.12);dummy.updateMatrix();
   mesh.setMatrixAt(j,dummy.matrix);mesh.setColorAt(j,shade.setRGB(.94+chance(i,6)*.08,.94+chance(i,7)*.08,.95+chance(i,8)*.06));
  });
  mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();levels?.add(mesh,built[key[0]],plain[key[0]],34);scene.add(mesh);
 }
}
