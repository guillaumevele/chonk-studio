// Indexed clusters are drawn directly on the 320 × 200 battle grid.
// A trail is a moving crest with gaps and curls, never a stretched still.
const sun=['#993444','#d63729','#f86820','#ffab36','#ffe26d','#fffdd6'];
const sea=['#184278','#165dae','#1799c7','#47dde1','#affffc','#faffee'];
const {round,floor,sin,cos,abs,max,min,PI}=Math;
const sat=x=>max(0,min(1,x));
export function ink(g){
  function dot(x,y,c,size=1){
    g.fillStyle=c;g.fillRect(round(x),round(y),size,size);
  }
  function gem(x,y,r,p){
    if(r<.6)return;
    for(let i=-r;i<=r;i++){
      const n=1+floor(Math.pow(1-abs(i/r),3)*r*.54);
      for(let j=0;j<n;j++){
        const color=p[j===n-1?3:5];
        dot(x+j,y+i,color);dot(x-j,y+i,color);
        dot(x+i,y+j,color);dot(x+i,y-j,color);
      }
    }
    dot(x,y,p[5]);dot(x-1,y,p[5]);dot(x,y-1,p[5]);
  }
  function line(a,b,c,r=1){
    const dx=b[0]-a[0],dy=b[1]-a[1],n=max(1,abs(dx),abs(dy));
    for(let i=0;i<=n;i++)dot(a[0]+dx*i/n,a[1]+dy*i/n,c,r);
  }
  // Two uneven streams turn into separate embers. Their motion uses the
  // simulation clock, including for a hit captured between two rendered frames.
  function stream(from,to,y,curve,amp,age,f,p,dir,flight=false){
    let prev;
    for(let a=0;a<to-from;a++){
      const u=a/(to-from),v=1-u,x=from+a;
      const swell=sin(PI*u);
      const z=dir*(u*9+age*34)+age*6;
      const h=y+curve(u)+amp*swell*(sin(z)+.25*sin(z*2.7+.3));
      const size=f*(.36+3.1*u+1.25*sin(PI*u)+.62*cos(a*.74-z));
      const r=round(size*(flight?.64:1));
      if(prev&&r>0)line(prev,[x,h],p[2]);
      prev=[x,h];
      if(r<=0||v>.76&&cos(z*2.1)<-.48)continue;
      for(let k=-r;k<=r;k++){
        const edge=abs(k)/r;
        const hot=.27*cos(.45*a-z)+.48*u+1-edge;
        const index=hot>1.31?5:hot>1.05?4:hot>.68?3:hot>.35?2:hot>.16?1:0;
        dot(x,h+k,p[index]);
      }
      if(a%6===0&&v>.14){
        const off=r+1+floor(abs(sin(z*2.3))*5);
        dot(x,h+dir*off,p[2+(a%5>1?1:0)]);
        if(a%12===0)dot(x-1,h+dir*off,p[4]);
      }
    }
  }
  function flare(x,y,s,age){
    // Silhouette of a diving firebird, formed by its beak, shoulders and
    // articulated flight feathers, each with a lit leading edge.
    for(const dir of [-1,1]){
      const flap=sin(age*33+dir*.2);
      for(let feather=0;feather<4;feather++){
        const len=(29-3*feather)*s,span=(16-2*feather+5*flap)*s;
        for(let i=0;i<len;i++){
          const u=i/len,dx=-i-2-feather;
          const dy=dir*((1.5+feather)*s+span*(.62*sin(PI*u)+u*.82)-feather*1.4*u);
          const r=round((1-u)*3.3*s);
          for(let j=-r;j<=r;j++)dot(x+dx,y+dy+j,sun[j*dir===r?5:j*dir>0?4:feather===0?2:3]);
        }
      }
    }
    for(let i=-23;i<=7;i++){
      const r=round(s*max(0,5-abs(i+4)*(i<-4?.29:.46)));
      for(let j=-r;j<=r;j++)dot(x+i*s,y+j,sun[abs(j)===r?3:abs(j)===r-1?4:5]);
    }
    if(s>.5){dot(x-4,y-2,sun[1]);dot(x-3,y-2,sun[1])}
  }
  return {
    fire(from,to,y,t,energy){
      const f=energy;
      g.globalAlpha=sat(1.7*f);
      for(const d of [-1,1]){
        const curve=u=>d*8*sin(u*PI)*f;
        stream(from,to,y,curve,5*f,t,f,sun,d);
      }
      if(f>.1)flare(to,y,f,t);
      for(let i=0;i<19;i++){
        const q=(i*.382+t*2.1)%1;
        const x=to-q*(to-from),h=y+sin(i*7.7+t*16)*(10+q*12);
        if(i%6===0)gem(x,h,round(f*3),sun);
        else dot(x,h,sun[i%3+2],i%4?1:2);
      }
      g.globalAlpha=1;
    },
    wake(from,to,aspect,t,fade){
      g.globalAlpha=sat(1.6*fade);
      for(const d of [-1,1]){
        stream(from,from+(to-from)*aspect,89,u=>-34*sin(PI*u*aspect)+d*4,5,t,fade,sea,d,true);
      }
      g.globalAlpha=1;
    },
    ripple(x,y,t){
      if(t<=0||t>=1)return;
      const v=1-(1-t)**3;
      g.globalAlpha=sat(1.45*(1-t));
      for(const d of [-1,1]){
        for(let i=0;i<64;i++){
          const a=(i/64)*1.47+.17*t,h=28+13*v+sin(i*.28+t*7)*2;
          const r=round((1-t)*sin(PI*i/64)*4.5);
          for(let j=-r;j<=r;j++){
            const l=v*h+j;
            dot(x+cos(a)*l,y+d*sin(a)*l,sea[j===r?5:j===r-1?4:j<0?2:3]);
          }
          if(i%5===0)dot(x+cos(a)*(v*h+6),y+d*sin(a)*(v*h+6),sea[4],2);
        }
      }
      g.globalAlpha=1;
    }
  };
}
