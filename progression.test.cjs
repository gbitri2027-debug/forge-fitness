const test=require('node:test'), assert=require('node:assert/strict');
const {A,date,entry,fixture,workout,lookup,read,logs}=require('./development/fixtures.cjs');
const train=(s,n)=>{for(let i=0;i<n;i++)s.workouts.push(workout(i));return s};
test('100 unique exact floors, promotion and boost boundaries',()=>{
  for(let i=1;i<=100;i++){
    const x=A.levels[i];assert.equal(A.level(x),i);if(i>1)assert.equal(A.level(x-1),i-1);
  }
  for(const [i,[,l,x]] of A.config.ranks.entries()){
    assert.equal(A.rank(x),i);assert.equal(A.level(x),l);assert.equal(A.rank(x-1),i-1);
  }
  for(const [i,[w,m]] of A.config.boosts.entries()){
    assert.equal(A.boost(w),m);if(i)assert.equal(A.boost(w-1),A.config.boosts[i-1][1]);
  }
});
test('completed work only, shared categories, mixed sessions, daily logs and edits',()=>{
  const s=fixture(),w=workout(0);
  s.workouts=[w,{...w,exercises:[],id:'empty'}];
  for(const bad of [{warmup:true},{complete:false},{skipped:true},{reps:0}]){
    w.exercises[0].sets[0]={complete:true,reps:5,...bad};assert.equal(read(s,0).balance,0);
  }
  w.exercises[0].sets[0]={complete:true,reps:5};
  w.exercises.push(...workout(0,'mobility').exercises);
  assert.equal(read(s,0).balance,30);
  s.workouts=[...['strength','calisthenics','mobility','power','agility'].map(k=>workout(0,k))];
  logs(s,0);logs(s,0);
  s.cardioSessions=[599,600,601].map(n=>({id:String(n),date:date(0),durationSec:n}));
  assert.equal(read(s,0).balance,265);
  s.workouts=[];assert.equal(read(s,0).balance,75);
  s.workouts=[workout(0),workout(0),workout(0,'strength',8,'copy')];assert.equal(read(s,0).balance,175);
});
test('two distinct PRs per day with prior baseline, deleted sources rebuild',()=>{
  const s=fixture();
  for(let i=0;i<2;i++)for(let j=0;j<3;j++)s.workouts.push(workout(i,'strength-'+j,5+i));
  assert.equal(read(s,1).balance,240);
  s.workouts.reverse();assert.equal(read(s,1).balance,240);
  s.workouts.splice(3);assert.equal(read(s,1).balance,100);
});
test('migration is pure, repeatable, without prior streak or decay',()=>{
  const s=fixture();s.workouts=[workout(-900),workout(-3)];const copy=structuredClone(s);
  const a=read(s,0);assert.deepEqual(a,read(copy,0));assert.deepEqual(s,copy);
  assert.equal(a.migration.xp,200);assert.equal(a.balance,200);assert.equal(a.weeks,0);
});
test('closed weeks, plan changes and non-training exclusion',()=>{
  const s=train(fixture([0]),28);
  assert.equal(read(s,27).weeks,3);assert.equal(read(s,28).boost,105);
  s.workouts.push(workout(28));logs(s,28);
  assert.equal(read(s,28).balance,2920);
  s.progressionFacts.push(entry('plan',29,{days:[]}));
  assert.equal(read(s,49).weeks,5);
  for(const [hits,expected] of [[5,5],[4,5],[3,4],[2,2],[1,0],[0,0]]){
    const t=train(fixture([0,1,2,3,4]),28+hits);assert.equal(read(t,35).weeks,expected);
  }
});
test('weekly cap, maximum buffer, all rank transitions, peak, demotion, offline replay and return',()=>{
  const s=train(fixture(),900);
  for(let i=0;i<900;i++)for(const type of ['power','mobility','cardio'])s.workouts.push({...workout(i,type),durationSec:1200});
  const top=read(s,899);
  assert.equal(top.weekly[0].earned,1400);assert.equal(top.balance,A.levels[100]+1400);
  assert.equal(top.level,100);assert.ok(top.lifetime>top.balance);
  assert.deepEqual(top.changes.map(c=>c.to),[1,2,3,4,5,6,7,8,9]);
  const later=read(s,970);assert.equal(later.peak,top.peak);assert.ok(later.rank<9);
  assert.equal(later.lifetime,top.lifetime);assert.deepEqual(later,read(JSON.parse(JSON.stringify(s)),970));
  s.workouts.push(workout(970));assert.ok(read(s,970).balance>later.balance);
});
test('decay compounds once on closed weeks, protection freezes, rest limited',()=>{
  const s=fixture();s.workouts=[workout(-1)];
  assert.equal(read(s,20).balance,100);assert.equal(read(s,21).balance,99);
  assert.equal(read(s,28).balance,97);assert.equal(read(s,35).balance,94);
  assert.deepEqual(read(s,63).history.slice(1).map(h=>h.delta),[-1,-2,-3,-3,-3,-3,-5]);
  s.progressionFacts.push(entry('pause',10,{end:date(30),reason:'Injury'}));
  assert.equal(read(s,29).status,'Protection active');assert.equal(read(s,41).balance,100);
  assert.equal(read(s,42).balance,99);
  s.progressionFacts.push(entry('rest',6),entry('rest',6,{},'second'),entry('rest',13));
  assert.equal(read(s,20).balance,100);
  s.workouts.push(workout(1));
  assert.equal(read(s,20).balance,215);
  assert.equal(read(s,20).idle,7);
});
test('Rome DST and UTC midnight, malformed facts and future records',()=>{
  assert.equal(A.dateOf('2026-03-29T22:00Z'),'2026-03-30');
  assert.equal(A.dateOf('2026-10-25T22:00Z'),'2026-10-25');
  assert.ok(!A.validFact({...entry('rest',0),date:'2026-02-31'}));
  const s=fixture();s.workouts.push(workout(1));assert.equal(read(s,0).balance,0);
});
test('two offline devices converge with independent facts and repeated cloud deliveries',()=>{
  const core=require('./sync-core.mjs');
  const left=train(fixture(),36),right=structuredClone(left);
  left.progressionFacts.push(entry('plan',31,{days:[1,3]}));
  right.progressionFacts.push(entry('pause',33,{end:date(60),reason:'Illness'}));
  const remote=x=>[...core.flatten(x).values()].map(row=>({...row,rev:1,deleted:false}));
  const a=core.makeInitialMerge(left,remote(right),()=>assert.fail()).merged;
  const b=core.makeInitialMerge(right,remote(left),()=>assert.fail()).merged;
  core.applyRecords(a,remote(b));core.applyRecords(a,remote(b));
  assert.equal(a.progressionFacts.length,3);assert.deepEqual(read(a,120),read(b,120));
  assert.equal(read(a,120).history.filter(x=>x.type==='Inactivity').length,6);
});
test('sustained partial maintenance loss requires repeated misses, no idle double charge',()=>{
  const s=fixture([0,1,2,3,4]);
  for(let i=-100;i<0;i++)s.workouts.push(workout(i));
  for(let i=0;i<100;i+=7)s.workouts.push(workout(i));
  assert.equal(read(s,28).balance,10500);
  const a=read(s,100);
  assert.ok(a.history.some(h=>h.type==='Low adherence'));
  assert.ok(!a.history.some(h=>h.type==='Inactivity'));
});
test('conflict forks cannot double credit a moved record or duplicate start events',()=>{
  const s=fixture();s.workouts=[workout(1),{...workout(3),syncRecoveredFrom:'strength1'}];
  assert.equal(read(s,7).balance,100);
  s.progressionFacts.push(entry('start',4,{days:[]}));
  assert.equal(read(s,7).days.length,4);
});
test('loaded work requires weight and timed records need seconds',()=>{
  const s=fixture();s.workouts.push(workout(1));
  const score=track=>A.replay(s,id=>({kind:'strength',id,track}),date(2)).balance;
  assert.equal(score('weight'),0);assert.equal(score('time'),0);
  for(const x of s.workouts[0].exercises[0].sets)Object.assign(x,{weight:10,durationSec:15});
  assert.equal(score('weight'),100);assert.equal(score('time'),100);
});
test('rank hook stays silent on reopening and warns only before a possible drop',()=>{
  const s=fixture(),events=[];
  for(let i=-37;i<0;i++)s.workouts.push(workout(i));
  const before=read(s,0);
  s.cardioSessions.push({id:'c',date:date(-1),durationSec:600});
  const after=read(s,20);
  A.emitChanges(null,after,x=>events.push(x));
  A.emitChanges(before,after,x=>events.push(x));
  A.emitChanges(after,read(s,20),x=>events.push(x));
  assert.equal(events.length,1);assert.equal(events[0].kind,'promotion');
  assert.equal(after.status,'Demotion pending');assert.equal(read(s,21).rank,0);
  assert.equal(A.dateOf('2026-03-29T23:59:00'),'2026-03-29');
});
test('a substantial mobility circuit replaces the base once, excluding warmups, repeats and skipped work',()=>{
 const s=fixture(),w=workout(0,'mobility');
 w.exercises=['mobility-one','mobility-two','mobility-three'].map(id=>workout(0,id).exercises[0]);
 s.workouts=[w,{...w,id:'second'}];
 assert.equal(read(s,0).balance,60);
 const set=w.exercises[2].sets[0];
 set.warmup=true;assert.equal(read(s,0).balance,30);
 set.warmup=false;set.skipped=true;assert.equal(read(s,0).balance,30);
 set.skipped=false;w.exercises[2].exerciseId='mobility-two';assert.equal(read(s,0).balance,30);
});
