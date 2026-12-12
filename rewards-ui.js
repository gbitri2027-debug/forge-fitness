/* Lazy projection. No derived balances are sent to Firestore. */
'use strict';
let rewardCache=null;
function rewardPlan(s){
  const byID=new Map([...EXERCISES,...s.exercises].map(x=>[x.id,x]));
  return RewardCalendar.plan(s,id=>byID.get(id));
}
function rewardProjection(){
  const today=Ascension.dateOf(Date.now());
  progressionDay=today;
  if(rewardCache?.ctx.s===state&&rewardCache.ctx.today===today)return rewardCache;
  const byID=new Map(allExercises().map(x=>[x.id,x]));
  rewardCache=RewardCalendar.project(state,id=>byID.get(id),today);
  return rewardCache;
}
// Freeze period inputs on first local write. Simultaneous offline records resolve by time then ID.
function freezeBrief(s,previous){
  if(!previous?.ctx.activation)return;
  const ctx=previous.ctx,date=ctx.today;
  for(const period of new Set([Rewards.monday(date),date.slice(0,7)+'-01'])){
    if(period<=ctx.start||ctx.facts.some(f=>f.type==='brief'&&f.period===period))continue;
    s.progressionFacts.push(Ascension.fact(uid(),'brief',Date.now(),{period,baseline:RewardCalendar.baseline(ctx,period)}));
  }
}
function trackRewards(before,write){
  if(!before||!persistent||!db)return;
  const at=Date.now(),owner=state;
  // Do not block IndexedDB commits or fire events after failed transactions.
  const after=rewardProjection();
  write.then(()=>{
    if(owner!==state||!persistent)return;
    const queue=RewardQuests.changes(before,after,at);
    const removed=before.unlocked.filter(x=>!after.items.find(y=>y.id===x.id)?.unlocked).length+
      before.medals.filter(m=>!after.medals.some(n=>n.id===m.id)).length;
    if(removed)toast('Source correction · '+removed+' collection entries recalculated. Review Rewards.');
    if(queue.length){
      window.FORGE_REWARDS?.onBatch?.(queue);
      const discovery=queue.find(x=>x.type==='secret');
      if(discovery)toast('Secret discovered · '+discovery.data.name);
    }
  }).catch(err=>console.warn('Reward presentation skipped',err));
}
