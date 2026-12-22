// Port de pêche. L'axe du passage est z = 0. Les plans lointains se
// déplacent à des vitesses distinctes même avec la projection orthographique.
export function port({THREE:T,scene}, platforms){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const {sin,cos,PI}=Math;
  let seed=94321;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const layer=(parent=scene)=>{
    const g=new T.Group();
    parent.add(g);
    return g;
  };
  const backdrop=layer(), coast=layer(), town=layer(), fleet=layer();
  const chalk=0xffe6bc, lamp=0xffda85, navy=0x203353, iron=0x374766;
  const brick=0xd85546, teal=0x167d88;
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  // Les pâtés de maisons et chaque portion du quai partagent leurs sommets
  // dans un unique tampon par lot. Ombres colorées calculées à la construction.
  let xyz=[],rgb=[];
  const tint=new T.Color();
  function face(color,f,...v){
    tint.set(color).multiplyScalar(f);
    for(let i=2;i<v.length;i++){
      xyz.push(...v[0],...v[i-1],...v[i]);
      for(let j=0;j<3;j++)rgb.push(tint.r,tint.g,tint.b);
    }
  }
  function finish(parent){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    const far=parent===fleet||parent===town;
    if(far){
      const fog=new T.Color(0x8786b0),haze=new T.Color(0xe0a1ae);
      const coords=geo.getAttribute('position'),color=new T.Color();
      const values=geo.getAttribute('color');
      for(let i=0;i<values.count;i++){
        const depth=Math.max(0,Math.min(1,(-coords.getZ(i)-13)/9));
        color.fromBufferAttribute(values,i);
        color.lerp(fog,parent===fleet?.31:.12+depth*.21);
        color.lerp(haze,.14*depth).multiplyScalar(parent===fleet?.68:.84);
        values.setXYZ(i,color.r,color.g,color.b);
      }
    }
    parent.add(new T.Mesh(geo,material));
    xyz=[];rgb=[];
  }
  function box(x,y,z,w,h,d,color,angle=0){
    const a=cos(angle)*w/2,b=sin(angle)*w/2,u=-sin(angle)*h/2,v=cos(angle)*h/2;
    const ring=r=>[[x-a-u,y-b-v,r],[x+a-u,y+b-v,r],[x+a+u,y+b+v,r],[x-a+u,y-b+v,r]];
    const [A,B,C,D]=ring(z+d/2),[E,F,G,H]=ring(z-d/2);
    // Lumière rasante à bâbord, ombre froide sous les corniches.
    const start=rgb.length;
    face(color,1,A,B,C,D);
    if(w>.55&&h>.24){
      for(let j=0;j<6;j++){
        const k=start+j*3,lit=j===0||j===3||j===5;
        rgb[k]*=lit?1.18:.68;
        rgb[k+1]*=lit?1.04:.77;
        rgb[k+2]*=lit?.96:.92;
      }
    }
    face(color,1.36,D,C,G,H);
    face(color,.75,A,D,H,E);
    face(color,.56,B,C,G,F);
    face(color,.42,A,B,F,E);
    face(color,.7,E,F,G,H);
  }
  const line=(x,y,X,Y,z,w,col)=>box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y),w,w,col,Math.atan2(Y-y,X-x));
  function tube(x,y,z,r,R,h,color,n=14){
    const point=(i,radius,dy)=>[x+radius*cos(i*2*PI/n),y+dy,z+radius*sin(i*2*PI/n)];
    for(let i=0;i<n;i++){
      const A=point(i,R,h),B=point(i+1,R,h);
      face(color,.76-.34*cos((i+.5)*2*PI/n),point(i,r,0),point(i+1,r,0),B,A);
      if(R)face(color,1.2,[x,y+h,z],A,B);
    }
  }
  function disk(x,y,z,r,color,n=12){
    const p=i=>[x+r*cos(2*PI*i/n),y+r*sin(2*PI*i/n),z];
    for(let i=0;i<n;i++)face(color,1,[x,y,z],p(i),p(i+1));
  }
  function canvas(w,h,draw){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    draw(el.getContext('2d',{willReadFrequently:true}),w,h);
    const tex=new T.CanvasTexture(el);
    tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
  const sky=canvas(2048,1024,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h);
    for(const [p,col] of [[0,'#122550'],[.21,'#454e99'],[.36,'#a778ae'],[.48,'#fa958d'],[.57,'#ffdbab'],[1,'#da9fa2']])grad.addColorStop(p,col);
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    for(let i=0;i<155;i++){
      ctx.fillStyle='rgba(255,244,218,'+(.35+.6*rand())+')';
      const x=w*rand(),y=rand()*340,r=.4+rand()*1.8;
      ctx.fillRect(x-r,y-r,2*r,2*r);
      if(i%11===0){ctx.fillRect(x-5,y,11,1);ctx.fillRect(x,y-6,1,13)}
    }
    const moon=ctx.createRadialGradient(560,305,47,560,305,235);
    moon.addColorStop(0,'#fff2bda8');moon.addColorStop(1,'#ffd7af00');
    ctx.fillStyle=moon;ctx.fillRect(300,45,520,520);
    ctx.fillStyle='#ffefc9';ctx.beginPath();ctx.arc(560,305,48,0,2*PI);ctx.fill();
    for(let i=0;i<38;i++){
      const x=rand()*w,y=260+rand()*370,r=30+rand()*115;
      ctx.fillStyle=i%3?'#ffc6ae66':'#805f923d';
      for(let k=0;k<4;k++){
        ctx.beginPath();ctx.ellipse(x+r*k*.41,y+k*2,r*(.5+rand()*.45),r*(.035+rand()*.09),-.025,0,2*PI);ctx.fill();
      }
    }
  });
  const heavens=new T.Mesh(new T.PlaneGeometry(34,17),new T.MeshBasicMaterial({map:sky}));
  heavens.position.set(0,-3.45,-56);backdrop.add(heavens);
  const halo=canvas(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff8cdff');g.addColorStop(.24,'#ffbc5f77');g.addColorStop(1,'#ffaf5000');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  });
  function glow(parent,x,y,z,size){
    const light=new T.Sprite(new T.SpriteMaterial({map:halo,depthWrite:false,blending:T.AdditiveBlending}));
    light.position.set(x,y,z);light.scale.set(size,size,1);parent.add(light);
    return light;
  }

  // Les caps et le brise-lames.
  for(let i=0;i<2;i++){
    const z=-40+i*6,col=i?0x857da4:0xd39ca9;
    let last=[-19,-.7,z];
    for(let x=-18;x<=35;x++){
      const next=[x,-1.23+sin(x*.47+i)*.62+rand()*.46,z];
      const start=rgb.length;
      face(col,1,last,next,[x,-4,z],[x-1,-4,z]);
      for(const j of [2,4,5]){
        const k=start+3*j;
        rgb[k]+=.33;rgb[k+1]+=.15;rgb[k+2]+=.08;
      }
      last=next;
    }
  }
  const beacon=3.14;
  for(let i=0;i<24;i++){
    const dx=rand()*8-4;
    tube(beacon+dx,-2.1,-28+rand()*2,.94,.46,1.8-rand()*.55-Math.abs(dx)*.24,pick([0x4b5378,0x596185,0x66617c]),7);
  }
  const tower=(y,r,R,h,col)=>tube(beacon,y,-27,r,R,h,col,24);
  tower(-.76,.94,.81,.56,iron);
  tower(-.2,.77,.45,4.84,0xffdbbb);
  for(let i=0;i<2;i++)tower(.86+i*2,.72-i*.132,.66-i*.132,.9,0xc65857);
  for(let i=0;i<3;i++)box(beacon-.11,.28+i*1.95,-26.25-i*.13,.15,.37,.09,navy);
  tower(4.62,.49,.79,.24,iron);tower(4.86,.8,.8,.12,navy);
  tower(5,.42,.42,.73,0xffec9e);
  for(let i=-1;i<=1;i++)box(beacon+i*.39,5.36,-26.58,.05,.79,.06,iron);
  tower(5.73,.63,.1,.46,0x933f53);tower(6.19,.062,.04,.49,iron);
  for(let i=-3;i<=3;i++)box(beacon+i*.246,5.14,-26.23,.035,.37,.04,iron);
  box(beacon,5.31,-26.23,1.54,.043,.05,iron);
  finish(coast);
  const flare=glow(coast,beacon,5.4,-26.1,3.8);
  const beam=new T.Mesh(new T.ConeGeometry(1.38,17,28,1,true),
    // Thin at the rim: the beam has no outline against the sky.
    new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      vertexShader:'varying vec2 p;varying vec3 n;void main(){p=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 p;varying vec3 n;void main(){float e=abs(normalize(n).z);gl_FragColor=vec4(vec3(1.,.86,.58)*.36*e*e*e*pow(p.y,1.5),1.);}'}));
  const pivot=layer(coast);
  pivot.position.set(beacon,5.38,-27);
  beam.rotation.z=PI/2;beam.position.x=8.5;pivot.add(beam);

  function house(x,y,z,w,h,color){
    const base=y+h,r=Math.min(1.48,w*(.23+rand()*.32));
    box(x,y+h/2,z,w,h,1.8,color);
    const roof=pick([0x253456,0x263957,0x754254]);
    box(x-w/2+.065,y+h/2,z+.924,.13,h,.07,0xf2ab81);
    box(x,base-.12,z+.93,w,.24,.1,roof);
    face(color,.92,[x-w/2,base,z+.9],[x,base+r,z+.9],[x+w/2,base,z+.9]);
    for(const dir of [-1,1]){
      const a=x+dir*(w+.22)/2;
      box((x+a)/2,base+r/2,z,Math.hypot(a-x,r)+.1,.13,2.1,roof,Math.atan2(-r,a-x));
      line(x,base+r,a,base,z+1.07,.062,dir<0?0xffbf89:0x736283);
    }
    box(x+w*.28,base+r*.72,z-.21,.24,r, .32,color);
    box(x+w*.28,base+r*1.22,z-.21,.32,.13,.43,roof);
    disk(x,base+r*.32,z+.91,.14,roof);
    disk(x,base+r*.32,z+.92,.088,lamp);
    for(let fy=base-.65;fy>y+.24;fy-=1.13){
      for(const dx of w<2.6?[-.21,.21]:[-.3,0,.3]){
        const X=x+w*dx;
        box(X,fy,z+.94,.37,.59,.08,roof);
        box(X,fy,z+1,.27,.46,.05,rand()<.38?pick([0xff985b,0xffebad,0xffba70]):0x495474);
        box(X,fy-.31,z+1,.45,.065,.16,0xab939c);
        box(X,fy,z+1.04,.032,.47,.02,roof);
      }
    }
  }
  // Trois anses séparées par des échappées sur la mer.
  function pines(x,y,z,count,height){
    for(let i=0;i<count;i++){
      const X=x+(i-count/2)*.49,H=height*(.45+.55*rand()),Z=z+rand()*.48;
      tube(X,y,Z,.08,.05,H*.6,0x51384b,6);
      for(let j=0;j<3;j++){
        tube(X,y+H*(.15+j*.19),Z,H*(.22-j*.043),0,H*.52,
          [0x193750,0x265466,0x457775][j],7);
      }
    }
  }
  for(const [x,w,lift] of [[-5,10,1.15],[12,7,.2],[24,9,1.5],[39,8,.7],[48,7,1.2]]){
    for(let i=0;i<18;i++){
      const dx=(i/17-.5)*w,H=(1.7+lift)*(1-Math.pow(dx*2/w,2));
      tube(x+dx,-3,-21+rand(),1.28,.55,1.5+H,pick([0x384867,0x5c5373,0x625279]),7);
    }
    box(x,lift-1.82,-19.7,5.1,2.65,2.5,0x485071);
    pines(x,-1.69,-22,Math.floor(w*1.6),4.6+lift);
    for(const dir of [-1,1]){
      const X=x+dir*1.25;
      house(X,lift-.5,-19,2.3,1.3+rand()*1.65,pick([0xbd7267,0xf1ad85,0x897099]));
    }
  }
  // Beffroi et cadran au-dessus du village.
  box(24,2.5,-18,1.52,4.7,1.5,0xa47178);
  box(24,4.85,-18,1.87,.22,1.8,navy);
  tube(24,4.96,-18,1.05,.05,1.94,0x243650,8);
  disk(24,4,-17.2,.52,navy);disk(24,4,-17.17,.403,0xffdf96);
  line(24,4,24,4.32,-17.13,.05,navy);line(24,4,24.21,3.91,-17.13,.05,navy);
  for(const [x,w,h] of [[-7,3.8,2],[-3.9,2.1,3.5],[9.6,2.3,2],[13.2,4.1,1.6],
    [20,1.9,2.7],[22.6,2.9,2],[26,3.4,2.65],[36.5,4,1.85],[41,2,3.4],[44,3.4,2]]){
    box(x,-2.14,-14,w+.43,1.8,2.4,0x273b57);
    house(x,-1.24,-14,w,h,pick([0xbb615e,0x427488,0x95607a,0x71679a]));
    if(w>3){
      for(let i=-3;i<=3;i++)box(x+i*.38,.01,-12.82,.38,.28,.61,i%2?0xdf8061:0xffd5a4);
    }
    for(let i=0;i<4;i++)disk(x-w*.4+i*w*.27,-1.38,-12.75,.049,lamp,7);
    pines(x+w*.52,-1.33,-15.6,4,3);
  }
  // Grue de bois du chantier naval, avec palan et caisse suspendue.
  box(38,1.18,-11,.28,5.25,.34,navy);
  line(37,3,41.8,4.1,-11,.18,navy);
  line(38,1.55,40.5,3.79,-11,.15,iron);
  line(38,3.8,41.8,4.1,-11,.038,iron);
  for(const dir of [-1,1])line(41.45,4,41.45+dir*.42,1.82,-11,.04,navy);
  box(41.45,1.45,-11,.96,.78,.62,0xa96655);
  line(41.02,1.1,41.87,1.8,-10.65,.092,0xdb9569);
  finish(town);
  town.scale.y=.74;town.position.y=-.48;
  function pennants(x,X,y,z,count,sag){
    const height=f=>y-4*f*(1-f)*sag;
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+1)/count,m=(a+b)/2;
      line(x+(X-x)*a,height(a),x+(X-x)*b,height(b),z,.024,iron);
      face([0xdc725d,0xffcb78,0x6bb2b8,0xffdfbd][i%4],1,
        [x+(X-x)*m-.16,height(m),z],[x+(X-x)*m+.16,height(m),z],
        [x+(X-x)*m+.08,height(m)-.36,z+.08]);
    }
  }
  function hull(x,y,z,w,h,col){
    const pts=(width,Y,Z)=>[[x-width/2,Y,Z],[x+width/2,Y,Z]];
    const [a,b]=pts(w,y,z+.9),[c,d]=pts(w*.72,y-h,z+.6);
    const [e,f]=pts(w,y,z-.9),[g,k]=pts(w*.72,y-h,z-.6);
    const start=rgb.length;
    face(col,1,a,b,d,c);
    for(const j of [2,4,5]){
      const k=start+j*3;
      rgb[k]*=.18;rgb[k+1]*=.33;rgb[k+2]*=.59;
    }
    face(col,.68,a,c,g,e);face(col,.46,b,f,k,d);
    face(iron,.83,a,e,f,b);
    box(x,y-.07,z,w,.16,1.9,chalk);
    box(x,y-.22,z+.91,w*.94,.08,.04,navy);
  }
  for(const x of [-10,5,24,48,68]){
    const z=-9-rand()*2;
    hull(x,-1.23,z,3.8,.93,pick([0x9d5261,0x3c617b,0x376f83]));
    box(x-.46,-.91,z,1.44,.65,1.22,0xc99284);
    box(x-.46,-.55,z,1.64,.12,1.5,navy);
    for(let j=-1;j<2;j++)box(x-.46+j*.39,-.9,z+.63,.31,.36,.06,j===1?lamp:iron);
    const top=1.6+rand()*1.9;
    box(x+.46,(top-1.24)/2,z,.085,top+1.24,.085,iron);
    line(x-1.75,-1.2,x+.46,top,z,.022,iron);
    line(x+1.7,-1.2,x+.46,top,z,.022,iron);
    face(brick,1,[x+.46,top,z],[x+.46,top-.32,z],[x+1.27,top-.17,z]);
    pennants(x-1.6,x+.46,1.2,z,5,.34);
  }
  finish(fleet);
  fleet.scale.y=.72;

  const glove=layer();
  function ferry(x,y,w){
    const z=-1.67;
    box(x,y+.58,z,w*.83,1.27,1.24,0xf6d8b5);
    box(x,y+1.23,z,w*.87,.17,1.54,brick);
    box(x,y+.58,z+.65,w*.83,.83,.08,navy);
    const n=Math.max(3,Math.floor(w*.79));
    for(let j=0;j<n;j++){
      const X=x+((j+.5)/n-.5)*w*.8;
      box(X,y+.57,z+.72,w*.68/n,.64,.06,j===n-1?lamp:0x527592);
      if(j===n-1){
        finish(scene);
        glove.position.set(X,y+.34,z+.8);
        disk(0,.3,0,.193,0xd22939);
        disk(-.156,.2,.02,.091,0xd22939);
        box(0,.102,.01,.26,.159,.05,0xb41f37);
        box(0,.001,.01,.28,.078,.05,0xfff0d7);
        finish(glove);
        glow(glove,0,.28,.06,.65);
      }
    }
    const stack=x+w*.2;
    tube(stack,y+1.31,z,.41,.38,.84,brick);
    tube(stack,y+2.15,z,.4,.4,.2,navy);
    const mast=x-w*.34;
    box(mast,y+2.55,z,.095,2.65,.095,iron);
    box(x+w*.34,y+2.55,z,.095,2.65,.095,iron);
    pennants(mast,x+w*.34,y+3.78,z,Math.ceil(w*1.21),.73);
  }
  for(const {left,right,y,type} of platforms){
    const w=right-left,x=(right+left)/2;
    if(type==='boat'||type==='ferry'){
      const big=type==='ferry',h=y+1.84;
      hull(x,y-.22,0,w,h,big?0x164565:teal);
      box(x,y-.61,.91,w*.88,.11,.08,brick);
      for(let j=left+.77;j<right-.46;j+=.91){
        disk(j,y-.95,.93,.206,navy);
        disk(j,y-.95,.94,.158,big?lamp:0x9cdbda);
        disk(j-.047,y-.9,.95,.05,chalk);
      }
      if(big)ferry(x,y,w);
    }else if(type==='roof'){
      box(x,(y-2.27)/2,0,w-.38,y+1.91,1.6,0xa35449);
      box(x,y-.44,0,w-.08,.5,1.91,iron);
      for(let j=left+.72;j<right-.46;j+=1.18){
        box(j,y-1.57,.82,.8,1.15,.1,navy);
        box(j,y-1.57,.89,.64,.99,.08,lamp);
        box(j,y-1.57,.94,.066,1,.04,iron);
        box(j,y-1.57,.94,.66,.066,.04,iron);
      }
    }else{
      const count=Math.max(1,Math.floor(w/2.1));
      for(let j=0;j<=count;j++){
        const X=left+.29+(w-.58)*j/count;
        tube(X,-2.36,.63,.162,.188,y+2.09,0x634041,10);
        for(let k=0;k<3;k++)tube(X,y-.76+k*.09,.63,.209,.209,.063,0xd59461);
        if(j<count){
          const X2=X+(w-.58)/count;
          line(X,y-.53,X2,Math.max(-1.97,y-2.19),.39,.18,0x714347);
          line(X2,y-.53,X,Math.max(-1.97,y-2.19),.16,.19,0x493244);
        }
      }
      box(x,y-.41,0,w,.26,1.77,0x573747);
    }
    const n=Math.ceil(w/.46),step=w/n;
    for(let i=0;i<n;i++){
      const X=left+(i+.5)*step;
      box(X,y-.13,0,step-.018,.26,2,pick([0xb06441,0xc1764c,0xac603e,0xd18754]));
      disk(X,y-.156,1.009,.035,0x513440,7);
    }
    box(x,y-.04,1.015,w,.06,.04,0xffcd86);
    for(const X of [left+.16,right-.16]){
      box(X,y-.135,1.035,.29,.24,.055,0xffeb9c);
      box(X,y-.025,0,.29,.05,2.02,0xffda73);
    }
    finish(scene);
  }

  // Demi-largeur à la flottaison et pas des pieux. Un seul passage pour l'eau.
  const contacts=platforms.map(({left,right,type})=>{
    const w=right-left,dock=type==='dock';
    const width=dock?w/2-.29:type==='roof'?w/2-.19:w*.36;
    return new T.Vector3((right+left)/2,width,dock?2*width/Math.max(1,Math.floor(w/2.1)):0);
  });
  const sea=new T.Mesh(new T.PlaneGeometry(34,58,120,88),new T.ShaderMaterial({
    uniforms:{clock:{value:0},source:{value:6},dusk:{value:0},contacts:{value:contacts},moon:{value:0}},
    vertexShader:`
      uniform float clock;
      varying vec2 seaPoint;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        seaPoint=p.xz;
        p.y+=.045*sin(p.x*2.7+p.z+clock*1.6)+.047*cos(p.z*2.1-clock);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      uniform float clock,source,dusk,moon;
      uniform vec3 contacts[${contacts.length}];
      varying vec2 seaPoint;
      void main(){
        float x=seaPoint.x,z=seaPoint.y;
        float nearShore=smoothstep(-32.,11.,z);
        vec3 col=mix(vec3(.34,.31,.52),vec3(.008,.066,.155),nearShore);
        float swell=sin(x*.93+z*.55+clock*.72)+cos(z*1.13-x*.71-clock*.55);
        float a=sin(z*2.84+x*.34+clock*1.35+swell);
        float b=sin(z*5.87-clock*.94+1.23*sin(x*2.3+clock+z*.51));
        float c=sin(z*11.31+x*1.32+clock*1.18+1.6*sin(x*3.1-z*.8));
        float crest=.49*a+.33*b+.18*c;
        float sparkle=smoothstep(.61,.95,crest);
        float dx=x+.58*a+.32*b+.19*c;
        float beaconPath=(dx-source)/(1.+nearShore*1.55);
        float moonPath=(dx-moon)/(1.6+nearShore*2.);
        float path=.73*exp(-beaconPath*beaconPath)+.82*exp(-moonPath*moonPath);
        col+=vec3(.003,.084,.105)*(.51+.36*crest+.07*swell)+vec3(.11,.23,.29)*sparkle;
        col*=1.-dusk*.23;
        col+=vec3(1.,.43,.17)*path*(.065+.23*max(0.,crest)+1.4*sparkle);
        if(z> -2. && z<14.){
          float edge=50.,lights=0.;
          for(int i=0;i<${contacts.length};i++){
            vec3 p=contacts[i];
            float u=x-p.x;
            float gap=abs(u)-p.y;
            if(p.z>0.){
              float post=clamp(floor(u/p.z+p.y/p.z+.5)*p.z-p.y,-p.y,p.y);
              gap=abs(u-post)-.17;
            }else{
              lights=max(lights,(1.-smoothstep(-.4,.4,gap+.35*b))*smoothstep(.38,1.,cos(5.5*dx)));
            }
            edge=min(edge,gap);
          }
          float dist=length(vec2(max(edge,0.),max(abs(z)-.68,0.)));
          float lip=dist+.083*b+.044*c+.052*a;
          col*=.49+.51*smoothstep(0.,2.8,dist);
          col+=vec3(.56,.23,.058)*lights*(1.-smoothstep(1.,11.,z))*(.12+sparkle);
          float foam=1.-smoothstep(.065,.25,lip);
          foam+=.52*(1.-smoothstep(.015,.104,abs(lip-.36)))*max(0.,b);
          col=mix(col,vec3(.55,.93,1.),foam*(.69+.17*c));
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  sea.rotation.x=-PI/2;sea.position.set(0,-1.9,-7);scene.add(sea);

  const gulls=[];
  for(let i=0;i<6;i++){
    const gull=layer();
    for(const dir of [-1,1]){
      face(0xfff5df,1,[0,0,0],[dir*.31,.22,.02],[dir*.29,.09,0],[0,-.08,.04]);
      face(iron,1,[dir*.29,.09,0],[dir*.31,.22,.02],[dir*.58,.15,0]);
    }
    finish(gull);gulls.push(gull);
  }
  return (s,t,camX)=>{
    const time=reduced?.matches?0:t;
    const dusk=Math.min(3,s.stage||0)/3;
    glove.visible=s.mode!=='home';glove.rotation.z=.31*sin(5*time);
    backdrop.position.x=camX*.976;
    coast.position.x=camX*.88;
    town.position.x=camX*.59;
    fleet.position.set(camX*.31,-.42+sin(time*1.25)*.065,0);
    heavens.material.color.setRGB(1-.24*dusk,1-.16*dusk,1);
    pivot.rotation.y=2.83+time*.55;
    flare.material.opacity=.8+.2*sin(time*1.1);
    sea.position.x=camX;
    sea.material.uniforms.clock.value=time;
    sea.material.uniforms.source.value=coast.position.x+beacon;
    sea.material.uniforms.moon.value=backdrop.position.x-7.703125;
    sea.material.uniforms.dusk.value=dusk;
    gulls.forEach((g,i)=>{
      const phase=time*.41+i*1.8;
      const x=((time*.86+3+i*1.42+Math.floor(i/3)*11+camX*.14)%32)-16;
      g.position.set(camX+x,4.7+sin(phase)*.47+(i%3)*.51,-21);
      g.scale.set(.57,.48+.22*cos(time*3+i),1);
      g.rotation.z=.17*cos(phase);
    });
  };
}
