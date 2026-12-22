// The same distance axis drives the road, drivers, projectiles and steering.
export const lap=720;
export const circuitNames=['Corniche des agrumes','Col des sapins','Baie des néons'];
const {cos,sin,PI,hypot,atan2}=Math;
const cache=new Map(), samples=lap*2;
function bake(seed,course){
 const phase=((seed*0.6180339887498949)%1)*2*PI;
 function point(t){
   if(course===2){
     const x=108*cos(t)+18*cos(2*t+.45)+2*sin(5*t+phase);
     const z=-113*sin(t)+14*sin(3*t-.24)+3*cos(4*t+phase);
     return [x,z,13+7*cos(2*t-.6)-2*cos(3*t+phase)];
   }
   if(course===3){
     return [145*cos(t)+4*cos(3*t+phase),-76*sin(t)-10*sin(3*t+.45)+3*cos(4*t+phase),5+1.6*sin(3*t)+sin(4*t+phase)];
   }
   const r=114+14*sin(3*t+phase)+6*cos(5*t-phase);
   return [r*cos(t),-r*sin(t),6+3*sin(2*t+phase)+2*cos(3*t)];
 }
 const nodes=[],lengths=[0],count=samples*2;
 for(let i=0;i<=count;i++){
   const p=point(2*PI*i/count);nodes.push(p);
   if(i)lengths[i]=lengths[i-1]+hypot(p[0]-nodes[i-1][0],p[1]-nodes[i-1][1]);
 }
 const road=[],k=lap/lengths[count];
 let j=0;
 for(let i=0;i<samples;i++){
   const d=i*lap/(samples*k);
   while(lengths[j+1]<d)j++;
   const a=nodes[j],b=nodes[j+1],f=(d-lengths[j])/(lengths[j+1]-lengths[j]);
   road.push({x:k*(a[0]+(b[0]-a[0])*f),z:k*(a[1]+(b[1]-a[1])*f),y:a[2]+(b[2]-a[2])*f});
 }
 for(const [i,p] of road.entries()){
   const a=road[(i+samples-1)%samples],b=road[(i+1)%samples];
   p.yaw=atan2(a.x-b.x,a.z-b.z);
 }
 for(const [i,p] of road.entries()){
   const r=road[(i+1)%samples].yaw-p.yaw;
   p.delta=atan2(sin(r),cos(r));
 }
 for(const [i,p] of road.entries())p.curve=p.delta+road[(i+samples-1)%samples].delta;
 return road;
}
export function track(d,seed,course=1){
 const key=seed+':'+course;
 let road=cache.get(key);
 if(!road){
   if(cache.size>=8)cache.delete(cache.keys().next().value);
   cache.set(key,road=bake(seed,course));
 }
 const u=((d%lap+lap)%lap)*2,i=Math.floor(u),f=u-i,a=road[i],b=road[(i+1)%samples];
 return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:a.y+(b.y-a.y)*f,yaw:a.yaw+a.delta*f,curve:a.curve+(b.curve-a.curve)*f};
}
