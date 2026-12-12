const A=require('../progression.js');
const date=i=>A.day(A.number('2026-01-05')+i);
const entry=(type,i,fields={},id=type+i)=>A.fact(id,type,Date.parse(date(i)+'T10:00Z'),fields);
function fixture(days=[0,1,3,5]){
  return {progressionFacts:[entry('start',0,{days})],workouts:[],cardioSessions:[],foodLogs:[],sleepRecords:[]};
}
function workout(i,id='strength',reps=8,key=id+i){
  return {id:key,finishedAt:date(i)+'T10:00Z',exercises:[{exerciseId:id,sets:[1,2].map(()=>({complete:true,reps}))}]};
}
const lookup=id=>({id,kind:id.split('-')[0],track:'bodyweight'});
const read=(s,i,projection)=>A.replay(s,lookup,date(i),projection);
function logs(s,i){
  s.sleepRecords.push({id:'s'+i,date:date(i),quality:3,durationHours:7});
  s.foodLogs.push({id:'f'+i,date:date(i),foodId:'rice',meal:'Lunch',amount:120});
}
module.exports={A,date,entry,fixture,workout,lookup,read,logs};
