const {state,session,cardio,read,lookup,A,B,D,entry,date}=require('./athlete-fixtures.cjs');
const strength=['barbell-bench','squat','bb-row','rdl'],home=['db-bench','goblet','db-row','db-rdl'];
const drills=['box-jump','explosive-pushup','ladder','shuffle'];
const mixed=[
 ['db-bench','db-row','squat-jump','ladder','hip-flexor'],
 ['explosive-pushup','shuffle','deep-squat','shoulder-pass'],
 ['goblet','db-rdl','box-jump','ladder','ankle'],
 ['squat-jump','explosive-pushup','shuffle','hip-flexor','deep-squat']
];
const profiles={
 Beginner:[3,['goblet','db-bench','db-row'],2,6],
 Strength:[4,strength,3,50],
 Bodyweight:[3,['pushup','bw-squat','inverted-row','plank']],
 Home:[3,home],Runner:[3,'Running'],Cyclist:[3,'Cycling'],
 Mobility:[3,['deep-squat','ankle','cat-cow','hip-flexor']],
 PowerCoordination:[4,drills],Balanced:[4,mixed],
 Return:[3,home],Protected:[3,home],Modest:[3,['pushup','bw-squat'],2],
 Stacking:[7,[...strength,...drills,'hip-flexor'],10]
};
function build(name,weeks=157){
  const [count,activities,n=3,kg=15]=profiles[name],s=state(count);
  if(name==='Protected')s.progressionFacts.push(entry('pause',560,{end:date(643),reason:'Deload'}));
  for(let w=0;w<weeks;w++){
    if(w>=80&&w<92&&['Return','Protected'].includes(name))continue;
    s.progressionFacts[0].days.forEach((d,j)=>{
      const i=w*7+d;
      if(typeof activities==='string')return cardio(s,i,activities,40);
      const ids=name==='Balanced'?activities[j]:activities;
      session(s,i,ids,n,kg+(name==='Strength'?Math.min(15,Math.floor(w/8)):0),8+Math.min(4,Math.floor(w/12)));
      if(name==='Balanced'&&j%2)cardio(s,i,'Running',20);
      if(name==='Stacking')cardio(s,i,'Running',120);
    });
  }
  return s;
}
function simulate(name,weeks){
  const s=build(name,weeks),today=date(weeks*7),xp=A.replay(s,lookup,today),r=B.replay(s,lookup,today,xp);
  const week=h=>h?Math.floor((A.number(h.date)-A.number(date(0)))/7)+1:'–';
  const byModel={};
  for(const h of r.history){
    byModel[h.model]??=0;
    byModel[h.model]+=Object.values(h.earned).reduce((a,b)=>a+b,0);
  }
  const lines=D.stats.map(k=>{
    const hits=[20,40,60,80,95,100].map(v=>week(r.history.find(h=>h.active[k]>=B.threshold(v))));
    return [k,...hits,r.scores[k],r.peak[k],r.active[k],r.lifetime[k],-r.history.reduce((a,h)=>a+Math.min(0,h.delta[k]),0)].join(' | ');
  });
  const hyb=[1,2,3,4,5].map(i=>week(r.events.find(h=>h.k==='HYB'&&h.to===i&&h.kind==='promotion')));
  console.log('\n## '+name+' · '+weeks+' weeks\n');
  console.log(r.archetype+' · '+r.hybrid+' · '+xp.balance+' competitive XP · '+xp.lifetime+' lifetime XP.\n');
  console.log('Hybrid first weeks in order · '+hyb.join(' / ')+'. Rank drops including Hybrid · '+r.events.filter(x=>x.kind==='demotion').length+'.\n');
  console.log('Earned AP by model · '+Object.entries(byModel).filter(([,v])=>v).map(([m,v])=>m+' '+v).join(', ')+'.\n');
  console.log('Stat | 20 | 40 | 60 | 80 | 95 | 100 | Final | Peak | Active AP | Lifetime AP | Loss');
  console.log('---|---|---|---|---|---|---|---|---|---|---');
  console.log(lines.join('\n'));
}
if(require.main===module){
  console.log('# Athlete development simulations\n\nColumns 20–100 show first week reached. Division I starts on day one. A dash means not reached. See [model and assumptions](ATHLETE.md).');
  for(const name of Object.keys(profiles))simulate(name,157);
  simulate('Balanced',312);
}
module.exports={build};
