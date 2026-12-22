// A little switchman's table. All play pieces share one XZ frame with the physics.
// No shadow maps or render targets: the enamel has a moving contact-light pass.
import {eased,softBox,softRod,softStone} from './soft.js';
export function workbench({scene,camera,THREE:T,c}) {
  const biome=c.saga.biome,port=biome==='harbor',frost=biome==='summit'
  const pi=Math.PI,tau=2*pi,sides=[-1,1]
  camera.position.set(0,9.3,5.75)
  camera.lookAt(0,0,-.468)
  scene.background=new T.Color(c.sky)
  const gold=0xe6a24d,brass=0xb36a2d,pale=0xffdb81,cream=0xffe6b3,walnut=0x61332a,
    cedar=0x924e32,oak=0xcf8246,ink=0x182439,green=0x27705d,mint=0x76b950,
    tile=0x2d5663,red=0xc64227,ivory=0xfff1d0,accent=c.accent
  let seed=8141
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group()
    g.position.set(x,y,z);parent.add(g)
    return g
  }
  const board=group(scene)
  const dial=group(board)
  const forms={
    box:softBox(T),cyl:softRod(T,1,1,1,20),
    pot:softRod(T,1,.75,1,20),cone:new T.ConeGeometry(1,1,18),
    ball:new T.SphereGeometry(1,18,12),rock:softStone(T,new T.DodecahedronGeometry(1)),
    rim:new T.TorusGeometry(1,.09,10,36),wire:new T.TorusGeometry(1,.039,10,48)
  }
  // Accumulate local geometry by moving assembly rather than one draw per rivet.
  const satin=new T.MeshStandardMaterial({roughness:.65,metalness:.055,vertexColors:true})
  const tmp=new T.Object3D(),v=new T.Vector3(),rgb=new T.Color(),normal=new T.Matrix3()
  let xyz=[],colors=[],normals=[]
  function part(key,color,x,y,z,w,h=w,d=w,ry=0,rx=0,rz=0){
    const g=forms[key],p=g.attributes.position
    tmp.position.set(x,y,z)
    tmp.scale.set(w,h,d)
    tmp.rotation.set(rx,ry,rz,'YXZ')
    tmp.updateMatrix()
    normal.getNormalMatrix(tmp.matrix)
    rgb.set(color)
    for(let i=0;i<(g.index?.count??p.count);i++){
      const n=g.index?g.index.getX(i):i
      eased(v.fromBufferAttribute(p,n),g,n,tmp.matrix).applyMatrix4(tmp.matrix)
      xyz.push(v.x,v.y,v.z)
      v.fromBufferAttribute(g.attributes.normal,n).applyNormalMatrix(normal)
      normals.push(v.x,v.y,v.z)
      colors.push(rgb.r,rgb.g,rgb.b)
    }
  }
  const b=part.bind(null,'box'),disc=part.bind(null,'cyl'),orb=part.bind(null,'ball'),
    cone=part.bind(null,'cone'),stone=part.bind(null,'rock'),pot=part.bind(null,'pot')
  const hoop=(color,x,y,z,r,thin=false)=>part(thin?'wire':'rim',color,x,y,z,r,r,r,0,pi/2)
  function mesh(parent,g,mat,x=0,y=0,z=0){
    const m=new T.Mesh(g,mat);parent.add(m);m.position.set(x,y,z)
    return m
  }
  function bake(parent=scene,mat=satin){
    const g=new T.BufferGeometry()
    for(const [name,arr] of [['position',xyz],['color',colors],['normal',normals]]){
      g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
    }
    xyz=[];colors=[];normals=[]
    return mesh(parent,g,mat)
  }
  const clock={value:0},win={value:0}
  const sun=`
    float light(vec3 p){
      vec2 uv=vec2(p.x-p.z*.47+p.y*.46,p.z+.22*p.x+.77*p.y);
      float panes=smoothstep(.04,.44,abs(mod(uv.x+.52,3.8)-1.9));
      float split=smoothstep(.04,.28,abs(uv.y-1.42));
      return panes*split*smoothstep(-4.84,-2.14,uv.x)*(1.-smoothstep(3.,5.,uv.x));
    }
    float hash(vec2 p){
      vec3 a=fract(vec3(p.xyx)*.1031);
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
  `
  function finish(fragmentShader,uniforms={}){
    return new T.ShaderMaterial({
      uniforms:{time:clock,win,...uniforms},
      vertexShader:`
        varying vec3 local,world;
        void main(){
          local=position;
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:`
        varying vec3 local,world;
        uniform float time,win;
        ${sun}
        ${fragmentShader}
        #include <colorspace_fragment>
        }`
    })
  }
  const desk=finish(`
    float contact(vec2 p,vec2 size,float blur){
      return mix(.22,1.,smoothstep(.85,1.+blur,length(p/size)));
    }
    void main(){
      vec2 p=world.xz;
      float narrow=fract((p.y+.4)*1.12);
      float vein=noise(p*vec2(.73,18.)+noise(p*1.3));
      float grain=noise(vec2(p.x*1.4,p.y*74.+3.*vein));
      float board=hash(vec2(floor((p.y+.4)*1.12),1.));
      vec3 oak=mix(vec3(.175,.054,.034),vec3(.54,.215,.085),.24*vein+.27*grain+.5*board);
      oak*=.32+.68*smoothstep(.005,.021,min(narrow,1.-narrow));
      float block=max(abs(p.x)-4.5,abs(p.y)-2.81);
      float shade=.29+.71*smoothstep(-.4,.42,block);
      shade*=contact(p-vec2(5.49,1.37),vec2(.76,.71),.35);
      shade*=contact(p-vec2(-5.62,-3.18),vec2(.99,1.01),.31);
      shade*=contact(p-vec2(-5.04,.78),vec2(.61,.55),.26);
      shade*=contact(p-vec2(-4.37,-3.68),vec2(.78,.93),.42);
      shade*=contact(p-vec2(4.63,-3.44),vec2(1.09,.77),.44);
      shade*=contact(p-vec2(5.11,-1.13),vec2(.74),.41);
      shade*=contact(p-vec2(5.71,-1.82),vec2(.51),.31);
      shade*=contact(p-vec2(-4.89,-1.45),vec2(.7),.43);
      shade*=contact(p-vec2(-5.22,-.63),vec2(.45),.4);
      shade*=contact(p-vec2(4.57,-.15),vec2(.65),.23);
      shade*=contact(p-vec2(-4.54,.12),vec2(.61),.38);
      shade*=mix(.33,1.,smoothstep(-4.83,-4.41,p.y));
      gl_FragColor=vec4(oak*shade*(.69+.87*light(world)),1.);
  `)
  const surface=mesh(scene,new T.PlaneGeometry(28,14),desk,0,-.97,.75)
  surface.rotation.x=-pi/2
  // The aperture, its sliding shutters and the miniature landscape outside.
  const water=port?0x3eafbb:frost?0xb7d8ec:0x9abb52
  b(water,0,-1.34,-10,32,.16,12)
  for(let i=0;i<54;i++){
    const x=rand()*21-10.5,z=-4.9-rand()*4.55
    if(port)b(i%2?0xa9e2d4:0x6cced0,x,-1.246,z,.17+rand()*.83,.018,.044)
    else stone(i%2?(frost?0xebf9ff:0x598843):water,x,-1.19,z,.4+rand()*.5,.34,.65)
  }
  for(const x of [-7.1,-3.3,0,3.3,7.1]){
    b(walnut,x,.81,-4.952,.21,4.7,.32)
    b(oak,x,.81,-4.761,.075,4.7,.04)
  }
  b(walnut,0,-.75,-4.956,20,.43,.57)
  b(oak,0,-.53,-4.864,20,.14,.64)
  for(const side of sides){
    b(tile,side*7.7,.32,-4.71,2.52,4.9,.26)
    for(let j=0;j<14;j++)b(j%2?0x407977:0x538580,side*7.67,-1+j*.245,-4.51,2.4,.21,.23,0,.37)
  }
  function pine(x,y,z,h){
    disc(walnut,x,y+.24*h,z,.062*h,h*.49,.062*h)
    for(let j=0;j<3;j++){
      const r=h*(.31-j*.055)
      cone([0x245249,0x33765c,frost?0xe4f6ff:0x66a866][j],x,y+h*(.38+j*.215),z,r,h*.46,r)
    }
  }
  function cabin(x,y,z,k,roof){
    b(cream,x,y+.336*k,z,.86*k,.67*k,.72*k)
    b(walnut,x,y+.237*k,z+.374*k,.18*k,.466*k,.041*k)
    for(const d of sides){
      b(tile,x+d*.261*k,y+.375*k,z+.374*k,.179*k,.202*k,.043*k)
      b(0xffc15a,x+d*.261*k,y+.375*k,z+.397*k,.125*k,.125*k,.023*k)
      b(roof,x+d*.255*k,y+.764*k,z,.65*k,.101*k,k,0,0,-d*.555)
    }
    b(walnut,x+.28*k,y+.917*k,z-.14*k,.131*k,k*.44,.153*k)
    b(red,x+.28*k,y+1.14*k,z-.14*k,.183*k,.064*k,.182*k)
  }
  for(let i=0;i<12;i++){
    const x=i*1.47-8.1
    if(port&&i>3&&i<8)continue
    stone(port?0x66a897:frost?0xe6f1f8:0x74a441,x,-1.36,-6.431,1.5,.47,1.19)
    if(i%3)cabin(x,-.949,-6.37,.826+rand()*.33,frost?0xf1faf8:i%2?red:tile)
    else pine(x,-.93,-6.47,1.34)
  }
  // Lacquered casing, raised edge rails and a fluted brass hinge.
  b(ink,0,-.79,0,8.48,.29,5.07)
  b(walnut,0,-.829,0,8.68,.125,5.24)
  for(const d of sides){
    disc(brass,d*4.48,-.357,0,.119,.57,.119,0,0,pi/2)
    b(tile,d*4.705,-.644,0,.29,.585,.64)
    disc(gold,d*4.708,-.344,0,.133,.119,.133)
    b(walnut,d*4.708,-.278,0,.168,.014,.028,-.47)
  }
  bake()
  b(walnut,0,-.3,0,8.68,.54,5.28)
  b(brass,0,-.378,0,8.707,.064,5.301)
  b(ink,0,-.162,0,8.692,.093,5.29)
  for(const d of sides){
    b(cedar,d*4.17,.071,0,.34,.227,5.28)
    b(cedar,0,.071,d*2.47,8,.227,.34)
    b(gold,d*4.024,.188,0,.047,.015,4.671)
    b(gold,0,.188,d*2.324,8.093,.015,.047)
    b(brass,0,.188,d*2.586,8.22,.013,.024)
    b(brass,d*4.285,.188,0,.024,.013,4.87)
    for(let j=-15;j<=15;j++)b(pale,j*.244,.189,d*2.408,.017,.013,j%5?.046:.13)
    for(let j=-8;j<=8;j++)b(pale,d*4.107,.189,j*.24,j%4?.046:.13,.013,.017)
    for(const k of sides){
      b(brass,d*4.166,.194,k*2.468,.389,.038,.39)
      disc(gold,d*4.166,.227,k*2.468,.122,.036,.122)
      b(walnut,d*4.166,.249,k*2.468,.16,.012,.026,.64*d*k)
    }
  }
  for(let i=-6;i<=6;i++)disc(i%2?gold:brass,i*.148,.172,-2.48,.098,.143,.098,0,0,pi/2)
  bake(board)
  const posts=Array.from({length:3},()=>new T.Vector3(24,24,0))
  const marble=new T.Vector2(),hole=new T.Vector2()
  const relief=finish(`
    uniform vec3 peg[3],base,coast;
    uniform vec2 marble,hole;
    void main(){
      vec2 p=local.xz;
      float inland=noise(p*.66)+.24*noise(p*1.46)+.085*noise(p*3.59);
      float lines=abs(fract(inland*8.)-.5);
      float topo=1.-smoothstep(.008,.088,lines);
      vec3 enamel=mix(base,coast,.67*inland)+vec3(.024,.037,.034)*topo;
      float edge=min(4.-abs(p.x),2.3-abs(p.y));
      float minor=min(abs(edge-.089),abs(edge-.123));
      enamel=mix(enamel,vec3(.85,.55,.17),.54*(1.-smoothstep(.002,.011,minor)));
      float shadow=mix(.43,1.,smoothstep(.01,.28,edge));
      for(int i=0;i<3;i++){
        vec2 d=p-peg[i].xy;
        float r=peg[i].z;
        shadow*=mix(.29,1.,smoothstep(-.12,.176,length(d-vec2(.11,.097))-r));
      }
      vec2 d=p-marble;
      shadow*=mix(.26,1.,smoothstep(.074,.34,length(d-vec2(.078,.106))));
      shadow*=mix(.28,1.,smoothstep(.04,.23,length(d)));
      float range=length(p-hole);
      float halo=exp(-abs(range-.45)*5.)*(.46+.15*sin(4.*time)+win);
      enamel+=halo*vec3(.17,.65,.41);
      enamel*=vec3(.72,.74,.8)+light(world)*vec3(.59,.51,.38);
      vec2 reflected=vec2(p.x-.35*p.y,p.y);
      float t=abs(reflected.x+1.6);
      float glint=(1.-smoothstep(.21,1.97,t))*smoothstep(-.4,.51,-p.y);
      enamel+=vec3(.055,.058,.044)*glint*light(world);
      gl_FragColor=vec4(enamel*shadow,1.);
  `,{peg:{value:posts},marble:{value:marble},hole:{value:hole},
      base:{value:new T.Color(port?0x06365d:frost?0x213451:0x123832)},
      coast:{value:new T.Color(port?0x148b91:frost?0x426590:0x307b53)}})
  const map=new T.PlaneGeometry(8,4.6)
  map.rotateX(-pi/2)
  mesh(board,map,relief)
  // Three capstans. Cap colour is decorative, the outer dark silhouette is exact.
  const posts3D=posts.map((_,i)=>{
    disc(ink,0,.065,0,1,.118,1)
    disc(brass,0,.137,0,.92,.13,.92)
    disc(i===1?walnut:tile,0,.225,0,.83,.15,.83)
    disc(gold,0,.319,0,.955,.068,.955)
    disc(i===1?accent:red,0,.368,0,.762,.043,.762)
    hoop(pale,0,.387,0,.537,true)
    disc(brass,0,.399,0,.226,.041,.226)
    b(walnut,0,.428,0,.319,.014,.077,.63)
    return bake(board)
  })
  // Deep well, four bearing marks and a luminous enamel pilot ring.
  disc(ink,0,.009,0,.433,.017,.433)
  hoop(brass,0,.024,0,.437)
  hoop(pale,0,.027,0,.466,true)
  hoop(0x1e5260,0,.022,0,.298)
  disc(0x061124,0,.023,0,.268,.009,.268)
  for(const sign of sides){
    b(cream,0,.049,sign*.514,.051,.047,.151)
    b(cream,sign*.514,.049,0,.151,.047,.051)
  }
  bake(dial)
  const lamp=new T.MeshBasicMaterial({color:0x65ffe3})
  const ring=mesh(dial,new T.TorusGeometry(.378,.034,8,64),lamp,0,.069,0)
  ring.rotation.x=pi/2
  // The brass reflects a pale skylight and dark counter. The meridian rolls
  // with the displacement instead of spinning in place when the ball stops.
  const brassBall=finish(`
    uniform vec3 center;
    void main(){
      vec3 n=normalize(world-center),v=normalize(cameraPosition-world);
      vec3 r=reflect(-v,n);
      vec3 metal=mix(vec3(.32,.08,.008),vec3(.99,.449,.047),smoothstep(-.86,-.13,r.y));
      metal=mix(metal,vec3(.185,.041,.007),smoothstep(-.15,.011,r.y));
      metal=mix(metal,vec3(1.,.616,.09),smoothstep(.05,.46,r.y));
      float fresnel=pow(1.-max(0.,dot(n,v)),3.);
      vec2 uv=vec2(dot(r,vec3(.77,.54,0.)),dot(r,vec3(-.2,.35,.92)));
      float gleam=(1.-smoothstep(.24,.34,abs(uv.x)))*(1.-smoothstep(.36,.49,abs(uv.y)));
      gleam*=smoothstep(.021,.052,abs(uv.x))*smoothstep(.02,.05,abs(uv.y))*smoothstep(.45,.6,r.y);
      float rim=1.-smoothstep(.004,.012,abs(local.x));
      metal*=1.-rim*.32;
      gl_FragColor=vec4(metal+gleam*vec3(1.,.93,.62)+vec3(.7,.44,.12)*fresnel,1.);
  `,{center:{value:new T.Vector3()}})
  const ball=mesh(board,new T.SphereGeometry(.22,32,20),brassBall)
  const axis=new T.Vector3()
  let previous=false
  // Benchtop machinery. A keyed pair of bevel gears drives a signal semaphore.
  function gear(x,y,z,r,teeth){
    disc(ink,x,y-.149,z,r*1.086,.096,r*1.086)
    disc(brass,x,y-.233,z,r*.559,.426,r*.559)
    disc(walnut,x,y-.095,z,r*.84,.054,r*.84)
    bake()
    for(let i=0;i<teeth;i++){
      const a=i*tau/teeth
      b(gold,r*Math.sin(a),0,r*Math.cos(a),r*pi/teeth,.133,.16,a)
    }
    hoop(gold,0,.017,0,r*.927)
    hoop(brass,0,.067,0,r*.773,true)
    for(let i=0;i<4;i++)b(brass,0,0,0,.104,.119,1.77*r,i*pi/4)
    disc(gold,0,.063,0,r*.367,.127,r*.367)
    disc(walnut,0,.131,0,.083,.045,.083)
    b(pale,0,.157,0,.122,.021,.022,.63)
    const wheel=bake()
    wheel.position.set(x,y,z)
    return wheel
  }
  const wheels=[gear(4.97,-.497,-1.23,.53,15),gear(5.58,-.442,-1.95,.392,11),
    gear(-4.979,-.426,-1.56,.548,16),gear(-5.306,-.426,-.71,.343,10)]
  function planter(x,z,k){
    const y=-.962
    disc(walnut,x,y+.026,z,.52*k,.051,.52*k)
    pot(red,x,y+.35*k,z,.43*k,.67*k,.43*k)
    disc(oak,x,y+.61*k,z,.482*k,.135*k,.482*k)
    disc(walnut,x,y+.69*k,z,.43*k,.05,.43*k)
    for(let i=0;i<14;i++){
      const a=i*2.39,h=.81+rand()*.45,r=.14+rand()*.28
      orb([green,mint,0x378564,0x9aca52][i%4],x+Math.sin(a)*r*k,y+h*k,z+Math.cos(a)*r*k,
        .15*k,.43*k,.073*k,a,.4+rand()*.64)
    }
  }
  planter(-5.86,-3.37,1.52)
  planter(5.32,1.14,.997)
  // Coffee service and pencil tray.
  const cup=-5.15
  disc(0x39263a,cup,-.944,.68,.59,.041,.53)
  disc(cream,cup,-.895,.68,.547,.057,.509)
  pot(tile,cup,-.57,.68,.386,.563,.386)
  disc(walnut,cup,-.276,.68,.354,.019,.354)
  hoop(cream,cup,-.294,.68,.371,true)
  part('rim',tile,cup-.393,-.547,.68,.207,.185,.21)
  orb(oak,cup+.14,-.259,.78,.078,.007,.039)
  for(let i=0;i<5;i++)orb(cream,cup+.21*Math.cos(i*.33),-.259,.628-.18*Math.sin(i*.33),.028-i*.003,.011,.025-i*.003)
  for(let i=0;i<3;i++){
    const x=-5.41+i*.22
    disc([red,gold,green][i],x,-.883,1.906,.068,1.045,.068,0,pi/2)
    cone(cream,x,-.883,1.294,.067,.21,.067,0,-pi/2)
  }
  // Copper catches protect the grain around the screws.
  for(const d of sides){
    b(cedar,d*4.97,-.896,-1.207,1.14,.097,2.088)
    for(const z of [-2.114,-.328]){
      disc(brass,d*5.429,-.836,z,.07,.084,.07)
      b(walnut,d*5.429,-.788,z,.1,.011,.023,.34*d)
    }
  }
  // Wooden railway sleepers and gauge, visible above the rear of the board.
  for(let j=-13;j<=13;j++)b(cedar,j*.259,-.889,-3.755,.147,.128,.624)
  for(const d of sides)b(gold,0,-.8,-3.755+d*.182,7,.065,.044)
  b(walnut,4.421,-.862,-3.62,1.85,.181,1.17)
  for(const x of [3.777,5.035]){
    disc(tile,x,-.364,-3.65,.177,.965,.177)
    hoop(brass,x,-.154,-3.65,.186)
    disc(gold,x,.118,-3.65,.232,.124,.232)
    orb(red,x,.214,-3.65,.134,.186,.134)
  }
  disc(brass,4.409,-.22,-3.67,.532,.603,.532,.0,.63)
  disc(ink,4.409,.068,-3.46,.49,.136,.49,0,.63)
  disc(cream,4.409,.132,-3.41,.434,.054,.434,0,.63)
  for(let i=-5;i<=5;i++){
    const a=i*.409,x=Math.sin(a)*.354,z=-Math.cos(a)*.354
    orb(i>=4?red:ink,4.409+x,.166-z*.59,-3.39+z*.81,.022)
  }
  bake()
  const meter=group(scene,4.409,.18,-3.37)
  meter.rotation.x=.63
  b(red,0,.037,-.159,.033,.027,.384)
  disc(ink,0,.053,0,.059,.044,.059)
  const needle=bake(meter)
  // At each stop a small model tells the same story as the people outside.
  const landmark=-4.15
  const rotor=group(scene,landmark,.489,-3.111)
  if(port){
    disc(tile,landmark,-.866,-3.67,.763,.192,.763)
    for(let j=0;j<4;j++)disc(j%2?red:cream,landmark,-.614+j*.307,-3.67,.477-j*.045,.315,.477-j*.045)
    disc(ink,landmark,.473,-3.67,.52,.082,.52)
    disc(0xffda52,landmark,.682,-3.67,.309,.398,.309)
    for(const d of sides)b(ink,landmark+d*.226,.698,-3.411,.05,.403,.063)
    cone(red,landmark,1.05,-3.67,.48,.384,.48)
    b(ink,landmark,1.32,-3.67,.047,.293,.051)
    b(accent,landmark+.188,1.369,-3.67,.348,.175,.057)
    bake()
    rotor.position.set(landmark,.68,-3.67)
    b(0xfff6b6,0,0,.313,.193,.292,.065)
    bake(rotor)
  }else if(!frost){
    pot(cream,landmark,-.318,-3.745,.456,1.293,.456)
    cone(red,landmark,.657,-3.745,.724,.677,.724)
    bake()
    rotor.position.y=.321
    for(let i=0;i<4;i++){
      const a=i*pi/2
      b(walnut,-.42*Math.sin(a),.42*Math.cos(a),0,.068,.934,.067,0,0,a)
      b(cream,-.568*Math.sin(a)+.11*Math.cos(a),.568*Math.cos(a)+.11*Math.sin(a),.044,.199,.617,.031,0,0,a)
    }
    orb(gold,0,0,.095,.137)
    bake(rotor)
  }else{
    cabin(landmark,-.934,-3.805,1.43,ivory)
    pine(-3.384,-.91,-4.232,1.565)
    pine(-5.039,-.91,-4.006,1.272)
    b(walnut,landmark,.489,-3.447,.146,1.04,.167)
    bake()
    b(red,0,0,.055,1.064,.092,.058)
    b(ivory,0,0,.052,.092,1.063,.059)
    orb(gold,0,0,.123,.119)
    bake(rotor)
  }
  const train=group(scene,0,-.759,-3.755)
  b(tile,0,.126,0,1.167,.16,.462)
  for(const d of sides){
    for(const j of [-.39,0,.39]){
      disc(ink,j,.077,d*.215,.107,.079,.107,0,pi/2)
      disc(gold,j,.077,d*.261,.043,.018,.043,0,pi/2)
    }
  }
  b(walnut,0,.24,0,1.203,.107,.529)
  if(port){
    // A mail ferry carrying the little red mitten.
    pot(red,0,.331,0,.591,.207,.254)
    b(cream,-.109,.522,0,.634,.218,.348)
    for(let j=-1;j<2;j++)b(ink,-.113+j*.175,.55,.183,.104,.091,.028)
    b(tile,-.094,.649,0,.743,.063,.425)
    disc(gold,-.217,.776,0,.066,.235,.066)
    b(walnut,.372,.609,0,.029,.538,.036)
    orb(red,.446,.866,0,.103,.119,.052)
    orb(red,.33,.865,0,.065,.046,.054)
    b(cream,.44,.768,0,.152,.057,.083)
  }else if(!frost){
    for(const x of [-.306,.241]){
      for(let j=0;j<8;j++){
        const a=tau*j/8
        orb(0xdd681c,x+Math.sin(a)*.117,.433,Math.cos(a)*.117,.134,.212,.133)
      }
      disc(green,x,.647,0,.047,.127,.047)
    }
  }else{
    orb(red,0,.425,0,.132,.14,.46)
    b(cream,0,.456,0,1.084,.055,.221)
    b(red,0,.602,-.304,.055,.199,.115)
    b(accent,0,.476,-.317,.392,.052,.122)
    orb(tile,0,.569,.064,.107,.071,.157)
  }
  bake(train)
  for(const g of Object.values(forms))g.dispose()
  const steamMat=new T.MeshBasicMaterial({color:0xfff3d9,transparent:true,opacity:.22,depthWrite:false})
  const vapour=new T.SphereGeometry(1,18,12)
  const steam=Array.from({length:6},()=>mesh(scene,vapour,steamMat))
  return function update(s,t,dt){
    const p=s.puzzle
    clock.value=t;win.value=p.done?1:0
    board.rotation.set(p.rx,0,p.rz)
    marble.set(p.x,p.z)
    dial.position.set(p.goal.x,0,p.goal.z)
    hole.set(p.goal.x,p.goal.z)
    posts3D.forEach((g,i)=>{
      const a=p.pegs[i]
      g.visible=!!a
      if(!a){posts[i].set(24,24,0);return}
      g.position.set(a.x,0,a.z)
      g.scale.set(a.r,1,a.r)
      posts[i].set(a.x,a.z,a.r)
    })
    if(previous){
      axis.set(p.z-ball.position.z,0,ball.position.x-p.x)
      const dist=axis.length()
      if(dist>.000001)ball.rotateOnWorldAxis(axis.normalize(),dist/.22)
    }
    previous=true
    ball.position.set(p.x,p.done?.114:.221,p.z)
    ball.getWorldPosition(brassBall.uniforms.center.value)
    lamp.color.set(p.done?0xffef91:0x6fffdb).multiplyScalar(1.15+.31*Math.sin(t*4.2))
    wheels.forEach((wheel,i)=>{
      const ratio=i===1?-15/11:i===3?-16/10:1
      wheel.rotation.y=(.36*t+2.6*p.rz+.084*p.x)*ratio
    })
    needle.rotation.y=p.done?-1.99:-p.x*.37+.067*Math.sin(t*2.3)
    if(port)rotor.rotation.y=t*1.52
    else rotor.rotation.z=t*(frost?2.54:.73)
    train.position.x=.595*p.x+.066*Math.sin(t*2.7)
    for(const [i,puff] of steam.entries()){
      const a=(i/steam.length+t*.66)%1
      puff.position.set(cup+.18*Math.sin(a*4.1+t*.86),-.267+a*.845,.69+.087*Math.cos(a*6))
      puff.scale.setScalar(Math.sin(a*pi)*.085)
    }
  }
}
