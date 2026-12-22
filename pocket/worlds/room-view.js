import {softBox,softRod,softStone} from './soft.js';
import {outfit} from './costumes.js';
import {animate} from './actor.js';
import {placeLabel} from './game-en.js';

// Scène autonome. La caméra et le personnage du village conservent leur état.
export function roomView({actor,THREE:T,c}){
  const interior=new T.Scene(),cam=new T.OrthographicCamera(-9.76,9.76,6.1,-6.1,.1,90);
  cam.position.set(0,22.94,21);cam.lookAt(0,1.04,0);
  const frame={scene:interior,camera:cam};
  const player=actor(c.kind,c.color),dress=outfit(T,player,c),still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const sky=new T.HemisphereLight(0xfff3df,0xe3a7af,1.87);
  const sun=new T.DirectionalLight(0xffdb9c,2.1);
  sun.position.set(-5,9,6);
  const fire=new T.PointLight(0xff851f,6,5.3,1.6);fire.position.set(-2.44,1,-4.26);
  const lamp=new T.PointLight(0xffca57,0,4,1.5);lamp.position.set(.62,1.86,-2.95);
  interior.add(player,sky,sun,fire,lamp);
  const palette=[
    [0x197e86,0x93d1c7,0xf48443],[0xc44946,0xffcf9a,0x398665],
    [0x5264ad,0xb6cef1,0xefbf50],[0x5d8050,0xd7dd97,0xe57870],
    [0x91467a,0xf6c0b9,0x279c90],[0xb96b2d,0xf4deaa,0x4568ae]
  ];
  const oak=0xb56539,bark=0x663747,dark=0x302336,honey=0xeaa15c,ivory=0xffefcb,
    gold=0xffb326,green=0x5ea24d,red=0xda4336,white=0xfff9ea;
  const {PI,sin,cos}=Math,sides=[-1,1];
  // Shapes with a shade per vertex: folds, veins and hot hearts without textures.
  const TAU=2*PI,hash=i=>{const f=sin(i*127.1+3.7)*43758.545;return f-Math.floor(f)};
  function weave(pos,nor,col,idx){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);if(!nor)g.computeVertexNormals();return g;
  }
  function ply(nu,nv,f){
    const pos=[],col=[],idx=[],n=nu+1;
    for(let j=0;j<=nv;j++)for(let i=0;i<n;i++){const [x,y,z,k=1]=f(i/nu,j/nv);pos.push(x,y,z);col.push(...(k.length?k:[k,k,k]))}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*n+i,b=a+n;idx.push(a,b,a+1,b,b+1,a+1)}
    return weave(pos,null,col,idx);
  }
  function join(...parts){
    const pos=[],nor=[],col=[],idx=[];
    for(const g of parts){
      const o=pos.length/3;for(const [k,a] of [['position',pos],['normal',nor],['color',col]])for(const v of g.attributes[k].array)a.push(v);
      for(const i of g.index.array)idx.push(i+o);g.dispose();
    }
    return weave(pos,nor,col,idx);
  }
  function plain(g,f=()=>1){
    const P=g.attributes.position,col=[];for(let i=0;i<P.count;i++){const k=f(P.getX(i),P.getY(i),P.getZ(i));col.push(k,k,k)}
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g;
  }
  // A clump of round leaves over a dark core.
  function clump(n){
    const pos=[],nor=[],col=[],idx=[],N=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),q=new T.Vector3();
    for(let i=0;i<n;i++){
      const y=1-(i+.5)/n*1.5,w=Math.sqrt(1-y*y),a=i*2.39996,l=.44*(.75+hash(i)*.5);
      N.set(w*cos(a),y,w*sin(a));A.set(hash(i+90)-.5,-.55-hash(i+40)*.5,hash(i+70)-.5).addScaledVector(N,-A.dot(N)).normalize();B.crossVectors(N,A);
      const o=pos.length/3,k=.92+.22*y+(hash(i+20)-.5)*.16;
      for(const [u,v,h,c] of [[-.6,0,.93,.84],[-.2,-.46,1,.95],[.5,-.38,1.03,1.03],[.9,0,1.02,1.09],[.5,.38,1.03,1.03],[-.2,.46,1,.95]]){
        q.copy(N).multiplyScalar(h).addScaledVector(A,u*l).addScaledVector(B,v*l);pos.push(q.x/2,q.y/2,q.z/2);
        q.copy(N).addScaledVector(A,u*.16).addScaledVector(B,v*.2).normalize();nor.push(q.x,q.y,q.z);col.push(k*c,k*c,k*c);
      }
      for(const [a,b] of [[1,2],[2,3],[3,4],[4,5]])idx.push(o,o+a,o+b);
    }
    return join(plain(new T.SphereGeometry(.46,12,7),(x,y)=>.72+.5*y),weave(pos,nor,col,idx));
  }
  const daisy=join(...Array.from({length:7},(_,i)=>ply(2,3,(u,f)=>{
    const a=i/7*TAU,w=(u-.5)*[.1,.3,.31,.1][Math.round(f*3)],m=.06+.44*f;return [cos(a)*m-sin(a)*w,.1*f*f+(u===.5?-.02:0),sin(a)*m+cos(a)*w,.84+.22*f];
  })));
  // A curtain hangs in pleats, is caught at the tie and falls open again.
  const drape=ply(28,14,(u,f)=>{
    const waist=Math.exp(-(((f-.66)/.13)**2)),w=(1-.62*waist)*(.86+.14*f),k=cos(u*5*TAU+f*1.4),e=.5*f*f*(1-f)*2;
    return [(u-.5)*w-.17*waist-.03+e*.1,.5-f+(f>.95?.012*k:0),.5*(.55-.2*waist)*k+.18*sin(u*PI)*(1-waist*.4),(.86+.2*k)*(1-.18*waist)];
  });
  const flame=ply(12,8,(u,f)=>{
    const a=u*TAU,m=Math.pow(sin(PI*Math.pow(1-f,.62)),.9)*.5*(1-.2*f);return [cos(a)*m+.14*sin(f*3.4)*f,f-.5,sin(a)*m,[1.1,1.4-.95*f,1-f]];
  });
  const blade=ply(2,5,(u,f)=>[(u-.5)*sin(PI*Math.pow(f*.95+.03,.7)),f-.5,.5*f*f+(u===.5?-.12:0),.74+.4*f+(u===.5?.12:0)]);
  const cushion=(()=>{
    const g=new T.SphereGeometry(1,20,12),P=g.attributes.position,N=g.attributes.normal;
    for(let i=0;i<P.count;i++){
      const q=[P.getX(i),P.getY(i),P.getZ(i)],l=q.reduce((a,v)=>a+Math.abs(v)**5,0)**-.2,m=q.map(v=>v*l),n=m.map(v=>Math.sign(v)*Math.abs(v)**4),h=Math.hypot(...n);
      P.setXYZ(i,...m.map(v=>v/2));N.setXYZ(i,...n.map(v=>v/h));
    }
    return plain(g,(x,y)=>.92+.16*y);
  })();
  const shapes={b:plain(softBox(T)),d:plain(softRod(T,.5,.5,1,36)),c:plain(new T.CircleGeometry(.5,80).rotateX(-PI/2)),
    o:plain(new T.SphereGeometry(.5,20,12)),e:plain(new T.SphereGeometry(.5,9,6)),u:clump(34),y:daisy,l:blade,p:drape,q:cushion,t:plain(softRod(T,.08,.5,1,16)),
    a:plain(new T.TorusGeometry(.482,.018,8,64)),s:plain(new T.OctahedronGeometry(.5)),f:flame};
  const lit=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const tmp=new T.Object3D(),tint=new T.Color(),groups={};
  function pool(name,size,material){
    const mesh=new T.InstancedMesh(shapes[name],material,size);
    mesh.frustumCulled=false;mesh.count=0;interior.add(mesh);return mesh;
  }
  for(const [name,n] of Object.entries({b:800,d:60,o:60,c:8,e:180,u:70,y:70,l:40,p:6,q:16,t:4,s:24}))groups[name]=pool(name,n,lit);
  groups.glow=pool('b',54,bright);
  const dynamic={a:pool('a',8,bright),o:pool('o',12,bright),s:pool('s',56,bright),f:pool('f',10,bright)};
  function batch(set){
    return function(name,col,x,y,z,w,h,d,az=0,ax=0,ay=0){
      const m=set[name],i=m.count++;
      tmp.position.set(x,y,z);tmp.rotation.set(ax,ay,az,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
      m.setMatrixAt(i,tmp.matrix);m.setColorAt(i,tint.setHex(col));
    };
  }
  function clean(set){for(const m of Object.values(set))m.count=0}
  function flush(set){for(const m of Object.values(set))if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}
  const put=batch(groups),fx=batch(dynamic);
  const box=(...a)=>put('b',...a),orb=(...a)=>put('o',...a),disc=(...a)=>put('d',...a);
  // Contact shadows whose alpha, held by the vertices, thins out to nothing.
  const shadowMat=new T.MeshBasicMaterial({transparent:true,opacity:.44,depthWrite:false,color:0x321732,vertexColors:true});
  {
    const pos=[0,0,0],nor=[0,1,0],col=[1,1,1,1],idx=[];
    for(let k=1;k<5;k++)for(let i=0;i<=32;i++){
      const a=i/32*TAU,m=[0,.28,.42,.52,.62][k];pos.push(sin(a)*m,0,cos(a)*m);nor.push(0,1,0);col.push(1,1,1,[1,.95,.66,.28,0][k]);
      if(i<32){const p=(k-1)*33+i-32,q=k*33+i-32;idx.push(...(k===1?[0,q,q+1]:[p,q,q+1,p,q+1,p+1]))}
    }
    const g=shapes.h=weave(pos,nor,[],idx);g.setAttribute('color',new T.Float32BufferAttribute(col,4));
  }
  const shadows=pool('h',10,shadowMat);
  // The house stands in a pool of light, not on a flat sheet of colour.
  const halo=new T.Mesh(shapes.h,new T.MeshBasicMaterial({transparent:true,opacity:.75,depthWrite:false,vertexColors:true}));
  halo.position.set(0,-.7,.6);halo.scale.set(27,1,24);halo.renderOrder=-3;interior.add(halo);
  // Patine du bois, occlusion aux pieds des meubles et lumière filtrée par les fenêtres.
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=768;
  const patina=new T.CanvasTexture(sheet);patina.colorSpace=T.SRGBColorSpace;
  const floorLight=new T.Mesh(new T.PlaneGeometry(14.4,10.4),new T.MeshBasicMaterial({
    map:patina,transparent:true,depthWrite:false
  }));
  floorLight.position.set(0,.111,0);floorLight.rotation.x=-PI/2;floorLight.renderOrder=-2;
  interior.add(floorLight);
  function sunlight(rest,random){
    const p=sheet.getContext('2d',{willReadFrequently:true});
    p.setTransform(1024/14.4,0,0,768/10.4,512,384);p.clearRect(-8,-6,16,12);
    function oval(x,z,w,h,color,angle=0){
      p.save();p.translate(x,z);p.rotate(angle);p.scale(w,h);
      const shade=p.createRadialGradient(0,0,.09,0,0,1);
      shade.addColorStop(0,color);shade.addColorStop(1,color.slice(0,7)+'00');
      p.fillStyle=shade;p.fillRect(-1,-1,2,2);p.restore();
    }
    for(let i=0;i<1100;i++){
      const x=random()*14.4-7.2,z=random()*10.4-5.2;
      if(Math.hypot(x,z-.76)<2.57)continue;
      p.fillStyle=i%2?'#60253c23':'#fff2bb30';
      p.fillRect(x,z,.12+random()*.72,.013);
    }
    for(const k of sides){
      oval(k*7.33,0,1.44,11,'#26112ecc');
      oval(0,k*5.45,13,1.32,'#321227bb');
    }
    oval(-2.44,-4.42,2.29,3.54,'#ffb028ab');
    for(const x of [-4.7,0,4.7]){
      p.save();p.transform(1,0,-.43,1,x,-2.16);
      const light=p.createLinearGradient(0,-1.34,0,4.14);
      light.addColorStop(0,rest?'#fff5b4aa':'#bacfff62');
      light.addColorStop(1,'#ffefcb00');p.fillStyle=light;
      for(const k of sides)for(const j of [0,1])p.fillRect(k*1.14-.96*(k>0),-1.24+j*2.35,.96,2.12);
      p.restore();
      const z=x?-2.7:-3.2;
      oval(x,z,1.97,1.53,'#210927da');
      oval(x-.37,z+.53,1.61,1.64,'#3b182d9d',.5);
    }
    patina.needsUpdate=true;
  }
  function shadow(x,z,w,d,height=.02){
    tmp.position.set(x,height,z);tmp.rotation.set(0,0,0);tmp.scale.set(w,1,d);tmp.updateMatrix();
    shadows.setMatrixAt(shadows.count++,tmp.matrix);
  }
  function flowers(x,y,z,col){
    disc(col,x,y+.16,z,.38,.32,.38);disc(ivory,x,y+.32,z,.43,.075,.43);
    // Stems, blades and open daisies turned to the room.
    for(let i=-2;i<=2;i++)put('l',i%2?green:0x3f8a48,x+i*.09,y+.52,z+.04*(i%2),.17,.46,.2,-i*.42);
    for(let i=-1;i<=1;i++){
      const u=x+i*.22,h=y+.93-Math.abs(i)*.2;
      put('d',0x3f8a48,x+i*.13,y+.6-.05*Math.abs(i),z-.02,.035,.6-.1*Math.abs(i),.035,-i*.36);
      put('y',i?col:white,u,h,z,.44,.44,.44,-i*.3,.82,i);
      put('e',gold,u+i*.012,h+.035,z+.045,.13,.09,.13,0,.82);
    }
  }
  function furnish(index,{food,decor,rest},village,roof){
    clean(groups);
    const [main,wall,accent]=palette[index];
    let seed=c.seed+index*137;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    sunlight(rest,random);
    interior.background=new T.Color(rest?0x513045:0x241c32);
    halo.material.color.setHex(rest?0x7a4f63:0x43395e);
    sky.intensity=rest?1.96:1.5;sky.color.setHex(rest?0xfff7dc:0xc9d2ff);
    sun.intensity=rest?1.98:1.82;lamp.intensity=decor?2.7:0;
    // Socle, lames alternées et tapis tissé.
    box(dark,0,-.331,0,15,.53,10.64);
    box(oak,0,-.124,0,14.84,.19,10.56);
    for(let i=0;i<20;i++){
      const z=-4.94+i*.519;
      for(let j=0;j<5;j++){
        const x=-7.28+j*3.64+1.82*(i%2);
        if(x>7.29)continue;
        const w=Math.min(3.616,14.56-2*Math.abs(x)+1.8);
        box([0xcf854c,0xe09b5f,0xdb9258,0xd88b53][Math.floor(random()*4)],
          Math.max(-6.37,Math.min(x,6.37)),-.021,z,w,.071,.503);
      }
    }
    for(const [size,col,y] of [[5.09,ivory,.027],[4.92,main,.039],[4.46,accent,.052],[4.27,main,.064],[1.68,ivory,.077],[1.48,accent,.089]])
      put('c',col,0,y+.0085,.76,size,1,size);
    for(let i=0;i<112;i++){const a=i*PI/56;box(i%2?ivory:honey,2.585*cos(a),.03,.76+2.585*sin(a),.12,.012,.05,0,0,-a)}
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      put('s',ivory,1.71*cos(a),.081,.76+1.71*sin(a),.61,.033,.31,0,0,-a);
      put('e',accent,1.23*cos(a),.082,.76+1.23*sin(a),.11,.03,.11);
    }
    box(main,0,.033,4.52,2.75,.063,1.35);
    for(const j of sides){
      box(ivory,j*.94,.074,4.52,.087,.015,1.32);
      box(ivory,j*.23,.076,4.48,.65,.023,.14,0,0,j*.63);
      box(oak,j*1.52,.39,5.09,.29,.8,.34);
      orb(gold,j*1.52,.86,5.09,.29,.29,.29);
    }
    box(wall,0,1.97,-5.19,14.78,4,.28);
    box(bark,0,3.98,-5.17,14.98,.19,.51);
    box(oak,0,.45,-5,14.68,.9,.16);
    box(bark,0,.93,-4.95,14.68,.12,.24);
    for(let i=-6;i<=6;i++)box(i%2?bark:honey,i*1.11,.44,-4.91,.068,.88,.06);
    for(const k of sides){
      box(wall,k*7.23,.54,0,.25,1.12,10.31);
      box(bark,k*7.24,1.12,0,.38,.165,10.39);
      box(bark,k*7.17,2,-5,.34,4.03,.39);
      box(oak,k*7.22,1.46,-3.22,.29,2.88,3.56);
      box(bark,k*7.22,2.91,-3.22,.37,.15,3.64);
      box(bark,k*7.22,.66,5.03,.41,1.37,.41);
      // Jardinières en façade, à l'extérieur de la zone de marche.
      for(let j=0;j<3;j++){
        const x=k*7.49,z=-.6+j*2.25;
        box(oak,x,.61,z,.58,.47,1.67);
        box(honey,x,.84,z,.67,.126,1.71);
        for(let l=-3;l<=3;l++){
          if(l%2)put('u',(l+j)%4?green:0x38734e,x+.05*sin(l*2+j),1.02,z+l*.213,.6,.5,.6,0,0,l);
          else for(const h of [0,1]){
            const u=x+(h?.17:-.12)+.05*sin(l*3+j),v=z+l*.225+h*.17;
            put('y',j%2?accent:ivory,u,1.27,v,.27,.27,.27,0,.3,l+h);put('e',gold,u,1.29,v,.09,.07,.09);
          }
        }
      }
      for(let j=0;j<4;j++){
        box(j%2?honey:oak,k*(2.21+j*.94),.041,4.84,.77,.073,.27);
      }
    }
    for(const x of [-4.7,0,4.7]){
      const z=-4.9,w=index%2?2.16:2.46;
      box(bark,x,2.32,z,w+.22,2.22,.19);
      put('glow',rest?0xffc880:[0x628cd2,0x5ca7c4,0xab7cc1][index%3],x,2.32,z+.107,w,2,.06);
      if(x===4.7)orb(rest?gold:white,x+.52,rest?2.63:2.82,z+.161,.47,.66,.04);
      else for(let j=0;j<4;j++)orb(white,x-.42+.24*j,2.74+.04*(j%2),z+.155,j%3?.5:.34,j%3?.34:.2,.053);
      put('o',rest?0xa9cf7a:0x34607e,x+.3,1.5,z+.13,w*.9,.66,.03);put('o',rest?0x8fbf68:0x2d5674,x-.5,1.42,z+.14,w*.7,.66,.03);
      for(let i=0;i<6;i++)put('u',rest?[green,0x4a8f47][i%2]:[0x295363,0x23485a][i%2],x-w*.4+i*w*.16,1.4+random()*.29,z+.16,.52,.53+random()*.44,.08);
      box(ivory,x,2.32,z+.22,.076,2,.105);
      box(ivory,x,2.32,z+.22,w,.086,.105);
      for(const k of sides){
        put('p',main,x+k*w*.42,2.295,z+(k>0?.43:.35),.62,2.22,.3,0,0,k>0?PI:0);
        put('q',gold,x+k*w*.42+k*.11,1.95,z+.46,.38,.1,.2);
      }
      box(honey,x,1.19,z+.16,w+.44,.16,.51);
      put('d',bark,x,3.47,z+.3,.1,w+.34,.1,PI/2);for(const k of sides)orb(gold,x+k*(w/2+.2),3.47,z+.3,.19,.19,.19);
    }
    // Niches encastrées dans le mur arrière.
    box(bark,2.37,1.83,-5,1.66,3.62,.31);
    for(let j=0;j<4;j++){
      const y=.42+j*.79;
      box(honey,2.37,y,-4.88,1.71,.135,.49);
      for(let l=0;l<8;l++){
        const h=.38+.31*random(),x=1.75+l*.177;
        box([main,red,ivory,accent,green][Math.floor(random()*5)],x,y+.065+h/2,-4.77,.156,h,.27);
        box(gold,x,y+.19,-4.622,.133,.037,.021);
      }
    }
    box(oak,-2.42,1.46,-5,1.84,2.95,.42);
    box(dark,-2.42,.83,-4.75,1.35,1.56,.14);
    for(let i=0;i<5;i++)for(const k of sides)box(i%2?0xa64c40:0xc96041,-2.42+k*.79,.19+i*.34,-4.76,.36,.32,.36);
    box(bark,-2.42,1.83,-4.75,2.05,.17,.56);
    box(honey,-2.42,1.96,-4.75,2.15,.13,.59);
    flowers(-2.65,2.03,-4.72,accent);
    for(const k of sides)put('d',bark,-2.42+k*.17,.26,-4.57,.22,1.03,.22,0,1.57,k*.93);
    // Cuisine sur table ronde, plateau de l'établi et lit sous la fenêtre.
    disc(bark,-4.7,.45,-2.7,.43,.9,.43);
    disc(oak,-4.7,.16,-2.7,1.04,.18,1.04);
    disc(honey,-4.7,.92,-2.7,2.13,.19,2.13);
    disc(ivory,-4.7,1.03,-2.7,1.93,.06,1.93);
    flowers(-5.23,1.06,-3.04,accent);
    if(village){
      for(let j=0;j<4;j++)disc(j%2?honey:oak,-4.49,1.09+j*.076,-2.79,.65+j*.074,.086,.65+j*.074);
      if(!food){
        put('t',0xff7629,-4.5,1.45,-2.74,.27,.66,.27,1.36,0,.1);
        for(let i=-1;i<=1;i++){put('l',i?green:0x3f8a48,-4.02+.02*i,1.55,-2.76+.09*i,.16,.4,.2,-1.2-.2*i,.3*i);box(0xd65a1c,-4.42-.14*i,1.45+.03*i,-2.62,.018,.12,.03,.24)}
      }else{
        box(main,-4.91,1.092,-2.14,.62,.07,.45,0,0,.26);
        box(ivory,-4.91,1.139,-2.14,.55,.033,.39,0,0,.26);
      }
    }else{
      orb(main,-4.53,1.27,-2.68,.97,.45,.97);
      disc(main,-4.53,1.41,-2.68,.95,.18,.95);
      disc(food?0xff7c1c:dark,-4.53,1.506,-2.68,.84,.03,.84);
      if(food)for(let l=0;l<7;l++)orb(l%2?green:ivory,-4.53+.27*cos(l),1.53,-2.68+.26*sin(l),.114,.061,.11);
      orb(honey,-4.91,1.16,-2.09,.5,.21,.23,.12);
    }
    for(const k of sides){
      for(const j of sides)box(bark,k*.81,.48,-3.2+j*.45,.156,.96,.16);
      box(oak,k*.47,.79,-3.2,.89,.34,1.18);
      orb(gold,k*.47,.8,-2.59,.131,.125,.11);
    }
    box(honey,0,1.06,-3.2,2.19,.18,1.31);
    box(main,-.32,1.162,-3.2,1.07,.03,.83);
    box(ivory,-.27,1.189,-3.15,.66,.025,.59,0,0,.15);
    box(bark,-.24,1.22,-3.08,.54,.046,.054,0,0,-.55);
    const enamel=roof==='red'?red:roof==='blue'?0x207acc:accent;
    disc(dark,.59,1.2,-3.22,.55,.12,.55);
    put(decor?'glow':'b',decor?0xffec79:0x639297,.59,1.54,-3.22,.39,.6,.39);
    for(const k of sides)box(bark,.59+k*.22,1.53,-3.01,.058,.61,.06);
    disc(enamel,.59,1.86,-3.22,.61,.144,.61);
    orb(gold,.59,2.02,-3.22,.16,.2,.16);
    if(decor){
      flowers(-.76,1.15,-3.49,enamel);
      for(let i=-6;i<=6;i++){
        const x=i*.49,y=3.24+x*x*.078;
        box(bark,x,y,-4.3,.55,.054,.04,x*.15);
        orb(i%2?enamel:gold,x,y-.12,-4.3,.2,.25,.199);
      }
      for(const k of sides){box(bark,k*3.18,3.95,-4.68,.09,.09,.84);orb(gold,k*3.18,3.95,-4.27,.17,.17,.17)}
    }
    box(oak,4.7,.33,-2.7,1.69,.55,2.4);
    box(bark,4.7,.49,-3.79,1.76,.97,.17);
    put('q',ivory,4.7,.67,-2.7,1.66,.36,2.22);
    put('q',white,4.7,.9,-3.32,1.34,.3,.62);
    put('q',main,4.7,.82,-2.32,1.78,.3,1.62);
    put('q',accent,4.7,.95,-2.95,1.8,.13,.34);
    for(const k of sides)for(let i=0;i<7;i++)put('e',accent,4.7+k*.885,.74,-2.98+i*.22,.08,.1,.1);
    for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)box(ivory,4.7+i*.48,.972,-2.47+.5*j,.25,.02,.25,0,0,PI/4);
    for(const k of sides)orb(gold,4.7+k*.775,1.03,-3.79,.215,.23,.21);
    flush(groups);
  }
  function tag(source){
    const name=placeLabel(c.lang,'furniture',source);
    const sheet=document.createElement('canvas');sheet.width=256;sheet.height=76;
    const p=sheet.getContext('2d',{willReadFrequently:true});p.font='700 41px DM,sans-serif';p.textAlign='center';p.textBaseline='middle';
    const width=Math.min(248,p.measureText(name).width+44);
    p.beginPath();p.roundRect(128-width/2,4,width,68,31);
    p.fillStyle='#322037';p.fill();p.lineWidth=5;p.strokeStyle='#ffde99';p.stroke();
    p.fillStyle='#fff9de';p.fillText(name,128,40,204);
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
    const label=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));
    label.scale.set(2.68,.8,1);label.renderOrder=10;interior.add(label);return label;
  }
  const places=[
    ['kitchen',-4.7,-2.7,2.45,tag('Cuisine')],['bench',0,-3.2,2.66,tag('Établi')],
    ['bed',4.7,-2.7,2.17,tag('Lit')],['exit',0,4.6,.65,tag('Sortie')]
  ];
  let last='';
  function paint(s,clock,dt,mode){
    const r=s.room,home=s.homes[r.index],t=still?.matches?0:clock;
    const key=[r.index,home.food,home.decor,home.rest,s.decor].join('/');
    if(last!==key){furnish(r.index,home,!!s.day,s.decor);last=key}
    const radius=Math.hypot(r.x,r.z-.76);
    const floor=radius<.84?.099:radius<2.55?.074:Math.abs(r.x)<1.38&&r.z>3.84?.076:.015;
    player.position.set(r.x,floor,r.z);
    const yaw=Math.atan2(s.dx,s.dz)-player.rotation.y;
    player.rotation.y+=Math.atan2(sin(yaw),cos(yaw))*(still?.matches||!dt?1:1-Math.exp(-24*dt));
    player.userData.speed=s.moving?1:0;player.userData.mood=r.near?'listen':'idle';
    animate(player,Math.min(2,s.stage),t);dress?.(t,s.moving);
    shadows.count=0;shadow(r.x,r.z,1.35,1.04,floor+.008);
    shadow(-4.53,-2.79,2.35,2.14);shadow(.08,-3.24,2.68,1.77);shadow(4.79,-2.83,2.3,2.85);
    shadows.instanceMatrix.needsUpdate=true;
    clean(dynamic);
    fire.intensity=6+.6*sin(t*9)+.36*sin(t*15);
    for(let i=-2;i<=2;i++){
      const h=.82+.17*sin(t*8+i*12)-.13*Math.abs(i);
      fx('f',i%2?0xff6a1c:0xff8d20,-2.42+i*.19,.34+h*.46,-4.54,.4,h*1.12,.26,.1*sin(i+t*6));
      fx('f',0xffd458,-2.42+i*.17,.32+h*.3,-4.44,.25,h*.68,.17,.14*sin(i+t*4));
    }
    for(let i=0;i<29;i++){
      const f=(t*.125+i*.317)%1,x=(i%3-1)*4.7+.75*sin(i*2+t*.64);
      const w=.051*sin(f*PI);
      fx('s',home.rest?0xffefa8:0xffc48b,x,.19+2.42*f,-3.15+1.79*cos(i),w,w*1.34,w);
    }
    if(home.food&&!s.day)for(let i=0;i<5;i++){
      const f=(t*.62+i*.2)%1,w=.104*sin(PI*f);
      fx('o',ivory,-4.53+.14*sin(i+t*3),1.55+f*.79,-2.68,w,w*1.5,w);
    }
    for(const [id,x,z,y,label] of places){
      const near=r.near===id,exit=id==='exit',size=exit?2.54:2.91;
      label.visible=mode==='play'&&!s.dialog&&(near||r.targets.includes(id));
      const behind=r.z<z&&Math.abs(x-r.x)<1.9&&z-r.z<3.31;
      label.position.set(x+(exit?2.52:behind?(x>0?-1.95:1.95):0),y+(exit?0:.66),z);
      label.material.color.setHex(near?0xffdb73:white);
      if(near||!exit&&r.targets.includes(id)){
        fx('a',near?0xffdb57:ivory,x,.122,z,size,exit?1.13:size*.84,near?1.21:.6,0,PI/2);
      }
    }
    flush(dynamic);return frame;
  }
  paint.dispose=()=>{
    const set=new Set(Object.values(shapes));
    interior.traverse(o=>{
      if(o.isInstancedMesh)set.add(o);
      if(o.geometry&&!o.isSprite)set.add(o.geometry);
      if(o.material){set.add(o.material);if(o.material.map)set.add(o.material.map)}
    });
    for(const obj of set)obj.dispose();
  };
  return paint;
}
