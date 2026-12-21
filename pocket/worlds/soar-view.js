import {create,ferry,drift} from './soar.js';

export function view({scene,hero,THREE:T,c}){
  // The pilot is seated inside the aircraft, in the same coordinate system as the wings.
  const {sin,cos,PI}=Math,cam=new T.PerspectiveCamera(55,1.6,.18,780);
  scene.fog=new T.FogExp2(0xffefd2,.0038);
  let seed=c.seed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const group=(parent=scene,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  const shapes={
    b:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(.5),
    egg:new T.SphereGeometry(.5,16,10),tower:new T.CylinderGeometry(.39,.5,1,10),
    pine:new T.ConeGeometry(.5,1,8),disc:new T.CylinderGeometry(.5,.5,1,16)
  };
  const bone=0xffefca,red=0xc9442e,gold=0xffb21c,blue=0x203653,wood=0xad5739,
    rock=0xb36a48,sand=0xffbc75,grass=0x8db93e,leaf=0x127360,white=0xfffdf0;
  // Lots indépendants par îlot pour que le frustum écarte les zones dépassées.
  const mat=new T.MeshLambertMaterial(),tmp=new T.Object3D(),tint=new T.Color();
  function batch(g,build){
    const sets={};
    function put(shape,col,x,y,z,w,h,d,rz=0,rx=0,ry=0){
      tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);
      tmp.updateMatrix();(sets[shape]??=[]).push([tmp.matrix.clone(),col]);
    }
    build(put);
    for(const [name,items] of Object.entries(sets)){
      const mesh=new T.InstancedMesh(shapes[name],mat,items.length);
      items.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.set(col))});
      g.add(mesh);
    }
    return g;
  }
  const clock={value:0};
  // Empreintes du relief à un mètre par texel. Une lecture par fragment,
  // quelle que soit la distance de visibilité ou le nombre d'îles.
  const mask=new Uint8Array(256*2048);
  const relief=new T.DataTexture(mask,256,2048,T.RedFormat);
  relief.magFilter=relief.minFilter=T.LinearFilter;
  relief.needsUpdate=true;
  function shade(x,d,w,h,strength){
    x+=128;
    for(let i=Math.max(0,Math.floor(d-h));i<Math.min(2048,d+h);i++){
      for(let j=Math.max(0,Math.floor(x-w));j<Math.min(256,x+w);j++){
        const q=Math.max(0,Math.min(1,(1-((j-x)/w)**2-((i-d)/h)**2)*1.75));
        const k=i*256+j;
        mask[k]=Math.max(mask[k],255*strength*q*q*(3-2*q));
      }
    }
  }
  const origin=new T.Vector3(),basis=new T.Vector4(),heightAxis=new T.Vector2();
  function panorama(geo,fragmentShader,uniforms={},declarations=''){
    const m=new T.ShaderMaterial({uniforms:{t:clock,...uniforms},side:T.DoubleSide,
      vertexShader:`varying vec3 v;
        void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`varying vec3 v; uniform float t;
      ${declarations}
      void main(){vec3 r=v-cameraPosition;vec3 n=normalize(r);vec3 haze=vec3(1.,.86,.64);
      ${fragmentShader}
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`});
    const mesh=new T.Mesh(geo,m);scene.add(mesh);return mesh;
  }
  const sky=panorama(new T.SphereGeometry(720,40,22),`
    float h=max(n.y,0.);
    vec3 col=mix(haze,vec3(.12,.67,.95),smoothstep(.0,.22,h));
    col=mix(col,vec3(.012,.19,.68),smoothstep(.18,.68,h));
    float l=distance(n,normalize(vec3(-.46,.24,-1.)));
    col+=vec3(1.,.65,.27)*exp(-l*10.)+vec3(1.,.95,.7)*(1.-smoothstep(.056,.06,l));
  `);
  const sea=panorama(new T.PlaneGeometry(1340,1340),`
    vec2 p=v.xz;
    float a=sin(.22*p.x+.17*p.y+t*.5)+sin(.29*p.y-.05*p.x-t*.63);
    float b=sin(p.y*3.+t+a)+sin(p.x*.87+p.y*2.-t*.8)+sin(p.x*.3-p.y*4.+a);
    vec3 col=mix(vec3(.006,.21,.45),vec3(.02,.74,.66),min(1.,-n.y*.94+.21+.1*a));
    float glint=exp(-abs(n.x+.42)*9.);
    col+=vec3(.98,.85,.58)*(glint*(.17+smoothstep(.8,2.4,b))+.7*smoothstep(2.58,2.82,b));
    vec2 uv=vec2(p.x+128.,-p.y)/vec2(256.,2048.);
    float coast=texture2D(terrain,uv).r*(1.-smoothstep(115.,128.,abs(p.x)));
    col*=mix(vec3(1.),vec3(.23,.44,.67),coast);
    vec2 delta=p-plane.xz;
    if(dot(delta,delta)<100. && plane.y<29.){
      vec2 q=mat2(invBasis.xy,invBasis.zw)*(delta+vec2(a,b)*.025);
      float fuselage=capsule(q,vec2(0.,1.95),.79);
      float wings=capsule(q-vec2(0.,-.53)-upAxis*.3,vec2(4.66,0.),.86);
      float tail=capsule(q-vec2(0.,2.23)-upAxis*.19,vec2(1.38,0.),.61);
      vec2 f=q+upAxis*1.14;
      float floats=capsule(vec2(abs(f.x)-1.14,f.y),vec2(0.,2.04),.34);
      float dist=min(min(fuselage,wings),min(tail,floats));
      float blur=.083+.054*plane.y;
      float shade=(1.-smoothstep(-blur,blur,dist))*(1.-smoothstep(1.,29.,plane.y));
      col*=mix(vec3(1.),vec3(.21,.36,.51),shade*(1.-coast*.77));
    }
    col=mix(col,haze,1.-exp(-.00001444*dot(r,r)));
  `,{terrain:{value:relief},plane:{value:origin},invBasis:{value:basis},upAxis:{value:heightAxis}},`
    uniform sampler2D terrain;
    uniform vec3 plane;
    uniform vec4 invBasis;
    uniform vec2 upAxis;
    float capsule(vec2 p,vec2 axis,float radius){
      return length(p-axis*clamp(dot(p,axis)/dot(axis,axis),-1.,1.))-radius;
    }
  `);
  sea.rotation.x=-PI/2;
  sea.material.addEventListener('dispose',()=>relief.dispose());
  const mills=[],falls=[];
  function tree(p,x,y,z,h){
    p('tower',wood,x,y+h*.24,z,.55,h*.5,.55);
    p('pine',leaf,x,y+h*.68,z,h*.46,h,h*.46);
    p('pine',0x398b45,x,y+h*.87,z,h*.37,h*.78,h*.37);
  }
  function home(p,x,y,z,w){
    p('b',bone,x,y+w*.36,z,w,w*.72,w*.8);
    for(const i of [-1,1]){
      p('b',red,x+i*w*.25,y+w*.88,z,w*.69,.3,w*.95,-i*.58);
      p('b',blue,x+i*w*.27,y+w*.4,z+w*.406,w*.16,w*.24,.12);
    }
    p('b',wood,x,y+w*.23,z+w*.41,w*.21,w*.48,.18);
  }
  function mill(g,x,y,z){
    batch(g,p=>{
      p('tower',bone,x,y+5,z,7,10,7);p('pine',red,x,y+12,z,8,5,8);
      p('b',wood,x,y+1.6,z+3.3,1.6,3,.4);
    });
    mills.push(batch(group(g,x,y+9,z+3.6),p=>{
      for(let j=0;j<4;j++){
        const a=j*PI/2;
        p('b',wood,4*cos(a),4*sin(a),0,8,.35,.32,a);
        p('b',bone,5*cos(a),5*sin(a),.2,6,1.48,.16,a);
        p('b',red,7.8*cos(a),7.8*sin(a),.3,.52,1.5,.15,a);
      }
      p('egg',gold,0,0,.4,1.7,1.7,1.7);
    }));
  }
  function island(side,i,d){
    const h=7+rand()*35,r=14+rand()*12,g=group(scene,side*(49+r+rand()*16),0,-d);
    shade(g.position.x+h*.44,d+h*.52,r*1.58,r*1.64,.85);
    batch(g,p=>{
      p('disc',0x5de4ce,0,.04,0,2.7*r,.12,2.7*r);
      p('disc',white,0,.16,0,2.26*r,.16,2.27*r);
      p('tower',rock,0,h*.48,0,2*r,h*1.04,2*r);
      p('tower',sand,0,h*.83,0,r*1.8,h*.26,r*1.8);
      p('disc',grass,0,h,0,r*1.62,1.5,r*1.62);
      for(let j=0;j<17;j++){
        const a=j*2.4;
        p('stone',j%3?rock:sand,r*.85*cos(a),h*.3,r*.85*sin(a),.55*r,h*(.6+rand()*.65),.5*r,rand()*.3);
        tree(p,r*.58*cos(a),h,r*.58*sin(a),3+rand()*7);
        p('egg',white,r*1.11*cos(a),.25,r*1.11*sin(a),6,1+rand(),4);
      }
      home(p,6,h+.65,4,5);home(p,-3,h+.65,6,4);
      if(i%3===0)for(let j=0;j<7;j++){
        p('b',j%2?0xa9f3fb:white,-side*(r*.87+j*.07),h/2,j-3,1.3,h,1.15,side*.15);
        p('egg',white,-side*r,.9,j-3,9,3+rand()*3,5);
      }
    });
    if(i%3===0)falls.push(batch(group(g,-side*r,0,0),p=>{
      for(let j=0;j<16;j++)p('egg',0xe0ffff,rand()*6-3,rand()*3,rand()*9-4,2,2,2);
    }));
    if(i%2===0)mill(g,-4,h+.65,-3);
  }
  for(const side of [-1,1])for(let i=0;i<24;i++)island(side,i,i*85+(side<0?35:74));
  for(let i=0;i<20;i++){
    batch(group(scene,0,0,-i*110),p=>{
      for(const side of [-1,1]){
        p('stone',0x567781,side*(150+rand()*120),0,0,140,110+rand()*200,115);
        const x=side*(15+rand()*120),y=51+rand()*31;
        for(let j=0;j<8;j++)p('egg',white,x+j*6,y+rand()*6,rand()*8,28,8+rand()*18,21);
      }
      for(let j=0;j<88;j++)p('egg',j%2?0x8adfdc:0xe9fff4,rand()*122-61,.04,rand()*110,.6+rand()*2,.045,.36);
    });
  }
  const gates=create(c).gates.map(([d,x,y])=>{
    const g=group(scene,x,0,-d);
    shade(x+10,d+15,41,13,.83);
    for(const side of [-1,1])shade(x+side*30+7,d+10,25,20,.96);
    batch(g,p=>{
      for(const side of [-1,1]){
        p('tower',rock,side*30,14,0,32,31,16);
        p('disc',white,side*30,.14,0,35,.28,19);
        for(let i=0;i<6;i++){
          p('stone',i%2?sand:rock,side*(21+rand()*5),i*6,0,15,12,16,side*.2);
          tree(p,side*(20+i*3),31,0,6+rand()*6);
        }
        p('b',wood,side*15,y,6,1,9,1);
        p('b',gold,side*13,y,6.2,5,4,.6);
        p('b',white,side*12,y,6.6,1,4,.14);
        p('egg',0x57ddc7,side*26,.06,2,32,.1,25);
      }
      for(let i=-4;i<=4;i++){
        const h=y+16-i*i*.21;
        p('stone',i%2?sand:rock,i*4,h,0,11,11,13,-i*.11);
        p('stone',grass,i*4,h+4,0,11,4,12);
        tree(p,i*4,h+5,0,4+rand()*4);
      }
    });
    mill(g,6,y+21,-1);
    return g;
  });
  shade(8,912,16,24,.75);
  shade(9,1185,21,152,.79);
  const split=batch(group(scene,0,0,-900),p=>{
    p('tower',bone,0,14,0,15,29,14);
    for(const y of [8,20])p('disc',red,0,y,0,15-y*.13,5,15-y*.13);
    p('disc',blue,0,29,0,16,1,16);p('disc',gold,0,32,0,9,6,9);p('pine',red,0,37,0,16,6,16);
    for(const side of [-1,1])for(const j of [-1,1])p('b',side<0?gold:0x42ebdf,side*17,15+3*j,0,10,2,2,-side*j*.74);
  });
  const pass=batch(group(scene,0,0,-1070),p=>{
    for(let i=0;i<18;i++){
      p('stone',rock,-29,2,-i*12,56,28,30);
      p('stone',grass,-29,14,-i*12,54,4,30);
      for(let j=0;j<5;j++)tree(p,-9-rand()*34,14,-i*12,3+rand()*4);
      p('stone',rock,0,14,-i*12,14,47,24);
      p('egg',white,27,25,-i*12,57,20+rand()*3,32);
    }
  });
  const harbor=batch(group(scene,-20,0,-1776),p=>{
    for(const side of [-1,1])for(let j=0;j<11;j++){
      p('tower',j%2?gold:red,side*10,1,17+j*14,2.8,2.6,2.8);
      p('disc',white,side*10,1,17+j*14,2.7,.6,2.7);
    }
    p('b',wood,0,1,-7,65,2,16);
    for(let i=-3;i<=3;i++)home(p,i*9,2,-10,8);
    for(let i=0;i<=24;i++)p('pine',i%2?gold:red,i*2-24,8+.004*(i-12)**2,0,2,3,.42,PI);
  });
  const ship=batch(group(),p=>{
    p('tower',blue,0,1,0,24,3,33);p('disc',red,0,2.4,0,23,1,31);
    p('disc',bone,0,3,0,23,.5,31);p('b',bone,0,5,-8,12,5,7);
    p('b',blue,0,6,-4.4,10,1.8,.2);p('b',red,0,8,-8,14,1,9);
    p('tower',gold,0,10,-8,3,4,3);
    p('disc',gold,0,3.4,3,12,.2,12);p('disc',white,0,3.6,3,8,.2,8);
    for(const j of [-1,1])p('egg',white,j*9,.34,9,4,1,27);
  });
  // Hydravion à deux flotteurs, ailes entoilées et dérive aux couleurs postales.
  const aircraft=batch(group(),p=>{
    const red=parseInt(c.color.slice(1),16);
    p('egg',red,0,0,0,1.66,1.6,5.6);
    p('egg',bone,0,-.22,.14,1.63,1.34,5.45);
    p('egg',blue,0,.69,-.31,1.29,.42,2.04);
    p('egg',wood,0,.92,.19,.93,.91,.47);
    p('egg',0x5facc1,0,.81,-1.03,1.07,.61,.41);
    p('b',bone,0,1.07,-1.04,.95,.065,.09);
    for(const k of [-1,1])p('b',gold,k*.49,.91,-1,.056,.41,.09);
    p('disc',blue,0,.06,-2.16,1.45,.64,1.45,0,PI/2);
    p('egg',gold,0,.06,-2.54,.65,.65,.9);
    p('egg',red,0,.19,2.23,3.98,.24,1.32);
    p('egg',red,0,.64,2.33,.24,1.84,1.48);
    p('b',bone,0,.94,2.54,.26,.23,.96);
    for(const side of [-1,1]){
      const x=side*1.14;
      p('b',red,side*2.52,.23,-.53,4.78,.24,1.76,side*.055);
      p('egg',red,side*4.86,.36,-.53,1.32,.25,1.76);
      p('b',bone,side*3.93,.32,-.53,.61,.255,1.78,side*.055);
      p('b',gold,side*3.42,.29,-.53,.19,.26,1.78,side*.055);
      p('b',wood,side*2.14,-.16,-.51,3.52,.078,.078,side*.27);
      for(const z of [-1,.85])p('b',blue,side*.79,-.67,z,.12,1.53,.12,side*.55);
      p('egg',blue,x,-1.2,0,.68,.53,4.9);
      p('egg',bone,x,-1.1,0,.69,.45,4.95);
      p('egg',red,x,-1.02,-1.87,.48,.36,1.32);
    }
  });
  const prop=batch(group(aircraft,0,.06,-2.63),p=>{
    p('egg',wood,0,0,0,.21,3.12,.12);
    for(const i of [-1,1])p('egg',gold,0,1.4*i,0,.15,.37,.14);
  });
  const parcel=batch(group(),p=>{
    p('egg',gold,0,3.4,0,5,2,5);p('b',red,0,0,0,1.5,1.2,1.1);
    p('b',white,0,0,0,.31,1.24,1.13);
    for(const side of [-1,1])p('b',bone,side*1.1,1.8,0,.07,4,.07,-side*.52);
  });
  const wake=batch(group(),p=>{
    for(const side of [-1,1])for(let i=0;i<18;i++)
      p('egg',white,side*(1.15+.18*i),.12,i*.77,rand()+.41,.4+rand()*.45,2);
  });
  const enamel=mat.clone();
  aircraft.traverse(o=>{if(o.isMesh)o.material=enamel});
  aircraft.add(hero);
  hero.position.set(0,.15,-.34);
  hero.rotation.y=PI;
  hero.scale.setScalar(.88);
  function illuminate(y,z,s){
    // Projection parallèle du repère de l'avion selon la lumière principale.
    aircraft.updateMatrix();
    const m=aircraft.matrix.elements;
    const a=m[0]+.55*m[1],b=m[2]-.77*m[1],u=m[8]+.55*m[9],v=m[10]-.77*m[9];
    const inv=1/Math.max(.15,a*v-b*u);
    origin.set(m[12]+.55*y,y,z-.77*y);
    basis.set(v*inv,-b*inv,-u*inv,a*inv);
    const hx=m[4]+.55*m[5],hz=m[6]-.77*m[5];
    heightAxis.set((v*hx-u*hz)*inv,(a*hz-b*hx)*inv);
    let cover=0;
    for(const [d,x,h] of s.gates){
      const gap=h+16-y;
      if(gap>0&&Math.abs(x-s.x)<29)
        cover=Math.max(cover,1-T.MathUtils.smoothstep(Math.abs(s.d-d-.77*gap),3,13));
    }
    enamel.color.setRGB(1-.58*cover,1-.42*cover,1-.19*cover);
  }
  const trails=[-1,1].map(side=>{
    const a=new T.BufferAttribute(new Float32Array(24*3),3);
    const line=new T.Line(new T.BufferGeometry().setAttribute('position',a),
      new T.LineBasicMaterial({transparent:true,opacity:.76,color:0xfff9dd}));
    line.frustumCulled=false;scene.add(line);return {a,side,line};
  });
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  return (s,t,dt,mode)=>{
    const cover=mode==='cover',z=cover?-269:-s.d,bank=cover?(reduced?.matches?0:.085*sin(t)):s.roll;
    const y=(cover?12:s.y)+(cover&&!reduced?.matches?.18*sin(t*1.4):0),x=s.x;
    hero.rotation.y=PI+(cover?.44:0);
    clock.value=t;
    aircraft.position.set(x,y,z);
    aircraft.rotation.set(s.vy*.023,-s.vx*.02,-bank,'YXZ');
    prop.rotation.z=t*47;
    illuminate(y,z,s);
    wake.position.set(x,0,z);wake.visible=y<2.1;wake.scale.x=1+.1*sin(t*12);
    for(const {a,side,line} of trails){
      line.visible=!cover&&!reduced?.matches&&s.speed>18;
      for(let j=23;j>0;j--)a.copyAt(j,a,j-1);
      const tip=new T.Vector3(side*5.35,.35,-.4).applyQuaternion(aircraft.quaternion).add(aircraft.position);
      a.setXYZ(0,tip.x,tip.y,tip.z);
      if(!s.time||Math.abs(a.getZ(1)-tip.z)>5)for(let j=1;j<24;j++)a.copyAt(j,a,0);
      a.needsUpdate=true;
    }
    mills.forEach((g,i)=>g.rotation.z=t*(.51+i*.012));
    falls.forEach((g,i)=>g.position.y=.6*sin(8*t+i));
    gates.forEach((g,i)=>g.visible=cover||i>=s.index);
    split.visible=s.d<906;
    pass.visible=s.d<1296;
    harbor.visible=s.route!==1;ship.visible=s.route===1;
    ship.position.set(ferry(s),.17*sin(t*2),-1670);ship.rotation.z=.023*sin(t*2);
    parcel.visible=!!s.drop;
    if(cover){
      cam.position.set(x-10.2,y+2.6,z-11.4);
      cam.lookAt(x+3.86,y+.42,z-2.84);
    }else if(s.drop){
      const f=Math.min(1,s.drop/95);
      parcel.position.set(s.dx+(ferry(s)-s.dx)*f,s.dy+(4.2-s.dy)*f,-s.dz+(s.dz-1667)*f);
      cam.position.set(ferry(s)+19,15,-1645);cam.lookAt(parcel.position.x,parcel.position.y*.66+3,parcel.position.z);
    }else{
      const swing=reduced?.matches?0:bank;
      cam.position.set(x-swing*2,y+4.4,z+12);
      cam.lookAt(x+swing*5,y-3+s.vy*.24,z-36);
      cam.rotateZ(-swing*.089);
    }
    cam.fov=cover?51:52+(s.speed-22)*.28;cam.updateProjectionMatrix();
    sky.position.copy(cam.position);sea.position.z=z;
    return {camera:cam};
  };
}
