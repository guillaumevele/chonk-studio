// Fixed 60 Hz. The loop stays on its own side of the next gate, including
// the run-in and recovery. No change to a recorded flight without a loop input.
export const arcTicks=144,lead=24,total=2*lead+arcTicks;
const clamp=t=>Math.max(0,Math.min(1,t));
export function available(s){
  if(s.status!=='playing'||s.stage||s.retry||s.loop||s.used===s.index)return false;
  const from=s.index?s.gates[s.index-1][0]:0;
  return s.d-from>=40&&s.gates[s.index][0]-s.d>=65;
}
// The straight trip and the acrobatic trip both have to be playable.
export function testFlight(c,s,alternate,input){
  if(c.id==='soar'&&alternate&&available(s))input.loop=true;
  return input;
}
export function trace(loop,tick){
  const u=clamp((tick-lead)/arcTicks);
  const a=2*Math.PI*u;
  // Ease off at the crown. Match the tangent speed on both straight segments.
  const pitch=a+.13*Math.sin(a),r=10;
  const rate=2*Math.PI*1.13*r/arcTicks;
  return {pitch,y:loop.y+r*(1-Math.cos(pitch)),
    d:loop.d+rate*(Math.min(tick,lead)+Math.max(0,tick-lead-arcTicks))+r*Math.sin(pitch)};
}
export function manoeuvre(s,u,signal){
  if(u.loop&&available(s)){
    s.loop={tick:0,y:s.y,d:s.d,vx:s.vx,vy:s.vy,roll:s.roll};
    s.used=s.index;
    signal(s,392);
  }
  if(!s.loop)return false;
  const l=s.loop,n=++l.tick,weight=Math.max(0,1-n/lead);
  const {pitch,y,d}=trace(l,n);
  s.d=d;s.y=y;s.roll=l.roll*weight;s.vx=l.vx*weight;s.vy=l.vy*weight;
  s.pitch=pitch;
  if(n===lead+36)signal(s,494);
  if(n===lead+72)signal(s,587);
  if(n===lead+108)signal(s,740);
  if(n===total){
    s.loops++;s.loop=null;s.pitch=0;
    s.note='Looping réussi · +300 pts';s.life=55;
    signal(s,784,988);
  }
  return true;
}
