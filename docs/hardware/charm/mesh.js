/* Chonk Studio. Units are mm. A single shared lattice gives the plinth,
   hanging eye and raised tiles matching edges on every boundary. */
const ChonkMesh = (()=>{
  const ready=grid=>{
    if(!Array.isArray(grid)||grid.length!==4||!grid.every(r=>typeof r==='string'&&/^[.x]{5}$/.test(r))||grid[0][2]!=='x')return false
    const seen=new Set(),pending=[[0,2]]
    for(const [row,col] of pending){
      if(grid[row]?.[col]!=='x'||seen.has(5*row+col))continue
      seen.add(5*row+col)
      pending.push([row+1,col],[row-1,col],[row,col-1],[row,col+1])
    }
    return seen.size===grid.join('').split('x').length-1
  }
  function model(grid){
    if(!ready(grid))throw Error('Attach every pixel to the centre by a shared edge.')
    // Eye 10 x 10, square through-hole 4 x 4, minimum wall 3.
    const areas=[[-5,21,5,24,3],[-5,28,5,31,3],[-5,24,-2,28,3],[2,24,5,28,3],[-3,18,3,22,3]]
    for(let i=0;i<4;i++)for(let j=0;j<5;j++)if(grid[i][j]==='x'){
      const x=(j-2)*5,y=17.5-i*5
      areas.push([x-3,y-3,x+3,y+3,3],[x-2,y-2,x+2,y+2,4])
    }
    const axis=k=>[...new Set(areas.flatMap(a=>[a[k],a[k+2]]))].sort((a,b)=>a-b)
    const X=axis(0),Y=axis(1),Z=[0,3,4],columns=[]
    for(let i=0;i<X.length-1;i++){
      columns[i]=[]
      for(let j=0;j<Y.length-1;j++){
        const x=(X[i]+X[i+1])/2,y=(Y[j]+Y[j+1])/2
        columns[i][j]=Math.max(0,...areas.filter(a=>x>a[0]&&y>a[1]&&x<a[2]&&y<a[3]).map(a=>a[4]))
      }
    }
    const faces=[]
    for(let i=0;i<X.length-1;i++)for(let j=0;j<Y.length-1;j++)for(let z=0;z<2;z++){
      const x=X[i],y=Y[j],u=X[i+1],v=Y[j+1],a=Z[z],b=Z[z+1]
      if(columns[i][j]<b)continue
      const add=(normal,...pts)=>faces.push({normal,pts,ink:z===1?Math.max(0,Math.min(3,Math.floor((20-(y+v)/2)/5))):-1})
      if(!z)add([0,0,-1],[x,y,a],[x,v,a],[u,v,a],[u,y,a])
      if(columns[i][j]===b)add([0,0,1],[x,y,b],[u,y,b],[u,v,b],[x,v,b])
      if((columns[i-1]?.[j]||0)<b)add([-1,0,0],[x,y,a],[x,y,b],[x,v,b],[x,v,a])
      if((columns[i+1]?.[j]||0)<b)add([1,0,0],[u,y,a],[u,v,a],[u,v,b],[u,y,b])
      if((columns[i][j-1]||0)<b)add([0,-1,0],[x,y,a],[u,y,a],[u,y,b],[x,y,b])
      if((columns[i][j+1]||0)<b)add([0,1,0],[x,v,a],[x,v,b],[u,v,b],[u,v,a])
    }
    return {faces,width:X.at(-1)-X[0],height:Y.at(-1)-Y[0],centre:[(X.at(-1)+X[0])/2,(Y.at(-1)+Y[0])/2,2]}
  }
  function stl({faces}){
    let out='solid Chonk\n'
    for(const {normal,pts:p} of faces)for(const indices of [[0,1,2],[0,2,3]]){
      out+='facet normal '+normal.join(' ')+'\n outer loop\n'
      for(const i of indices)out+='  vertex '+p[i].join(' ')+'\n'
      out+=' endloop\nendfacet\n'
    }
    return out+'endsolid Chonk\n'
  }
  return {ready,model,stl}
})()
if(typeof module!=='undefined')module.exports=ChonkMesh
