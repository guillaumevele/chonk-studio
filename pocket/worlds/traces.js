// The physical grid is authoritative. The road reads it in course coordinates,
// independent of the camera or the direction the player is looking.
export function snowSurface(T,material){
 const bytes=new Uint8Array(16*360);
 const trackMap=new T.DataTexture(bytes,16,360,T.RedFormat);
 trackMap.magFilter=trackMap.minFilter=T.LinearFilter;
 trackMap.wrapT=T.RepeatWrapping;
 trackMap.needsUpdate=true;
 material.addEventListener('dispose',()=>trackMap.dispose());
 material.customProgramCacheKey=()=>'col-snow-1';
 material.onBeforeCompile=shader=>{
   const anchor='#include <map_fragment>';
   if(!shader.fragmentShader.includes(anchor))throw Error('Missing road shader map');
   shader.uniforms.packedRoad={value:trackMap};
   shader.fragmentShader='uniform sampler2D packedRoad;\n'+shader.fragmentShader.replace(anchor,anchor+`
    float weight=texture2D(packedRoad,vec2(vMapUv.x,vMapUv.y/20.)).r;
    float grit=clamp((diffuseColor.g-0.123)*1.5,-0.09,0.115);
    float rim=abs(vMapUv.x-.5)*2.;
    float bank=smoothstep(.70,.96,rim)*.38;
    vec3 powder=vec3(.635,.765,.884)+vec3(grit+bank);
    vec3 groove=vec3(.105,.248,.369)+vec3(grit*.52);
    float rut=smoothstep(.035,.98,weight);
    vec3 lane=mix(powder,groove,.83*rut+.17*weight);
    float edge=1.-smoothstep(.0,.13,abs(weight-.19));
    diffuseColor.rgb=lane+edge*vec3(.10,.105,.115);
   `);
 };
 return state=>{
   if(state.snow){bytes.set(state.snow);trackMap.needsUpdate=true}
 };
}

// One batch for both tyres of every kart. Back-project a small ballistic arc
// in road space so the wake trails the wheel as it crosses a bend or a crest.
export function powder(T,scene,road,geometry){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
 const wake=new T.InstancedMesh(geometry.ball,new T.MeshBasicMaterial({color:0xffffff}),80);
 wake.frustumCulled=false;scene.add(wake);
 const tmp=new T.Object3D(),col=new T.Color();
 for(let i=0;i<80;i++)wake.setColorAt(i,col.setHex([0xffffff,0xaccfe5,0xe2f8ff,0xffffff][i%4]));
 return (s,cover)=>{
   wake.visible=!cover&&s.v>2;
   if(!wake.visible)return;
   let count=0;
   for(const [index,p] of [s,...s.cars].entries()){
     const speed=p.v??p.speed;
     const ahead=((p.d-s.d+1080)%720)-360;
     if(speed<2||Math.abs(ahead)>42)continue;
     const kick=Math.min(1,Math.abs(p.dx)*.062+(p.slip?.58:0));
     const n=index?6:16;
     for(let i=0;i<n;i++){
       const a=(s.age*4.1+i*.38197+index*.17)%1,side=i%2?1:-1;
       const t=a*.204;
       const offset=side*(.8+a*(.52+.45*kick))-(p.dx*.83)*t;
       const v=road(p.d-(p.kart?.94:1.28)-speed*t*.82,p.x+offset);
       const size=(.055+.064*kick)*(1-a*a)*Math.min(1,speed*.08);
       tmp.position.set(v.x,v.y+.067+a*(1-a)*(.83+2.55*kick),v.z);
       tmp.rotation.set(a*4,v.yaw+i,a*8);
       tmp.scale.set(size*1.35,size,size*(2.15+.52*kick));tmp.updateMatrix();
       wake.setMatrixAt(count++,tmp.matrix);
     }
   }
   wake.count=count;wake.instanceMatrix.needsUpdate=true;
 };
}
