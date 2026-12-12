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
const {activate,project,Calendar}=require('./development/rewards-fixtures.cjs');
const active=(r,period)=>r.objectives.filter(x=>x.period===period&&x.status==='Active');
test('calendar is stable within a period, Monday and month boundaries are inclusive',()=>{
  const s=activate(state());
  const a=project(s,0),b=project(s,6),c=project(s,7);
  assert.deepEqual(active(a,'weekly').map(x=>x.id),active(b,'weekly').map(x=>x.id));
  assert.equal(active(c,'weekly').length,2);
  assert.equal(c.objectives.find(x=>x.id===active(a,'weekly')[0].id).status,'Expired');
  assert.equal(active(project(s,26),'monthly')[0].end,'2026-01-31');
  assert.equal(active(project(s,27),'monthly')[0].start,'2026-02-01');
  assert.equal(Calendar.monthEnd('2028-02-15'),'2028-02-29');
  assert.ok(active(a,'daily').length<=3);
});
test('rest, protection and pre-week substitution exclude extra training',()=>{
  const s=activate(state(),['mobility']);
  session(s,0,['cat-cow']);s.progressionFacts.push(entry('rest',1));
  assert.deepEqual(active(project(s,1),'daily').map(x=>x.metric).sort(),['nutrition','recovery'].sort().map(x=>x==='nutrition'&&A.number(date(1))%2?'sleep':x).sort());
  s.progressionFacts.push(entry('pause',2,{end:date(6),reason:'Injury'}),entry('substitute',4),entry('substitute',5));
  const r=project(s,4);
  assert.equal(active(r,'daily').length,1);assert.equal(r.medals.length,0);
  assert.ok(r.objectives.some(x=>x.period==='weekly'&&x.status==='Protected expiration'));
  assert.ok(!r.objectives.some(x=>x.status==='Protected expiration'&&x.completed));
  assert.equal(active(project(s,7),'weekly').at(-1).metric,'nutrition');
});
test('equipment constraints and flex schedule avoid unsupported movement demands',()=>{
  const s=state();s.settings={environment:'home',homeEquipment:['Bodyweight'],selectedProgramId:'p',scheduleMode:'fixed',days:1};
  s.programs=[{id:'p',sessions:[{weekday:1,exercises:[{exerciseId:'db-bench'},{exerciseId:'cat-cow'}]}]}];
  s.goals=[{metric:'cardio'}];
  const p=Calendar.plan(s,lookup);assert.deepEqual(p.focus[1],['mobility']);assert.equal(p.goal,'cardio');
  s.settings.scheduleMode='flex';assert.deepEqual(Calendar.plan(s,lookup).focus,{});
});
test('monthly completion persists, edits correct credits and repeated replay does not farm medals',()=>{
  const s=activate(build('Home',16));const r=project(s,112),again=project(s,112);
  assert.ok(r.medals.length>=3);assert.deepEqual(r.medals,again.medals);
  const claims=r.xp.history.filter(x=>['daily','weekly','monthly','achievement'].includes(x.type));
  assert.equal(claims.length,new Set(claims.map(x=>x.id)).size);assert.ok(claims.every(x=>x.extra===0));
  assert.equal(project(s,250).medals.length,r.medals.length);
  s.workouts=[];assert.equal(project(s,112).medals.length,0);
});
test('historical eligibility never retro-generates earlier challenges',()=>{
  const s=activate(build('Home',8),['resistance'],'',50);
  const r=project(s,51);
  assert.ok(r.objectives.every(o=>o.start>=date(50)));assert.ok(!r.medals.length);
  assert.ok(item(r,'ten').historical);
});
test('high adherence and rank adapt difficulty, weekly limit survives bonus stacking',()=>{
  const r=project(activate(build('Stacking',120)),840);
  assert.ok(r.objectives.some(x=>x.difficulty==='Extreme'));
  assert.ok(r.xp.capped>0&&r.xp.weekly.every(x=>x.earned<=1400));
  assert.equal(r.xp.history.filter(x=>x.type==='monthly').length,r.medals.length);
});
const Q=require('./rewards-quests.js');
const spec=(metric,link='',target=1)=>({name:'Test',description:'Fixture',metric,link,target,unit:Q.metrics[metric][1],due:'',starting:0});
function add(s,i,id,action,data={}){s.progressionFacts.push(entry('quest',i,{action,...data},id))}
test('ten automatic quest metrics, stable history and manual isolation',()=>{
  const s=activate(build('Balanced',32));session(s,2,['pullup']);
  const before=project(s,224);
  const links={reps:'db-bench',weight:'db-bench',attribute:'STR'};
  for(const metric of Object.keys(Q.metrics))add(s,0,metric,'create',{spec:spec(metric,links[metric])});
  const result=project(s,224),quests=Q.quests(result);
  assert.deepEqual(result.xp,before.xp);assert.deepEqual(result.athlete,before.athlete);
  assert.equal(quests.length,11);
  for(const q of quests)assert.equal(!!q.completed,!q.manual,q.metric);
  add(s,4,'step','manual',{quest:'manual',value:1});
  add(s,5,'change','edit',{quest:'manual',spec:{...spec('manual'),name:'Rename'}});
  add(s,6,'hide','archive',{quest:'manual'});
  const manual=Q.quests(project(s,224)).find(x=>x.manual);
  assert.ok(manual.archived);assert.equal(manual.name,'Rename');assert.equal(manual.completed,date(4));
  add(s,7,'unhide','resume',{quest:'manual'});assert.equal(Q.quests(project(s,224)).find(x=>x.manual).status,'Complete');
  add(s,8,'gone','delete',{quest:'manual'});const last=project(s,224);
  assert.equal(Q.quests(last).length,10);assert.deepEqual(last.xp,before.xp);
});
test('quest validation rejects invalid score and manual data, assisted movements never count as unassisted',()=>{
  const s=activate(state());session(s,1,['assisted-pullup']);
  add(s,0,'pull','create',{spec:spec('pullup')});
  assert.equal(Q.quests(project(s,3))[0].completed,null);
  assert.equal(Q.validSpec(spec('attribute','MOB',101)),false);
  assert.equal(Q.validate(entry('quest',0,{action:'manual',quest:'x',value:Infinity})),false);
});
test('event batches are unique, deterministic and silent on boot, migration or identical deliveries',()=>{
  const s=activate(state()),before=project(s,0);
  session(s,0,['db-bench','hip-flexor']);
  const after=project(s,0),now=Date.parse(date(0)+'T13:00Z'),queue=Q.changes(before,after,now);
  assert.equal(queue.length,new Set(queue.map(x=>x.id)).size);
  for(const kind of ['workout-complete','xp-earned','ap-earned','secret','achievement','daily'])
    assert.ok(queue.some(x=>x.type===kind),kind);
  assert.ok(queue.every(x=>x.presentation==='queued'&&x.priority>0));
  assert.deepEqual(Q.changes(null,after,now),[]);
  assert.deepEqual(Q.changes(after,project(s,0),now),[]);
  assert.deepEqual(Q.changes(before,after,now+86400000),[]);
});
test('concurrent clients converge on one calendar and independent quest edits',()=>{
  const core=require('./sync-core.mjs');
  const a=activate(state()),b=structuredClone(a);session(a,0,['db-bench']);cardio(b,0);
  add(a,0,'personal','create',{spec:spec('manual')});add(b,1,'edit','manual',{quest:'personal',value:2});
  const docs=x=>[...core.flatten(x).values()].map(row=>({...row,rev:1,deleted:false}));
  const left=core.makeInitialMerge(a,docs(b),()=>assert.fail()).merged;
  const right=core.makeInitialMerge(b,docs(a),()=>assert.fail()).merged;
  core.applyRecords(left,docs(b));core.applyRecords(left,docs(b));
  const l=project(left,9),r=project(right,9);
  assert.deepEqual(l.xp,r.xp);assert.deepEqual(l.objectives,r.objectives);
  assert.deepEqual(Q.quests(l),Q.quests(r));assert.equal(Q.quests(l)[0].current,2);
});
test('every one of the 100 catalogue requirements is reachable through synthetic activity evidence',()=>{
  const {cases,missing}=require('./development/rewards-coverage.cjs')();
  assert.deepEqual(missing,[]);assert.equal(Object.keys(cases).length,100);
});
test('separated short pauses do not qualify as a continuous protected break',()=>{
  const s=activate(state());session(s,0,['db-bench']);session(s,9,['db-bench']);
  s.progressionFacts.push(entry('pause',1,{end:date(2),reason:'Injury'}),entry('pause',6,{end:date(7),reason:'Injury'}));
  assert.equal(item(read(s,10),'softLanding').current,0);
  s.progressionFacts.at(-1).end=date(8);
  assert.equal(item(read(s,10),'softLanding').current,1);
});
test('replaying an earlier calendar and reopening restores the same credits',()=>{
  const s=activate(build('Home',16)),a=project(s,112);
  project(s,5);
  assert.deepEqual(project(s,112).xp.history,a.xp.history);
});

test('E2 monthly history references the registered artwork at its actual difficulty',()=>{
 const V=require('./visual.js'),r=project(activate(build('Balanced',60)),420);
 assert.ok(r.medals.length);
 for(const m of r.medals){
  assert.ok(V.registry.has(m.icon));assert.equal(V.medalArt(m),V.svg(m.icon.slice(6)));
 }
});
