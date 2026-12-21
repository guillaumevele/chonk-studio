export function cast(c,medal){
  return [c,c.saga.rival,...c.saga.friends].map(({kind,color},i)=>
    ({kind,color,medal:i===0?medal:null,stage:i<2?2:0}));
}
