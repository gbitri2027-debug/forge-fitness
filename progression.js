/* ASCENSION. Pure replay, no storage, timers or network. All rates are integer percentages. */
(function(root){
'use strict';
const config={
  rankScale:0.75, zone:'Europe/Rome', weekly:1400, buffer:1400,
  rewards:{strength:100,calisthenics:100,cardio:60,mobility:30,power:60,agility:60,record:20,nutrition:10,sleep:5,recovery:15},
  reserved:{mission:[5,20],weekly:[25,150],monthly:[100,500],achievement:[10,250]},
  ranks:[['Novice',1,0,0],['Apprentice',10,5000,40],['Warrior',20,12000,50],
    ['Vanguard',30,21000,55],['Elite',40,32000,60],['Champion',50,45000,65],
    ['Titan',60,60000,70],['Legend',70,77000,75],['Immortal',80,96000,80],['Ascendant',100,140000,85]],
  boosts:[[0,100],[4,105],[8,110],[12,115],[20,120],[26,125],[39,135],[52,150]],
  decay:[[0,0],[3,1],[4,2],[5,3],[9,5]], adherence:[[0,-8],[Number.MIN_VALUE,-4],[40,-2],[60,0],[80,1]],
  mobilityCircuit:{moves:3,setsPerMove:2,xp:60},minimumSets:2, cardioSeconds:600, maxRecords:2, maintenanceDays:28, lowDays:28, maintenanceLoss:1,
  reasons:['Scheduled rest','Illness','Injury','Deload','Temporary break']
};
for(const row of config.ranks)row[2]=Math.round(row[2]*config.rankScale);
const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:config.zone,year:'numeric',month:'2-digit',day:'2-digit'});
// A legacy local datetime without an offset is a wall-date label, not a device-local instant.
function instant(t){
  if(typeof t==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(t))return Date.parse(t+'Z');
  return new Date(t).getTime();
}
function dateOf(t){
  const value=instant(t);
  if(!Number.isFinite(value))return '';
  if(typeof t==='string'&&t.includes('T')&&!/(Z|[+-]\d{2}:?\d{2})$/i.test(t))return t.slice(0,10);
  return fmt.format(value);
}
const day=n=>new Date(n*86400000).toISOString().slice(0,10);
const number=s=>Date.parse(s+'T00:00:00Z')/86400000;
const valid=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&s>='1900-01-01'&&s<'2200'&&Number.isInteger(number(s))&&day(number(s))===s;
const weekday=n=>((n+3)%7+7)%7;
const band=(list,n)=>list.findLast(([min])=>n>=min)[1];
const boost=n=>band(config.boosts,n);
const levels=[null,0];
for(let i=1;i<config.ranks.length;i++){
  const [,a,x]=config.ranks[i-1], [,b,y]=config.ranks[i];
  for(let l=a+1;l<=b;l++)levels[l]=x+Math.round((y-x)*(l-a)/(b-a));
}
const level=x=>levels.findLastIndex(t=>t!==null&&t<=x);
const rank=x=>config.ranks.findLastIndex(r=>r[2]<=x);
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const keyOK=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(s);
function validFact(f){
  if(!f||!keyOK(f.id)||!valid(f.date)||!Number.isSafeInteger(f.at)||dateOf(f.at)!==f.date)return false;
  switch(f.type){
    case 'start':case 'plan':return Array.isArray(f.days)&&f.days.length<=7&&
      f.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6)&&new Set(f.days).size===f.days.length;
    case 'pause':return valid(f.end)&&f.end>=f.date&&config.reasons.includes(f.reason);
    case 'end':return keyOK(f.target);
    case 'athlete':case 'rest':case 'campaign':case 'context':case 'brief':case 'substitute':case 'quest':return true;
    default:return false;
  }
}
// One training day can satisfy one scheduled day. Space flexible targets across the week.
function schedule(s){
  const sessions=s.programs.find(p=>p.id===s.settings.selectedProgramId)?.sessions.filter(x=>x.exercises.length)||[];
  if(!sessions.length)return [];
  if(s.settings.scheduleMode==='flex'){
    const n=Math.min(7,s.settings.days);
    return Array.from({length:n},(_,i)=>Math.ceil((i+1)*7/n)-1);
  }
  return [...new Set(sessions.map(x=>x.weekday))].sort((a,b)=>a-b);
}
function fact(id,type,at,fields={}){
  const f={id,type,at,date:dateOf(at),...fields};
  if(!validFact(f))throw Error('Invalid progression entry. Check the date.');
  return f;
}
  // A recovered conflict copy is not independent proof of a second session.
  function unique(rows){
    const seen=new Set();
    return [...rows].filter(x=>x.id).sort((a,b)=>Number(!!a.syncRecoveredFrom)-Number(!!b.syncRecoveredFrom)||cmp(a.id,b.id))
      .filter(x=>{
        const key=x.syncRecoveredFrom||x.id;
        if(seen.has(key))return false;
        seen.add(key);return true;
      });
  }
