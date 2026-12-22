import {softBox,softRod,softStone} from './soft.js';
import {animate} from './actor.js';
import {placeLabel} from './game-en.js';
import {weather} from './weather.js';
import {garden} from './escale-garden.js';
import {landmarks} from './escale-props.js';
import {modeller} from './kit.js';
import {growth,beds,join,puffs} from './village-flora.js';
import {painter,density,shadow} from './village-ground.js';
import {cottage} from './village-cottage.js';

export function view({scene,hero,camera,actor,THREE:T,c}){
  const {sin,cos,abs,PI,hypot,min}=Math,tau=2*PI;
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
  const up=new T.Vector3(0,1,0),out=new T.Vector3(),turn=new T.Quaternion(),lean=new T.Euler();
  if(dusk)for(const l of scene.children){
    if(l.isHemisphereLight)l.color.setHex(0xbbb2ff);
    if(l.isDirectionalLight&&l.position.z>0)l.color.setHex(0xffaf84);
  }
  const daylight=scene.children.filter(l=>l.isLight).map(l=>({l,intensity:l.intensity,tint:l.color.clone()}));
  const clouds=new T.Color(0xc3ddff);
  function canvas(w,h){
    const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
    return sheet.getContext('2d',{willReadFrequently:true});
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
  function island(s,plot){
    const k=density(),p=document.createElement('canvas').getContext('2d',{alpha:false});
    p.canvas.width=p.canvas.height=64*k;p.fillStyle=sand;p.fillRect(0,0,64*k,64*k);p.translate(32*k,32*k);p.scale(k,k);
    const paint=painter(p,random,pick),{wash,round,trail}=paint;
    const coast=trail([round(0,0,29.35)]);
    for(let i=0;i<130;i++){const a=random()*tau,r=29.4+random()*2.6;wash(r*cos(a),r*sin(a),.8+random()*1.6,.6+random(),pick(['#fffbe070',snow?'#8fb2d650':'#b5793e40']),a)}
    coast.fill([[.5,snow?'#a9c8e288':'#c99a5e55',.3],[.22,snow?'#c4dcf0':'#d9b877',.26],[.06,snow?'#ffffff':dusk?'#7d6592':forest?'#4f8a56':'#7aa94f',.22],[-.12,grass,.22]]);
    p.save();p.beginPath();p.arc(0,0,29.2,0,tau);p.clip();
    for(let i=0;i<230;i++){
      const a=random()*tau,r=29*Math.sqrt(random());
      wash(r*cos(a),r*sin(a),1.6+random()*3.6,1.1+random()*2.2,pick(snow?['#ffffff80','#7fa8d22e','#a9c9e640']:dusk?['#ffcfae38','#4a2c6a30','#d99fc030']:['#f6ff9a40','#1f6a5a2c','#fff6b030']),a);
    }
    p.restore();
    plot.soil(p,paint);
    for(const b of s.blocks){
      const {x,z,r}=b;
      // One soft shadow leaning away from the sun, darker at the foot.
      wash(x+r*.45,z-r*.5,r*2,r*1.5,'#13234e9a',-.67);wash(x,z,r*1.45,r*1.2,'#1b1c4890');
    }
    for(const n of s.nodes)if(n.kind!=='item')wash(n.x,n.z,1.15,.85,'#31203c80');
    const map=texture(p);map.anisotropy=8;
    floor(new T.CircleGeometry(32,128),new T.MeshBasicMaterial({map}),0);
  }
  const shapes={
    box:softBox(T),stone:softStone(T,new T.DodecahedronGeometry(.5),7,11),pebble:softStone(T,new T.DodecahedronGeometry(.5),7,6),orb:new T.SphereGeometry(.5,12,8),
    drum:softRod(T,.5,.5,1,16),
    ring:new T.TorusGeometry(.47,.03,10,40),spark:new T.OctahedronGeometry(.5)
  };
  const matte=new T.MeshLambertMaterial(),bright=new T.MeshBasicMaterial();
  const leafy=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),flat=new T.MeshBasicMaterial({vertexColors:true});
  const model=modeller(T),plants=beds(T,scene,leafy),makeMark=landmarks({T,model,snow,mint});
  const veiled=new T.MeshBasicMaterial({colorWrite:false,transparent:true,side:T.DoubleSide});
  const piece=(parent,{solid,glow,roof})=>{for(const [geo,mat] of [[solid,leafy],[roof,leafy],[glow,flat]])if(geo)parent.add(new T.Mesh(geo,mat))};
  // Whatever hides the player turns to glass: depth first, then one even veil.
  function veil(g){
    const parts=[],glass=new Map();
    g.traverse(m=>{if(m.isMesh)parts.push(m)});
    for(const m of parts){
      if(!glass.has(m.material))glass.set(m.material,Object.assign(m.material.clone(),{transparent:true}));
      const d=new T.Mesh(m.geometry,veiled);d.visible=false;d.renderOrder=1;m.userData={full:m.material,glass:glass.get(m.material),d};m.add(d);
    }
    let seen=1;
    return (goal,ease)=>{
      seen+=(goal-seen)*ease;if(seen>.985)seen=goal===1?1:seen;
      for(const m of parts){const {full,glass:v,d}=m.userData;m.material=seen<1?v:full;v.opacity=seen;m.renderOrder=seen<1?2:0;d.visible=seen<1}
    };
  }
  // Un lot par forme. Les éléments animés restent dans leurs propres petits groupes.
  function batch(parent,build){
    const bins={};
    function put(shape,col,x,y,z,w,h,d,rz=0,rx=0,ry=0,glow=false){
      tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
      if(shape==='stone'&&Math.max(w,h,d)<.8)shape='pebble';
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
  const rgb=c=>{color.setHex(c);return [color.r,color.g,color.b]};
  function home(b,g){
    const roof=pick(roofs),side=pick(sides),i=locals.length;
    const house=cottage(T,model,{W:3.86,D:3.4,H:2.64,r:random,wall:pick([ivory,0xffd69a,0xffe6c6]),wood:0x8c4c33,snow,roof:rgb(roof),
      base:snow?[0x8e9db5,0xa7b4c8,0x7d8ca6]:[0xb39a86,0xc9b29a,0x9c8474],greens:leaves,petals:plot.petals,win:[1.16,1.56,.9,1.14],box:roof,
      stack:[side*1.32,-.78],stackTop:5.02,stackW:.56,door:'open',stepW:1.5,rows:6,cols:8,eye:.52});
    piece(g,house);
    piece(g,model(k=>{
      k.box(ink,[0,1.02,1.7],[.86,1.76,.1],undefined,{cut:.02}).box(0xffc062,[0,.98,1.755],[.5,1.2,.01],undefined,{cut:0,glow:1});
      for(const q of sides)k.box(0xa8623c,[q*.49,1.04,1.78],[.15,1.9,.2],undefined,{cut:.035});
      k.box(0xa8623c,[0,2,1.79],[1.2,.17,.24],undefined,{cut:.04}).box(roof,[0,2.15,1.93],[1.36,.09,.5],[.42,0,0],{cut:.03});
      if(snow)k.ball(0xf6fbff,[0,2.2,1.92],[1.38,.16,.5],[.42,0,0]);
      for(const q of sides)k.box(0x8c4c33,[q*.5,1.98,1.94],[.07,.3,.07],[.6,0,0],{cut:.02});
    }));
    piece(g,plot.yard(i));
    // The leaf swings on its left hinge.
    const door=new T.Group();door.position.set(-.41,.16,1.83);g.add(door);
    piece(door,model(k=>{
      for(let q=0;q<5;q++)k.box(q%2?roof:color.setHex(roof).multiplyScalar(.86).getHex(),[.082+q*.164,.86,0],[.16,1.68,.08],undefined,{cut:.018});
      for(const y of [.3,1.05])k.box(0x33283c,[.3,y,.05],[.58,.07,.03],undefined,{cut:.012});
      k.ring(0xa8623c,[.41,1.36,.045],[.17,.04],undefined,{seg:18}).rod(0xffd46e,[.41,1.36,.04],[.15,.03],[PI/2,0,0],{glow:1}).ball(gold,[.68,.78,.09],.12);
    }));
    chimneys.push([b.x+house.stack[0],house.stack[1],b.z+house.stack[2]]);
    const person=actor(['fox','keeper','cat','pilot','bird','mechanic'][i],
      ['#f77c38','#167b94','#cb425c','#8b55a1','#efb227','#16876e'][i]);
    scene.add(person);
    const shadow=dim(.42);
    locals.push({b,person,shadow,door});
  }
  // A few grown crowns, shared by every tree of the island.
  const woods=[];
  function tree(g){
    const needle=snow||forest&&random()<.63,q=(needle?0:3)+Math.floor(random()*3);
    if(!woods[q]){
      const b=growth(T),tone=leaves.map(rgb);
      if(needle)b.fir({colors:snow?[0x1f4a63,0x2b6076,0x3a7d8a]:leaves,snow:snow&&0xf3faff,r:random,tiers:6,wide:1.62+.08*(q%3),height:3.3+.25*(q%3)});
      else{
        const h=2.25+.16*(q%3),lumps=[[0,h+.1,0,1.34,1.02,1.26],[.86,h+.2,.3,1.02,.88,.96],[-.88,h+.3,.24,1.04,.9,.98],[.05,h-.12,.8,1,.8,.86],[-.1,h+1.02,-.1,1,.84,.94],[.2,h+.6,-.8,.96,.8,.86]];
        b.crown(lumps,{colors:[tone[0].map(v=>v*.8),tone[0],tone[1],tone[2],tone[2].map(v=>min(1,v*1.18+.05))],size:.58,count:400,r:random,wide:.66,lift:.26});
        for(let j=0;j<8;j++){const a=j*2.4+q,[x,y,z,u,v,w]=lumps[j%6];b.fruit([x+cos(a)*u*1.02,y+(.3+.4*sin(j*5))*v*.6-.1,z+abs(sin(a))*w*1.06+.05],.34,dusk?0xffb347:0xff7c29)}
      }
      const trunk=model(k=>{
        k.tube(wood,[0,0,0],[[0,-.1,0],[.05,.7,.02],[-.04,1.4,0],[0,2.1,0]],needle?.2:.25,undefined,{seg:10,long:9});
        for(let j=0;j<5;j++){const a=j*tau/5+.4;k.tube(wood,[0,0,0],[[cos(a)*.1,.5,sin(a)*.1],[cos(a)*.28,.15,sin(a)*.28],[cos(a)*.56,-.05,sin(a)*.5]],.09,undefined,{seg:7,long:5})}
        if(snow)k.ball(0xf6fbff,[0,.02,0],[1.7,.2,1.5]);
      });
      woods[q]=join(T,trunk.solid,b.geo());
    }
    const m=new T.Mesh(woods[q],leafy);m.rotation.y=(random()-.5)*.7;m.scale.setScalar(.95+random()*.12);g.add(m);
  }
  const stones=[];
  function rock(g){
    const q=Math.floor(random()*3);
    if(!stones[q]){
      const b=growth(T),tone=snow?0x8896b4:dusk?0x85749a:0x97928f,top=snow?0xf6fbff:dusk?0xb07a9a:0x7fae58,o={from:snow?.62:.88};
      b.boulder([0,.62,-.05],[2.3,1.8,2.05],tone,top,q*2+1,34,o).boulder([.82,.3,.72],[1.1,.8,.95],tone,top,q+4,24,o).boulder([-.92,.26,.62],[.9,.7,.8],tone,top,q+7,22,o).boulder([-.3,.12,1.1],[.42,.32,.36],tone,null,q+2,14).boulder([1.35,.1,.3],[.34,.26,.3],tone,null,q+5,14);
      for(let j=0;j<7;j++){const a=j*.52+.1;b.tuft([1.35*cos(a),0,.25+1.1*sin(a)],.9,snow?[0x4f8096,0xdcecf6]:[leaves[1],leaves[2]],random,6)}
      stones[q]=b.geo();
    }
    const m=new T.Mesh(stones[q],leafy);m.rotation.y=(random()-.5)*.6;g.add(m);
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
  let plot;
  function build(s){
    plot=garden({T,scene,s,random,pick,biome,trail,leaves,plants,model,leafy,flat});
    island(s,plot);plot.light();
    batch(scene,put=>{
      plot.plant(put);
      put('drum',snow?0x97aac9:0xba8061,0,-.51,0,63.9,1,63.9);
      for(let j=0;j<175;j++){
        const a=tau*j/175;
        put('stone',snow?0xc7e4f6:0xe6b37d,31.72*cos(a),-.66,31.72*sin(a),1.75,1.24,2.06,0,0,-a);
      }
    });
    for(const b of s.blocks){
      const g=group(b.x,b.z);
      if(b.kind==='house')home(b,g);else if(b.kind==='tree')tree(g);else rock(g);
      blocks.push({b,g,veil:veil(g)});
    }
    plants.flush();
    for(const n of s.nodes){
      const g=n.kind==='friend'?friend:group(n.x,n.z);
      if(g===friend)g.position.set(n.x,0,n.z);
      else piece(g,makeMark(n));
      const halo=floor(shapes.ring,new T.MeshBasicMaterial({color:gold}),.045);
      halo.position.set(n.x,.045,n.z);
      sites.push({g,halo,label:sign(n),guide:arrow()});
    }
  }
  function dim(k,y=.03){const m=shadow(T,0x1e2048,k);m.position.y=y;m.scale.set(.82,.66,1);scene.add(m);return m}
  const shade=dim(.55,.037);
  const motes=new T.InstancedMesh(shapes.spark,bright,100);
  const smoke=puffs(T,scene,90,dusk?{shade:0x8f78a8,light:0xffdcc8}:{shade:0xa9b4c0,light:0xffffff});
  scene.add(motes);motes.frustumCulled=false;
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
      person.scale.setScalar(scale);shadow.scale.set(.86*scale,.68*scale,1);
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
    smoke.reset();
    for(const [u,y,v] of chimneys)if(abs(u-x)<17&&abs(v-z)<19)for(let k=0;k<6;k++){
      const f=(t*.24+k/6+u*.1)%1,w=.5+1.2*f;
      smoke.put(u+f*f*1.7+.1*sin(k*2+f*6),y+f*2.8,v,w,w,.75*Math.min(1,f*7)*(1-f)**1.2,k);
    }
    smoke.flush();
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
    for(const {b,g,veil} of blocks){
      const x=abs(b.x-s.x),z=b.z-s.z;
      g.visible=abs(b.x-eyeX)<16&&abs(b.z-eyeZ)<16;
      const hide=x<b.r+.6&&z>0&&z<b.r+(b.kind==='rock'?1:3.86);
      veil(hide?.24:1,reduced?.matches||!dt?1:1-Math.exp(-14*dt));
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
