import {softBox,softRod,softStone} from './soft.js';
import {walls,guide,visible} from './station.js';
import {tramCar,viaduct,mirrored,pillow,gable} from './watch-tram.js';
import {underQuay,depth} from './watch-under.js';
import {tramAt,under,rail} from './watch-secret.js';
// The last tram. World units are metres. The overlay has a separate depth
// buffer so the barrel cannot cut through a nearby attacker.
export function view({scene,hero,THREE:T,c,lights,release}){
  const {PI,sin,cos,hypot,min,max}=Math;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const hall=c.rules?.station==='hall';
  const cam=new T.PerspectiveCamera(63,1.6,.045,152);
  // The overlay is drawn in pixels but lives at arm's length: the shared
  // rounding is a few centimetres, invisible on a rifle a hundred metres long.
  const S=.012,front=new T.Scene(),rig=new T.Group(),eye=new T.OrthographicCamera(-480*S,480*S,300*S,-300*S,S,1600*S);
  eye.position.z=800*S;rig.scale.setScalar(S);front.add(rig);
  lights(front);
  hero.visible=false;
  scene.fog=new T.FogExp2(0x544979,.028);
  let seed=c.seed;
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const ink=0x11182f,steel=0x354763,slate=0x667697,milk=0xffefbf,
    gold=0xffae41,brake=0xff374c,cyan=0x4cfff3,ice=0xb6ffff,mint=0x4bbfb7;
  const tmp=new T.Object3D(),color=new T.Color(),local=new T.Matrix4(),origin=new T.Object3D();
  // One matrix palette per rigid surface type, without individual limb meshes.
  const mirrors=[];
  // A contact shadow fades out: it is not a plate under the feet.
  const contact=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
  contact.onBeforeCompile=q=>{
    q.vertexShader='varying vec2 spot;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nspot=position.xy*2.;');
    q.fragmentShader='varying vec2 spot;\n'+q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=.72*pow(max(0.,1.-dot(spot,spot)),1.3);');
  };
  // Lay a part between two joints, a little longer than the bone.
  const limb=(put,k,ax,ay,az,bx,by,bz,w,d=w,over=.5)=>{
    const x=bx-ax,y=by-ay,z=bz-az,n=hypot(x,y,z)||1;
    put(k,(ax+bx)/2,(ay+by)/2,(az+bz)/2,w,n+w*over,d,0,Math.acos(max(-1,min(1,y/n))),Math.atan2(x,z));
  };
  function layer(parent,dynamic){
    const matte=new T.MeshLambertMaterial(),neon=new T.MeshBasicMaterial({fog:secret&&!dynamic});
    if(!dynamic)matte.color.setRGB(.63,.72,.92);
    function make(shape,material,cap){
      const o=new T.InstancedMesh(shape,material,cap);
      if(dynamic)o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      o.count=0;o.frustumCulled=false;parent.add(o);return o;
    }
    const block=make(softBox(T),matte,dynamic?1024:1800),
      lamp=make(softBox(T),neon,512),
      stone=make(softStone(T,new T.DodecahedronGeometry(.5)),matte,180),
      disc=make(softRod(T,.5,.5,1,28),matte,110),
      halo=make(new T.TorusGeometry(.48,.02,10,48),neon,32),
      // Limbs and heads, small rounded parts, plain slats, gable ends, contact shadows.
      bulk=make(pillow(T),matte,dynamic?420:40),bean=make(new T.SphereGeometry(.5,9,6),matte,dynamic?900:16),
      slat=make(new T.BoxGeometry(1,1,1),matte,dynamic?140:560),wedge=make(gable(T),matte,16),
      blot=make(new T.PlaneGeometry(1,1),contact,40),
      orb=make(new T.SphereGeometry(.5,28,18),neon,6);
    blot.renderOrder=.5;
    const all=[block,lamp,stone,disc,halo,bulk,bean,slat,wedge,blot,orb];
    if(parent===scene){
      // Reuse instance data, including the actual moving feet. Reflect only
      // the quay, never the first-person overlay, terrain or combat rings.
      for(const src of dynamic?[block,lamp,disc,bulk,bean]:[block,lamp,disc,slat,wedge]){
        const material=src.material.clone();
        material.onBeforeCompile=shader=>{
          shader.vertexShader='varying vec3 mirrorPoint;\n'+shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nmirrorPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
          shader.fragmentShader='varying vec3 mirrorPoint;\n'+shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',`
            #include <clipping_planes_fragment>
            if(mirrorPoint.y>0.)discard;
            vec3 q=mix(cameraPosition,mirrorPoint,cameraPosition.y/(cameraPosition.y-mirrorPoint.y));
            if(max(abs(q.x),abs(q.z))>12.5)discard;
          `);
        };
        // Ripples hide the rounding, so the reflection uses the plain solids.
        const plain=src===disc?new T.CylinderGeometry(.5,.5,1,14):src===bulk?pillow(T,3.2,8,5):src===bean?new T.SphereGeometry(.5,6,4):
          src===wedge?src.geometry:new T.BoxGeometry(1,1,1);
        const echo=new T.InstancedMesh(plain,material,0);
        echo.scale.y=-1;echo.frustumCulled=false;
        echo.instanceMatrix=src.instanceMatrix;
        parent.add(echo);mirrors.push({src,echo});
      }
    }
    function pose(x=0,y=0,z=0,yaw=0,pitch=0,roll=0){
      origin.position.set(x,y,z);origin.rotation.set(pitch,yaw,roll,'YXZ');
      origin.updateMatrix();local.copy(origin.matrix);
    }
    function shape(mesh){
      return (k,x,y,z,w,h,d,r=0,a=0,b=0)=>{
        tmp.position.set(x,y,z);tmp.rotation.set(a,b,r,'YXZ');
        tmp.scale.set(w,h,d);tmp.updateMatrix();
        const i=mesh.count++;
        if(i>=mesh.instanceMatrix.count)throw Error('Watch mesh capacity');
        mesh.setMatrixAt(i,tmp.matrix.premultiply(local));
        mesh.setColorAt(i,color.set(k));
      };
    }
    return {box:shape(block),light:shape(lamp),rock:shape(stone),round:shape(disc),ring:shape(halo),bulk:shape(bulk),bean:shape(bean),slat:shape(slat),wedge:shape(wedge),blot:shape(blot),orb:shape(orb),pose,
      begin(){for(const m of all)m.count=0;pose()},
      end(){for(const m of all)if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}};
  }
  const clock={value:0},veil={value:0},lead={value:-99},secret=c.rules?.secret==='on',mist0=new T.Color(0x544979),mist1=new T.Color(0x41577f);
  // Paint a seamless distant shoreline once. The nearer quay, pier and
  // houses remain in world space so they move relative to the mountains.
  function coast(){
    const canvas=document.createElement('canvas'),w=4096,h=512;
    canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    const roll=(x,y,n=1)=>{const u=sin(x*157.3+y*71.7+n)*9513;return u-Math.floor(u)};
    const ridge=(x,i)=>{
      const a=2*PI*x/w;
      return [332,379,424][i]+(28-6*i)*cos(a*5+i*2.7+.3)+17*sin(a*8+3*i-.5)
        +8*cos(21*a+i)+4*cos(41*a+i*3)+2*sin(106*a+2)+1.2*sin(291*a+i);
    };
    for(let i=0;i<3;i++){
      const ramp=g.createLinearGradient(0,280+i*48,0,490);
      ramp.addColorStop(0,['#975e8d','#55517d','#2b395f'][i]);
      ramp.addColorStop(1,['#ffa880','#cf8192','#785883'][i]);
      // One path per range, so the crest is smoothed instead of stepping by pixels.
      const crest=under=>{g.beginPath();g.moveTo(-4,under(-4));for(let x=0;x<=w+4;x+=2)g.lineTo(x,under(x))};
      crest(x=>ridge(x,i));g.lineTo(w+4,h);g.lineTo(-4,h);g.closePath();g.fillStyle=ramp;g.fill();
      if(i===0){
        // Snow lies on the high crests and runs down their lit side.
        crest(x=>ridge(x,i));
        for(let x=w+4;x>=-4;x-=2){
          const a=2*PI*x/w,y=ridge(x,i);
          g.lineTo(x,y+max(0,344-y)*(.3+.16*sin(a*83)+.1*sin(a*131+1)));
        }
        g.closePath();g.fillStyle='#ffba9a88';g.fill();
      }
      if(i===2){
        g.fillStyle='#364164';
        for(let x=0;x<w;x+=5)if(roll(x,6)>.3){
          const y=ridge(x,i)+3,tall=8+8*roll(x,1),half=2.4+1.5*roll(x,3);
          g.beginPath();g.moveTo(x-half,y);g.lineTo(x,y-tall);g.lineTo(x+half,y);g.fill();
        }
      }
    }
    // Terraces and alleys, distant steeples and warm pinpoints along the sea wall.
    for(let row=0;row<3;row++){
      for(let x=0;x<w;){
        const size=5+Math.floor(roll(x,row)*12);
        const y=Math.floor(442+row*18-14*roll(x,1,row)+12*sin(x*PI*32/w)+9*sin(x*PI*12/w));
        g.fillStyle=['#59436a','#373859','#1d2c49'][row];
        g.fillRect(x,y,size,h-y);
        g.beginPath();g.moveTo(x-1,y+.5);g.lineTo(x+size*.6,y-size*.4);g.lineTo(x+size+1,y+.5);g.fill();
        if(roll(x,row,42)>.94){
          g.fillRect(x,y-20,5,21);g.beginPath();g.moveTo(x-1,y-20);g.lineTo(x+2,y-31);g.lineTo(x+6,y-20);g.fill();
        }
        g.fillStyle=roll(x,row,3)>.32?'#ffc38b':'#9caec6';
        for(let j=2;j<size-1;j+=4)for(let k=3;k<17;k+=5)if(roll(x+j,k,row)>.54)g.fillRect(x+j,y+k,1.8,2);
        x+=size;
      }
    }
    // The last rows stretch down to the horizon and below it: keep them plain.
    g.fillStyle='#1d2c49';g.fillRect(0,h-9,w,9);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
    return map;
  }
  const coastline=coast();
  // One small tiling noise field. Bilinear filtering replaces four
  // procedural hashes per cloud sample, even on a low-power device.
  const data=new Uint8Array(256*256);
  for(let i=0;i<data.length;i++){
    const x=(i%256)*.1031%1,y=(i>>8)*.103%1,z=(i%256)*.0973%1;
    const d=x*(y+33.33)+y*(x+33.33)+z*(z+33.33);
    data[i]=255*((x+y+2*d)*(z+d)%1);
  }
  const lattice=new T.DataTexture(data,256,256,T.RedFormat);
  lattice.magFilter=lattice.minFilter=T.LinearFilter;
  lattice.wrapS=lattice.wrapT=T.RepeatWrapping;
  lattice.needsUpdate=true;
  const seen={x:0,z:0};
  const sky=new T.Mesh(new T.SphereGeometry(110,40,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{clock,veil,haze:{value:mist1},shore:{value:coastline},lattice:{value:lattice}},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform float clock,veil;uniform vec3 haze;uniform sampler2D shore,lattice;
      float hash(vec2 p){vec3 s=fract(p.xyx*vec3(.1031,.103,.0973));s+=dot(s,s.yzx+33.33);return fract((s.x+s.y)*s.z);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return texture2D(lattice,(i+f+.5)/256.).r;
      }
      void main(){
        vec3 n=normalize(dir);
        float h=max(0.,n.y),a=atan(n.x,-n.z);
        vec3 col=mix(vec3(.94,.28,.18),vec3(.052,.042,.20),smoothstep(.14,.49,h));
        col=mix(col,vec3(.012,.018,.088),smoothstep(.38,.72,h));
        vec3 axis=normalize(vec3(.125,.358,-1.));
        float moon=length(n-axis);
        // Measured on the picture, so the moon stays round near its edges.
        vec3 va=(viewMatrix*vec4(n,0.)).xyz,vb=(viewMatrix*vec4(axis,0.)).xyz;
        float disc=va.z<-.02&&vb.z<-.02?length(va.xy/va.z-vb.xy/vb.z):9.;
        col+=vec3(.88,.52,.17)*exp(-6.*moon)+vec3(.40,.16,.07)*exp(-11.*abs(h-.214));
        vec2 cell=vec2(a,h)*143.;
        col+=step(.989,hash(floor(cell)))*(1.-smoothstep(.045,.31,length(fract(cell)-.5)))*smoothstep(.29,.50,h)*.69;
        vec2 p=vec2(n.x-n.z*.62,h)*vec2(14.,55.);
        float dust=noise(p*2.)*.08+noise(p*.7)*.13;
        col=mix(col,vec3(1.,.98,.83)-dust*vec3(.15,.55,1.),1.-smoothstep(.076,.079,disc));
        // Long, edge-lit, broken clouds, drifting independently of the ridge.
        vec2 q=vec2(n.x*5.+n.z*1.65+clock*.013,h*21.+n.z*1.45+n.x*1.36);
        float c=noise(q)+.42*noise(q*2.8)+.19*noise(q*7.);
        vec3 cloud=mix(vec3(.99,.52,.36),vec3(.12,.066,.235),smoothstep(.82,1.14,c));
        col=mix(col,cloud,(.22+.48*smoothstep(.04,.18,disc))*smoothstep(.79,.93,c)*(1.-smoothstep(.48,.75,h)));
        vec2 uv=vec2(a*.15915494,h*1.46);
        vec4 back=texture2D(shore,uv, -.28);
        col=mix(col,back.rgb,back.a);
        col=mix(col,haze*(1.+.5*exp(-5.*moon)),veil*(1.-.72*smoothstep(.12,.7,h+.05*noise(vec2(a*9.+clock*.05,h*12.)))));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=2;scene.add(sky);
  // Rain-dark paving. Break the station reflections along tile joints.
  const quay=new T.Mesh(new T.PlaneGeometry(25,25),new T.ShaderMaterial({
    uniforms:{clock,veil,lead,haze:{value:mist1}},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;varying float far;
      void main(){p=position.xy;far=length((modelViewMatrix*vec4(position,1.)).xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;varying float far;uniform float clock,veil,lead;uniform vec3 haze;
      void main(){
        vec2 st=p*vec2(.65,1.2);st.x+=.5*mod(floor(st.y),2.);
        vec2 edge=abs(fract(st)-.5);
        vec2 aa=fwidth(st);
        vec2 joints=smoothstep(.48-aa,.50+aa,edge)/(1.+6.*aa);
        float seam=max(joints.x,joints.y);
        float grain=fract(sin(dot(floor(st),vec2(23.,71.)))*8731.);
        float swash=sin(p.y*18.+sin(3.*p.x)+clock*.9)+sin(p.x*23.-p.y*9.+clock*.56);
        float pools=sin(2.4*p.x+sin(2.*p.y))+.72*sin(4.4*p.y+p.x)+.33*swash;
        float wet=smoothstep(-1.28,.48,pools+.36*grain);
        vec3 col=mix(vec3(.019,.032,.069),vec3(.005,.013,.036),wet)+.005*grain;
        vec2 local=p*sign(p.y);
        float gloss=.7+.11*swash;
        vec2 lamps=vec2(abs(local.x+3.4)-.96,abs(p.y)-10.85);
        col+=vec3(.95,.39,.09)*exp(-abs(lamps.x)*1.95-abs(lamps.y)*.39)*gloss;
        col+=vec3(.016,.16,.28)*exp(-abs(abs(local.x+3.4)-7.8)*.9)*smoothstep(3.,11.,abs(p.y));
        col+=vec3(.096,.055,.12)*gloss*exp(-abs(p.x-.25*p.y)*.62);
        float reflectivity=(.1+.36*wet)*(1.-seam)*(.88+.07*swash);
        col*=1.-.59*seam;
        // The headlamp of tram 13 slides over the wet stone.
        float ahead=-p.y-lead;
        col+=vec3(1.,.66,.3)*.62*gloss*exp(-abs(p.x+3.4)*(.95-.022*min(ahead,24.)))*smoothstep(-.4,.6,ahead)*exp(-max(0.,ahead)*.09)*(1.-.5*seam);
        float mist=veil*(1.-exp(-pow(far*.085,2.)));
        gl_FragColor=vec4(mix(col,haze,mist),mix(1.-reflectivity,1.,mist));
        #include <colorspace_fragment>
      }`
  }));
  quay.rotation.x=-PI/2;scene.add(quay);
  const {box,rock,light,pose,round,slat,wedge,bulk}=layer(scene,false);
  // One additive draw for the mist around the brightest lamps. Place them
  // in the lamp's local frame and depth-test against approaching enemies.
  const hazePositions=[],hazeColors=[],radii=[];
  function glow(x,y,z,tint,radius){
    const pt=new T.Vector3(x,y,z).applyMatrix4(local);
    hazePositions.push(pt.x,pt.y,pt.z);
    color.set(tint);
    hazeColors.push(color.r,color.g,color.b);
    radii.push(radius);
  }
  // Leave depth behind the platform free for the reflected geometry.
  const sea=new T.Mesh(new T.PlaneGeometry(156,156),new T.ShaderMaterial({
    uniforms:{clock,veil,haze:{value:mist1}},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float clock,veil;uniform vec3 haze;
      void main(){
        if(max(abs(p.x),abs(p.y))<12.5)discard;
        float a=sin(p.x*.9+clock*.79)+sin(p.y*2.4-clock*1.3);
        float r=.5+.24*sin(p.y*8.15+p.x*.31+1.9*a+clock)+.25*sin(p.x*3.+4.*p.y-clock);
        vec3 water=mix(vec3(.015,.044,.107),vec3(.21,.105,.177),r);
        water+=vec3(.85,.35,.17)*smoothstep(.52,.96,r)*exp(-abs(p.x-.15*p.y+a)*.42);
        gl_FragColor=vec4(mix(water,haze,veil*.96),1.);
        #include <colorspace_fragment>
      }`
  }));
  sea.rotation.x=-PI/2;sea.position.y=-.72;scene.add(sea);
  const cars=[];viaduct(T,scene);
  for(const z of [-11,11]){
    const x=z<0?-3.4:3.4;
    pose(x,0,z,z>0?PI:0);
    // One modelled car each side. With the secret on, the left one is on its way.
    const loose=secret&&z<0,car=tramCar(T,loose?{number:'13',title:c.lang==='en'?'LAST TRAM':'DERNIER TRAM'}:{number:'7',title:c.lang==='en'?'HARBOUR':'LE PORT',livery:0x23707a});
    car.root.position.set(x,0,z);car.root.rotation.y=z>0?PI:0;car.power(.85,!loose);scene.add(car.root);
    const echo=mirrored(T,car.root);scene.add(echo);cars.push({car,echo,loose});
    box(steel,0,5.02,.7,19.5,.07,.07);
    for(const d of [-1,1]){
      box(ink,9.7*d,2.68,.7,.21,5.37,.21);
      box(ink,9.7*d,.2,.7,.42,.4,.42);
      box(steel,9.7*d,5.3,.7,.3,.12,.3);
      box(ink,8.6*d,4.83,.7,2.2,.13,.15);
      limb(box,ink,9.62*d,4.1,.7,8.95*d,4.78,.7,.09,.09);
      // The tube sits inside its hood, not beside it.
      bulk(ink,7.8*d,4.74,.7,1.5,.3,.66);
      light(cyan,7.8*d,4.6,.7,1.12,.12,.4);
      glow(7.8*d,4.42,.84,0x33dcff,4.4);
      for(let i=0;i<5;i++)light(i%2?brake:gold,9.7*d,.36+i*.3,.7,.23,.14,.23);
    }
  }
  pose();
  for(const d of [-1,1]){
    // Platform canopies and enamel signboards. Keep the centre line clear.
    pose(d*9.1,0,d<0?-11:11,d<0?0:PI);
    box(ink,0,3.8,0,9,.38,3.3);
    box(steel,0,4,0,9.3,.16,3.55);
    light(gold,0,3.8,1.68,8.95,.055,.05);
    for(let i=-1;i<=1;i++){
      const x=i*3.65;
      box(ink,x,1.8,.22,.21,3.64,.24);
      box(steel,x+.42,3.15,.22,.17,1.25,.17,-.76);
      box(steel,x-.42,3.15,.22,.17,1.25,.17,.76);
      light(milk,x,3.56,1,1.47,.09,.21);
      glow(x,3.47,1.21,0xffae44,2.1);
    }
    box(ink,1.96,2.77,.68,2.88,.97,.18);
    box(steel,1.96,3.24,.68,2.98,.06,.24);box(steel,1.96,2.3,.68,2.98,.06,.24);
    for(const x of [.86,3.06])box(steel,x,3.43,.68,.07,.36,.07);
    for(let i=0;i<9;i++)slat(steel,-4+i,3.6,0,.1,.05,3.1);
    for(let j=0;j<3;j++)for(const side of [-1,1])
      light(gold,1.22+.66*j,2.77+.124*side,.81,.45,.095,.03,-.67*side);
    for(let j=0;j<5;j++){
      const x=1+j*.41;
      box(0x885335,x,.64,.41,.38,1.24,.19);
      box(0x633123,x,.48,.85,.39,.12,.86);
    }
    for(const x of [1.05,2.6]){
      box(steel,x,.21,.62,.09,.42,.09);box(steel,x,.21,1.16,.09,.42,.09);box(steel,x,.4,.88,.09,.07,.66);
      box(steel,x,.62,.52,.07,1.24,.07);
    }
  }
  pose();
  for(const d of [-1,1]){
    // Timber landing across the water, with a clear view out to sea.
    for(let i=0;i<9;i++){
      const x=d*(11.2+i*1.94),z=d*25;
      box(ink,x,-.32,z,.32,2.1,.35);
      box(steel,x,.32,z,2.03,.22,1.52);
      if(i%2===0)light(0xffa05d,x,.78,z,.15,.2,.16);
    }
    for(let j=0;j<10;j++){
      const height=i=>5.02-.62*sin(PI*i/10);
      const dy=height(j+1)-height(j);
      // The opposite platform is laterally offset by 6.8 metres.
      const step=hypot(2.06,.68);
      box(ink,d*9.7+(j+.5)*.68-3.4,height(j)+dy*.5,(j+.5)*2.06-10.3,
        .047,.047,hypot(step,dy)+.01,0,-Math.atan2(dy,step),Math.atan2(.68,2.06));
    }
  }
  for(const x of [-3.4,3.4])for(const d of [-1,1]){
    box(ink,x+d*.78,.006,0,.18,.012,25);
    box(slate,x+d*.78,.022,0,.075,.025,25);
    for(let i=0;i<22;i++)slat(0xc89055,x+d*2.02,.009,i-10.5,.11,.015,.58);
  }
  for(const d of [-1,1]){
    for(let i=0;i<14;i++){
      const z=1.6*i-10.4;
      if(hall&&d<0&&Math.abs(z)<5)continue;
      box(steel,d*10.4,.59,z,.13,1.16,.13);
      if(i%3===0)light(gold,d*10.4,1.19,z,.15,.13,.15);
    }
    if(!hall||d>0)box(steel,d*10.4,1.03,0,.13,.11,21);
    // The customs quay ends before the channel. Windows are dimmer than
    // combat signals. Keep a clear gap between the houses and the station.
    for(let j=0;j<6;j++){
      const z=5.1*j-15,h=(j%3===0?4.7:2.55)+random()*1.35;
      if(j===2||j===3||hall&&d<0&&Math.abs(z)<7)continue;
      pose((21+2*cos(j))*d,0,z,-d*PI/2);
      const wall=[0xbe6864,0x80939e,0x618b9e,0xb1756b][(j+1+d)%4];
      box(wall,0,(h-1)*.5,0,4.51,h+1,4.6);
      box(ink,0,-.30,0,5.25,1.02,6.26);
      for(const x of [-2,0,2])box(0x875662,x,-.18,3.2,.23,1.63,.24);
      box(steel,0,.18,0,5.34,.12,6.38);
      for(const side of [-1,1]){
        box(0x513453,side*1.21,h+.68,0,2.96,.21,5.1,-side*.54);
        box(0xc78463,side*1.21,h+.68,2.56,2.96,.085,.077,-side*.54);
      }
      wedge(wall,0,h+.64,0,4.5,1.3,4.56);
      slat(0x513453,0,h-.03,2.33,4.62,.13,.09);
      for(const x of [-1,1]){
        slat(0xd0a08e,x*2.17,h/2,2.31,.2,h,.07);
        slat(0x513453,x*2.42,h-.1,0,.12,.1,5.1);
        for(const z of [-1.1,1.1]){
          slat(ink,x*2.26,h-.92,z,.08,1.25,.81);
          light((j+(x>0)+(z>0))%3?0xe89a60:0x43526f,x*2.3,h-.92,z,.03,1.05,.59);
          slat(ink,x*2.32,h-.92,z,.03,1.1,.05);slat(ink,x*2.32,h-.78,z,.03,.06,.6);
          slat(steel,x*2.31,h-1.55,z,.2,.09,.98);
        }
        // A handrail along the landing, open in front of the door.
        for(const q of [.62,1.55,2.5])slat(steel,x*q,.5,3.06,.08,.56,.08);
        slat(steel,x*1.56,.79,3.06,1.98,.07,.1);
      }
      box(ink,.85,h+1.22,-.3,.46,1.44,.55);
      box(0x935059,.85,h+1.9,-.3,.64,.17,.69);
      round(0xd0a08e,0,h+.36,2.29,.74,.08,.74,0,PI/2);round(ink,0,h+.36,2.32,.54,.09,.54,0,PI/2);
      for(let row=0;row<(h>4?2:1);row++){
        const y=h-.92-row*1.98;
        for(let col=-1;col<=1;col++){
          const x=col*1.34;
          if(!col&&row===(h>4?1:0)){
            // The way in: panelled door, fanlight, lamp and step.
            const tall=y+.62-.24,mid=.24+tall/2,door=[0x2c6470,0x7c3a45,0x3a4a78][j%3];
            slat(0xd0a08e,x,mid,2.32,1.04,tall+.12,.1);slat(door,x,mid-.14,2.37,.82,tall-.28,.06);
            for(const e of [-1,1])for(const u of [.3,.66])slat(ink,x+e*.19,.24+tall*u,2.405,.25,tall*.24,.02);
            light(0xffac69,x,.24+tall-.13,2.38,.78,.2,.05);round(gold,x+.3,mid-.1,2.42,.08,.05,.08,0,PI/2);
            slat(steel,x,.3,2.66,1.2,.13,.62);
            continue;
          }
          box(ink,x,y,2.33,.81,1.25,.12);
          light((j+row+col)%3?0xffac69:0x43526f,x,y,2.4,.59,1.05,.04);
          box(ink,x,y,2.43,.052,1.11,.05);
          box(ink,x,y+.14,2.43,.61,.07,.07);
          box(steel,x,y-.63,2.4,1,.1,.29);
        }
      }
      pose();
    }
  }
  // Moorings and masts. They sit beyond the navigable rail.
  for(const d of [-1,1]){
    for(let i=0;i<3;i++){
      pose(d*(16+i*4),-.67,2.3-i*2.4,i*.24-.2);
      box(ink,0,.3,0,1.73,.79,4.56);
      box(0xde6955,0,.62,0,1.85,.22,4.79);
      box(0x91a0b0,0,.9,.13,1.16,.65,2.06);
      box(ink,0,3.54,0,.083,6.11,.083);
      box(ink,0,3.41,1.06,.029,6.03,.029,0,-.369);
      box(ink,0,3.41,-1.06,.029,6.03,.029,0,.369);
      light(0xffad6a,0,6.64,0,.097,.097,.097);
      box(i%2?0xfdaf55:0xd43d4d,0,6.23,.44,.03,.35,.85);
      pose();
    }
  }
  for(let i=0;i<18;i++){
    const a=PI*i/9;
    rock(0x273652,14+2.42*cos(a),-.92,-24+2.8*sin(a),2.7,2.7+random(),3.4,.23*i);
  }
  round(steel,14,.32,-24,5.5,.9,5.5);
  for(let i=0;i<4;i++)box(ink,14,1.41+i*1.55,-22.61,.39,.61,.15);
  const shaft=new T.Mesh(new T.ConeGeometry(2.64,24,40,1,true).translate(0,-12,0).rotateX(-PI/2),
    new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
      vertexShader:`varying vec2 v;varying vec3 n,w;void main(){v=uv;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*q;}`,
      fragmentShader:`varying vec2 v;varying vec3 n,w;void main(){
        float e=abs(dot(normalize(n),normalize(w)));
        gl_FragColor=vec4(1.,.79,.44,.16*v.y*v.y*e*e);
      }`
    }));
  shaft.position.set(14,8.3,-24);scene.add(shaft);
  // Beacon with a Fresnel lantern on the opposite breakwater.
  round(milk,14,3,-24,2.78,9,2.78);
  for(const y of [2,5])round(0xac3444,14,y,-24,2.83,1.42,2.83);
  round(ink,14,7.48,-24,3.72,.38,3.72);
  light(milk,14,8.3,-24,1.61,1.35,1.61);
  round(ink,14,9.1,-24,2.68,.33,2.68);
  for(let i=0;i<8;i++){
    const a=PI*i/4;
    box(ink,14+1.15*cos(a),8.3,-24+1.15*sin(a),.13,1.6,.13);
  }
  glow(13.45,8.3,-22.87,0xffbb55,6.6);
  if(hall){
    // The jambs are the same rectangles used by sight lines and movement.
    const brass=0xcd8844,oak=0x884433,enamel=0x185465,plaster=0xe0b476;
    for(const {x,z,w,d} of walls){
      box(enamel,x,2.2,z,w,4.4,d);
      box(0x133142,x,.51,z,w+.023,1.02,d+.023);
      for(const y of [.14,1.01,3.54,4.18])box(brass,x,y,z,w+.044,.066,d+.044);
    }
    box(ink,-13,4.41,0,7,.21,9);
    box(enamel,-9.75,3.72,0,.5,1.45,4);
    // The room floor stays dry and opaque over the mirrored outdoor quay.
    const tiles=new T.Mesh(new T.PlaneGeometry(7,8),new T.ShaderMaterial({
      vertexShader:`varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;
        void main(){
          vec2 uv=p*2., edge=abs(fract(uv)-.5);
          float seam=smoothstep(.454,.50,max(edge.x,edge.y));
          float dim=smoothstep(0.,1.,min(3.55-abs(p.x),4.05-abs(p.y)));
          float border=abs(abs(p.y)-1.51);
          float squares=mod(floor(uv.x)+floor(uv.y),2.);
          vec3 tile=mix(vec3(.056,.108,.122),vec3(.11,.18,.19),squares);
          if(border<.09)tile=vec3(.75,.4,.09);
          float lamp=exp(-.51*dot(p,p));
          gl_FragColor=vec4((tile*(1.-.49*seam)+vec3(.24,.14,.05)*lamp)*(.55+.45*dim),1.);
          #include <colorspace_fragment>
        }`
    }));
    tiles.rotation.x=-PI/2;tiles.position.set(-13,.022,0);scene.add(tiles);
    // Decorative details are flush with the walls. No unmodelled cover.
    for(const d of [-1,1]){
      box(brass,-9.75,1.5,d*2.045,.65,3,.09);
      light(gold,-9.398,1.52,d*2.12,.032,2.88,.085);
      light(cyan,-10.095,1.52,d*2.12,.032,2.88,.085);
      for(let j=0;j<4;j++){
        const z=d*(3.25+j*1.72);
        box(ink,-9.46,2.18,z,.09,1.94,1.48);
        for(const half of [-1,1]){
          box(0x3e7084,-9.406,2.18,z+.337*half,.034,1.79,.616);
          box(0x6691a2,-9.378,2.64,z+.337*half,.025,.11,.61);
        }
        box(brass,-9.4,1.18,z,.18,.083,1.61);
      }
      for(let j=0;j<4;j++){
        const x=-15.43+j*1.57;
        box(oak,x,4.19,0,.21,.23,8);
        for(const h of [1.32,2.24,3.16]){
          box(0x164653,x,h,d*3.976,1.45,.84,.05);
          box(brass,x,h+.19,d*3.93,.36,.13,.05);
          box(ink,x,h+.19,d*3.89,.25,.056,.03);
          box(steel,x,h-.1,d*3.916,.22,.076,.08);
        }
      }
      // Ticket windows with amber glass, transoms and grille.
      box(oak,-15.96,2.07,d*1.72,.092,2.25,2.91);
      box(ink,-15.892,2.16,d*1.72,.047,1.98,2.72);
      light(0xffbf6c,-15.852,2.27,d*1.72,.035,1.55,2.55);
      for(let i=-4;i<=4;i++)box(ink,-15.816,2.27,d*1.72+i*.277,.039,1.58,.034);
      for(const h of [1.56,2.71])box(ink,-15.804,h,d*1.72,.049,.052,2.6);
      box(brass,-15.82,1.19,d*1.72,.36,.12,2.99);
      box(ink,-15.78,1.65,d*1.72,.088,.44,.67);
      box(0x714133,-15.78,1.44,d*1.72,.11,.19,.56);
      // Ceiling rails and pendant lights.
      box(brass,-13,3.87,d*2.74,6,.086,.14);
      for(const x of [-14.68,-11.57]){
        round(ink,x,3.74,d*2.74,.65,.23,.65);
        light(milk,x,3.57,d*2.74,.49,.13,.49);
        glow(x,3.39,d*2.74,0xffb961,1.88);
      }
      // Teal facing inward leads out. Amber facing outward leads in.
      pose(-9.75+d*.354,3.55,0,d*PI/2);
      box(ink,0,0,0,4,.86,.16);
      for(const h of [-1,1]){
        light(d>0?gold:cyan,0,.372*h,.096,3.91,.039,.038);
        for(const i of [-1,1])light(d>0?gold:cyan,.16*i,.038+h*.087,.146,.392,.074,.07,-i*.49);
      }
      for(const i of [-1,1])for(let j=0;j<3;j++)
        light(d>0?gold:cyan,i*(1.38-.24*j),0,.14,.096,.155+j*.067,.04);
      pose();
    }
    round(ink,-15.84,3.42,0,1.35,.17,1.35,PI/2);
    round(plaster,-15.738,3.42,0,1.162,.057,1.162,PI/2);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      box(ink,-15.685,3.42+.501*cos(a),.501*sin(a),.021,.09,.037,0,a);
    }
    box(ink,-15.65,3.57,-.061,.026,.354,.058,0,-.39);
    box(ink,-15.655,3.29,.185,.032,.47,.045,0,-.96);
  }
  const fogLights=new T.BufferGeometry();
  fogLights.setAttribute('position',new T.Float32BufferAttribute(hazePositions,3));
  fogLights.setAttribute('tint',new T.Float32BufferAttribute(hazeColors,3));
  fogLights.setAttribute('diameter',new T.Float32BufferAttribute(radii,1));
  const mist=new T.Points(fogLights,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute vec3 tint;attribute float diameter;varying vec3 glow;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        glow=tint;
        gl_Position=projectionMatrix*v;
        gl_PointSize=min(240.,300.*projectionMatrix[1][1]*diameter/max(.1,-v.z));
      }`,
    fragmentShader:`varying vec3 glow;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(glow,.51*exp(-r*7.)*(1.-smoothstep(.2,.5,r)));
        #include <colorspace_fragment>
      }`
  }));
  mist.renderOrder=1;scene.add(mist);
  const actors=layer(scene,true),hud=layer(rig,true);
  function shade(f,t){
    const {box:b,light:l,round:r,pose:p,ring:o,bulk:m,bean:e,blot}=actors;
    const fast=f.kind==='runner',heavy=f.kind==='guard',hit=f.flash>0;
    const pick=list=>hit?milk:list[f.id%list.length];
    const coat=hit?milk:heavy?0x78405d:fast?0x8c3d56:[0x25647a,0x35467a,0x376677][f.id%3];
    const trim=hit?milk:heavy?gold:fast?0xff8966:mint;
    const skin=pick([0x5f9f99,0x74a58a,0x5a90a0]),shadow=pick([0x336a70,0x476f62,0x335f74]);
    const under=pick([0x2b3350,0x3a2b46,0x22424c]),cloth=pick([0xd8c6a0,0x9fb4c0,0xc98f6a,0x8fa88a]);
    const look=heavy?0:fast?[3,1][f.id%2]:f.id%4;
    const phase=t*(fast?13:7)+f.id*2.7;
    const wind=f.attack?sin(PI*f.attack/32):0,sway=.067*sin(phase);
    const head=1.56+(heavy?.19:fast?-.12:0)+.046*sin(2*phase)+.055*(f.id%3)-wind*.15;
    const w=heavy?.8:fast?.48:.57,chest=head-.53;
    p(f.x,0,f.z,PI-f.yaw);
    blot(ink,0,.03,.08,w+1,1.25,1,0,-PI/2);
    m(under,0,.86,0,w,.4,.41);
    // Open coat over a shirt, lapels, collar, tie.
    m(coat,0,chest,.01,w+.13,.74,.49,sway);
    m(cloth,0,chest+.03,.15,w*.5,.56,.24,sway);
    b(trim,-sway*.1,chest+.06,.275,.07,.34,.03,sway);
    const lapel=hit?milk:color.set(coat).multiplyScalar(.55).getHex();
    for(const d of [-1,1])b(lapel,d*w*.225,chest+.1,.257,.085,.32,.045,sway+.27*d);
    m(under,0,head-.255,.01,w*.76,.15,.43);
    l(trim,0,chest-.24,.262,w-.06,.045,.03,sway);
    m(ink,0,.85,.0,w+.09,.1,.47);
    b(gold,.05,.85,.24,.15,.09,.04);
    // Head: brow, sunken lit eyes, nose, slack jaw, ears.
    const nod=.09*sin(phase);
    m(skin,0,head,.01,.5,.52,.47,nod);
    m(skin,0,head-.215,.075,.38,.15,.38,nod*.6);
    m(ink,0,head-.14,.2,.31,.1,.14);
    e(shadow,0,head-.03,.25,.085,.12,.1);
    for(let j=0;j<4;j++)b(milk,-.105+j*.07,head-.115,.277,.045,.045,.02);
    for(let j=0;j<2;j++)b(milk,-.05+j*.1,head-.165,.274,.038,.036,.02);
    if(look===0){
      m(coat,0,head+.28,-.01,.6,.2,.58);
      m(ink,0,head+.19,0,.53,.11,.51);
      m(ink,0,head+.165,.25,.47,.05,.27,0,.2);
      l(trim,0,head+.275,.285,.11,.1,.03);
    }else if(look===1){
      m(coat,0,head+.2,-.01,.54,.32,.51);
      m(trim,0,head+.125,0,.555,.11,.53);
      e(trim,0,head+.39,-.01,.15,.14,.15);
    }else if(look===2){
      m(under,0,head+.3,-.01,.41,.34,.4);
      r(under,0,head+.165,0,.72,.04,.68);
      r(trim,0,head+.21,-.01,.43,.06,.42);
    }else{
      m(under,0,head+.2,-.05,.53,.2,.45);
      for(let j=0;j<5;j++)e(under,-.2+j*.1,head+.27+.03*(j%2),.09-.05*(j%3),.15,.24,.16,.5-.25*j,.3);
    }
    if(f.captain){
      for(let j=-1;j<=1;j++)b(gold,j*.17,head+.44,.18,.12,.27-.06*Math.abs(j),.13,-j*.19);
      l(brake,0,head+.27,.3,.155,.14,.03);
    }
    for(const d of [-1,1]){
      const stride=sin(phase)*d,reach=wind*.33,lift=.084*max(0,stride);
      const leg=.153*d*(w/.57),foot=.27*stride+.02,knee=.48+lift;
      limb(m,under,leg,.84,0,leg,knee,.15*stride+.06,w*.44,.29);
      limb(m,fast?skin:under,leg,knee,.15*stride+.06,leg,.2+lift,foot,.21,.23,.35);
      m(steel,leg,.1+lift,foot+.07,.23,.19,.42);
      b(ink,leg,.03+lift,foot+.07,.24,.05,.43);
      const x=d*(w/2+.095),armY=head-.31+stride*.077+reach,wrist=.58+reach*.7;
      limb(m,coat,x-.03*d,head-.33,.02,x+.03*d,armY-.06,.3,.23,.24);
      limb(m,fast?skin:coat,x+.03*d,armY-.06,.3,x,armY+.02,wrist,.19,.2,.3);
      if(heavy){m(gold,x-.02*d,head-.22,.02,.32,.09,.34);m(steel,x+.01*d,armY,.43,.28,.27,.22)}
      m(trim,x,armY+.015,wrist,.215,.2,.09);
      m(skin,x,armY+.02,wrist+.13,.18,.1,.19);
      for(let j=0;j<3;j++)e(skin,x+.056*(j-1),armY-.015,wrist+.255,.052,.06,.17-.02*Math.abs(j-1),0,.55);
      e(skin,x-.095*d,armY,wrist+.15,.055,.06,.14,0,.2,-.6*d);
      e(shadow,.112*d,head+.035,.195,.17,.13,.13);
      l(f.attack?gold:cyan,.114*d,head+.03,.268,.115,.062,.03,.24*d);
      e(skin,.12*d,head+.115,.215,.2,.065,.1,.3*d);
      e(skin,.255*d,head-.02,-.01,.07,.15,.11);
    }
    if(f.attack||f.stun)o(f.stun?cyan:brake,0,.06,0,1.55,1.55,.9,0,PI/2);
    if(f.hp<f.maxHp){
      const frac=f.hp/f.maxHp;
      b(ink,0,head+.62,0,.91,.095,.055);
      l(gold,.43*(frac-1),head+.62,.04,.86*frac,.055,.05);
    }
  }
  // The hand that carries the barrel: glove, four closed fingers, thumb, cuff
  // and a sleeve that leaves by the bottom of the picture.
  const sleeve=color.set(c.color).multiplyScalar(.62).getHex();
  function carry(x,y,z,sleeve){
    const {bulk:m,bean:e}=hud,glove=0x2c3a59,knuckle=0x40527a;
    limb(m,sleeve,x-34,y-58,z+22,x-120,y-250,z+92,70,70,.2);
    limb(m,ink,x-24,y-40,z+15,x-40,y-74,z+28,66,66,.1);
    limb(m,glove,x-6,y+16,z,x-26,y-46,z+14,46,72,.2);
    for(let i=0;i<4;i++){
      const at=z-29+18*i;
      limb(e,glove,x-22,y+12,at+3,x-6,y+34,at,20,19,.6);
      limb(m,knuckle,x-9,y+31,at,x+17,y+40,at-3,17,17,.4);
    }
    limb(m,glove,x-20,y-22,z+26,x-8,y-2,z+42,30,30,.5);
    limb(m,knuckle,x-9,y-4,z+42,x+4,y+20,z+38,19,19,.5);
  }
  function specialist(s,t,cover){
    const {box:b,light:l,pose:p,round:r,ring:o}=hud;
    const compact=s.weapon===1,twin=s.weapon===2;
    const accent=compact?0x36e9c2:twin?0xff963a:0x9cadff;
    const casing=compact?0x138578:twin?0xbf3b28:0xb8cdda;
    const bob=reduced?.matches?0:1,load=sin(PI*s.reload/65);
    const kick=s.fire/6*bob,back=kick*(compact?6:twin?26:15);
    const tube=(col,x,y,z,width,depth)=>r(col,x,y,z,width,depth,width,0,PI/2);
    p((compact?135:twin?153:163)+15*load+3*bob*sin(t),-204-77*load+2*bob*cos(3*t),0,
      .49+.22*load*bob,(compact?.48:twin?.44:.39)+back*.003,-.13-.66*load*bob);
    // The rear plate and its mechanical counters stay put under recoil.
    b(ink,0,-28,49,71,91,157);
    b(steel,0,3,68,71,46,74);
    b(ink,0,12,105,66,35,13);
    for(let i=0;i<12;i++)l(i<s.ammo?accent:steel,-26.4+4.8*i,21,113,3,12,2);
    for(let i=0;i<3;i++)l(i<s.charge?gold:steel,(i-1)*18,6,113,14,6,2);
    const nose=compact?-120:twin?-186:-250;
    if(compact){
      // Short turbine with a side drum, open sights and pulsing louvers.
      b(casing,0,0,-21,68,60,134);
      b(ink,0,30,-15,38,12,119);
      for(const d of [-1,1]){
        b(steel,d*17,45,-67,9,23,11);
        l(accent,d*17,57,-67,8,4,10);
      }
      tube(ink,0,1,-101+back,46,39);
      tube(casing,0,1,-111+back,49,7);
      for(let j=0;j<5;j++){
        b(ink,-34,11,-68+15*j,4,19,8,0,.24);
        l(accent,-37,11,-68+15*j,4,9+kick*6,5,0,.24);
      }
      tube(ink,-36,-13,28,79,31);
      tube(casing,-36,-13,45,65,6);
      tube(steel,-36,-13,49,43,6);
      o(accent,-36,-13,54,38,38,15);
      tube(ink,-36,-13,54,19,6);
      b(slate,0,37,back,28,7,27);
    }else if(twin){
      // Two individually banded chambers and a travelling wooden fore-end.
      for(const d of [-1,1]){
        tube(ink,d*29,10,-67+back,57,237);
        tube(slate,d*29,10,-88+back,53,134);
        for(const z of [-175,-146,-31])tube(0xde8741,d*29,10,z+back,59,9);
        tube(casing,d*29,10,3+back,58,57);
        tube(ink,d*29,10,34+back,49,8);
        tube(0xfac468,d*29,10,39+back,29,5);
        tube(0x9f4333,d*29,10,43+back,15,4);
      }
      b(ink,0,33,-74+back,12,10,202);
      l(accent,0,41,-153+back,7,8,11);
      b(0x703529,0,-23,-72+36*load,104,35,108);
      for(let j=0;j<5;j++)b(0xad5432,0,-23,-114+20*j+36*load,109,38,12);
    }else{
      // Long ceramic shroud, raised glass optic and manual windage turret.
      tube(ink,0,0,-107+back,35,235);
      tube(steel,0,0,-227+back,48,46);
      for(let j=0;j<3;j++)tube(ink,0,0,-240+11*j+back,50,5);
      b(casing,0,0,-32,56,51,181);
      for(let j=0;j<4;j++)b(ink,-28,4,-100+16*j,4,18,8,0,-.29);
      b(ink,0,31,-16,34,32,104);
      tube(ink,0,57,-22,35,143);
      for(const z of [-98,46]){
        tube(steel,0,57,z,54,38);
        tube(casing,0,57,z,56,13);
      }
      r(ink,0,80,-31,30,18,30);
      r(0x7d8bd9,0,87,-31,33,7,33);
      tube(ink,0,57,68,52,9);
      tube(0x275895,0,57,74,43,5);
      o(accent,0,57,77,39,39,15);
      l(ice,-7,65,78,13,4,2,-.54);
    }
    const hold=compact?-53:twin?-79+36*load:-102;
    const hand=twin?-62:compact?-44:-36;
    carry(hand,-46,hold,sleeve);
    if(cover||s.fire<=2)return;
    const flare=(s.fire-2)*(bob?1:.52);
    for(let n=0;n<(twin?2:1);n++){
      const x=twin?(n?29:-29):0,z=nose+back-3;
      const width=(compact?6:twin?11:5)*flare;
      o(accent,x,4,z,width*1.8,width*1.8,7);
      l(ice,x,4,z-8,width,width,compact?31:twin?48:85,.73);
      for(let j=0;j<3;j++)l(accent,x,4,z-5,3,width*2.7,5,j*2.1+.2);
    }
  }
  function arm(s,t,cover){
    const {box:b,light:l,pose:p,round:r,ring:o}=hud;
    const load=sin(PI*s.reload/65),kick=s.fire/6;
    const bob=reduced?.matches?0:1,paint=parseInt(c.color.slice(1),16);
    if(s.weapon){
      specialist(s,t,cover);
      if(cover)return;
    }else{
    p(140+15*load+3*bob*sin(t),-218-77*load+14*kick*bob+2*bob*cos(3*t),0,
      .49+.22*load*bob,.47+.14*kick*bob,-.13-.66*load*bob);
    // Twin ceramic coils, receiver, ratchet and a physical charge indicator.
    b(ink,0,-29,36,95,85,195);
    b(steel,0,0,-17,69,68,246);
    b(paint,0,-2,-44,81,73,109);
    b(ink,0,28,2,48,14,140);
    for(let i=0;i<6;i++)b(slate,0,37,8+11*i,45,6,6);
    for(const d of [-1,1]){
      b(ink,36*d,2,-80,18,42,161);
      l(s.charge?cyan:gold,40*d,4,-94,15,12,120);
      for(let i=0;i<4;i++)b(steel,39*d,3,-125+27*i,22,44,8);
      b(ink,20*d,46,-45,8,31,11);
      l(ice,20*d,58,-45,8,4,12);
    }
    b(ink,0,61,-45,49,6,12);
    b(0x25354b,0,7,103,87,64,78);
    b(ink,0,7,144,74,46,5);
    for(let i=0;i<12;i++)l(i<s.ammo?cyan:steel,-29+5.25*i,14,148,3,15,3);
    for(let i=0;i<3;i++)l(i<s.charge?gold:steel,(i-1)*21,-4,148,17,6,3);
    for(let i=0;i<4;i++)r(i===1?paint:ink,0,0,-115-15*i,76,15,76,0,PI/2);
    carry(-46,-40,-65,sleeve);
    if(cover)return;
    if(s.fire>2){
      const size=(s.fire-2)*(bob?11:6);
      o(gold,0,0,-190,size*2,size*2,8);
      l(milk,0,0,-197,size,size,size*2.6,.45);
      for(let j=0;j<5;j++)l(gold,0,0,-192,3,size*3,5,j*2.51);
    }
    }
    p();
    const target=s.aim>=0,scope=target?gold:ice;
    const radius=13+kick*bob*6;
    l(ink,0,0,300,6,6,1);l(scope,0,0,302,4,4,1);
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      l(ink,radius*cos(a),radius*sin(a),300,13,5,1,a);
      l(scope,radius*cos(a),radius*sin(a),302,11,2,1,a);
      if(s.hit)l(milk,radius*1.6*cos(a+.785),radius*1.6*sin(a+.785),304,10,3,1,a+.785);
      if(s.hurt)l(brake,201*cos(a),201*sin(a),300,4,72,1,a);
    }
    for(const f of s.foes){
      const direction=hall&&!visible(s,f)?guide(s,f):f;
      const angle=Math.atan2(direction.x-s.x,s.z-direction.z)-s.yaw;
      if(cos(angle)>.69)continue;
      const x=sin(angle)*123,y=cos(angle)*123;
      for(const d of [-1,1])l(f.attack?brake:gold,x+5*d*cos(angle),y-5*d*sin(angle),300,15,5,1,.65*d-angle);
    }
    if(s.beacon){
      const way=hall?guide(s,s.beacon):s.beacon;
      const a=Math.atan2(way.x-s.x,s.z-way.z)-s.yaw;
      if(hypot(s.beacon.x-s.x,s.beacon.z-s.z)>1)
        for(const d of [-1,1])l(gold,128*sin(a)+7*d*cos(a),128*cos(a)-7*d*sin(a),300,21,6,1,.65*d-a);
    }
  }
  const quayside=scene.children.filter(m=>m.visible&&!m.isLight),below=secret?underQuay(T,scene,c):null;
  let shroud=null;
  if(secret){shroud=new T.Mesh(new T.PlaneGeometry(2000,1400),new T.MeshBasicMaterial({color:0x05070f,transparent:true,depthTest:false,fog:false}));shroud.position.z=600;shroud.renderOrder=9;rig.add(shroud)}
  const paint=(s,time,dt,mode)=>{
    const cover=mode==='cover',still=reduced?.matches;
    const t=cover?(still?0:time):s.tick/60;
    clock.value=still?0:t;
    cam.position.set(s.x,1.55,s.z);
    const down=!!s.secret&&under(s);
    if(secret){
      for(const m of quayside)m.visible=!down;
      const z=s.secret,run=tramAt(s,c),veiled=z.mist;
      veil.value=veiled;scene.fog.color.copy(mist0).lerp(mist1,veiled);scene.fog.density=.028+.057*veiled;
      below(s,t,still);if(down)cam.position.y+=depth+(still?0:.02*sin(t*7)*min(1,hypot(s.x-seen.x,s.z-seen.z)*20));
      seen.x=s.x;seen.z=s.z;
      for(const {car,echo,loose} of cars)if(loose){
        car.root.visible=echo.visible=!!run&&!down;if(!run)continue;
        car.root.position.z=echo.position.z=run.front;car.power(z.gold?1:run.parked?.12:.55,z.gold);
        lead.value=run.parked&&!run.warn?-99:run.front;
        // The quay shakes as it goes by.
        const close=run.parked?0:max(0,1-Math.abs(run.front-5-s.z)/22);
        if(!still&&close)cam.position.y+=.035*close*sin(t*61),cam.position.x+=.02*close*sin(t*47);
      }
      if(!run)lead.value=-99;
    }
    cam.rotation.set(0,-s.yaw,0);
    sky.position.copy(cam.position);
    shaft.rotation.y=.27*clock.value-1.42;
    if(shroud)shroud.material.opacity=s.secret?T.MathUtils.smoothstep(s.secret.go,10,30):0,shroud.visible=shroud.material.opacity>0;
    actors.begin();hud.begin();
    for(const f of s.foes)shade(f,t);
    actors.pose();
    if(s.beacon){
      const {x,z,hold}=s.beacon;
      actors.ring(gold,x,.063,z,2.45,2.45,1,0,PI/2);
      actors.ring(ice,x,.14,z,2.38*(1-hold/64),2.38*(1-hold/64),1,0,PI/2);
      // The marker thins out when the eye stands inside it.
      const near=T.MathUtils.smoothstep(hypot(x-cam.position.x,z-cam.position.z),1.1,2.6);
      if(near>.02){
        actors.light(gold,x,1.2,z,.074*near,2.4,.074*near);
        const height=2.58+.1*sin(t*4);
        actors.orb(milk,x,height,z,.42*near,.42*near,.42*near);
      }
      for(let j=0;j<12;j++){
        const a=t+j*PI/6,rise=(t+j*.37)%1.92;
        const w=.03*min(1,rise*4,(1.92-rise)*2)*(near+(1-near)*max(0,1-rise*1.4));
        if(w>.002)actors.light(gold,x+.77*sin(a),.2+rise,z+.77*cos(a),w,w*7,w);
      }
    }
    for(const fx of s.sparks){
      const u=fx.age/25;
      for(let i=0;i<9;i++){
        const a=i*2.4,r=u*(fx.kill?1.34:.59);
        actors.light(i%2?milk:fx.kill?cyan:gold,fx.x+cos(a)*r,1.28+sin(a)*r-u*u*.36,
          fx.z+sin(i)*r,.042,.28*(1-u),.045,a);
      }
    }
    if(s.wave){
      const d=12*(1-s.wave/27);
      actors.ring(cyan,s.x,.25,s.z,d,d,1,0,PI/2);
    }
    if(s.stage===2&&s.secret&&!s.choice&&!down){
      // The rails glow while the bell rings.
      const run=tramAt(s,c);
      if(run?.warn)for(const d of [-1,1])for(let i=0;i<12;i++)if((i+Math.floor(t*9))%3)actors.light(s.secret.gold?gold:brake,rail+d*.78,.05,11-i*2,.12,.03,1.3);
    }
    if(!still&&!down)for(let i=0;i<123;i++){
      const x=(i*17.73)%23-11.5,z=(i*5.89)%23-11.5;
      if(hall&&x<-9.5&&Math.abs(z)<4.5)continue;
      const y=7-(i*4.74+t*8)%7;
      actors.slat(slate,x,y,z,.009,.21,.008,-.15);
    }
    if(!s.choice&&s.stage<3)arm(s,t,cover);
    actors.end();hud.end();
    for(const {src,echo} of mirrors){
      echo.count=src.count;
      echo.instanceColor=src.instanceColor;
    }
    return {camera:cam,front,eye};
  };
  paint.dispose=()=>{lattice.dispose();coastline.dispose();release(front)};
  return paint;
}
