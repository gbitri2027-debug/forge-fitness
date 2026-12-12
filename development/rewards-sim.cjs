const {build}=require('./athlete-sim.cjs');
const {state,session,cardio,entry,activate,project,A,date}=require('./rewards-fixtures.cjs');
const {logs}=require('./fixtures.cjs'),{rarities}=require('../rewards-db.js');
const profiles=['Casual','Consistent','Dedicated','Home','Strength','Runner','Balanced','MaxBoost','MostMissions','TrainingOnly','Return','Protected','Stacking'];
const weeks=157;
function fixture(name){
  const count={Casual:2,Consistent:3,Dedicated:4,MaxBoost:5,MostMissions:4,TrainingOnly:4}[name];
  const s=count?state(count):build(name,weeks);
  const focus=name==='Runner'?['cardio']:name==='Balanced'?['resistance','mobility','power','agility']:['resistance'];
  activate(s,focus,name==='Runner'?'cardio':'');
  if(name==='Balanced')s.progressionFacts[0].campaign.focus={0:['resistance','power','agility','mobility'],1:['power','agility','mobility'],3:['resistance','power','agility','mobility'],5:['power','agility','mobility']};
  for(let i=0;i<weeks*7;i++){
    const wd=i%7,w=Math.floor(i/7),due=s.progressionFacts[0].days.includes(wd);
    if(['Return','Protected'].includes(name)&&w>=80&&w<92)continue;
    if(count&&due)session(s,i,['db-bench','db-row','goblet'],3,15,8+Math.min(10,Math.floor(w/8)));
    if(['Dedicated','MaxBoost','MostMissions','Stacking'].includes(name)||name!=='TrainingOnly'&&due)logs(s,i);
    if(!due&&(wd===6&&['MaxBoost','Dedicated'].includes(name)||name==='MostMissions'))s.progressionFacts.push(entry('rest',i));
    if(name==='Stacking'){
      const orig=s.workouts.at(-1);s.workouts.push({...orig,id:'copy'+i,syncRecoveredFrom:orig.id});
      s.sleepRecords.push({...s.sleepRecords.at(-1),id:'copy'+i});
    }
  }
  return s;
}
function simulate(name){
  const s=fixture(name),r=project(s,weeks*7),xp=r.xp;
  const sum=types=>xp.history.filter(x=>types.includes(x.type)&&x.raw>0).reduce((a,x)=>a+x.raw+x.extra,0);
  const training=sum(['strength','calisthenics','mobility','cardio','power','agility','record']);
  const hits=A.config.ranks.slice(1).map((_,i)=>{
    const hit=xp.changes.find(x=>x.to===i+1);
    return hit?1+Math.floor((A.number(hit.date)-A.number(date(0)))/7):'–';
  });
  const freq=['daily','weekly','monthly'].map(period=>{
    const rows=r.objectives.filter(o=>o.period===period&&o.start<date(weeks*7)&&o.target);
    return rows.filter(x=>x.completed).length+'/'+rows.length;
  });
  const medals=rarities.map(k=>r.unlocked.filter(x=>x.rarity===k).length);
  return [name,hits.join(' / '),training,Math.round(training*100/xp.lifetime)+'%',sum(['sleep','nutrition','recovery']),sum(['achievement']),sum(['daily']),sum(['weekly']),sum(['monthly']),xp.capped,xp.lifetime,xp.balance,medals.join(' / '),freq.join(' · ')].join(' | ');
}
if(require.main===module){
  console.log('# Rewards · 157 complete weeks per profile\n\nFirst hits run from Apprentice through Ascendant. A dash means not reached. XP columns are earned before competitive limits. Overflow is the weekly limit only. Rarities run from Common through Mythic. Completion fractions include protected expirations. [Assumptions](REWARDS.md).\n');
  console.log('Profile | Rank weeks | Training | Share | Logs & rest | Achievements | Daily | Weekly | Monthly | Overflow | Lifetime | Active | Rarities | Daily · Weekly · Monthly');
  console.log('---|---|---|---|---|---|---|---|---|---|---|---|---|---');
  for(const name of profiles)console.log(simulate(name));
}
module.exports={fixture,simulate};
