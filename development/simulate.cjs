const {A,date,entry,fixture,workout,read,logs}=require('./fixtures.cjs');
const duration=157;
const profiles={
  Casual:'SS',Regular:'SSS',Dedicated:'SSSS',Hybrid:'SSSSCM',Consistent:'SSSSSC',
  Irregular:'SSSS',Return:'SSSS',Protected:'SSSS',Stress:'SSSSSSS'
};
function simulate(name,pattern,projection=0){
  const days=Array.from(pattern,(_,j)=>Math.floor(j*7/pattern.length));
  const s=fixture(days);
  if(name==='Protected')s.progressionFacts.push(entry('pause',560,{end:date(643),reason:'Temporary break'}));
  for(let i=0;i<duration*7;i++){
    const week=Math.floor(i/7),wd=i%7,k=days.indexOf(wd),kind=pattern[k];
    if(['Return','Protected'].includes(name)&&week>=80&&week<92)continue;
    if(name==='Irregular'&&week%5>=3)continue;
    if(name!=='Casual'||k>=0)logs(s,i);
    if(k<0){
      if(wd===6)s.progressionFacts.push(entry('rest',i));
      continue;
    }
    if(kind==='S')s.workouts.push(workout(i,'strength',8+Math.floor(week/8)));
    if(kind==='M'||name==='Stress')s.workouts.push(workout(i,'mobility'));
    if(kind==='C'||name==='Stress')s.cardioSessions.push({id:'c'+i,date:date(i),durationSec:1200});
    if(name==='Stress')s.workouts.push(workout(i,'power'));
  }
  const r=read(s,duration*7,projection),xs=r.weekly.map(w=>w.earned).sort((a,b)=>a-b);
  const hits=A.config.ranks.slice(1).map(([,l,x])=>{
    const i=r.weekly.findIndex(w=>w.balance>=x);return i<0?'–':i+1;
  });
  const loss=type=>-r.history.filter(h=>h.type===type).reduce((a,h)=>a+h.delta,0);
  return [name,hits.join(' / '),[xs[0],xs[78],xs.at(-1)].join('/'),r.bonus,r.capped,
    loss('Inactivity'),loss('Low adherence'),r.changes.filter(x=>x.from>x.to).length,r.balance,r.lifetime,r.status].join(' | ');
}
console.log('# Ascension · '+duration+' full weeks per profile');
console.log('\nFirst hits run from Apprentice through Ascendant. Weekly XP is competitive credit after both caps. Bonus includes uncapped lifetime credit. Losses are competitive only. See [assumptions](DECISIONS.md).');
for(const projection of [0,150]){
  console.log('\n## '+(projection?'Projection only · +150 per active unprotected week':'Stage A only')+'\n');
  console.log('Profile | First week at each rank, Apprentice through Ascendant | min/median/max | Bonus | Weekly overflow | Idle loss | Maintenance loss | Drops | End XP | Lifetime | Status');
  console.log('---|---|---|---|---|---|---|---|---|---|---');
  for(const [name,pattern] of Object.entries(profiles))console.log(simulate(name,pattern,projection));
}
