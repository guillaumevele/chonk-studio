import {softBox,softRod,softStone} from './soft.js';
import {advice,other} from './bloom.js';
import {animate} from './actor.js';

export function view({scene,camera,hero,actor,THREE:T,c}){
  const {sin,cos,PI,abs}=Math,tau=2*PI;
  let seed=c.seed;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  camera.position.set(1.7,30,24);camera.lookAt(0,.35,0);
  const water=new T.ShaderMaterial({
    uniforms:{t:{value:0},spring:{value:0},season:{value:0}},
    vertexShader:`varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float t,spring,season;
    void main(){
      vec2 q=p*vec2(1.4,2.4);
      float u=sin(q.x+sin(q.y*.7+t*.4))+sin(q.y+t*.6+cos(q.x*.64));
      float a=sin(1.8*q.y+u*1.6+t*.43)+cos(q.x+u+q.y*.5);
      float f=smoothstep(.15,1.,length(p/vec2(12.,9.))+.07*u);
      vec3 col=mix(vec3(.012,.065,.16),vec3(.02,.38,.43),f);
      if(season==1.)col=mix(vec3(.06,.03,.19),vec3(.33,.21,.56),f);
      if(season==2.)col=mix(vec3(.01,.13,.17),vec3(.09,.49,.32),f);
      col+=vec3(.04,.12,.12)*(.6+.2*u+spring);
      col+=vec3(.32,.54,.43)*smoothstep(1.84,2.,a)*(.12+f*.75);
      gl_FragColor=vec4(col,1.);
    }`
  });
  const pond=new T.Mesh(new T.PlaneGeometry(50,50),water);
  pond.rotation.x=-PI/2;pond.position.y=-.31;scene.add(pond);
  // Garden shapes. Every vertex carries a shade that multiplies the tint of the
  // instance: lit tips, dark hearts, veins and patches cost no extra material.
  const hash=i=>{const f=sin(i*127.1+3.7)*43758.545;return f-Math.floor(f)};
  const weave=(pos,nor,col,idx)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.setIndex(idx);if(!nor)g.computeVertexNormals();return g;
  };
  // f(u,v) gives [x,y,z,shade]; `loop` closes the seam between u=0 and u=1.
  function sheet(us,vs,f,loop){
    const U=Array.isArray(us)?us:Array.from({length:us+1},(_,i)=>i/us),n=U.length,pos=[],col=[],idx=[];
    for(let j=0;j<=vs;j++)for(const u of U){
      const [x,y,z,k=1]=f(u,j/vs);pos.push(x,y,z);col.push(...(k.length?k:[k,k,k]));
    }
    for(let j=0;j<vs;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+n;idx.push(a,b,a+1,b,b+1,a+1)}
    const g=weave(pos,null,col,idx),N=g.attributes.normal;
    if(loop)for(let j=0;j<=vs;j++){
      const a=j*n,b=a+n-1,q=['getX','getY','getZ'].map(k=>N[k](a)+N[k](b)),l=Math.hypot(...q)||1;
      for(const i of [a,b])N.setXYZ(i,q[0]/l,q[1]/l,q[2]/l);
    }
    return g;
  }
  function join(...parts){
    const pos=[],nor=[],col=[],idx=[];
    for(const g of parts){
      const o=pos.length/3;
      for(const [k,a] of [['position',pos],['normal',nor],['color',col]])for(const v of g.attributes[k].array)a.push(v);
      for(const i of g.index.array)idx.push(i+o);g.dispose();
    }
    return weave(pos,nor,col,idx);
  }
  const plain=(g,f=()=>1)=>{
    const P=g.attributes.position,col=[];
    for(let i=0;i<P.count;i++){const k=f(P.getX(i),P.getY(i),P.getZ(i));col.push(k,k,k)}
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g;
  };
  // Leaves laid like shingles on a ball or a cushion, lit as one soft volume.
  function leafy(n,size,low,flat,from){
    const pos=[],nor=[],col=[],idx=[],N=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),q=new T.Vector3();
    for(let i=0;i<n;i++){
      const y=1-(i+.5)/n*(1-low),r=Math.sqrt(1-y*y),a=i*2.39996,s=size*(.72+hash(i)*.6);
      N.set(r*cos(a),y,r*sin(a));A.set(hash(i+90)-.5,-.55-hash(i+40)*.5,hash(i+70)-.5).addScaledVector(N,-A.dot(N)).normalize();
      B.crossVectors(N,A);const o=pos.length/3,k=from+(1.16-from)*(.5+.5*y)+(hash(i+20)-.5)*.16;
      for(const [u,v,h,c] of [[-.6,0,.93,.84],[-.2,-.46,1,.95],[.5,-.38,1.03,1.03],[.9,0,1.02,1.09],[.5,.38,1.03,1.03],[-.2,.46,1,.95]]){
        q.copy(N).multiplyScalar(h).addScaledVector(A,u*s).addScaledVector(B,v*s);
        pos.push(q.x,q.y*flat,q.z);q.copy(N).addScaledVector(A,u*.16).addScaledVector(B,v*.2).normalize();
        nor.push(q.x,q.y,q.z);col.push(k*c,k*c,k*c);
      }
      for(const [a,b] of [[1,2],[2,3],[3,4],[4,5]])idx.push(o,o+a,o+b);
    }
    return weave(pos,nor,col,idx);
  }
  // Blunt lumps, so that no outline is ever a clean circle.
  const lump=(a,b)=>.05*sin(a*3+b*4)+.035*sin(a*5-b*7+1)+.02*sin(a*8+b*3);
  const blade=sheet([0,.25,.46,.5,.54,.75,1],6,(u,f)=>{
    const v=u*2-1,w=sin(PI*Math.pow(f,.62))*(1-.25*f)+.05*(1-f);
    return [f*2-1,1.5*sin(f*2.5)-.9-.75*abs(v)*w,v*w,(.62+.5*f)*(abs(v)<.1?1.28:1)];
  });
  const petalForm=sheet(4,6,(u,f)=>{
    const v=u*2-1,w=Math.pow(sin(PI*Math.pow(f,.85)),.7)*(.62+.38*f)+.1*(1-f);
    return [f*2-1,1.15*v*v*w+.95*f*f-.75,v*w,.74+.4*f-.1*(1-abs(v))*(1-f)];
  });
  // A lily pad: a dished leaf with a notch, thirteen veins and a rolled lip.
  const from=.24,span=tau-.44,veins=13,turns=[0];
  for(let k=0;k<veins;k++)for(const d of [-.24,-.07,0,.07,.24])turns.push((k+.5+d)/veins);
  turns.push(1);
  const reach=u=>{const d=Math.min(u,1-u)*span;return 1-.11*Math.exp(-d*d*90)+.012*sin(u*40)};
  const padForm=sheet(turns,4,(u,f)=>{
    const a=from+u*span,r=(.03+.97*f)*reach(u),k=abs((u*veins)%1-.5);
    const c=(k<.02?.78:k<.2?1:1.08)*(.9+.14*f),h=Math.exp(-f*2)*.56;
    return [sin(a)*r,1.1*f*f+(k<.02?.05:-.1*f),cos(a)*r,[c*(1-h),c*(1+h*.12),c*(1-h*.7)]];
  });
  const lipForm=sheet(52,4,(u,f)=>{
    const a=from+u*span,r=reach(u)*[.83,.88,.95,1,.97][f*4+.5|0],y=[.1,.9,1.15,.55,-1][f*4+.5|0];
    return [sin(a)*r,y,cos(a)*r,[.86,1.04,1.16,.96,.62][f*4+.5|0]];
  });
  // A bud with five folded petals, and the heart of an open lotus.
  const budForm=sheet(15,7,(u,f)=>{
    const a=u*tau,r=sin(PI*Math.pow(f,.6))*(1-.42*f)*(1+.13*abs(sin(a*2.5+f*2)));
    return [cos(a)*r,f*2-1,sin(a)*r,f<.3?[.38,.62,.3]:[1,.72+.3*f,.62+.36*f]];
  },true);
  const stamens=[sheet(12,4,(u,f)=>{const a=u*tau,r=sin(f*PI/2);return [cos(a)*r*.62,.5*cos(f*PI/2),sin(a)*r*.62,.95+.25*sin(f*13)]},true)];
  for(let i=0;i<14;i++){
    const a=i*2.4,r=.55+.4*hash(i),x=cos(a),z=sin(a);
    stamens.push(sheet(3,3,(u,f)=>{
      const b=u*tau,w=[.05,.035,.1,0][Math.round(f*3)],d=.45+(r-.05)*f;
      return [x*d-z*cos(b)*w,.1+.75*Math.pow(f,.8)+sin(b)*w,z*d+x*cos(b)*w,f>.5?1.15:.8];
    },true));
  }
  // A koi, nose towards +x: barred back, pale belly, eyes, fins; the tail swings.
  const orange=[1,.4,.22],koi=[sheet(10,14,(u,f)=>{
    const a=u*tau,x=1-2*f,r=Math.pow(sin(PI*Math.pow(Math.min(1,f*.93+.035),.66)),.72)*(1-.2*f);
    const bar=sin(f*17+sin(a)*1.4)>.35&&sin(a)>-.2;
    return [x,sin(a)*r*.62,cos(a)*r*.36,bar?orange:sin(a)<-.3?1.12:.98];
  },true)];
  for(const d of [-1,1]){
    koi.push(sheet(2,3,(u,f)=>[.42-f*.42-(u-.5)*.36*(1-f*.4),-.1-.2*f,d*(.27+f*.42),.82+.3*f]));
    koi.push(plain(new T.SphereGeometry(.075,8,6).translate(.74,.24,d*.235),()=>.03));
  }
  koi.push(sheet(4,2,(u,f)=>[.3-u*.75-f*.14,.52+f*(.34*sin(PI*(.15+u*.8)))-.08*u,0,[1,.62,.45]]));
  const tailForm=sheet(6,4,(u,f)=>{
    const v=u*2-1;return [1-f*(1.6+.5*abs(v)-.35*(1-abs(v))),.1*sin(v*9)*f,v*(.12+.82*f),.8+.35*f];
  });
  // Ice, bark, fluted marble, silk.
  function shard(){
    const pos=[],nor=[],col=[],idx=[],A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
    const ring=(k,r,y)=>[cos(k*tau/6)*r,y,sin(k*tau/6)*r];
    const face=(q,ks)=>{A.set(...q[0]);B.set(...q[1]).sub(A);C.set(...q[2]).sub(A);B.cross(C).normalize();
      if(B.x*A.x+B.z*A.z<0)B.negate();const o=pos.length/3;q.forEach((p,i)=>{pos.push(...p);nor.push(B.x,B.y,B.z);col.push(ks[i],ks[i],ks[i])});
      for(let i=2;i<q.length;i++)idx.push(o,o+i-1,o+i)};
    for(let k=0;k<6;k++){
      face([ring(k,.62,-1),ring(k,.95,.2),ring(k+1,.95,.2),ring(k+1,.62,-1)],[.62,.95,.95,.62]);
      face([ring(k,.95,.2),[.12,1,.05],ring(k+1,.95,.2)],[1.02,1.45,1.02]);
    }
    return weave(pos,nor,col,idx);
  }
  const bark=sheet(18,7,(u,f)=>{
    const a=u*tau,r=(.8+.42*Math.pow(1-f,4))*(1+.07*sin(a*6+f*2)+.04*sin(a*11-f*5));
    return [cos(a)*r,f*2-1,sin(a)*r,.72+.3*f+.2*sin(a*6+f*2)];
  },true);
  const flute=sheet(64,4,(u,f)=>{
    const a=u*tau,k=abs(sin(a*8)),r=(.9-.08*f+.05*sin(PI*f))*(.93+.07*k);
    return [cos(a)*r,f*2-1,sin(a)*r,(.74+.3*k)*(.82+.2*f)];
  },true);
  const cord=sheet(8,18,(u,f)=>{
    const a=u*tau,k=sin(a*2+f*26);return [cos(a)*(.8+.2*k),f*2-1,sin(a)*(.8+.2*k),.86+.16*k];
  },true);
  // Contact shadows fade out: alpha lives in the vertices of a plain disc.
  const pool=new T.CircleGeometry(1,28);
  {
    const pos=[0,0,0],col=[1,1,1,1],idx=[];
    for(let k=1;k<4;k++)for(let i=0;i<=32;i++){
      const a=i/32*tau,r=[0,.6,.85,1.12][k];pos.push(cos(a)*r,0,sin(a)*r);col.push(1,1,1,[1,1,.62,0][k]);
      if(i<32){const p=(k-1)*33+i-32,q=k*33+i-32;idx.push(...(k===1?[0,q+1,q]:[p,q+1,q,p,p+1,q+1]))}
    }
    pool.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    pool.setAttribute('normal',new T.Float32BufferAttribute(pos.map((v,i)=>i%3===1?1:0),3));
    pool.setAttribute('color',new T.Float32BufferAttribute(col,4));pool.deleteAttribute('uv');pool.setIndex(idx);
  }
  const geo={
    rock:plain(softStone(T,new T.DodecahedronGeometry(1),7,10),(x,y)=>.78+.24*y),
    moss:join(sheet(20,7,(u,f)=>{const a=u*tau,b=f*2,r=.95+.5*lump(a,b);return [sin(b)*cos(a)*r,cos(b)*r,sin(b)*sin(a)*r,1.02-.42*f]},true),leafy(26,.36,.2,1,.8)),
    tuft:join(sheet(18,10,(u,f)=>{const a=u*tau,b=f*PI,r=.93+.5*lump(a,b);return [sin(b)*cos(a)*r,cos(b)*r,sin(b)*sin(a)*r,.98-.5*f]},true),leafy(92,.36,-.6,1,.62)),
    blade,petal:petalForm,pad:padForm,lip:lipForm,bud:budForm,heart:join(...stamens),koi:join(...koi),tail:tailForm,
    ice:shard(),bark,flute,cord,pool,
    box:plain(softBox(T,2),(x,y)=>.93+.07*y),pillar:plain(softRod(T,.87,1,2,28)),
    under:plain(new T.CylinderGeometry(.97,.8,2,44,1,false,from+.03,span-.06),(x,y)=>.75+.25*y),
    gem:plain(new T.OctahedronGeometry(1)),pearl:plain(new T.SphereGeometry(1,12,8)),
    hoop:plain(new T.TorusGeometry(1,.035,4,36)),roll:plain(new T.TorusGeometry(1,.2,8,28)),dot:plain(new T.SphereGeometry(1,7,5))
  };
  const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),bright=new T.MeshBasicMaterial({vertexColors:true}),
    soft=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.62,depthWrite:false});
  const temp=new T.Object3D(),rgb=new T.Color(),groups=new Map();
  function batch(key,count=0,light=false){
    const material=key==='pool'?soft:light?bright:matte,items=[];
    let mesh,i=0;
    function build(n){
      mesh=new T.InstancedMesh(geo[key],material,n);mesh.frustumCulled=false;scene.add(mesh);
    }
    if(count)build(count);
    function draw(color,x,y,z,w,h=w,d=w,ry=0,rz=0,rx=0){
      temp.position.set(x,y,z);temp.rotation.set(rx,ry,rz,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();
      if(mesh){mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i++,rgb.set(color))}
      else items.push([temp.matrix.clone(),color]);
    }
    draw.end=()=>{
      if(!mesh){
        build(items.length);
        for(const [m,col] of items){mesh.setMatrixAt(i,m);mesh.setColorAt(i++,rgb.set(col))}
        items.length=0;
      }
      mesh.count=i;mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      i=0;
    };
    return draw;
  }
  for(const key of ['rock','moss','tuft','blade','bark','flute','box','roll','petal','heart','pillar'])groups.set(key,batch(key));
  const [rock,cushion,tuft,blades,trunk,flutes,box,roll,petal,heart,column]=groups.values();
  const moss=[0x147e68,0x184f50,0x42ae67,0x79be59],stone=[0x426771,0x728a8a,0x95aba0];
  function foliage(x,y,z,r){
    for(let k=0;k<8;k++){
      const a=k*tau/8+hash(k+x*3)*.5,h=r*(.45+rand()*.65);
      blades(pick(moss),x+.5*h*cos(a),y+.26*h,z-.5*h*sin(a),h*.68,h*.2,h*.2,a,.2+rand()*.6);
    }
  }
  function flower(x,y,z,r,col){
    const o=hash(x*7+z)*tau;
    for(let j=0;j<5;j++){
      const a=o+tau*j/5;
      petal(col,x+r*cos(a),y,z-r*sin(a),r,r*.42,r*.82,a,.3);
    }
    heart(0xffcd48,x,y+.02*r,z,.62*r);
  }
  // Berges à plusieurs niveaux, fougères et touffes de primevères.
  for(let i=0;i<320;i++){
    const a=rand()*tau,k=1+rand()*.48;
    const x=Math.sign(cos(a))*Math.pow(abs(cos(a)),.52)*10*k;
    const z=Math.sign(sin(a))*Math.pow(abs(sin(a)),.52)*7.5*k;
    const r=.42+rand(),y=(k-1)*(z<0?5:1.6)-.28;
    rock(pick(stone),x,y-.62,z,r*1.02,r*.75,r*1.02,a);
    cushion(pick(moss),x,y-.2,z,r,.46*r,r,a*3);
    if(i%2)foliage(x,y+.13,z,r);
    if(i%3===0)flower(x,y+.49,z,.09+rand()*.11,pick([0xff6075,0xffcb76,0xffefe3,0xbf98ff]));
  }
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=side*(8.9+j*1.2),z=-6+j*4.9;
      const h=j===2?1.3:3.3+rand();
      trunk(0x6a4258,x,h*.45,z,.46,h*.68,.5,j*2+side,.13*side);
      for(let i=0;i<5;i++){
        const a=tau*i/5;
        trunk(0x6a4258,x+cos(a)*.74,h*.84,z-sin(a)*.74,.19,1.35,.2,a,-.92);
        for(let l=0;l<5;l++){
          const r=.54+rand()*.86;
          // One hue a bough: neighbours of two colours looked torn where they met.
          rand();
          tuft((j===1?[0x235975,0x158181,0x46aa8e]:[0xad426a,0xf27581,0xffb49e])[(i+j+(side>0))%3],
            x+cos(a)*(1+rand()*1.5),h+.54+rand(),z-sin(a)*1.6,r,r*.78,r,i*2.1+l);
        }
      }
    }
    for(let i=0;i<4;i++){
      const x=side*(2.5+i*1.58),z=-7.65+rand()*.33,h=i?1+rand()*2:3;
      flutes(0x93a8a4,x,h/2,z,.5,h/2-.1,.5);
      box(0xb7bca2,x,.02,z,.64,.13,.64);roll(0xc6cab0,x,.21,z,.47,.47,.47,0,0,PI/2);
      roll(0xc6cab0,x,h-.24,z,.43,.4,.43,0,0,PI/2);column(0xb7bca2,x,h-.11,z,.6,-.09,.6);box(0xc6cab0,x,h+.05,z,.66,.1,.66);
      foliage(x,h+.22,z,.79);
      // Ivy winds down the shaft.
      for(let l=0;l<7;l++){
        const tint=pick(moss);
        for(const d of [0,1]){
          const a=.9*sin(l*.6)+d*.28,y=h-.2-l*.18-d*.09;
          blades(tint,x+.55*sin(a),y,z+.55*cos(a),.17,.05,.13,(l+d)%2?.5:2.6,-.5,.75);
        }
      }
    }
  }
  for(let j=0;j<15;j++){
    const a=j*PI/14;
    box(j===7?0xf9c066:pick(stone),2.52*cos(a),3+2.52*sin(a),-7.7,.35,.245,.46,0,a);
  }
  for(const item of groups.values())item.end();
  const under=batch('under',35),lips=batch('lip',35),pads=batch('pad',35),shade=batch('pool',48),petals=batch('petal',1400),
    glow=batch('gem',4,true),fil=batch('cord',80,true),ring=batch('hoop',214,true),pearls=batch('pearl',64,true),
    dust=batch('dot',330,true),closed=batch('bud',35),hearts=batch('heart',60),fish=batch('koi',6),tails=batch('tail',6),ice=batch('ice',16);
  const sister=actor('fox','#ef96d6','steady');scene.add(sister);
  const motes=Array.from({length:210},()=>[rand()*26-13,rand()*17-8.5,rand()*6.28,rand()]);
  const gold=0xffce56,pink=0xff77a6;
  const palettes=[[0x6fd697,0x209878,0x86d69d],[0x9fe5fc,0x387fb0,0x7bccee],[0xc1eb82,0x539e54,0xc0e07e]];
  return (s,t,dt,mode)=>{
    const cover=mode==='cover',stage=Math.min(s.stage,2),bloom=s.wait?1-s.wait/165:s.stage===3?1:0;
    const gap=[2.92,2.69,2.44][stage],points=s.cells.map(p=>[p.x*gap,-p.y*gap]);
    const tip=s.left.at(-1),end=s.right.at(-1),active=other(s)?end:tip;
    const guide=s.guide?advice(s):-1;
    const flight=s.jump?1-s.jump.life/s.jump.total:0;
    camera.zoom=cover?1:[1.19,1.07,1][stage]-.04*sin(PI*bloom);
    camera.updateProjectionMatrix();water.uniforms.t.value=t;water.uniforms.spring.value=stage*.16+bloom;
    water.uniforms.season.value=stage;
    const [rim,pad,vein]=palettes[stage],award=s.perfect&&bloom>0;
    // Carpes sous la surface des feuilles, le long des berges.
    for(let i=0;i<6;i++){
      const a=i*2.35+t*(.21+.017*i),r=8.55+.38*sin(i*7),v=5.94+.34*cos(i*7);
      const x=r*cos(a),z=v*sin(a),yaw=Math.atan2(-v*cos(a),-r*sin(a));
      const scale=.36+.09*sin(i*4),wag=.3*sin(t*6+i);
      shade(0x0a2c3a,x+.05,-.3,z+.07,scale*.95,1,scale*.4,yaw);
      fish(i%2?0xffd9b8:0xfff2dc,x,-.2,z,scale,scale*.5,scale*.8,yaw+wag*.25);
      tails(i%2?0xffa070:0xffd9b8,x-scale*1.2*cos(yaw)+scale*.3*wag*sin(yaw),-.2,z+scale*1.2*sin(yaw)+scale*.3*wag*cos(yaw),scale*.34,scale*.3,scale*.42,yaw-wag);
    }
    for(const [i,[x,z]] of points.entries()){
      const used=s.left.includes(i)||s.right.includes(i),rose=s.right.includes(i);
      const grow=s.jump?.to===i?flight:1;
      const r=gap*.361,ang=sin(i*73)*2.5;
      const wave=Math.max(0,Math.min(1,bloom*2.7-Math.hypot(x,z)*.15));
      const y=.025*sin(t*1.8+i);
      shade(0x04202e,x+.09,-.28,z+.15,r*1.1,1,r*1.1);
      under(used?(rose?0x9c4272:0x8a4d2f):0x087667,x,y-.12,z,r*.99,.09,r*.99,ang);
      lips(used?(rose?0xf58abb:0xf3a548):rim,x,y-.02,z,r,.06,r,ang);
      pads(used?(rose?0xb84a8b:0xd8752f):pad,x,y-.022,z,r*.9,.05,r*.9,ang);
      const opened=used&&((i!==tip&&i!==end)||wave>0);
      if(!used)closed(0xfff1d6,x,y+.17,z,.13,.17,.13,i);
      if(opened){
        const size=.32*grow+wave*.19;
        for(let j=0;j<8;j++){
          const a=j*tau/8+t*.08;
          const tint=award&&wave>.15?(j%2?0xffb120:0xffeb82):j%2?(rose?0xff70ba:0xff7c52):0xffe6bc;
          petals(tint,x+size*cos(a),.16+wave*.31,z-size*sin(a),size,.15,size*.58,a,.3+wave*.38);
          if(j<6){
            const b=j*tau/6+.4+t*.08,k=size*.68;
            petals(award&&wave>.15?0xffe07c:rose?0xffb3d6:0xffc08a,x+k*.86*cos(b),.23+wave*.42,z-k*.86*sin(b),k,.13,k*.56,b,.62+wave*.12);
          }
        }
        hearts(0xffd45e,x,.17+wave*.4,z,.2+wave*.06);
      }
      if(i===active||guide===i||s.choice&&i===end){
        const radius=r*(1.09+.055*sin(t*5));
        ring(i===active?0xfff6d5:gold,x,.11,z,radius,radius,radius,0,0,PI/2);
      }
      if(i===guide){
        const h=1+.2*sin(t*4);
        glow(0xffde55,x,h,z,.23,.35,.23);
        for(const d of [-1,1])petals(0xfff7ce,x+d*.27,h+.08,z,.27,.055,.15,0,d*sin(t*22));
      }
    }
    function stitch(i,j,col){
      const [x,z]=points[i],[X,Z]=points[j],horizontal=x!==X;
      fil(col,(x+X)/2,.098,(z+Z)/2,.082,gap*.51,.082,0,horizontal?PI/2:0,horizontal?0:PI/2);
      pearls(0xfff5cc,(x+X)/2,.13,(z+Z)/2,.1);
    }
    for(const path of [s.left,s.right])for(let i=1;i<path.length;i++)stitch(path[i-1],path[i],path===s.left?gold:pink);
    if(bloom)stitch(tip,end,0xffef99);
    for(const fox of [hero,sister]){
      const isSis=fox===sister,id=isSis?end:tip;
      const jumping=s.jump?.sister===isSis;
      let [x,z]=points[id],height=0,angle=isSis?-.42:.42;
      if(jumping){
        const [u,v]=points[s.jump.from];
        angle=Math.atan2(x-u,z-v);x=u+(x-u)*flight;z=v+(z-v)*flight;height=sin(flight*PI)*1.02;
      }
      if(bloom){
        const [X,Z]=points[isSis?tip:end];
        angle=Math.atan2(X-x,Z-z);x+=(X-x)*.19*bloom;z+=(Z-z)*.19*bloom;
        height=.63*abs(sin(t*6))*bloom;
      }
      fox.visible=true;fox.position.set(x,.104+height,z);
      fox.rotation.y=angle;fox.scale.setScalar(isSis?.83:.94);
      Object.assign(fox.userData,{speed:jumping?1:0,pose:jumping?'fly':'stand',mood:bloom?'glad':'idle'});
      if(fox.visible)shade(0x2c1a26,x,.095,z,.56-height*.13,1,.42);
      if(isSis){
        const thaw=Math.min(1,stage*.5+bloom*.5);
        fox.rotation.z=.24*(1-thaw);
        animate(fox,stage,t*thaw);
        if(!s.duo)for(let i=0;i<8;i++){
          const a=tau*i/8,r=.79+bloom*1.1;
          const h=(.64+.23*cos(i*3))*(1-thaw);
          ice(i%2?0xb9f6ff:0x7fcff2,x+r*cos(a),h*.92+.05,z+r*sin(a),h*.27,h*.95,h*.27,i,-.16*cos(a),.16*sin(a));
          ice(0xa9e6ff,x+r*1.12*cos(a+.3),h*.45+.05,z+r*1.12*sin(a+.3),h*.16,h*.5,h*.16,i*2,-.42*cos(a),.42*sin(a));
        }
      }
    }
    // Un lotus conservé par bassin parfait. Les étamines s'envolent en spirale.
    for(let i=0;i<s.lotus;i++){
      const a=t*1.6+i*tau/s.lotus;
      const x=hero.position.x+.84*cos(a),z=hero.position.z+.84*sin(a),y=hero.position.y+1.6+.15*sin(a*2);
      if(!hero.visible)break;
      for(let j=0;j<5;j++){
        const b=tau*j/5;
        petals(gold,x+.115*cos(b),y,z-.115*sin(b),.136,.056,.1,b,.43);
      }
      hearts(0xfffadd,x,y+.01,z,.1);
    }
    if(award)for(let i=0;i<105;i++){
      const [x,z]=points[i%points.length],f=Math.max(0,(bloom-.07*(i%7))*1.6);
      const a=i*1.79+f*5,r=.76*f;
      dust(i%3?gold:0xfff7ce,x+r*cos(a),.43+f*4,z+r*sin(a),.09*sin(PI*Math.min(1,f)));
    }
    for(const [x,z,a,k] of motes){
      const f=(t*.14+k)%1,h=.24+f*2.3,sz=(.022+.042*k)*sin(PI*f);
      dust(k>.55?0xffec94:0x9dfff0,x+sin(t*.66+a),h,z+.6*cos(t*.52+a),sz);
      if(k<.34)ring(0x388998,x,-.277,z,.19+f*.64,.19+f*.64,.3,0,0,PI/2);
      if(bloom){
        const r=bloom*(3+k*12);
        petals(k>.5?0xff9dbe:0xffde85,r*cos(a),sin(PI*bloom)*(1+5*k),r*sin(a),.14,.056,.09,t+a,t*3);
      }
    }
    for(const b of [under,lips,pads,shade,petals,glow,fil,ring,pearls,dust,closed,hearts,fish,tails,ice])b.end();
  };
}
