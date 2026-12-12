const F=require('./athlete-fixtures.cjs'),Calendar=require('../rewards-calendar.js');
function activate(s,focus=['resistance'],goal='',at=0){
  const f=s.progressionFacts[0],campaign={version:1,days:f.days,flex:false,goal,focus:Object.fromEntries(f.days.map(i=>[i,focus]))};
  if(at===0)f.campaign=campaign;
  else s.progressionFacts.push(F.entry('campaign',at,{campaign}));
  return s;
}
const project=(s,i)=>Calendar.project(s,F.lookup,F.date(i));
module.exports={...F,Calendar,activate,project};
