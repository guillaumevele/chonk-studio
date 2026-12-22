import {softBox,softRod,softStone,softPeak} from './soft.js'
import {animate} from './actor.js'

// The camera looks down on the XZ plane. Y in the story is projected height.
export function view({scene,camera,THREE:T,hero,actor,c}){
  const pitch=.636, fall=Math.sin(pitch), up=Math.cos(pitch), Z=y=>-y/fall
  camera.position.set(0,45*fall,45*up)
  camera.lookAt(0,0,0)
  const {biome,friends,rival}=c.saga
  const port=biome==='harbor', snow=biome==='summit', woods=!port&&!snow
  let seed=c.seed>>>0
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pi=Math.PI, TAU=2*pi, S=[-1,1]
  const ink=0x253858, dark=0x183249, wood=0x955134, oak=0xd98b50, gold=0xffbb39,
    red=0xe44938, ivory=0xffe6ad, cream=0xfff0cc, ice=0xe4f6ff, lamp=0xffca4e,
    roof=snow?0x46628a:port?0x257788:0xb64644, accent=c.accent,
    grass=snow?0xc2e3f1:port?0x73be8c:0x82c74e, pine=snow?0x31647d:0x167965,
    sand=snow?0xd4e9ef:port?0xe2bb83:0xefbc73, path=snow?0xabc8df:port?0xf0cd91:0xf8d78e
  const material=new T.MeshStandardMaterial({roughness:.92,vertexColors:true,side:T.DoubleSide})
  const basic=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  // Village shapes: each vertex carries a shade (or a tone) that multiplies the
  // colour of the instance, so leaves, hulls and sails need no material of their own.
  const {sin,cos,abs}=Math,hash=i=>{const f=sin(i*127.1+3.7)*43758.545;return f-Math.floor(f)}
  function weave(pos,nor,col,idx){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setIndex(idx);if(!nor)g.computeVertexNormals()
    return g
  }
  function sheet(nu,nv,f,loop){
    const pos=[],col=[],idx=[],n=nu+1
    for(let j=0;j<=nv;j++)for(let i=0;i<n;i++){const [x,y,z,k=1]=f(i/nu,j/nv);pos.push(x,y,z);col.push(...(k.length?k:[k,k,k]))}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*n+i,b=a+n;idx.push(a,b,a+1,b,b+1,a+1)}
    const g=weave(pos,null,col,idx),N=g.attributes.normal
    if(loop)for(let j=0;j<=nv;j++){
      const a=j*n,b=a+nu,q=['getX','getY','getZ'].map(k=>N[k](a)+N[k](b)),l=Math.hypot(...q)||1
      for(const i of [a,b])N.setXYZ(i,q[0]/l,q[1]/l,q[2]/l)
    }
    return g
  }
  function join(...parts){
    const pos=[],nor=[],col=[],idx=[]
    for(const g of parts){
      const o=pos.length/3
      for(const [k,a] of [['position',pos],['normal',nor],['color',col]])for(const v of g.attributes[k].array)a.push(v)
      for(const i of g.index.array)idx.push(i+o)
      g.dispose()
    }
    return weave(pos,nor,col,idx)
  }
  function plain(g,f=()=>1){
    const P=g.attributes.position,col=[]
    for(let i=0;i<P.count;i++){const k=f(P.getX(i),P.getY(i),P.getZ(i));col.push(...(k.length?k:[k,k,k]))}
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    return g
  }
  // A ball of foliage: a soft core under rows of round leaves, lit as one volume.
  function foliage(n,size,low,from,seg,at=[0,0,0,.5],hue=[1,1,1]){
    const pos=[],nor=[],col=[],idx=[],N=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),q=new T.Vector3(),[X,Y,Z0,R]=at
    for(let i=0;i<n;i++){
      const y=1-(i+.5)/n*(1-low),w=Math.sqrt(1-y*y),a=i*2.39996,l=size*(.75+hash(i)*.5)
      N.set(w*cos(a),y,w*sin(a));A.set(hash(i+90)-.5,-.55-hash(i+40)*.5,hash(i+70)-.5).addScaledVector(N,-A.dot(N)).normalize()
      B.crossVectors(N,A);const o=pos.length/3,k=from+(1.14-from)*(.5+.5*y)+(hash(i+20)-.5)*.14
      for(const [u,v,h,c] of [[-.6,0,.93,.84],[-.2,-.46,1,.95],[.5,-.38,1.03,1.03],[.9,0,1.02,1.09],[.5,.38,1.03,1.03],[-.2,.46,1,.95]]){
        q.copy(N).multiplyScalar(h).addScaledVector(A,u*l).addScaledVector(B,v*l);pos.push(X+q.x*R,Y+q.y*R,Z0+q.z*R)
        q.copy(N).addScaledVector(A,u*.16).addScaledVector(B,v*.2).normalize();nor.push(q.x,q.y,q.z);col.push(...hue.map(m=>m*k*c))
      }
      for(const [a,b] of [[1,2],[2,3],[3,4],[4,5]])idx.push(o,o+a,o+b)
    }
    const core=sheet(seg,Math.round(seg*.55),(u,f)=>{const a=u*TAU,b=f*pi,h=.93*R;return [X+sin(b)*cos(a)*h,Y+cos(b)*h,Z0+sin(b)*sin(a)*h,hue.map(m=>m*(.96-.5*f))]},true)
    return join(core,weave(pos,nor,col,idx))
  }
  // A conifer in one piece: four drooping skirts, light at the tip, and on the
  // summit a cap of snow that thins out towards each hem.
  function fir(){
    const parts=[],tone=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f),rgb=h=>new T.Color(h).toArray()
    const low=rgb(pine),high=rgb(snow?0x4f9aa6:0x49b586),white=rgb(0xf0f8ff)
    for(let i=0;i<4;i++){
      const w=.3-.055*i,h=.4-.03*i,top=.6+i*.145,n=9-i
      parts.push(sheet(n*3,5,(u,f)=>{
        const a=u*TAU+i*.7,k=cos(a*n),g=f*.97+.03,m=w*(.05+.95*Math.pow(g,1.15))*(1+.12*k*f*f)
        const green=tone(tone(low,high,Math.min(1,i*.28+.1)),low,f*.5),c=snow?tone(white,green,Math.max(0,Math.min(1,(f-.5-.1*k)*4))):green.map(v=>v*(1.12-.34*f+.08*k*f))
        return [sin(a)*m,top-h*(f*.94+.07*k*f*f*f),cos(a)*m,c]
      },true))
      parts.push(sheet(n,1,(u,f)=>{const a=u*TAU+i*.7,m=w*(1-f)*.97;return [sin(a)*m,top-h*(.9-.12*f),cos(a)*m,low.map(v=>v*.5)]},true))
    }
    return join(...parts)
  }
  // Hulls: pointed at both ends, a sheer line that rises, a rail along the edge.
  const beam=x=>Math.pow(Math.max(0,1-Math.pow(abs(x),2.4)),.75)*.5,sheer=x=>.32+.3*x*x
  const hull=sheet(12,20,(u,f)=>{
    const x=f*2-1,a=(u-.5)*pi,y=sheer(x)-Math.pow(cos(a),.6)*(.82+.1*x*x)
    return [x*.5*(.86+.14*(y+.5)),y,sin(a)*beam(x),.78+.34*(y+.5)]
  })
  const rail=join(...[-1,1].map(k=>sheet(6,24,(u,f)=>{
    const x=f*2-1,a=u*TAU;return [x*.5*1.01,sheer(x)+.05*sin(a),k*beam(x)+.032*cos(a),.95+.15*sin(a)]
  },true)))
  const decking=sheet(2,18,(u,f)=>{const x=(f*2-1)*.95;return [x*.5,sheer(x)*.62,(u*2-1)*beam(x)*.97,.92+.12*abs(Math.round(f*18)%2)]})
  const sail=sheet(5,8,(u,f)=>{const w=1-f;return [u*w,f,.2*sin(u*pi*.9)*w+.03,(f>.84||u>.93?1.02:.93)+.09*u]})
  const wing=s=>sheet(4,6,(u,f)=>[(.14-.28*u)*(1-.72*f)-.14*f*f+.02,.04*sin(u*pi)*(1-f)+.05*sin(f*2.4),s*f*.52,f>.8?[.13,.17,.26]:1-.1*u])
  const pennant=sheet(1,3,(u,f)=>[(u-.5)*(1-f),.5-f,.14*sin(f*3)*(u?1:.7),1.05-.18*f])
  const flame=sheet(10,7,(u,f)=>{
    const a=u*TAU,m=Math.pow(sin(pi*Math.pow(1-f,.62)),.9)*.5*(1-.2*f);return [cos(a)*m+.16*sin(f*3.4)*f,f-.5,sin(a)*m,[1.1,1.35-.95*f,.9-.8*f]]
  },true)
  const blade=sheet(2,3,(u,f)=>[(u-.5)*(1-f*f),f-.5,.55*f*f+(u===.5?.16:0)*(1-f),.72+.5*f])
  const lily=sheet(40,3,(u,f)=>{
    const a=.25+u*(TAU-.5),m=.5*f*(1-.08*Math.exp(-Math.min(u,1-u)*60));return [sin(a)*m,f>.9?.5:.1,cos(a)*m,(f>.9?1.45:1+.1*(Math.round(u*40)%4===0))*(.8+.25*f)]
  })
  const lotus=join(...[0,1].flatMap(k=>Array.from({length:7-k*2},(_,i)=>sheet(2,3,(u,f)=>{
    const a=(i+k*.5)/(7-k*2)*TAU,w=(u-.5)*.3*sin(pi*Math.pow(f*.86+.07,.8)),m=(.06+.44*f)*(k?.62:1),y=(k?.3:.12)+f*f*(k?.62:.34)
    return [cos(a)*m-sin(a)*w,y-.3,sin(a)*m+cos(a)*w,.82+.3*f]
  }))),plain(new T.SphereGeometry(.1,8,6),()=>[1.3,1.6,.45]))
  const daisy=join(...Array.from({length:6},(_,i)=>sheet(1,3,(u,f)=>{
    const a=i/6*TAU,w=(u-.5)*[.1,.3,.3,.08][Math.round(f*3)],m=.06+.44*f;return [cos(a)*m-sin(a)*w,.1+.16*f*f,sin(a)*m+cos(a)*w,.8+.26*f]
  })),plain(new T.SphereGeometry(.13,6,4).translate(0,.14,0),()=>[1.25,.72,.12]))
  const floe=join(sheet(30,3,(u,f)=>{const a=u*TAU,m=.5*f*(1+.09*sin(a*3+1)+.06*sin(a*5));return [cos(a)*m,.5+.1*(1-f*f),sin(a)*m]},true),
    sheet(30,2,(u,f)=>{const a=u*TAU,m=.5*(1+.09*sin(a*3+1)+.06*sin(a*5))*(1-.1*f);return [cos(a)*m,.5-f,sin(a)*m,f>.4?[.62,.86,1]:1]},true))
  const pebble=(()=>{
    const g=new T.SphereGeometry(1,14,9),P=g.attributes.position,N=g.attributes.normal
    for(let i=0;i<P.count;i++){
      const q=[P.getX(i),P.getY(i),P.getZ(i)],l=q.reduce((a,v)=>a+abs(v)**4.5,0)**(-1/4.5),m=q.map(v=>v*l),n=m.map(v=>Math.sign(v)*abs(v)**3.5),h=Math.hypot(...n)
      P.setXYZ(i,...m.map(v=>v/2));N.setXYZ(i,...n.map(v=>v/h))
    }
    return plain(g,(x,y)=>.94+.12*y)
  })()
  const shapes={
    box:plain(softBox(T)),stone:plain(softStone(T,new T.DodecahedronGeometry(.5),7,12),(x,y)=>.88+.26*y),
    cone:plain(softRod(T,.025,.5,1,36)),disc:plain(softRod(T,.5,.5,1,36)),post:plain(softRod(T,.5,.5,1,14)),
    taper:plain(softRod(T,.34,.5,1,32)),gem:plain(new T.OctahedronGeometry(.5)),
    hoop:plain(new T.TorusGeometry(.465,.035,8,48)),tyre:plain(new T.TorusGeometry(.35,.15,12,36)),orb:plain(new T.SphereGeometry(.5,18,12)),bud:plain(new T.SphereGeometry(.5,8,5)),
    dome:plain(new T.SphereGeometry(.5,40,12,0,TAU,0,pi/2)),peak:plain(softPeak(T,false,22),(x,y)=>.8+.4*(y+.5)),plate:plain(new T.CircleGeometry(.5,72).rotateX(-pi/2)),dash:plain(new T.PlaneGeometry(1,1).rotateX(-pi/2)),
    tuft:foliage(48,.47,-.6,.64,11),
    bush:join(foliage(20,.46,-.1,.7,10,[-.42,.3,0,.46]),foliage(20,.46,-.1,.7,10,[.42,.3,.02,.46]),foliage(30,.44,-.1,.82,10,[0,.42,.12,.56],[1.35,1.35,1.2])),
    hull,rail,decking,sail,wingL:wing(-1),wingR:wing(1),pennant,flame,blade,lily,lotus,daisy,floe,pebble,...(woods?{}:{fir:fir()})
  }
  const batches=new Map(),tmp=new T.Object3D(),tint=new T.Color()
  function draw(shape,color,x,y,z,w,h,d,ry=0,rz=0,rx=0,lit=true){
    const id=shape+(lit?'':'Light')
    if(!batches.has(id))batches.set(id,{geo:shapes[shape],mat:lit?material:basic,items:[]})
    tmp.position.set(x,y,z)
    tmp.scale.set(w,h,d)
    tmp.rotation.set(rx,ry,rz,'YXZ')
    tmp.updateMatrix()
    batches.get(id).items.push([tmp.matrix.clone(),tint.set(color).clone()])
  }
  const box=draw.bind(null,'box'),disc=draw.bind(null,'disc'),stone=draw.bind(null,'stone'),
    cone=draw.bind(null,'cone'),taper=draw.bind(null,'taper')
  function flush(parent=scene){
    for(const {geo,mat,items} of batches.values()){
      const mesh=new T.InstancedMesh(geo,mat,items.length)
      items.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,col)})
      parent.add(mesh)
    }
    batches.clear()
  }
  function group(parent=scene,x=0,y=0,z=0){
    const g=new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    return g
  }
  const drops=[]
  function shade(x,z,w,d=w*.74){
    drops.push([x+w*.163,z+.281,w*1.27,d*1.29])
  }
  // Beyond the island, distant peaks and horizontal ribbons of light.
  const water=new T.Color(port?0x1694b6:snow?0x548db3:0x1d927b).lerp(new T.Color(c.sky),.18)
  box(water,0,-.8,0,58,.28,56)
  for(let i=0;i<32;i++){
    const x=rand()*32-16, z=-12-rand()*3, h=1+rand()*4
    draw('peak',new T.Color(c.sky).lerp(new T.Color(snow?0x6a89ad:0x4c958c),rand()*.63),x,h*.5-2,z,7.4,h,4.4,x)
  }
  for(let i=0;i<175;i++){
    const x=rand()*27-13.5,z=(rand()>.51?-1:1)*(6+rand()*9)
    draw('dash',i%5?0x7ad6cd:ice,x,-.65,z,.16+rand()*1.14,1,.024+rand()*.071,0,0,0,false)
  }
  // Turf, a stone retaining wall, the square and its intersecting paths.
  box(ink,0,-.658,0,26,1,14.4)
  box(grass,0,-.204,0,26,.388,14.48)
  for(let i=-13;i<=13;i++){
    const z=7.21+rand()*.23
    box(i%2?0x687088:0x535f77,i,-.523,z,1.016,.86,.54)
    stone(i%2?0x466281:0x507987,i+.34,-.661,z+.278,1.24,.71,.83)
  }
  // Turf rolls over the wall in one piece; the paths are ribbons with soft edges.
  function lay(color,g){const m=new T.Mesh(g,material.clone());m.material.color.set(color);scene.add(m)}
  lay(grass,sheet(120,4,(u,f)=>{
    const x=u*27-13.5,z=7.42+.09*sin(x*1.7)+.06*sin(x*4.1+1);return [x,[-.009,-.012,-.05,-.13,-.22][f*4+.5|0]-(f>.9?.05*sin(x*2.9):0),z+[-.6,-.12,.03,.09,.05][f*4+.5|0],[1,1.04,1.02,.82,.62][f*4+.5|0]]
  }))
  const ripple=(x,k)=>.1*sin(x*1.3+k*2)+.06*sin(x*3.1+k*5)
  const ribbon=(half,x0,y,edge,span,across)=>sheet(2,70,(u,f)=>{
    const l=(f-.5)*span,k=u*2-1,q=port||across||x0===.13?1:Math.min(1,Math.max(0,(7.16+edge-l)/.8)),w=((half+edge)*k+ripple(l,k+x0)*abs(k))*Math.sqrt(1-(1-q)**2);return across?[l,y,x0+w,1]:[x0+w,y,l,1]
  })
  const verge=new T.Color(sand).lerp(new T.Color(grass),.5)
  for(const [tone,e,y] of [[verge,.09,0],[sand,0,.006]]){
    lay(tone,ribbon(2.36,0,y,e,26,true))
    for(const x of [-6.9,.13,7.36])lay(tone,ribbon(1.17,x,y+.001,e,14.5,false))
  }
  draw('plate',sand,0,.0135,0,10.6,1,8.48)
  draw('plate',path,0,.021,0,9.86,1,7.91)
  for(let i=0;i<46;i++){
    const a=i/46*TAU
    box(i%2?ivory:sand,5.08*Math.sin(a),.024,4.07*Math.cos(a),.534,.022,.253,a)
  }
  for(let i=0;i<8;i++){
    const a=i*pi/4
    box(sand,Math.sin(a)*1.12,.025,Math.cos(a)*1.12,.115,.011,i%2?1.18:1.75,a)
  }
  draw('plate',sand,0,.034,0,1.68,1,1.68)
  draw('plate',path,0,.043,0,1.37,1,1.37)
  for(let i=0;i<420;i++){
    const x=rand()*24-12,z=rand()*13.8-6.9
    if(Math.hypot(x,z)<2.57) continue
    const road=Math.abs(z)<2.2||Math.hypot(x*.8,z)<3.8||[-6.9,.13,7.36].some(k=>Math.abs(k-x)<1.07)
    if(road) box(i%3?path:ivory,x,.029,z,.196+rand()*.474,.017,.1+rand()*.16,rand()*.18)
    else{
      const leaf=snow?ice:i%2?0xadd863:pine
      for(const s of S) draw('blade',leaf,x+.05*s,.068,z,.075,.15+rand()*.083,.16*s,.4*s,-s*.44)
      draw('blade',leaf,x,.09,z-.02,.07,.2,.1)
      if(!snow&&i%4===0) draw('daisy',i%8===0?cream:gold,x,.13,z+.03,.27,.27,.27,x,0,.25)
    }
  }

  function tree(x,z,h){
    shade(x,z,h*.69)
    taper(wood,x,.27*h,z,.152*h,.61*h,.159*h)
    if(woods){
      const autumn=rand()>.5,base=autumn?0xf47953:0x52ac54
      for(const s of [-1,0,1]){
        const w=h*(s?.5:.64),y=h*(s?.61:.82)
        draw('tuft',s===0?(autumn?0xff9350:0x6cbb50):base,x+s*h*.201,y,z+(s?0:.02),w,w*.96,w,rand()*6)
        if(s<1)draw('tuft',s===0?0xffbe5b:0xa8d746,x+h*s*.24,y+(s?.13:.2)*h,z+(s?.1:-.02)*h,w*.62,w*.52,w*.62,s+2)
      }
      for(const s of S)draw('post',wood,x+s*.07*h,.5*h,z,.06*h,.3*h,.06*h,0,-s*.7)
    }else draw('fir',0xffffff,x,0,z,h*.98,h*1.02,h*.98,x*5+z)
  }
  function shrub(x,z,h){
    shade(x,z,h*1.63)
    rand();rand();rand()
    draw('bush',snow?ice:pine,x,0,z,h,h,h,snow?0:(x*3%1)*.5)
    if(!snow)for(let j=0;j<5;j++){
      const a=j*2.2+x,u=.62*(j/4*2-1),v=.24+.12*cos(a)
      draw(j%2?'daisy':'bud',j%2?ivory:red,x+u*h,h*(.88-.42*u*u+.05*sin(a)),z+h*(.24+.2*(1-abs(u)))+.02,j%2?.26:.15,j%2?.2:.15,j%2?.26:.15,a,0,j%2?.5:0)
    }
  }
  for(const s of S){
    for(let i=0;i<9;i++){
      const z=6.7-i*1.66
      tree(s*(11.12+rand()*.95),z,1.68+rand()*(z< -3?1.26:2.49))
      shrub(s*(10.23+rand()*.45),z+.66,.74+rand()*.53)
    }
    for(let i=0;i<5;i++) shrub(s*(2.45+i*.79),6.79,.537+rand()*.546)
  }
  for(const x of [-10.36,-6.27,-3.18,-1.03,3.54,7.88,11.02]){
    draw('dome',grass,x,-.5,-8.92,2.5,1.05,2.5)
    tree(x,-8.92,1.49+rand()*1.54)
  }

  function house(x,z,k,color){
    shade(x,z,3.8*k,3*k)
    function b(c,u,v,w,l,h,d,a=0){box(c,x+u*k,v*k,z+w*k,l*k,h*k,d*k,0,a)}
    b(wood,0,.22,0,2.91,.4,2.21)
    b(snow?oak:cream,0,1.283,0,2.86,2,2.16)
    b(color,0,2.326,0,1.97,1.969,2.12,pi/4)
    for(const s of S){
      b(color,s*.835,2.825,0,2.31,.246,2.84,-s*.683)
      if(snow)b(ice,s*.85,2.979,0,2.353,.22,2.9,-s*.683)
      b(wood,s*.842,2.793,1.413,2.314,.177,.146,-s*.683)
      b(wood,s*1.327,1.24,1.084,.154,2.071,.11)
      b(ink,s*.898,1.343,1.114,.587,.782,.092)
      b(lamp,s*.898,1.346,1.175,.451,.613,.062)
      b(wood,s*.898,1.348,1.215,.049,.72,.041)
      b(wood,s*.898,1.289,1.221,.508,.054,.044)
      b(oak,s*.897,.91,1.203,.741,.121,.281)
      for(let j=0;j<4;j++) b(snow?ice:color,s*.842,2.914,1.079-j*.709,2.367,.184,.076,-s*.683)
    }
    b(ink,0,.931,1.109,.793,1.766,.132)
    b(color,0,.931,1.198,.647,1.613,.061)
    b(gold,.217,.881,1.258,.106,.106,.087)
    b(wood,0,2.123,1.165,2.972,.177,.221)
    b(snow?ivory:red,-.842,3.175,-.44,.423,1.505,.515)
    b(ink,-.842,3.948,-.44,.524,.179,.618)
    draw('taper',wood,x-.842*k,4.13*k,z-.44*k,.3*k,.24*k,.3*k)
    b(wood,0,3.63,0,.17,.17,snow?2.7:2.94,pi/4)
    // Flower boxes, a knocker, a lintel: what a front has within arm's reach.
    for(const s of S)for(let j=0;j<4;j++){
      const u=s*.897+(j-1.5)*.17
      draw('bud',snow?0x4f8b80:0x3f9a56,x+u*k,.985*k,z+1.24*k,.24*k,.18*k,.22*k)
      draw('bud',snow?ice:[red,gold,cream,0xff91aa][(j+(s>0))%4],x+u*k,1.06*k,z+(1.27+.03*(j%2))*k,.13*k,.12*k,.13*k)
    }
    b(wood,0,1.87,1.2,.98,.13,.2)
    b(oak,0,.13,1.341,1.162,.258,.634)
    disc(ink,x,2.665*k,z+1.12*k,.539*k,.091*k,.539*k,0,0,pi/2)
    disc(lamp,x,2.665*k,z+1.19*k,.389*k,.061*k,.389*k,0,0,pi/2)
  }
  house(-8.14,-7.014,.953,red)
  house(-4.75,-7.059,.764,roof)
  house(2.033,-7.063,.779,woods?0x388776:red)
  house(9.475,-7.092,.762,roof)

  // The waterfront and an animated landmark on the right.
  const lx=5.63,lz=-6.099
  shade(lx,lz,3.98,2.539)
  disc(ink,lx,.12,lz,3.22,.24,2.44);disc(0x3a4f74,lx,.27,lz,2.86,.2,2.2)
  taper(ivory,lx,1.477,lz,2.41,2.583,2.123)
  box(wood,lx,.826,lz+.994,.77,1.162,.19)
  for(const s of S)box(0x7b432a,lx+s*.13,.8,lz+1.085,.03,1.02,.02)
  draw('bud',gold,lx+.24,.8,lz+1.11,.09,.09,.08);disc(ink,lx,1.4,lz+.985,.98,.2,.62,0,0,pi/2)
  box(ink,lx,1.418,lz+.992,1.113,.154,.44)
  for(const s of S){
    box(ink,lx+s*.703,1.215,lz+.758,.381,.564,.153,s*.551)
    box(lamp,lx+s*.724,1.215,lz+.819,.254,.433,.088,s*.551)
  }
  if(port){
    taper(red,lx,1.923,lz,2.063,.639,1.826)
    disc(ink,lx,2.811,lz,2.504,.239,2.413)
    disc(lamp,lx,3.254,lz,1.38,.784,1.349)
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      box(ink,lx+.714*Math.sin(a),3.254,lz+.714*Math.cos(a),.101,.784,.094)
    }
    for(let i=0;i<22;i++){
      const a=i*TAU/22;draw('post',ivory,lx+1.18*sin(a),3.07,lz+1.13*cos(a),.045,.3,.045)
    }
    draw('hoop',ivory,lx,3.22,lz,2.52,2.42,1,0,0,pi/2);draw('hoop',ivory,lx,3.07,lz,2.52,2.42,.7,0,0,pi/2)
    disc(ink,lx,3.61,lz,1.62,.12,1.6);cone(red,lx,3.96,lz,2.1,.76,2.1)
    draw('orb',gold,lx,4.38,lz,.2,.2,.2);draw('post',ink,lx,4.55,lz,.04,.36,.04)
  }else if(woods){
    cone(red,lx,3.103,lz,2.921,1.291,2.793)
    disc(wood,lx,2.5,lz,2.767,.207,2.721);draw('orb',gold,lx,3.76,lz,.22,.22,.22)
  }else{
    disc(ink,lx,2.451,lz,2.895,.391,2.693)
    draw('dome',roof,lx,2.6,lz,2.6,2.7,2.5)
    for(let i=0;i<7;i++){
      const a=(i/6-.5)*2.7;for(let j=0;j<5;j++){const q=.12+j*.25,m=cos(q)*1.29;box(ice,lx+m*sin(a),2.6+1.34*sin(q),lz+.96*m*cos(a),.035,.36,.05,a,0,-q)}
    }
    disc(ice,lx,2.68,lz,2.68,.1,2.56);draw('orb',gold,lx,3.98,lz,.2,.2,.2)
    disc(oak,lx+.775,3.554,lz+.557,.784,2.189,.784,0,-1.099)
    disc(ink,lx+1.702,4.027,lz+.557,.963,.302,.963,0,-1.099)
    disc(0x7ef5e0,lx+1.864,4.108,lz+.557,.721,.052,.721,0,-1.099)
  }
  for(const x of (port?[-6.9,.12,7.36]:[.12])){
    box(wood,x,-.16,9.73,2.36,.349,5.63)
    for(let j=0;j<12;j++)box(j%3?oak:0xc57948,x,.017,7.243+j*.443,2.329,.078,.422)
    for(const s of S)for(const z of [7.4,9.77,12.075]){
      disc(wood,x+s*1.092,.041,z,.309,1.549,.303)
      disc(ivory,x+s*1.092,.697,z,.334,.136,.346)
    }
  }
  for(const s of S)for(const i of [0,1,2]){
    const x=s*(2.14+i*1.57),z=6.299
    box(wood,x,.37,z,.151,.748,.153)
    if(i<2)for(const h of [.223,.513]) box(oak,x+s*.788,h,z,1.58,.108,.103)
  }
  function lamppost(x,z){
    shade(x,z,.77)
    draw('post',ink,x,.74,z,.132,1.48,.132)
    draw('taper',ink,x,.149,z,.36,.3,.36)
    disc(gold,x,1.421,z,.315,.113,.315)
    box(lamp,x,1.724,z,.352,.543,.357)
    cone(ink,x,2.164,z,.703,.369,.673)
    draw('bud',gold,x,2.38,z,.11,.13,.11)
    for(const s of S) box(ink,x+.172*s,1.734,z+.173,.044,.567,.044)
  }
  for(const x of [-9.79,-3.063,3.448,9.71])lamppost(x,-5.918)
  for(const x of [-9.78,9.78])lamppost(x,5.891)
  for(let i=0;i<3;i++){
    const x=-2.56+i*1.27
    for(const s of S) box(wood,x+s*.387,.461,-6.483,.098,.913,.099)
    box(oak,x,.603,-6.381,1.196,.571,.768)
    box(wood,x,.84,-6.09,1.16,.07,.12)
    for(let j=0;j<11;j++)draw('bud',[[red,0xff8151],[0x8ecf52,gold],[0xff9a34,ivory]][i][j%2],x+(j%6-2.5)*.18+(j>5?.09:0),.93+(j>5?.06:0),-6.13-(j>5?.17:0),.17,.17,.17)
    for(let j=0;j<5;j++){
      box(j%2?cream:accent,x+(j-2)*.253,1.208,-6.383,.254,.105,1.041,0,0,.127)
      draw('post',j%2?cream:accent,x+(j-2)*.253,1.135,-5.87,.25,.05,.17,0,0,pi/2)
    }
  }
  flush()
  const shadeMat=new T.MeshBasicMaterial({color:0x152338,transparent:true,opacity:.27,depthWrite:false,vertexColors:true})
  // Alpha held by the vertices: a dark middle that thins out to nothing.
  const pool=new T.BufferGeometry()
  {
    const pos=[0,0,0],nor=[0,1,0],col=[1,1,1,1],idx=[]
    for(let k=1;k<5;k++)for(let i=0;i<=32;i++){
      const a=i/32*TAU,m=[0,.28,.42,.52,.62][k]
      pos.push(sin(a)*m,0,cos(a)*m);nor.push(0,1,0);col.push(1,1,1,[1,.95,.66,.28,0][k])
      if(i<32){const p=(k-1)*33+i-32,q=k*33+i-32;idx.push(...(k===1?[0,q,q+1]:[p,q,q+1,p,q+1,p+1]))}
    }
    pool.setAttribute('position',new T.Float32BufferAttribute(pos,3));pool.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
    pool.setAttribute('color',new T.Float32BufferAttribute(col,4));pool.setIndex(idx)
  }
  const shadows=new T.InstancedMesh(pool,shadeMat,drops.length)
  drops.forEach(([x,z,w,d],i)=>{
    tmp.rotation.set(0,-.385,0)
    tmp.position.set(x,.05,z)
    tmp.scale.set(w,1,d)
    tmp.updateMatrix()
    shadows.setMatrixAt(i,tmp.matrix)
  })
  scene.add(shadows)
  const rotor=group(scene,lx,woods?2.387:3.202,lz+(woods?1.39:0))
  if(woods){
    for(let j=0;j<4;j++){
      const a=j*pi/2
      box(wood,-Math.sin(a),Math.cos(a),0,.136,2.224,.134,0,a)
      box(ivory,-1.36*Math.sin(a)+.255*Math.cos(a),1.36*Math.cos(a)+.255*Math.sin(a),-.064,.48,1.278,.062,0,a)
      for(let i=0;i<5;i++){const m=.86+i*.25;box(wood,-m*sin(a)+.25*cos(a),m*cos(a)+.25*sin(a),-.02,.54,.035,.05,0,a)}
      box(wood,-1.36*sin(a)+.5*cos(a),1.36*cos(a)+.5*sin(a),-.03,.045,1.32,.06,0,a)
      box(accent,-1.874*Math.sin(a)+.21*Math.cos(a),1.874*Math.cos(a)+.21*Math.sin(a),.002,.383,.166,.071,0,a)
    }
    disc(gold,0,0,.126,.467,.252,.458,0,0,pi/2)
  }else if(port){
    box(cream,0,0,.715,.485,.391,.089,0,0,0,false)
    box(cream,0,0,-.715,.485,.391,.089,0,0,0,false)
  }else{
    draw('hoop',gold,0,.47,0,3.39,3.39,1.091,0,.163,1.264)
    stone(cream,1.55,.47,0,.286,.286,.286)
  }
  flush(rotor)
  const upgrades=[]
  for(let j=1;j<=3;j++){
    const g=group()
    const xa=[0,-9.715,-3.076,3.45][j],xb=[0,-3.076,3.45,9.711][j]
    for(let i=0;i<13;i++){
      const t=i/12, x=xa+(xb-xa)*t, h=2.171-.618*Math.sin(t*pi)
      box(ink,x,h,-5.91,.558,.034,.037,0,-.295*Math.cos(t*pi))
      if(i&&i<12) draw('pennant',[red,accent,ivory,gold][i%4],x,h-.25,-5.9,.44,.5,.4,0,-.295*cos(t*pi))
    }
    flush(g)
    upgrades.push(g)
  }
  const boat=group(scene,4,-.562,9.64)
  if(port){
    draw('hull',red,0,.08,0,2.966,.72,1.36);draw('rail',ivory,0,.08,0,2.966,.72,1.36);draw('decking',oak,0,.08,0,2.93,.72,1.3)
    draw('post',ink,0,1.27,0,.075,2.3,.075);draw('post',wood,-.45,.49,.03,.05,1,.05,0,pi/2);draw('bud',gold,0,2.44,0,.12,.12,.12)
    draw('sail',cream,-.05,.55,-.02,.98,1.78,.9,pi);draw('sail',accent,.07,.5,.02,.78,1.66,.8)
    draw('pebble',wood,.86,.36,0,.34,.16,.5);draw('pebble',ivory,-1,.38,0,.4,.2,.42)
  }else{
    for(let i=0;i<17;i++){
      const x=(i%2?1:-1)*(2.35+rand()*9.52)-4,z=rand()*3-1.6
      if(snow)draw('floe',ice,x,-.1,z,1.72,.2,1.16,i*.9)
      else{
        draw('lily',i%3?0x1f8a68:0x2f9c62,x,-.07,z,1.1,.07,.98,i*1.7)
        if(i%3!==1)draw('lotus',i%2?0xff91aa:0xffc2d0,x+.1,.04,z,.46,.36,.46,i)
      }
    }
  }
  flush(boat)
  const flock=[]
  for(let i=0;i<3;i++){
    const gull=group()
    draw('orb',cream,0,0,0,.44,.13,.14);draw('orb',cream,.2,.045,0,.14,.12,.12);draw('bud',gold,.29,.035,0,.1,.04,.05)
    draw('pebble',ink,-.24,.01,0,.13,.03,.12)
    for(const s of S)draw('bud',ink,.235,.065,s*.05,.026,.026,.026)
    flush(gull)
    gull.userData.wings=S.map(s=>{const w=group(gull);draw(s>0?'wingR':'wingL',cream,0,.03,s*.02,1,1,1);flush(w);return [w,s]})
    flock.push(gull)
  }

  function mesh(parent,geo,mat,x,y,z,w,h,d){
    const obj=new T.Mesh(geo,mat)
    obj.position.set(x,y,z);obj.scale.set(w,h,d)
    parent.add(obj)
    return obj
  }
  const glow=new T.MeshBasicMaterial({color:accent})
  const hot=new T.MeshBasicMaterial({color:0xfff1a4})
  const alert=new T.MeshStandardMaterial({color:0xff543e,emissive:0x8e190b})
  const ally=new T.MeshStandardMaterial({color:accent,emissive:new T.Color(accent).multiplyScalar(.41)})
  const shadow=new T.MeshBasicMaterial({color:0x152338,transparent:true,opacity:.42,depthWrite:false,vertexColors:true})
  function ground(){
    return mesh(scene,pool,shadow,0,.061,0,1.3,1,.82)
  }
  // Story props are driven by the two answers, never by the stage or the
  // amount of trust earned later. The first reveal waits for the dialogue to
  // close; reinstating a save restores the settled state without a second launch.
  const clamp=x=>Math.max(0,Math.min(1,x))
  const ease=x=>{const f=clamp(x);return f*f*(3-2*f)}
  const branch=[0,1].map(i=>({choice:friends[i].helpButton==='B'?1:0,since:null}))
  const initial=[false,false]
  function response(s,t,i){
    const b=branch[i],on=s.answers?.[i]===b.choice
    if(!on)b.since=null
    else if(!initial[i])b.since=t-8
    else if(b.since===null&&s.mode==='walk')b.since=t
    initial[i]=true
    return b.since===null?0:ease((t-b.since)/1.44)
  }
  // Lit windows and lamplight projected onto the path. The lamp halos face
  // the camera, so their visible radii stay stable through the orthographic view.
  const panel=new T.PlaneGeometry(2,2)
  function bloom(x,y,z,color,w,h,intensity,flat=false){
    const mat=new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      uniforms:{tone:{value:new T.Color(color)},opacity:{value:intensity}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform vec3 tone;uniform float opacity;void main(){float a=1.-smoothstep(0.,1.,length(v-.5)*2.);gl_FragColor=vec4(tone,a*a*opacity);}'
    })
    const plane=mesh(scene,panel,mat,x,y,z,w,h,1)
    plane.rotation.x=flat?-pi/2:-pitch
    return plane
  }
  for(const [x,z] of [[-9.79,-5.918],[-3.063,-5.918],[3.448,-5.918],[9.71,-5.918],[-9.78,5.891],[9.78,5.891]]){
    bloom(x,1.813,z+.27,0xffcb69,1.02,1.13,.53)
    bloom(x,.079,z,0xffdb78,1.89,1.77,.27,true)
  }
  const scatter=new T.InstancedMesh(shapes.gem,basic,28)
  const sparks=[]
  for(let i=0;i<scatter.count;i++){
    sparks.push([rand()*24-12,rand()*12-6,rand()*TAU])
    scatter.setColorAt(i,tint.set(snow?ice:port?cream:i%3?0xffbe53:0xff8151))
  }
  scatter.frustumCulled=false;scene.add(scatter)
  const neighbors=[]
  for(const [i,x] of [-3.61,3.54].entries()){
    const b=group(),z=i?-.56:.57,bird=group(b)
    const coat=snow?0x405479:port?ivory:i?red:0xffb521
    stone(coat,0,.26,0,.51,.39,.39)
    stone(coat,.167,.41,0,.33,.31,.33)
    stone(ink,.233,.445,.137,.064,.071,.061)
    stone(gold,.357,.367,0,.225,.089,.111)
    for(const dir of S){
      stone(ink,-.22,.31,dir*.061,.26,.092,.13,0,-.34)
      box(oak,dir*.091,.081,.013,.043,.157,.046)
    }
    flush(bird)
    const wings=group(b)
    for(const dir of S)stone(ink,-.053,.29,dir*.177,.336,.13,.142)
    flush(wings)
    neighbors.push({b,x,z,wings})
  }
  function life(s,t,dt){
    const slow=1-Math.exp(-7*Math.min(dt||1/60,.14))
    for(const {b,x,z,wings} of neighbors){
      const dx=x-s.x,dz=z-Z(s.y),avoid=clamp((2.44-Math.hypot(dx,dz))/.99)
      const n=b.userData
      n.away=(n.away||0)+(avoid-(n.away||0))*slow
      const dir=x<0?-1:1,flap=n.away
      b.position.set(x+dir*1.41*flap,.069+flap*(1.12+.071*Math.sin(t*16)),z-.91*flap)
      b.rotation.y=dir>0?pi:0
      b.rotation.z=Math.sin(t*2.7+dir)*.074
      wings.rotation.x=flap*.83*Math.sin(t*18)
    }
    sparks.forEach(([x,z,a],i)=>{
      const q=(t*(snow?.21:.137)+a)%1,r=snow?.071:port?.056:.096
      const far=port?8.21+Math.abs(z)*.44:z
      tmp.position.set(x+.38*Math.cos(a+t),port?-.618:.31+3.84*(1-q),far)
      tmp.rotation.set(t+a,i,port?pi/2:t+a)
      tmp.scale.set(r*(port?.33:1),r*(port?4.6:1.55),r*.62).multiplyScalar(Math.sin(pi*q))
      tmp.updateMatrix();scatter.setMatrixAt(i,tmp.matrix)
    })
    scatter.instanceMatrix.needsUpdate=true
  }
  // A foreground prop must not swallow a player walking behind it. Give only
  // those meshes a local material; shared village instances stay opaque.
  function clearance(objects,x,radius){
    const materials=[]
    for(const obj of objects)obj.traverse(o=>{
      if(!o.isMesh)return
      const m=o.material.clone()
      o.material=m
      materials.push(m)
    })
    return s=>{
      const a=1-.78*ease((radius-Math.abs(x-s.x))/.73)*ease((-s.y-1.11)/.74)
      for(const m of materials){
        m.opacity=a
        m.transparent=a<1
        m.depthWrite=a===1
      }
      return a
    }
  }
  function harborDetails(){
    const launch=group()
    draw('hull',red,0,.06,0,2.42,.66,1.12);draw('rail',ink,0,.06,0,2.42,.66,1.12);draw('decking',oak,0,.06,0,2.4,.66,1.08)
    for(const d of S){
      box(wood,d*.44,.3,0,.21,.07,.98)
      draw('tyre',ink,d*.51,.1,.6,.34,.34,.4,0,0,-.4);box(ivory,d*.51,.27,.55,.035,.16,.035)
    }
    box(ink,-.79,.75,0,.061,1.02,.054)
    box(red,-.99,1.073,.003,.411,.254,.05)
    flush(launch)
    const wake=group(launch)
    for(const d of S)for(let k=0;k<4;k++)draw('orb',ice,-1.13-k*.246,.033,d*(.29+k*.079),.34,.02,.07,-d*.29,0,0,false)
    flush(wake)
    const whales=[0,1].map(i=>{
      const g=group(),color=i?0x6982a1:0x354977
      draw('orb',color,0,.044,0,1.84,.96,1.11)
      draw('orb',0x9bd5ed,-.13,-.085,.14,1.67,.66,1)
      draw('orb',ink,-.498,.239,.405,.159,.165,.14)
      draw('orb',ice,-.515,.273,.462,.056,.059,.055)
      draw('orb',color,.77,.145,0,.81,.41,.42,0,.23)
      for(const d of S)draw('orb',color,1.02,.36,d*.188,.39,.165,.53,d*.45,.67)
      flush(g)
      const spray=group(g,-.21,.42,0)
      for(let j=0;j<6;j++)for(const d of S){
        const q=j/6
        draw('orb',ice,d*.44*q*q,2.38*q*(1.34-q),.04*d,.102,.164,.108)
      }
      flush(spray)
      return {g,spray}
    })
    const lampGlow=bloom(lx,3.62,lz+.71,0xffda73,1.99,1.68,.64)
    return (a,b,t)=>{
      launch.position.set(-5.09+a*2.12+.077*Math.sin(t*1.1),-.528+.069*Math.sin(t*2),8.35+a*.71)
      launch.rotation.y=-.09-.13*Math.sin(t*.92)
      launch.rotation.z=.049*Math.sin(t*2);wake.visible=a>0&&a<1
      whales.forEach(({g,spray},i)=>{
        const lift=.12*Math.sin(t*1.74+i*.71)
        g.visible=b>.02;g.position.set(i?11.04:9.51,-1.71+b*1.22+lift,8.37+i*.53)
        g.scale.setScalar(i?.614:1.02)
        const q=((t+i*.63)%2.87)/2.87
        spray.scale.setScalar(.41+.78*Math.sin(pi*q))
        spray.rotation.z=.12*Math.sin(t+i)
      })
      lampGlow.material.uniforms.opacity.value=.48+.31*Math.cos(t*1.686)
    }
  }
  function groveDetails(){
    const cx=-4.15,cz=4.44,hearth=group(),pots=group()
    for(const d of S)disc(wood,cx,.202,cz, .269,1.69,.258,d*.66,pi/2)
    for(let i=0;i<11;i++)stone(0x736962,cx+.9*Math.cos(i*.571),.19,cz+.72*Math.sin(i*.571),.42,.356,.41)
    taper(ink,cx,.833,cz,1.64,.736,1.43,0,pi)
    disc(wood,cx,1.23,cz,1.688,.092,1.5)
    disc(0xd19c69,cx,1.281,cz,1.534,.076,1.33)
    for(const d of S)draw('hoop',ink,cx+d*.85,1.04,cz,.5,.5,.89)
    flush(hearth)
    for(let i=0;i<4;i++){
      const x=7.89+i*.52
      taper(0xb55235,x,.24,4.6,.49,.471,.49,0,pi)
      disc(0xc9653f,x,.45,4.6,.5,.09,.5);disc(0x5a3524,x,.475,4.6,.42,.08,.42)
    }
    flush(pots)
    const flames=group(scene,cx,.31,cz+.59)
    for(let j=-2;j<=2;j++)draw('flame',j%2?0xff7a30:gold,.2*j,.02-.03*abs(j),.04*(j%2),.42,.95-.17*abs(j),.4,0,-.1*j,0,false)
    flush(flames)
    const fire=bloom(cx,.53,cz+1.18,0xff9031,2.03,1.66,.94)
    const smoke=[]
    for(let i=0;i<7;i++){
      const mat=new T.MeshBasicMaterial({color:cream,transparent:true,opacity:.43,depthWrite:false,vertexColors:true})
      const puff=mesh(scene,pool,mat,cx,1.21,cz,.22,.21,.21);puff.rotation.x=pi/2-pitch;smoke.push(puff)
    }
    const garden=group(scene,8.69,.516,4.6)
    for(let i=0;i<4;i++){
      const x=i*.52-.8,h=i%2?.91:.62
      disc(pine,x,h*.5,0,.079,h,.071)
      for(let d of S)draw('blade',d>0?0x9dda39:0x378942,x+d*.12,h-.24+.102*d,0,.2,.42,.3*d,.5,-d*.8)
      draw('daisy',i%2?gold:red,x,h+.02,.04,.52,.6,.52,i,0,.5)
    }
    flush(garden)
    const embers=clearance([hearth,flames],cx,1.86),plants=clearance([pots,garden],8.69,1.85)
    return (a,b,t,s)=>{
      const visibility=embers(s);plants(s)
      flames.visible=fire.visible=a>.001;flames.scale.y=a*(1+.19*Math.sin(t*14))
      fire.material.uniforms.opacity.value=visibility*a*(.76+.08*Math.sin(t*11))
      smoke.forEach((v,i)=>{
        const q=(t*.47+i/7)%1
        v.visible=a>.01;v.position.set(cx+.63*q+.11*Math.cos(i+t*2),1.31+1.96*q,cz)
        v.material.opacity=visibility*a*.68*(1-q)
        v.scale.setScalar(.3+.75*q)
      })
      garden.visible=b>.001;garden.scale.y=b;garden.rotation.z=.036*Math.cos(t*3)
    }
  }
  function summitDetails(){
    const plane=group(scene,-4.01,.57,4.48),prop=group(plane,1.4,0,0),frost=group(plane)
    draw('orb',red,-.05,0,0,2.8,.8,.76);draw('taper',red,-.86,.03,0,.5,1.2,.44,0,pi/2)
    disc(ink,1.05,0,0,.66,.34,.66,0,pi/2);disc(gold,1.24,0,0,.6,.1,.6,0,pi/2);draw('orb',0x7ae1f0,.24,.36,0,.92,.6,.5)
    draw('hoop',ink,.24,.36,0,.62,.62,1.1,pi/2);for(const d of S)draw('hoop',gold,-.42,.02,d*.36,.3,.3,.8)
    draw('pebble',red,-1.2,.34,0,.52,.74,.11,0,.3);draw('pebble',cream,-1.21,.42,0,.47,.13,.13,0,.3)
    draw('pebble',red,-1.18,.14,0,.56,.1,1.44);draw('pebble',gold,.16,.02,0,.86,.16,3.1)
    for(const d of S){
      box(ink,.58,-.332,d*.32,.076,.571,.081)
      disc(ink,.58,-.461,d*.32,.32,.14,.32,0,0,pi/2)
      draw('pebble',red,.16,.02,d*1.24,.875,.17,.16);draw('post',ink,.38,-.2,d*.55,.04,.5,.04,0,0,d*.9)
    }
    flush(plane)
    draw('orb',red,-.05,0,0,.44,.3,.3);for(const d of S)draw('pebble',ink,.02,d*.42,0,.06,.8,.15,d*.5)
    flush(prop)
    for(let i=-2;i<=2;i++)stone(ice,.103,.16,i*.578,.99,.42,.71)
    stone(ice,.26,.59,0,1.12,.34,.92)
    flush(frost)
    const shade=ground();shade.position.set(-4,.076,4.51);shade.scale.set(3,1,1.6)
    const pole=group(scene,8.52,.04,4.89)
    disc(wood,0,.76,0,.107,1.53,.1)
    draw('hoop',gold,0,1.49,0,.348,.348,.84)
    flush(pole)
    const kite=group(pole),thread=group(pole)
    const facets=new T.BufferGeometry(),vertices=[],colors=[]
    for(const d of S)for(const h of S){
      vertices.push(0,.07,.155,d*.87,.07,0,0,h>0?.81:-.94,0)
      const tone=new T.Color(h>0?d>0?gold:0xff9a34:d>0?0xfd5736:0xd43a3e)
      for(let j=0;j<3;j++)colors.push(tone.r,tone.g,tone.b)
    }
    facets.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    facets.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh(kite,facets,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}),0,0,0,1,1,1)
    box(ivory,0,0,.181,.042,1.82,.051)
    box(ivory,0,.071,.181,1.78,.047,.051)
    for(let j=0;j<3;j++)box(j%2?gold:red,-.079*j,-.97-j*.193,.052,.245,.097,.083,0,.14*j)
    flush(kite)
    box(cream,0,.5,0,.042,1,.038);flush(thread)
    const flight=clearance([plane],-4.1,2.13),rigging=clearance([pole],9.29,1.27)
    return (a,b,t,s)=>{
      flight(s);rigging(s)
      plane.position.y=.69+a*(.23+.065*Math.sin(t*4));plane.position.x=-4.1+.36*a*Math.sin(t)
      plane.rotation.y=-.23+.045*Math.sin(t*.91);plane.rotation.z=.09+a*.071*Math.sin(t*3.1)
      shade.position.x=plane.position.x
      frost.visible=a<1;frost.scale.setScalar(Math.max(.01,1-a))
      prop.rotation.x=t*(.39+a*21)
      const x=.2+.86*b+.24*Math.sin(t*1.31),y=1.61+b*(1.97+.19*Math.sin(t*2.78))
      kite.position.set(x,y,0);kite.rotation.z=.29*Math.sin(t*1.74)
      thread.position.y=1.47;thread.rotation.z=-Math.atan2(x,y-1.47)
      thread.scale.y=Math.hypot(x,y-1.47)
    }
  }
  const details=port?harborDetails():woods?groveDetails():summitDetails()
  const feet=ground()
  const people=[...friends.slice(0,2),rival].map(({kind,color},i)=>{
    const g=group(), npc=actor(kind,color), shade=ground()
    g.add(npc)
    npc.scale.setScalar(i===2?1.194:1.021)
    const ring=mesh(g,shapes.hoop,i===2?alert:glow,0,.096,0,1.673,1.673,1.186)
    ring.rotation.x=pi/2
    const flag=group(g)
    mesh(flag,shapes.gem,i===2?alert:ally,0,0,0,.38,.593,.38)
    mesh(flag,shapes.gem,hot,0,.022,.014,.194,.637,.179)
    return {g,npc,shade,ring,flag}
  })
  return function update(s,t,dt){
    const first=response(s,t,0),second=response(s,t,1)
    details(first,second,t,s)
    life(s,t,dt)
    hero.userData.mood=s.mode==='talk'?'listen':s.mode==='reply'?(s.trust?.[s.speaker]?'glad':'doubt'):s.near===2?'brave':'idle'
    hero.position.set(s.x,0,Z(s.y))
    hero.rotation.y=(s.facing||1)*.719
    hero.userData.speed=Math.min(1,Math.abs(s.speed||0))
    feet.visible=hero.visible
    feet.position.set(s.x,.061,Z(s.y))
    for(let i=0;i<people.length;i++){
      const {g,npc,shade,ring,flag}=people[i],p=s.people[i],near=s.near===i
      g.position.set(p.x,0,Z(p.y))
      shade.position.set(p.x,.061,Z(p.y))
      const talking=s.speaker===i&&(s.mode==='talk'||s.mode==='reply')
      const happy=i<2&&(s.trust?.[i]||0)>0
      npc.userData.mood=talking&&s.mode==='reply'?(happy?'glad':'doubt'):i===2?(near?'brave':'doubt'):near||talking?'listen':happy?'glad':'idle'
      const look=near||talking?Math.max(-1.21,Math.min(1.21,Math.atan2(s.x-p.x,Z(s.y-p.y)))):(p.x>0?-.393:.393)+.112*Math.sin(t*.77+i)
      npc.rotation.y+=(look-npc.rotation.y)*(1-Math.exp(-11*Math.min(dt||1/60,.14)))
      const jump=talking&&happy?.103*Math.max(0,Math.sin(t*5.7)):0
      npc.position.y=jump
      animate(npc,i===2?2:Math.min(2,s.trust?.[i]||0),t+i*1.41)
      flag.visible=hero.visible&&!talking&&(near||!s.visited[i])
      flag.position.y=(i===2?2.789:2.536)+.105*Math.sin(t*3+i)
      flag.rotation.y=t*1.72+i
      flag.scale.setScalar(near?1.69:1)
      ring.visible=hero.visible&&(near||i===2)
      ring.scale.setScalar(near?2.29+.126*Math.sin(t*4):1.636)
      if(near)ring.material=hot
      else ring.material=i===2?alert:glow
    }
    upgrades.forEach((g,i)=>g.visible=s.stage>i)
    if(woods)rotor.rotation.z=t*.455
    else rotor.rotation.y=t*.843
    boat.position.y=-.562+.038*Math.cos(t*1.89)
    if(port){
      boat.rotation.z=.063*Math.sin(t*2.47)
      boat.position.x=4.123+.37*Math.sin(t*.72)
    }
    flock.forEach((g,i)=>{
      g.position.set(((t*1.52+14+i*.873)%29)-14,3.682+.23*Math.sin(t*2+i)+i*.177,-4.915-i*.465)
      g.rotation.z=.1*Math.sin(t*3.1+i)
      for(const [w,s] of g.userData.wings)w.rotation.x=s*(.02-.42*Math.sin(t*7.3+i*2))
    })
  }
}
