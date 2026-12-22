// What every side-on world needs once its play area is built: matter on the
// surfaces, air between the layers, one light that casts, plants in front.
// A world brings its props (dressing.js); this file brings the finish.
import {modeller} from './kit.js';
const {sin,cos,PI,max,min,abs,hypot}=Math;
const NOISE=`float fh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float fn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1.,0.)),f.x),mix(fh(i+vec2(0.,1.)),fh(i+vec2(1.,1.)),f.x),f.y);}`;
export function finisher(T,scene,{seed=1,wind=1}={}){
 const model=modeller(T),time={value:0},m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),sc=new T.Vector3(),tint=new T.Color();
 const lit=new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),flat=new T.MeshBasicMaterial({vertexColors:true});
 let n=seed*7919|1;const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const at=(o,x,y,z,parent=scene)=>{o.position.set(x,y,z);parent.add(o);return o};
 // One prop, any number of places: [x,y,z,scale,turn,lean]. Every solid one is
 // kept on a list, so stage-check.js can ask what it rests on or hangs from.
 // `rest` lowers or lifts it onto whatever this seed built there; `air` says why
 // it is allowed to float.
 const placed=scene.userData.placed=[];
 function props(draw,places,parent=scene,{rest=false,air=''}={}){
  const {solid,glow}=model(draw),group=new T.Group();
  for(const [geo,mat] of [[solid,lit],[glow,flat]])if(geo){
   const mesh=new T.InstancedMesh(geo,mat,places.length);
   places.forEach(([x,y,z,s=1,turn=0,lean=0],i)=>{const k=[].concat(s,s,s).slice(0,3);mesh.setMatrixAt(i,m4.compose(v.set(x,y,z),q.setFromEuler(e.set(0,turn,lean,'ZYX')),sc.set(...k)))});
   mesh.frustumCulled=false;group.add(mesh);
  }
  if(solid)placed.push({group,mesh:group.children[0],code:draw,rest,air});
  parent.add(group);return group;
 }
 const prop=(draw,x,y,z,s,turn,lean,parent,o)=>props(draw,[[0,0,0,s,turn,lean]],at(new T.Group(),x,y,z,parent),o);
 const shader=(w,h,o)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',...o,
  uniforms:{t:time,...o.uniforms},fragmentShader:'varying vec2 p;uniform float t;'+o.fragmentShader.replace(/}$/,'\n#include <colorspace_fragment>\n}')}));
 // A pool of light round a lamp, a moon, a window.
 const halo=(color,x,y,z,w,h=w,power=.5,parent)=>at(shader(w,h,{blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(color)},a:{value:power}},
  fragmentShader:'uniform vec3 c;uniform float a;void main(){float r=max(0.,1.-length(p*2.-1.));gl_FragColor=vec4(c,a*r*r);}'}),x,y,z,parent);
 // A bank of haze: thick at its foot, torn at the top, drifting.
 const mist=(color,x,y,z,w,h,power=.6,speed=.05)=>at(shader(w,h,{uniforms:{c:{value:new T.Color(color)},a:{value:power},k:{value:w/h}},
  fragmentShader:`uniform vec3 c;uniform float a,k;${NOISE}
   void main(){vec2 u=vec2(p.x*k*1.3+t*${speed.toFixed(3)},p.y*1.7);float f=fn(u*1.6)*.6+fn(u*3.7+t*.04)*.4;
    float d=smoothstep(0.,.18,p.y)*(1.-smoothstep(.2,1.,p.y+(.5-f)*.85));gl_FragColor=vec4(c,a*d*(.55+.45*f));}`}),x,y,z);
 // Slanted light falling from a moon or a gap.
 const shafts=(color,x,y,z,w,h,power=.25,turn=0)=>{const o=at(shader(w,h,{blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(color)},a:{value:power}},
  fragmentShader:`uniform vec3 c;uniform float a;${NOISE}
   void main(){float f=smoothstep(.35,.8,fn(vec2(p.x*9.+t*.05,.3)));float s=smoothstep(0.,.25,p.x)*smoothstep(1.,.75,p.x);gl_FragColor=vec4(c,a*f*s*p.y*smoothstep(1.,.8,p.y));}`}),x,y,z);o.rotation.z=turn;return o};
 // Still water seen from the bank: bands, a column of light, slow glints.
 const water=(top,low,light,x,y,z,w,h,{sun=.5,reach=.12,power=.7,alpha=1}={})=>at(shader(w,h,{uniforms:{top:{value:new T.Color(top)},low:{value:new T.Color(low)},c:{value:new T.Color(light)},k:{value:new T.Vector4(w,h,sun,reach)},a:{value:alpha},b:{value:power}},
  fragmentShader:`uniform vec3 top,low,c;uniform vec4 k;uniform float a,b;${NOISE}
   void main(){float d=1.-p.y;vec2 u=vec2(p.x*k.x,d*k.y);
    float r=fn(vec2(u.x*.8+t*.25,u.y*(9.-4.*d)-t*.5)),g=fn(vec2(u.x*2.1-t*.3,u.y*(13.-6.*d)+t*.3));
    vec3 q=mix(top,low,smoothstep(0.,1.,d+(r-.5)*.16));
    float s=exp(-pow((p.x-k.z)/(k.w*(1.+d*1.3)),2.));
    q+=c*(smoothstep(.62,.74,g)*(.12+.75*s)+s*.2*r)*b*(1.-.5*d);
    if(a==1.)q+=c*smoothstep(.985,1.,p.y)*.5;gl_FragColor=vec4(q,a<1.?a*smoothstep(-.05,.42,d+(r-.5)*.25):1.);}`}),x,y,z);
 // A ribbon of falling water, bright at the lip and lost in spray.
 const fall=(color,x,y,z,w,h,parent)=>at(shader(w,h,{uniforms:{c:{value:new T.Color(color)}},
  fragmentShader:`uniform vec3 c;${NOISE}
   void main(){float d=1.-p.y,f=fn(vec2(p.x*7.,p.y*5.+t*3.))*.6+fn(vec2(p.x*15.,p.y*8.+t*4.4))*.4;
    float s=smoothstep(0.,.2,p.x)*smoothstep(1.,.8,p.x);vec3 q=mix(c,vec3(1.),smoothstep(.5,.72,f));gl_FragColor=vec4(q,s*(.55+.45*f)*(1.-smoothstep(.45,1.,d)));}`}),x,y,z,parent);
 // An electric arc held between two points. It writhes and forks but never
 // blinks: the brightness stays level for players who are sensitive to flashes.
 const arc=(color,x,y,X,Y,z,{drop=.7,wild=1,parent}={})=>{const L=hypot(X-x,Y-y),H=4.4,o=at(shader(L,H,{blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(color)},k:{value:new T.Vector4(L,H,drop,wild)}},
  fragmentShader:`uniform vec3 c;uniform vec4 k;${NOISE}
   float z(float x,float s){float i=floor(x);return mix(fh(vec2(i,s)),fh(vec2(i+1.,s)),fract(x))-.5;}
   float m(float x,float s,float v){float T=t*v+s*3.7,i=floor(T),f=fract(T);f=f*f*(3.-2.*f);return mix(z(x,i+s*17.),z(x,i+1.+s*17.),f);}
   float path(float u,float s){float x=u*k.x,e=min(1.,min(u,1.-u)*9.);return -k.z*4.*u*(1.-u)+k.w*e*(m(x*.62,s,2.3)*1.7+m(x*1.7,s+1.,3.4)*.95+m(x*5.,s+2.,5.)*.26);}
   float strand(float s,float w){float y=(p.y-.5)*k.y,a=path(p.x,s),b=path(p.x+.006,s),g=(b-a)/(.006*k.x),d=abs(y-a)/sqrt(1.+g*g);return smoothstep(w,w*.25,d)+.42*w/(d+w)*smoothstep(1.3,0.,d);}
   void main(){float a=strand(.0,.075),b=strand(5.,.032)*.62,e=strand(9.,.022)*.4;float s=a+b+e;gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.75,1.25,s)),min(1.,s));}`}),(x+X)/2,(y+Y)/2,z,parent);o.rotation.z=Math.atan2(Y-y,X-x);return o};
 // A lamp's beam along -x from its lens: soft edges, fading, dust turning in it.
 const beam=(color,length,start,end,parent)=>{const o=at(shader(length,end*2,{blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(color)},a:{value:.4},k:{value:new T.Vector4(length,start/end,0,0)}},
  fragmentShader:`uniform vec3 c;uniform float a;uniform vec4 k;${NOISE}
   void main(){float f=1.-p.x,w=mix(k.y,1.,f),r=abs(p.y*2.-1.)/w;float e=1.-smoothstep(.55,1.,r),h=.6+.4*(1.-smoothstep(0.,.55,r));
    float d=fn(vec2(f*k.x*.8+t*.35,p.y*3.-t*.2)),s=smoothstep(.84,.93,fn(vec2(f*k.x*7.5+t*.8,p.y*27.+t*1.1)));
    gl_FragColor=vec4(c,a*e*(h*(1.25-.75*f)*(.72+.45*d)+s*.28*(1.-f*.5)));}`}),-length/2,0,.1,parent);return o};
 // Flat drawing: grass, reeds, leaves, kelp. Each vertex knows how far it bends.
 function sketch(z,draw,{sway=.12,speed=1.1}={}){
  const pos=[],col=[],bend=[];
  const tri=(a,b,c2)=>{for(const p of [a,b,c2]){pos.push(p[0],p[1],0);tint.set(p[2]);col.push(tint.r,tint.g,tint.b);bend.push(p[3]||0)}};
  const quad=(a,b,c2,d)=>{tri(a,b,c2);tri(a,c2,d)};
  const pen={
   blade(x,y,h,w,lean,low,top=low,b=1){let u=[x-w/2,y,low,0],r=[x+w/2,y,low,0];for(let i=1;i<=6;i++){const f=i/6,X=x+lean*f*f,Y=y+h*(f-.12*f*f*abs(lean)/h),k=w*(1-f**1.6)/2,c=f>.5?top:low,U=[X-k,Y,c,b*f*f],R=[X+k,Y,c,b*f*f];quad(u,r,R,U);u=U;r=R}},
   leaf(x,y,l,w,a,c,b=.5,c2=c){const X=cos(a),Y=sin(a),P=(s,t,q)=>[x+X*s*l-Y*t*w,y+Y*s*l+X*t*w,q,b*(.7+s*.3)],o=P(0,0,c),k=P(1,0,c);for(const s of [-1,1]){const h=s>0?c:c2,a1=[...P(.28,s*.42,h)],a2=[...P(.6,s*.4,h)],O=[...o],K=[...k];O[2]=K[2]=h;const M=P(.5,0,h);tri(O,a1,M);tri(a1,a2,M);tri(a2,K,M)}},
   disc(x,y,r,c,b=0,k=10,h=r){for(let i=0;i<k;i++){const a=i/k*2*PI,d=(i+1)/k*2*PI;tri([x,y,c,b],[x+cos(a)*r,y+sin(a)*h,c,b],[x+cos(d)*r,y+sin(d)*h,c,b])}},
   line(x,y,X,Y,w,W,c,b=0,B=b){const l=hypot(X-x,Y-y)||1,u=-(Y-y)/l/2,r=(X-x)/l/2;quad([x-u*w,y-r*w,c,b],[X-u*W,Y-r*W,c,B],[X+u*W,Y+r*W,c,B],[x+u*w,y+r*w,c,b])},
   poly(pts,c,b=0){for(let i=1;i<pts.length-1;i++)tri([...pts[0],c,b],[...pts[i],c,b],[...pts[i+1],c,b])},
  };
  draw(pen);
  const g=new T.BufferGeometry();for(const [k,a,s] of [['position',pos,3],['color',col,3],['bend',bend,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,s));
  const mesh=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:time,k:{value:sway*wind},s:{value:speed}},
   vertexShader:'attribute vec3 color;attribute float bend;uniform float t,k,s;varying vec3 c;void main(){c=color;vec3 q=position;float a=sin(t*s+q.x*.7)+.5*sin(t*s*1.7+q.x*1.9);q.x+=a*k*bend;q.y-=abs(a)*k*bend*.18;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
   fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));
  mesh.frustumCulled=false;return at(mesh,0,0,z);
 }
 // A sagging line between two points, for bulbs, flags, washing.
 const sag=(a,b,drop,count)=>Array.from({length:count},(_,i)=>{const f=(i+.5)/count;return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f-drop*4*f*(1-f),(a[2]||0)+((b[2]||0)-(a[2]||0))*f]});
 // Runs last. Brush the static materials, haze the distance, let one light cast.
 let key;
 function finish({haze='#9fb4d8',near=-5,far=-18,low=-6,high=3,air=.6,grain=.2,shade=.62,shadow=true}={}){
  const seen=new Set(),veil=new T.Color(haze);
  const brush=(mat,many)=>{
   // Moons and lamps stay clean.
   if(mat.isMeshBasicMaterial&&!mat.vertexColors&&!many&&mat.color.r*.3+mat.color.g*.6+mat.color.b*.1>.72)return;
   if(seen.has(mat)||!(mat.isMeshStandardMaterial||mat.isMeshBasicMaterial)||mat.map||mat.transparent)return;seen.add(mat);
   const solid=!!mat.isMeshStandardMaterial;
   mat.onBeforeCompile=s=>{
    s.uniforms.veil={value:veil};
    s.vertexShader='varying vec3 vO,vW;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     {vec4 o=vec4(transformed,1.);
     #ifdef USE_INSTANCING
      o=instanceMatrix*o;
     #endif
     vO=o.xyz*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));vW=(modelMatrix*o).xyz;}`);
    s.fragmentShader=`varying vec3 vO,vW;uniform vec3 veil;${NOISE}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     {float away=smoothstep(${near.toFixed(1)},${far.toFixed(1)},vW.z);
     ${solid?'':`if(vW.z<${near.toFixed(1)})`}{vec2 u=vec2(vO.x+vO.z*.71,vO.y+vO.z*.37);
      float b=fn(u*vec2(1.1,3.1))*.55+fn(u*vec2(5.,8.))*.3+fn(u*17.)*.15;b=mix(b,floor(b*6.)/6.,.5)-.46;
      diffuseColor.rgb*=1.+b*(1.-.45*away)*${(grain*2.4).toFixed(3)};diffuseColor.rgb*=mix(vec3(.95,.97,1.05),vec3(1.05,1.02,.95),clamp(.5+b*2.,0.,1.));}
     diffuseColor.rgb=mix(diffuseColor.rgb,veil,away*${air.toFixed(2)}*(1.-smoothstep(${low.toFixed(1)},${high.toFixed(1)},vW.y)));}`);
   };
   mat.customProgramCacheKey=()=>'finish'+[solid,near,far,low,high,air,grain];mat.needsUpdate=true;
  };
  const walk=(o,person)=>{
   person||=o.userData.pose!==undefined;
   if(o.isMesh&&!Array.isArray(o.material)){
    if(!person)brush(o.material,o.isInstancedMesh);
    const solid=!!(o.material.isMeshStandardMaterial||o.material.isMeshLambertMaterial||person&&!o.material.isMeshBasicMaterial)&&!o.material.transparent;
    o.castShadow=shadow&&solid;o.receiveShadow=shadow&&solid&&!person;
   }
   for(const k of o.children)walk(k,person);
  };
  walk(scene,false);
  const resting=placed.filter(p=>p.rest);
  if(resting.length){
   scene.updateMatrixWorld(true);const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),own=new Set(resting.flatMap(p=>p.group.children)),floor=[];
   scene.traverse(o=>{if(o.isMesh&&!own.has(o)&&!o.material.transparent&&!o.material.isShaderMaterial)floor.push(o)});
   for(const {group} of resting){const inv=group.matrixWorld.clone().invert(),n=group.children[0].count;
    for(let i=0;i<n;i++){group.children[0].getMatrixAt(i,m4);const p=new T.Vector3().setFromMatrixPosition(m4).applyMatrix4(group.matrixWorld);
     ray.set(p.clone().setY(p.y+8),down);const hit=ray.intersectObjects(floor,false)[0];if(!hit)continue;
     const to=hit.point.applyMatrix4(inv);for(const mesh of group.children){mesh.getMatrixAt(i,m4);m4.elements[13]=to.y;mesh.setMatrixAt(i,m4)}}
   }
  }
  key=scene.children.find(l=>l.isDirectionalLight&&l.position.z>0);
  if(key&&shadow){
   key.castShadow=true;key.userData.from=key.position.clone().multiplyScalar(4);key.position.copy(key.userData.from);
   Object.assign(key.shadow.camera,{left:-20,right:20,top:17,bottom:-17,near:1,far:110});key.shadow.camera.updateProjectionMatrix();
   key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.035;key.shadow.intensity=shade;scene.add(key.target);
  }
 }
 // `x` is where the camera looks, for worlds that scroll.
 function tick(t,x=0){
  time.value=t;
  if(key?.castShadow&&abs(key.target.position.x-x)>.5){const u=Math.round(x*2)/2;key.position.copy(key.userData.from);key.position.x+=u;key.target.position.x=u;key.target.updateMatrixWorld()}
 }
 return {T,scene,time,rnd,pick,at,props,prop,halo,mist,shafts,water,fall,arc,beam,sketch,sag,finish,tick,model};
}
