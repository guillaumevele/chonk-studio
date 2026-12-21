// Same clock as the input log. Reopening the game restores the weather and the village.
const clamp=t=>Math.max(0,Math.min(1,t));
function elapsed(t,c){
  if(c.stop.weather==='clear')return -20;
  const period=38+c.seed%13;
  return (t%period)-(9+c.seed%6);
}
export function weather(t,c){
  const u=elapsed(t,c),x=clamp(Math.min(u,12-u)/1.9);
  return x*x*(3-2*x);
}
export function resident(t,c,i){
  const u=elapsed(t,c),lag=((c.seed+3*i)%7)*.23;
  const returning=u<12;
  const outside=returning?1-clamp((u-.35-lag)/1.24):clamp((u-12.18-1.42+lag)/1.78);
  const door=returning?clamp((u-.56-lag)/.42)*clamp((2.02+lag-u)/.43):clamp((u-13.11+lag)/.49)*clamp((14.98-lag-u)/.72);
  return {door,outside,walking:outside>0&&outside<1,returning:outside<1&&returning};
}
