// Shared 184 × 112 mm artwork. The live controls sit above the printed surface.
export const editions=[]
function shell(id,fr,en,base,accent,b,ink,paint){
 const tone='#'+base,stripe='#'+accent,glint='#'+b
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="1840" height="1120" viewBox="0 0 184 112"><rect width="184" height="112" fill="'+tone+'"/>'
 function patch(d,c){s+='<path d="'+d+'" fill="#'+c+'"/>'}
 function dot(x,y,r,c){s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#'+c+'"/>'}
 function line(d,w,c){s+='<path d="'+d+'" stroke-width="'+w+'" stroke="#'+c+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'}
 function star(x,y,r,c){patch('M'+x+' '+(y-r)+'l'+[r*.23,r*.77,r*.77,r*.23,-r*.77,r*.23,-r*.23,r*.77,-r*.23,-r*.77,-r*.77,-r*.23,r*.77,-r*.23].join(' ')+'Z',c)}
 paint(patch,dot,line,star)
 for(const x of [11,173])for(const y of [16,96]){
  dot(x,y,3,'151920');dot(x,y-.2,2.4,'364047');dot(x,y,.94,'11171d')
 }
 line('M24 6h5',3.3,'171d23')
 patch('M86 111v-2h2v-2h2v-2h4v2h2v2h2v2Z',accent)
 editions.push({id,fr,en,tone,stripe,glint,svg:s+'</svg>'})
}
shell('race','Rallye','Rally','f6e8cd','ff6434','163147','192f40',(p,d,l)=>{
 p('M50 0H69L36 112H17Z','ff5626');p('M72 0H75L42 112H39Z','233647')
 for(let i=0;i<8;i++)for(let j=0;j<2;j++)if((i+j)%2===0)p('M'+(118+i*4)+' '+(97+j*4)+'h4v4h-4z','213047')
 l('M99 103h14m-7-4h7',1.25,'fa5329')
})
shell('swim','Marée','Tide','78d9cc','ffe78b','114c5b','143541',(p,d,l)=>{
 d(126,10,7,'fff0bc')
 for(let j=0;j<6;j++){
  let a='M-5 '+(92+j*4)
  for(let k=0;k<11;k++)a+='q5 -4 10 0t10 0'
  p(a+'V128H-5Z',['4cbcb8','269da6','268392','116377','145c70','004a5d'][j])
  if(j===2)l(a,.65,'fff2d6')
 }
 for(let i=0;i<3;i++){let x=i*7+8;l('M'+x+' '+(32-i*2)+'q1 -2 3 0q1 -2 3 0',.85,'164959')}
 for(let j=0;j<3;j++)l('M157 '+(24+4*j)+'q3 -2 6 0t6 0t6 0',.72,'f3f5d6')
})
shell('pulse','Orbite','Orbit','272343','ffbd64','fa856c','211a32',(p,d,l,s)=>{
 for(let i=0;i<4;i++)l('M-7 '+(73+4*i)+'C50 '+(128+4*i)+' 107 '+(65+4*i)+' 192 '+(120+4*i),3.7,['6656b4','ba76be','f7747c','ffc282'][i])
 d(136,9,6.6,'ff9677'); l('M124 15q1 2 14 -4t9 -7',1.2,'ffedc5')
 for(const [x,y,r] of [[11,32,3],[24,22,1],[9,74,1.3],[151,6,1],[120,6,2],[165,26,2],[175,88,2],[89,10,1.4],[81,6,1],[69,103,2],[130,107,1]])s(x,y,r,'fff0c7')
})
shell('watch','Signal','Signal','eab34e','f4efce','c64335','202632',(p,d,l,s)=>{
 p('M0 75L45 112H0ZM184 38L128 0H184Z','d44232')
 l('M-2 68L54 114M123 -1L184 44',1.6,'f8ebc1')
 for(let i=0;i<6;i++)l('M'+(107+i*6)+' 98l-6 7',2.55,'283041')
 l('M62 7h34M62 10h15',1.2,'2d3944')
 d(17,26,6.4,'252d37');p('M18 20l-5 7h3l-1 5 6-7h-4z','ffe5ae')
})
shell('village','Forêt','Forest','34584f','ffd779','f3e7c7','163131',(p,d,l,s)=>{
 d(59,10,7,'ffcb63')
 for(let i=0;i<3;i++){let a='M-2 '+(80+i*8)+'Q24 '+(102+i*8)+' 54 '+(95+i*7)+'T116 '+(94+i*4)+'T192 '+(79+i*9)+'V132H-2Z';p(a,['b1c56f','76a262','1c443f'][i])}
 for(let i=0;i<8;i++){let x=104+i*7,y=97+1.6*Math.sin(i);p('M'+x+' '+y+'l-6 11h12z','163e36')}
 for(let x of [8,15,22])l('M'+x+' 27l1 -3l3 -1l-1 3Z',1.25,'ffdc8a')
})
shell('soar','Voltige','Flight','bc3936','ffda83','f1e7c8','283446',(p,d,l)=>{
 p('M0 79L80 112H0ZM184 33L104 0H184Z','ffeebf')
 for(let j=0;j<3;j++)l('M-2 '+(76-3*j)+'L'+(87+15*j)+' 113M186 '+(36+3*j)+'L'+(97-15*j)+' -1',1.1,'ffde95')
 for(let j=0;j<3;j++)l('M'+(136-j*7)+' 98l4 4l-4 4',1.6,'fce9bd')
})
