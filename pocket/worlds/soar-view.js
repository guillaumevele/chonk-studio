import {softBox,softRod,softSkirt,softStone,softHill} from './soft.js';
import {airframe} from './airframe.js';
import {trace,lead,total} from './aerobatics.js';
import {create,ferry,drift} from './soar.js';
import {soarCave} from './soar-cave.js';
import {weathered,cliff,crag,turf,cloud,cascade,cascadeMaterial,cottage,windmill,vane,lighthouse,buoy,quayside,ridge,level,range} from './soar-land.js';
import {caveLens} from './soar-secret.js';

export function view({scene,hero,THREE:T,c}){
  // The pilot is seated inside the aircraft, in the same coordinate system as the wings.
  const {sin,cos,PI}=Math,cam=new T.PerspectiveCamera(55,1.6,.18,780);
  scene.fog=new T.FogExp2(0xffefd2,.0038);
  let seed=c.seed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const group=(parent=scene,x=0,y=0,z=0)=>{
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  };
  const bone=0xffefca,red=0xc9442e,gold=0xffb21c,blue=0x203653,wood=0xad5739,
    rock=0xb36a48,sand=0xffbc75,grass=0x8db93e,leaf=0x127360,white=0xfffdf0;
  const shapes={
    b:softBox(T),stone:softStone(T,new T.DodecahedronGeometry(.5),5,18),
    egg:new T.SphereGeometry(.5,20,13),puff:cloud(T,4),shell:new T.SphereGeometry(.5,36,24),
    tower:softRod(T,.39,.5,1,28),trunk:softRod(T,.39,.5,1,8),rod:softRod(T,.5,.5,1,12),
    pine:new T.ConeGeometry(.5,1,24),skirt:softSkirt(T,.5,1,7),disc:softRod(T,.5,.5,1,32),
    cliffA:cliff(T,1.3),cliffB:cliff(T,4.1,17),cliffC:cliff(T,7.7,13),pier:cliff(T,2.6,19),
    cragA:crag(T,2),cragB:crag(T,5.3),cragC:crag(T,8.6),ledge:crag(T,3.4,.06),turf:turf(T,1.7),lawn:turf(T,4.9,64),
    cloudA:cloud(T,1),cloudB:cloud(T,2),cloudC:cloud(T,3),hill:softHill(T,32),rangeA:range(T,1),rangeB:range(T,2.6),rangeC:range(T,4.4),
    cottage:cottage(T),cottageB:cottage(T,0xd9823b),windmill:windmill(T),vane:vane(T),buoyA:buoy(T,red),buoyB:buoy(T,gold)
  };
  // Lots indépendants par îlot pour que le frustum écarte les zones dépassées.
  // Three matters: plain paint, painted ground and stone, and cloud.
  const mat=new T.MeshLambertMaterial(),earth=weathered(new T.MeshLambertMaterial({vertexColors:true}),.34),
    fluff=new T.MeshLambertMaterial({vertexColors:true,emissive:0x1c1a22}),rough=weathered(new T.MeshLambertMaterial(),.34),tmp=new T.Object3D(),tint=new T.Color();
  function batch(g,build){
    const sets={};
    function put(shape,col,x,y,z,w,h,d,rz=0,rx=0,ry=0){
      tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);
      tmp.updateMatrix();(sets[shape]??=[]).push([tmp.matrix.clone(),col]);
    }
    build(put);
    for(const [name,items] of Object.entries(sets)){
      const mesh=new T.InstancedMesh(shapes[name],/^(cloud|puff)/.test(name)?fluff:shapes[name].attributes.color?earth:name==='stone'?rough:mat,items.length);
      items.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,tint.set(col))});
      g.add(mesh);
    }
    return g;
  }
  const clock={value:0},dusk={value:0};
  // Empreintes du relief à un mètre par texel. Une lecture par fragment,
  // quelle que soit la distance de visibilité ou le nombre d'îles.
  // Red stores the cast shadow, green the distance to the foreshore.
  // The channels share the same bilinear lookup, even through a banked turn.
  const mask=new Uint8Array(256*2048*2);
  const relief=new T.DataTexture(mask,256,2048,T.RGFormat);
  relief.magFilter=relief.minFilter=T.LinearFilter;
  relief.needsUpdate=true;
  function shade(x,d,w,h,strength,shore=false){
    x+=128;
    for(let i=Math.max(0,Math.floor(d-h));i<Math.min(2048,d+h);i++){
      for(let j=Math.max(0,Math.floor(x-w));j<Math.min(256,x+w);j++){
        const q=Math.max(0,Math.min(1,(1-((j-x)/w)**2-((i-d)/h)**2)*(shore?1.41:1.75)));
        const k=2*(i*256+j)+(shore?1:0);
        mask[k]=Math.max(mask[k],255*strength*(shore?q:q*q*(3-2*q)));
      }
    }
  }
  const origin=new T.Vector3(),basis=new T.Vector4(),heightAxis=new T.Vector2();
  function panorama(geo,fragmentShader,uniforms={},declarations=''){
    const m=new T.ShaderMaterial({uniforms:{t:clock,dusk,...uniforms},side:T.DoubleSide,
      vertexShader:`varying vec3 v;
        void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`varying vec3 v; uniform float t,dusk;
      ${declarations}
      void main(){vec3 r=v-cameraPosition;vec3 n=normalize(r);vec3 haze=mix(vec3(1.,.86,.64),vec3(1.,.42,.27),dusk);
      ${fragmentShader}
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      }`});
    const mesh=new T.Mesh(geo,m);scene.add(mesh);return mesh;
  }
  const sky=panorama(new T.SphereGeometry(720,40,22),`
    float h=max(n.y,0.);
    vec3 col=mix(haze,vec3(.095,.58,.94),smoothstep(.0,.24,h));
    col=mix(col,vec3(.012,.19,.68),smoothstep(.18,.68,h));
    vec3 sunward=normalize(vec3(-.46,.24,-1.));float l=distance(n,sunward);
    // Measured on the picture, so the sun stays round near its edges.
    vec3 va=(viewMatrix*vec4(n,0.)).xyz,vb=(viewMatrix*vec4(sunward,0.)).xyz;
    float disc=va.z<-.02&&vb.z<-.02?length(va.xy/va.z-vb.xy/vb.z):9.;
    if(dusk>0.){
      vec3 late=mix(haze,vec3(.36,.1,.36),smoothstep(0.,.2,h));
      late=mix(late,vec3(.018,.026,.15),smoothstep(.1,.5,h));
      vec2 grid=n.xy/.0075,cell=floor(grid);float seed=fract(sin(dot(cell,vec2(12.98,78.23)))*43758.5);
      late+=vec3(.9,.92,1.)*step(.9972,seed)*smoothstep(.46,.1,length(fract(grid)-.5))*1.5*smoothstep(.12,.36,h)*(.55+.45*sin(t*3.+seed*900.));
      col=mix(col,late,dusk);
    }
    col+=vec3(1.,.59,.23)*exp(-l*8.)+vec3(1.,mix(.95,.6,dusk),mix(.7,.3,dusk))*(1.-smoothstep(.064,.068,disc));
  `);
  const sea=panorama(new T.PlaneGeometry(1340,1340),`
    vec2 p=v.xz;
    float a=sin(.22*p.x+.17*p.y+t*.5)+sin(.29*p.y-.05*p.x-t*.63);
    float b=sin(p.y*3.+t+a)+sin(p.x*.87+p.y*2.-t*.8)+sin(p.x*.3-p.y*4.+a);
    vec3 col=mix(vec3(.007,.14,.37),vec3(.008,.66,.65),clamp(-n.y*.85+.22+.075*a,0.,1.));
    // Break the reflected sun into short wavelets. Filter distant highlights
    // before they are narrower than a pixel, especially in the handheld view.
    float swash=sin(.63*p.y-.24*p.x+.48*a+t*.81);
    float detail=1.-smoothstep(.32,1.9,fwidth(p.y)+.4*fwidth(p.x));
    float glint=exp(-abs(n.x+.42+.041*swash)*9.);
    float light=glint*(.14+.09*swash+detail*smoothstep(.72,2.4,b));
    col+=vec3(.98,.85,.58)*(light+.63*detail*smoothstep(2.48,2.84,b));
    vec2 uv=vec2(p.x+128.,-p.y)/vec2(256.,2048.);
    vec2 relief=texture2D(terrain,uv).rg*(1.-smoothstep(115.,128.,abs(p.x)));
    float coast=relief.r;
    float shadow=clamp(coast+coast*(1.-coast)*(.36*swash+.16*a),0.,1.);
    col*=mix(vec3(1.),vec3(.14,.37,.61),shadow);
    col+=vec3(.013,.083,.073)*smoothstep(.42,.98,swash)*(.4+.6*detail);
    // Breakers travel towards the shore. Keep the two narrow crests apart
    // near the camera and blend them to a mint shelf in the distance.
    float shelf=relief.g*(1.+.085*a+.08*swash);
    float crest=sin(14.*shelf-1.6*t+.6*a);
    vec3 lagoon=mix(vec3(.014,.69,.59),vec3(.29,.92,.72),shelf);
    col=mix(col,lagoon,smoothstep(.02,.78,shelf)*(.86-.46*shadow));
    col=mix(col,vec3(.94,1.,.96),smoothstep(.48,.95,crest)*
      smoothstep(.08,.58,shelf)*(.45+.5*detail));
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
    col=mix(col,col*vec3(.42,.3,.56)+vec3(.045,.006,.03),dusk);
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
    p('trunk',wood,x,y+h*.2,z,.5,h*.62,.5);
    p('skirt',leaf,x,y+h*.68,z,h*.46,h,h*.46);
    p('skirt',0x398b45,x,y+h*.87,z,h*.37,h*.78,h*.37);
  }
  function home(p,x,y,z,w){
    const k=Math.abs(Math.round(x*3+z*7+w))%4;
    p(k%2?'cottageB':'cottage',[0xffffff,0xfff1dc,0xffe3d2,0xf4fbff][k],x,y,z,w,w*(k===3?1.08:1),w);
  }
  function mill(g,x,y,z){
    batch(g,p=>p('windmill',white,x,y,z,1,1,1));
    mills.push(batch(group(g,x,y+9,z+4),p=>{
      for(let j=0;j<4;j++){const a=j*PI/2;p('vane',white,0,0,.06*(j%2),1,1,1,a)}
      p('disc',gold,0,0,.42,1.3,.5,1.3,0,PI/2);p('egg',gold,0,0,.7,.8,.8,.7);
    }));
  }
  const homes=[],brook=cascade(T),torrent=cascadeMaterial(T,{t:clock,dusk});
  function island(side,i,d){
    const h=6+rand()*27,r=14+rand()*12,g=group(scene,side*(49+r+rand()*16),0,-d);
    shade(g.position.x+h*.44,d+h*.52,r*1.58,r*1.64,.85);
    shade(g.position.x,d,r*1.56,r*1.56,1,true);
    batch(g,p=>{
      p(['cliffA','cliffB','cliffC'][(i+(side>0?1:0))%3],white,0,h*.5-.6,0,1.98*r,h+1.2,1.98*r,0,0,i*1.7);
      // The turf is one skin that rolls over the sandstone.
      p('lawn',grass,0,h-.55,0,r*1.94,2.6,r*1.94,0,0,i);
      const spring=i%3===0,cleft=a=>spring&&-side*cos(a)>.86;
      // Narrow ledges with a broken grass line, distinct from the navigable arches.
      for(let j=0;j<12;j++){
        const a=j*2.4+i,level=h*(.34+.3*(.5+.5*cos(j*2.3+i)));
        const x=r*.88*cos(a),z=r*.88*sin(a);
        if(cleft(a))continue;
        p('ledge',j%3===0?0xc47050:0xd98657,x,level*.5-.9,z,r*.47,level+2,r*.47,0,0,j);
        p('turf',j%2?0x79ad3e:0x9ab646,x,level+.05,z,r*.485,2.1,r*.485,0,0,j*1.3);
        if(j%3===0)tree(p,x,level+.6,z,4.2);
      }
      for(let j=0;j<17;j++){
        const a=j*2.4,k=['cragA','cragB','cragC'][j%3],open=!cleft(a);
        const tall=h*(.6+rand()*.65),lean=rand()*.3;
        if(open){const pale=j%3===0,R=r*(pale?.9:.83),w=r*(pale?.38:.56);p(k,pale?sand:0xb96c49,R*cos(a),h*.3,R*sin(a),w,tall,w,lean*(pale?0:.4),0,j)}
        tree(p,r*.58*cos(a),h+.5,r*.58*sin(a),3+rand()*7);
        p('stone',j%3?sand:rock,r*1.07*cos(a),.25,r*1.07*sin(a),6,1+rand()*2,4,0,0,-a+PI/2);
      }
      for(const [x,z,w] of [[6,4,5],[-3,6,4]]){home(p,x,h+.65,z,w);homes.push([g.position.x+x,h+.65,z-d,w])}
      if(spring)for(let j=0;j<7;j++)p('puff',white,-side*r*1.03,.35,(j-3)*1.05,3.6,1.1+rand()*.9,3.4,0,0,j*1.9);
    });
    if(i%3===0){
      const fall=new T.Mesh(brook,torrent);fall.position.set(-side*r*.93,h*.5+.1,0);fall.rotation.y=-side*PI/2;fall.scale.set(7.4,h+1.4,r*.13+1);g.add(fall);
      falls.push(batch(group(g,-side*r*1.05,0,0),p=>{
        for(let j=0;j<16;j++)p('egg',0xf4ffff,(rand()*6-3)*.4,rand()*1.6,rand()*9-4,.7+.05*j,.6+.04*j,.7+.05*j);
      }));
    }
    if(i%2===0)mill(g,-4,h+.65,-3);
  }
  for(const side of [-1,1])for(let i=0;i<24;i++)island(side,i,i*85+(side<0?35:74));
  for(let i=0;i<20;i++){
    batch(group(scene,0,0,-i*110),p=>{
      for(const side of [-1,1]){
        const far=side*(182+rand()*120),high=36+rand()*96;
        p(['rangeA','rangeB','rangeC'][(i+(side>0?1:0))%3],0x6f9fb2,far,high*.33,0,190,high*.86,130,0,0,i*2.3+side);
        p('hill',0x6bb8c0,far*.86,high*.05,48,112,high*.62,98,0,0,i*2.1);
        const x=side*(15+rand()*120),y=51+rand()*31;
        // Eight draws of the seed still shape each cloud, now a single skin.
        let lift=0,deep=0,full=0;for(let j=0;j<8;j++){lift+=rand()*6;deep+=rand()*8;full+=8+rand()*18}
        p(['cloudA','cloudB','cloudC'][(i+(side>0?1:0))%3],white,x+21,y+lift/8,deep/8,76,full/8*2.5,54,0,0,.5*sin(i*2.7));
        p('cloudB',white,x+21-side*26,y-7+lift/8,deep/8+16,38,full/8*1.3,30,0,0,2+i);
      }
      // The shader supplies the glints. Preserve the island and gate seed
      // sequence from older cartridges without 88 flattened spheres per tile.
      for(let j=0;j<88*3;j++)rand();
    });
  }
  const gates=create(c).gates.map(([d,x,y])=>{
    const g=group(scene,x,0,-d);
    shade(x+10,d+15,41,13,.83);
    for(const side of [-1,1]){
      shade(x+side*30+7,d+10,25,20,.96);
      shade(x+side*30,d,23,14,1,true);
    }
    batch(g,p=>{
      for(const side of [-1,1]){
        p('pier',0xf0d2c4,side*30,13.5,0,31,32,17,0,0,side);
        p('lawn',0x7fae3c,side*30,29.2,0,31,2.6,17.4,0,0,side*2);
        // Cut the straight basalt piers into warm strata and grassy shelves.
        // Keep the buttresses outside the opening and reuse the stone batch.
        for(let j=0;j<5;j++){
          const x=side*(24+4.4*j),h=15+11*(.5+.5*cos(j*2.7+d));
          p('stone',0x8a4a3a,x,.4,6.4,8.5,3.4,8,0,0,j);
          p('ledge',j%2?0xb96c49:0xd0835a,x,h*.5-1,5,7,h+2,8.6,0,0,j*1.1+d);
          p('turf',j%2?0x79ad3e:grass,x,h+.2,5,7.3,2.4,8.9,0,0,j*1.7);
        }
        for(let i=0;i<6;i++){
          const x=side*(21+rand()*5);
          p(['cragA','cragB','cragC'][i%3],i%2?0xf0b274:0xb96c49,x,i<5?i*6:26.4,0,i<5?15:12,i<5?13:9,16,side*.12,0,i*1.4);
          tree(p,side*(20+i*3),30.2,0,6+rand()*6);
        }
        if(side)p('turf',grass,side*23.5,31,0,13.5,3,15.6);
        // The two yellow markers point into the opening.
        p('trunk',wood,side*15,y/2+1.4,7,1.1,y+6.4,1.1);p('egg',gold,side*15,y+4.7,7,1.3,1.3,1.3);
        p('b',blue,side*13,y,7.6,5.5,4.7,.52);
        p('b',gold,side*13,y,7.95,5,4,.26);
        for(const half of [-1,1])p('b',blue,side*13,y+half*.7,8.2,2.3,.77,.24,side*half*.72);
      }
      for(let i=-4;i<=4;i++){
        const h=y+16-i*i*.21;
        p('stone',i%2?0xf2b574:0xb96c49,i*4,h,0,11,11,13,-i*.11);
        p('turf',i%2?0x79ad3e:grass,i*4,h+4.3,0,9.6,3.8,13.6,-i*.09,0,i*2.2);
        tree(p,i*4,h+5,0,4+rand()*4);
      }
    });
    mill(g,6,y+21,-1);
    return g;
  });
  shade(8,912,16,24,.75);
  shade(0,900,13,13,1,true);
  shade(9,1185,21,152,.79);
  const solid=(parent,geo)=>{const m=new T.Mesh(geo,earth);parent.add(m);return parent};
  const split=solid(group(scene,0,0,-900),lighthouse(T));
  const pass=solid(batch(group(scene,0,0,-1070),p=>{
    for(let i=0;i<18;i++){
      for(let j=0;j<5;j++){const x=-9-rand()*34,z=-i*12+3*sin(j*5+i);tree(p,x,level(x,z)-.15,z,3+rand()*4)}
      p('cloudC',white,31,23,-i*12,60,(20+rand()*3)*1.5,46,0,0,.3*sin(i*2));
    }
  }),ridge(T,15,-222));
  const harbor=batch(group(scene,-20,0,-1776),p=>{
    for(const side of [-1,1])for(let j=0;j<11;j++){
      p(j%2?'buoyB':'buoyA',white,side*10,.1,17+j*14,.95,.95,.95,.04*sin(j*3+side),.05*cos(j*5));
    }
    for(let i=-3;i<=3;i++)home(p,i*9,1.9,-10+.7*sin(i*2),7.2+.5*cos(i*3));
  });
  solid(harbor,quayside(T));
  const ship=batch(group(),p=>{
    p('tower',blue,0,1,0,24,3,33);p('disc',red,0,2.4,0,23,1,31);
    p('disc',bone,0,3,0,23,.5,31);p('b',bone,0,5,-8,12,5,7);
    p('b',blue,0,6,-4.4,10,1.8,.2);p('b',red,0,8,-8,14,1,9);
    p('tower',gold,0,10,-8,3,4,3);
    p('disc',gold,0,3.4,3,12,.2,12);p('disc',white,0,3.6,3,8,.2,8);
    for(const j of [-1,1])p('egg',white,j*9,.34,9,4,1,27);
  });
  // Hydravion à deux flotteurs, ailes entoilées et dérive aux couleurs postales.
  const {aircraft,prop,trim}=airframe({batch,group,c,bone,gold,blue,wood,white});
  const parcel=batch(group(),p=>{
    p('egg',gold,0,3.4,0,5,2,5);p('b',red,0,0,0,1.5,1.2,1.1);
    p('b',white,0,0,0,.31,1.24,1.13);
    for(const side of [-1,1])p('b',bone,side*1.1,1.8,0,.07,4,.07,-side*.52);
  });
  // One strip of foam per float. It widens, breaks up and fades behind the plane.
  const wake=group(),foam=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock,dusk,power:{value:0}},
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float clock,dusk,power;
      float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float across=abs(p.x*2.-1.),along=p.y;
        vec2 q=vec2(p.x*5.,along*16.-clock*7.);
        float n=.65*noise(q)+.35*noise(q*2.3+4.);
        float crest=smoothstep(.45,.8,across)*(1.-smoothstep(.86,1.,across+.22*(n-.5)));
        float churn=(1.-smoothstep(.1,.95,across))*smoothstep(.3+.5*along,.62+.36*along,n);
        float a=max(crest*(.95-.35*along),churn)*pow(1.-along,1.25)*smoothstep(0.,.05,along);
        vec3 tone=mix(vec3(.55,.9,.93),vec3(1.),smoothstep(.2,.7,a));
        gl_FragColor=vec4(tone*mix(vec3(1.),vec3(1.,.8,.76),dusk),a*power);
        #include <colorspace_fragment>
      }`
  });
  for(const side of [-1,1]){
    const spine=26,at=[],uv=[],face=[];
    for(let k=0;k<=spine;k++){
      const v=k/spine,x=side*(1.14+3.3*v),half=.3+1.55*v**.8;
      for(const e of [-1,1]){at.push(x+e*half,.13,-.95+15*v);uv.push((e+1)/2,v)}
      if(k)face.push(k*2-2,k*2-1,k*2,k*2,k*2-1,k*2+1);
    }
    const strip=new T.BufferGeometry();
    strip.setAttribute('position',new T.Float32BufferAttribute(at,3));strip.setAttribute('uv',new T.Float32BufferAttribute(uv,2));strip.setIndex(face);
    wake.add(new T.Mesh(strip,foam));
  }
  const enamel=new T.MeshPhongMaterial({specular:0x705349,shininess:30});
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
    const det=a*v-b*u;
    const inv=(det<0?-1:1)/Math.max(.15,Math.abs(det));
    origin.set(m[12]+.55*y,Math.abs(det)<.15?Math.max(y,29-150*Math.abs(det)):y,z-.77*y);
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
    // Vapour thins out behind the tip instead of stopping at a hard end.
    const a=new T.BufferAttribute(new Float32Array(24*3),3),thin=Array.from({length:24},(_,j)=>[1,.98,.87,(1-j/23)**1.7*Math.min(1,.35+j*.3)]).flat();
    const line=new T.Line(new T.BufferGeometry().setAttribute('position',a).setAttribute('color',new T.Float32BufferAttribute(thin,4)),
      new T.LineBasicMaterial({transparent:true,opacity:.6,vertexColors:true,depthWrite:false}));
    line.frustumCulled=false;scene.add(line);return {a,side,line};
  });
  // Rebuild both ribbons from simulation ticks so they follow the physical arc
  // even when a frame is skipped or the game resumes at the top.
  const length=80,profile=[-1,-.38,0,.38,1],stride=profile.length;
  const tipPoint=new T.Vector3(),wingNormal=new T.Vector3();
  const rotation=new T.Euler(0,0,0,'YXZ');
  const ribbons=[-1,1].map(side=>{
    const a=new T.BufferAttribute(new Float32Array(stride*(length+1)*3),3),indices=[],colors=[];
    const glow=new T.Color(side<0?0xffba39:0x84e8ff);
    const core=new T.Color(side<0?0xffedb5:0xfffdf5);
    for(let j=0;j<=length;j++){
      for(let k=0;k<stride;k++){
        const index=j*stride+k,d=Math.abs(profile[k]);
        const shade=core.clone().lerp(glow,d);
        colors.push(shade.r,shade.g,shade.b,0);
        if(j<length&&k<stride-1)indices.push(index,index+1,index+stride,index+stride,index+1,index+stride+1);
      }
    }
    const color=new T.Float32BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage);
    const geometry=new T.BufferGeometry().setAttribute('position',a.setUsage(T.DynamicDrawUsage));
    geometry.setAttribute('color',color);
    geometry.setIndex(indices);
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,
      vertexColors:true,depthWrite:false}));
    mesh.material.forceSinglePass=true;
    scene.add(mesh);mesh.frustumCulled=false;
    return {side,mesh,a,color};
  });
  // The collision test runs at the centre plane of a gate. Its stonework
  // extends 8 metres towards the camera, so an off-course pilot could vanish
  // inside it. Clip only foreground obstacle fragments, never the aircraft.
  const clearance={value:0},shields=new Map();
  function shield(source){
    if(shields.has(source))return shields.get(source);
    const obstacle=source.clone(),paint=source.onBeforeCompile;
    obstacle.onBeforeCompile=shader=>{
      paint.call(source,shader);
      shader.uniforms.pilotClearance=clearance;
      shader.fragmentShader='uniform float pilotClearance;\n'+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif(gl_FragCoord.w * pilotClearance > 1.) discard;'
      );
    };
    obstacle.customProgramCacheKey=()=>'shield'+source.customProgramCacheKey();
    shields.set(source,obstacle);return obstacle;
  }
  for(const g of [...gates,split,pass])g.traverse(m=>{if(m.isMesh)m.material=shield(m.material)});
  const cave=c.rules?.secret==='on'?soarCave(T,scene,{batch,group,tree,shade,homes,seed:c.seed}):null;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  return (s,t,dt,mode)=>{
    const cover=mode==='cover',z=cover?-269:-s.d,bank=cover?(reduced?.matches?0:.085*sin(t)):s.roll;
    const y=(cover?12:s.y)+(cover&&!reduced?.matches?.18*sin(t*1.4):0),x=s.x;
    hero.rotation.y=PI+(cover?.44:0);
    clock.value=t;
    if(cave)dusk.value=cave(s,t,{cover,quiet:!!reduced?.matches});
    aircraft.position.set(x,y,z);
    const loop=!cover&&s.loop;
    const pitch=cover?0:s.pitch||0;
    aircraft.rotation.set(pitch+(cover?0:s.vy*.023),cover?0:-s.vx*.02,-bank,'YXZ');
    trim(s,t,pitch);
    let framing=1;
    if(cover){
      cam.position.set(x-10.2,y+2.6,z-11.4);
      cam.lookAt(x+3.86,y+.42,z-2.84);
    }else if(loop){
      const blend=T.MathUtils.smoothstep(loop.tick,0,lead+15)*
        T.MathUtils.smoothstep(total-loop.tick,0,lead+35);
      const side=x>0?-1:1;
      // Track the plane from beside the loop. The horizon never flips.
      const offset=reduced?.matches?0:blend;
      // Restore apparent scale as the camera travels abeam. Keep both
      // the approach and the return on the ordinary chase lens.
      framing+=.27*offset*offset;
      const focusY=T.MathUtils.lerp(y,loop.y+10,offset*.42);
      const lift=offset*(1-cos(pitch))*.5;
      const cameraHeight=4.4-7*lift;
      cam.position.set(x+side*offset*20-bank*2,Math.max(1.7,focusY+cameraHeight),z+12-offset*4);
      const tx=x+bank*5,ty=y-3+s.vy*.24;
      const look=new T.Vector3(tx-x+bank*2,ty-y-4.4,-48).normalize();
      look.lerp(new T.Vector3(-side*20,-cameraHeight,-8).normalize(),offset).normalize();
      cam.lookAt(look.add(cam.position));
    }else if(s.drop){
      const f=Math.min(1,s.drop/95);
      parcel.position.set(s.dx+(ferry(s)-s.dx)*f,s.dy+(4.2-s.dy)*f,-s.dz+(s.dz-1667)*f);
      cam.position.set(ferry(s)+19,15,-1645);cam.lookAt(parcel.position.x,parcel.position.y*.66+3,parcel.position.z);
    }else{
      const swing=reduced?.matches?0:bank;
      cam.position.set(x-swing*2,y+4.4,z+12);
      if(cave)caveLens(s,cam.position);
      cam.lookAt(x+swing*5,y-3+s.vy*.24,z-36);
      cam.rotateZ(-swing*.089);
    }
    cam.fov=cover?51:52+(s.speed-22)*.28;
    cam.zoom=framing;cam.updateProjectionMatrix();
    // A wing trail can cross the lens when we return behind the plane.
    // Fade only nearby sections, using a 350 px wide reference viewport.
    if(loop&&!reduced?.matches)cam.updateMatrixWorld();
    for(const {a,side,mesh,color} of ribbons){
      mesh.visible=!!loop&&!reduced?.matches;
      if(!mesh.visible)continue;
      mesh.material.opacity=.94*Math.min(1,(total-loop.tick)/lead,loop.tick/8);
      const count=Math.min(length,loop.tick);
      mesh.geometry.setDrawRange(0,count*(stride-1)*6);
      for(let j=0;j<=count;j++){
        const tick=loop.tick-j,point=trace(loop,tick),age=j/length;
        // The run-in still has roll and yaw. Reconstruct the navigation
        // lamp's orientation at emission so the plume starts at the wing.
        const weight=Math.max(0,1-tick/lead);
        rotation.set(point.pitch+.023*loop.vy*weight,-.02*loop.vx*weight,-loop.roll*weight);
        tipPoint.set(side*5.36,.37,-.5).applyEuler(rotation);
        wingNormal.set(0,1,0).applyEuler(rotation);
        const drift=.27*age*age*sin(tick*.21+side);
        const width=.19+.13*sin(PI*age);
        const view=cam.matrixWorldInverse.elements;
        const px=s.x+tipPoint.x+wingNormal.x*drift,py=point.y+tipPoint.y,pz=-point.d+tipPoint.z;
        const X=view[0]*px+view[4]*py+view[8]*pz+view[12];
        const Y=view[1]*px+view[5]*py+view[9]*pz+view[13];
        const d=-(view[2]*px+view[6]*py+view[10]*pz+view[14]);
        const nx=wingNormal.x,ny=wingNormal.y,nz=wingNormal.z;
        const dx=width*(view[0]*nx+view[4]*ny+view[8]*nz);
        const dy=width*(view[1]*nx+view[5]*ny+view[9]*nz);
        const dz=width*(view[2]*nx+view[6]*ny+view[10]*nz);
        // Pixel distance between the two edges, including foreshortening.
        const pixels=d<=Math.abs(dz)+.2?12:350*cam.projectionMatrix.elements[0]*
          Math.hypot(dx*d+X*dz,dy*d+Y*dz)/(d*d-dz*dz);
        const fade=(1-T.MathUtils.smoothstep(j/Math.max(1,count),.21,1))*
          (1-T.MathUtils.smoothstep(pixels,6,12))*T.MathUtils.smoothstep(d,.6,3);
        for(let k=0;k<stride;k++){
          const v=profile[k]*width+drift;
          color.setW(j*stride+k,fade*(1-profile[k]*profile[k]));
          a.setXYZ(j*stride+k,s.x+tipPoint.x+wingNormal.x*v,
            point.y+tipPoint.y+wingNormal.y*v,-point.d+tipPoint.z+wingNormal.z*v);
        }
      }
      a.needsUpdate=color.needsUpdate=true;
    }
    prop.rotation.z=t*47;
    illuminate(y,z,s);
    const contact=1-T.MathUtils.smoothstep(y,1.3,3.2);
    foam.uniforms.power.value=contact;
    wake.position.set(x,0,z);wake.visible=contact>0;
    wake.scale.x=1+(reduced?.matches?0:.035*sin(t*12));
    wake.rotation.y=-s.vx*.02;
    for(const {a,side,line} of trails){
      line.visible=!cover&&!loop&&!reduced?.matches&&s.speed>18;
      for(let j=23;j>0;j--)a.copyAt(j,a,j-1);
      const tip=new T.Vector3(side*5.35,.35,-.4).applyQuaternion(aircraft.quaternion).add(aircraft.position);
      a.setXYZ(0,tip.x,tip.y,tip.z);
      if(!s.time||Math.abs(a.getZ(1)-tip.z)>5)for(let j=1;j<24;j++)a.copyAt(j,a,0);
      a.needsUpdate=true;
    }
    mills.forEach((g,i)=>g.rotation.z=t*(.51+i*.012));
    falls.forEach((g,i)=>{g.position.y=-.35+.3*sin(7*t+i);g.rotation.x=.05*sin(5*t+i)});
    gates.forEach((g,i)=>g.visible=cover||i>=s.index);
    split.visible=s.d<906;
    pass.visible=s.d<1296;
    harbor.visible=s.route!==1;ship.visible=s.route===1;
    ship.position.set(ferry(s),.17*sin(t*2),-1670);ship.rotation.z=.023*sin(t*2);
    parcel.visible=!!s.drop;
    clearance.value=cover||s.drop||loop?0:cam.position.distanceTo(aircraft.position)+3.6;
    sky.position.copy(cam.position);sea.position.z=z;
    return {camera:cam};
  };
}
