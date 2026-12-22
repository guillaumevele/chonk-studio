// Interior faces in metres. Drawing, hitscan and traversal use the same piers.
const width=.5, quay=9.5, facade=-quay-width, back=-16, hall=4, opening=2;
const rect=(x0,x1,z0,z1)=>({x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0});
export const walls=[
  rect(back-width,back,-hall-width,hall+width),
  rect(back,facade,-hall-width,-hall),
  rect(back,facade,hall,hall+width),
  rect(facade,-quay,-quay,-opening),
  rect(facade,-quay,opening,quay)
];

// A ray grazing a jamb is blocked. Parallel rays need no division by zero.
export function visible(from,to){
  const dx=to.x-from.x,dz=to.z-from.z;
  for(const {x,z,w,d} of walls){
    const u=x-from.x,v=z-from.z;
    if((!dx&&Math.abs(u)>w/2)||(!dz&&Math.abs(v)>d/2))continue;
    const enterX=dx?(u-Math.sign(dx)*w/2)/dx:0;
    const leaveX=dx?(u+Math.sign(dx)*w/2)/dx:1;
    const enterZ=dz?(v-Math.sign(dz)*d/2)/dz:0;
    const leaveZ=dz?(v+Math.sign(dz)*d/2)/dz:1;
    if(Math.max(0,enterX,enterZ)<=Math.min(1,leaveX,leaveZ)+1e-12)return false;
  }
  return true;
}

// Three convex strips with a half-metre body clearance. Sweep through each
// portal in order, even when a whole room is crossed in a single step.
const radius=.5,left=facade-radius,right=-quay+radius,door=opening-radius;
const edges=[back+radius,left,right,quay-radius],limits=[hall-radius,door,quay-radius];
const clamp=(z,r)=>Math.max(-r,Math.min(r,z));
export function travel(from,dx,dz){
  let {x,z}=from;
  const dir=Math.sign(dx);
  let zone=x<=left?0:x>=right?2:1,remaining=1;
  while(dir&&remaining>0){
    const edge=edges[zone+(dir>0?1:0)],part=Math.max(0,(edge-x)/dx);
    if(part>=remaining){
      x=Math.max(edges[zone],Math.min(edges[zone+1],x+dx*remaining));
      break;
    }
    x=edge;
    z=clamp(z+dz*part,limits[zone]);
    remaining-=part;
    if(zone+dir<0||zone+dir>2||Math.abs(z)>limits[zone+dir])break;
    zone+=dir;
  }
  return {x,z:clamp(z+dz*remaining,limits[zone])};
}

// When a straight approach clips a jamb, line up on the near side first.
// Aim inside the doorway so a fixed step can overshoot the waypoint safely.
export function guide(from,to){
  if((from.x<=left&&to.x<=left)||(from.x>=right&&to.x>=right)||from.x===to.x)return to;
  const dx=to.x-from.x;
  const entry=dx>0?left:right,exit=dx>0?right:left;
  const t=(entry-from.x)/dx,u=(exit-from.x)/dx;
  const blocked=f=>Math.abs(from.z+f*(to.z-from.z))>door;
  if(t>=0&&blocked(t))return {x:entry,z:0};
  if(u<=1&&blocked(u)){
    if(t>=0&&Math.abs(from.z*(1-t/u))>door)return {x:entry,z:0};
    return {x:exit,z:0};
  }
  return to;
}
