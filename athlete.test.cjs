const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const D=require('./athlete-db.js');
const src=fs.readFileSync(__dirname+'/app.js','utf8');
const lib=vm.runInNewContext(src.slice(src.indexOf('const EXERCISES='),src.indexOf('const EQUIPMENT='))+';EXERCISES',{AthleteDB:D});
test('all original movements and drills have explicit valid profiles',()=>{
  assert.equal(lib.length,57);assert.equal(D.table.size,57);
  assert.equal(new Set(lib.map(x=>x.id)).size,57);
  for(const x of lib){
    assert.ok(D.table.has(x.id),x.id);
    const p=D.describe(x);assert.ok(D.validProfile(p),x.id);
    assert.ok(p.name&&p.equipment&&p.primary&&p.primaryStat&&p.model&&p.metrics.length&&p.compare&&p.validation);
    if(!['power','agility'].includes(p.kind))assert.equal(p.vector[2],0);
  }
  for(const mode of Object.keys(D.modes))assert.ok(D.valid(D.cardio(mode).vector));
});
test('custom distributions enforce model restrictions and conventions',()=>{
  const x={kind:'strength',track:'weight',custom:true};
  assert.ok(D.validProfile(D.defaultProfile(x)));
  for(const v of [[100,0,0,0],[90,0,0,0,0],[50,0,50,0,0],[0,0,0,0,100],[101,-1,0,0,0]])
    assert.throws(()=>D.profile(x,v,'pair','bilateral'));
  assert.throws(()=>D.profile(x,[80,20,0,0,0],'seconds','bilateral'));
});
const {state,session,cardio,read,lookup,A,B,entry,date,exercise}=require('./development/athlete-fixtures.cjs');
const calc=(id,sets,bw)=>B.movement(D.describe(lookup(id)),sets,bw);
test('score curve and all division boundaries, including weakest Hybrid',()=>{
  assert.deepEqual([0,20,40,60,80,95,100].map(B.threshold),[0,1000,4000,9000,16000,22563,25000]);
  for(let i=1;i<=100;i++){assert.equal(B.score(B.threshold(i)),i);assert.equal(B.score(B.threshold(i)-1),i-1)}
  for(const k of [...D.stats,'HYB']){
    const ranges=k==='HYB'?B.rules.hybrid:B.rules.divisions;
    ranges.forEach((v,i)=>{
      assert.equal(B.title(k,v),B.names[k][i]);
      if(i)assert.equal(B.division(k,v-1),i-1);
    });
  }
  assert.equal(B.hybrid({STR:100,END:100,PWR:100,MOB:100,AGI:100,DIS:39}),39);
});
test('paired vs total and single load, dynamic split, no inferred power or extra effort premium',()=>{
  const p=D.describe(lookup('db-bench'));
  const calcLoad=(convention,weight,reps=8,rpe)=>B.movement({...p,convention},[{complete:true,reps,weight,rpe}]);
  assert.deepEqual(calcLoad('pair',15),calcLoad('total',30));
  assert.deepEqual(calcLoad('single',15),calcLoad('total',15));
  const heavy=calcLoad('pair',30,5),light=calcLoad('pair',5,18);
  assert.ok(heavy.vector[0]>light.vector[0]);assert.equal(heavy.vector[2],0);
  assert.ok(calcLoad('pair',15,8,10).raw<=calcLoad('pair',15,8,7).raw);
  assert.equal(calcLoad('pair',0).raw,0);
});
test('working sets taper and saturate, assisted resistance and extra load',()=>{
  const raw=n=>calc('pushup',exercise('pushup',n).sets).raw;
  assert.ok(raw(2)-raw(1)>raw(3)-raw(2));assert.equal(raw(5),raw(500));
  const set={reps:8,complete:true};
  for(const flags of [{complete:false},{skipped:true},{warmup:true},{type:'warmup'},{reps:0}])assert.equal(calc('pushup',[{...set,...flags}]).raw,0);
  assert.ok(calc('pushup',[{...set,weight:20}],80).raw>calc('pushup',[set],80).raw);
  assert.ok(calc('assisted-pullup',[{...set,assisted:30}],70).raw<calc('assisted-pullup',[set],70).raw);
});
test('historical weight must precede activity and expire after 90 days',()=>{
  const s=state();session(s,0,['assisted-pullup']).exercises[0].sets.forEach(x=>x.assisted=55);
  const base=read(s,1).active;
  for(const i of [1,-91])s.bodyRecords.push({id:String(i),date:date(i),weight:60});
  assert.deepEqual(read(s,1).active,base);
  s.bodyRecords.push({id:'recent',date:date(-2),weight:60});assert.ok(read(s,1).active.STR<base.STR);
});
test('cardio mode, duration, optional pace and no invented running',()=>{
  const c={type:'Running',durationSec:1800};
  assert.equal(B.cardio({...c,durationSec:299}),null);
  assert.ok(B.cardio(c).raw>B.cardio({...c,type:'Walking'}).raw);
  assert.ok(B.cardio({...c,distanceKm:5}).raw>B.cardio(c).raw);
  assert.ok(B.cardio({...c,distanceKm:1000}).raw<=120);
});
test('mobility, power and coordination respond only to recorded work',()=>{
  const s=state();session(s,0,['hip-flexor']);const a=read(s,0);
  assert.ok(a.active.MOB);assert.equal(a.active.AGI+a.active.PWR,0);
  session(s,1,['box-jump','ladder']);const b=read(s,1);
  assert.ok(b.active.PWR>0&&b.active.AGI>0);
  assert.ok(calc('hip-flexor',[{complete:true,durationSec:30}]).raw>calc('hip-flexor',[{complete:true,durationSec:10}]).raw);
});
test('caps apply across split sessions, duplicate rows and malicious volume',()=>{
  const s=state();
  for(let i=0;i<7;i++){
    const w=session(s,i,lib.map(x=>x.id),10);
    s.workouts.push({...w,id:w.id+'copy'});cardio(s,i);
  }
  const r=read(s,7);
  for(const k of D.keys)assert.ok(r.lifetime[k]<=310);
  const sums=new Map();
  for(const h of r.history.filter(x=>x.model!=='schedule')){
    const sum=Object.values(h.earned).reduce((a,b)=>a+b,0);
    for(const [key,cap] of [[h.date,460],[h.source,360],[h.date+h.exercise,h.model==='cardio'?120:85]]){
      sums.set(key,(sums.get(key)||0)+sum);assert.ok(sums.get(key)<=cap);
    }
  }
});
test('corrections, duplicate conflict records, historical migration and event suppression',()=>{
  const s=state(),w=session(s,-400,['db-bench']);
  const before=structuredClone(s),r=read(s,0);
  assert.deepEqual(s,before);assert.ok(r.migration.STR>0);assert.equal(r.active.STR,r.lifetime.STR);
  assert.equal(r.active.DIS,0);
  s.workouts.push(w,{...w,id:'fork',syncRecoveredFrom:w.id,finishedAt:date(-150)+'T12:00Z'});
  assert.deepEqual(read(s,0),r);
  w.exercises[0].sets=[];assert.equal(read(s,0).active.STR,0);
  s.workouts=[];assert.equal(read(s,0).peak.STR,0);
  B.emitLocal(null,r,w.id,()=>assert.fail());
});
test('discipline uses closed scheduled weeks, independent of workout load and volume',()=>{
  const a=state(),b=state();
  for(const i of [0,2,4]){session(a,i,['db-bench'],2,5);session(b,i,['db-bench','squat'],4,60)}
  assert.equal(read(a,6).active.DIS,0);assert.equal(read(a,7).active.DIS,280);
  assert.equal(read(a,7).active.DIS,read(b,7).active.DIS);
  assert.ok(read(a,28).active.DIS<280);
  a.progressionFacts.push(entry('pause',7,{end:date(35),reason:'Illness'}));
  assert.equal(read(a,28).active.DIS,280);
  a.progressionFacts[0].days=[];assert.equal(read(a,28).active.DIS,0);
});
test('decay is independent, deterministic and paused by protection',()=>{
  const s=state();session(s,-1,['hip-flexor','deep-squat']);
  for(let i=0;i<80;i+=5)session(s,i,['db-bench']);
  const base=read(s,0),later=read(s,70);
  assert.equal(read(s,20).active.MOB,base.active.MOB);
  assert.ok(read(s,21).active.MOB<base.active.MOB);
  assert.equal(later.peak.MOB,base.peak.MOB);assert.equal(later.lifetime.MOB,base.lifetime.MOB);
  assert.deepEqual(later,read(JSON.parse(JSON.stringify(s)),70));
  assert.equal(later.history.filter(x=>x.model==='decay'&&x.delta.MOB<0).length,8);
  s.progressionFacts.push(entry('pause',0,{end:date(80),reason:'Temporary break'}));
  assert.equal(read(s,70).active.MOB,base.active.MOB);
});
test('archetypes require evidence and three consecutive weekly observations',()=>{
  const scores={STR:0,END:0,PWR:0,MOB:0,AGI:0,DIS:10};
  for(const [title,group] of [['Titan',['STR','PWR']],['Spartan',['STR','END']],['Fighter',['PWR','AGI','END']],['Phantom',['AGI','MOB']]]){
    const s={...scores,...Object.fromEntries(group.map(k=>[k,50]))};assert.equal(B.classify(s,30,0,0),'The '+title);
  }
  assert.equal(B.classify({...scores,END:90},50,0,0),'Developing');
  const s=state();for(let i=0;i<21*7;i++)if(i%7<3)cardio(s,i);
  const r=read(s,147);assert.equal(r.archetype,'The Marathoner');
  const first=r.history.find(h=>h.active.END>=4000);assert.ok(A.number(r.archetypes[0].date)-A.number(first.date)>=14);
  s.cardioSessions.forEach(x=>x.type='Cycling');assert.notEqual(read(s,147).archetype,'The Marathoner');
});
test('long balanced replay earns every Hybrid tier, demotes once per threshold and keeps peaks',()=>{
  const {build}=require('./development/athlete-sim.cjs');
  const s=build('Balanced',230);
  const a=read(s,1610),b=read(s,1750);
  assert.equal(a.hybrid,'Perfect Hybrid');
  assert.deepEqual(a.events.filter(e=>e.k==='HYB'&&e.kind==='promotion').map(x=>x.to),[1,2,3,4,5]);
  assert.ok(b.lowest<95);assert.equal(b.peakHybrid,a.hybrid);
  assert.ok(b.events.some(e=>e.k==='HYB'&&e.kind==='demotion'));
  for(const k of D.stats){
    assert.equal(a.peak[k],100);assert.equal(a.active[k],25000);
    assert.ok(a.lifetime[k]>a.active[k]);assert.equal(a.lifetime[k],b.lifetime[k]);
    assert.ok(b.events.some(e=>e.k===k&&e.kind==='demotion'));
  }
  assert.equal(new Set(b.events.map(e=>e.id)).size,b.events.length);
});
test('AP is invariant under XP multiplier changes and replay preserves canonical Stage A',()=>{
  const {build}=require('./development/athlete-sim.cjs'),s=build('Home',8);
  const xp=A.replay(s,lookup,date(56)),copy=structuredClone(xp);
  const first=B.replay(s,lookup,date(56),xp);assert.deepEqual(xp,copy);
  copy.boost=999;copy.balance=999999;assert.deepEqual(first,B.replay(s,lookup,date(56),copy));
});
test('local promotion events exclude reopens, unrelated sessions and migration',()=>{
  const s=state();let prev=read(s,0),received=[];
  for(let i=0;i<32;i++){
    const w=session(s,i,['db-bench','squat']);
    const after=read(s,i);
    B.emitLocal(prev,after,w.id,e=>received.push(e));
    B.emitLocal(after,after,w.id,()=>assert.fail());
    B.emitLocal(prev,after,'other',()=>assert.fail());
    prev=after;
  }
  assert.equal(received.filter(x=>x.k==='STR'&&x.to===1).length,1);
});
test('offline merges and duplicate deliveries preserve canonical AP, peaks and decay',()=>{
  const core=require('./sync-core.mjs');
  const a=state(),b=state();session(a,0,['db-bench','goblet']);session(b,1,['pushup','box-jump']);
  b.progressionFacts.push(entry('pause',5,{end:date(30),reason:'Illness'}));
  const remote=x=>[...core.flatten(x).values()].map(row=>({...row,rev:1,deleted:false}));
  const left=core.makeInitialMerge(a,remote(b),()=>assert.fail()).merged;
  const right=core.makeInitialMerge(b,remote(a),()=>assert.fail()).merged;
  core.applyRecords(left,remote(b));core.applyRecords(left,remote(a));
  assert.deepEqual(read(left,95),read(right,95));
  assert.ok(read(left,95).history.some(x=>x.model==='decay'));
});
test('legacy paired weight is not doubled without explicit evidence',()=>{
  const s=state(),w=session(s,0,['db-bench'],3,20);
  const paired=read(s,0);delete w.exercises[0].apUnit;
  const legacy=read(s,0);
  assert.ok(paired.active.STR>legacy.active.STR);
  w.exercises[0].sets.forEach(x=>x.weight=40);
  assert.deepEqual(read(s,0).active,paired.active);
});
test('token work cannot block maintenance, recovery and signed dates are deterministic',()=>{
  const s=state();session(s,-1,['pushup']);
  for(let i=0;i<30;i++)session(s,i,['pushup'],1,0,1);
  assert.equal(read(s,28).idle.STR,28);
  assert.equal(read(s,28).history.filter(x=>x.delta.STR<0).length,2);
  assert.equal(read(s,28).lifetime.STR,read(s,0).lifetime.STR);
  const q=state();session(q,0,['ladder']).finishedAt='2026-03-29T22:15:00Z';
  const after=B.replay(q,lookup,'2026-03-30');
  assert.equal(after.history.find(h=>h.exercise==='ladder').date,'2026-03-30');
});
test('confirmed rest pauses AP clocks without granting physical or extra discipline AP',()=>{
  const s=state();session(s,0,['db-bench','hip-flexor']);
  const before=read(s,7);
  s.progressionFacts.push(entry('rest',6));
  const after=read(s,7);
  assert.deepEqual(after.active,before.active);assert.equal(after.idle.MOB,before.idle.MOB-1);
});
