// Below the quay: a brick gallery, tram 13 with its three passengers, and the
// engine room. Each fuse gives one of them its light back. The place is drawn far
// under the station, so only the camera has to move.
import {modeller,board,face,masonry,cats} from './kit.js';
import {fuses,dynamo,ladder,grate,crank,lift,under,knocking} from './watch-secret.js';
import {red,cream,brass,iron,pillow} from './watch-tram.js';
const {sin,cos,PI,abs,max,min,hypot,floor}=Math;
export const depth=-60;
export function underQuay(T,scene,c){
 const model=modeller(T),en=c.lang==='en',root=new T.Group();root.position.y=depth;root.visible=false;scene.add(root);
 // Three circuits. Each one owns the brightness of its walls and of its lamps.
 const circuit=[0,1,2].map(()=>({wall:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map:masonry(T,1,'wall')}),floor:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,map:masonry(T,1,'floor')}),prop:new T.MeshBasicMaterial({vertexColors:true}),lamp:new T.MeshBasicMaterial({vertexColors:true}),halo:[]}));
 const put=(i,draw,at=[0,0,0],turn=0,parent=root)=>{const g=new T.Group(),{solid,glow}=model(draw);if(solid)g.add(new T.Mesh(face(solid),circuit[i].prop));if(glow)g.add(new T.Mesh(glow,circuit[i].lamp));g.position.set(...at);g.rotation.y=turn;parent.add(g);return g};
 // Rounded bodies, merged once: [colour, at, size, turn].
 const small=pillow(T,2.2,8,6),cushion=pillow(T,3,10,7),large=pillow(T,2.6,18,11),stuffed=parts=>{
  const pos=[],nor=[],col=[],idx=[],m=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),tint=new T.Color();
  for(const [hex,at,size,turn=[0,0,0]] of parts){const o=pos.length/3;m.compose(new T.Vector3(...at),q.setFromEuler(e.set(...turn)),new T.Vector3(...size));nm.getNormalMatrix(m);tint.set(hex);const {attributes:{position:P,normal:N},index:I}=max(...size)>.36&&size[1]>.3?large:max(...size)<.13?small:cushion;
   for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();nor.push(v.x,v.y,v.z);col.push(tint.r,tint.g,tint.b)}for(let i=0;i<I.count;i++)idx.push(o+I.getX(i))}
  const g=new T.BufferGeometry();for(const [k,a] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));g.setIndex(idx);return g;
 };
 const halo=(color,x,y,z,size,power=.6)=>{const m=new T.Mesh(new T.PlaneGeometry(size,size),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(color)},power:{value:power}},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;vec4 q=modelViewMatrix*vec4(0.,0.,0.,1.);q.xy+=position.xy;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec2 p;uniform vec3 tint;uniform float power;void main(){gl_FragColor=vec4(tint*power*pow(max(0.,1.-length(p)),2.4),1.);}'}));m.position.set(x,y,z);root.add(m);return m};
 const ink=new T.Color();
 // A room is an outline carried along z. Light pools under its lamps.
 const shell=(i,outline,z0,z1,hex,kind,lamps,power=1,step=.8)=>{
  const pos=[],col=[],uv=[],idx=[];ink.set(hex);let run=0;const v=outline.map((p,j)=>run+=j?hypot(p[0]-outline[j-1][0],p[1]-outline[j-1][1])/3.2:0),n=Math.max(1,Math.round((z0-z1)/step));
  const k=(x,y,z)=>{let l=.2;for(const q of lamps)l+=q[3]/(1+.42*((x-q[0])**2+(y-q[1])**2+(z-q[2])**2));return min(1.35,l*power)};
  for(let a=0;a<=n;a++)outline.forEach(([x,y],j)=>{const z=z0+(z1-z0)*a/n,q=k(x,y,z);pos.push(x,y,z);col.push(ink.r*q,ink.g*q,min(1,ink.b*(q+.03)));uv.push(z/3.2,v[j]);if(a<n&&j<outline.length-1){const o=a*outline.length+j,s=outline.length;idx.push(o,o+1,o+s,o+1,o+s+1,o+s)}});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);root.add(new T.Mesh(g,circuit[i][kind]));
 };
 const plate=(i,pts,hex,kind,shade=1)=>{const s=new T.Shape(pts[0].map(p=>new T.Vector2(...p)));for(const h of pts.slice(1))s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))));const g=new T.ShapeGeometry(s),q=g.attributes.position,col=[],uv=g.attributes.uv;ink.set(hex);for(let j=0;j<q.count;j++){const l=shade*(.55+.1*q.getY(j));col.push(ink.r*l,ink.g*l,ink.b*l);uv.setXY(j,q.getX(j)/3.2,q.getY(j)/3.2)}g.setAttribute('color',new T.Float32BufferAttribute(col,3));const m=new T.Mesh(g,circuit[i][kind]);root.add(m);return m};
 const vault=(w,h,top,n=14)=>[[w,0],[w,h*.5],[w,h],...Array.from({length:n+1},(_,j)=>[w*cos(PI*j/n),h+(top-h)*sin(PI*j/n)]),[-w,h*.5],[-w,0]];
 // 1. The gallery.
 const g1=[[0,3,1.4,1.5],[0,2.9,-3.2,1.25],[0,2.9,-7.2,1.1]],gallery=vault(2.3,1.9,3.5);
 shell(0,gallery,2.8,-9.2,0xc9825c,'wall',g1);shell(0,[[-2.3,0],[-1,0],[0,0],[1,0],[2.3,0]],2.8,-9.2,0x7d7380,'floor',g1);plate(0,[gallery],0xc9825c,'wall').position.z=2.8;
 const rib=put(0,k=>{for(let j=0;j<15;j++){const a=PI*(j+.5)/15;k.box(j%2?0xe8c49a:0xa85a3e,[2.24*cos(a),1.9+1.54*sin(a),0],[.2,.42,.46],[0,0,Math.atan2(1.54*sin(a),2.24*cos(a))],{cut:.05})}for(const x of [-1,1])for(let j=0;j<4;j++)k.box(j%2?0xe8c49a:0xa85a3e,[x*2.22,.26+j*.48,0],[.24,.46,.5],undefined,{cut:.05})});
 for(const z of [-5,-1.2])if(z>-5)rib.position.z=z;for(const z of [-7.6]){const m=rib.clone(true);m.position.z=z;root.add(m)}
 put(0,k=>{
  for(const x of [-.75,.75]){k.box(0x9aa6c4,[x,.07,-3.2],[.1,.12,12],undefined,{cut:.03});k.box(0x4b5470,[x,.02,-3.2],[.2,.05,12],undefined,{cut:.01})}
  for(let i=0;i<14;i++)k.box(0x5a4038,[0,.02,2.4-i*.88],[2.1,.06,.28],undefined,{cut:.02});
  // Pipes and cables, on brackets, with a slow sag.
  for(const [y,r,h] of [[1.5,.09,0x4f8a86],[1.24,.06,0xb0623c]])k.rod(h,[2.12,y,-3.2],[r,12],[PI/2,0,0],{seg:9});for(let i=0;i<6;i++)k.box(iron,[2.16,1.38,1.8-i*2],[.16,.6,.09],undefined,{cut:.02});
  for(const [y,r] of [[2.05,.035],[1.96,.026]])k.tube(0x2a2f48,[0,0,0],Array.from({length:29},(_,i)=>[-2.12,y-.13*abs(sin(i*PI/7)),2.4-i*.42]),r,undefined,{long:84,seg:7});for(let i=0;i<5;i++){k.box(iron,[-2.2,2.02,2.4-i*2.94],[.2,.26,.07],undefined,{cut:.02});k.ring(brass,[-2.12,2.03,2.4-i*2.94],[.05,.014],undefined,{seg:14})}
  // What was left behind.
  k.box(0x8a5a34,[-1.75,.32,.6],[.8,.62,.9]);k.box(0xb98048,[-1.75,.66,.6],[.9,.08,1]);k.box(0x7a4a2c,[-1.8,.9,.7],[.6,.42,.6]);k.box(0x2f8f86,[1.8,.3,-.4],[.6,.58,.7]);k.lathe(0xd9402f,[1.75,.6,-.4],[[0,0],[.2,0],[.24,.4],[.2,.44],[0,.44]],undefined,{seg:12});
  for(const z of [1.2,-3.2,-7])k.rod(iron,[0,3.34,z],[.03,.36],undefined,{seg:6}),k.lathe(0x2f8f86,[0,2.98,z],[[.36,0],[.35,.03],[.29,.1],[.18,.18],[.08,.24],[.05,.3]],undefined,{seg:26}),k.ball(0xffd890,[0,2.95,z],.24,undefined,{glow:1});
  for(const x of [-.34,.34])k.box(brass,[x,1.7,2.55],[.07,3.6,.07]);for(let j=0;j<9;j++)k.box(brass,[0,.3+j*.4,2.55],[.66,.06,.06]);
 });
 for(const z of [-3.2,-7])circuit[0].halo.push(halo(0xffc46a,0,2.9,z,2.6));
 const day=halo(0xffe0a0,0,3.2,1.9,4.4,.5);
 if(globalThis.document){const b=board(T,en?'TRAM 13 · DEPOT':'TRAM 13 · DÉPÔT',1.9,.42,{paper:'#1d5a63',ink:'#ffe9c0',line:'#e79a4a'});b.position.set(-2.18,1.62,-2.9);b.rotation.y=PI/2;root.add(b);circuit[0].sign=b.material}
 // 2. Tram 13: its back platform, then the saloon.
 const body=[[1.5,.1],[1.5,2.7],[1.2,3],[0,3.12],[-1.2,3],[-1.5,2.7],[-1.5,.1]],doorway=[[.52,.12],[.52,2.24],[-.52,2.24],[-.52,.12]];
 plate(0,[gallery,[[1.5,.05],[1.5,2.9],[-1.5,2.9],[-1.5,.05]]],0x9a5f4c,'wall',.75).position.z=-9.1;
 put(0,k=>{
  for(const x of [-1,1]){k.box(red,[x*1.02,.72,-8.72],[.98,1.1,.2],undefined,{cut:.08});k.box(cream,[x*1.02,1.3,-8.7],[1,.12,.26],undefined,{cut:.03});k.box(red,[x*1.44,1.95,-8.72],[.16,1.2,.2],undefined,{cut:.05});k.box(red,[x*.6,1.95,-8.72],[.16,1.2,.2],undefined,{cut:.05});k.box(0x27425c,[x*1.02,1.92,-8.76],[.72,1.1,.06],undefined,{cut:0});k.box(0x6f9db3,[x*1.02-.1,2.06,-8.72],[.1,.7,.01],[0,0,-.4],{cut:0});k.lathe(brass,[x*1.05,.92,-8.64],[[0,0],[.17,0],[.17,.08],[.12,.13]],[PI/2,0,0],{seg:24});k.box(brass,[x*.5,1.2,-8.55],[.05,1.5,.05]);k.box(iron,[x*1.1,.12,-8.6],[.8,.2,.4],undefined,{cut:.05})}
  k.box(red,[0,2.66,-8.72],[3,.42,.22],undefined,{cut:.1});k.box(cream,[0,2.92,-8.76],[3.2,.18,.44],undefined,{cut:.07});k.box(0x7a4a2c,[0,.1,-8.4],[1.1,.14,.7],undefined,{cut:.04});k.ball(0xff6a4a,[1.3,2.62,-8.56],.15,undefined,{glow:1});k.ball(0xff6a4a,[-1.3,2.62,-8.56],.15,undefined,{glow:1});
 });
 if(globalThis.document){const b=board(T,'13',.66,.36,{paper:'#ffe2b0',ink:'#5c1426',line:'#e79a4a'});b.position.set(0,2.66,-8.58);root.add(b);circuit[0].plate=b.material}
 const g2=[[0,2.4,-10.6,.9],[0,2.4,-13.4,.9],[0,2.4,-16.2,.9],[0,2.4,-19,.9]];
 shell(1,[[1.38,.12],[1.38,1.1]],-8.8,-20.6,0x9a5634,'prop',g2);shell(1,[[-1.38,1.1],[-1.38,.12]],-8.8,-20.6,0x9a5634,'prop',g2);
 shell(1,[[1.38,2.12],[1.34,2.44],[1.2,2.57],[1,2.67],[.7,2.74],[.35,2.77],[0,2.78],[-.35,2.77],[-.7,2.74],[-1,2.67],[-1.2,2.57],[-1.34,2.44],[-1.38,2.12]],-8.8,-20.6,0xf2cf9c,'prop',g2,.56,.36);shell(1,[[-1.38,.12],[-.4,.12],[.4,.12],[1.38,.12]],-8.8,-20.6,0xb98050,'floor',g2);
 put(1,k=>{
  for(let i=0;i<9;i++){const z=-9.3-i*1.36;for(const x of [-1,1]){k.box(0x7a3f28,[x*1.33,1.62,z],[.14,1.1,.16],undefined,{cut:.04});k.box(brass,[x*1.3,2.16,z-.68],[.05,.05,1.3],undefined,{cut:.01});k.box(cream,[x*.98,2.5,z],[.86,.07,.1],[0,0,-x*.32],{cut:.02})}}
  for(let i=0;i<8;i++)for(const x of [-1,1]){const z=-9.98-i*1.36;k.box(0x7a3f28,[x*1.33,1.12,z],[.12,.1,1.36],undefined,{cut:.03});k.box(0x22405a,[x*1.4,1.62,z],[.02,.98,1.24],undefined,{cut:0});k.box(0xc98a52,[x*1.365,2.03,z],[.03,.2,1.2],undefined,{cut:.01});k.rod(brass,[x*1.35,1.93,z],[.014,1.2],[PI/2,0,0],{seg:7});k.ring(brass,[x*1.34,1.87,z],[.03,.008],[0,PI/2,0],{seg:12});for(let j=0;j<3;j++)k.ball([0x3f6f88,0x2f5a78][j%2],[x*1.4,1.3+.24*j,z-.4+.38*j],[.01,.12,.05],undefined,{seg:6,rows:5});k.box([0xd9402f,0x2f8f86,0xffcf6a,0x5b6fc0][(i+(x>0?2:0))%4],[x*1.28,2.32,z],[.03,.24,.86],[0,0,x*.3],{cut:.01});k.box(0xfff0cc,[x*1.262,2.31,z-.14],[.03,.05,.4],[0,0,x*.3],{cut:0})}
  // Benches, back to back, with a brass grip on each.
  for(let i=0;i<6;i++)for(const x of [-1,1]){const z=-10.3-i*1.7;k.box(0x2f7f78,[x*.96,.58,z],[.76,.16,.56],undefined,{cut:.07});k.box(0x2f7f78,[x*.96,.98,z-.3],[.76,.74,.14],undefined,{cut:.06});k.box(0x8a4a2c,[x*.96,1.38,z-.31],[.8,.09,.17],undefined,{cut:.03});k.ring(brass,[x*.6,1.42,z-.31],[.09,.018],[0,PI/2,0],{seg:26});k.box(iron,[x*.96,.3,z],[.6,.4,.1],undefined,{cut:.03})}
  for(const x of [-.56,.56]){k.rod(brass,[x,2.22,-14.7],[.026,11.4],[PI/2,0,0],{seg:10});for(let i=0;i<4;i++){const z=-11.15-i*2.55;k.rod(brass,[x,1.45,z],[.026,2.6],undefined,{seg:10});k.rod(brass,[x,2.22,z],[.045,.1],undefined,{seg:12});k.rod(brass,[x,.17,z],[.06,.06],undefined,{seg:12})}}
  for(const z of [-10.6,-13.4,-16.2,-19]){k.lathe(brass,[0,2.58,z],[[.15,-.02],[.22,0],[.215,.03],[.17,.09],[.08,.14],[.05,.2]],undefined,{seg:28});k.ball(0xffe2a8,[0,2.53,z],.25,undefined,{glow:1,seg:20,rows:14})}
  k.box(0x7a3f28,[0,2.5,-20.5],[2.8,.6,.16]);for(const x of [-1,1])k.box(0x7a3f28,[x*.98,1.3,-20.5],[.86,2.4,.16],undefined,{cut:.05});
 });
 for(const z of [-10.6,-13.4,-16.2,-19])circuit[1].halo.push(halo(0xffcf80,0,2.5,z,1.7,.5));
 // Leather straps, swaying.
 const strap=(()=>{const {solid}=model(k=>{k.box(0x8a5a34,[0,-.16,0],[.045,.32,.02],undefined,{cut:0});k.ring(0xe8c49a,[0,-.4,0],[.09,.018],undefined,{seg:22});k.rod(0x6b4326,[0,-.02,0],[.034,.05],[PI/2,0,0],{seg:10})});return face(solid)})();
 const straps=new T.InstancedMesh(strap,circuit[1].prop,16),o=new T.Object3D();straps.frustumCulled=false;root.add(straps);
 // The passengers. Asleep and blue, until the dynamo turns.
 const cloth=new T.MeshBasicMaterial({vertexColors:true}),stare=new T.MeshBasicMaterial({color:0x79ffe9});
 const people=[[-.96,-12.1,0x4d6fa8,0],[.96,-15.4,0x8c4f7a,1],[-.96,-17.1,0x3f8a80,2]].map(([x,z,coat,i])=>{
  const g=new T.Group(),head=new T.Group();const mesh=(draw,parent)=>{const {solid,glow}=model(draw);if(solid)parent.add(new T.Mesh(face(solid),cloth));if(glow)parent.add(new T.Mesh(glow,stare))};
  const skin=[0x8fc7bd,0x9ccdb0,0x86bccb][i],dark=[0x3a5688,0x6d3c60,0x2f6a62][i],hair=[0x253450,0x5a3348,0x3a4a50][i],stuff=(parts,parent)=>parent.add(new T.Mesh(face(stuffed(parts)),cloth));
  stuff([[coat,[0,.99,-.08],[.56,.7,.36]],[coat,[0,.7,.1],[.5,.2,.52]],[0xffe2b0,[0,1.13,.04],[.2,.36,.17]],[dark,[0,1.28,-.02],[.34,.1,.27]],
   ...[-1,1].flatMap(s=>[[coat,[s*.31,1.04,-.04],[.17,.42,.2],[-.22,0,s*.1]],[coat,[s*.27,.84,.12],[.15,.15,.4],[.12,-s*.3,0]],[dark,[s*.2,.83,.28],[.15,.15,.07],[.12,-s*.3,0]],[skin,[s*.17,.83,.36],[.12,.09,.15],[.3,-s*.4,0]],
    [skin,[s*.1,.84,.33],[.045,.05,.1],[.2,-s*.9,0]],[dark,[s*.11,1.1,.115],[.07,.32,.05],[0,0,s*.24]],[0x253450,[s*.13,.62,.24],[.2,.2,.44]],[0x253450,[s*.13,.42,.4],[.17,.46,.18]],[iron,[s*.13,.17,.47],[.18,.13,.33]]])],g);
  mesh(k=>{for(let j=0;j<3;j++)k.ball(0xffcf6a,[0,1.02-j*.12,.13+j*.012],.035,undefined,{seg:9,rows:7});if(i===1){k.box(0x8a4a2c,[0,.95,.36],[.4,.26,.14],undefined,{cut:.05});k.ring(brass,[0,1.08,.36],[.09,.012],undefined,{seg:18})}if(i===0){k.rod(0x8a5a34,[.3,.6,.52],[.02,.9],undefined,{seg:10});k.ring(0x8a5a34,[.24,1.04,.52],[.06,.02],undefined,{arc:PI,seg:16})}if(i===2)k.box(0xf4e6c4,[0,.93,.4],[.46,.3,.015],[-.5,0,0],{cut:0})},g);
  stuff([[skin,[0,.2,.02],[.38,.43,.37]],[skin,[0,.06,.07],[.27,.16,.27]],[skin,[0,.155,.2],[.07,.1,.08]],[0x4f7f86,[0,.075,.195],[.12,.025,.04]],...[-1,1].flatMap(s=>[[skin,[s*.19,.19,0],[.05,.11,.08]],[0x4f7f86,[s*.085,.225,.168],[.11,.09,.06]],[hair,[s*.085,.29,.195],[.11,.025,.035],[0,0,-s*.12]],[0xc99a92,[s*.12,.13,.165],[.07,.045,.03]]]),...(i===1?[[hair,[0,.34,-.05],[.42,.26,.4]],[hair,[.15,.22,-.06],[.13,.32,.3]],[hair,[-.15,.22,-.06],[.13,.32,.3]]]:[[hair,[0,.24,-.08],[.39,.24,.26]]])],head);
  mesh(k=>{if(i===0){k.lathe(0x253450,[0,.36,0],[[.18,-.005],[.285,-.005],[.302,.002],[.307,.014],[.302,.026],[.285,.033],[.2,.035],[.192,.15],[.188,.21],[.172,.255],[.14,.283],[.08,.297],[0,.3]],undefined,{seg:32});k.rod(0xd9402f,[0,.425,0],[.204,.055],undefined,{seg:32})}if(i===1){k.ball(0x5a3348,[0,.52,-.11],[.2,.17,.2]);k.ball(0xffcf6a,[.2,.37,.07],.07)}if(i===2){k.lathe(0x2f5f58,[0,.33,.02],[[.2,0],[.205,.05],[.235,.1],[.22,.14],[0,.17]],undefined,{seg:30});k.box(0x1f4540,[0,.345,.2],[.27,.025,.17],[.2,0,0],{cut:.01});k.ball(0xffcf6a,[0,.405,.225],.045)}for(const s of [-1,1])k.ball(0x79ffe9,[s*.085,.222,.19],[.062,.044,.025],undefined,{glow:1,seg:12,rows:8})},head);
  head.position.set(0,1.28,0);g.add(head);g.position.set(x,.02,z+.02);root.add(g);return {g,head,x,z};
 });
 // 3. The engine room.
 const g3=[[0,4,-23,2.6],[0,4,-27.6,3],[2.6,3,-25.4,1.5]],hall=vault(4.3,2.5,5.2,18);
 shell(2,hall,-20.6,-31,0xb87a62,'wall',g3);shell(2,[[-4.3,0],[-2.2,0],[0,0],[2.2,0],[4.3,0]],-20.6,-31,0x6d7891,'floor',g3);plate(2,[hall],0xb87a62,'wall').position.z=-31;plate(2,[hall,[[1.4,.05],[1.4,2.9],[-1.4,2.9],[-1.4,.05]]],0xb87a62,'wall',.7).position.z=-20.62;
 put(2,k=>{
  for(const z of [-22.6,-26,-29.4]){for(let j=0;j<17;j++){const a=PI*(j+.5)/17;k.box(j===8?0xd9402f:j%2?0xe8c49a:0x8f4f40,[4.2*cos(a),2.5+2.64*sin(a),z],[.26,.66,.5],[0,0,Math.atan2(2.64*sin(a),4.2*cos(a))],{cut:.06})}for(const x of [-1,1]){for(let j=0;j<4;j++)k.box(j%2?0xe8c49a:0x8f4f40,[x*4.16,.34+j*.62,z],[.3,.6,.54],undefined,{cut:.06});k.box(cream,[x*4.12,.1,z],[.44,.2,.66],undefined,{cut:.05})}}
  // Bed of the machine, copper coils, a belt pulley and the exciter.
  k.box(iron,[0,.18,-28.6],[4.6,.36,2.6],undefined,{cut:.08});k.box(0x2f7f78,[0,.62,-28.7],[3.9,.56,1.9],undefined,{cut:.1});for(const x of [-1.72,1.72]){k.box(0x2f7f78,[x,1.4,-28.5],[.5,1.4,1],undefined,{cut:.1});k.rod(brass,[x,1.94,-28.5],[.26,.62],[0,0,PI/2],{seg:30});for(const y of [.95,1.35])for(const q of [-.15,.15])k.ball(brass,[x+q,y,-27.99],[.075,.075,.05],undefined,{seg:12,rows:6})}for(const x of [-1.3,0,1.3]){k.box(0x3f958c,[x,.63,-27.74],[1.08,.34,.05],undefined,{cut:.02});for(const q of [-.46,.46])for(const y of [.52,.74])k.ball(brass,[x+q,y,-27.71],[.06,.06,.04],undefined,{seg:12,rows:6})}k.box(brass,[0,.335,-27.31],[4.5,.05,.05],undefined,{cut:.015});for(let i=0;i<7;i++)k.ball(0x6f7f9c,[-2.1+i*.7,.36,-27.5],[.1,.05,.1],undefined,{seg:12,rows:6})
  k.lathe(0x24304c,[1.02,1.94,-28.5],[[0,-.44],[.5,-.44],[.52,-.41],[.92,-.41],[1,-.38],[1.045,-.31],[1.05,-.2],[1.05,.2],[1.045,.31],[1,.38],[.92,.41],[.52,.41],[.5,.44],[0,.44]],[0,0,PI/2],{seg:56});for(const q of [-.36,.36])k.ring(brass,[1.02+q,1.94,-28.5],[1.05,.03],[0,PI/2,0],{seg:56});for(let i=0;i<18;i++){const a=i*PI/9;k.box(i%2?0xd98042:0xb9622f,[1.02,1.94+1.06*cos(a),-28.5+1.06*sin(a)],[.58,.1,.27],[-a,0,0],{cut:.03})}
  for(const [x,h] of [[-3.5,0xb0623c],[-3.2,0x4f8a86]]){k.rod(h,[x,2,-30.6],[.12,4],undefined,{seg:10});for(let j=0;j<4;j++)k.rod(brass,[x,.6+j*.95,-30.6],[.17,.1],undefined,{seg:10})}
  // The switchboard with its gauges.
  k.box(0x3a2438,[-1.9,1.9,-30.75],[1.9,2.4,.24],undefined,{cut:.05});for(let i=0;i<4;i++){const x=-2.35+(i%2)*.9,y=2.5-floor(i/2)*.86;k.rod(brass,[x,y,-30.6],[.3,.08],[PI/2,0,0],{seg:22});k.rod(0xffeccc,[x,y,-30.55],[.24,.08],[PI/2,0,0],{seg:22,glow:1});k.box(0xc22f3a,[x+.05,y+.06,-30.49],[.03,.22,.02],[0,0,-.7+i*.4],{cut:0,glow:1})}for(let i=0;i<5;i++)k.box(brass,[-2.6+i*.36,1.02,-30.56],[.07,.32,.12]);
  k.box(0x8a5a34,[3.3,.42,-28.6],[1,.82,1.2]);k.box(0xb98048,[3.3,.86,-28.6],[1.12,.08,1.32]);k.box(0x7a4a2c,[-3.4,.4,-22],[1,.8,1]);k.lathe(0xd9402f,[-3.4,.8,-22],[[0,0],[.26,0],[.3,.5],[.22,.6],[0,.6]],undefined,{seg:14});k.box(0x2f8f86,[-3.5,.3,-27.4],[.9,.6,1.4],undefined,{cut:.08});
  for(const z of [-23,-27.6]){k.rod(iron,[0,4.8,z],[.035,.8],undefined,{seg:6});k.lathe(0x2f7f78,[0,4.2,z],[[.62,0],[.61,.03],[.52,.13],[.32,.25],[.15,.33],[.08,.42]],undefined,{seg:34});k.ball(0xffe2a8,[0,4.16,z],.42,undefined,{glow:1})}
  // The ladder up to the street.
  for(const s of [-.29,.29]){k.rod(brass,[4,2.3,ladder.z+s],[.045,4.6],undefined,{seg:12});k.rod(iron,[4,.03,ladder.z+s],[.09,.06],undefined,{seg:14});for(const y of [.7,1.9,3.1]){k.rod(iron,[4.14,y,ladder.z+s],[.03,.3],[0,0,PI/2],{seg:10});k.rod(iron,[4.26,y,ladder.z+s],[.08,.05],[0,0,PI/2],{seg:14});k.rod(iron,[4,y,ladder.z+s],[.06,.09],undefined,{seg:14})}}for(let j=0;j<11;j++)k.rod(brass,[4,.3+j*.42,ladder.z],[.032,.6],[PI/2,0,0],{seg:10});
 });
 const engine=root.children.at(-1),guard=new T.Group();{const {solid}=model(k=>cats.noir(k));const m=new T.Mesh(face(solid),circuit[2].prop);guard.add(m)}guard.scale.setScalar(.62);guard.position.set(3.3,.9,-28.6);guard.rotation.y=-.7;root.add(guard);
 for(const z of [-23,-27.6])circuit[2].halo.push(halo(0xffcf80,0,4.1,z,3.4));
 const way=halo(0xffe0a0,3.6,4,ladder.z,4.2,.2);
 const shaft=new T.Mesh(new T.CylinderGeometry(.5,1.15,4.6,24,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{power:{value:0}},vertexShader:'varying vec2 p;varying vec3 n,w;void main(){p=uv;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec2 p;varying vec3 n,w;uniform float power;void main(){float e=abs(dot(normalize(n),normalize(w)));gl_FragColor=vec4(vec3(1.,.82,.5)*power*1.3*e*e*e*e*(.2+.8*p.y),1.);}'}));
 shaft.position.set(3,2.3,ladder.z);root.add(shaft);const entryShaft=shaft.clone();entryShaft.material=shaft.material.clone();entryShaft.material.uniforms.power.value=.42;entryShaft.position.set(0,2.2,1.9);root.add(entryShaft);
 // The flywheel, and the sparks it throws while it starts.
 const wheel=put(2,k=>{k.lathe(0x3a4a6a,[0,0,0],[[1.33,-.1],[1.36,-.16],[1.43,-.19],[1.57,-.19],[1.64,-.16],[1.67,-.1],[1.67,.1],[1.64,.16],[1.57,.19],[1.43,.19],[1.36,.16],[1.33,.1],[1.33,-.1]],[0,0,PI/2],{seg:60});for(const x of [-.18,.18])k.ring(brass,[x,0,0],[1.5,.03],[0,PI/2,0],{seg:60});for(let i=0;i<6;i++)k.rod(0xd9402f,[0,.85*cos(i*PI/3),.85*sin(i*PI/3)],[.085,1.06,.06],[i*PI/3,0,0],{seg:14});k.lathe(brass,[0,0,0],[[0,-.27],[.16,-.27],[.18,-.24],[.2,-.17],[.32,-.14],[.35,-.1],[.35,.1],[.32,.14],[.2,.17],[.18,.24],[.16,.27],[0,.27]],[0,0,PI/2],{seg:36});k.rod(brass,[.24,1.5,0],[.05,.14],[0,0,PI/2],{seg:14});k.ball(0xffe2a8,[.36,1.5,0],.15,undefined,{glow:1,seg:18,rows:12})},[-.72,1.94,-28.5]);
 // Fuses: porcelain, brass, a glass tube.
 const tubes=fuses.map((f,i)=>{
  const g=new T.Group(),turn=f.x<0?PI/2:-PI/2,dark=circuit[i].prop,{solid}=model(k=>{k.box(0x2a2036,[0,0,-.06],[.62,.86,.1],undefined,{cut:.03});k.box(0xfff0dc,[0,0,0],[.46,.7,.1],undefined,{cut:.04});for(const y of [-.24,.24]){k.rod(brass,[0,y,.1],[.12,.12],undefined,{seg:14});k.box(brass,[0,y,.06],[.2,.08,.1],undefined,{cut:.02})}});
  const own=new T.MeshBasicMaterial({vertexColors:true}),tube=new T.Mesh(new T.CylinderGeometry(.085,.085,.4,14),new T.MeshBasicMaterial({color:0xffb52e,fog:false}));tube.position.z=.1;g.add(new T.Mesh(face(solid),own),tube);g.position.set(f.x+(i===2?-.38:i?.1:-.1),f.y,f.z);g.rotation.y=turn;root.add(g);
  return {tube,own,halo:halo(0xffb52e,f.x+(f.x<0?.14:-.14),f.y,f.z,1.9,1)};
 });
 // On the quay: the grate, its lid and the light that leaks through it.
 const top=new T.Group();top.position.set(grate.x,.02,grate.z);scene.add(top);
 const paint=new T.MeshLambertMaterial({vertexColors:true}),{solid:rim}=model(k=>{for(const s of [-1,1]){k.box(0x596a8c,[s*1.12,.03,0],[.24,.1,2.48],undefined,{cut:.03});k.box(0x596a8c,[0,.03,s*1.12],[2.48,.1,.24],undefined,{cut:.03});for(let j=0;j<6;j++)k.rod(brass,[s*1.12,.09,-1+j*.4],[.045,.03],undefined,{seg:8})}});top.add(new T.Mesh(rim,paint));
 const pit=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffb648,fog:false}));pit.position.y=.004;top.add(pit);
 const hinge=new T.Group();hinge.position.set(0,.05,-1);top.add(hinge);const {solid:bars}=model(k=>{for(let j=0;j<8;j++)k.box(0x3d4b6c,[-.87+j*.25,.02,1],[.11,.09,1.98],undefined,{cut:.02});for(const z of [.3,1,1.7])k.box(0x4d5d82,[0,.02,z],[1.98,.08,.12],undefined,{cut:.02});k.ring(brass,[0,.08,1.62],[.16,.035],[PI/2,0,0],{seg:16})});hinge.add(new T.Mesh(bars,paint));
 const leak=new T.Mesh(new T.CylinderGeometry(1.35,.95,3.4,44,1,true).translate(0,1.7,0),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{power:{value:.4},t:{value:0}},vertexShader:'varying vec2 p;varying vec3 n,w;void main(){p=uv;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec2 p;varying vec3 n,w;uniform float power,t;void main(){float e=abs(dot(normalize(n),normalize(w))),b=.84+.16*sin(p.x*100.5);gl_FragColor=vec4(vec3(1.,.66,.24)*power*b*1.3*e*e*e*e*pow(1.-p.y,1.8)*smoothstep(.5,2.6,length(w)),1.);}'}));top.add(leak);
 const fogOver=new T.Color(),fogUnder=new T.Color(0x0a1024);
 return function update(s,t,still){
  const z=s.secret,down=under(s);root.visible=down;top.visible=!down;
  const knock=knocking(s)&&!still?max(0,sin(t*9))*max(0,sin(t*1.7)-.55)*.06:0;
  hinge.rotation.x=-1.25*min(1,z.hold/lift)-knock;leak.material.uniforms.power.value=(knocking(s)?.55+.2*sin(t*3)+2*knock:z.gold?.5:.12)+.5*z.hold/lift;pit.material.color.setHex(0xffb648).multiplyScalar(knocking(s)?.75+.25*sin(t*3):z.gold?.8:.12);
  if(!down)return;
  circuit.forEach((q,i)=>{
   const on=z.lit>i,fresh=on&&z.lit===i+1&&z.flare>34&&!z.gold,k=fresh?(floor(z.flare/4)%2?.35:1):on?1:0,base=[.44,.2,.17][i],hum=z.gold?1.12:1;
   const l=(base+(1-base)*k)*hum;q.wall.color.setRGB(l*(.72+.28*k),l*(.84+.16*k),l*(1.12-.12*k));q.floor.color.copy(q.wall.color);q.prop.color.copy(q.wall.color);q.lamp.color.setScalar(.16+.84*k);for(const h of q.halo)h.material.uniforms.power.value=.62*k;q.sign?.color.copy(q.wall.color);q.plate?.color.copy(q.wall.color);
   const f=tubes[i],next=z.lit===i,beat=.6+.4*sin(t*7);f.own.color.setScalar(on?1:next?.86:.3);f.tube.material.color.setHex(on?0x8ffff0:next?0xffb52e:0x3a2a30).multiplyScalar(next?.8+.3*beat:1);f.halo.material.uniforms.tint.value.setHex(on?0x4fe8dc:0xffa828);f.halo.material.uniforms.power.value=on?.5:next?.7+.7*beat:0;
  });
  for(let i=0;i<16;i++){o.position.set(i%2?.56:-.56,2.2,-10.4-floor(i/2)*1.28);o.rotation.set(still?0:.1*sin(t*1.6+i*.7),0,0);o.updateMatrix();straps.setMatrixAt(i,o.matrix)}straps.instanceMatrix.needsUpdate=true;
  const seen=z.lit>1?1:.42;cloth.color.setRGB(seen*(z.gold?1.05:.7),seen*(z.gold?1:.86),seen);stare.color.setHex(z.gold?0xffd36a:0x79ffe9).multiplyScalar(z.gold?1:.35+.5*max(0,sin(t*.9)));
  people.forEach((p,i)=>{const near=hypot(p.x-s.x,p.z-s.z)<3.2;p.head.rotation.x=z.gold||near&&z.lit>1?-.02:.42+.04*sin(t*1.2+i);p.head.rotation.y=near&&z.lit>1?max(-1,min(1,Math.atan2(s.x-p.x,s.z-p.z))):0;p.g.position.y=.02+(still?0:.008*sin(t*1.4+i))});
  const turned=z.gold?t*7:z.spin*z.spin*.0016;wheel.rotation.x=turned;
  // From the gallery the engine room is only a dark doorway.
  engine.visible=wheel.visible=guard.visible=s.z<-5;
  way.material.uniforms.power.value=z.gold?.42:.12;shaft.material.uniforms.power.value=z.gold?.26:.05;day.material.uniforms.power.value=.5;
  scene.fog.color.copy(fogUnder);scene.fog.density=z.lit>1?.028:.05;
 };
}
