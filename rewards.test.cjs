const test=require('node:test'),assert=require('node:assert/strict');
const A=require('./progression.js'),B=require('./athlete.js'),C=require('./rewards-db.js'),R=require('./rewards.js');
const {state,session,cardio,lookup,date,entry}=require('./development/athlete-fixtures.cjs');
const {build}=require('./development/athlete-sim.cjs'),{logs}=require('./development/fixtures.cjs');
const context=(s,i)=>R.evidence(s,lookup,date(i)),read=(s,i)=>R.evaluate(context(s,i));
const item=(r,id)=>r.items.find(x=>x.id===id);
test('100 distinct definitions with five exact rarity counts and ten concealed discoveries',()=>{
  const all=C.definitions;
  assert.equal(all.length,100);
  for(const key of ['id','name','description','icon'])assert.equal(new Set(all.map(x=>x[key])).size,100);
  assert.deepEqual(C.rarities.map(t=>all.filter(x=>x.rarity===t).length),[25,30,25,15,5]);
  assert.equal(new Set(all.map(x=>x.category)).size,12);
  for(const x of all)assert.ok(x.target>0&&x.metric&&x.version===1&&x.reward===C.rewards.achievement[x.tier]);
  const secrets=read(state(),0).items.filter(x=>x.secret);assert.equal(secrets.length,10);
  for(const x of secrets){const v=R.visible(x);assert.ok(!v.target&&!v.metric&&!v.current);assert.notEqual(v.name,x.name)}
});
test('migration and stable slot replay use legitimate activities once, corrections rebuild',()=>{
  const s=state();const w=session(s,-400,['db-bench','hip-flexor']);
  s.workouts.push(w,{...w,id:'copy',syncRecoveredFrom:w.id});const before=structuredClone(s);
  const a=read(s,1);assert.deepEqual(a,read(s,1));assert.deepEqual(s,before);
  assert.equal(item(a,'ten').current,1);assert.equal(item(a,'spark').date,date(-400));
  assert.equal(item(a,'spark').historical,true);assert.equal(R.visible(item(a,'bookends')).name,'Bookends');
  assert.equal(a.xp.history.filter(x=>x.id==='achievement/spark').length,1);
  assert.equal(a.xp.history.filter(x=>x.type==='achievement').every(x=>!x.extra),true);
  w.exercises=[];assert.equal(read(s,1).unlocked.length,0);
  s.workouts=[];assert.equal(read(s,1).xp.lifetime,0);
});
test('running achievements require actual running distance, no sprint inference',()=>{
  const s=state();cardio(s,0,'Cycling',180);assert.equal(item(read(s,1),'marathon').unlocked,false);
  cardio(s,1,'Running',180);assert.equal(item(read(s,2),'marathon').unlocked,false);
  s.cardioSessions[1].distanceKm=42.195;
  const r=read(s,2);assert.equal(item(r,'marathon').date,date(1));assert.equal(item(r,'burst').unlocked,false);
});
test('demotions, lost boosts and inactivity leave historical titles intact without circular awards',()=>{
  const s=build('Balanced',210);const a=read(s,1470),b=read(s,1800);
  assert.ok(item(a,'form').unlocked&&item(a,'ascend').unlocked);
  assert.ok(b.xp.rank<a.xp.rank&&b.athlete.lowest<100);
  for(const x of a.unlocked)assert.equal(item(b,x.id).date,x.date);
  const rewards=b.xp.history.filter(h=>h.type==='achievement');
  assert.equal(rewards.length,b.unlocked.length);assert.equal(new Set(rewards.map(x=>x.id)).size,rewards.length);
  assert.ok(b.xp.weekly.every(w=>w.earned<=1400));
  assert.deepEqual(a.athlete.active,B.replay(s,lookup,date(1470)).active);
});
test('no historical schedule invention, no food restriction targets or endless comeback farming',()=>{
  const s=state();s.progressionFacts[0].days=[];
  for(const i of [0,20,40,60]){session(s,i,['pushup']);logs(s,i)}
  const r=read(s,63);assert.equal(item(r,'cadence').current,0);assert.ok(item(r,'fuel').unlocked);
  assert.equal(r.xp.history.filter(x=>x.id==='achievement/return').length,1);
});
