// Road signs cut from a single outline: a mitred arrow and a rounded plate.
export function signs(T){
 const cut=(points,depth)=>{const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));return new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}).translate(0,0,-depth/2)};
 // Points to -x. Both arms share the same corner, so the tip never splits.
 const arrow=cut([[-.5,0],[.12,-.5],[.5,-.5],[-.12,0],[.5,.5],[.12,.5]],1);
 const r=.13,h=.5-r,round=[];
 for(const [x,y,a] of [[h,h,0],[-h,h,1],[-h,-h,2],[h,-h,3]])for(let j=0;j<=5;j++){const q=(a+j/5)*Math.PI/2;round.push([x+r*Math.cos(q),y+r*Math.sin(q)])}
 return {arrow,plate:cut(round,1)};
}
