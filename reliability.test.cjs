// Run with node --test reliability.test.cjs. No Firebase credentials or network.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const core=require('./sync-core.mjs');
function harness(){
  const nodes={'#app':{},'#import-file':{addEventListener(){}}};
  const context=vm.createContext({
    window:{scrollTo(){}},navigator:{onLine:true},location:{protocol:'file:'},
    document:{querySelector:s=>nodes[s],querySelectorAll:()=>[],addEventListener(){},
      createElement:()=>({setAttribute(){}}),body:{append(){}}},
    setTimeout(){},clearTimeout(){},setInterval(){},structuredClone,crypto:require('node:crypto').webcrypto,
    FormData:class{constructor(form){this.entries=()=>Object.entries(form.data)}},confirm:()=>true
  });
  const run=script=>vm.runInContext(script,context);
  for(const name of ['nutrition-core.js','nutrition-ui.js','app.js'])
    run(source(name).replace('window.FORGE_HOST.ready=init();',''));
  const transactions=[];
  context.mockDB={transaction(){
    const writes={};
    const tx={writes,objectStore:()=>({put:(v,k)=>{writes[k]=structuredClone(v)}}),abort(){tx.onabort()}};
    transactions.push(tx);
    return tx;
  }};
  run('db=mockDB');
  return {run,nodes,transactions,context,host:context.window.FORGE_HOST};
}
function syncHarness(host){
  const c=vm.createContext({...core,window:{FORGE_HOST:host},crypto:require('node:crypto').webcrypto,
    navigator:{onLine:true},document:{querySelector:()=>null},clearTimeout(){},setTimeout(){},structuredClone});
  const run=script=>vm.runInContext(script,c);
  run(source('sync-client.mjs').split("document.addEventListener('click',handleAction)")[0]
    .replace(/^import .*$/m,''));
  run('meta={enabled:true,pending:{},baseline:{},conflicts:{}}');
  return {run,c};
}
test('local edits enqueue a snapshot immediately and wait for transaction completion',async()=>{
  const {run,transactions,host}=harness();
  run('state.settings.days=5;save();state.settings.days=6;save()');
  assert.deepEqual(transactions.map(t=>t.writes.state.settings.days),[5,6]);
  transactions[0].oncomplete();
  let complete=false;
  const wait=host.durable().then(()=>complete=true);
  await Promise.resolve();
  assert.equal(complete,false);
  transactions[1].oncomplete();await wait;assert.equal(complete,true);
});
test('atomic restore abort leaves both live records and artwork untouched',async()=>{
  const {run,transactions,host}=harness();
  run("exerciseIllustrations.old='original'");
  const change=run("replaceLocal({...state,bodyRecords:[{id:'new'}]},{new:'updated'})");
  assert.deepEqual(Object.keys(transactions[0].writes).sort(),['exerciseIllustrations','state','syncCheckpoint']);
  transactions[0].abort();
  await assert.rejects(change,/aborted/);
  assert.equal(host.getState().bodyRecords.length,0);
  assert.equal(run('exerciseIllustrations.old'),'original');
  assert.equal(host.checkpoint(),null);
  const retry=run('replaceLocal({...state,days:2})');
  transactions[1].oncomplete();await retry;
  assert.equal(run('exerciseIllustrations.old'),'original');
  assert.equal(host.checkpoint(),transactions[1].writes.syncCheckpoint);
});
test('failed local write prevents pending sync metadata from committing',async()=>{
  const {run,transactions,host}=harness(),sync=syncHarness(host);
  sync.run('let wrote=false;putMeta=()=>{wrote=true}');
  run('save()');
  const write=sync.run('saveMeta()');
  transactions[0].abort();
  await assert.rejects(write,/aborted/);
  assert.equal(sync.run('wrote'),false);
});
test('cloud pull advances baseline only after local commit, never on abort',async()=>{
  const {transactions,host,context}=harness(),sync=syncHarness(host);
  context.window.FORGE_SYNC=sync.c.window.FORGE_SYNC;
  sync.run("let written;putMeta=x=>{written=x};fetchCloud=async()=>[{kind:'bodyRecords',entityId:'b',value:{date:'2026-01-01',weight:81},rev:2,deleted:false}]");
  const pull=sync.run('pull()');
  await new Promise(setImmediate);
  assert.equal(sync.run('written'),undefined);
  assert.equal(sync.run("meta.baseline['bodyRecords::b']"),undefined);
  transactions[0].abort();await assert.rejects(pull,/aborted/);
  assert.equal(sync.run("meta.baseline['bodyRecords::b']"),undefined);
  const retry=sync.run('pull()');await new Promise(setImmediate);
  transactions[1].oncomplete();await retry;
  assert.equal(sync.run("written.baseline['bodyRecords::b'].rev"),2);
  assert.equal(sync.run('written.checkpoint'),host.checkpoint());
  assert.equal(host.getState().bodyRecords[0].weight,81);
});
test('interrupted restore forces review instead of replaying obsolete pending items',async()=>{
  const {run,host,transactions}=harness(),sync=syncHarness(host);
  const restore=run('replaceLocal(defaultState())');transactions[0].oncomplete();await restore;
  sync.run("readMeta=async()=>({enabled:true,uid:'test',pending:{old:{}},baseline:{},conflicts:{}});putMeta=()=>{}");
  await sync.run("startUserSession({uid:'test'})");
  assert.equal(sync.run('meta.enabled'),false);
  assert.equal(sync.run('statusLabel'),'Review first sync');
  assert.throws(()=>sync.run('activeSync=Promise.resolve();beginRestore()'),/in progress/);
});
test('valid v1.5 records round-trip, malformed nested records and duplicate IDs fail',()=>{
  const {run,context}=harness();
  const doc=structuredClone(run(`(()=>{
    const data=defaultState(),plan=homeWeeklyProgram(),x=sessionToActive(plan.sessions[0].exercises[0]);
    data.programs.push(plan,generateProgram(4,60,'gym','beginner'));
    data.workouts.push({id:'w',name:'A',startedAt:now(),finishedAt:now(),durationSec:80,exercises:[x]});
    data.foodLogs.push({id:'f',date:day(),meal:'Lunch',foodId:'f-chicken',amount:100,unit:'g'});
    data.savedMeals.push({id:'m',name:'Lunch',items:[{foodId:'f-chicken',amount:100,unit:'g'}]});
    data.bodyRecords.push({id:'b',date:day(),weight:80});
    data.sleepRecords.push({id:'s',date:day(),durationHours:8,quality:4});
    data.cardioSessions.push({id:'c',date:day(),type:'Run',route:[],distanceKm:2,durationSec:700});
    return {app:'FORGE',schemaVersion:1,data};
  })()`));
  context.doc=doc;
  assert.deepEqual(structuredClone(run('validateBackup(doc)')),doc.data);
  for(const corrupt of [
    d=>d.workouts.push(d.workouts[0]),d=>d.workouts[0].exercises[0].sets[0].rpe=25,
    d=>d.programs[0].sessions[0].exercises[0].sets=1e8,d=>d.bodyRecords[0].date='2026-02-31',
    d=>d.foodLogs[0].amount=-1,d=>d.savedMeals[0].items[0].smart={range:{}},
    d=>d.settings.targets.protein=-1,d=>d.settings.days=0,d=>d.sleepRecords[0].quality=9,
    d=>d.cardioSessions[0].route.push({lat:100}),d=>d.activeWorkout={exercises:[]}
  ]){
    context.doc=structuredClone(doc);corrupt(context.doc.data);
    assert.throws(()=>run('validateBackup(doc)'),/Invalid backup/);
  }
  context.doc=doc;doc.exerciseIllustrations={a:'javascript:bad'};
  assert.throws(()=>run('validateBackup(doc)'),/illustration/);
});
test('set edits, completion and finishing enforce numeric ranges',()=>{
  const {run}=harness();
  run(`let x=sessionToActive(newSessionExercise('db-bench')),row=x.sets[0],dataset={ex:x.uid,set:row.id};
    state.activeWorkout={id:'w',name:'Test',startedAt:now(),exercises:[x]}`);
  for(const [key,value] of [['rpe',25],['rir',11],['assisted',-1],['weight',2.2],['reps',1.2],['durationSec',-1]]){
    assert.ok(run(`fieldError('${key}',${value})`));
  }
  run("onInput({target:{dataset:{...dataset,field:'rpe'},value:'25'}})");
  assert.equal(run('row.rpe'),'');
  assert.equal(run("row.rpe=25;setDone({dataset});row.complete"),false);
  assert.equal(run("row.rpe=8.5;setDone({dataset});row.complete"),true);
  assert.equal(run("row.rir=20;finishWorkout();state.workouts.length"),0);
});
test('clearing waist removes the property without replacing ID or metadata',()=>{
  const {run,host}=harness();
  run(`state.bodyRecords=[{id:'b',weight:80,waist:90,custom:true}];
    onSubmit({preventDefault(){},target:{closest:()=>({dataset:{form:'body-save'},
      data:{id:'b',date:'2026-01-01',weight:'81',waist:''}})}})`);
  assert.deepEqual(host.getState().bodyRecords,[{id:'b',date:'2026-01-01',weight:81,custom:true}]);
});
test('status updates refresh only sync panel and a rerender restores edited fields',()=>{
  const {run,nodes,context,host}=harness();
  context.window.FORGE_SYNC={panelHTML:()=>'<div>Synced</div>'};
  nodes['#forge-sync-panel']={contains:()=>false};
  const input={name:'days',value:'6',dataset:{},form:{dataset:{form:'settings'}}};
  const controls=[input];controls.namedItem=()=>input;
  nodes['form[data-form="settings"]']={elements:controls};
  context.input=input;
  run("screen='settings';markPreference(input)");
  host.refresh();assert.equal(nodes['#forge-sync-panel'].outerHTML,'<div>Synced</div>');
  assert.equal(nodes['#app'].innerHTML,undefined);
  run("layout=()=>{input.value='4'};render()");
  assert.equal(input.value,'6');
});
test('rules template restricts both paths to authenticated owner and denies hard deletes',()=>{
  const rules=source('firestore.rules');
  assert.match(rules,/request.auth != null &&\s*request.auth.uid == '[^']+'/);
  assert.equal(rules.match(/owner\(\) && request.auth.uid == userId/g)?.length,4);
  assert.match(rules,/allow delete: if false/);
  assert.match(rules,/allow read, write: if false/);
});
test('a stale queued edit is paused before it can overwrite newer local data',async()=>{
  const {host}=harness(),sync=syncHarness(host);
  sync.run("meta.pending['settings::singleton']={value:{days:2},deleted:false};putMeta=()=>{}");
  assert.equal(await sync.run('recoverOfflineChanges()'),false);
  assert.equal(sync.run('meta.enabled'),false);
});
test('successful import waits for storage, then pauses sync, preserving art on older backups',async()=>{
  const {context,run,transactions,host}=harness();
  const events=[];
  context.window.FORGE_SYNC={beginRestore:()=>events.push('lock'),endRestore:()=>events.push('unlock'),
    onBackupRestored:()=>events.push('review')};
  const restore=run(`exerciseIllustrations.old='original';
    handleImport({target:{files:[{text:async()=>JSON.stringify({app:'FORGE',schemaVersion:1,data:defaultState()})}]}})`);
  await new Promise(setImmediate);
  assert.deepEqual(events,['lock']);
  assert.equal(host.checkpoint(),null);
  transactions[0].oncomplete();await restore;
  assert.deepEqual(events,['lock','review','unlock']);
  assert.equal(run('exerciseIllustrations.old'),'original');
});
