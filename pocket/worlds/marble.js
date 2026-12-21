// Local board coordinates, 60 Hz. x right, z towards the player.
// The ball follows the plane normal, with a damped bounce on bumpers and rails.
export function board(seed){
  const flip=seed%2?1:-1;
  return {x:-3.24,z:1.41*flip,rx:0,rz:0,vx:0,vz:0,goal:{x:3.26,z:-1.45*flip},
    pegs:[{x:-1.86,z:.5*flip,r:.38},{x:.13,z:-.64*flip,r:.43},{x:1.56,z:1.15*flip,r:.37}],
    done:false,pulse:0,hits:0};
}
export function roll(p,u){
  if(p.done){p.rx*=.9;p.rz*=.9;return ++p.pulse>=48}
  p.rx+=(u.y*.1-p.rx)*.16;p.rz+=(-u.x*.1-p.rz)*.16;
  const drag=u.a?.79:.975;
  p.vx=(p.vx-2.05*Math.sin(p.rz))*drag;p.vz=(p.vz-2.05*Math.sin(p.rx))*drag;
  p.x+=p.vx/60;p.z+=p.vz/60;
  for(const peg of p.pegs){
    const dx=p.x-peg.x,dz=p.z-peg.z,d=Math.hypot(dx,dz),r=peg.r+.22;
    if(d>=r)continue;
    const nx=d?dx/d:1,nz=d?dz/d:0,dot=p.vx*nx+p.vz*nz;
    p.x=peg.x+r*nx;p.z=peg.z+r*nz;
    if(dot<0){if(dot<-.75)p.hits++;p.vx-=1.52*dot*nx;p.vz-=1.52*dot*nz}
  }
  for(const [k,max] of [['x',3.76],['z',2.03]])if(Math.abs(p[k])>max){
    p[k]=Math.sign(p[k])*max;if(Math.abs(p['v'+k])>.8)p.hits++;p['v'+k]*=-.45;
  }
  if(Math.hypot(p.x-p.goal.x,p.z-p.goal.z)<.43){
    p.done=true;p.x=p.goal.x;p.z=p.goal.z;p.vx=p.vz=0;
  }
  return false;
}
export function steer(p){
  const sign=Math.sign(p.goal.z),atRail=p.z*sign>1.47;
  const axis=(dist,v)=>Math.abs(dist-v*.21)<.09?0:Math.sign(dist-v*.21);
  const x=p.x< -2.6&&!atRail?-3.24:p.goal.x;
  return {x:axis(x-p.x,p.vx),y:-axis(1.69*sign-p.z,p.vz),a:false,b:false};
}
