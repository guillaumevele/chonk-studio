import {animate} from './actor.js';
import {placeLabel} from './game-en.js';

export function view({scene,camera,hero,actor,THREE:T,c}){
  const {sin,cos,abs,PI}=Math,tau=2*PI,sides=[-1,1];
  let seed=c.seed;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const wood=0x9b5235,oak=0xd78b49,cream=0xffefc6,red=0xe2453a,blue=0x167ca1,
    gold=0xffbc22,leaf=0x3e9c51,lime=0x99cc40,ink=0x392740,white=0xfff9ea;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const lights=scene.children.filter(o=>o.isLight).map(o=>[o,o.intensity]);
  const portrait=new T.PerspectiveCamera(39,1.6,.15,90);
  const haze=new T.Fog(0xffdd9d,17,34),backdrop=scene.background,sky=new T.Color(0xffdd9d);
  const distance=new T.Fog(0xffebbc,46,66);
  let ground;
  for(const [l] of lights)if(l.isDirectionalLight&&l.position.z>0){
    l.color.setHex(0xffd69a);l.position.set(-7,7,5);
  }
  const shapes={
    b:new T.BoxGeometry(),o:new T.SphereGeometry(.5,7,5),r:new T.DodecahedronGeometry(.5),
    d:new T.CylinderGeometry(.5,.5,1,18),p:new T.ConeGeometry(.5,1,9),
    a:new T.TorusGeometry(.48,.02,6,40),s:new T.OctahedronGeometry(.5),
    petal:new T.OctahedronGeometry(.5),bulb:new T.SphereGeometry(.5,8,6)
  };
  const matte=new T.MeshLambertMaterial(),bright=new T.MeshBasicMaterial();
  const tmp=new T.Object3D(),color=new T.Color();
  // Deux séries d'instances, une fixe et une réécrite pour les récoltes et la vie du hameau.
  function layer(sizes){
    const pool={};
    for(const [name,n] of Object.entries(sizes)){
      const mesh=new T.InstancedMesh(shapes[name],name==='a'||name==='s'||name==='bulb'?bright:matte,n);
      mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);pool[name]=mesh;
    }
    function put(name,tint,x,y,z,w,h,d,az=0,ax=0,ay=0){
      const m=pool[name],i=m.count++;
      tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(ax,ay,az,'YXZ');tmp.updateMatrix();
      m.setMatrixAt(i,tmp.matrix);m.setColorAt(i,color.setHex(tint));
    }
    return {put,reset(){for(const m of Object.values(pool))m.count=0},
      flush(){for(const m of Object.values(pool))if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}};
  }
  const land=layer({b:850,r:540,o:760,d:210,p:800,petal:5200,bulb:24}),live=layer({b:350,r:180,o:510,d:80,p:90,a:24,s:360});
  const fixed=land.put,draw=live.put;
  function paper(w,h){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    return canvas.getContext('2d');
  }
  function map(ctx){
    const tex=new T.CanvasTexture(ctx.canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  function terrain(s){
    const p=paper(2048,1536);p.translate(1024,768);p.scale(32,32);
    function oval(x,z,w,h,tint,angle=0){
      p.beginPath();p.ellipse(x,z,w,h,angle,0,tau);p.fillStyle=tint;p.fill();
    }
    // Toute la lumière de contact est intégrée à la texture du jardin.
    function wash(x,z,w,h,inside,outside){
      p.save();p.translate(x,z);p.scale(w,h);
      const fade=p.createRadialGradient(0,0,0,0,0,1);
      fade.addColorStop(0,inside);fade.addColorStop(1,outside);
      p.fillStyle=fade;p.fillRect(-1,-1,2,2);p.restore();
    }
    const glow=paper(64,64),fade=glow.createRadialGradient(32,32,1,32,32,32);
    fade.addColorStop(0,'#fff8cfe0');fade.addColorStop(.32,'#ffb74b82');fade.addColorStop(1,'#ff8b1800');
    glow.fillStyle=fade;glow.fillRect(0,0,64,64);
    const halos=new T.InstancedMesh(new T.PlaneGeometry(1.81,1.81),new T.MeshBasicMaterial({
      map:map(glow),depthWrite:false,transparent:true,blending:T.AdditiveBlending
    }),12);
    halos.count=0;scene.add(halos);
    function lantern(x,z,h){
      wash(x,z,.81,.56,'#281438b0','#28143800');
      oval(x+.88,z-.65,1.15,.079,'#43295040',-.64);
      oval(x+1.79,z-1.31,.34,.26,'#43295040');
      wash(x,z+.4,1.86,1.68,'#ffdd658e','#ffc45700');
      fixed('d',ink,x,h*.5,z,.105,h,.105);
      fixed('d',ink,x,.18,z,.3,.36,.3);
      fixed('d',gold,x,.39,z,.18,.09,.18);
      fixed('d',ink,x,h,z,.56,.11,.56);
      fixed('bulb',0xffef99,x,h+.34,z,.49,.68,.49);
      for(const k of sides)fixed('b',wood,x+k*.217,h+.32,z,.043,.6,.069);
      fixed('p',ink,x,h+.81,z,.79,.43,.79);
      fixed('o',gold,x,h+1.05,z,.135,.17,.135);
      tmp.position.set(x,h+.34,z+.09);tmp.rotation.set(-.56,0,0);tmp.scale.setScalar(1);
      tmp.updateMatrix();halos.setMatrixAt(halos.count++,tmp.matrix);
    }
    function orchard(x,z){
      wash(x+.9,z-.78,3.54,2.4,'#1a375280','#213d4a00');
      oval(x,z,.71,.55,'#1b2b4539');
      fixed('d',wood,x,1.16,z,.59,2.32,.59);
      for(const k of sides)fixed('d',wood,x+k*.43,1.78,z,.22,1.61,.22,-k*.68);
      for(let j=0;j<4;j++){
        const u=x+cos(j*2)*.79,v=z+sin(j*2)*.75,y=2.37+j*.44;
        fixed('r',[0x246e52,0x459647,0x73ae37,0x94bd3c][j],u,y,v,2.73,2.36,2.65,j*.4);
        for(let l=0;l<26;l++){
          const a=2.4*l+j,b=(l+.5)/13-1,r=1.28*Math.sqrt(1-b*b);
          const tint=b>.45?pick([0xc3de55,0xaec844,0x86bf3f]):pick([0x308852,0x64b746,0x9aca41]);
          fixed('petal',tint,u+cos(a)*r,y+b*1.14,v+sin(a)*r,.63,.123,.32,b*.74,.28,-a);
        }
      }
      for(let l=0;l<6;l++)fixed('o',l%2?red:gold,x+cos(l*1.7)*1.57,2.45+.45*sin(l),z+sin(l*1.7)*1.44,.36,.38,.36);
    }
    function border(x,z,size,n){
      wash(x,z,size+.58,.82,'#284026bd','#24342600');
      const shade=pick([0xf86566,0xff9638,0xe68cce,0xadb4ff]);
      for(let i=0;i<n;i++){
        const a=i*2.4,r=Math.sqrt((i+.5)/n);
        const u=x+cos(a)*r*size,v=z+sin(a)*r*.53,h=.21+rand()*.32;
        fixed('petal',leaf,u,h*.5,v,.081,h,.08);
        for(const k of sides)fixed('petal',k<0?leaf:lime,u+k*.116,.138,v,.41,.109,.195,k*.56,0,a);
        for(let j=0;j<5;j++){
          const angle=j*tau/5+a;
          fixed('petal',i%3?shade:white,u+.096*cos(angle),h,v+.096*sin(angle),.218,.098,.148,.31,0,-angle);
        }
        fixed('o',gold,u,h+.052,v,.105,.094,.105);
      }
    }
    p.fillStyle='#388475';p.fillRect(-32,-24,64,48);
    const meadow=p.createLinearGradient(-7,-12,5,12);
    for(const [t,col] of [[0,'#308662'],[.32,'#83ba53'],[.65,'#82bd59'],[1,'#398669']])meadow.addColorStop(t,col);
    p.fillStyle=meadow;p.beginPath();p.roundRect(-16,-12,32,24,1.3);p.fill();
    for(let i=0;i<1300;i++)oval(rand()*60-30,rand()*44-22,.4+rand(),.32+rand()*.45,pick(['#f8ff9215','#396c7112']),rand()*PI);
    p.lineCap='round';
    function path(x,z,u,v,endX,endZ,width,tint){
      p.lineWidth=width;p.strokeStyle=tint;p.beginPath();p.moveTo(x,z);p.quadraticCurveTo(u,v,endX,endZ);p.stroke();
    }
    for(const k of sides){
      path(k*21,-24,k*15,1,k*23,24,6,'#ffe6ac');
      path(k*21,-24,k*15,1,k*23,24,5.1,'#58c8c0');
      path(k*21,-24,k*15,1,k*23,24,3.8,'#34adc2');
    }
    for(const [w,col] of [[2.58,'#47794142'],[2.35,'#65593085'],[2.25,'#b67c56'],[2.08,'#ebbc80']]){
      path(0,-8,-.25,0,0,8,w,col);
      path(-11,-3,0,-1.8,11,3,w,col);
      path(-5,0,-1,2.4,5,0,w,col);
      // Fill the narrow wedge between the two paths at the centre bed.
      path(-5,0,-2,-.12,0,0,w,col);
    }
    for(const n of s.nodes){
      if(n.kind!=='plot')oval(n.x,n.z,n.kind==='party'?2.8:1.75,n.kind==='party'?2.8:1.7,'#ebbc80');
      const spread=n.kind==='friend'?1.1:n.kind==='home'?3.74:2.06;
      wash(n.x+.24,n.z-.27,spread,spread*.79,'#43304f6e','#32173300');
      if(n.kind==='friend'){
        oval(n.x,n.z,.69,.54,'#2f24533a');
        wash(n.x+.65,n.z-.53,1.26,.84,'#35234084','#31152e00');
      }
      if(n.kind==='home')wash(n.x+1.12,n.z-.6,4.7,1.93,'#311837b9','#31183700');
      if(n.kind==='party')oval(n.x+.23,n.z-.25,1.58,1.47,'#38254847');
      if(n.kind==='plot'){
        p.fillStyle='#75393362';p.fillRect(n.x-1.08,n.z-1.31,2.43,2.42);
        wash(n.x+.24,n.z-.22,2.13,2.04,'#5a282478','#5a282400');
      }
    }
    // Pierres à joints décalés. Leur tranche suit la direction du soleil.
    for(let row=0;row<20;row++){
      const z=-6.68+row*.63;
      if(abs(z)<1.86)continue;
      const widths=row%2?[.44,.95,.44]:[.91,.92];
      let x=-.97+.026*sin(row);
      for(const w of widths){
        for(const [dy,col] of [[-.065,'#8e573d'],[0,row%3?'#f5d399':'#efc88b'],[.48,'#ffeabd']]){
          p.fillStyle=col;p.beginPath();p.roundRect(x,z+dy,w,dy===.48?.062:.55,.12);p.fill();
        }
        x+=w+.054;
      }
    }
    for(let i=0;i<6500;i++)oval(rand()*34-17,rand()*26-13,.03+rand()*.092,.033,pick(['#fff9b73e','#6c533826','#fff8d732']),rand()*PI);
    wash(-5,2,16,12,'#ffe58042','#ffe58000');
    wash(2,-8,6,2.4,'#42315db5','#2a335800');
    for(const k of sides){
      for(const [x,z,r] of [[4.64,-12.39,4.2],[15.65,-1.69,5],[11,10,5.4],[14,-9,4.5]]){
        wash(x*k,z,r,r*.79,'#1235558b','#12355500');
        for(let i=0;i<46;i++){
          const a=i*2.4,d=r*Math.sqrt(i/46);
          oval(x*k+d*cos(a),z+.72*d*sin(a),.53+.22*sin(i),.31,'#20345720',a);
        }
      }
    }
    for(const k of sides){
      lantern(k*2.35,-7.11,1.96);
      lantern(k*6.98,-1.79,1.71);
      lantern(k*15.65,5.25,2.38);
      lantern(k*15.65,-5.25,2.38);
      border(k*2.39,3.98,.97,15);
      border(k*3.1,-3.52,1.49,18);
      border(k*6.99,1.72,1.25,19);
      border(k*3.43,8.86,1.19,16);
      border(k*9.6,-7.94,1.74,18);
      border(k*12.98,7.29,1.59,16);
      orchard(k*4.64,-12.39);
      orchard(k*13.72,-12.46);
      orchard(k*16.43,-1.69);
      for(let j=0;j<21;j++){
        const x=-15+j*1.5,z=k*11.74;
        oval(x+.28,z-.22,.61,.12,'#30243f39',-.67);
        fixed('b',wood,x,.56,z,.19,1.12,.19);
        fixed('p',oak,x,1.23,z,.32,.28,.32);
        if(j<20)fixed('b',oak,x+.75,.6,z,1.5,.21,.11);
      }
      for(let j=0;j<16;j++){
        const x=k*15.65,z=-11.25+j*1.5;
        fixed('b',wood,x,.5,z,.2,1,.2);
        if(j<15)fixed('b',oak,x,.6,z+.75,.12,.19,1.5);
      }
      for(let j=0;j<18;j++){
        const x=-23+j*2.7,z=k*(14.3+rand()*2.9);
        if(abs(x)>16||k<0&&abs(abs(x)-9)<4.4)continue;
        orchard(x,z);
      }
    }
    for(let i=0;i<330;i++){
      const x=rand()*31-15.5,z=rand()*22-11;
      if(abs(x)<6.65&&abs(z)<2||abs(x)<2||abs(z-x*.28)<1.65)continue;
      oval(x+.14,z-.087,.23,.082,'#24402a56',-.49);
      fixed('p',leaf,x,.15,z,.17,.33,.15,.37);
      fixed('p',lime,x+.12,.14,z,.14,.29,.12,-.36);
      if(i%2)fixed('o',pick([gold,white,red,0xfa87af]),x,.3,z,.21,.18,.21);
    }
    for(const k of sides){
      for(let j=0;j<130;j++){
        const x=13*k+sin(j*3.1)*2.92,z=sin(j*23)*11.5;
        oval(x,z,.76,.53,'#2846320c',j);
      }
      for(let j=0;j<37;j++){
        const x=k*(19.5+sin(j*7.7)),z=j*.63-11;
        oval(x,z,.37+.15*cos(j),.052,'#ecffff99',.04*sin(j));
      }
    }
    ground=new T.Mesh(new T.PlaneGeometry(64,48),new T.MeshBasicMaterial({map:map(p)}));
    ground.rotation.x=-PI/2;scene.add(ground);
  }
  function house(x,z,k){
    fixed('b',cream,x,1.43,z,4.87,2.86,3.8);
    fixed('b',cream,x,2.73,z,3.37,3.37,3.76,PI/4);
    fixed('b',wood,x,.23,z,4.99,.46,3.88);
    fixed('b',wood,x,1,z+1.96,1.39,2.02,.16);
    fixed('d',wood,x,2,z+1.96,1.39,.16,1.39,0,PI/2);
    for(let i=-3;i<=3;i++){
      const h=1.98+Math.sqrt(.35-i*i*.032);
      fixed('b',i%2?0x2e7274:0x266567,x+.169*i,h/2,z+2.047,.159,h,.036);
    }
    fixed('d',ink,x,1.91,z+2.082,.59,.056,.59,0,PI/2);
    fixed('d',gold,x,1.91,z+2.119,.46,.045,.46,0,PI/2);
    fixed('b',wood,x,1.91,z+2.158,.048,.5,.043);
    fixed('b',wood,x,1.91,z+2.158,.5,.048,.043);
    fixed('b',ink,x,.93,z+2.09,.49,.18,.047);
    fixed('b',gold,x,.97,z+2.126,.41,.055,.047);
    fixed('o',gold,x+.38,.87,z+2.09,.18,.18,.18);
    fixed('d',ink,x,3.39,z+1.91,1.09,.13,1.09,0,PI/2);
    fixed('d',gold,x,3.39,z+2,.84,.13,.84,0,PI/2);
    fixed('b',wood,x+1.68,3.96,z-.79,.68,2.65,.67);
    fixed('b',ink,x+1.68,5.29,z-.79,.84,.24,.87);
    for(const j of sides){
      for(let i=0;i<4;i++)fixed('b',i%2?oak:0xbc7355,x+j*(.95+i*.43),.232,z+1.966,.411,.36,.076);
      fixed('b',wood,x+j*.71,1.29,z+2,.093,2.52,.146);
      fixed('b',ink,x+j*.21,3.39,z+2.08,.054,.78,.062);
      fixed('b',ink,x,3.39+j*.21,z+2.08,.78,.054,.062);
      fixed('b',wood,x+j*2.27,1.5,z+1.9,.2,2.88,.18);
      fixed('b',ink,x+j*1.49,1.62,z+1.94,1.16,1.27,.14);
      fixed('b',0xffd26c,x+j*1.49,1.62,z+2,.94,1.07,.08);
      fixed('b',wood,x+j*1.49,1.62,z+2.09,.08,1.08,.1);
      fixed('b',wood,x+j*1.49,1.62,z+2.09,.97,.08,.1);
      fixed('b',oak,x+j*1.49,.97,z+2.09,1.23,.25,.38);
      for(let i=-1;i<=1;i++){
        fixed('r',leaf,x+j*1.49+i*.33,1.15,z+2.15,.45,.39,.45);
        fixed('o',i?0xff6487:cream,x+j*1.49+i*.33,1.28,z+2.31,.18,.18,.14);
      }
      fixed('b',wood,x+j*1.36,3.86,z,3.94,.26,4.5,-j*PI/4);
    }
    if(k)roof(x,z,k,fixed);
  }
  function roof(x,z,tint,put){
    for(const j of sides)for(let i=0;i<7;i++)for(let l=-4;l<=4;l++){
      const v=.23+i*.4;
      put('b',color.setHex(tint).multiplyScalar(.78+((l+4+i*3)%5)*.064).getHex(),
        x+j*v,5.46-v,z+l*.514,.69,.23,.5,-j*.69);
    }
    put('b',tint,x,5.58,z,.42,.3,4.72);
  }
  function plot(n,rain,t){
    const {x,z,crop,ripe}=n;
    draw('b',rain?0x643a37:0x9a5837,x,.115,z,2.24,.23,2.21);
    for(const k of sides){
      draw('b',oak,x+k*1.08,.14,z,.11,.29,2.23);
      draw('b',oak,x,.14,z+k*1.08,2.23,.29,.11);
    }
    for(let i=-1;i<=1;i++){
      draw('b',rain?0x7d4636:0xb87349,x+i*.65,.24,z,.48,.12,1.98);
      for(let j=-1;j<=1;j++){
        const u=x+i*.65,v=z+j*.65;
        if(!crop){draw('o',0x663739,u,.297,v,.22,.047,.21);continue}
        const h=ripe?.49:.24;
        if(ripe&&crop==='carrot')draw('o',0xff7518,u,.42,v,.46,.54,.43);
        for(const k of sides)draw('o',k<0?leaf:lime,u+k*.095,.34+h*.55,v,.17,h,.19,k*.51+.1*sin(t*3+i+j));
        if(ripe&&crop==='flower'){
          for(let l=0;l<5;l++)draw('o',j?0xff6598:white,u+.158*cos(l*tau/5),.85,v+.158*sin(l*tau/5),.225,.17,.22);
          draw('o',gold,u,.93,v,.23,.15,.23);
        }
      }
    }
  }
  function banquet(s,t){
    draw('d',wood,0,.47,7,.83,.94,.83);
    draw('d',oak,0,.91,7,3.07,.2,3.07);
    draw('d',s.ready?red:cream,0,1.02,7,3.11,.1,3.11);
    draw('a',s.ready?cream:0xcd6046,0,1.076,7,3.02,3.02,.16,0,PI/2);
    for(let i=0;i<6;i++){
      const a=i*tau/6,x=cos(a)*1.09,z=7+sin(a)*1.09;
      draw('b',s.ready?cream:0xc1483d,x,1.083,z,.61,.018,.55,0,0,-a+.28);
      draw('d',blue,x,1.108,z,.55,.04,.55);
      draw('d',white,x,1.131,z,.495,.026,.495);
      draw('b',0x907455,x-.39*sin(a),1.094,z+.39*cos(a),.44,.032,.05,0,0,-a);
      if(s.ready||i<s.stage*2)draw('o',i%2?gold:red,x,1.22,z,.42,.3,.43);
    }
    if(!s.ready)return;
    for(let j=0;j<3;j++)draw('d',j%2?0xff8c9d:cream,0,1.2+j*.24,7,1.17-.26*j,.26,1.17-.26*j);
    draw('o',red,0,1.92,7,.31,.31,.31);
    for(let i=0;i<65;i++){
      const f=(t*.36+i*.173)%1;
      draw('s',[red,gold,blue,white][i%4],4*sin(11*i)+sin(t+i),.21+6*(1-f),7+3*cos(i*7),.12,.24,.1,i+t*4);
    }
  }
  function duck(x,z,yaw,t,small){
    const k=small?.66:1,col=small?gold:white;
    const sx=sin(yaw),sz=cos(yaw);
    draw('o',0x569486,x,.029,z,.94*k,.04,1.21*k,0,0,yaw);
    for(const j of sides){
      const step=j*.11*sin(t*8);
      draw('o',0xe9761d,x+k*(j*.16*sz+step*sx),.083*k,z+k*(-j*.16*sx+step*sz),.21*k,.16*k,.38*k,0,0,yaw);
    }
    draw('o',col,x,.42*k,z,.81*k,.67*k,1.11*k,0,0,yaw);
    const y=k*(.87+.04*sin(t*8));
    draw('o',col,x+.39*k*sx,y,z+.39*k*sz,.63*k,.62*k,.63*k);
    draw('o',0xff8325,x+.71*k*sx,y-.08*k,z+.71*k*sz,.38*k,.15*k,.31*k,0,0,yaw);
    for(const j of sides){
      draw('o',ink,x+k*(.57*sx+j*.22*sz),y+.06*k,z+k*(.57*sz-j*.22*sx),.093*k,.114*k,.09*k);
      draw('o',small?0xff9d27:cream,x+j*k*.37*sz,.48*k,z-j*k*.37*sx,.19*k,.38*k,.66*k,0,.26,yaw);
    }
  }
  function life(s,t){
    const rain=s.weather==='rain',roofTint=s.decor==='blue'?blue:s.decor==='red'?red:0x939254;
    roof(0,-9,roofTint,draw);
    if(s.decor){
      for(const k of sides)for(let l=-1;l<=1;l++)draw('o',l?gold:red,k*1.49+l*.34,1.35,-6.84,.22,.23,.22);
      for(let j=-6;j<=6;j++){
        const x=j*.39,y=2.57+x*x*.105;
        draw('b',wood,x,y,-6.62,.42,.035,.04,x*.21);
        draw('p',j%2?roofTint:gold,x,y-.16,-6.63,.37,.38,.16,PI+.06*sin(j+t*2));
      }
    }
    for(const k of sides){
      for(let i=0;i<4;i++){
        const a=t*.38+i*.26+k;
        const x=k*(19.62+1.23*sin(a)),z=4.4*cos(a);
        draw('a',0xa2eaea,x,.042,z,1.41,.84,.12,0,PI/2);
        duck(x,z,Math.atan2(k*1.23*cos(a),-4.4*sin(a)),t+i,i>0);
      }
    }
    for(let j=0;j<3;j++){
      const a=t*.41-j*.44;
      const x=-8.6+2.9*cos(a),z=5.8+1.66*sin(a);
      const dx=x-s.x,dz=z-s.z,reach=Math.max(0,1.42-Math.hypot(dx,dz));
      const avoid=Math.atan2(dx,dz);
      duck(x+reach*sin(avoid),z+reach*cos(avoid),Math.atan2(-2.9*sin(a),1.66*cos(a)),t+j,j>0);
    }
    for(let j=0;j<6;j++){
      const f=(t*.28+j/6)%1,w=.65*sin(f*PI);
      draw('r',cream,1.68+f*f*2,5.46+3*f,-9.79,w,w,w);
    }
    if(!rain)for(let j=0;j<7;j++){
      const phase=t*1.66+j*1.3,x=(j%2?-1:1)*(2.38+j*.91)+.61*sin(phase);
      const z=(j%3===0?3.96:-3.46)+.45*cos(phase),y=.82+.17*sin(phase*1.37);
      const beat=.64+.51*sin(t*16+j);
      draw('o',ink,x,y,z,.048,.059,.21);
      for(const k of sides)draw('r',j%2?0xff8745:0x70cfff,x+k*.123*cos(beat),y+.115*sin(beat),z,.29,.038,.253,k*beat);
    }
    if(rain&&!reduced?.matches)for(let i=0;i<10;i++){
      const f=(t*1.35+i*.41)%1,x=sin(i*7.26)*12,z=cos(i*13.9)*8;
      if(f<.73)draw('a',0xb7dcce,x,.025,z,.21+.56*f,.21+.56*f,.2,0,PI/2);
    }
    for(let i=0;i<(rain?245:44);i++){
      const f=(i*.279+t*(rain?1.7:.17))%1,x=(i*17.37%37)-18,z=(i*13.642%27)-13;
      if(rain)draw('s',0xe1ffff,x-1.6*f,8*(1-f),z,.046,.64,.046,-.2);
      else draw('s',0xfffcab,x+sin(t+i),.24+f*3,z,.08,.17,.08,t);
    }
    banquet(s,t);
    ground.material.color.setHex(rain?0xb2d0e7:0xfffbea);
    distance.color.setHex(rain?0x9ebad5:0xffe6aa);
    for(const [l,power] of lights){
      l.intensity=power*(rain?.88:1);
      if(l.isHemisphereLight)l.color.setHex(rain?0xcadfff:0xfff6dd);
    }
  }
  function badge(text){
    const p=paper(256,72);
    p.lineWidth=5;p.fillStyle='#32243d';p.strokeStyle='#ffdf86';p.beginPath();
    if(text){
      p.font='bold 41px sans-serif';p.textAlign='center';p.textBaseline='middle';
      const w=Math.min(248,p.measureText(text).width+44);
      p.roundRect(128-w/2,4,w,64,32);p.fill();p.stroke();
      p.fillStyle='#fff9db';p.fillText(text,128,38,210);
    }else{
      p.moveTo(128,4);p.lineTo(160,63);p.lineTo(128,52);p.lineTo(96,63);p.closePath();
      p.fillStyle='#ffdd51';p.strokeStyle='#412437';p.fill();p.stroke();
    }
    const m=new T.Sprite(new T.SpriteMaterial({map:map(p),depthTest:false,depthWrite:false}));
    m.scale.set(3.21,.91,1);m.renderOrder=9;scene.add(m);return m;
  }
  const shade=new T.Mesh(new T.CircleGeometry(.65,32),new T.MeshBasicMaterial({color:ink,opacity:.32,transparent:true,depthWrite:false}));
  shade.rotation.x=-PI/2;scene.add(shade);
  hero.scale.setScalar(1.11);
  const signs=[],pointer=badge(''),pos=new T.Vector3();
  function build(s){
    terrain(s);house(0,-9,0);house(-9,-14.5,blue);house(9,-14.5,red);
    for(const n of s.nodes){
      const label=badge(placeLabel(c.lang,n.kind,n.label));
      let npc;
      if(n.kind==='friend'){
        npc=actor(n.x<0?'cat':'keeper',n.x<0?'#bb5250':'#3595bd');
        npc.position.set(n.x,0,n.z);scene.add(npc);
      }
      signs.push({label,npc});
    }
    land.flush();
  }
  function mark(s,n,i,t,play){
    const {npc,label}=signs[i],goal=s.targets.includes(n.id),near=s.near===n.id;
    if(n.kind==='plot')plot(n,s.weather==='rain',t);
    if(npc){
      npc.rotation.y=Math.atan2(s.x-n.x,s.z-n.z);
      npc.userData.mood=n.bond>=s.affection?'glad':near?'listen':'idle';
      animate(npc,n.bond>=s.affection?2:n.bond?1:0,t+i);
    }
    const size=n.kind==='party'?3.88:n.kind==='plot'?3.41:2.28;
    if(goal||near)draw('a',near?white:0xffc225,n.x,.081,n.z,size+.1*sin(t*4),size,.62,0,PI/2);
    const y=npc?3.12:n.kind==='home'?4.44:n.kind==='party'?3.8:2.68;
    pos.set(n.x,y,n.z).project(camera);
    const inside=abs(pos.x)<.87&&abs(pos.y)<.71;
    label.visible=play&&inside&&(goal||near&&n.kind!=='plot'||!!npc);
    if(label.visible){
      if(n.z>s.z&&abs(n.x-s.x)<1.9&&n.z-s.z<3.6)pos.x+=pos.x>0?-.165:.165;
      label.position.copy(pos).unproject(camera);
    }
    if(play&&goal&&!inside){
      // Project the same anchor used for the sign. A doorway can be on
      // screen while its raised name sits just behind the top HUD.
      const k=Math.max(abs(pos.x)/.86,abs(pos.y)/.595);
      if(k>1){
        pointer.visible=true;pointer.material.rotation=-Math.atan2(pos.x*1.6,pos.y);
        pointer.position.set(pos.x/k,pos.y/k,0).unproject(camera);
      }
    }
  }
  let cx,cz;
  return function paint(s,clock,dt,mode){
    if(!signs.length)build(s);
    const cover=mode==='cover',still=reduced?.matches,t=still?0:clock;
    const ease=still||!dt?1:1-Math.exp(-11*dt);
    cx=cx===undefined?s.x:cx+(s.x-cx)*ease;
    cz=cz===undefined?s.z:cz+(s.z-cz)*ease;
    const x=cx*.85,z=cz*.86-.69;
    if(camera.zoom!==.94){camera.zoom=.94;camera.updateProjectionMatrix()}
    camera.position.set(x,35,z+26);camera.lookAt(x,.72,z);camera.updateMatrixWorld();
    scene.fog=cover?haze:distance;scene.background=cover?sky:backdrop;
    if(cover){
      portrait.position.set(-1.77,3.55,9.78);portrait.lookAt(-2.34,1.22,2.6);
      hero.position.set(0,0,3);hero.rotation.y=-.34;
    }else{
      hero.position.set(s.x,0,s.z);
      const diff=Math.atan2(s.dx,s.dz)-hero.rotation.y;
      hero.rotation.y+=Math.atan2(sin(diff),cos(diff))*Math.min(1,ease*2);
    }
    shade.position.set(hero.position.x,.035,hero.position.z);
    hero.userData.speed=s.moving?1:0;hero.userData.mood=s.ready?'glad':s.near?'listen':'idle';
    live.reset();pointer.visible=false;
    life(s,t);
    s.nodes.forEach((n,i)=>mark(s,n,i,t,mode==='play'));
    live.flush();
    if(cover)return {camera:portrait};
  };
}
