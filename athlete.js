/* Stage B. Rebuild AP from evidence. XP is read-only and never a scoring input. */
(function(root){
'use strict';
const node=typeof module!=='undefined',D=node?require('./athlete-db.js'):root.AthleteDB,A=node?require('./progression.js'):root.Ascension;
const {keys,stats}=D;
const names={
 STR:['Rookie Lifter','Lifter','Advanced Lifter','Pro Lifter','Elite Lifter','Iron Master'],
 END:['Rookie Runner','Pacer','Endurance Athlete','Pro Endurance Athlete','Elite Endurance Athlete','Endurance Master'],
 PWR:['Initiate','Striker','Power Athlete','Pro Striker','Elite Striker','Thunderbolt'],
 MOB:['Initiate','Mover','Advanced Mover','Mobility Specialist','Elite Mover','Mobility Master'],
 AGI:['Rookie','Scout','Swift Athlete','Phantom','Elite Phantom','Velocity Master'],
 DIS:['Initiate','Committed','Dedicated','Relentless','Unbreakable','Iron Will'],
 HYB:['Unranked','Hybrid Initiate','Hybrid Athlete','Elite Hybrid','Apex Hybrid','Perfect Hybrid']
};
const rules={divisions:[0,20,40,60,80,95],hybrid:[0,40,60,80,95,100],curve:2.5,
  taper:[[0,100],[4000,90],[9000,70],[16000,43],[22563,20]],
  decay:[[0,0],[21,.5],[31,1],[61,2]],exercise:85,session:360,day:460,perStat:125,week:310,maintenance:15,weeklyMaintenance:30,
  base:{resistance:27,bodyweight:27,mobility:30,power:34,agility:34},max:25000};
const threshold=n=>Math.round(rules.curve*n*n);
const floors=Array.from({length:101},(_,i)=>threshold(i));
const score=ap=>floors.findLastIndex(x=>ap>=x);
const division=(k,n)=>(k==='HYB'?rules.hybrid:rules.divisions).findLastIndex(x=>n>=x);
const title=(k,n)=>names[k][division(k,n)];
const hybrid=values=>Math.min(...stats.map(k=>values[k]??0));
const band=(list,n)=>list.findLast(([x])=>n>=x)[1];
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const positive=x=>Number.isFinite(x)&&x>0;
const mapStats=fn=>Object.fromEntries(stats.map(k=>[k,fn(k)]));
const empty=()=>mapStats(()=>0);
function split(total,vector){
  const shares=vector.map(x=>total*x/100),out=shares.map(Math.floor);
  const order=shares.map((v,i)=>i).sort((a,b)=>(shares[b]-out[b])-(shares[a]-out[a])||a-b);
  for(let i=0,left=total-out.reduce((a,b)=>a+b,0);i<left;i++)out[order[i]]++;
  return out;
}
function movement(p,sets,bw){
  let raw=0,mark=0,n=0,shift=0,volume=0;
  for(const s of sets){
    if(n===D.weights.length)break;
    if(s.complete!==true||s.skipped||s.warmUp||s.warmup||s.type==='warmup')continue;
    const time=p.track==='time',quantity=time?s.durationSec:s.reps;
    if(!positive(quantity)||(!time&&!Number.isInteger(quantity)))continue;
    const reps=Math.min(quantity,20);
    const load=p.track==='weight'?s.weight*(p.convention==='pair'?2:1):0;
    if(p.track==='weight'&&(!positive(s.weight)||!positive(load)))continue;
    volume+=quantity;
    const assistance=p.track==='assisted'&&positive(s.assisted)?s.assisted:0;
    const added=p.track==='bodyweight'&&positive(s.weight)?s.weight:0;
    const relative=positive(bw)?clamp((added-assistance)/bw,-.8,.5):clamp((added-assistance)/100,-.6,.3);
    const difficulty={Beginner:0,Intermediate:.05,Advanced:.10}[p.difficulty];
    let factor=1,performance=time?Math.min(quantity,120):reps;
    switch(p.model){
      case 'resistance':
        factor=.63+.22*Math.min(1,reps/8)+.25*load/(load+30);
        performance=Math.min(load,500)*(1+reps/30);
        shift+=clamp((9-reps)*.9+(load/(load+30)-.5)*4,-7,7);
        break;
      case 'bodyweight':
        factor=.68+.29*Math.min(1,quantity/(time?30:8))+difficulty+.25*relative;
        performance*=1+relative;break;
      case 'mobility':factor=.42+.58*Math.min(1,quantity/(time?30:8));break;
      case 'power':factor=.55+.45*Math.min(1,quantity/(time?20:5));break;
      case 'agility':factor=.5+.5*Math.min(1,quantity/(time?45:8));break;
    }
    const effort=(Number.isFinite(s.rpe)&&s.rpe>=6&&s.rpe<=9)||(Number.isFinite(s.rir)&&s.rir>=1&&s.rir<=4);
    raw+=rules.base[p.model]*factor*D.weights[n++]*(effort?1.02:1);
    mark=Math.max(mark,performance);
  }
  const vector=[...p.vector];
  if(n&&shift&&vector[0]&&vector[1]){
    const move=clamp(Math.round(shift/n),-vector[0],vector[1]);vector[0]+=move;vector[1]-=move;
  }
  // A token rep or a one-second tap must not buy maintenance.
  if(volume<(p.track==='time'?10:3))return {raw:0,mark:0,vector,n:0};
  return {raw:Math.min(raw,rules.exercise),mark,vector,n,meaningful:volume>=(p.track==='time'?30:6)};
}
function cardio(c){
  const p=D.cardio(c.type);
  if(!positive(c.durationSec)||c.durationSec<300)return null;
  const minutes=c.durationSec/60,speed=positive(c.distanceKm)&&p.speed?c.distanceKm*60/minutes:0;
  const pace=speed?Math.min(1,speed/p.speed):0;
  return {p,meaningful:c.durationSec>=600,vector:p.vector,raw:Math.min(120,115*Math.sqrt(Math.min(minutes,45)/35)*p.factor*(.93+.07*pace)),mark:Math.min(90,minutes)*(1+.1*pace)};
}
function collect(s,lookup,today){
  const days=new Map();
  function add(date,row){
    if(!A.valid(date)||date>today)return;
    if(!days.has(date))days.set(date,[]);
    days.get(date).push(row);
  }
  const bodies=A.unique(s.bodyRecords||[]).filter(x=>positive(x.weight)&&A.valid(x.date)).sort((a,b)=>A.cmp(a.date,b.date)||A.cmp(a.id,b.id));
  for(const w of A.unique(s.workouts)){
    if(!w.finishedAt)continue;
    const date=A.dateOf(w.finishedAt);
    if(!A.valid(date)||date>today)continue;
    // Without a measurement timestamp use only a prior date, never a later weigh-in.
    const bw=bodies.findLast(x=>x.date<date&&A.number(date)-A.number(x.date)<=90)?.weight;
    const groups=new Map();
    for(const x of w.exercises){
      const ex=lookup(x.exerciseId),snapshot=x.apProfile||ex?.legacyAP||ex?.ap;
      if(!ex&&!snapshot)continue;
      const p=D.describe(ex||{id:x.exerciseId,name:x.exerciseId},snapshot);
      if(!p)continue;
      // v1.6 had no unit marker. Never double an ambiguous historical entry.
      if(!snapshot&&p.convention==='pair'&&x.apUnit!=='pair')p.convention='total';
      if(!groups.has(p.id))groups.set(p.id,{p,sets:[]});
      groups.get(p.id).sets.push(...x.sets);
    }
    for(const {p,sets} of groups.values()){
      const result=movement(p,sets,bw);
      if(result.n)add(date,{...result,p,id:w.id,at:A.instant(w.finishedAt)});
    }
  }
  for(const c of A.unique(s.cardioSessions)){
    const row=cardio(c);
    if(row)add(c.date,{...row,id:c.id,at:A.instant(c.finishedAt)||0});
  }
  return days;
}
const patterns=[['The Titan','STR','PWR'],['The Spartan','STR','END'],['The Fighter','PWR','AGI','END'],['The Phantom','AGI','MOB']];
function classify(scores,days,runDays,runShare){
  if(days<24)return 'Developing';
  if(hybrid(scores)>=40&&Math.max(...stats.map(k=>scores[k]))-hybrid(scores)<=25)return 'The Hybrid';
  if(scores.END>=40&&runDays>=20&&runShare>=.65&&scores.END>=Math.max(...keys.map(k=>scores[k])))return 'The Marathoner';
  let winner='Developing',best=0;
  for(const [name,...group] of patterns){
    const floor=Math.min(...group.map(k=>scores[k]));
    const value=floor+(group.length===3?4:0);
    if(floor>=30&&value>best){winner=name;best=value}
  }
  return winner;
}
function replay(s,lookup,today,xp=A.replay(s,lookup,today)){
  const facts=(s.progressionFacts||[]).filter(f=>A.validFact(f)&&f.date<=today);
  const start=facts.filter(f=>f.type==='athlete'||(f.type==='start'&&f.apVersion===1)).map(f=>f.date).sort()[0]||today;
  const days=collect(s,lookup,today),protectedDays=new Set(xp.protectedDates),rest=new Set(xp.history.filter(h=>h.type==='recovery').map(h=>h.date));
  const weeks=new Map(xp.weekly.map(w=>[w.date,w])),best=new Map(),history=[],events=[],archetypes=[];
  const active=empty(),lifetime=empty(),peak=empty(),scores=empty(),idle=empty(),migration=empty(),recent=empty();
  let first=A.number(start),weekly=empty(),maintenanceWeek=empty(),carry=empty(),hybridPeak=0,trainingDays=0,runs=0,runningAP=0;
  let archetype='Developing',candidate='',streak=0,misses=0,discipline='No schedule';
  for(const date of days.keys())first=Math.min(first,A.number(date));
  const end=A.number(today);
  function post(date,key,source,exercise,name,amounts,reason,model){
    const delta=empty(),earned=empty(),before={...scores},isHistory=date<start;
    for(const k of stats){
      const value=amounts[k]||0;
      if(!value)continue;
      let net=value;
      if(value>0){
        const hundredths=value*band(rules.taper,active[k])+carry[k];
        net=Math.round(hundredths/100);
        carry[k]=hundredths-net*100;
        lifetime[k]+=net;earned[k]=net;
        if(isHistory)migration[k]+=net;
      }
      const after=clamp(active[k]+net,0,rules.max);
      delta[k]=after-active[k];active[k]=after;
      if(A.number(date)>end-7)recent[k]+=delta[k];
      scores[k]=score(after);peak[k]=Math.max(peak[k],scores[k]);
    }
    const id=date+'/'+key;
    history.push({id,date,source,exercise,name,model,reason,earned,delta,active:{...active},isHistory});
    hybridPeak=Math.max(hybridPeak,hybrid(scores));
    for(const k of [...stats,'HYB']){
      const from=division(k,k==='HYB'?hybrid(before):before[k]),to=division(k,k==='HYB'?hybrid(scores):scores[k]);
      if(from!==to)events.push({id:id+'/'+k+'/'+to,k,date,from,to,kind:to>from?'promotion':'demotion',isHistory});
    }
    return earned;
  }
  for(let n=first;n<=end;n++){
    const date=A.day(n),wd=A.weekday(n),closed=n<end,live=date>=start;
    if(!wd){weekly=empty();maintenanceWeek=empty();carry=empty()}
    const rows=days.get(date)||[],bySession=new Map(),byMove=new Map(),daily=empty(),maintenance=empty(),marks=new Map();
    let used=0,ran=false;
    for(const row of rows.sort((a,b)=>a.at-b.at||A.cmp(a.id,b.id))){
      const {id,p,mark,vector}=row,session=(p.model==='cardio'?'c:':'w:')+id;
      const signature=JSON.stringify([p.id,p.track,p.convention,p.kind,p.version,p.vector]);
      const old=best.get(signature),improved=old>0&&mark>old;
      marks.set(signature,Math.max(marks.get(signature)||0,mark));
      const cap=p.model==='cardio'?120:rules.exercise;
      const points=Math.min(Math.round(row.raw*(improved?1.05:1)),cap-(byMove.get(p.id)||0),rules.session-(bySession.get(session)||0),rules.day-used);
      if(points<=0)continue;
      const splitAP=split(points,vector),amounts={};
      keys.forEach((k,i)=>{
        const value=Math.min(splitAP[i],rules.perStat-daily[k],rules.week-weekly[k]);
        daily[k]+=value;weekly[k]+=value;amounts[k]=value;
        if(row.meaningful){maintenance[k]+=value;maintenanceWeek[k]+=value}
      });
      used+=points;bySession.set(session,(bySession.get(session)||0)+points);byMove.set(p.id,(byMove.get(p.id)||0)+points);
      if(!Object.values(amounts).some(Boolean))continue;
      const earned=post(date,JSON.stringify([session,p.id]),id,p.id,p.name,amounts,improved?'Improved prior best':'Completed work',p.model);
      if(p.id==='cardio-Running'&&p.model==='cardio'){runningAP+=earned.END;ran=true}
    }
    for(const [sig,v] of marks)best.set(sig,Math.max(best.get(sig)||0,v));
    if(Object.values(maintenance).some(v=>v>=rules.maintenance))trainingDays++;
    if(ran)runs++;
    if(!live)continue;
    const paused=protectedDays.has(date)||rest.has(date);
    for(const k of keys){
      if(maintenance[k]>=rules.maintenance||(maintenance[k]>0&&maintenanceWeek[k]>=rules.weeklyMaintenance)){idle[k]=0;continue}
      if(!closed||paused||!active[k])continue;
      idle[k]++;
      const rate=band(rules.decay,idle[k]);
      if(rate&&idle[k]%7===0)post(date,'loss/'+k,null,null,k+' maintenance',{[k]:-Math.ceil(active[k]*rate/100)},idle[k]+' eligible days · '+rate+'%','decay');
    }
    const w=weeks.get(date);
    if(!closed||wd!==6)continue;
    if(w&&w.due&&!w.frozen&&n-6>=A.number(start)){
      const ratio=w.adherence/100;
      misses=ratio<.4?misses+1:0;
      discipline=ratio>=.8?'On target':ratio>=.4?'Building':'Below target';
      const reward=Math.round(ratio*(245+35*(w.rolling??w.adherence)/100+30*Math.min(1,w.weeks/26)));
      const change=misses>=3?-Math.ceil(active.DIS*.01):reward;
      if(change)post(date,'schedule',date,null,'Scheduled week',{DIS:change},w.done+'/'+w.due+' targets · '+(change<0?'sustained misses, 1% loss':'adherence'),'schedule');
    }else if(!w?.due&&!w?.frozen){discipline='No schedule';misses=0}
    if(w?.frozen)continue;
    const next=classify(scores,trainingDays,runs,runningAP/(lifetime.END||1));
    streak=candidate===next?streak+1:1;candidate=next;
    if(streak>=3&&next!==archetype){archetype=next;archetypes.push({date,next})}
  }
  const lowest=hybrid(scores),status=mapStats(k=>protectedDays.has(today)?'Protected':k==='DIS'?discipline:!active[k]?'No active AP':idle[k]>14?'Maintenance due':'Maintained');
  return {active,lifetime,peak,scores,idle,status,history,events,archetypes,archetype,lowest,hybridPeak,migration,recent,start,
    ranks:mapStats(k=>title(k,scores[k])),peakRanks:mapStats(k=>title(k,peak[k])),hybrid:title('HYB',lowest),peakHybrid:title('HYB',hybridPeak)};
}
// Only invoke on a durable local completion. Sync, restore and boot simply replay.
function emitLocal(before,after,source,receive){
  if(!before||!source)return;
  const seen=new Set(before.events.map(x=>x.id));
  const ids=new Set(after.history.filter(h=>h.source===source).map(h=>h.id));
  for(const event of after.events)if(!event.isHistory&&!seen.has(event.id)&&ids.has(event.id.slice(0,event.id.lastIndexOf('/'+event.k+'/'))))receive(event);
}
const api={rules,names,threshold,score,division,title,hybrid,split,movement,cardio,classify,replay,emitLocal};
if(node)module.exports=api;else root.Athlete=api;
})(globalThis);
