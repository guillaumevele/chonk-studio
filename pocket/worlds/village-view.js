import {softBox,softRod,softStone} from './soft.js';
import {animate} from './actor.js';
import {placeLabel} from './game-en.js';
import {pen,lamps} from './village.js';
import {modeller} from './kit.js';
import {kitchenGarden} from './village-garden.js';
import {works} from './village-works.js';
import {spot,siteName,lots,pages} from './village-build.js';
import {growth,beds,join,puffs} from './village-flora.js';
import {painter,density,shadow} from './village-ground.js';
import {cottage,lantern} from './village-cottage.js';

export function view({scene,camera,hero,actor,THREE:T,c}){
  const {sin,cos,abs,min,max,hypot,PI}=Math,tau=2*PI,sides=[-1,1];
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
    b:softBox(T),o:new T.SphereGeometry(.5,12,8),r:softStone(T,new T.DodecahedronGeometry(.5)),
    d:softRod(T,.5,.5,1,20),
    a:new T.TorusGeometry(.48,.02,10,40),s:new T.OctahedronGeometry(.5),
    leaf:growth(T).leaf([-.5,0,0],[0,1,0],[1,0,0],1,1,0xffffff,{bend:.12,fold:.2}).geo(),
    bloom:growth(T).bloom([0,0,0],1,0xffffff,{heart:0xffe08a,lean:.3}).geo(),
    flag:growth(T).plate([[-.5,.5,0],[.5,.5,0],[0,-.5,.06]],[0,.35,.94],0xffffff,q=>.8+.25*q[1]).geo()
  };
  const matte=new T.MeshLambertMaterial(),bright=new T.MeshBasicMaterial();
  const leafy=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),lit=new T.MeshLambertMaterial({vertexColors:true}),flat=new T.MeshBasicMaterial({vertexColors:true});
  const tmp=new T.Object3D(),color=new T.Color();
  // Deux séries d'instances, une fixe et une réécrite pour les récoltes et la vie du hameau.
  function layer(sizes){
    const pool={};
    for(const [name,n] of Object.entries(sizes)){
      const mesh=new T.InstancedMesh(shapes[name],name==='a'||name==='s'?bright:shapes[name].attributes.color?leafy:matte,n);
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
  const live=layer({b:240,o:240,d:60,a:36,s:360,leaf:320,bloom:80,flag:20}),draw=live.put;
  const model=modeller(T),haze2=puffs(T,scene,90),dust=puffs(T,scene,40,{shade:0xd9b98a,light:0xfff3d8}),under=puffs(T,scene,40,{flat:true,shade:0x24284a,light:0x24284a});
  // One baked prop, standing in several places.
  function stand({solid,glow},places,skin=lit){
    for(const [geo,mat] of [[solid,skin],[glow,flat]])if(geo){
      const m=new T.InstancedMesh(geo,mat,places.length);
      places.forEach(([x,y,z,k=1,turn=0,wide=k],i)=>{tmp.position.set(x,y,z);tmp.rotation.set(0,turn,0);tmp.scale.set(wide,k,k);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix)});
      m.frustumCulled=false;scene.add(m);
    }
  }
  function piece({solid,glow},x=0,y=0,z=0){
    const g=new T.Group();if(solid)g.add(new T.Mesh(solid,lit));if(glow)g.add(new T.Mesh(glow,flat));
    g.position.set(x,y,z);scene.add(g);return g;
  }
  function paper(w,h){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    return canvas.getContext('2d',{willReadFrequently:true});
  }
  function map(ctx){
    const tex=new T.CanvasTexture(ctx.canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
  }
  const fence=16,crowns=[0x1f5c48,0x2f8347,0x57a23c,0x9ac544,0xd3e06a];
  let worn=()=>9;
  function terrain(s){
    const k=density(),p=document.createElement('canvas').getContext('2d',{alpha:false});
    p.canvas.width=64*k;p.canvas.height=48*k;p.translate(32*k,24*k);p.scale(k,k);
    const paint=painter(p,rand,pick),{wash,oval,lane,round,trail,fringe,turf,slab,gravel}=paint;
    p.fillStyle='#3a8a6f';p.fillRect(-32,-24,64,48);
    const meadow=p.createLinearGradient(-9,-15,7,15);
    for(const [t,col] of [[0,'#348a62'],[.3,'#7cb553'],[.65,'#80bd58'],[1,'#439268']])meadow.addColorStop(t,col);
    p.fillStyle=meadow;p.fillRect(-32,-24,64,48);
    // Broad patches of light and shade, never a visible rim.
    for(let i=0;i<150;i++)wash(rand()*64-32,rand()*48-24,2.2+rand()*4.6,1.6+rand()*2.8,pick(['#e6ee7a3c','#2c6f5a30','#a6d86038','#3c8a4a34']),rand()*PI);
    wash(-5,2,19,14,'#ffe87a58');
    for(const j of sides)wash(j*30,0,13,30,'#1d5f6466');
    wash(0,-23,34,9,'#1d5a6070');wash(0,22,34,8,'#1d5a6066');
    // Water first: sand, foam, then blue by degrees.
    const river=trail(sides.map(j=>lane(j*22,-24,j*16.6,1,j*23.6,24,6)));
    river.fill([[.75,'#2f6f4a50',.3],[.42,'#b98f5a',.2],[.3,'#ecd092',.16],[.1,'#d6b87c',.13],[-.04,'#f4fff4',.12],[-.11,'#a8ece0',.12]]);
    for(let i=0;i<14;i++){const f=i/13,c=[[122,220,209],[44,158,186]].reduce((a,b)=>a.map((q,l)=>Math.round(q+(b[l]-q)*Math.sqrt(f))));river.fill([[-.17-f*1.75,`rgb(${c})`,.14+.12*f]])}
    p.lineCap='round';
    for(const j of sides)for(let i=0;i<150;i++){
      const z=-23+i*.31,x=j*19.4+rand()*5-2.5,d=river.dist(x,z);if(d>-.3)continue;
      const w=.16+rand()*.42;p.strokeStyle=d>-1.2?'#eafff280':'#c9f6f266';p.lineWidth=.03+rand()*.03;p.beginPath();p.moveTo(x-w,z);p.quadraticCurveTo(x,z-.09-rand()*.08,x+w,z+.02);p.stroke();
    }
    const gate=pen.gates[0].at,west=pen.gates[1].at;
    const roads=trail([lane(0,-8,-.25,0,0,8,2.12),lane(-11,-3,0,-1.8,11,3,2.02),lane(gate,pen.z1-.3,gate-.3,0,gate,1.6,1.7),lane(0,west,1.8,west+.3,pen.x0+.3,west,1.5),
      round(0,.05,2.5,2.05),round(0,-6.75,2.35,1.2),...(site?.ways({lane,round})??[]),
      ...s.nodes.filter(n=>n.kind==='friend'||n.kind==='party').map(n=>round(n.x,n.z,n.kind==='party'?2.75:1.55,n.kind==='party'?2.6:1.4))]);
    worn=roads.dist;
    turf(9500,-32,-24,64,48,['#d9ef8a52','#2f7a4a52','#8ccf5a58','#f0f7a640'],(x,z)=>worn(x,z)<.05||river.dist(x,z)<.35);
    roads.fill([[.3,'#2f6a4238',.12],[.17,'#5e4a3466',.1],[.09,'#8f5d42'],[.02,'#c98d5f'],[-.05,'#e6b47a'],[-.3,'#edc288',.14]]);
    p.save();
    for(let i=0;i<260;i++){const x=rand()*30-15,z=rand()*22-11;if(worn(x,z)<-.45)wash(x,z,.5+rand()*.9,.3+rand()*.4,pick(['#fff0bd55','#b9774838','#ffe2a055']),rand()*PI)}
    p.restore();
    gravel(5200,roads,['#c99763','#f8deac','#b07c55','#fbe9c2','#d8a873'],-17,-11,34,22);
    fringe(roads,['#4f9a48','#7dbb50','#3a8348','#a5d160']);fringe(river,['#4a8f4c','#79b455','#c9cf74'],.5);
    // The crossroads: a round of setts worn into the earth.
    slab(0,.05,.62,.54,'#f7dcae',{r:.24});
    for(const [r,n] of [[1.94,31],[1.5,24],[1.07,17],[.65,10]])for(let i=0;i<n;i++){const a=(i+(n%2)*.5)*tau/n;slab(cos(a)*r,.05+sin(a)*r*.86,r<.8?.36:.375,.375,pick(['#f1cf96','#e7bf85','#f7dcae','#dfb47c']),{turn:a+PI/2,r:.1})}
    garden.soil({p,oval,wash,rand,pick,slab,turf,blade:paint.blade});
    site?.soil({oval,wash,gravel,roads,slab});
    // Flagstones from the door to the table, laid by hand.
    for(let row=0;row<20;row++){
      const z=-6.42+row*.63;if(abs(z)<2.02||z>4.6)continue;
      const widths=row%2?[.47,.92,.47]:[.93,.93];let x=-.97+.03*sin(row*3);
      for(const w of widths){slab(x+w/2,z+.02*sin(row*5+x),w+.02*sin(row*7),.57,pick(['#f5d6a2','#eec992','#f9e0b4','#e6bd86']),{turn:(rand()-.5)*.045,r:.13});x+=w+.05}
    }
    for(const n of s.nodes){
      if(n.kind==='friend'){wash(n.x+.32,n.z-.22,1.05,.62,'#33204a80',-.5);wash(n.x,n.z,.62,.42,'#2a1c4490')}
      if(n.kind==='home'){wash(0,-7,3.3,.85,'#31183790');wash(3.2,-8.4,2.2,2.6,'#31183766');wash(0,-6.55,1.3,.4,'#31183766')}
      if(n.kind==='party'){wash(.3,6.75,2.35,2,'#38254896');wash(0,7,1.3,1.1,'#38254866')}
      if(n.kind==='plot'){wash(n.x+.2,n.z-.1,1.75,1.65,'#5a282490')}
    }
    for(const j of sides){
      for(const [x,z,r] of [[4.64,-12.2,3.4],[13.72,-12.3,3.4]])wash(x*j,z,r,r*.8,'#12355590');
      wash(j*fence,0,.6,12.2,'#24402a66');wash(0,j*11.74,16.5,.5,'#24402a66');
    }
    for(const [x,z,h] of lamps){wash(x,z+.35,2.5,2,'#ffdd658a');if(h>1.8&&abs(x)<3)continue;wash(x+.72,z-.5,1.05,.13,'#43295090',-.62);wash(x,z,.42,.28,'#28143890')}
    const tex=map(p);tex.anisotropy=8;
    ground=new T.Mesh(new T.PlaneGeometry(64,48),new T.MeshBasicMaterial({map:tex}));
    ground.rotation.x=-PI/2;scene.add(ground);
    shore(river);
  }
  // Reeds, stones and water lilies where the grass meets the river.
  function shore(river){
    for(const j of sides)for(let i=0;i<64;i++){
      const z=-15+i*.48+rand()*.3,bank=i%2?1:-1,x0=j*19.4;let x=x0;for(let q=0;q<60&&river.dist(x,z)<.12;q++)x+=bank*.08;
      const b=plants.at(x,z);
      if(bank*j<0&&lamps.some(([u,v])=>abs(v-z)<.8&&u*j>10))continue;
      if(i%5===0){b.boulder([x-bank*.25,.06,z],[.5+rand()*.4,.34,.42],0x9d9a94,0x86b45c,i);if(i%2)b.boulder([x-bank*.1,.04,z+.36],[.28,.2,.26],0xb8b1a6,null,i+3,14)}
      else if(i%7<3){for(let q=0;q<7;q++)b.blade([x+rand()*.5-.35*bank,0,z+rand()*.4],.55+rand()*.6,.075,(rand()-.5)*.5,pick([0x4f9446,0x7fb14a,0x3a7d4b]),{fwd:.12});
        for(let q=0;q<2;q++){const u=x+rand()*.4-.3*bank,v=z+rand()*.3;b.blade([u,0,v],.92,.035,.1,0x6f9a48);b.lump(u+.08,.92,v+.08,.05,.15,.05,0x7a4630,{seg:7,rows:5})}}
      else b.tuft([x,0,z],1.1,[0x4c9a4a,0x8ec455],rand);
      if(i%6===2){const u=j*(18+rand()*3.6),r=.3+rand()*.14;if(river.dist(u,z)<-.7)for(let q=0;q<3;q++){const a=q*2.1+i,g=r*(1-q*.2);b.leaf([u+cos(a)*.42-g,.05+q*.004,z+sin(a)*.34],[0,1,0],[1,0,.2*sin(a)],g*2,g*1.9,q?0x4fa25a:0x3a8f5c,{rows:[[0,.42],[.2,.92],[.5,1],[.82,.76],[1,0]],bend:0,fold:.04});if(!q)b.bloom([u+cos(a)*.42,.13,z+sin(a)*.34],.34,i%4?0xffc4dc:0xfff4ea,{petals:7})}}
    }
  }
  function tree(kind){
    const b=growth(T),r=rand,h=[2.55,2.75,2.45][kind];
    const lumps=[[0,h+.25,0,1.42,1.12,1.32],[.92,h-.18,.34,1.06,.9,1],[-.94,h-.05,.22,1.1,.94,1.02],[.1,h-.25,.86,1.04,.86,.9],[-.2,h+1.05,-.12,1.02,.86,.98],[.5,h+.78,.3,.86,.74,.84]].map((l,i)=>l.map((v,q)=>v*(1+.07*sin(kind*3+i*2+q))));
    b.crown(lumps,{colors:crowns,size:.58,count:430,r,wide:.66,lift:.26});
    for(let i=0;i<9;i++){const a=i*2.4+kind,[x,y,z,u,v,w]=lumps[i%6],q=.35+.4*sin(i*5);b.fruit([x+cos(a)*u*1.02,y+q*v*.6-.1,z+Math.abs(sin(a))*w*1.06+.05],.38,i%2?0xe8493a:0xffb52a)}
    const wood2=model(k=>{
      k.tube(0x8a4c33,[0,0,0],[[0,-.1,0],[.05,.7,.02],[-.04,1.4,0],[0,2.1,0]],.27,undefined,{seg:11,long:10});
      for(let i=0;i<5;i++){const a=i*tau/5+.4;k.tube(0x7d432e,[0,0,0],[[cos(a)*.1,.55,sin(a)*.1],[cos(a)*.3,.16,sin(a)*.3],[cos(a)*.6,-.05,sin(a)*.55]],.1,undefined,{seg:7,long:6})}
      for(const q of sides)k.tube(0x9a5a3c,[0,0,0],[[0,1.1,.05],[q*.45,1.75,.12],[q*.85,2.25,.2]],.11,undefined,{seg:7,long:6});
      k.ring(0x6b3a2b,[.03,.82,.27],[.09,.03],undefined,{seg:12});
    });
    return join(T,wood2.solid,b.geo());
  }
  function furnish(s){
    const trees=[0,1,2].map(tree);let n=0;
    const orchard=(x,z,k=1)=>{const m=new T.Mesh(trees[n++%3],leafy);m.position.set(x,0,z);m.rotation.y=(n%2?.25:-.3)+n*.11;m.scale.setScalar(k*(.94+.05*(n*7%4)));scene.add(m)};
    for(const k of sides){
      orchard(k*4.64,-12.39);orchard(k*13.72,-12.46);
      for(let j=0;j<18;j++){
        const x=-23+j*2.7+rand()*.7,z=k*(14.3+rand()*2.9);
        if(abs(x)>15.6||k<0&&abs(abs(x)-9)<4.4)continue;
        orchard(x,z);
      }
      // The far bank is wooded too, so nothing stops short.
      for(let j=0;j<12;j++)orchard(k*(23.6+(j%3)*2.2+rand()),-16.5+j*3.05,1.05);
    }
    const post=model(k=>{k.box(0x9a5637,[0,.52,0],[.23,1.16,.23],undefined,{cut:.045}).box(0xd99152,[0,1.13,0],[.34,.09,.34],undefined,{cut:.03}).rod(0xd99152,[0,1.24,0],[.19,.18,.03],[0,PI/4,0]).ball(0xe7a968,[0,1.35,0],.12);
      k.ball(0x6f8f4a,[.12,.05,.1],[.26,.14,.22]).ball(0x5b3526,[0,.86,.12],.05).ball(0x5b3526,[0,.46,.12],.05)});
    const rail=model(k=>{for(const [y,w,c] of [[.86,.17,0xd98f4f],[.46,.19,0xc67f45]])k.box(c,[.78,y+.012*sin(y*9),0],[1.58,w,.1],[0,0,.012*sin(y*20)],{cut:.035});k.box(0xa8683c,[.55,.86,.052],[.5,.02,.01],undefined,{cut:0}).box(0x9a5d36,[1,.47,.052],[.7,.02,.01],undefined,{cut:0})});
    const posts=[],rails=[];
    for(const k of sides){
      for(let j=0;j<=21;j++)posts.push([-fence+j*2*fence/21,0,k*11.74]);
      for(let j=0;j<21;j++)rails.push([-fence+j*2*fence/21,0,k*11.74,1,0,2*fence/21/1.56]);
      for(let j=1;j<15;j++)posts.push([k*fence,0,-11.74+j*23.48/15]);
      for(let j=0;j<15;j++)rails.push([k*fence,0,-11.74+(j+1)*23.48/15,1,PI/2,1.005]);
    }
    stand(post,posts);stand(rail,rails);
    const glow=paper(64,64),fade=glow.createRadialGradient(32,32,1,32,32,32);
    for(const [t,a] of [[0,'9a'],[.2,'62'],[.45,'2a'],[.75,'0a'],[1,'00']])fade.addColorStop(t,'#ffc65c'+a);
    glow.fillStyle=fade;glow.fillRect(0,0,64,64);
    const halos=new T.InstancedMesh(new T.PlaneGeometry(2.3,2.3),new T.MeshBasicMaterial({map:map(glow),depthWrite:false,transparent:true,blending:T.AdditiveBlending}),lamps.length);
    halos.frustumCulled=false;scene.add(halos);
    // The pair beside the front door is lower, clear of the eaves.
    const tall=([x,,h])=>abs(x)<3?1.42:h;
    for(const h of new Set(lamps.map(tall)))stand(model(lantern(h)),lamps.filter(l=>tall(l)===h).map(([x,z])=>[x,0,z]));
    lamps.forEach((l,i)=>{tmp.position.set(l[0],tall(l)+.28,l[1]+.26);tmp.rotation.set(-.93,0,0);tmp.scale.setScalar(1);tmp.updateMatrix();halos.setMatrixAt(i,tmp.matrix)});
    const rgb=c=>{color.setHex(c);return [color.r,color.g,color.b]};
    const house=(x,z,tint,wall,opt)=>{
      const h=cottage(T,model,{W:4.87,D:3.8,H:2.86,r:rand,wall,wood:0x9b5235,base:[0xd78b49,0xbc7355,0xc98052,0xa9614a],roof:[1,1,1],greens:[0x3e9c51,0x7cbb46,0x2f8347],petals:[0xff6487,0xfff0e2,0xffb52a],win:[1.49,1.68,1.1,1.2],box:0xc67a42,stack:[1.68,-.79],stackTop:5.25,...opt});
      piece(h,x,0,z);const m=new T.Mesh(h.roof,new T.MeshLambertMaterial({vertexColors:true,color:tint}));m.position.set(x,0,z);scene.add(m);return m.material;
    };
    roofs=house(0,-9,0x939254,cream);house(-9,-14.5,blue,0xffe6c4,{leaf:0xa8483a});house(9,-14.5,red,0xf7efd2,{leaf:0x3d5f9c});
    sow(s);lay(s);
  }
  function border(x,z,size,n){
    const main=pick([0xf86566,0xff9638,0xe68cce,0xadb4ff]);
    for(let i=0;i<n;i++){
      const a=i*2.4,r=Math.sqrt((i+.5)/n),u=x+cos(a)*r*size,v=z+sin(a)*r*.56,b=plants.at(x,z);
      b.flower([u,0,v],.24+rand()*.3*(1-r*.4),.36+rand()*.1,i%3?main:white,i%2?leaf:0x6cb545,rand);
      if(i%2)b.tuft([u+.1,0,v+.06],.62,[0x3b8f49,0x7cbb46],rand,5);
    }
    for(let i=0;i<9;i++){const a=i*tau/9+x;plants.at(x,z).boulder([x+cos(a)*(size+.2),.05,z+sin(a)*.76],[.3+.1*sin(i*3),.2,.24],pick([0xbfae9c,0xd4c6b2,0xa79a90]),null,i,12)}
  }
  // Grass and small flowers wherever nobody walks or builds.
  function sow(s){
    const patches=[[-3.1,-3.72,1.4,22],[-6.99,1.72,1.2,22],[4.1,-1.5,1,18]];
    for(const k of sides){patches.push([k*2.52,4.1,.95,17],[k*3.75,8.95,1.1,18],[k*12.98,site&&k<0?8:7.29,1.5,20]);if(k<0&&!site)patches.push([-9.6,-7.94,1.6,20])}
    for(const q of patches)border(...q);
    const clear=(x,z,m)=>worn(x,z)>.16+m&&!(x>pen.x0-.4&&x<pen.x1+.4&&z>pen.z0-.4&&z<pen.z1+.4)&&!(abs(x)<2.8&&z<-6.4)&&patches.every(([u,v,w])=>hypot((x-u)/(w+.35),(z-v)/.95)>1)
      &&(!site||lots.every(l=>hypot(x-l.x,z-l.z)>2.4)&&pages.every(([u,v])=>hypot(x-u,z-v)>.9))&&lamps.every(([u,v])=>hypot(x-u,z-v)>.75);
    for(let i=0;i<560;i++){
      const x=rand()*31-15.5,z=rand()*22.6-11.3;if(!clear(x,z,0))continue;const b=plants.at(x,z);
      b.tuft([x,0,z],.72+rand()*.42,pick([[0x3b8f49,0x7cbb46],[0x2f8347,0x57a23c],[0x5aa544,0xa4ce58]]),rand,7);
      if(i%3===0){const c=pick([0xffc93c,white,0xf2584a,0xfa87af]);for(let q=0;q<2+i%2;q++)b.flower([x+.16+q*.17,0,z+.1*sin(q*4)],.2+rand()*.15,.26,c,leaf,rand,{petals:c===white?7:5})}
    }
    for(let i=0;i<150;i++){const k=i%2?1:-1,x=k*(22.4+rand()*7),z=rand()*30-15;plants.at(x,z).tuft([x,0,z],1.1+rand()*.4,[0x2f7a4c,0x5fa04a],rand)}
    for(let i=0;i<90;i++){const x=rand()*32-16,z=(i%2?1:-1)*(12.4+rand()*4);plants.at(x,z).tuft([x,0,z],1+rand()*.4,[0x2f7a4c,0x5fa04a],rand)}
  }
  function plot(n,rain,t){
    const {x,z,crop,ripe}=n,soil=rain?0x6f4137:0xa5613c;
    draw('b',rain?0x5c3431:0x86492f,x,.12,z,2.1,.2,2.1);
    for(let i=-1;i<=1;i++){
      draw('d',soil,x+i*.65,.2,z,.54,2.02,.34,0,PI/2);
      for(let j=-1;j<=1;j++){
        const u=x+i*.65,v=z+j*.65,q=i*2+j*5;
        if(!crop){draw('o',rain?0x4f2b2c:0x7a4230,u,.352,v,.27,.05,.24);continue}
        const h=ripe?.5:.27,sway=.1*sin(t*2.4+q);
        if(ripe&&crop==='carrot')draw('o',0xff7a1c,u,.38,v,.36,.34,.36);
        for(let l=0;l<(ripe?5:3);l++){
          const a=l*tau/(ripe?5:3)+q,up=crop==='carrot'&&ripe?.95:.6;
          draw('leaf',l%2?lime:0x4ea54a,u+cos(a)*h*.34,.38+h*.42*up,v+sin(a)*h*.34,h*1.12,h*.8,h*.52,up+sway,0,-a);
        }
        if(ripe&&crop==='flower'){draw('d',0x5aa544,u,.55,v,.05,.44,.05);draw('bloom',j?0xff6598:white,u+sway*.3,.8,v,.56,.56,.56,0,.12,q)}
      }
    }
  }
  // The long table: a cloth that falls in folds, six places, six stools.
  const table={},china=new T.MeshLambertMaterial({vertexColors:true,color:color.setRGB(1.5,1.46,1.42).clone()});
  function lay(s){
    stand(model(k=>{for(const a of [0,PI/2])k.box(0xb0683f,[0,.13,0],[1.05,.055,.055],[0,a,0]);
      for(let i=0;i<4;i++){const a=i*PI/2+PI/4;k.rod(0x8c4d33,[cos(a)*.17,.17,sin(a)*.17],[.035,.36],[-sin(a)*.2,0,cos(a)*.2])}
      k.rod(0xd78b49,[0,.38,0],[.26,.09]).rod(0xe5483a,[0,.44,0],[.22,.06,.2])}),Array.from({length:6},(_,i)=>{const a=(i+.5)*tau/6;return [cos(a)*1.52,0,7+sin(a)*1.46,1,i]}));
    const plots=s.nodes.filter(n=>n.kind==='plot');
    stand(model(k=>{for(const q of sides){k.box(0xd78b49,[q*1.1,.17,0],[.12,.34,2.3],undefined,{cut:.035}).box(0xc97f43,[0,.17,q*1.1],[2.3,.34,.12],undefined,{cut:.035});for(const r of sides)k.box(0xa9643c,[q*1.1,.21,r*1.1],[.2,.42,.2],undefined,{cut:.04})}
      for(const q of sides)k.box(0xb06f3e,[0,.17,q*1.165],[2.1,.02,.01],undefined,{cut:0});k.box(0xa9643c,[.78,.42,1.02],[.045,.4,.045]).box(0xfff0cf,[.78,.62,1.04],[.34,.22,.04],undefined,{cut:.02}).ball(0x4ea54a,[.78,.63,1.07],[.12,.1,.02])}),plots.map(n=>[n.x,0,n.z]));
    const cloth=growth(T).sheet((u,v)=>{const a=v*tau,f=Math.max(0,u-.66)/.34,r=1.56*Math.min(1,u/.66)+.07*f*(1+.9*sin(a*12)),e=Math.max(0,.06-Math.abs(u-.66))*.35;return [cos(a)*(r-e),1.02-f*.36-e*.4,sin(a)*(r-e)]},14,72,0xffffff,(u,v)=>u>.68?.74+.22*sin(v*tau*12)*Math.min(1,(u-.66)*5):1).geo();
    // Winding depends on the fold; the leafy material draws both faces.
    table.cloth=new T.Mesh(cloth,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));table.cloth.position.set(0,0,7);scene.add(table.cloth);
    const place=k=>{k.rod(0xf6e7c8,[0,1.035,0],[.33,.02]).rod(0x167ca1,[0,1.055,0],[.29,.03]).rod(0xfffaf0,[0,1.07,0],[.265,.03,.25]).ring(0xfffdf6,[0,1.085,0],[.235,.022],[PI/2,0,0]).rod(0xeee6d8,[0,1.08,0],[.17,.02]);
      k.box(0xd9dde6,[.37,1.045,.02],[.035,.018,.3],undefined,{cut:.006}).box(0x8c4d33,[.37,1.047,.13],[.045,.022,.12],undefined,{cut:.008}).box(0xd9dde6,[-.37,1.045,.04],[.03,.018,.28],undefined,{cut:.006});for(let i=-1;i<=1;i++)k.box(0xd9dde6,[-.37+i*.025,1.045,-.13],[.012,.018,.1],undefined,{cut:0});
      k.lathe(0x9fe0ea,[.3,1.03,-.27],[[.05,0],[.085,.02],[.1,.17],[.085,.17],[.07,.04]],undefined,{seg:14}).rod(0xd9455a,[.3,1.12,-.27],[.08,.02])};
    const round6=Array.from({length:6},(_,i)=>{const a=(i+.5)*tau/6;return [cos(a)*1.08,0,7+sin(a)*1.06,1,PI/2-a]});
    stand(model(place),round6,china);
    stand(model(k=>k.rod(0x8c4d33,[0,.5,0],[.16,.94,.13]).rod(0x9b5235,[0,.07,0],[.52,.12,.34]).rod(0xa9643c,[0,.92,0],[.62,.1,.72])),[[0,0,7]]);
    // A tomato pie or a bowl of golden soup, for whoever has said hello.
    const dishes=[model(k=>{k.lathe(0xd99148,[0,1.08,0],[[.14,0],[.2,.05],[.235,.11],[.2,.115],[.18,.085]],undefined,{seg:22}).rod(0xd8402f,[0,1.165,0],[.19,.03]);for(let i=0;i<12;i++){const a=i*tau/12;k.ball(0xe9ab5c,[cos(a)*.205,1.19,sin(a)*.205],[.09,.06,.09])}for(let i=0;i<4;i++)k.ball(0xfff3dc,[cos(i*2.4)*.1,1.185,sin(i*2.4)*.1],[.09,.03,.08]);k.ball(0x4ea54a,[0,1.2,0],[.12,.02,.07])}),
      model(k=>{k.lathe(0xfff6e4,[0,1.08,0],[[.08,0],[.16,.03],[.22,.12],[.225,.145],[.2,.14],[.17,.09]],undefined,{seg:22}).rod(0xffb52a,[0,1.195,0],[.195,.02]);for(let i=0;i<5;i++)k.ball(i%2?0xfff1c9:0xe88a22,[cos(i*2.4)*.1,1.21,sin(i*2.4)*.1],[.07,.03,.07]);k.ball(0x5aa544,[.03,1.215,.02],[.1,.02,.05],[0,.6,0])})];
    table.food=round6.map(([x,y,z],i)=>piece(dishes[i%2],x,y,z));
    const vase=model(k=>k.lathe(0x2f86b0,[0,1.03,0],[[.1,0],[.17,.09],[.15,.2],[.08,.28],[.1,.33]],undefined,{seg:20}).ring(0xffe9b8,[0,1.15,0],[.168,.014],[PI/2,0,0]).lathe(0xb97a3f,[.52,1.03,.1],[[.16,0],[.24,.12],[.22,.12],[.15,.03]],undefined,{seg:20}).ball(0xe0a458,[.46,1.15,.12],[.26,.16,.16],[0,.5,0]).ball(0xd3934a,[.58,1.15,.04],[.25,.15,.15],[0,-.6,0]).ball(0xeab467,[.52,1.21,.13],[.24,.13,.14],[0,1.4,0]).lathe(0xfff1d0,[-.5,1.03,.05],[[.1,0],[.13,.1],[.08,.22],[.1,.3]],undefined,{seg:18}).ring(0xfff1d0,[-.62,1.18,.05],[.075,.02],undefined,{seg:14})),b=growth(T);
    for(let i=0;i<9;i++){const a=i*2.4,r=.2*Math.sqrt(i/9);b.leaf([0,1.33,0],[0,1,0],[cos(a),.7,sin(a)],.34,.16,i%2?0x4ea54a:0x86c24c);b.bloom([cos(a)*r*1.1,1.6-.1*r*5,sin(a)*r*1.1],.27,[0xff6d8d,0xfff4e4,0xffb52a][i%3],{spin:i})}
    table.vase=piece({solid:join(T,vase.solid,b.geo())},0,0,7);table.vase.children[0].material=china2;
    // Three tiers of cake, iced to the edge.
    const drip=growth(T);for(const [r,y] of [[.6,1.3],[.44,1.58],[.28,1.84]])drip.sheet((u,v)=>{const a=v*tau,f=max(0,u-.6)/.4;return [cos(a)*(r*min(1,u/.6)+.025*f),y-f*(.08+.05*sin(a*9)+.03*sin(a*5+1))+.03*sin(min(1,u/.6)*PI),sin(a)*(r*min(1,u/.6)+.025*f)]},8,54,r===.44?0xff9db0:0xfff4df);
    const cake=model(k=>{k.lathe(0xfff8ea,[0,1.03,0],[[.3,0],[.08,.03],[.08,.06],[.72,.08],[.74,.1],[0,.1]],undefined,{seg:32});for(const [r,y,h] of [[.6,1.2,.22],[.44,1.46,.24],[.28,1.72,.24]])k.rod(0xe9b06a,[0,y,0],[r,h],undefined,{seg:32});
      for(let i=0;i<12;i++){const a=i*tau/12;k.ball(i%2?0xe5483a:0xffb52a,[cos(a)*.52,1.33,sin(a)*.52],.11)}for(let i=0;i<8;i++){const a=i*tau/8;k.ball(0xfffaf0,[cos(a)*.37,1.61,sin(a)*.37],.1)}
      for(let i=0;i<5;i++){const a=i*tau/5;k.rod([0x3aa0c8,0xff6d8d,0xffc93c][i%3],[cos(a)*.17,1.95,sin(a)*.17],[.018,.2]).ball(0xfff0a8,[cos(a)*.17,2.09,sin(a)*.17],[.05,.09,.05],undefined,{glow:1})}k.ball(0xe5483a,[0,1.9,0],.17).ball(0x4ea54a,[.05,1.99,0],[.12,.03,.07],[0,.4,.3])});
    table.cake=piece({solid:join(T,cake.solid,drip.geo()),glow:cake.glow},0,0,7);table.cake.children[0].material=china2;
  }
  function banquet(s,t){
    table.cloth.material.color.setHex(s.ready?0xe2543f:0xfff0d2);
    table.food.forEach((g,i)=>g.visible=s.ready||i<s.stage*2);
    table.vase.visible=!s.ready;table.cake.visible=!!s.ready;
    if(!s.ready)return;
    for(let i=0;i<65;i++){
      const f=(t*.3+i*.173)%1;
      draw('b',[red,gold,blue,white][i%4],4*sin(11*i)+sin(t+i),.21+6*(1-f),7+3*cos(i*7),.13*min(1,f*8),.02,.19*min(1,f*8),i+t*3,t*2+i,i);
    }
  }
  // A white duck and her ducklings: one baked body, legs drawn only ashore.
  const down=new T.MeshLambertMaterial({vertexColors:true,color:china.color}),china2=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,color:china.color});
  const duck=(()=>{
    const bird=(col,wing,bill,k0)=>join(T,model(k=>{
      k.loft(col,[0,.42,0],[[-.56,.03,.02,.1],[-.44,.15,-.1,.14],[-.2,.33,-.26,.2],[.1,.38,-.3,.24],[.34,.28,-.24,.24],[.48,.08,-.08,.12]],[0,-PI/2,0],{long:18,seg:18});
      k.tube(col,[0,0,0],[[0,.5,.24],[0,.72,.34],[0,.9,.36]],.15,undefined,{seg:12,long:8}).ball(col,[0,.98,.38],[.44,.42,.46],undefined,{seg:18,rows:13});
      k.ball(bill,[0,.93,.65],[.24,.08,.3]).ball(bill,[0,.9,.62],[.2,.06,.24]).ball(0xffffff,[0,.97,.6],[.02,.02,.02]);
      for(const j of sides){k.ball(0x2b2035,[j*.155,1.03,.53],[.075,.095,.06]).ball(0xffffff,[j*.165,1.055,.555],[.028,.03,.02]);
        k.ball(wing,[j*.33,.46,-.06],[.15,.34,.62],[.16,j*.12,0]).ball(wing,[j*.31,.42,-.3],[.12,.2,.4],[.3,j*.16,0])}
      for(let i=-1;i<=1;i++)k.ball(col,[i*.07,.56,-.55],[.1,.09,.26],[.75,0,0])}).solid);
    const flock=[bird(0xfffaf0,0xf1e6d6,0xff9130),bird(0xffd24a,0xf5b52c,0xf08228)].map(g=>{const m=new T.InstancedMesh(g,down,14);m.frustumCulled=false;m.count=0;scene.add(m);return m});
    const put=(x,z,yaw,t,small,afloat)=>{
      const m=flock[small?1:0],k=small?.6:.95,sx=sin(yaw),sz=cos(yaw),step=afloat?0:sin(t*8);
      tmp.position.set(x,afloat?-.1*k:.03*abs(step),z);tmp.rotation.set(0,yaw,afloat?.03*sin(t*2):.05*step,'YXZ');tmp.scale.setScalar(k);tmp.updateMatrix();m.setMatrixAt(m.count++,tmp.matrix);
      if(afloat){under.put(x,.03,z+.05,1.3*k,1*k,.5);return}
      under.put(x+.08,.03,z-.03,1.35*k,1*k,.62);
      for(const j of sides){const f=j*step*.13;draw('o',0xe9761d,x+k*(j*.14*sz+f*sx),.05*k,z+k*(-j*.14*sx+f*sz),.2*k,.07*k,.3*k,0,0,yaw);draw('d',0xe9761d,x+k*j*.14*sz,.14*k,z-k*j*.14*sx,.05*k,.22*k,.05*k)}
    };
    put.reset=()=>{for(const m of flock)m.count=0};put.flush=()=>{for(const m of flock)m.instanceMatrix.needsUpdate=true};return put;
  })();
  function life(s,t){
    const rain=s.weather==='rain',roofTint=s.decor==='blue'?blue:s.decor==='red'?red:0x939254;
    roofs.color.setHex(roofTint);
    if(s.decor){
      for(const k of sides)for(let l=-1;l<=1;l++)draw('bloom',l?gold:red,k*1.49+l*.34,1.36,-6.68,.36,.36,.36,0,.5);
      for(let j=-6;j<=6;j++){
        const x=j*.39,y=2.57+x*x*.105;
        draw('b',wood,x,y,-6.62,.42,.035,.04,x*.21);
        draw('flag',j%2?roofTint:gold,x,y-.19,-6.6,.34,.38,.5,.06*sin(j+t*2),.12*sin(j*2+t*2.4));
      }
    }
    for(const k of sides){
      for(let i=0;i<4;i++){
        const a=t*.38+i*.26+k;
        const x=k*(19.62+1.23*sin(a)),z=4.4*cos(a);
        for(let r=0;r<2;r++){const f=(t*.5+i*.3+r/2)%1;draw('a',0xa2eaea,x,.042,z,(1+f*.8)*(i?.7:1),(.7+f*.6)*(i?.7:1),.1*(1-f),0,PI/2)}
        duck(x,z,Math.atan2(k*1.23*cos(a),-4.4*sin(a)),t+i,i>0,true);
      }
    }
    for(let j=0;j<3;j++){
      const a=t*.41-j*.44;
      const x=-8.6+2.9*cos(a),z=5.8+1.66*sin(a);
      const dx=x-s.x,dz=z-s.z,reach=Math.max(0,1.42-Math.hypot(dx,dz));
      const avoid=Math.atan2(dx,dz);
      duck(x+reach*sin(avoid),z+reach*cos(avoid),Math.atan2(-2.9*sin(a),1.66*cos(a)),t+j,j>0);
    }
    for(let j=0;j<7;j++){
      const f=(t*.24+j/7)%1,w=.55+1.25*f;
      haze2.put(1.68+f*f*2+.12*sin(j*2+f*6),6.05+2.9*f,-9.79,w,w,.8*Math.min(1,f*7)*(1-f)**1.2,j);
    }
    if(!rain)for(let j=0;j<7;j++){
      const phase=t*1.66+j*1.3,x=(j%2?-1:1)*(2.38+j*.91)+.61*sin(phase);
      const z=(j%3===0?3.96:-3.46)+.45*cos(phase),y=.82+.17*sin(phase*1.37);
      const beat=.64+.51*sin(t*16+j);
      draw('o',ink,x,y,z,.048,.059,.21);
      for(const k of sides)for(const q of sides)draw('leaf',j%2?0xff8745:0x70cfff,x+k*.13*cos(beat),y+.12*sin(beat),z+q*.07,q>0?.22:.28,.2,.23,k*beat,0,k>0?q*-.5:PI+q*.5);
    }
    if(rain&&!reduced?.matches)for(let i=0;i<10;i++){
      const f=(t*1.35+i*.41)%1,x=sin(i*7.26)*12,z=cos(i*13.9)*8;
      if(f<.73)draw('a',0xb7dcce,x,.025,z,.21+.56*f,.21+.56*f,.2,0,PI/2);
    }
    for(let i=0;i<(rain?245:44);i++){
      const f=(i*.279+t*(rain?1.7:.17))%1,x=(i*17.37%37)-18,z=(i*13.642%27)-13;
      if(rain)draw('s',0xe1ffff,x-1.6*f,8*(1-f),z,.046,.64,.046,-.2);
      else draw('s',0xfffcab,x+sin(t+i),.24+f*3,z,.06*sin(f*PI),.1*sin(f*PI),.06,t);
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
  const shade=shadow(T,0x24284a,.52);shade.scale.set(.82,.66,1);scene.add(shade);
  hero.scale.setScalar(1.11);
  const signs=[],pointer=badge(''),pos=new T.Vector3();
  const garden=kitchenGarden({T,scene,model:modeller(T),pen,rand,pick});
  const site=c.rules?.build==='on'?works({T,scene,model:modeller(T),c}):null;
  function build(s){
    terrain(s);furnish(s);
    garden.plant();
    for(const n of s.nodes){
      const label=badge(placeLabel(c.lang,n.kind,n.label));
      let npc;
      if(n.kind==='friend'){
        npc=actor(n.x<0?'cat':'keeper',n.x<0?'#bb5250':'#3595bd');
        npc.position.set(n.x,0,n.z);scene.add(npc);
      }
      signs.push({label,npc});
    }
    // Each tile of planting is its own mesh, so the camera skips the rest.
    plants.flush();
  }
  function mark(s,n,i,t,play){
    const {npc}=signs[i],goal=s.targets.includes(n.id),near=s.near===n.id;
    if(n.kind==='plot')plot(n,s.weather==='rain',t);
    if(n.kind==='site'){
      const name=siteName(s,n,c);
      if(name!==(signs[i].name??n.label)){const old=signs[i].label;scene.remove(old);old.material.map.dispose();old.material.dispose();signs[i].label=badge(name)}
      signs[i].name=name;
    }
    const {label}=signs[i];
    if(npc){
      npc.rotation.y=Math.atan2(s.x-n.x,s.z-n.z);
      npc.userData.mood=n.bond>=s.affection?'glad':near?'listen':'idle';
      animate(npc,n.bond>=s.affection?2:n.bond?1:0,t+i);
    }
    const size=n.kind==='party'?3.88:n.kind==='site'?4.3:n.kind==='plot'?3.41:2.28;
    if(goal||near)draw('a',near?white:0xffc225,n.x,.081,n.z,size+.1*sin(t*4),size,.62,0,PI/2);
    const y=npc?3.12:n.kind==='home'?4.44:n.kind==='party'?3.8:n.kind==='site'?2.2:2.68;
    pos.set(n.x,y,n.z).project(camera);
    const inside=abs(pos.x)<.87&&abs(pos.y)<.71;
    label.visible=play&&inside&&(goal||near&&n.kind!=='plot'&&n.kind!=='site'||!!npc);
    if(label.visible){
      if(n.z>s.z&&abs(n.x-s.x)<1.9&&n.z-s.z<3.6)pos.x+=pos.x>0?-.165:.165;
      label.position.copy(pos).unproject(camera);
    }
    if(play&&goal&&!inside)aim(pos);
  }
  // A gold arrow on the rim of the screen, towards whatever comes next.
  function aim(pos){
    {
      // Project the same anchor used for the sign. A doorway can be on
      // screen while its raised name sits just behind the top HUD.
      const k=Math.max(abs(pos.x)/.86,abs(pos.y)/.595);
      if(k>1){
        pointer.visible=true;pointer.material.rotation=-Math.atan2(pos.x*1.6,pos.y);
        pointer.position.set(pos.x/k,pos.y/k,0).unproject(camera);
      }
    }
  }
  let cx,cz,roofs;const plants=beds(T,scene,leafy);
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
    live.reset();for(const q of [haze2,dust,under])q.reset();duck.reset();pointer.visible=false;
    life(s,t);garden.tick(s,t);site?.tick(s,t,(x,y,z,k,i)=>draw('s',[0xfff3a8,0xff8c9d,0x8fe3ff,0xffbc22][i%4],x,y,z,k,k*1.7,k,t*2+i),(x,y,z,k,col)=>col?draw('o',color.set(col).getHex(),x,y,z,k,k,k):dust.put(x,y,z,k*2.3,k*2,min(.85,k*2),x*3));
    s.nodes.forEach((n,i)=>mark(s,n,i,t,mode==='play'));
    const goal=site&&mode==='play'&&/^(page|find)/.test(s.targets[0])?spot(s,c,s.targets[0]):null;
    if(goal){pos.set(goal.x,1.1,goal.z).project(camera);if(abs(pos.x)>.87||abs(pos.y)>.71)aim(pos)}
    live.flush();for(const q of [haze2,dust,under])q.flush();duck.flush();
    if(cover)return {camera:portrait};
  };
}
