/* Canonical daily evidence and permanent first crossings. No derived balances are stored. */
(function(root){
'use strict';
const node=typeof module!=='undefined',A=node?require('./progression.js'):root.Ascension,
 B=node?require('./athlete.js'):root.Athlete,D=node?require('./athlete-db.js'):root.AthleteDB,
 C=node?require('./rewards-db.js'):root.RewardDB;
const offset=(d,n)=>A.day(A.number(d)+n);
const monday=d=>offset(d,-A.weekday(A.number(d)));
const training=new Set(['strength','calisthenics','mobility','power','agility','cardio']);
function evidence(s,lookup,today,base=A.replay(s,lookup,today),athlete=B.replay(s,lookup,today,base)){
  const days=new Map();
  function at(date){
    if(!days.has(date))days.set(date,{date,types:new Set(),sources:new Set(),models:new Set(),meals:new Set(),work:[],ap:[],cardios:[],trained:false,sessions:0});
    return days.get(date);
  }
  for(const h of base.history){
    const d=at(h.date);
    d.types.add(h.type);
    if(training.has(h.type)){d.trained=true;d.sessions++}
    if(h.raw>0)d.sources.add(h.id);
    d.rank=A.rank(h.balance);
  }
  for(const w of base.weekly){
    const d=at(w.date);d.week=w;
    d.consistency=Math.max(0,w.weeks+(!w.frozen&&w.due?A.config.adherence.findLast(([n])=>w.adherence>=n)[1]:0));
  }
  for(const date of base.protectedDates)at(date).protected=true;
  for(const h of athlete.history){
    const d=at(h.date);d.ap.push(h);
    if(h.exercise){d.models.add(h.model);d.sources.add(h.source)}
  }
  for(const c of A.unique(s.cardioSessions)){
    if(A.valid(c.date)&&c.date<=today&&Number.isFinite(c.durationSec)&&c.durationSec>=A.config.cardioSeconds){
      const d=at(c.date);d.cardios.push(c);d.sources.add(c.id);
    }
  }
  for(const f of A.unique(s.foodLogs))if(f.foodId&&f.meal&&Number.isFinite(f.amount)&&f.amount>0&&A.valid(f.date)&&f.date<=today){
    const d=at(f.date);d.meals.add(f.meal);d.sources.add(f.id);
  }
  for(const w of A.unique(s.workouts)){
    const date=A.dateOf(w.finishedAt);
    if(!w.finishedAt||!A.valid(date)||date>today)continue;
    for(const x of w.exercises){
      const ex=lookup(x.exerciseId),p=x.apProfile||ex?.legacyAP||ex;
      if(!p)continue;
      for(const set of x.sets)if(set.complete&&!set.skipped&&!set.warmUp&&!set.warmup&&set.type!=='warmup'&&
        (p.track==='time'?set.durationSec>0:set.reps>0)&&(p.track!=='weight'||set.weight>0)){
        at(date).work.push({id:w.id,exercise:x.exerciseId,kind:p.kind,track:p.track,set,at:A.instant(w.finishedAt)});
      }
    }
  }
  const facts=(s.progressionFacts||[]).filter(f=>A.validFact(f)&&f.date<=today).sort((a,b)=>a.at-b.at||A.cmp(a.id,b.id));
  const activation=facts.find(f=>f.campaign&&['start','athlete','campaign'].includes(f.type));
  const plans=new Map();
  for(const f of facts)if(f.type==='plan')plans.set(offset(monday(f.date),7),f.days);
  let schedule=facts.find(f=>f.type==='start')?.days||[];
  const first=monday(base.origin)===base.origin?base.origin:offset(monday(base.origin),7);
  for(let n=A.number(first);n<=A.number(today);n+=7){
    const date=A.day(n);schedule=plans.get(date)||schedule;
    for(const wd of schedule){const day=A.day(n+wd);if(days.has(day))at(day).scheduled=true}
  }
  return {s,today,base,athlete,lookup,facts,activation,start:activation?.date||today,days,ordered:[...days.values()].sort((a,b)=>A.cmp(a.date,b.date))};
}
function catalogue(ctx){
  const items=C.definitions.map(def=>({...def,current:0,unlocked:false,permanent:false,date:null,sources:[]}));
  const index=new Map(),sets=new Map(),values={},awards=new Map();
  for(const item of items){
    if(!index.has(item.metric))index.set(item.metric,[]);
    index.get(item.metric).push(item);
  }
  let date,refs;
  function high(k,v){
    for(const item of index.get(k)||[]){
      if(item.unlocked)continue;
      item.current=Math.min(item.target,Math.max(item.current,v));
      if(item.current>=item.target){
        const id='achievement/'+item.id;
        Object.assign(item,{date,unlocked:true,permanent:true,sources:[...refs],historical:date<ctx.start,recognition:date<ctx.start?ctx.start:date});
        if(!awards.has(date))awards.set(date,[]);
        awards.get(date).push({id,type:'achievement',reward:item.reward});
      }
    }
  }
  function count(k,n=1){values[k]=(values[k]||0)+n;high(k,values[k])}
  function distinct(k,id){if(!sets.has(k))sets.set(k,new Set());sets.get(k).add(id);high(k,sets.get(k).size)}
  const distance=new Map(),scores=Object.fromEntries(D.stats.map(k=>[k,0]));
  let last,returned,run=0,streak=0,breakDays=0,lastProtected,weekKey,week;
  for(const d of ctx.ordered){
    date=d.date;refs=d.sources;
    const weekStart=monday(date);
    if(weekStart!==weekKey){weekKey=weekStart;week={models:new Set(),modes:new Set(),food:0,sleep:0,meals:0,mob:0}}
    const n=A.number(date),has=t=>d.types.has(t),model=m=>d.models.has(m);
    if(d.trained){
      count('sessions',d.sessions);distinct('months',date.slice(0,7));
      if(d.scheduled&&!d.protected)count('scheduled');
      if(last!=null&&n-last>=7){
        high('returnDays',1);if(model('mobility'))high('gentle',1);
        if(n-last>=14){returned=weekStart;run=0;streak=0}
      }
      if(!d.protected&&last!=null&&breakDays>=3)high('afterPause',1);
      last=n;breakDays=0;
    }
    if(d.protected){breakDays=lastProtected===n-1?breakDays+1:1;lastProtected=n}
    for(const k of ['nutrition','sleep','recovery','cardio'])if(has(k))count(k);
    if(has('nutrition')&&++week.food===4)count('foodWeeks');
    if(has('sleep')&&++week.sleep===4)count('sleepWeeks');
    if(d.meals.size>=2){count('meals');if(++week.meals===3)count('mealWeeks')}
    if(has('sleep')&&has('nutrition'))count('foodSleep');
    if(has('recovery')){distinct('restWeeks',weekStart);if(has('sleep'))count('sleepRest')}
    for(const m of d.models){
      count(m==='cardio'?'cardioAP':m);distinct('models',m);week.models.add(m);
    }
    if(week.models.size>=4)distinct('varied',weekStart);
    if(model('bodyweight'))distinct('bodyWeeks',weekStart);
    if(model('resistance')){
      distinct('resWeeks',weekStart);
      if(model('bodyweight'))count('bodyLift');
      if(model('mobility'))count('liftMob');
    }
    if(model('power'))distinct('powerWeeks',weekStart);
    if(week.models.has('power')&&week.models.has('agility'))distinct('coordination',weekStart);
    if(model('mobility')){distinct('mobWeeks',weekStart);if(++week.mob===2)count('mobPairs')}
    for(const h of d.ap){
      if(h.exercise&&h.model!=='cardio')distinct('moves',h.exercise);
      const key={resistance:'liftMoves',mobility:'mobMoves',power:'powerMoves',agility:'agiMoves'}[h.model];
      if(key)distinct(key,h.exercise);
      if(h.model==='resistance'&&h.reason==='Improved prior best'){count('liftBest');distinct('liftBestMoves',h.exercise)}
      for(const k of D.stats){scores[k]=B.score(h.active[k]);high(k,scores[k])}
      high('physical',D.keys.filter(k=>scores[k]>=10).length);
      high('hybrid',B.hybrid(scores));
    }
    let improved=false;
    for(const c of d.cardios){
      const km=Number.isFinite(c.distanceKm)&&c.distanceKm>0?c.distanceKm:0;
      count('km',km);count('cardioMinutes',c.durationSec/60);week.modes.add(c.type);
      if(c.type==='Running'){count('running');count('runKm',km);high('runMax',km)}
      if(c.type==='Cycling')count('cycleKm',km);
      const prev=distance.get(c.type);
      if(km>0&&(!prev||km>prev.km)){
        if(prev&&prev.date<date)improved=true;
        distance.set(c.type,{km,date});
      }
    }
    if(improved)count('longer');
    if(week.modes.has('Running')&&week.modes.has('Cycling'))distinct('dualModes',weekStart);
    const w=d.week;
    if(w){
      high('consistency',d.consistency);
      if(returned&&weekStart>=returned&&!w.frozen){
        if(!d.week.due&&!d.trained&&weekStart!==returned&&run===0)returned=null;
        if(returned){
          const attended=ctx.days.get(weekStart)?.trained||[1,2,3,4,5,6].some(i=>ctx.days.get(offset(weekStart,i))?.trained);
          if(attended&&run>=0)high('restart',++run);else run=-1;
          if(w.due&&w.adherence>=100)high('rebuilt',1);
          if(w.due&&w.adherence>=80)high('rally',++streak);
          if(A.number(weekStart)-A.number(returned)>=49)returned=null;
        }
      }
      if(!w.frozen&&w.due){
        if(w.adherence>=80)count('good');
        if(w.adherence>=100)count('full');
      }
    }
  }
  // An upward crossing can trigger another crossing. Every slug can fire once.
  const lost=new Set();
  function onRank(event){
    date=event.date;refs=[event.key];
    if(event.from>event.to&&event.type==='Inactivity'&&event.from>=4)lost.add(event.from);
    if(event.to<=event.from)return [];
    const size=awards.get(date)?.length||0;
    high('rank',event.to);
    if(lost.has(event.to))high('restored',1);
    return (awards.get(date)||[]).slice(size);
  }
  return {items,awards,onRank};
}
function evaluate(ctx,objectives=[]){
  const collection=catalogue(ctx),ledger=new Map(),seen=new Set();
  function enqueue(date,award){
    if(seen.has(award.id))return;
    seen.add(award.id);
    if(!ledger.has(date))ledger.set(date,[]);
    ledger.get(date).push(award);
  }
  for(const [date,events] of collection.awards)for(const e of events)enqueue(date,e);
  for(const o of objectives)if(o.completed)enqueue(o.completed,{id:o.id,type:o.period,reward:o.reward});
  const xp=A.replay(ctx.s,ctx.lookup,ctx.today,{ledger,onRank:collection.onRank});
  const unlocked=collection.items.filter(x=>x.unlocked).sort((a,b)=>A.cmp(b.date,a.date)||A.cmp(a.id,b.id));
  const medals=objectives.filter(x=>x.period==='monthly'&&x.completed).map(o=>({id:'medal/'+o.id,title:o.title,date:o.completed,month:o.start.slice(0,7),difficulty:o.difficulty,icon:'forge/medal/'+o.title+'/'+C.difficulty.indexOf(o.difficulty)}));
  return {xp,athlete:ctx.athlete,items:collection.items,unlocked,medals,objectives,start:ctx.start};
}
function visible(item){
  if(item.secret&&!item.unlocked)return {id:item.id,category:item.category,rarity:item.rarity,tier:item.tier,secret:true,name:'Secret achievement',description:'Discover through normal activity.',icon:'forge/secret'};
  return item;
}
const api={evidence,catalogue,evaluate,visible,monday,offset};
if(node)module.exports=api;else root.Rewards=api;
})(globalThis);
