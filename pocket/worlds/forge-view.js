// Le quai est dans le plan XZ. Les éléments fixes sont regroupés par géométrie.
import {softBox,softRod} from './soft.js';
export function view({scene,camera,hero,THREE:T,c}){
  const pi=Math.PI,sin=Math.sin,cos=Math.cos,signs=[-1,1];
  const iron=0x32304a,steel=0x666981,black=0x19192e,copper=0xc25b36,gold=0xffb255,
    flame=0xff6729,sun=0xffea9d,ice=0x6bfff1;
  let seed=c.seed;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const lit=new T.MeshStandardMaterial({roughness:.48,metalness:.16,vertexColors:true});
  const bright=new T.MeshBasicMaterial({vertexColors:true});
  // Every shape carries a shade per vertex: a mouth of fire darkens at its rim, a
  // tower fades into haze, and all of them still share two materials.
  const shaded=(g,f=()=>1)=>{
    const P=g.attributes.position,col=[];
    for(let i=0;i<P.count;i++){const k=f(P.getX(i),P.getY(i),P.getZ(i));col.push(...(k.length?k:[k,k,k]))}
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g;
  };
  function sheet(nu,nv,f,loop){
    const pos=[],idx=[],n=nu+1;
    for(let j=0;j<=nv;j++)for(let i=0;i<n;i++)pos.push(...f(i/nu,j/nv));
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*n+i,b=a+n;idx.push(a,b,a+1,b,b+1,a+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const N=g.attributes.normal;
    if(loop)for(let j=0;j<=nv;j++){
      const a=j*n,b=a+nu,q=['getX','getY','getZ'].map(k=>N[k](a)+N[k](b)),l=Math.hypot(...q)||1;
      for(const i of [a,b])N.setXYZ(i,q[0]/l,q[1]/l,q[2]/l);
    }
    return g;
  }
  const box=shaded(softBox(T)),tube=shaded(softRod(T,.5,.5,1,28)),tower=shaded(softBox(T),(x,y)=>.86+.5*y),
    bulb=shaded(new T.SphereGeometry(.5,24,11)),orb=shaded(new T.SphereGeometry(.5,14,8)),bead=shaded(new T.SphereGeometry(.5,8,5)),rim=shaded(new T.TorusGeometry(.45,.05,6,36)),
    stud=shaded(new T.ConeGeometry(.5,1,7,1,true)),stack=shaded(softRod(T,.42,.5,1,14)),rodlet=shaded(new T.CylinderGeometry(.5,.5,1,7,1,true)),
    pane=shaded(new T.PlaneGeometry(1,1)),puff=shaded(new T.CircleGeometry(.5,40));
  // A block worn round, for fingers, armour and the hammer's head.
  const worn=(nu,nv)=>{
    const g=new T.SphereGeometry(1,nu,nv),P=g.attributes.position,N=g.attributes.normal,q=[0,0,0];
    for(let i=0;i<P.count;i++){
      [P.getX(i),P.getY(i),P.getZ(i)].forEach((v,k)=>q[k]=v);
      const l=q.reduce((a,v)=>a+Math.abs(v)**4.5,0)**(-1/4.5),m=q.map(v=>v*l);
      const n=m.map(v=>Math.sign(v)*Math.abs(v)**3.5),h=Math.hypot(...n);
      P.setXYZ(i,...m.map(v=>v/2));N.setXYZ(i,...n.map(v=>v/h));
    }
    return shaded(g,(x,y)=>.93+.14*y);
  },pebble=worn(14,9),tooth=worn(8,6);
  // An open mouth of fire: dull where the wall shades it, white-hot inside.
  const mouth=shaded(sheet(26,3,(u,f)=>{const a=-u*2*pi,h=.5*(1-f*f);return [sin(a)*h,0,cos(a)*h]}),
    (x,y,z)=>{const h=Math.min(1,Math.hypot(x,z)*2);return h>.95?[.3,.09,.06]:h>.8?[.95,.5,.28]:[1,1,1]});
  const ember=shaded(new T.SphereGeometry(.5,24,12),(x,y)=>{const h=Math.hypot(x,y)*2;return [1,1+4.6*Math.exp(-h*h*9),1+9*Math.exp(-h*h*14)]});
  const horn=shaded(sheet(12,10,(u,f)=>{
    const a=-u*2*pi,w=.23*Math.pow(1-f,.75)*(1+.05*sin(f*34)),x=.62*f*f-.34*f,y=f*2;
    return [x+cos(a)*w,y,sin(a)*w*.9];
  },true),(x,y)=>.72+.2*y);
  // Contact shadows and glows fade to nothing: the alpha lives in the vertices.
  const pool=(()=>{
    const pos=[0,0,0],col=[1,1,1,1],nor=[0,1,0],idx=[];
    for(let k=1;k<5;k++)for(let i=0;i<=36;i++){
      const a=i/36*2*pi,h=[0,.3,.42,.5,.6][k];pos.push(sin(a)*h,0,cos(a)*h);nor.push(0,1,0);col.push(1,1,1,[1,.96,.72,.32,0][k]);
      if(i<36){const p=(k-1)*37+i-36,q=k*37+i-36;idx.push(...(k===1?[0,q,q+1]:[p,q,q+1,p,q+1,p+1]))}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(idx);return g;
  })();
  const fixed=new T.Group();
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function part(g,geo,col,x,y,z,w,h,d,glow=false){
    const mat=(glow?bright:lit).clone();mat.color.setHex(col);
    const m=new T.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  const block=(g,...a)=>part(g,box,...a),drum=(g,...a)=>part(g,tube,...a),
    ball=(g,...a)=>part(g,bulb,...a),round=(g,...a)=>part(g,pebble,...a),ring=(g,...a)=>part(g,rim,...a);
  function flat(g,x,y,z,size,col){
    const m=ring(g,col,x,y,z,size,size,.32,true);m.rotation.x=-pi/2;return m;
  }
  function shadow(g,w,d){
    const m=part(g,pool,0x100b23,0,.025,0,w,1,d,true);
    m.material.transparent=true;m.material.opacity=.62;m.material.depthWrite=false;return m;
  }
  const up=new T.Vector3(0,1,0);
  function strut(g,col,a,b,w,geo=stack){
    const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),l=d.length(),m=part(g,geo,col,...A.clone().addScaledVector(d,.5),w,l,w);
    m.quaternion.setFromUnitVectors(up,d.normalize());return m;
  }
  function batch(g){
    const batches=new Map();
    for(const child of [...g.children]){
      if(!child.isMesh)continue;
      const key=child.geometry.id+':'+child.material.type;
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(child);
    }
    for(const list of batches.values()){
      const m=new T.InstancedMesh(list[0].geometry,list[0].material.isMeshBasicMaterial?bright:lit,list.length);
      list.forEach((v,i)=>{
        v.updateMatrix();m.setMatrixAt(i,v.matrix);m.setColorAt(i,v.material.color);
        g.remove(v);v.material.dispose();
      });
      g.add(m);
    }
  }
  camera.position.set(0,27,36);camera.lookAt(0,3,0);
  // Dégradé du couchant, disque solaire et îlots suspendus.
  const sky=new T.PlaneGeometry(60,24,1,8),colors=[];
  const palette=[0x191736,0x312554,0x863e69,0xf27662,0xffb56c,0x9d475f,0x592e57,0x2d1f45,0x191830];
  for(const col of palette)for(const side of signs)colors.push(...new T.Color(col).toArray());
  sky.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const horizon=new T.Mesh(sky,new T.MeshBasicMaterial({vertexColors:true}));
  horizon.quaternion.copy(camera.quaternion);horizon.position.set(0,-12,-20);scene.add(horizon);
  const glare=part(scene,pool,0xffa861,-7,-5.2,-16.2,11.5,1,11.5,true);glare.rotation.x=.9273;
  glare.material.transparent=true;glare.material.opacity=.5;glare.material.depthWrite=false;
  const disc=part(scene,new T.CircleGeometry(.5,72),0xffd692,-7,-5,-16,5.6,5.6,1,true);
  disc.material.vertexColors=false;disc.quaternion.copy(camera.quaternion);
  for(let i=0;i<32;i++){
    const x=rand()*28-14,z=-15+rand()*5,y=-9+rand()*4;
    part(fixed,puff,i%2?0xa94e68:0xcc6064,x,y,z,4+rand()*6,.85+rand()*.8,1,true).quaternion.copy(camera.quaternion);
  }
  for(let i=0;i<17;i++){
    const x=i*1.6-13,z=-12+rand()*3,h=rand()*5,k=i%3;
    part(fixed,tower,0x55345f,x,-8+h/2,z,1.3,6+h,1,true);
    part(fixed,tower,0x4a2e58,x+.1*(k-1),-5+h+.18,z,.92,.44,.8,true);
    part(fixed,stack,0x3b2a4c,x,-4.5+h,z,.53,1.3,.53,true);
    part(fixed,stack,0x6b3a52,x,-3.9+h,z,.62,.13,.62,true);
    part(fixed,mouth,flame,x,-3.82+h,z,.52,1,.52,true);
    if(k)part(fixed,stack,0x3b2a4c,x+.45,-4.4+h,z,.07,1.7,.07,true);
    for(let j=0;j<3;j++)for(let l=0;l<3;l++)if((i*5+j*3+l*7)%5)
      part(fixed,pane,(i+j+l)%4?0xf98b59:0xffc27a,x+(j-1)*.34,h-5.5-l*.78,z+.53,.15,.42,1,true);
  }
  // Plaques émaillées, rives rivetées et goulottes de coulée.
  block(fixed,black,0,-.7,2,20,1.2,10.6);
  for(let i=-5;i<5;i++)for(let j=-2;j<3;j++){
    const x=i*2+1,z=j*2+2;
    block(fixed,(i+j)%2?0x46465e:0x50516a,x,-.13,z,1.97,.25,1.97);
    if((i+j)%2)block(fixed,0x4e4f69,x,-.006,z,1.5,.02,1.5);
    for(const side of signs)for(const l of signs)part(fixed,stud,0x8d90aa,x+.84*side,0,z+.84*l,.11,.07,.11);
  }
  for(const k of signs){
    block(fixed,gold,k*9.24,.01,2,.08,.04,10);
    // The casting channel: two kerbs, bars across, and a lip where it pours.
    for(const w of [-1,1])block(fixed,iron,k*10.8+w*.93,-.34,1,.2,.5,14.1);
    block(fixed,black,k*10.8,-.78,1,2.05,.5,14);
    for(let j=0;j<14;j++)strut(fixed,steel,[k*10.8-.92,-.13,j-6],[k*10.8+.92,-.13,j-6],.13,rodlet);
    block(fixed,iron,k*9.64,-.005,2,.62,.03,10);
    for(let j=0;j<14;j++)block(fixed,copper,k*9.64,.018,j*.69-2.5,.44,.03,.2).rotation.y=k*.45;
    for(let j=0;j<3;j++){
      const x=k*(6.6+j*2.15),z=-5-j*.6,h=[3.1,5.5,4.2][j];
      drum(fixed,black,x,h/2-2,z,1.94,h+4,1.94);
      for(const y of [0,h*.66,h-.42])drum(fixed,copper,x,y,z,2.1,.2,2.1);
      drum(fixed,copper,x,h-.03,z,2.12,.34,2.12);part(fixed,rim,gold,x,h+.13,z,2.12,2.12,2.2).rotation.x=pi/2;
      part(fixed,mouth,sun,x,h+.17,z,1.84,1,1.84,true);
      // The grate follows the curve of the shell.
      block(fixed,iron,x,h*.36+h*.26,z+.94,1.2,.12,.16);block(fixed,iron,x,h*.36-h*.26,z+.94,1.2,.12,.16);
      for(let i=-2;i<=2;i++)block(fixed,flame,x+i*.28,h*.36,z+Math.sqrt(.95-i*i*.0784)-.02,.13,h*.48,.1,true).rotation.y=i*.3;
      const px=x+.75*k,pz=z+1,top=h*.5;
      drum(fixed,gold,px,top/2-.6,pz,.3,top+1.2,.3);ball(fixed,copper,px,top,pz,.4,.3,.4);
      for(const y of [.35,top-.3])drum(fixed,copper,px,y,pz,.42,.13,.42);
    }
    const light=new T.PointLight(0xff5617,48,9);light.position.set(k*9,2,-1);scene.add(light);
  }
  for(let i=-12;i<=12;i++){
    block(fixed,iron,i*.8,-.2,7.19,.76,.53,.42);
    block(fixed,gold,i*.8,.08,7.19,.48,.04,.15,true);
  }
  // The face of the quay: a pipe on brackets, and warm ports.
  strut(fixed,copper,[-9.9,-.86,7.42],[9.9,-.86,7.42],.2,tube);
  for(let i=-6;i<=6;i++){
    block(fixed,iron,i*1.6,-.86,7.4,.16,.36,.34);
    if(i<6)block(fixed,flame,i*1.6+.8,-1.14,7.32,.5,.12,.06,true);
  }
  batch(fixed);scene.add(fixed);
  // Molten metal: a crust that opens and closes as it drifts to the lip.
  const melt=new T.ShaderMaterial({
    uniforms:{t:{value:0}},
    vertexShader:`varying vec2 p;void main(){p=vec2(position.x,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float t;
    void main(){
      float s=sign(p.x),x=(abs(p.x)-10.8)*1.2,z=p.y-t*.55;
      float u=sin(z*1.7+x*2.+s)+sin(z*.9-x*3.1+t*.3+s*2.);
      float f=sin(z*2.6+u*1.5+x*1.7)*.5+.5*cos(x*4.2+u+z*.6);
      float edge=smoothstep(1.02,.5,abs(x)),hot=smoothstep(-.35,.95,f)*edge;
      vec3 c=mix(vec3(.24,.012,.012),vec3(1.,.135,.02),smoothstep(0.,.45,hot));
      c=mix(c,vec3(1.,.8,.31),smoothstep(.72,1.,hot));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  });
  {
    const pos=[],uv=[],idx=[];
    for(const k of signs){
      const o=pos.length/3;
      for(const [y,z,v] of [[-.42,-6,0],[-.42,7.9,13.9],[-.6,8.12,14.3],[-7,8.2,18]])for(const w of [-.86,.86]){pos.push(k*10.8+w,y,z);uv.push(0,v)}
      for(let i=0;i<3;i++){const a=o+i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const m=new T.Mesh(g,melt);m.frustumCulled=false;scene.add(m);
  }
  const body=group(scene,0,0,-4.3);
  drum(body,black,0,.45,0,5.7,2.5,4.3);
  part(body,rim,copper,0,1.68,0,6.1,4.6,1.6).rotation.x=pi/2;part(body,rim,iron,0,.62,0,6.35,4.8,2.4).rotation.x=pi/2;
  for(let j=-4;j<=4;j++)part(body,bead,gold,2.88*sin(j*.3),1.15,2.18*cos(j*.3),.2,.2,.2);
  for(let j=0;j<4;j++)drum(body,j%2?gold:iron,0,1.4+j*.34,0,4.6-j*.24,.34,3.8);
  ball(body,iron,0,3.28,0,6.6,4.5,3.8);
  for(const k of signs){
    ball(body,copper,k*2.15,3.85,.3,2.86,3.5,3.45);
    round(body,gold,k*2.26,4.42,1.86,1.3,.26,.3).rotation.z=k*.36;
    for(const d of signs)part(body,bead,copper,k*2.26+d*.45,4.42+d*k*.17,2.01,.12,.12,.1);
    for(let j=0;j<3;j++)block(body,black,k*(2+j*.24),3.41,1.92,.1,.84,.18).rotation.z=-k*.22;
    drum(body,black,k*2.3,5.16,-.6,.88,2.6,.88);
    drum(body,gold,k*2.3,6.38,-.6,1.1,.32,1.1);
    part(body,rim,gold,k*2.3,6.54,-.6,1.12,1.12,1.6).rotation.x=pi/2;part(body,mouth,sun,k*2.3,6.57,-.6,.98,1,.98,true);
  }
  ring(body,gold,0,3.5,1.85,3,3,2.8);
  ball(body,black,0,3.5,1.95,2.55,2.55,.65);
  batch(body);
  const core=part(body,ember,flame,0,3.5,2.25,1.86,1.86,.55,true);
  const cog=group(body,0,3.5,2.6);
  for(let i=0;i<12;i++){
    const a=pi*i/6;
    part(cog,tooth,copper,sin(a),cos(a),0,.28,.5,.28).rotation.z=-a;
  }
  part(cog,rim,copper,0,0,-.02,1.92,1.92,2.4);
  ring(cog,sun,0,0,0,1.5,1.5,1,true);batch(cog);
  const head=group(body,0,5.96,.6);
  ball(head,black,0,0,0,3.65,2.75,2.95);
  drum(head,copper,0,.81,0,3.63,.69,3.1);
  drum(head,gold,0,.47,0,3.85,.17,3.26);
  block(head,gold,0,.77,1.62,.42,.42,.1).rotation.z=pi/4;
  ball(head,gold,0,1.07,0,2.7,.75,2.43);
  for(const k of signs){
    drum(head,copper,k*1.7,-.11,0,1.45,.68,1.45).rotation.z=pi/2;
    ring(head,gold,k*2.03,-.11,0,1.2,1.2,1.6).rotation.y=pi/2;ball(head,iron,k*2,-.11,0,.42,.8,.8);
    // One horn in one piece, seated in a ringed socket.
    const h=part(head,horn,gold,k*1.42,.98,0,1.04,1.04,1.04);h.rotation.set(0,k<0?pi:0,-.2);
    drum(head,iron,k*1.44,.95,0,.72,.42,.72).rotation.z=-k*.12;ring(head,copper,k*1.45,1.16,0,.74,.74,1.4).rotation.x=pi/2;
    round(head,iron,k*.88,-.75,1,1.05,.88,.74).rotation.z=k*.38;
    ball(head,black,k*.73,-.12,1.37,1.38,1.37,.46);
    ring(head,gold,k*.73,-.12,1.57,1.22,1.22,1.2);
    round(head,copper,k*.76,.37,1.71,1.24,.24,.26).rotation.z=k*.24;
    drum(head,gold,k*1.52,-.17,.95,.29,.26,.29).rotation.x=pi/2;
  }
  for(let j=-2;j<=2;j++)round(head,copper,j*.2,-.91,1.34,.15,.67,.34);
  batch(head);
  const eyes=signs.map(k=>{
    const iris=ball(head,sun,k*.73,-.12,1.62,.83,.83,.19,true);
    const pupil=ball(head,black,k*.73,-.12,1.73,.39,.51,.09,true);
    const glint=ball(head,0xfffbea,k*.73-.09,.02,1.79,.15,.15,.04,true);
    return {iris,pupil,glint,k};
  });
  const arms=signs.map(k=>{
    const fist=group(scene),upper=group(scene),lower=group(scene);
    for(const limb of [upper,lower]){
      drum(limb,black,0,0,0,1.22,1,1.22);
      for(const side of signs)drum(limb,gold,side*.54,0,.35,.23,1,.23);
      for(const y of [-.38,-.26,.24,.38])drum(limb,copper,0,y,0,1.54,.09,1.54);
      batch(limb);
    }
    const elbow=group(scene);
    ball(elbow,iron,0,0,0,2.12,2.12,2.12);ring(elbow,gold,0,0,0,2.42,2.42,1.8);
    for(const d of signs){drum(elbow,copper,0,0,d*.98,.98,.3,.98).rotation.x=pi/2;part(elbow,bead,gold,0,0,d*1.14,.42,.42,.2)}
    batch(elbow);
    drum(fist,iron,0,1.1,0,2.5,2,2.5);
    for(const y of [.23,1.7])drum(fist,gold,0,y,0,2.69,.2,2.69);
    // The forearm ends in a ball inside a cuff, not through a lid.
    ring(fist,gold,0,2.12,0,2.84,2.84,3).rotation.x=pi/2;drum(fist,black,0,2.02,0,2.5,.1,2.5);ball(fist,iron,0,1.94,0,1.9,1.5,1.9);
    for(let j=-1;j<=1;j++){
      const z=1.02-.06*Math.abs(j);
      round(fist,copper,j*.79,1.02,z,.76,.74,.94);
      round(fist,copper,j*.79,.42,z+.09,.72,.7,.84).rotation.x=.16;
      round(fist,gold,j*.79,1.1,z+.44,.52,.36,.16);part(fist,bead,black,j*.79,.72,z+.42,.5,.1,.16);
    }
    round(fist,copper,-k*1.3,1.16,.36,.76,.86,.98).rotation.z=k*.3;
    round(fist,copper,-k*1.16,.6,.78,.66,.74,.82).rotation.set(.2,k*.35,k*.12);
    ball(fist,gold,-k*1.62,1.3,.4,.2,.42,.46).rotation.z=k*.3;
    batch(fist);
    const band=drum(fist,flame,0,1.9,0,2.54,.21,2.54,true);
    return {k,fist,upper,lower,elbow,band,shade:shadow(scene,3,3)};
  });
  const axis=new T.Vector3(0,1,0),v=new T.Vector3(),shoulder=new T.Vector3(),wrist=new T.Vector3();
  function link(m,a,b){
    v.subVectors(b,a);m.position.lerpVectors(a,b,.5);m.scale.y=v.length();m.quaternion.setFromUnitVectors(axis,v.normalize());
  }
  const looks=(()=>{
    const pos=[],nor=[],idx=[],b=new T.SphereGeometry(.12,12,8);
    for(const k of signs){const o=pos.length/3;for(let i=0;i<b.attributes.position.count;i++){pos.push(b.attributes.position.getX(i)+k*.24,b.attributes.position.getY(i),b.attributes.position.getZ(i));nor.push(0,1,0)}for(const i of b.index.array)idx.push(i+o)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);
    return shaded(g,(x,y,z)=>z>.085&&Math.abs(Math.abs(x)-.24)<.05?.1:1);
  })();
  const bugs=signs.map(()=>{
    const g=group(scene);
    // A scarab: belly, two wing cases along a seam, a shield, a head with jaws.
    part(g,orb,black,0,.5,-.12,1.42,.86,1.7);
    for(const k of signs){
      const w=part(g,orb,copper,.31*k,.72,-.26,.86,.92,1.36);w.rotation.z=-k*.2;
      for(let j=0;j<3;j++){
        const z=.42-j*.44,o=[k*.5,.44,z*.8],e=[k*(1.02+.08*(j===1)),.62,z*1.15+.05],f=[k*(1.24+.12*(j===1)),.03,z*1.55];
        strut(g,black,o,e,.17,rodlet);strut(g,gold,e,f,.13,rodlet);part(g,bead,gold,...e,.19,.19,.19);part(g,bead,black,...f,.15,.12,.2);
      }
      strut(g,gold,[k*.2,.52,1],[k*.38,.5,1.34],.15,rodlet);strut(g,gold,[k*.38,.5,1.34],[k*.14,.46,1.6],.1,rodlet);part(g,bead,gold,k*.38,.5,1.34,.15,.15,.15);
      strut(g,black,[k*.24,.78,.86],[k*.52,1.12,1.08],.05,rodlet);part(g,bead,gold,k*.52,1.12,1.08,.13,.13,.13);
    }
    round(g,gold,0,.98,-.2,.06,.4,1.1);
    part(g,orb,iron,0,.66,.5,1.24,.8,.72);part(g,rim,gold,0,.66,.36,1.3,.86,1).rotation.x=.12;
    part(g,orb,black,0,.56,.86,.78,.6,.56);
    batch(g);
    return {g,eye:part(g,looks,sun,0,.68,1,1,1,1,true),shade:shadow(scene,2,1.6),warn:flat(scene,0,.065,0,3.7,flame)};
  });
  const halo=flat(scene,0,.05,0,2,ice),shade=shadow(scene,1.65,1.25);
  const echo=flat(scene,0,.12,0,1,ice);
  echo.material.transparent=true;echo.material.depthWrite=false;
  const target=group(scene),outer=flat(target,0,.05,0,4.9,flame),timer=flat(target,0,.08,0,4.7,sun);
  const floor=part(target,new T.CircleGeometry(.5,64),flame,0,.024,0,4.7,4.7,1,true);
  floor.rotation.x=-pi/2;floor.material.vertexColors=false;
  floor.material.transparent=true;floor.material.opacity=.27;floor.material.depthWrite=false;
  // The guard is a lens of light, brighter at its edge, with two hoops turning.
  const guard=group(scene);
  guard.add(new T.Mesh(new T.SphereGeometry(1.35,36,20),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{},
    vertexShader:`varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying float f;void main(){gl_FragColor=vec4(.15,1.,.88,.06+.74*f*f*f);
      #include <colorspace_fragment>
    }`})));
  for(const a of [.35,-.5]){const m=ring(guard,ice,0,0,0,3.02,3.02,.5,true);m.rotation.set(pi/2+a,a,0);m.material.transparent=true;m.material.opacity=.8}
  const hammer=group(scene);
  drum(hammer,gold,0,0,.98,.13,1.5,.13).rotation.x=pi/2;
  drum(hammer,black,0,0,.42,.17,.4,.17).rotation.x=pi/2;ball(hammer,copper,0,0,.2,.22,.22,.2);
  drum(hammer,iron,0,0,1.7,.56,.7,.56).rotation.z=pi/2;round(hammer,copper,0,0,1.7,.3,.66,.66);
  for(const k of signs){
    drum(hammer,gold,k*.36,0,1.7,.64,.12,.64).rotation.z=pi/2;drum(hammer,ice,k*.45,0,1.7,.6,.1,.6,true).rotation.z=pi/2;
  }
  batch(hammer);
  const arc=part(scene,shaded(new T.RingGeometry(1.44,2.24,40,3,0,1.76),(x,y)=>{const h=Math.hypot(x,y);return h>2.2?1.25:.35+.6*(h-1.44)}),ice,0,0,0,1,1,1,true);
  arc.rotation.order='YXZ';arc.rotation.x=-pi/2;
  arc.material.side=T.DoubleSide;arc.material.transparent=true;
  const lamp=new T.PointLight(0xff6424,25,7);scene.add(lamp);
  const embers=new T.InstancedMesh(shaded(new T.BoxGeometry(1,1,1)),bright,180),spark=new T.Object3D();
  embers.frustumCulled=false;scene.add(embers);
  const ash=Array.from({length:180},(_,i)=>({x:(i%2?1:-1)*(5+rand()*6),y:rand()*8,z:rand()*9-6,s:.025+rand()*.05}));
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  return function paint(s,clock,dt,mode){
    melt.uniforms.t.value=clock;
    const time=mode==='cover'?clock:s.time,t=s.clock,active=t>0,tune=s.mode==='tune',
      good=s.fin==='alt',broken=s.fin==='main',cue=tune&&t>=80&&t<100,
      pulse=s.hit/18,impact=t>=100&&t<114?(114-t)/14:0;
    camera.position.x=.085*pulse*sin(time*132);camera.position.y=27+.14*impact*cos(time*105);
    body.position.y=broken?-2.8:.09*sin(time*2.6)-.23*pulse;
    head.rotation.y=s.x*.035;head.rotation.x=broken?.25:good?-.72:-.55+.04*sin(time*3);
    cog.rotation.z=time*(good?.2:.81);
    core.material.color.setHex(broken?black:good||tune?ice:flame);
    for(const {iris,pupil,glint,k} of eyes){
      iris.material.color.setHex(broken?iron:tune||good?ice:t>46&&t<100?flame:sun);
      pupil.position.x=k*.73+s.x*.017;glint.position.x=pupil.position.x-.09;
      pupil.visible=glint.visible=!broken;
      iris.scale.y=.83-.64*Math.max(0,1-Math.abs(time%4-3)*10);
      pupil.scale.y=iris.scale.y*.6;
    }
    for(const a of arms){
      const on=active&&a.k===s.arm,k=a.k,f=a.fist;
      const reach=on?smooth(t/52)*(1-smooth((t-188)/13)):0;
      // A successful parry sends the fist back up. Keep the player visible during the melody.
      const recoil=s.sealed||tune&&s.cracked?smooth((t-100)/8)*(1-smooth((t-170)/17)):0;
      const lift=on?recoil+smooth(t/52)*(1-smooth((t-87)/13))+smooth((t-185)/15):0;
      const idle=broken?0:1.04+.21*sin(time*3+k);
      f.position.set(k*5.2*(1-reach)+s.target.x*reach,idle*(1-reach)+lift*reach*4.25,
        -2.05*(1-reach)+s.target.z*reach);
      f.rotation.z=k*.19*(1-reach);a.band.material.color.setHex(on&&t>=100&&!s.sealed?ice:flame);
      shoulder.set(k*2.83,4.18+body.position.y,-4.32);wrist.copy(f.position);wrist.y+=1.84;
      const e=a.elbow.position;e.lerpVectors(shoulder,wrist,.48);e.x+=k*1.72;e.y+=1.07;e.z-=.64;
      link(a.upper,shoulder,e);link(a.lower,e,wrist);
      a.shade.position.set(f.position.x,.032,f.position.z);
    }
    target.position.set(s.target.x,0,s.target.z);target.visible=active&&t<189&&!s.cracked&&!s.sealed;
    outer.material.color.setHex(cue||t>=100?ice:flame);
    timer.visible=t<100;timer.scale.x=timer.scale.y=4.7*(1-t/100);
    floor.material.color.copy(outer.material.color);
    lamp.position.set(active?s.target.x:0,1.65,active?s.target.z:-2.1);lamp.intensity=18+impact*70;
    bugs.forEach(({g,eye,shade,warn},i)=>{
      const p=s.bugs[i];g.visible=shade.visible=!!p;warn.visible=!!p?.wind;
      if(!p)return;
      g.position.set(p.x,.07*sin(time*16+i)+p.hurt*.027,p.z);
      g.rotation.set(p.wind?-.44:0,p.yaw,p.hurt*.04);
      eye.material.color.setHex(p.wind?flame:sun);shade.position.set(p.x,.03,p.z);warn.position.set(p.x,.07,p.z);
    });
    const sweep=s.attack>9?(s.attack-9)/14:0;
    const shock=s.style==='pulse'&&s.attack>5,age=shock?(23-s.attack)/18:1-s.resonance/27;
    echo.visible=!!(shock||s.resonance);
    echo.material.color.setHex(shock?sun:ice);echo.material.opacity=1-age;
    echo.scale.x=echo.scale.y=shock?2+7*smooth(age*3):2+2*age;
    echo.position.set(s.x,shock?.12:.15+age*2,s.z);
    hero.position.set(s.x,s.dash?.36*sin(pi*s.dash/12):0,s.z);
    hero.rotation.set(0,s.yaw,s.dash?.44:0);
    Object.assign(hero.userData,{speed:s.speed,reach:sweep,pose:s.guard?'guard':'',mood:s.hurt?'hurt':s.stage===3?'glad':'brave'});
    halo.position.set(s.x,.08,s.z);shade.position.set(s.x,.03,s.z);
    halo.material.color.setHex(s.hurt?flame:ice);
    hammer.position.set(s.x,.94,s.z);hammer.rotation.y=s.yaw+(sweep?(sweep-.5)*3*s.swing:1.1);
    hammer.rotation.x=sweep?0:.32;hammer.visible=!s.guard&&!tune;
    arc.visible=!!sweep;arc.position.set(s.x,.92,s.z);
    arc.rotation.y=hammer.rotation.y-pi/2-(s.swing<0?1.76:0);arc.material.opacity=sweep*.91;
    guard.visible=!!s.guard;guard.position.set(s.x,.92,s.z);guard.rotation.y=time*6;
    ash.forEach((p,i)=>{
      const burst=i<42&&s.hit;
      if(burst){
        const r=(1-pulse)*(1.3+i%5*.53),angle=i*2.4;
        spark.position.set(s.burst.x+cos(angle)*r,.38+sin(pulse*pi)*(1+i%4*.53),s.burst.z+sin(angle)*r);
      }else spark.position.set(p.x+.41*sin(i+time*2),(p.y+time*(.54+i%7*.16))%8,p.z);
      const size=burst?.12*pulse:p.s;
      spark.scale.set(size,size*(burst?3:1.9),size);spark.rotation.z=burst?i*2.4:.38*sin(i+time);spark.updateMatrix();
      embers.setMatrixAt(i,spark.matrix);embers.setColorAt(i,new T.Color(burst?s.burst.color:i%2?sun:flame));
    });
    embers.instanceMatrix.needsUpdate=true;embers.instanceColor.needsUpdate=true;
  };
}
