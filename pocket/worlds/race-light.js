// One sun for the whole circuit. It follows the camera, so a single shadow map
// stays sharp enough for a petal and still reaches the far side of the road.
export function raceLight(T,scene,{ice,night,grounds}){
 const key=scene.children.filter(n=>n.isDirectionalLight).sort((a,b)=>b.intensity-a.intensity)[0];
 if(!key)return()=>{}; // A headless check may mount the circuit without a sun.
 const small=!!globalThis.matchMedia?.('(pointer:coarse)').matches,size=small?1024:2048,half=46,reach=90;
 // Less fill, more sun: the lit side and the shaded side must read apart.
 if(!night)for(const l of scene.children)if(l.isHemisphereLight)l.intensity*=ice?.86:.8;
 key.intensity*=night?1:1.24;
 key.castShadow=true;key.shadow.mapSize.set(size,size);
 Object.assign(key.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:1,far:reach*2});
 key.shadow.camera.updateProjectionMatrix();
 key.shadow.bias=-.0007;key.shadow.normalBias=small?.09:.05;key.shadow.radius=small?1.4:2.2;
 scene.add(key.target);
 // The painted ground is unlit: lay the sun's shadow over it as its own film.
 const film=new T.ShadowMaterial({color:ice?0x2b4f86:night?0x05061a:0x2a1d52,opacity:ice?.42:night?.38:.5,
   side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(const geo of grounds){
   const n=geo.attributes.position.count,up=new Float32Array(n*3);
   for(let i=0;i<n;i++)up[i*3+1]=1;
   geo.setAttribute('normal',new T.BufferAttribute(up,3));
   const veil=new T.Mesh(geo,film);veil.receiveShadow=true;veil.renderOrder=1;scene.add(veil);
 }
 const day=new T.Vector3(-9,8,3).normalize(),studio=new T.Vector3(4,6,-5).normalize();
 const dir=new T.Vector3(),focus=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),y=new T.Vector3(0,1,0),texel=half*2/size;
 return function sun(car,portrait,ahead){
   dir.copy(portrait?studio:day);if(portrait)dir.applyQuaternion(car.quaternion);
   focus.set(0,0,portrait?0:-ahead).applyQuaternion(car.quaternion).add(car.position);
   // Move by whole texels, otherwise every edge shimmers as the kart advances.
   right.crossVectors(y,dir).normalize();up.crossVectors(dir,right);
   const a=focus.dot(right),b=focus.dot(up);
   focus.addScaledVector(right,Math.round(a/texel)*texel-a).addScaledVector(up,Math.round(b/texel)*texel-b);
   key.target.position.copy(focus);key.position.copy(focus).addScaledVector(dir,reach);
 };
}
// Cooler and darker where a shape meets the ground, warmer towards the sky.
export function grounded(T,geo,low=[.62,.64,.78],high=[1.07,1.04,.97]){
 geo.computeBoundingBox();
 const {min,max}=geo.boundingBox,p=geo.attributes.position,c=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
   const t=Math.sqrt((p.getY(i)-min.y)/(max.y-min.y||1));
   for(let k=0;k<3;k++)c[i*3+k]=low[k]+(high[k]-low[k])*t;
 }
 geo.setAttribute('color',new T.BufferAttribute(c,3));
 return geo;
}
// Everything solid throws a shadow; glass, glow and decals do not.
export const solid=root=>root.traverse(n=>{
 if(!n.isMesh)return;
 const m=n.material;if(Array.isArray(m)||m.isMeshBasicMaterial||m.transparent)return;
 n.castShadow=n.receiveShadow=true;
});
