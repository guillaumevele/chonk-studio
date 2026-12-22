import {animate} from './actor.js';
import {placeLabel} from './game-en.js';
import {weather} from './weather.js';

export function view({scene,hero,camera,actor,THREE:T,c}){
  const {sin,cos,abs,PI,hypot}=Math,tau=2*PI;
  const biome=c.stop.biome,snow=biome==='snow',dusk=biome==='dusk',forest=biome==='forest';
  let seed=c.seed;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const [grass,trail,sand,sea,shoal,leaves,roofs,friendKind]={
    bay:['#a5cf74','#f6d693','#ffe4ac',0x127ba6,0x53e1d3,[0x008772,0x2cab68,0x91ce41],[0xe45b3b,0x14769b,0xff9830],'bird'],
    forest:['#76b478','#e6bc7e','#c5b07c',0x10556b,0x2bbba3,[0x145553,0x177962,0x7aae39],[0x9c3432,0xce592c,0x357175],'fox'],
    snow:['#deeffb','#a6cde2','#f8fdff',0x265188,0x6bbbe4,[0x245074,0x38748b,0xebfcff],[0x36557d,0xc0393e,0x209097],'keeper'],
    dusk:['#9c87a9','#f2ac91','#f3c4a4',0x312c71,0xb873aa,[0x76345f,0xdd5471,0xffab5d],[0x432d67,0x654698,0xb73d60],'cat']
  }[biome];
  const wood=0x8c4c33,ink=0x372740,ivory=0xffefc8,gold=0xffaf29,mint=0x77ffe0;
  const sides=[-1,1],tmp=new T.Object3D(),color=new T.Color();
  const friend=actor(friendKind===c.kind?'pilot':friendKind,dusk?'#69f1ce':'#f45c46');
  scene.add(friend);
  hero.scale.setScalar(1.13);
  if(dusk)for(const l of scene.children){
    if(l.isHemisphereLight)l.color.setHex(0xbbb2ff);
    if(l.isDirectionalLight&&l.position.z>0)l.color.setHex(0xffaf84);
  }
  const daylight=scene.children.filter(l=>l.isLight).map(l=>({l,intensity:l.intensity,tint:l.color.clone()}));
  const clouds=new T.Color(0xc3ddff);
  function canvas(w,h){
    const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
    return sheet.getContext('2d');
  }
  function texture(ctx){
    const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace;return map;
  }
  function floor(geometry,material,y){
    const mesh=new T.Mesh(geometry,material);mesh.rotation.x=-PI/2;mesh.position.y=y;scene.add(mesh);return mesh;
  }
  const water=new T.ShaderMaterial({
    uniforms:{t:{value:0},deep:{value:new T.Color(sea)},lightSea:{value:new T.Color(shoal)}},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform vec3 deep,lightSea;uniform float t;
      void main(){
        float d=length(p)-32.;
        float w=sin(p.x*1.7+t)+sin(p.y*2.7-t*.85)+cos(p.x+p.y*.55+t);
        float h=sin(p.y*9.+w+t)+cos(2.*p.x+w+t);
        float wave=sin(d*4.+.55*w+t*1.7);
        vec3 col=mix(lightSea,deep,smoothstep(.1,10.,d+.4*w));
        col+=vec3(.45,.6,.54)*smoothstep(.88,1.,wave)*(1.-smoothstep(.5,3.8,d));
        col+=vec3(.62,.67,.53)*smoothstep(1.78,2.,h);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  floor(new T.PlaneGeometry(120,120),water,-.89);
  // Les ombres des bâtiments et les chemins sont peints une seule fois.
  function island(s){
    const p=canvas(2048,2048);p.translate(1024,1024);p.scale(32,32);
    function oval(x,z,w,h,col,a=0){
      p.fillStyle=col;p.beginPath();p.ellipse(x,z,w,h,a,0,tau);p.fill();
    }
    oval(0,0,32,32,sand);oval(0,0,30,30,grass);
    for(let i=0;i<400;i++){
      const a=i*2.4,r=29+random()*.48;
      oval(r*cos(a),r*sin(a),.45+random()*.65,1.1,grass,a);
    }
    for(let i=0;i<950;i++){
      const a=random()*tau,r=29*Math.sqrt(random());
      oval(r*cos(a),r*sin(a),.35+random()*1.5,.25+random()*.6,pick(['#fff9a51f','#183a7010','#fffdd917']),a);
    }
    p.strokeStyle=trail;p.lineCap='round';
    for(const n of [...s.nodes,...s.blocks]){
      if(!['house','shrine','bell'].includes(n.kind))continue;
      p.lineWidth=n.kind==='shrine'?2.15:1.55;
      p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(n.x*.57,n.z*.42,n.x,n.z);p.stroke();
    }
    oval(0,0,4.2,4.2,trail);
    for(let i=0;i<32;i++){
      const a=i*tau/32;
      oval(3.84*cos(a),3.84*sin(a),.18,.32,'#fff9d578',a);
    }
    for(let i=0;i<6900;i++){
      const a=random()*tau,r=31.9*Math.sqrt(random());
      oval(r*cos(a),r*sin(a),.03+.16*random(),.055,pick(['#fffde45c','#51324b1c','#fffed24d']),a);
    }
    for(const b of s.blocks){
      const {x,z,r}=b;
      oval(x+r*.36,z-r*.45,r*1.16,r*1.4,'#13234e35',.67);
      oval(x,z,r,r*.91,'#15204c38');oval(x,z,r*.78,r*.67,'#28174837');
    }
    for(const n of s.nodes)if(n.kind!=='item')oval(n.x,n.z,.83,.62,'#31203c52');
    floor(new T.CircleGeometry(32,128),new T.MeshBasicMaterial({map:texture(p)}),0);
  }
  const shapes={
    box:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(.5),orb:new T.SphereGeometry(.5,10,7),
    drum:new T.CylinderGeometry(.5,.5,1,16),cone:new T.ConeGeometry(.5,1,10),
    ring:new T.TorusGeometry(.47,.03,6,40),spark:new T.OctahedronGeometry(.5)
  };
  const matte=new T.MeshLambertMaterial(),bright=new T.MeshBasicMaterial();
  // Un lot par forme. Les éléments animés restent dans leurs propres petits groupes.
  function batch(parent,build){
    const bins={};
    function put(shape,col,x,y,z,w,h,d,rz=0,rx=0,ry=0,glow=false){
      tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
      const bin=bins[shape+glow]??={shape,glow,rows:[]};bin.rows.push([tmp.matrix.clone(),col]);
    }
    build(put);
    for(const {shape,glow,rows} of Object.values(bins)){
      const mesh=new T.InstancedMesh(shapes[shape],glow?bright:matte,rows.length);
      rows.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(col))});
      parent.add(mesh);
    }
  }
  const blocks=[],sites=[],chimneys=[],locals=[];
  function group(x,z){
    const g=new T.Group();scene.add(g);g.position.set(x,0,z);return g;
  }
  function cottage(put,b,g){
    const roof=pick(roofs),wall=pick([ivory,0xffd69a,0xffe6c6]),side=pick(sides);
    put('box',wood,0,.22,0,4.05,.44,3.5);
    put('box',wall,0,1.45,0,3.86,2.38,3.4);
    put('box',wall,0,2.56,0,2.55,2.55,3.38,PI/4);
    for(const k of sides){
      put('box',wood,k*1.85,1.45,1.7,.19,2.45,.19);
      put('box',ink,k*1.16,1.52,1.73,.86,1.14,.11);
      put('box',0xffd66a,k*1.16,1.52,1.8,.63,.88,.06,0,0,0,true);
      put('box',wood,k*1.16,1.52,1.85,.075,.98,.07);
      put('box',wood,k*1.16,1.52,1.85,.75,.08,.07);
      put('box',roof,k*1.16,.94,1.91,.99,.23,.33);
      for(let j=-1;j<=1;j++)put('stone',pick(leaves),k*1.16+j*.29,1.12,1.98,.37,.31,.32);
      put('box',wood,k*1.18,3.41,0,3.46,.24,4.08,-k*PI/4);
      for(let row=0;row<6;row++)for(let j=0;j<9;j++){
        const offset=row*.4;
        put('box',snow&&row<5?0xf9fcff:color.setHex(roof).multiplyScalar(.76+.3*random()).getHex(),
          k*(.24+offset),4.61-offset,(j-4)*.467,.69,.19,.456,-k*.68);
      }
    }
    put('box',snow?ivory:roof,0,4.91,0,.34,.23,4.23);
    put('box',wood,0,1,1.78,1,1.82,.21);
    put('box',ink,0,1,1.89,.8,1.68,.02);
    const door=new T.Group();door.position.set(-.39,0,1.96);g.add(door);
    batch(door,part=>{
      part('box',roof,.39,1,0,.78,1.65,.09);
      part('orb',gold,.63,.92,.08,.16,.16,.16);
    });
    put('drum',ink,0,3,1.73,.85,.16,.85,0,PI/2);
    put('drum',gold,0,3,1.83,.57,.1,.57,0,PI/2,0,true);
    put('box',wood,side*1.32,4,-.78,.6,1.85,.61);
    put('box',ink,side*1.32,4.93,-.78,.79,.24,.8);
    chimneys.push([b.x+side*1.32,b.z-.78]);
    const i=locals.length;
    const person=actor(['fox','keeper','cat','pilot','bird','mechanic'][i],
      ['#f77c38','#167b94','#cb425c','#8b55a1','#efb227','#16876e'][i]);
    scene.add(person);
    const shadow=floor(shade.geometry,shade.material,.025);
    locals.push({b,person,shadow,door});
  }
  function tree(put){
    put('drum',wood,0,1.05,0,.65,2.1,.65);
    if(snow||forest&&random()<.63){
      for(let j=0;j<3;j++){
        const w=3.24-j*.74;
        put('cone',leaves[j],0,1.78+j*.97,0,w,2.38,w);
        if(snow)put('cone',0xf3ffff,0,2.12+j*.97,0,w*.85,2.04,w*.85);
      }
    }else{
      const h=2+random()*.8;
      put('stone',leaves[0],0,h,0,3.08,2.53,2.91);
      for(let j=0;j<5;j++){
        const a=j*2.4;
        put('stone',leaves[1+j%2],.76*cos(a),h+.57+random()*.5,.76*sin(a),1.87,1.85,1.73,0,.3,a);
        put('orb',dusk?ivory:0xff7c29,1.38*cos(a),h+.51,1.38*sin(a),.32,.37,.32);
      }
    }
  }
  function landmark(put,n){
    if(n.kind==='item'||n.kind==='secret'){
      const chest=n.kind==='secret';
      put('box',chest?wood:0xea4845,0,.49,0,1.08,.9,.88);
      put('box',chest?ink:0xff7c54,0,.87,0,1.16,.27,.94);
      for(const k of sides)put('box',gold,k*.32,.53,0,.12,.98,.98);
      if(chest)put('box',gold,0,.65,.52,.33,.31,.11);
      else for(const k of sides)put('ring',gold,k*.18,1.12,0,.49,.3,1,k*.51);
    }else if(n.kind==='shrine'){
      put('drum',ink,0,.17,0,1.92,.34,1.92);
      put('drum',ivory,0,.46,0,1.52,.31,1.52);
      put('ring',gold,0,1.46,0,1.94,1.94,2.4);
      put('spark',mint,0,1.46,0,.82,1.41,.84,0,0,0,true);
      put('spark',gold,0,2.51,0,.38,.55,.38);
    }else if(n.kind==='bell'){
      for(const k of sides)put('drum',wood,k*.72,1.05,0,.23,2.1,.23);
      put('box',ink,0,2.11,0,1.99,.23,.49);
      put('orb',gold,0,1.36,0,1,1.33,1);
      put('drum',gold,0,1.05,0,1.19,.25,1.19);
      put('orb',ink,0,.86,0,.32,.32,.32);
    }
  }
  function sign(n){
    const p=canvas(256,80),label=n.kind==='item'&&c.stop.variant!=='memory'?'':placeLabel(c.lang,n.kind,n.label);
    p.font='bold 43px sans-serif';p.textAlign='center';p.textBaseline='middle';
    const width=Math.min(244,p.measureText(label).width+44);
    if(label){
      p.beginPath();p.roundRect(128-width/2,4,width,69,32);
      p.fillStyle='#24203e';p.fill();p.lineWidth=5;p.strokeStyle='#fff5cd';p.stroke();
      p.fillStyle='#fff5cd';p.fillText(label,128,40,204);
    }else{
      p.beginPath();p.moveTo(88,16);p.lineTo(168,16);p.lineTo(128,70);p.closePath();
      p.fillStyle='#ffda47';p.fill();p.lineWidth=8;p.strokeStyle='#34213d';p.stroke();
    }
    const sprite=new T.Sprite(new T.SpriteMaterial({map:texture(p),depthTest:false,depthWrite:false}));
    scene.add(sprite);sprite.scale.set(2.56,.8,1);sprite.renderOrder=10;
    return sprite;
  }
  function arrow(){
    const p=canvas(96,96);
    p.beginPath();p.moveTo(48,6);p.lineTo(85,80);p.lineTo(48,65);p.lineTo(11,80);p.closePath();
    p.fillStyle='#ffdb49';p.fill();p.lineJoin='round';p.lineWidth=9;p.strokeStyle='#302040';p.stroke();
    const sprite=new T.Sprite(new T.SpriteMaterial({map:texture(p),depthTest:false,depthWrite:false}));
    scene.add(sprite);sprite.scale.set(1.13,1.13,1);sprite.renderOrder=11;
    return sprite;
  }
  function build(s){
    island(s);
    batch(scene,put=>{
      put('drum',snow?0x97aac9:0xba8061,0,-.51,0,63.9,1,63.9);
      for(let j=0;j<175;j++){
        const a=tau*j/175;
        put('stone',snow?0xc7e4f6:0xe6b37d,31.72*cos(a),-.66,31.72*sin(a),1.75,1.24,2.06,0,0,-a);
      }
      for(let j=0;j<430;j++){
        const a=random()*tau,r=5+24*random(),x=cos(a)*r,z=sin(a)*r;
        const tint=pick([ivory,0xff9254,0xffdc5d,0xff6894]);
        for(let i=0;i<3;i++){
          const h=.14+.25*random(),u=x+.18*i,v=z+random()*.41;
          put('cone',leaves[1],u,h/2,v,.15,h,.15,.46-i*.39);
          if(j%3===0)put('stone',tint,u,h,v,.17,.14,.17);
        }
      }
    });
    for(const b of s.blocks){
      const g=group(b.x,b.z);
      batch(g,put=>{
        if(b.kind==='house')cottage(put,b,g);
        else if(b.kind==='tree')tree(put);
        else {
          put('stone',0x686780,0,.43,0,2.42,1.78,2.35);
          put('stone',snow?0xedfcff:0x9d96a0,.18,.84,0,1.87,1.21,1.9);
        }
      });
      blocks.push({b,g});
    }
    for(const n of s.nodes){
      const g=n.kind==='friend'?friend:group(n.x,n.z);
      if(g===friend)g.position.set(n.x,0,n.z);
      else batch(g,put=>landmark(put,n));
      const halo=floor(shapes.ring,new T.MeshBasicMaterial({color:gold}),.045);
      halo.position.set(n.x,.045,n.z);
      sites.push({g,halo,label:sign(n),guide:arrow()});
    }
  }
  const shade=floor(new T.CircleGeometry(.65,32),new T.MeshBasicMaterial({color:ink,transparent:true,opacity:.37,depthWrite:false}),.037);
  const motes=new T.InstancedMesh(shapes.spark,bright,100);
  const smoke=new T.InstancedMesh(shapes.orb,new T.MeshBasicMaterial({color:ivory,transparent:true,opacity:.43,depthWrite:false}),120);
  scene.add(motes,smoke);motes.frustumCulled=smoke.frustumCulled=false;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function village(s,x,z,dt){
    const still=reduced?.matches,t=still?0:s.time;
    for(let i=0;i<locals.length;i++){
      const local=locals[i],{b,person,shadow}=local;
      person.visible=shadow.visible=false;
      if(abs(x-b.x)>16||abs(z-b.z-3)>14)continue;
      const npc=s.locals[i],outside=npc.shelter;
      local.door.rotation.y=still?0:-1.47*npc.door;
      if(outside<=0)continue;
      const u=npc.x,pz=npc.z;
      const scale=.69*Math.min(1,outside*6);
      person.visible=shadow.visible=true;
      person.scale.setScalar(scale);shadow.scale.setScalar(scale);
      person.position.set(u,0,pz);shadow.position.set(u,.025,pz);
      const yaw=s.neighbor===i?Math.atan2(s.x-u,s.z-pz):npc.angle;
      const diff=yaw-person.rotation.y;
      person.rotation.y+=Math.atan2(sin(diff),cos(diff))*(still||!dt?1:1-Math.exp(-14*dt));
      person.userData.speed=still?0:npc.speed;
      person.userData.mood=s.neighbor===i?'listen':'idle';
      animate(person,0,t+i);
    }
  }
  const drops=new T.InstancedMesh(shapes.spark,new T.MeshBasicMaterial({
    color:snow?0xffffff:0xd9f8ff,transparent:true,opacity:.8,depthWrite:false
  }),260);
  scene.add(drops);drops.frustumCulled=false;
  function shower(t,x,z,wet){
    drops.visible=wet>0&&!reduced?.matches;
    if(!drops.visible)return;
    drops.count=Math.ceil(260*wet);
    drops.material.opacity=(snow?.94:.72)*Math.min(1,wet*4);
    tmp.rotation.set(0,0,snow?0:-.29);
    for(let i=0;i<drops.count;i++){
      const f=(i*.373+t*(snow?.29:1.83))%1;
      const u=i*15.287+(snow?.54*sin(3*f+i):-2.38*f),v=i*11.917;
      tmp.position.set(u+Math.round((x-u)/26)*26,.08+8*(1-f),v+Math.round((z+2-v)/28)*28);
      const size=Math.min(1,f*9,(1-f)*10)*(.82+.07*(i%6));
      if(snow)tmp.scale.setScalar(size*.158);
      else tmp.scale.set(.048*size,.66*size,.048*size);
      tmp.updateMatrix();drops.setMatrixAt(i,tmp.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
    tmp.rotation.set(0,0,0);
  }
  function air(t,x,z){
    let i=0;
    for(const [u,v] of chimneys)for(let k=0;k<4&&i<120;k++){
      const f=(t*.33+k*.25)%1;
      tmp.position.set(u+f*f*1.54,5+f*2.7,v);
      tmp.scale.setScalar(.71*sin(f*PI));tmp.updateMatrix();smoke.setMatrixAt(i++,tmp.matrix);
    }
    smoke.count=i;smoke.instanceMatrix.needsUpdate=true;
    for(i=0;i<100;i++){
      const f=(i*.279+t*.18)%1;
      const u=Math.floor((x-i*13.97+16)/32)*32+i*13.97;
      const v=Math.floor((z-i*19.67+16)/32)*32+i*19.67;
      tmp.position.set(u+.67*sin(i+t),.15+(snow?1-f:f)*6,v);
      tmp.scale.setScalar((snow?.125:.087)*sin(f*PI));tmp.updateMatrix();motes.setMatrixAt(i,tmp.matrix);
      motes.setColorAt(i,color.setHex(snow?0xffffff:dusk?0xffdc55:ivory));
    }
    motes.instanceMatrix.needsUpdate=motes.instanceColor.needsUpdate=true;
  }
  let cx,cz;
  const pos=new T.Vector3();
  return function paint(s,clock,dt,mode){
    if(!sites.length)build(s);
    const t=reduced?.matches?0:clock,cover=mode==='cover';
    const follow=(cx===undefined||!dt||reduced?.matches)?1:1-Math.exp(-11*dt);
    cx=cx===undefined?s.x:cx+(s.x-cx)*follow;
    cz=cz===undefined?s.z:cz+(s.z-cz)*follow;
    const eyeX=cx-(cover?5.15:0),eyeZ=cz-(cover?2.75:.85);
    camera.position.set(eyeX,34.8,eyeZ+26);camera.lookAt(eyeX,.8,eyeZ);camera.updateMatrixWorld();
    water.uniforms.t.value=t;air(t,cx,cz);
    village(s,eyeX,eyeZ,dt);
    const wet=weather(s.time,c);
    shower(s.time,eyeX,eyeZ,wet);
    for(const {l,intensity,tint} of daylight){
      l.intensity=intensity*(1-wet*(l.isDirectionalLight?.39:.08));
      l.color.copy(tint).lerp(clouds,.49*wet);
    }
    hero.position.set(s.x,0,s.z);shade.position.set(s.x,.035,s.z);
    const diff=Math.atan2(s.dx,s.dz)-hero.rotation.y;
    hero.rotation.y+=Math.atan2(sin(diff),cos(diff))*(reduced?.matches?1:1-Math.exp(-21*dt));
    hero.userData.speed=s.moving?1:0;hero.userData.mood=s.near?'listen':'idle';
    friend.rotation.y=Math.atan2(s.x-friend.position.x,s.z-friend.position.z);
    animate(friend,0,t);
    // Garder le pied de l'obstacle visible pendant le passage derrière lui.
    for(const {b,g} of blocks){
      const x=abs(b.x-s.x),z=b.z-s.z;
      g.visible=abs(b.x-eyeX)<16&&abs(b.z-eyeZ)<16;
      const hide=x<b.r+.6&&z>0&&z<b.r+(b.kind==='rock'?1:3.86);
      g.scale.y+=((hide?.17:1)-g.scale.y)*(reduced?.matches||!dt?1:1-Math.exp(-20*dt));
    }
    const bearings=[];
    sites.forEach(({g,halo,label,guide},i)=>{
      const n=s.nodes[i],near=n.id===s.near,target=s.targets.includes(n.id);
      const item=n.kind==='item',gone=item&&n.done;
      g.visible=!gone&&abs(n.x-eyeX)<14&&abs(n.z-eyeZ)<14;
      if(item)g.rotation.y=.23*sin(t*2+i);
      halo.visible=g.visible&&(near||target||n.done);
      halo.scale.setScalar(near?2.54:2.08+.14*sin(t*4+i));
      halo.material.color.setHex(near?0xffffff:n.done?mint:0xffd322);
      pos.set(n.x,(item?1.86:n.kind==='shrine'?3.2:2.67)+.1*sin(t*3+i),n.z).project(camera);
      const inside=abs(pos.x)<.87&&abs(pos.y)<.64;
      const named=n.kind==='bell'||n.kind==='shrine'||(item&&c.stop.variant==='memory');
      label.visible=mode==='play'&&!gone&&inside&&(target||near||named);
      if(label.visible){
        if(n.z>s.z&&abs(n.x-s.x)<1.7&&n.z-s.z<3.2)pos.x+=n.x>=s.x?.15:-.15;
        label.position.copy(pos).unproject(camera);
      }
      // A label can leave the safe area while the character is still fully visible.
      const foot=pos.set(n.x,.1,n.z).project(camera);
      const seen=abs(foot.x)<.91&&abs(foot.y)<.69;
      guide.visible=mode==='play'&&target&&!gone&&!inside&&!seen;
      if(guide.visible){
        const x=(n.x-cx)*.625,z=(cz-n.z)*.794;
        const r=Math.max(abs(x)/.91,abs(z)/.61,.001);
        pos.set(x/r,z/r,0);
        for(let j=0;j<4&&bearings.some(p=>hypot((p.x-pos.x)*1.6,p.y-pos.y)<.22);j++){
          if(abs(pos.x)>.90)pos.y+=z>0?-.23:.23;
          else pos.x+=x>0?-.15:.15;
        }
        bearings.push(pos.clone());
        guide.position.copy(pos).unproject(camera);
        guide.material.rotation=-Math.atan2(x*1.6,z);
        if(named){
          label.visible=true;
          if(abs(pos.x)>.90)pos.x*=.84;
          else pos.y*=.8;
          label.position.copy(pos).unproject(camera);
        }
      }
    });
  };
}
