const {state,session,cardio,entry,activate,project,lookup,date}=require('./rewards-fixtures.cjs');
const {logs}=require('./fixtures.cjs'),{build}=require('./athlete-sim.cjs');
const {definitions}=require('../rewards-db.js');
function coverage(){
  const cases={};
  function check(name,s,end){
    const r=project(activate(s),end);
    for(const a of r.unlocked)cases[a.id]??={name,date:a.date};
  }
  check('Balanced',build('Balanced',240),1680);
  const s=build('Home',180);
  for(let i=0;i<180*7;i++){
    logs(s,i);s.foodLogs.push({id:'extra'+i,date:date(i),meal:'Dinner',foodId:'pasta',amount:120});
    if(i%7===6)s.progressionFacts.push(entry('rest',i));
  }
  check('Home',s,1260);
  const library=state();
  const ids=[...require('../athlete-db.js').table.keys()];
  for(let i=0;i<300;i++){
    const cycle=Math.floor(i/7),wd=i%7;
    if(wd===0||wd===3)session(library,i,['db-bench','pushup','box-jump','ladder','cat-cow','plank'],3,10+cycle);
    if(wd===2||wd===4)session(library,i,ids.slice(6*(cycle%9),6*(cycle%9+1)),3,10+cycle);
    if(wd===1)cardio(library,i,'Running',35+cycle);
    if(wd===5)cardio(library,i,'Cycling',45);
  }
  session(library,300,['shuffle','rope','ladder']);cardio(library,301,'Running',300);
  check('Mixed evidence',library,302);
  for(const [name,start,count] of [['Return',56,12],['Rebuild',46,7],['Recovery',30,8]]){
    const q=build('Home',115),a=date(start*7),b=date((start+count)*7);
    q.workouts=q.workouts.filter(w=>w.finishedAt<a||w.finishedAt>=b);
    q.workouts.find(x=>x.finishedAt>=b).exercises.push(require('./athlete-fixtures.cjs').exercise('cat-cow'));
    if(name==='Recovery')q.progressionFacts.push(entry('pause',start*7,{end:date((start+count)*7-1),reason:'Deload'}));
    check(name,q,805);
  }
  return {cases,missing:definitions.filter(d=>!cases[d.id]).map(d=>d.id)};
}
module.exports=coverage;
if(require.main===module){const {cases,missing}=coverage();console.log(Object.keys(cases).length,missing)}