function sources(s,lookup,today){
  const buckets=new Map(),best=new Map();
  function add(date,type,id,slot=type,raw=config.rewards[type]){
    if(!valid(date)||date>today)return;
    if(!buckets.has(date))buckets.set(date,new Map());
    const b=buckets.get(date);
    if(!b.has(slot))b.set(slot,{type,id,raw});
  }
  const workouts=unique(s.workouts).filter(w=>w.finishedAt&&valid(dateOf(w.finishedAt))&&dateOf(w.finishedAt)<=today)
    .sort((a,b)=>instant(a.finishedAt)-instant(b.finishedAt)||cmp(a.id,b.id));
  const recordDays=new Map();
  for(const w of workouts){
    const date=dateOf(w.finishedAt),counts=new Map(),marks=new Map(),ranges=new Map();
    for(const x of w.exercises){
      const current=lookup(x.exerciseId),snapshot=x.apProfile||current?.legacyAP;
      const ex=snapshot?{id:x.exerciseId,kind:snapshot.kind,track:snapshot.track}:current;
      if(!ex||!['strength','calisthenics','mobility','power','agility','cardio'].includes(ex.kind))continue;
      for(const set of x.sets){
        if(!set.complete||set.skipped||set.warmup||set.warmUp||set.type==='warmup')continue;
        const metric=ex.track==='time'?+set.durationSec:+set.reps;
        if(!Number.isFinite(metric)||metric<=0)continue;
        if(ex.track==='weight'&&!(Number.isFinite(+set.weight)&&+set.weight>0))continue;
        counts.set(ex.kind,(counts.get(ex.kind)||0)+1);
        if(ex.kind==='mobility')ranges.set(ex.id,(ranges.get(ex.id)||0)+1);
        if(ex.kind==='mobility'||ex.track==='assisted')continue;
        const score=ex.track==='weight'?(+set.weight)*(1+metric/30):metric;
        if(score>0&&Number.isFinite(score))marks.set(ex.id,Math.max(score,marks.get(ex.id)||0));
      }
    }
    const [type,total]=[...counts].sort((a,b)=>b[1]-a[1]||cmp(a[0],b[0]))[0]||[];
    if(!type||total<config.minimumSets)continue;
    if(type==='cardio'&&!(w.durationSec>=config.cardioSeconds))continue;
    const circuit=config.mobilityCircuit;
    const raw=type==='mobility'&&[...ranges.values()].filter(n=>n>=circuit.setsPerMove).length>=circuit.moves?circuit.xp:config.rewards[type];
    add(date,type,w.id,['strength','calisthenics'].includes(type)?'lift':['power','agility'].includes(type)?'speed':type,raw);
    if(!recordDays.has(date))recordDays.set(date,new Set());
    const hits=recordDays.get(date);
    for(const [id,value] of marks){
      const prev=best.get(id);
      if(prev&&prev.date<date&&value>prev.value&&hits.size<config.maxRecords&&!hits.has(id)){
        add(date,'record',w.id+' / '+id,'record'+hits.size);hits.add(id);
      }
      if(!prev||value>prev.value)best.set(id,{value,date});
    }
  }
  for(const [key,type,ok] of [
    ['cardioSessions','cardio',x=>Number.isFinite(x.durationSec)&&x.durationSec>=config.cardioSeconds],
    ['foodLogs','nutrition',x=>Number.isFinite(x.amount)&&x.amount>0&&!!x.foodId&&!!x.meal],
    ['sleepRecords','sleep',x=>x.durationHours>0&&x.durationHours<=24&&x.quality>=1&&x.quality<=5]
  ]){

    for(const x of unique(s[key]))if(ok(x))add(x.date,type,x.id);
  }
  return buckets;
}
function replay(s,lookup,today,projection=0){
  if(!valid(today))throw Error('Unsupported calendar date');
  const facts=(s.progressionFacts||[]).filter(f=>validFact(f)&&f.date<=today).sort((a,b)=>a.at-b.at||cmp(a.id,b.id));
  const start=facts.find(f=>f.type==='start'),origin=number(start?.date||today),until=number(today);
  const plans=new Map(),rests=new Map(),ends=new Map();
  const firstMonday=origin+(7-weekday(origin))%7;
  for(const f of facts){
    const n=number(f.date);
    if(f.type==='plan'&&n>=origin)plans.set(n+7-weekday(n),f.days);
    if(f.type==='rest')rests.set(n,f.id);
    if(f.type==='end'&&!ends.has(f.target))ends.set(f.target,n);
  }
  const pauses=facts.filter(f=>f.type==='pause').map(f=>({...f,last:Math.min(number(f.end),ends.get(f.id)??Infinity)}));
  const buckets=sources(s,lookup,today);
  let balance=0,lifetime=0,peak=0,weeks=0,idle=0,earned=0,low=0,protectedNow=false;
  let days=start?.days||[],due=0,done=0,frozen=false,ratio=null,bonus=0,base=0,capped=0;
  const protectedDates=[],history=[],changes=[],weekly=[],window=[],migration={count:0,xp:0,competitive:0};
  const credited=new Set();
  function award(date,a){
    if(credited.has(a.id))return;
    credited.add(a.id);post(date,'reward/'+a.id,a.type,a.id,a.reward);
  }
  function post(date,slot,type,id,raw,extra=0){
    const before=balance,amount=raw+extra;
    const delta=amount<0?Math.max(-balance,amount):Math.min(amount,config.weekly-earned,levels[100]+config.buffer-balance);
    if(amount>0){
      capped+=Math.max(0,amount-(config.weekly-earned));
      lifetime+=amount;earned+=delta;base+=raw;bonus+=extra;
      if(date<day(origin)){migration.count++;migration.xp+=amount;migration.competitive+=delta;}
    }
    balance+=delta;peak=Math.max(peak,balance);
    const event={key:date+'/'+slot,date,type,id,raw,extra,delta,balance};
    history.push(event);
    if(rank(before)!==rank(balance)){
      const change={...event,from:rank(before),to:rank(balance)};
      changes.push(change);
      if(projection?.onRank)for(const row of projection.onRank(change))award(date,row);
    }
  }
  let earliest=origin;
  for(const key of buckets.keys())earliest=Math.min(earliest,number(key));
  for(const date of projection?.ledger?.keys()||[])earliest=Math.min(earliest,number(date));
  for(let n=earliest;n<=until;n++){
    const date=day(n),wd=weekday(n),live=n>=origin,closed=n<until;
    if(!wd){
      if(plans.has(n))days=plans.get(n);
      due=done=earned=0;frozen=false;
    }
    protectedNow=live&&pauses.some(p=>p.date<=date&&p.last>=n);
    const eligible=n>=firstMonday&&days.length>0;
    const entries=buckets.get(date)||new Map();
    let trained=false;
    for(const [slot,{type,id,raw}] of entries){
      const active=!['nutrition','sleep'].includes(type);
      if(active&&type!=='record')trained=true;
      post(date,slot,type,id,raw,active?Math.round(raw*(boost(weeks)-100)/100):0);
    }
    for(const row of projection?.ledger?.get(date)||[])award(date,row);
    if(!live)continue;
    if(trained)idle=0;
    if(protectedNow){frozen=true;protectedDates.push(date)}
    if(!closed)break;
    const rest=eligible&&done>0&&!protectedNow&&!trained&&!days.includes(wd)&&rests.has(n);
    if(rest)post(date,'rest','recovery',rests.get(n),config.rewards.recovery);
    const inactive=!protectedNow&&!trained&&!rest;
    if(inactive)idle++;
    const penalty=inactive&&idle&&idle%7===0?band(config.decay,idle/7):0;
    if(penalty&&balance)post(date,'decay','Inactivity',idle+' unprotected days · '+penalty+'%',-Math.ceil(balance*penalty/100));
    const scheduled=eligible&&!protectedNow&&days.includes(wd)?1:0;
    const attended=eligible&&!protectedNow&&trained?1:0;
    due+=scheduled;done+=attended;
    window.push({scheduled,attended,week:n-wd,protectedNow,penalty});
    if(window.length>config.maintenanceDays)window.shift();
    const groups=new Map();
    for(const row of window){
      if(!groups.has(row.week))groups.set(row.week,[0,0]);
      const pair=groups.get(row.week);pair[0]+=row.scheduled;pair[1]+=row.attended;
    }
    let need=0,met=0;
    for(const [a,b] of groups.values()){need+=a;met+=Math.min(a,b)}
    ratio=need?100*met/need:null;
    if(ratio===null||ratio>=config.ranks[rank(balance)][3]||protectedNow||penalty)low=0;
    else if(window.length===config.maintenanceDays&&eligible&&!window.some(r=>r.protectedNow||r.penalty)){
      low++;
      if(low>=config.lowDays&&idle<7&&need-met>=2){
        post(date,'maintenance','Low adherence',low+' days below target · '+config.maintenanceLoss+'%',-Math.ceil(balance*config.maintenanceLoss/100));
        low=0;
      }
    }
    if(wd===6){
      if(typeof projection==='number'&&projection&&done&&!frozen)post(date,'projection','Stage C estimate','simulation only',projection);
      const adherence=due?Math.min(100,100*done/due):null;
      weekly.push({date,earned,weeks,adherence,frozen,balance,rolling:ratio,due,done:Math.min(done,due)});
      if(!frozen&&due)weeks=Math.max(0,weeks+band(config.adherence,adherence));
    }
  }
  const target=config.ranks[rank(balance)][3],next=config.boosts.find(([w])=>w>weeks);
  const nextIdle=idle>=20&&(idle+1)%7===0?band(config.decay,(idle+1)/7):0;
  const pending=Math.max(nextIdle,low>=config.lowDays-1&&idle<7?config.maintenanceLoss:0);
  const couldDrop=target>0&&balance-Math.ceil(balance*pending/100)<config.ranks[rank(balance)][2];
  const status=protectedNow?'Protection active':couldDrop?'Demotion pending':
    (ratio!==null&&ratio<target)||idle>=14?'At risk':'Secure';
  return {balance,lifetime,peak,rank:rank(balance),level:level(balance),weeks,boost:boost(weeks),next,
    protectedDates,status,target,ratio,idle,low,history,changes,weekly,base,bonus,capped,migration,earned,days,
    pauses:pauses.filter(p=>p.last>=until&&!ends.has(p.id)),origin:day(origin),
    canRest:done>0&&until>=firstMonday&&days.length>0&&!days.includes(weekday(until))&&!protectedNow&&!rests.has(until)&&
      ![...(buckets.get(today)||[]).keys()].some(k=>!['nutrition','sleep'].includes(k))};
}
// Stage D can subscribe to verified, committed changes. Initial load and replays are silent.
function emitChanges(before,after,receive){
  if(!before)return;
  const known=new Set(before.changes.map(x=>x.key+'/'+x.to));
  for(const event of after.changes)if(!known.has(event.key+'/'+event.to))
    receive({...event,kind:event.to>event.from?'promotion':'demotion'});
}
const api={instant,cmp,weekday,valid,unique,emitChanges,config,levels,level,rank,boost,dateOf,day,number,validFact,fact,schedule,replay};
if(typeof module!=='undefined')module.exports=api;
else root.Ascension=api;
})(globalThis);
