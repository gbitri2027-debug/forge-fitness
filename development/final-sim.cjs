// Integrated Stage E economy. Run with Node 24, no network or private input.
const {fixture}=require('./rewards-sim.cjs'),{build}=require('./athlete-sim.cjs');
const {state,session,activate,project,A,B,D,date,entry}=require('./rewards-fixtures.cjs');
const {logs}=require('./fixtures.cjs'),assert=require('node:assert/strict');
const weeks=208,profiles=['Casual','Consistent','Dedicated','MaxBoost','Home','Bodyweight','Strength','Runner','Cyclist','Mobility','PowerCoordination','Balanced','Modest','MostMissions','TrainingOnly','Inconsistent','Return','Protected','Maintain','Stacking'];
function history(name){
 const n={Casual:2,Consistent:3,Dedicated:4,MaxBoost:5,MostMissions:4,TrainingOnly:4,Inconsistent:4,Maintain:4}[name];
 const s=n?state(n):build(name,weeks);
 const focus={Runner:['cardio'],Cyclist:['cardio'],Bodyweight:['bodyweight'],Mobility:['mobility'],PowerCoordination:['power','agility'],Modest:['bodyweight'],Balanced:['resistance','mobility','power','agility'],Stacking:['resistance','power','agility','mobility']}[name]||['resistance'];
 activate(s,focus,focus.includes('cardio')?'cardio':'');
 if(name==='Balanced')s.progressionFacts[0].campaign.focus=fixture('Balanced').progressionFacts[0].campaign.focus;
 for(let i=0;i<weeks*7;i++){
  const wd=i%7,w=Math.floor(i/7),due=s.progressionFacts[0].days.includes(wd);
  if(['Return','Protected'].includes(name)&&w>=80&&w<92||name==='Inconsistent'&&w%5>=3)continue;
  if(n&&due)session(s,i,['db-bench','db-row','goblet'],3,15,8+Math.min(10,Math.floor(w/8)));
  if(['Dedicated','Maintain','MaxBoost','MostMissions','Stacking'].includes(name)&&!(name==='Maintain'&&w>=120)||name!=='TrainingOnly'&&due)logs(s,i);
  if(!due&&(wd===6&&['MaxBoost','Dedicated','Maintain'].includes(name)||name==='MostMissions'))s.progressionFacts.push(entry('rest',i));
  if(name==='Stacking'){
   const orig=s.workouts[i];s.workouts.push({...orig,id:'copy'+i,syncRecoveredFrom:orig.id});
   s.sleepRecords.push({...s.sleepRecords.at(-1),id:'copy'+i});
  }
 }
 return s;
}
const wk=row=>row?1+Math.floor((A.number(row.date)-A.number(date(0)))/7):'–';
const line=fields=>fields.join(' | ');
function measure(name){
 const s=history(name),r=project(s,weeks*7),xp=r.xp,ap=r.athlete;
 assert.equal(xp.weekly.length,weeks);
 assert.ok(xp.weekly.every(h=>h.earned<=1400));
 assert.equal(xp.history.reduce((a,h)=>a+h.delta,0),xp.balance);
 assert.equal(new Set(xp.history.map(h=>h.key)).size,xp.history.length);
 assert.equal(ap.lowest,Math.min(...Object.values(ap.scores)));
 const hits=A.config.ranks.slice(1).map((_,i)=>wk(xp.changes.find(x=>x.to===i+1)));
 const sum=types=>xp.history.filter(x=>types.includes(x.type)&&x.raw>0).reduce((a,x)=>a+x.raw+x.extra,0);
 const train=['strength','calisthenics','mobility','cardio','power','agility','record'];
 const active=xp.history.filter(h=>h.delta>0),percent=rows=>Math.round(100*rows.filter(h=>train.includes(h.type)).reduce((n,h)=>n+h.delta,0)/Math.max(1,rows.reduce((n,h)=>n+h.delta,0)))+'%';
 const dist=xp.weekly.map(h=>h.earned).sort((a,b)=>a-b);
 const duties=['daily','weekly','monthly'].map(period=>{
  const rows=r.objectives.filter(o=>o.period===period&&o.start<date(weeks*7)&&o.target);
  return rows.filter(x=>x.completed).length+'/'+rows.length;
 });
 const tier=k=>(k==='HYB'?B.rules.hybrid:B.rules.divisions).slice(1).map((_,i)=>wk(ap.events.find(h=>h.k===k&&h.to>=i+1))).join('/');
 const rank=[name,hits.join(' / '),xp.lifetime,xp.balance,xp.changes.filter(x=>x.from>x.to).length,xp.history.filter(h=>h.delta<0).reduce((a,h)=>a-h.delta,0)];
 const income=[name,sum(train),sum(['nutrition','sleep','recovery']),sum(['achievement']),sum(['daily','weekly','monthly']),percent(active),[.1,.5,.9].map(p=>dist[Math.floor(p*weeks)]).join('/'),xp.capped];
 const stats=[name,...D.stats.map(tier),tier('HYB'),D.stats.map(k=>ap.scores[k]).join('/'),ap.events.filter(e=>e.kind==='demotion').length];
 const activity=[name,A.config.boosts.slice(1).map(([v])=>wk(xp.weekly.find(w=>w.weeks>=v))).join('/'),xp.boost+'%', [52,104,156,208].map(n=>r.unlocked.filter(x=>x.date<date(n*7)).length).join('/'),...duties];
 return {rank,income,stats,activity};
}
if(require.main===module){
 const rows=profiles.map(measure);
 console.log('# Integrated results · 208 complete weeks\n\nSynthetic cases only. See [methods](FINAL_BALANCE_REPORT.md). Week 1 begins on 5 January 2026. A dash means no crossing.\n');
 function table(k,title,headers){
  console.log('## '+title+'\n\n'+line(headers)+'\n'+line(headers.map(()=>'---')));
  for(const row of rows)console.log(line(row[k]));
  if(k!=='activity')console.log('');
 }
 table('rank','First week at each rank after Novice',['Profile','Apprentice through Ascendant','Lifetime','Active','Demotions','XP lost']);
 table('income','XP before caps and training share of positive competitive credit',['Profile','Training + PR','Logs + rest','Awards','Objectives','Share','Weekly p10/50/90','Weekly overflow']);
 table('stats','First weeks at divisions II–VI and Hybrid I–V',['Profile',...D.stats,'HYB','Final scores in column order','Demotions incl. Hybrid']);
 table('activity','First weeks at each boost and cumulative unlocks every 52 weeks',['Profile','105/110/115/120/125/135/150%','Final rate','Awards','Daily','Weekly','Monthly']);
}
module.exports={history,measure};
