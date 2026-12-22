// The circuit is dressed for close-ups, and most of it is far away. Each batch
// keeps two builds of its shape and shows the light one past `reach` metres.
// Same silhouette, same normals, a fraction of the work on a phone.
export function detail(){
 const list=[];
 return {
  add(mesh,near,far,reach,shade=70){list.push({mesh,near,far,reach,shade,cast:mesh.castShadow})},
  update(eye){for(const {mesh,near,far,reach,shade,cast} of list){
   const {center,radius}=mesh.boundingSphere,gap=center.distanceTo(eye)-radius;
   mesh.geometry=gap>reach?far:near;mesh.castShadow=cast&&gap<shade;
  }}
 };
}
