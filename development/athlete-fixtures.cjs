const vm=require('node:vm'),fs=require('node:fs'),D=require('../athlete-db.js');
const {A,date,entry,fixture}=require('./fixtures.cjs'),B=require('../athlete.js');
const src=fs.readFileSync(__dirname+'/../app.js','utf8');
const lib=vm.runInNewContext(src.slice(src.indexOf('const EXERCISES='),src.indexOf('const EQUIPMENT='))+';EXERCISES',{AthleteDB:D});
const index=new Map(lib.map(x=>[x.id,x])),lookup=id=>index.get(id);
function state(n=3){
  const s=fixture(Array.from({length:n},(_,i)=>Math.floor(7*i/n)));
  s.progressionFacts[0].apVersion=1;s.bodyRecords=[];return s;
}
function exercise(id,count=3,load=15,reps=8){
  return {exerciseId:id,...(D.defaultProfile(lookup(id))?.convention==='pair'?{apUnit:'pair'}:{}),sets:Array.from({length:count},(_,i)=>({id:id+i,complete:true,skipped:false,
    reps,durationSec:45,weight:lookup(id)?.track==='weight'?load:0}))};
}
function session(s,i,ids,n=3,load=15,reps=8){
  const w={id:'w'+i,finishedAt:date(i)+'T10:00Z',durationSec:2400,exercises:ids.map(id=>exercise(id,n,load,reps))};
  s.workouts.push(w);return w;
}
function cardio(s,i,type='Running',minutes=35){
  s.cardioSessions.push({id:'c'+i,type,date:date(i),distanceKm:minutes*(type==='Running'?9:22)/60,durationSec:minutes*60});
}
function read(s,i){return B.replay(s,lookup,date(i))}
module.exports={state,session,cardio,read,lookup,A,B,D,entry,date,exercise,lib};
