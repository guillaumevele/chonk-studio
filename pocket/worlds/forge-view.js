// Le quai est dans le plan XZ. Les éléments fixes sont regroupés par géométrie.
export function view({scene,camera,hero,THREE:T,c}){
  const pi=Math.PI,sin=Math.sin,cos=Math.cos,signs=[-1,1];
  const iron=0x32304a,steel=0x666981,black=0x19192e,copper=0xc25b36,gold=0xffb255,
    flame=0xff6729,sun=0xffea9d,ice=0x6bfff1;
  let seed=c.seed;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const lit=new T.MeshStandardMaterial({roughness:.48,metalness:.16});
  const bright=new T.MeshBasicMaterial();
  const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,16),
    bulb=new T.SphereGeometry(.5,16,10),rim=new T.TorusGeometry(.45,.05,6,36),
    spire=new T.ConeGeometry(.5,1,8);
  const fixed=new T.Group();
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function part(g,geo,col,x,y,z,w,h,d,glow=false){
    const mat=(glow?bright:lit).clone();mat.color.setHex(col);
    const m=new T.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  const block=(g,...a)=>part(g,box,...a),drum=(g,...a)=>part(g,tube,...a),
    ball=(g,...a)=>part(g,bulb,...a),ring=(g,...a)=>part(g,rim,...a);
  function flat(g,x,y,z,size,col){
    const m=ring(g,col,x,y,z,size,size,.32,true);m.rotation.x=-pi/2;return m;
  }
  function shadow(g,w,d){
    const m=drum(g,0x100b23,0,.025,0,w,.025,d,true);
    m.material.transparent=true;m.material.opacity=.56;m.material.depthWrite=false;return m;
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
  const disc=drum(fixed,0xffd692,-7,-5,-16,5.6,.1,5.6,true);disc.rotation.x=.9273;
  for(let i=0;i<32;i++){
    const x=rand()*28-14,z=-15+rand()*5,y=-9+rand()*4;
    ball(fixed,i%2?0xa94e68:0xcc6064,x,y,z,4+rand()*6,.3+rand(),1,true);
  }
  for(let i=0;i<17;i++){
    const x=i*1.6-13,z=-12+rand()*3,h=rand()*5;
    block(fixed,0x452a50,x,-8+h/2,z,1.3,6+h,1,true);
    drum(fixed,0x352544,x,-5+h,z,.53,2,.53,true);
    drum(fixed,flame,x,-4+h,z,.59,.14,.59,true);
    for(let j=0;j<3;j++)block(fixed,0xf98b59,x+(j-1)*.32,h-5.7,z+.53,.13,.48,.06,true);
  }
  // Plaques émaillées, rives rivetées et goulottes de coulée.
  block(fixed,black,0,-.7,2,20,1.2,10.6);
  for(let i=-5;i<5;i++)for(let j=-2;j<3;j++){
    const x=i*2+1,z=j*2+2;
    block(fixed,(i+j)%2?0x46465e:0x50516a,x,-.13,z,1.97,.25,1.97);
    for(const side of signs)drum(fixed,steel,x+.84*side,0,z+.84,.085,.02,.085);
  }
  for(const k of signs){
    block(fixed,gold,k*9.24,.01,2,.08,.04,10);
    block(fixed,flame,k*10.8,-.4,1,1.7,.1,14,true);
    block(fixed,sun,k*10.55,-.32,1,.29,.1,14,true);
    for(let j=0;j<14;j++){
      block(fixed,iron,k*10.8,-.24,j-6,1.8,.17,.13);
      block(fixed,copper,k*9.64,.01,j*.69-2.5,.4,.04,.22).rotation.y=k*.45;
    }
    for(let j=0;j<3;j++){
      const x=k*(6.6+j*2.15),z=-5-j*.6,h=[3.1,5.5,4.2][j];
      drum(fixed,black,x,h/2-2,z,1.94,h+4,1.94);
      for(const y of [0,h*.66,h-.42,h])drum(fixed,copper,x,y,z,2.1,.23,2.1);
      drum(fixed,sun,x,h+.13,z,1.85,.08,1.85,true);
      for(let i=-2;i<=2;i++)block(fixed,flame,x+i*.32,h*.36,z+.99,.15,h*.48,.12,true);
      drum(fixed,gold,x+.75*k,0,z+1,.32,h*.98,.32);
    }
    const light=new T.PointLight(0xff5617,48,9);light.position.set(k*9,2,-1);scene.add(light);
  }
  for(let i=-12;i<=12;i++){
    block(fixed,iron,i*.8,-.2,7.19,.76,.53,.42);
    block(fixed,gold,i*.8,.08,7.19,.48,.04,.15,true);
  }
  batch(fixed);scene.add(fixed);
  const body=group(scene,0,0,-4.3);
  drum(body,black,0,.45,0,5.7,2.5,4.3);
  for(let j=0;j<4;j++)drum(body,j%2?gold:iron,0,1.4+j*.34,0,4.6-j*.24,.34,3.8);
  ball(body,iron,0,3.28,0,6.6,4.5,3.8);
  for(const k of signs){
    ball(body,copper,k*2.15,3.85,.3,2.86,3.5,3.45);
    block(body,gold,k*2.26,4.42,1.88,1.3,.24,.22).rotation.z=k*.36;
    for(let j=0;j<3;j++)block(body,black,k*(2+j*.24),3.41,1.92,.1,.84,.18).rotation.z=-k*.22;
    drum(body,black,k*2.3,5.16,-.6,.88,2.6,.88);
    drum(body,gold,k*2.3,6.38,-.6,1.1,.32,1.1);
    drum(body,sun,k*2.3,6.56,-.6,.82,.1,.82,true);
  }
  ring(body,gold,0,3.5,1.85,3,3,2.8);
  ball(body,black,0,3.5,1.95,2.55,2.55,.65);
  batch(body);
  const core=ball(body,flame,0,3.5,2.25,1.86,1.86,.55,true);
  const cog=group(body,0,3.5,2.6);
  for(let i=0;i<12;i++){
    const a=pi*i/6;
    block(cog,copper,sin(a),cos(a),0,.22,.46,.24).rotation.z=-a;
  }
  ring(cog,sun,0,0,0,1.5,1.5,1,true);batch(cog);
  const head=group(body,0,5.96,.6);
  ball(head,black,0,0,0,3.65,2.75,2.95);
  drum(head,copper,0,.81,0,3.63,.69,3.1);
  drum(head,gold,0,.47,0,3.85,.17,3.26);
  block(head,gold,0,.77,1.62,.42,.42,.1).rotation.z=pi/4;
  ball(head,gold,0,1.07,0,2.7,.75,2.43);
  for(const k of signs){
    drum(head,copper,k*1.7,-.11,0,1.45,.68,1.45).rotation.z=pi/2;
    block(head,gold,k*1.76,.94,0,.42,2.36,.55).rotation.z=-k*.36;
    part(head,spire,gold,k*2.18,2.22,0,.45,.9,.57).rotation.z=-k*.36;
    block(head,iron,k*.88,-.75,1,1,.84,.68).rotation.z=k*.38;
    ball(head,black,k*.73,-.12,1.37,1.38,1.37,.46);
    ring(head,gold,k*.73,-.12,1.57,1.22,1.22,1.2);
    block(head,copper,k*.76,.37,1.71,1.2,.19,.19).rotation.z=k*.24;
    drum(head,gold,k*1.52,-.17,.95,.29,.26,.29).rotation.x=pi/2;
  }
  for(let j=-2;j<=2;j++)block(head,copper,j*.2,-.91,1.34,.12,.65,.3);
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
    const elbow=ball(scene,iron,0,0,0,2.12,2.12,2.12);
    drum(fist,iron,0,1.1,0,2.5,2,2.5);
    for(const y of [.23,1.7,2.1])drum(fist,gold,0,y,0,2.69,.2,2.69);
    for(let j=-1;j<=1;j++){
      block(fist,copper,j*.77,.66,1,.72,1.24,.87);
      block(fist,gold,j*.77,.98,1.45,.54,.24,.1);
    }
    block(fist,copper,-k*1.29,.94,.46,.71,1.37,.96).rotation.z=k*.3;
    batch(fist);
    const band=drum(fist,flame,0,1.9,0,2.54,.21,2.54,true);
    return {k,fist,upper,lower,elbow,band,shade:shadow(scene,3,3)};
  });
  const axis=new T.Vector3(0,1,0),v=new T.Vector3(),shoulder=new T.Vector3(),wrist=new T.Vector3();
  function link(m,a,b){
    v.subVectors(b,a);m.position.lerpVectors(a,b,.5);m.scale.y=v.length();m.quaternion.setFromUnitVectors(axis,v.normalize());
  }
  const bugs=signs.map(()=>{
    const g=group(scene);
    ball(g,black,0,.58,0,1.57,1.17,1.62);
    for(const k of signs){
      ball(g,copper,.35*k,.82,-.15,.84,.87,1.32);
      for(let j=-1;j<=1;j++)block(g,gold,.78*k,.34,j*.46,.16,.74,.15).rotation.z=k*.74;
      part(g,spire,gold,k*.44,.65,.8,.24,.83,.26).rotation.x=1.2;
    }
    batch(g);
    return {g,eye:block(g,sun,0,.67,.78,.85,.22,.14,true),shade:shadow(scene,2,1.6),warn:flat(scene,0,.065,0,3.7,flame)};
  });
  const halo=flat(scene,0,.05,0,2,ice),shade=shadow(scene,1.65,1.25);
  const echo=flat(scene,0,.12,0,1,ice);
  echo.material.transparent=true;echo.material.depthWrite=false;
  const target=group(scene),outer=flat(target,0,.05,0,4.9,flame),timer=flat(target,0,.08,0,4.7,sun);
  const floor=drum(target,flame,0,.024,0,4.7,.021,4.7,true);
  floor.material.transparent=true;floor.material.opacity=.27;floor.material.depthWrite=false;
  const guard=ball(scene,ice,0,0,0,2.7,2.7,2.7,true);
  guard.material.wireframe=true;guard.material.transparent=true;guard.material.opacity=.37;
  const hammer=group(scene);
  drum(hammer,gold,0,0,.98,.14,1.58,.14).rotation.x=pi/2;
  block(hammer,iron,0,0,1.7,.86,.54,.59);
  for(const k of signs)block(hammer,ice,k*.42,0,1.7,.13,.62,.65,true);
  const arc=part(scene,new T.RingGeometry(1.44,2.24,32,1,0,1.76),ice,0,0,0,1,1,1,true);
  arc.rotation.order='YXZ';arc.rotation.x=-pi/2;
  arc.material.side=T.DoubleSide;arc.material.transparent=true;
  const lamp=new T.PointLight(0xff6424,25,7);scene.add(lamp);
  const embers=new T.InstancedMesh(box,bright,180),spark=new T.Object3D();
  embers.frustumCulled=false;scene.add(embers);
  const ash=Array.from({length:180},(_,i)=>({x:(i%2?1:-1)*(5+rand()*6),y:rand()*8,z:rand()*9-6,s:.025+rand()*.05}));
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  return function paint(s,clock,dt,mode){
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
