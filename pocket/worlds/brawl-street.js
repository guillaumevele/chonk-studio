// The market street in relief: stalls, kerb, paper lanterns and the great gong.
// Everything repeats, so each piece is modelled once and only the few in view
// are submitted.
import {modeller,face} from './kit.js';
const {sin,cos,PI,abs,max,min,floor}=Math;
// The camera never turns, so the paper can carry its own roundness.
const EYE=[0,.45,.893];
export function lantern(T,{core,edge,rib=0xffe3a0}){
 // Heights of the paper; three hoops are drawn as narrow bands of the same skin.
 const ys=[-.545,-.45,-.33,-.262,-.258,-.222,-.218,-.11,-.022,-.018,.018,.022,.11,.218,.222,.258,.262,.33,.45,.545],hoop=y=>[-.24,0,.24].some(h=>abs(y-h)<.0195);
 const {solid}=modeller(T)(k=>{
  k.lathe(core,[0,-.72,0],ys.map(y=>[.39*Math.sqrt(1-(y/.6)**2),y]),undefined,{seg:20});
  for(const s of [-1,1])k.rod(0x2b1a30,[0,-.72+s*.53,0],[.2,.11]);
  k.rod(0xffbd4d,[0,-1.45,0],[.035,.4,.055]).ball(0xffbd4d,[0,-1.29,0],.12).rod(0x2b1a30,[0,-.09,0],[.022,.26]);
 });
 const N=solid.attributes.normal,P=solid.attributes.position,C=solid.attributes.color,a=new T.Color(core),b=new T.Color(edge),q=new T.Color();
 for(let i=0;i<N.count;i++){
  const v=max(0,N.getX(i)*EYE[0]+N.getY(i)*EYE[1]+N.getZ(i)*EYE[2]),y=(P.getY(i)+.72)/.56;
  // The paper comes first in the merged piece, its hoops and caps after it.
  if(i<21*20){if(hoop(y*.56))q.set(rib).multiplyScalar(.6+.4*v);else q.copy(b).lerp(a,v**1.5*(1-.35*y*y))}else q.fromBufferAttribute(C,i).multiplyScalar(.6+.5*v);
  C.setXYZ(i,q.r,q.g,q.b);
 }
 return solid;
}
export function street(T,scene,{tintAt,panels}){
 const model=modeller(T),o=new T.Object3D(),q=new T.Color(),runs=[];
 // A row of equal pieces, of which only the stretch under the camera is drawn.
 const run=(geo,from,pitch,n,z=0,colour)=>{
  const m=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true}),12);m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);panels.push(m);
  runs.push((x,half)=>{m.count=0;const a=max(0,floor((x-half-from)/pitch)),b=min(n-1,floor((x+half+.3-from)/pitch));
   for(let i=a;i<=b&&m.count<12;i++){o.position.set(from+i*pitch,0,z);o.updateMatrix();m.setMatrixAt(m.count,o.matrix);q.copy(tintAt(from+(i+.5)*pitch));if(colour)q.multiply(colour[i%colour.length]);m.setColorAt(m.count++,q)}
   m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true});
  return m;
 };
 // Lamplight from the paper windows spills over the wood around them.
 const warm=(geo,power=1)=>{const P=geo.attributes.position,C=geo.attributes.color;
  for(let i=0;i<P.count;i++){const x=(P.getX(i)-2.5)/2.4,y=(P.getY(i)-3.5)/1.9,k=power*max(0,1-Math.hypot(x*.72,y))**1.4;C.setXYZ(i,min(1,C.getX(i)*(1+.5*k)+.34*k),min(1,C.getY(i)*(1+.3*k)+.12*k),C.getZ(i)*(1+.1*k)+.03*k)}return geo};
 const wood=0x4b2640,dark=0x331d38,rose=0x9d5058,post=0x2f1d3c;
 const stall=warm(face(model(k=>{
  k.box(dark,[2.5,1.25,.06],[5,2.4,.12],undefined,{cut:0});
  // Boarded front, on a stone footing, with inlaid lozenges.
  k.box(0x2b2140,[2.5,.15,.24],[5,.34,.5],undefined,{cut:.06}).box(rose,[2.5,.37,.2],[4.7,.08,.3],undefined,{cut:.02});
  for(let i=0;i<8;i++)k.box(wood,[.46+i*.583,1.33,.14],[.545,1.86,.14],undefined,{cut:0});
  for(let i=0;i<5;i++){const x=.75+i*.875;k.box(0xb35a56,[x,1.42,.21],[.34,.34,.08],[0,0,PI/4],{cut:0}).box(0x46203a,[x,1.42,.24],[.21,.21,.06],[0,0,PI/4],{cut:0})}
  // The counter: a thick board on brackets, and the sill behind it.
  k.box(0xc4644c,[2.5,2.42,.32],[4.62,.13,.52],undefined,{cut:.04}).box(0x7a3a46,[2.5,2.29,.22],[4.62,.16,.3],undefined,{cut:.03});
  for(const x of [.7,2.5,4.3])k.box(0x7a3a46,[x,2.12,.26],[.14,.36,.3],[.5,0,0],{cut:0});
  // Window bars.
  for(let i=0;i<13;i++)k.box(i%2?0x9a4a48:0x6b3040,[.31+i*.365,3.7,.05],[i%2?.045:.085,2.5,.07],undefined,{cut:0});
  for(let i=0;i<4;i++)k.box(0x6b3040,[2.5,2.86+i*.52,.06],[4.5,.055,.06],undefined,{cut:0});
  // Posts and head beam.
  k.box(post,[0,3.2,.26],[.36,6.2,.42],undefined,{cut:.06}).box(0x3c2c50,[0,.24,.26],[.52,.48,.54],undefined,{cut:.07}).box(0xc98a48,[0,.52,.26],[.43,.08,.47],undefined,{cut:.02}).box(0xc98a48,[0,2.42,.26],[.42,.09,.46],undefined,{cut:.02});
  k.box(post,[2.5,6.14,.28],[5,.34,.44],undefined,{cut:.06}).box(0xe07a58,[2.5,5.94,.34],[4.64,.07,.36],undefined,{cut:.02});
 }).solid));
 run(stall,-16,5,38,-6);
 // Split curtains: six cloths, hung with a pleat and a rounded hem.
 const cloth=(()=>{const pos=[],col=[],idx=[];
  for(let j=0;j<6;j++){const x0=.31+j*.735,o0=pos.length/3,w=.7;
   for(let i=0;i<=8;i++){const u=i/8-.5,fold=.05*cos(u*PI*4+j),hem=4.95-.3*Math.sqrt(max(0,1-(u*2)**2*.98)),x=x0+w*(u+.5),l=.8+.2*cos(u*PI*4+j-.6);
    for(const [y,z,s] of [[5.92,.3,.72],[(5.92+hem)/2,.36+fold,1],[hem,.4+fold*1.6,.9]]){pos.push(x,y,z);col.push(l*s,l*s,l*s)}
    if(i)for(let r=0;r<2;r++){const p=o0+i*3+r;idx.push(p-3,p-2,p,p-2,p+1,p)}}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g})();
 run(cloth,-16,5,38,-6,[0xc23c50,0x1a8c90,0xd6613f,0x5a4a9a].map(x=>new T.Color(x))).material.side=T.DoubleSide;
 const crest=(()=>{const pos=[],col=[],idx=[];q.set(0xffdba0);
  for(let j=0;j<6;j++){const o0=pos.length/3;for(let i=0;i<=16;i++)for(const r of [.1,.18]){const a=i/16*2*PI;pos.push(.66+j*.735+r*cos(a),5.02+r*sin(a),.475);col.push(q.r,q.g,q.b);if(i&&r>.15){const p=o0+i*2;idx.push(p-2,p-1,p,p-1,p+1,p)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);return g})();
 run(crest,-16,5,38,-6).material.side=T.DoubleSide;
 // Flower boxes on the counter, a different bloom at each stall.
 const bloom=warm(face(model(k=>{for(let i=0;i<10;i++){const x=.66+i*.41,s=.2+.05*sin(i*2.3);k.ball(i%3?0xffffff:0xe8d8d0,[x,2.6+.05*cos(i*1.7),.36+.07*sin(i*2.9)],[s*1.25,s,s*1.1],undefined,{seg:8,rows:4})}}).solid),.5);
 run(bloom,-16,5,38,-6,[0xf08a3e,0xffbe4a,0x86b46c].map(x=>new T.Color(x)));
 const leaves=face(model(k=>{for(let i=0;i<9;i++)k.ball(i%2?0x3f7a5a:0x2f6250,[.86+i*.41,2.53,.42+.05*cos(i*2)],[.34,.13,.2],[0,0,i%2?.4:-.4],{seg:6,rows:3})}).solid);
 run(leaves,-16,5,38,-6);
 // The kerb and the lower road close the picture at the near edge.
 const kerb=face(model(k=>{for(let i=0;i<2;i++)k.box(i?0x4a3b66:0x54416c,[.6+i*1.2,-.01,0],[1.17,.24,.46],undefined,{cut:.05})}).solid);
 for(let i=0,C=kerb.attributes.color;i<C.count;i++)C.setXYZ(i,C.getX(i)*.62,C.getY(i)*.62,C.getZ(i)*.66);
 run(kerb,-16,2.4,80,10.05);
 const low=new T.PlaneGeometry(192,16,24,1),tints=[];for(let i=0;i<low.attributes.position.count;i++){q.set(low.attributes.position.getY(i)>0?0x141029:0x0c0a1c).multiply(tintAt(low.attributes.position.getX(i)+80));tints.push(q.r,q.g,q.b)}
 low.setAttribute('color',new T.Float32BufferAttribute(tints,3));const road=new T.Mesh(low,new T.MeshBasicMaterial({vertexColors:true}));road.rotation.x=-PI/2;road.position.set(80,-.02,18.1);scene.add(road);panels.push(road);
 return (x,half)=>{for(const f of runs)f(x,half)};
}
// The gong hangs in a portico that stands on stone. Only the disc swings.
export function greatGong(T,scene){
 const model=modeller(T),lit=new T.MeshLambertMaterial({vertexColors:true}),root=new T.Group(),disc=new T.Group();
 const add=(draw,g)=>g.add(new T.Mesh(model(draw).solid,lit));
 add(k=>{
  for(const s of [-1,1]){
   k.box(0x4a3c5c,[s*1.86,.14,0],[.72,.3,.86],undefined,{cut:.08}).rod(0xd8383f,[s*1.86,1.9,0],[.17,3.4,.15]).rod(0xe8a640,[s*1.86,.42,0],[.215,.3]).rod(0xe8a640,[s*1.86,3.36,0],[.19,.14]);
   k.box(0xa82c38,[s*1.5,3.24,0],[.12,.72,.16],[0,0,s*.8],{cut:.04}).rod(0x2b1a30,[s*.78,3.36,.06],[.035,.5]).ring(0xe8a640,[s*.78,3.12,.06],[.08,.024],undefined,{seg:14});
   k.box(0x33203f,[s*2.36,3.79,0],[.72,.26,.5],[0,0,s*.2],{cut:.08});
  }
  k.box(0x33203f,[0,3.7,0],[4.2,.3,.52],undefined,{cut:.09}).box(0x46304f,[0,3.89,0],[4.36,.1,.6],undefined,{cut:.04}).box(0xe8a640,[0,3.83,.27],[4.24,.05,.06],undefined,{cut:.01}).box(0xa82c38,[0,3.42,0],[3.5,.14,.2],undefined,{cut:.04});
 },root);
 add(k=>k.lathe(0xeab04a,[0,-1.55,0],[[0,-.1],[1.3,-.1],[1.42,-.04],[1.46,.06],[1.42,.15],[1.33,.17],[1.25,.12],[1.16,.15],[.62,.21],[.52,.24],[.47,.33],[.34,.4],[0,.42]],[PI/2,0,0],{seg:44}),disc);
 add(k=>k.ring(0x8a4a22,[0,-1.55,.14],[1.25,.035],undefined,{seg:44}).ring(0xf2c060,[0,-1.55,.24],[.55,.03],undefined,{seg:30}),disc);
 disc.position.y=3.45;root.add(disc);root.position.set(131,0,-5);scene.add(root);
 return {root,disc};
}
