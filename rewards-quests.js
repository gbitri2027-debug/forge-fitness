/* Quests have no connection to XP or AP posting. Every edit is an immutable fact. */
(function(root){
'use strict';
const node=typeof module!=='undefined',A=node?require('./progression.js'):root.Ascension,
 B=node?require('./athlete.js'):root.Athlete,D=node?require('./athlete-db.js'):root.AthleteDB,
 K=node?require('./rewards-calendar.js'):root.RewardCalendar;
const metrics={
  pullup:['First unassisted pull-up','reps','Strength'],weight:['Exercise load','kg','Strength'],
  reps:['Reps in one set','reps','Training'],run:['Single running distance','km','Endurance'],
  mobility:['Mobility practice days','days','Mobility'],attribute:['Attribute score','points','Development'],
  rank:['Competitive rank','division','Competitive'],hybrid:['Hybrid rank','division','Hybrid'],
  workouts:['Training sessions','sessions','Training'],consistency:['Consistency weeks','weeks','Discipline'],
  manual:['Manual progress','units','Personal']
};
const text=(x,max)=>typeof x==='string'&&x.length<=max;
function validSpec(q){
  if(!q||!Object.hasOwn(metrics,q.metric)||!text(q.name,90)||!q.name.trim()||!text(q.description,600)||
    !Number.isFinite(q.target)||q.target<=0||!Number.isFinite(q.starting)||q.starting<0||
    !text(q.unit,30)||!q.unit.trim()||!(q.due===''||A.valid(q.due))||!text(q.link,511))return false;
  if(['weight','reps'].includes(q.metric)&&!q.link)return false;
  if(q.metric==='attribute'&&(!D.stats.includes(q.link)||q.target>100))return false;
  if(!['manual','run','weight'].includes(q.metric)&&!Number.isInteger(q.target))return false;
  return !(q.metric==='rank'&&q.target>=A.config.ranks.length||q.metric==='hybrid'&&q.target>5||q.metric==='pullup'&&q.target!==1);
}
function validate(f){
  if(!A.validFact(f))return false;
  if(f.campaign!==undefined&&!K.validPlan(f.campaign))return false;
  if(['context','campaign'].includes(f.type)&&!f.campaign)return false;
  if(f.type==='brief')return A.valid(f.period)&&f.period<=f.date&&K.validBaseline(f.baseline);
  if(f.type!=='quest')return true;
  if(f.action==='create')return validSpec(f.spec);
  if(!text(f.quest,100)||!f.quest)return false;
  if(f.action==='edit')return validSpec(f.spec);
  if(f.action==='manual')return Number.isFinite(f.value)&&f.value>=0;
  return ['archive','resume','delete'].includes(f.action);
}
function timeline(r,q){
  const values=[];
  function append(date,value,source){if(Number.isFinite(value))values.push({date,value,source})}
  if(q.metric==='rank'){
    for(const x of r.xp.changes)append(x.date,x.to,x.key);
  }else if(q.metric==='attribute'||q.metric==='hybrid'){
    for(const h of r.athlete.history){
      const value=q.metric==='attribute'?B.score(h.active[q.link]):B.division('HYB',Math.min(...D.stats.map(k=>B.score(h.active[k]))));
      append(h.date,value,h.id);
    }
  }else for(const d of r.ctx.ordered){
    switch(q.metric){
      case 'consistency':if(d.week)append(d.date,d.consistency,d.date);break;
      case 'run':for(const c of d.cardios)if(c.type==='Running')append(d.date,c.distanceKm,c.id);break;
      case 'workouts':if(d.sessions)append(d.date,d.sessions,d.date);break;
      case 'mobility':if(d.models.has('mobility'))append(d.date,1,d.date);break;
      case 'weight':case 'reps':case 'pullup':
        for(const x of d.work){
          if(q.metric==='pullup'){
            if(x.exercise==='pullup'&&!x.set.assisted)append(d.date,x.set.reps,x.id);
          }else if(x.exercise===q.link&&(q.metric!=='weight'||x.track==='weight'))
            append(d.date,x.set[q.metric],x.id);
        }
    }
  }
  return values;
}
function initial(r,spec){
  if(['workouts','mobility','manual'].includes(spec.metric))return 0;
  const rows=timeline(r,spec);
  if(['weight','reps','run','pullup'].includes(spec.metric))return rows.reduce((v,x)=>Math.max(v,x.value),0);
  return rows.at(-1)?.value||0;
}
function quests(r){
  const index=new Map(),facts=r.ctx.facts.filter(f=>f.type==='quest'&&validate(f));
  for(const f of facts)if(f.action==='create')index.set(f.id,{...f.spec,id:f.id,created:f.date,at:f.at,history:[f],archived:false,edited:f.date});
  for(const f of facts){
    const q=index.get(f.quest);if(!q)continue;
    if(f.action==='delete'){index.delete(f.quest);continue}
    if(f.action==='edit'&&f.spec.metric===q.metric&&f.spec.link===q.link){
      if(f.spec.target!==q.target)q.edited=f.date;
      Object.assign(q,{name:f.spec.name,description:f.spec.description,due:f.spec.due,target:f.spec.target});
    }
    if(f.action==='archive'||f.action==='resume')q.archived=f.action==='archive';
    q.history.push(f);
  }
  return [...index.values()].map(q=>{
    const manual=q.metric==='manual',cumulative=['workouts','mobility'].includes(q.metric);
    const rows=manual?q.history.filter(h=>h.action==='manual').map(h=>({date:h.date,value:h.value,source:h.id})):timeline(r,q);
    let current=0,completed=null;
    const steps=[];
    for(const h of rows){
      if(cumulative&&h.date<q.created)continue;
      const previous=current;
      if(cumulative)current+=h.value;
      else if(['weight','reps','run','pullup'].includes(q.metric))current=Math.max(current,h.value);
      else current=h.value;
      if(current!==previous&&h.date>=q.created)steps.push({...h,value:current});
      if(!completed&&h.date>=q.edited&&current>=q.target)completed=h.date;
    }
    // A held title or prior personal best may already meet the new target.
    if(!completed&&current>=q.target)completed=q.edited;
    return {...q,manual,category:metrics[q.metric][2],current,completed,steps,
      status:q.archived?'Archived':completed?'Complete':q.due&&q.due<r.ctx.today?'Past target date':'Active'};
  });
}
function events(r){
  const result=new Map();
  function push(type,id,date,data,priority=1){
    const key=type+'/'+id;
    if(!result.has(key))result.set(key,{id:key,type,priority,date,timestamp:date,data,
      presentation:date<r.start?'historical':'recorded'});
  }
  let level=1;
  for(const h of r.xp.history){
    if(h.raw>0)push('xp-earned',h.key,h.date,h);
    const next=A.level(h.balance);
    if(next>level)push('level-up',h.key,h.date,{from:level,to:next},2);
    level=next;
  }
  for(const d of r.ctx.ordered)for(const id of new Set(d.work.map(x=>x.id)))push('workout-complete',id,d.date,{source:id},2);
  for(const h of r.xp.changes)if(h.to>h.from)push('rank-up',h.key,h.date,h,5);
  for(const h of r.athlete.history)if(Object.values(h.earned).some(Boolean))push('ap-earned',h.id,h.date,h);
  for(const h of r.athlete.events)if(h.kind==='promotion')push(h.k==='HYB'?'hybrid-up':'attribute-up',h.id,h.date,h,4);
  for(const a of r.unlocked){
    push('achievement',a.id,a.date,a,3+a.tier);
    if(a.secret)push('secret',a.id,a.date,a,6);
  }
  for(const o of r.objectives)if(o.completed)push(o.period,o.id,o.completed,o,3);
  for(const m of r.medals)push('medal',m.id,m.date,m,5);
  for(const q of quests(r))if(q.completed)push('quest',q.id,q.completed,{id:q.id,name:q.name},3);
  return result;
}
// Only compare two states from the same local transaction. No backlog on boot, sync or restore.
function changes(before,after,at){
  if(!before)return [];
  const previous=events(before),date=A.dateOf(at);
  return [...events(after).values()].filter(e=>e.date===date&&!previous.has(e.id)&&e.presentation!=='historical')
    .map(e=>({...e,presentation:'queued',timestamp:new Date(at).toISOString()}))
    .sort((a,b)=>b.priority-a.priority||A.cmp(a.id,b.id));
}
const api={metrics,validSpec,validate,initial,quests,events,changes};
if(node)module.exports=api;else root.RewardQuests=api;
})(globalThis);
