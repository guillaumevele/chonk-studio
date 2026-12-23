// The sky is computed per pixel: no faceted dome, no polygon in a cloud, and
// hardly a triangle spent on any of it.
const {PI}=Math;
export function heaven(T,scene,{sky,mist,night}){
 const dome=new T.Mesh(new T.SphereGeometry(290,24,14),new T.MeshBasicMaterial({side:T.BackSide,fog:false,dithering:true}));
 dome.material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{high:{value:new T.Color(sky)},low:{value:new T.Color(mist)},warm:{value:new T.Color(0xffebad)},deep:{value:new T.Color(0x0d102e)}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSky;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSky=position;');
  // A warm band on the sunward side turns with the world, not the camera.
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSky;uniform vec3 high,low,warm,deep;').replace('#include <color_fragment>',`vec3 w=normalize(vSky);float lift=clamp(w.y*1.75,0.,1.);vec3 tone=mix(low,high,lift*(2.-lift));
${night?'tone=mix(tone,deep,clamp(w.y-.3,0.,1.));':'tone=mix(tone,warm,.92*pow(clamp(w.z*.81-w.x*.58+w.y*.18,0.,1.),12.));'}
diffuseColor.rgb*=tone;`);
 };
 scene.add(dome);return dome;
}
// Clouds: one card each, facing the lens. The heaps are drawn and lit in the shader.
export function clouds(T,scene,list,{lit=0xfffcf6,shade=0xc6cfec}={}){
 const n=list.length,quad=new T.PlaneGeometry(2,2),geo=new T.InstancedBufferGeometry();
 geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);geo.instanceCount=n;
 geo.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(([x,y,z])=>[x,y,z])),3));
 geo.setAttribute('look',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(([,,,w,h,seed])=>[w/2,h/2,seed])),3));
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),lit:{value:new T.Color(lit)},shade:{value:new T.Color(shade)},tone:{value:new T.Color(0xffffff)}},
  vertexShader:`#include <fog_pars_vertex>
attribute vec3 at,look;varying vec2 v;flat varying vec2 k;varying float near;
void main(){k=vec2(look.x/look.y,look.z);v=vec2(position.x*k.x,position.y);vec4 mvPosition=viewMatrix*vec4(at,1.);near=smoothstep(14.,40.,-mvPosition.z);mvPosition.xy+=position.xy*look.xy;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader:`#include <common>
#include <fog_pars_fragment>
uniform vec3 lit,shade,tone;varying vec2 v;flat varying vec2 k;varying float near;
// k stays flat: interpolated, its last bit would redraw the heaps on every frame.
float dice(float n){return fract(sin(n*91.7+k.y*47.3)*43758.55);}
void main(){
 vec2 q=v+.035*vec2(sin(v.y*8.+k.y),sin(v.x*7.+k.y*2.))+.014*vec2(sin(v.y*21.),cos(v.x*19.));
 // The base is nearly flat, the top is heaped.
 q.y=q.y<-.5?-.5+(q.y+.5)*1.9:q.y;
 float body=0.,sum=0.;vec2 lean=vec2(0.);
 for(int i=0;i<9;i++){float f=float(i),t=(f+.5)/4.5-1.,r=mix(.33,.58,1.-t*t)*(.76+.5*dice(f));if(i%2==1)r*=.8;
  vec2 c=vec2(t*(k.x-.52)+.1*(dice(f+9.)-.5),-.5+r*(.62+.32*dice(f+20.))),d=q-c;float h=1.-dot(d,d)/(r*r);
  body=max(body,h);float w=exp(6.*h);lean+=w*d/r;sum+=w;}
 float alpha=smoothstep(0.,.3,body)*near;if(alpha<.01)discard;
 lean/=sum;vec3 n=vec3(lean,sqrt(max(.05,1.-dot(lean,lean))));
 float light=dot(n,normalize(vec3(-.42,.8,.42)))*.62+.2+.34*smoothstep(-.6,.5,q.y);
 gl_FragColor=vec4(mix(shade,lit,smoothstep(.02,.72,light))*tone,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`}));
 mesh.frustumCulled=false;mesh.renderOrder=-1;scene.add(mesh);return mesh;
}
// Stars are points with a bright heart, not balls.
export function starlight(T,scene,list){
 const S=32,px=new Uint8Array(S*S*4);
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){const r=Math.hypot(i-15.5,j-15.5)/15.5,v=Math.max(0,1-r);px.set([255,255,255,255*Math.min(1,v**3*.7+Math.max(0,1-r*2.6))],(j*S+i)*4)}
 const map=new T.DataTexture(px,S,S);map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(list.flat(),3));
 geo.setAttribute('color',new T.Float32BufferAttribute(list.flatMap((_,i)=>{const k=.45+.55*Math.abs(Math.sin(i*7.3)),h=Math.sin(i*3.1);return [k*(h>.4?1:.86),k*.9,k*(h>.4?.86:1)]}),3));
 const stars=new T.Points(geo,new T.PointsMaterial({map,size:.95,vertexColors:true,transparent:true,depthWrite:false,fog:false}));stars.renderOrder=-2;stars.frustumCulled=false;scene.add(stars);return stars;
}
