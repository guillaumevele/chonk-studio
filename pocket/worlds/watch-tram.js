// One tram, drawn once: parked at the quay, asleep in the gallery, then loose
// in the fog. The front is at z=0 and looks along +z, the body runs behind it.
import {modeller,board,face,cats} from './kit.js';
const {sin,cos,PI,abs,max,min}=Math;
export const red=0xa82a42,cream=0xffe2b0,brass=0xe79a4a,iron=0x1b2540,glass=0x5f93ad;
// A cushion between a ball and a box: |x|^p+|y|^p+|z|^p=1, with its true normal.
export function pillow(T,p=3.2,seg=12,rows=8){
 const g=new T.SphereGeometry(1,seg,rows),P=g.attributes.position,N=g.attributes.normal,v=new T.Vector3();
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);const r=(abs(v.x)**p+abs(v.y)**p+abs(v.z)**p)**(-1/p);v.multiplyScalar(r);P.setXYZ(i,v.x/2,v.y/2,v.z/2);
  v.set(...[v.x,v.y,v.z].map(q=>Math.sign(q)*abs(q)**(p-1))).normalize();N.setXYZ(i,v.x,v.y,v.z)}
 return g;
}
// The triangular end of a pitched roof, one unit each way.
export function gable(T){
 const a=[-.5,-.5],b=[.5,-.5],c=[0,.5],pos=[];const tri=(...q)=>{for(const [p,z] of q)pos.push(...p,z)};
 tri([a,.5],[b,.5],[c,.5]);tri([b,-.5],[a,-.5],[c,-.5]);for(const [p,q] of [[b,c],[c,a],[a,b]]){tri([p,.5],[p,-.5],[q,-.5]);tri([p,.5],[q,-.5],[q,.5])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g;
}
export function tramCar(T,{number='7',title='',livery=red}={}){
 const model=modeller(T),root=new T.Group(),lit=new T.MeshLambertMaterial({vertexColors:true}),neon=new T.MeshBasicMaterial({vertexColors:true,fog:false}),warm=new T.MeshBasicMaterial({vertexColors:true,fog:false});
 const add=(draw,glow=neon)=>{const g=new T.Group(),{solid,glow:g2}=model(draw);if(solid)g.add(new T.Mesh(solid,lit));if(g2)g.add(new T.Mesh(g2,glow));root.add(g);return g};
 add(k=>{
  // Skirt, waist, roof with its lantern, all with cut edges.
  k.box(iron,[0,.44,-5.1],[2.5,.42,9.4]);k.box(livery,[0,1.05,-5.1],[3.02,.98,10],undefined,{cut:.16});k.box(cream,[0,1.58,-5.1],[3.08,.16,10.04],undefined,{cut:.05});k.box(brass,[0,.66,-5.1],[3.06,.07,10.03],undefined,{cut:.02});
  k.box(livery,[0,2.86,-5.1],[3.04,.34,10],undefined,{cut:.12});k.box(cream,[0,3.1,-5.1],[3.2,.2,10.3],undefined,{cut:.09});k.box(iron,[0,3.34,-5.1],[2.1,.34,8.2],undefined,{cut:.14});k.box(0x3a4a6a,[0,3.55,-5.1],[2.3,.12,8.5],undefined,{cut:.05});
  for(let i=0;i<8;i++)for(const x of [-1,1])k.box(0xc99a5e,[x*1.06,3.36,-1.7-i*.97],[.05,.2,.66],undefined,{cut:.02});
  // Pillars between the windows, with a rounded top board.
  for(let i=0;i<8;i++)for(const x of [-1,1])k.box(livery,[x*1.45,2.2,-.34-i*1.36],[.14,1.12,.2],undefined,{cut:.04});
  for(const x of [-1,1]){k.box(brass,[x*1.53,1.72,-5.1],[.05,.06,9.8],undefined,{cut:.02});k.box(iron,[x*1.5,1.05,-5.1],[.06,.5,1.9],undefined,{cut:.02});}
  for(const z of [-2.2,-3.3,-7,-8.1])for(const x of [-1,1]){k.rod(iron,[x*1.1,.36,z],[.38,.2],[0,0,PI/2],{seg:18});k.ring(0x6f7f9c,[x*1.2,.36,z],[.3,.05],[0,PI/2,0],{seg:18});k.rod(brass,[x*1.22,.36,z],[.09,.08],[0,0,PI/2],{seg:9})}
  // The face: three panes, a visor, a bell, a bumper and a real headlamp.
  k.box(livery,[0,2.24,-.02],[.16,1.1,.16]);for(const x of [-1,1]){k.box(livery,[x*1.4,2.24,-.02],[.26,1.1,.2],undefined,{cut:.06});k.box(iron,[x*.72,1.78,.1],[1.1,.05,.05]);k.box(iron,[x*.5,2.02,.12],[.04,.5,.04],[0,0,x*.7])}
  k.box(iron,[0,2.92,.02],[2.5,.52,.26],undefined,{cut:.08});k.box(brass,[0,3.2,.1],[2.6,.07,.34],undefined,{cut:.02});
  k.box(iron,[0,.46,.16],[2.9,.3,.44],undefined,{cut:.1});k.box(0x8593ad,[0,.46,.42],[.62,.3,.2],undefined,{cut:.06});
  for(let i=-3;i<=3;i++)k.box(iron,[i*.36,.2,.3],[.07,.4,.07],[-.4,0,0],{cut:.02});k.box(iron,[0,.05,.4],[2.5,.08,.1],undefined,{cut:.02});
  k.lathe(brass,[0,1.16,-.04],[[0,0],[.42,0],[.42,.1],[.34,.24],[.3,.3]],[PI/2,0,0],{seg:26});k.ring(cream,[0,1.16,.24],[.33,.045],undefined,{seg:26});
  for(const x of [-1,1]){k.lathe(brass,[x*1.05,.98,-.02],[[0,0],[.2,0],[.2,.1],[.15,.16]],[PI/2,0,0],{seg:16});k.box(iron,[x*1.66,2.5,-.18],[.3,.05,.05]);k.box(iron,[x*1.8,2.3,-.18],[.07,.5,.24],undefined,{cut:.02});k.box(brass,[x*1.38,1.3,.06],[.05,.9,.05])}
  k.ball(brass,[.86,3.5,-.4],[.36,.3,.36]);k.rod(brass,[.86,3.3,-.4],[.05,.2]);
  // Trolley poles.
  for(const x of [-.3,.3]){k.rod(iron,[x,3.86,-4.4],[.045,.7],[-.5,0,x],{seg:6});k.rod(iron,[x*.6,4.36,-4],[.04,.9],[.95,0,x*.3],{seg:6})}k.box(brass,[0,4.62,-3.6],[1.3,.07,.12],undefined,{cut:.02});
 });
 const panes=add(k=>{
  for(const x of [-1,1]){k.box(glass,[x*.69,2.26,-.01],[1.16,1.02,.05],undefined,{glow:1,cut:0});k.box(0x86b4c6,[x*.69+.2,2.42,.034],[.1,.56,.006],[0,0,-.4],{glow:1,cut:0});k.box(0x35536b,[x*.69,1.86,.022],[1.14,.2,.01],undefined,{glow:1,cut:0});k.box(0x7ba9bd,[x*.69,2.69,.022],[1.14,.14,.01],undefined,{glow:1,cut:0})}
  // The driver, half seen through the glass.
  k.ball(0x3b5c74,[-.66,1.98,.016],[.56,.44,.03],undefined,{glow:1,seg:20});k.ball(0x4a6d84,[-.66,2.27,.02],[.25,.29,.03],undefined,{glow:1,seg:18});k.box(0x2b4459,[-.66,2.4,.03],[.29,.08,.02],undefined,{glow:1,cut:.01});k.box(0x2b4459,[-.62,2.355,.034],[.3,.03,.02],undefined,{glow:1,cut:.01});for(const s of [-.24,.24])k.ball(0x4a6d84,[-.66+s,1.92,.034],[.09,.09,.02],undefined,{glow:1})
 });
 // The saloon: warm when there is current, otherwise the colour of the evening.
 const saloon=add(k=>{for(const x of [-1,1])for(let i=0;i<7;i++){const z=-1.02-i*1.36;k.box(i===3?0xffd9a0:0xffc373,[x*1.45,2.2,z],[.05,1.06,1.2],undefined,{glow:1,cut:0});k.box(0xb9794a,[x*1.477,2.64,z],[.01,.17,1.16],undefined,{glow:1,cut:0});if(i!==3)k.box(0x9a5a48,[x*1.477,1.79,z],[.01,.24,.98],undefined,{glow:1,cut:0});k.box(0x6b3346,[x*1.482,2.5,z],[.012,.035,1.16],undefined,{glow:1,cut:0})}},warm);
 const riders=add(k=>{for(const x of [-1,1])for(const [i,h] of [[1,0],[2,.1],[4,-.06],[5,.05]]){const z=-1.02-i*1.36;k.box(0x5b3a4c,[x*1.49,1.94+h/2,z],[.02,.5+h,.56],undefined,{cut:0,glow:1});k.ball(0x5b3a4c,[x*1.48,2.36+h,z],[.05,.34,.3],undefined,{glow:1});if(i%2)k.box(0x5b3a4c,[x*1.49,2.52+h,z],[.03,.09,.46],undefined,{cut:0,glow:1})}},warm);
 const lamps=add(k=>{k.rod(0xfff6d8,[0,1.16,.22],[.29,.04],[PI/2,0,0],{glow:1,seg:26});for(const x of [-1,1])k.rod(0xffd27a,[x*1.05,.98,.13],[.13,.04],[PI/2,0,0],{glow:1,seg:16})});
 if(globalThis.document){
  const roll=board(T,title,2.1,.34,{paper:'#1a1526',ink:'#ffbf4d',line:'#1a1526'});roll.position.set(0,2.93,.16);roll.material.fog=false;root.add(roll);
  const plate=board(T,number,.62,.5,{paper:'#ffe2b0',ink:'#5c1426',line:'#e79a4a'});plate.position.set(0,3.42,.1);root.add(plate);
 }
 const halo=new T.Mesh(new T.PlaneGeometry(4.6,4.6),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{power:{value:.6}},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 p;uniform float power;void main(){float r=length(p);gl_FragColor=vec4(vec3(1.,.76,.4)*power*pow(max(0.,1.-r),2.6),1.);}'}));
 halo.position.set(0,1.16,.5);root.add(halo);
 return {root,power(k,people=false){warm.color.setScalar(.22+.78*k);warm.color.b*=1.5-.5*k;halo.material.uniforms.power.value=.25+1.1*k;riders.visible=people},lit,parts:{panes,saloon,lamps}};
}
// The rails leave the quay on a viaduct, instead of ending over the sea.
export function viaduct(T,scene){
 const model=modeller(T),{solid}=model(k=>{
  k.box(0x5b6485,[0,-.42,0],[3.7,.5,8.04],undefined,{cut:.05});for(const x of [-1,1]){k.box(0x7d88a8,[x*1.82,-.08,0],[.24,.34,8.02],undefined,{cut:.05});k.box(0x9aa6c4,[x*.78,-.04,0],[.09,.1,8.04],undefined,{cut:.02})}
  for(let i=0;i<9;i++)k.box(0x3c3242,[0,-.12,-3.6+i*.9],[2.3,.09,.26],undefined,{cut:.02});
  k.box(0x4d5676,[0,-1.6,0],[2.9,2,1.5],undefined,{cut:.12});k.box(0x6b7596,[0,-.86,0],[3.3,.34,1.9],undefined,{cut:.08});
  for(const s of [-1,1])for(let i=0;i<4;i++)k.box(0x59638a,[0,-.76-i*.16,s*(1.1+(3-i)*.55)],[3.2,.24,.9],[s*(.2+(i)*.22),0,0],{cut:.03});
 });
 face(solid);const spots=[];for(const x of [-3.4,3.4])for(const z of [-1,1])for(let i=0;i<9;i++)spots.push([x,z*(16.6+i*8)]);
 // Far away a bevel is thinner than a pixel. Sampled outside its triangle, its
 // fog depth goes wrong and leaves black specks, so it is read at the centroid.
 const matter=new T.MeshLambertMaterial({vertexColors:true}),inside=s=>s.replace('varying float','centroid varying float');
 matter.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <fog_pars_vertex>',inside(T.ShaderChunk.fog_pars_vertex));q.fragmentShader=q.fragmentShader.replace('#include <fog_pars_fragment>',inside(T.ShaderChunk.fog_pars_fragment))};
 const mesh=new T.InstancedMesh(solid,matter,spots.length),o=new T.Object3D();
 spots.forEach(([x,z],i)=>{o.position.set(x,0,z);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.computeBoundingSphere();scene.add(mesh);
}
// Echo a car in the wet paving, clipped to the quay like everything else there.
export function mirrored(T,root){
 const echo=root.clone(true);echo.scale.y=-1;
 echo.traverse(m=>{if(!m.isMesh)return;if(m.material.isShaderMaterial){m.visible=false;return}
  const source=m.material;m.material=source.clone();m.material.side=T.DoubleSide;m.material.onBeforeCompile=q=>{
   q.vertexShader='varying vec3 at;\n'+q.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nat=(modelMatrix*vec4(transformed,1.)).xyz;');
   q.fragmentShader='varying vec3 at;\n'+q.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(at.y>0.)discard;vec3 q=mix(cameraPosition,at,cameraPosition.y/(cameraPosition.y-at.y));if(max(abs(q.x),abs(q.z))>12.5)discard;');
  };
 });
 return echo;
}
export {cats};
