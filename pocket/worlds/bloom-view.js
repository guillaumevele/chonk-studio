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
  const geo={
    rock:new T.DodecahedronGeometry(1),leaf:new T.IcosahedronGeometry(1),
    box:new T.BoxGeometry(2,2,2),pillar:new T.CylinderGeometry(.87,1,2,9),
    disk:new T.CylinderGeometry(1,.92,2,28,1,false,.24,tau-.44),
    petal:new T.SphereGeometry(1,8,5),gem:new T.OctahedronGeometry(1),
    hoop:new T.TorusGeometry(1,.035,5,36),dot:new T.SphereGeometry(1,6,4)
  };
  const matte=new T.MeshLambertMaterial(),bright=new T.MeshBasicMaterial();
  const temp=new T.Object3D(),rgb=new T.Color(),groups=new Map();
  function batch(key,count=0,light=false){
    const material=light?bright:matte,items=[];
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
  for(const key of ['rock','leaf','pillar','box','petal','gem'])groups.set(key,batch(key));
  const [rock,leaf,column,box,petal,gem]=groups.values();
  const moss=[0x147e68,0x184f50,0x42ae67,0x79be59],stone=[0x426771,0x728a8a,0x95aba0];
  function foliage(x,y,z,r){
    for(let k=0;k<8;k++){
      const a=k*tau/8,h=r*(.45+rand()*.65);
      leaf(pick(moss),x+.42*h*cos(a),y+.23*h,z-.42*h*sin(a),h*.63,h*.16,h*.24,a,.3+rand()*.65);
    }
  }
  function flower(x,y,z,r,col){
    for(let j=0;j<5;j++){
      const a=tau*j/5;
      petal(col,x+r*cos(a),y,z-r*sin(a),r,r*.46,r*.65,a,.35);
    }
    gem(0xffcd48,x,y+.5*r,z,.67*r);
  }
  // Berges à plusieurs niveaux, fougères et touffes de primevères.
  for(let i=0;i<320;i++){
    const a=rand()*tau,k=1+rand()*.48;
    const x=Math.sign(cos(a))*Math.pow(abs(cos(a)),.52)*10*k;
    const z=Math.sign(sin(a))*Math.pow(abs(sin(a)),.52)*7.5*k;
    const r=.42+rand(),y=(k-1)*(z<0?5:1.6)-.28;
    rock(pick(stone),x,y-.62,z,r,r*.75,r);
    rock(pick(moss),x,y-.16,z,r,.42*r,r);
    if(i%2)foliage(x,y+.13,z,r);
    if(i%3===0)flower(x,y+.49,z,.09+rand()*.11,pick([0xff6075,0xffcb76,0xffefe3,0xbf98ff]));
  }
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=side*(8.9+j*1.2),z=-6+j*4.9;
      const h=j===2?1.3:3.3+rand();
      column(0x51304a,x,h*.45,z,.42,h*.68,.46,0,.13*side);
      for(let i=0;i<5;i++){
        const a=tau*i/5;
        column(0x583951,x+cos(a)*.74,h*.84,z-sin(a)*.74,.19,1.35,.2,a,-.92);
        for(let l=0;l<5;l++){
          const r=.54+rand()*.86;
          rock(pick(j===1?[0x235975,0x158181,0x46aa8e]:[0xad426a,0xf27581,0xffb49e]),
            x+cos(a)*(1+rand()*1.5),h+.54+rand(),z-sin(a)*1.6,r,r*.72,r);
        }
      }
    }
    for(let i=0;i<4;i++){
      const x=side*(2.5+i*1.58),z=-7.65+rand()*.33,h=i?1+rand()*2:3;
      column(0x748788,x,h/2,z,.49,h/2,.49);
      for(const y of [.05,h])box(0xb7bca2,x,y,z,.64,.19,.63,.1);
      foliage(x,h+.22,z,.79);
      for(let l=0;l<7;l++)leaf(pick(moss),x+.42*sin(l*.6),h-l*.18,z+.58,.18,.24,.14,0,.5);
    }
  }
  for(let j=0;j<15;j++){
    const a=j*PI/14;
    box(j===7?0xf9c066:pick(stone),2.52*cos(a),3+2.52*sin(a),-7.7,.35,.245,.46,0,a);
  }
  for(const item of groups.values())item.end();
  const disk=batch('disk',105),shade=batch('petal',48,true),petals=batch('petal',400),
    glow=batch('gem',128,true),fil=batch('pillar',80,true),ring=batch('hoop',214,true),
    dust=batch('dot',330,true),buds=batch('leaf',420);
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
      const scale=.28+.09*sin(i*4),tail=yaw+.48*sin(t*6+i);
      petals(i%2?0xff9766:0xffe6be,x,-.19,z,scale,.055,scale*.37,yaw);
      petals(i%2?0xffebc8:0xe26242,x,-.16,z,scale*.33,.039,scale*.38,yaw);
      buds(0xffad81,x-scale*cos(yaw),-.21,z+scale*sin(yaw),scale*.45,.042,scale*.34,tail);
    }
    for(const [i,[x,z]] of points.entries()){
      const used=s.left.includes(i)||s.right.includes(i),rose=s.right.includes(i);
      const grow=s.jump?.to===i?flight:1;
      const r=gap*.361,ang=sin(i*73)*2.5;
      const wave=Math.max(0,Math.min(1,bloom*2.7-Math.hypot(x,z)*.15));
      const y=.025*sin(t*1.8+i);
      shade(0x0c3446,x+.06,-.264,z+.1,r*1.08,.035,r*1.08);
      disk(used?(rose?0xbe5487:0x9c5b36):0x087667,x,y-.14,z,r,.103,r,ang);
      disk(used?(rose?0xff98c2:0xffbf55):rim,x,y-.04,z,r*.96,.058,r*.96,ang);
      disk(used?(rose?0xa14079:0xce7031):pad,x,y,z,r*.85,.044,r*.85,ang);
      if(!used){
        for(let j=0;j<5;j++){
          const a=ang+.6+j*1.23;
          buds(vein,x+.41*r*cos(a),y+.045,z-.41*r*sin(a),.33*r,.018,.036,a);
        }
        glow(0xfff1b1,x,.18,z,.12,.18,.12);
      }
      if(used&&((i!==tip&&i!==end)||wave>0)){
        const size=.32*grow+wave*.19;
        for(let j=0;j<8;j++){
          const a=j*tau/8+t*.08;
          const tint=award&&wave>.15?(j%2?0xffb120:0xffeb82):j%2?(rose?0xff70ba:0xff7c52):0xffe6bc;
          petals(tint,x+size*cos(a),.17+wave*.31,z-size*sin(a),size,.13,size*.51,a,.42+wave*.38);
        }
        glow(0xffee8d,x,.37+wave*.31,z,.21);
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
      glow(0xfff5cc,(x+X)/2,.13,(z+Z)/2,.13);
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
      if(fox.visible)shade(0x553941,x,.087,z,.57-height*.13,.018,.38);
      if(isSis){
        const thaw=Math.min(1,stage*.5+bloom*.5);
        fox.rotation.z=.24*(1-thaw);
        animate(fox,stage,t*thaw);
        if(!s.duo)for(let i=0;i<8;i++){
          const a=tau*i/8,r=.79+bloom*1.1;
          const h=(.64+.23*cos(i*3))*(1-thaw);
          glow(i%2?0xa5faff:0x64bee7,x+r*cos(a),h,z+r*sin(a),h*.29,h,h*.29);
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
        petals(gold,x+.115*cos(b),y,z-.115*sin(b),.136,.056,.073,b,.43);
      }
      glow(0xfffadd,x,y+.05,z,.092);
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
        buds(k>.5?0xff9dbe:0xffde85,r*cos(a),sin(PI*bloom)*(1+5*k),r*sin(a),.14,.056,.09,t+a,t*3);
      }
    }
    for(const b of [disk,shade,petals,glow,fil,ring,dust,buds])b.end();
  };
}
