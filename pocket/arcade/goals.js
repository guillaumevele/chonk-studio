// Progress belongs to one run. A shot may satisfy two goals at once.
const goals={
  fox:[o=>o.passed>=1,o=>o.perfect>=1,o=>o.passed>=7&&o.perfect>=3],
  ray:[o=>o.passed>=1,o=>o.streak>=2,o=>o.passed>=6&&o.score>=300],
  bank:[o=>o.score>=10,o=>o.crowns>=1,o=>o.crowns>=2&&o.score>=600],
  claw:[o=>o.score>0,o=>o.stage>=2,o=>o.bonuses>0&&o.stage>=3]
};
export function earned(id,progress,state){
  const checks=goals[id];
  while(progress<checks.length&&checks[progress](state))progress++;
  return progress;
}
