/* V1 period engine. Days are inclusive Rome civil dates. One slot has exactly one ID. */
(function(root){
'use strict';
const node=typeof module!=='undefined',A=node?require('./progression.js'):root.Ascension,
 B=node?require('./athlete.js'):root.Athlete,R=node?require('./rewards.js'):root.Rewards,
 C=node?require('./rewards-db.js'):root.RewardDB;
const {offset,monday}=R;
const labels={trained:'eligible training',resistance:'resistance training',bodyweight:'bodyweight practice',power:'power drills',
 agility:'coordination drills',mobility:'mobility practice',cardio:'cardio of at least ten minutes',nutrition:'nutrition logging',
 sleep:'sleep logging',recovery:'confirmed scheduled rest after day close',balanced:'different planned movement types'};
const models=['resistance','bodyweight','mobility','power','agility','cardio'];
const statFor={resistance:'STR',bodyweight:'STR',cardio:'END',mobility:'MOB',power:'PWR',agility:'AGI'};
function plan(s,lookup){
  const settings=s.settings,p=s.programs.find(x=>x.id===settings.selectedProgramId);
  const gear=new Set([...(settings[settings.environment+'Equipment']||[]),'Bodyweight']);
  const days=A.schedule(s),flex=settings.scheduleMode==='flex',focus={};
  if(!flex)for(const d of days){
    const set=new Set();
    for(const session of p.sessions.filter(x=>x.weekday===d))for(const item of session.exercises){
      const x=lookup(item.exerciseId);
      if(!x||!gear.has(x.equipment))continue;
      const kind=x.kind==='strength'||x.kind==='calisthenics'?x.track==='weight'?'resistance':'bodyweight':x.kind;
      if(models.includes(kind))set.add(kind);
    }
    focus[d]=[...set].sort();
  }
  const goals=s.goals||[];
  const goal=goals.some(g=>g.metric==='cardio')?'cardio':goals.some(g=>['weight','e1rm'].includes(g.metric))?'resistance':goals.some(g=>g.metric==='reps')?'bodyweight':'';
  return {version:1,days,flex,focus,goal};
}
function validPlan(p){
  return p?.version===1&&typeof p.flex==='boolean'&&Array.isArray(p.days)&&new Set(p.days).size===p.days.length&&
    p.days.every(x=>Number.isInteger(x)&&x>=0&&x<=6)&&p.focus&&typeof p.focus==='object'&&
    Object.entries(p.focus).every(([d,v])=>/^[0-6]$/.test(d)&&Array.isArray(v)&&v.length<=6&&v.every(k=>models.includes(k)))&&
    ['',...models].includes(p.goal);
}
function monthEnd(date){
  const d=new Date(date+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+1,0);return d.toISOString().slice(0,10);
}
function baseline(ctx,day){
  let trained=0,cardio=0,last=null;
  for(let i=1;i<=28;i++){
    const d=ctx.days.get(offset(day,-i));
    if(d?.trained){trained++;last??=i}
    if(d?.types.has('cardio'))cardio++;
  }
  const ap=ctx.athlete.history.findLast(h=>h.date<day)?.active;
  const scores=Object.fromEntries(['STR','END','PWR','AGI','MOB'].map(k=>[k,B.score(ap?.[k]||0)]));
  const rank=A.rank(ctx.base.history.findLast(h=>h.date<day)?.balance||0);
  return {trained,cardio,rank,scores,returning:(!last||last>=14)&&ctx.ordered.some(d=>d.trained&&d.date<day)};
}
function validBaseline(b){
  return b&&['trained','cardio','rank'].every(k=>Number.isInteger(b[k])&&b[k]>=0&&b[k]<=28)&&b.rank<=9&&
    typeof b.returning==='boolean'&&['STR','END','PWR','AGI','MOB'].every(k=>Number.isInteger(b.scores?.[k])&&b.scores[k]>=0&&b.scores[k]<=100);
}
function run(ctx){
  if(!ctx.activation)return [];
  const all=[],{start,today}=ctx,plans=new Map(),swaps=new Set(),briefs=new Map();
  for(const f of ctx.facts){
    if(f.type==='context'&&f.date>=start)plans.set(offset(monday(f.date),7),f.campaign);
    if(f.type==='substitute')swaps.add(offset(monday(f.date),7));
    if(f.type==='brief'&&!briefs.has(f.period))briefs.set(f.period,f.baseline);
  }
  const day=d=>ctx.days.get(d);
  function issue(period,slot,from,to,metric,target,tier,title,plan,paused=false){
    const id=period+'/'+(period==='weekly'?monday(from):period==='monthly'?from.slice(0,7):from)+'/'+slot;
    const training=!['sleep','nutrition','recovery'].includes(metric);
    const seen=new Set(),sources=new Set();
    let current=0,completed=null,protectedEnd=paused;
    for(let d=from;d<=to&&d<=today&&!completed;d=offset(d,1)){
      const row=day(d);if(!row)continue;
      if((training||metric==='recovery')&&row.protected){protectedEnd=true;break}
      let match=metric==='trained'?row.trained:row.types.has(metric)||metric!=='cardio'&&row.models.has(metric);
      if(metric==='balanced'){
        const before=seen.size;
        for(const m of Object.values(plan.focus).flat())if(row.models.has(m))seen.add(m);
        current=seen.size;match=current>before;
      }else if(match)current++;
      if(match)for(const source of row.sources)sources.add(source);
      if(current>=target)completed=d;
    }
    const status=completed?'Complete':protectedEnd?'Protected expiration':today>to?'Expired':today<from?'Upcoming':'Active';
    const description=metric==='balanced'?'Practice '+target+' different planned movement types.':
      'Record '+labels[metric]+' on '+target+' '+(target===1?'day.':'days.');
    all.push({version:1,id,period,start:from,end:to,title,description,metric,target,current,completed,status,
      difficulty:C.difficulty[tier],reward:C.rewards[period][tier],sources:[...sources]});
  }
  let p=ctx.activation.campaign,weekBase,focus=[],monthPlan;
  const last=monthEnd(today);
  for(let date=start;date<=today;date=offset(date,1)){
    const n=A.number(date),wd=A.weekday(n),week=monday(date),weekEnd=offset(week,6),weekNo=Math.floor(n/7);
    if(date===start||wd===0){
      p=plans.get(week)||p;
      weekBase=briefs.get(date)||baseline(ctx,date);
      const b=weekBase;
      focus=[...new Set(Object.entries(p.focus).filter(([i])=>Number(i)>=wd).flatMap(([,v])=>v))].sort((a,b2)=>{
        const value=k=>b.scores[statFor[k]]-(k===p.goal?30:0);
        return value(a)-value(b2)||A.cmp(a,b2);
      });
      const due=p.days.filter(x=>x>=wd).length;
      const tier=b.returning||due<2?0:b.rank>=4&&b.trained>=12&&due>=4?2:1;
      if(due)issue('weekly',0,date,weekEnd,'trained',Math.min(5,Math.ceil(due*.8)),tier,
        b.returning?'Find your rhythm':weekNo%2?'Iron Discipline':'Steady Progress',p);
      const remaining=7-wd;
      if(remaining>=3){
        let key='sleep',target=Math.min(3,remaining-1),title='Rest Notes';
        if(swaps.has(week)){key='nutrition';title='Fuel Notes'}else{
          if(due&&focus.length>=3&&weekNo%3===0){key='balanced';target=Math.min(4,focus.length);title='The All-Rounder'}
          else if(due&&focus.length){
            key=focus[0];target=1;title='Focused Practice';
          }else if(due&&b.cardio>=3&&p.goal==='cardio'){key='cardio';target=1;title='Engine Builder'}
          else if(weekNo%2){key='nutrition';title='Fuel Notes'}
        }
        issue('weekly',1,date,weekEnd,key,target,0,title,p);
      }
    }
    if(date===start||date.endsWith('-01')){
      monthPlan=p;
      const end=monthEnd(date),length=A.number(end)-n+1;
      if(length>=14){
        const b=briefs.get(date)||baseline(ctx,date),count=monthPlan.days.length;
        const tier=length<24||!count||b.returning?0:b.rank>=7&&b.trained>=16&&count>=4?3:b.rank>=4&&b.trained>=10&&count>=3?2:1;
        const month=Number(date.slice(5,7));
        const metric=count?'trained':month%2?'sleep':'nutrition';
        const target=Math.ceil(length/7*(count?Math.min(4,count)*[.6,.7,.8,.9][tier]:3));
        issue('monthly',0,date,end,metric,target,tier,!count?'Keep a Record':b.returning?'The Comeback':
          ['Stay the Course','Unbroken Rhythm','Foundation'][month%3],p);
      }
    }
    const due=p.days.includes(wd),protectedDay=day(date)?.protected;
    if(!protectedDay&&due){
      const options=p.focus[wd]||[],preferred=focus.find(x=>options.includes(x));
      const key=!weekBase.returning&&preferred&&weekNo%2?preferred:'trained';
      issue('daily',0,date,date,key,1,1,key==='trained'?'Follow the Plan':'Planned Practice',p);
    }else if(!protectedDay&&p.days.length&&!due&&monday(date)>=ctx.base.origin&&
      p.days.some(i=>i<wd)&&Array.from({length:wd},(_,i)=>day(offset(week,i))).some(d=>d?.trained&&!d.protected)){
      issue('daily',0,date,date,'recovery',1,0,'Planned Recovery',p);
    }
    const log=n%2?'sleep':'nutrition';
    issue('daily',1,date,date,log,1,0,log==='sleep'?'Sleep Notes':'Fuel Log',p);
  }
  if(!all.some(x=>x.period==='monthly'&&x.end===last)){
    const next=offset(last,1);
    all.push({id:'preview/'+next,version:1,period:'monthly',title:'Next full month',status:'Upcoming',start:next,end:monthEnd(next),
      description:'Your first medal period begins next month. Fewer than 14 days remain in your starting month.',current:0,target:0,reward:0,sources:[]});
  }
  return all;
}
function project(s,lookup,today){
  const ctx=R.evidence(s,lookup,today);
  const result=R.evaluate(ctx,run(ctx));
  return {...result,ctx};
}
const api={labels,models,plan,validPlan,baseline,validBaseline,run,project,monthEnd};
if(node)module.exports=api;else root.RewardCalendar=api;
})(globalThis);
