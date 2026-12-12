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
  for(const name of ['progression.js','athlete-db.js','athlete.js','athlete-ui.js','rewards-db.js','rewards.js','rewards-calendar.js','rewards-quests.js','visual.js','motion.js','motion-results.js','rewards-ui.js','progression-ui.js','nutrition-core.js','nutrition-ui.js','app.js'])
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
function syncHarness(host,config=null){
  const c=vm.createContext({...core,window:{FORGE_HOST:host,FORGE_FIREBASE_CONFIG:config},btoa,crypto:require('node:crypto').webcrypto,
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

test('release: edit completed history by stable ID and retain duration, effort and PRs',()=>{
  const {run,host}=harness();
  run(`function click(action,data={}){btnClick({target:{closest:()=>({dataset:{action,...data}})}})}
    quickStart();click('picker-add',{exercise:'db-bench'});
    const ex=state.activeWorkout.exercises[0],set=ex.sets[0],target={ex:ex.uid,set:set.id};
    function enter(field,value){onInput({target:{dataset:{...target,field},value:String(value)}})}
    enter('reps',8);enter('weight',22.5);enter('rpe',8.5);enter('rir',2);
    click('set-done',target);`);
  assert.ok(host.getState().activeWorkout.restUntil>Date.now());
  run("click('rest-skip');finishWorkout()");
  const old=host.getState().workouts[0];
  assert.equal(run('derivePRs().length'),0);
  run("click('workout-history-edit',{id:state.workouts[0].id});enter('reps',9);finishWorkout()");
  const current=host.getState().workouts;
  assert.equal(current.length,1);
  assert.equal(current[0].id,old.id);
  assert.equal(current[0].durationSec,old.durationSec);
  assert.equal(current[0].finishedAt,old.finishedAt);
  const {reps,weight,rpe,rir}=current[0].exercises[0].sets[0];
  assert.deepEqual([reps,weight,rpe,rir],[9,22.5,8.5,2]);
  run("quickStart();click('picker-add',{exercise:'db-bench'});Object.assign(state.activeWorkout.exercises[0].sets[0],{weight:25,reps:9,complete:true});finishWorkout()");
  assert.ok(run('derivePRs().some(p=>p.metric==="weight"&&p.value===25)'));
  assert.ok(run('analyticsPage().includes("Latest record")'));
});
test('release: manual cardio, overnight sleep, settings, body and food survive JSON export',async()=>{
  const {run,context,host}=harness();
  let download;
  context.Blob=Blob;
  context.URL={createObjectURL:blob=>{download=blob;return 'blob:test'}};
  context.document.createElement=()=>({click(){},remove(){},setAttribute(){}});
  run(`function submit(form,data){
    onSubmit({preventDefault(){},target:{closest:()=>({dataset:{form},elements:[],data:{date:day(),...data}})}})
  }
  submit('cardio-save',{type:'Running',minutes:32,distanceKm:5});
  submit('sleep-save',{mode:'detailed',bedtime:'23:30',wakeup:'07:00',quality:4});
  submit('settings',{days:5,restSeconds:75,environment:'home',experience:'intermediate',scheduleMode:'flex'});
  submit('body-save',{weight:82,waist:88});
  submit('nutrition-save',{foodId:'f-chicken',meal:'Lunch',amount:150,unit:'g'});
  state.programs.push(homeWeeklyProgram());
  exerciseIllustrations['db-bench']='data:image/jpeg;base64,YQ==';
  exportBackup()`);
  const original=host.getState();
  assert.equal(original.cardioSessions[0].durationSec,1920);
  assert.equal(original.sleepRecords[0].durationHours,7.5);
  assert.equal(original.settings.restSeconds,75);
  assert.equal(original.bodyRecords[0].waist,88);
  assert.equal(original.foodLogs[0].snapshot.kcal,165);
  context.backup=JSON.parse(await download.text());
  assert.deepEqual(structuredClone(run('validateBackup(backup)')),original);
  assert.equal(context.backup.exerciseIllustrations['db-bench'],'data:image/jpeg;base64,YQ==');
});
test('release: WebP upload pipeline writes JPEG only on completion (mock canvas and storage)',async()=>{
  const {context,run,transactions}=harness();
  let revoked=false;
  context.URL={createObjectURL:()=> 'blob:test',revokeObjectURL:()=>{revoked=true}};
  context.Image=class{set src(value){this.naturalWidth=2400;this.naturalHeight=1200;this.onload()}};
  context.document.createElement=name=>name==='canvas'?{
    getContext:()=>({drawImage(){},fillRect(){}}),
    toDataURL(type){assert.equal(type,'image/jpeg');assert.equal(this.width,1200);return 'data:image/jpeg;base64,YQ=='}
  }:{setAttribute(){}};
  const upload=run("handleIllustrationFile({dataset:{exerciseId:'db-bench'},files:[{type:'image/webp',size:512}]})");
  await new Promise(setImmediate);
  assert.equal(run("exerciseIllustrations['db-bench']"),undefined);
  transactions[0].oncomplete();await upload;
  assert.ok(revoked);assert.match(run("illustrationPanel(exercise('db-bench'))"),/exercise-art/);
  await assert.rejects(run("compressIllustration({type:'image/svg+xml'})"),/WebP/);
});
test('release: Keep mine uses the latest edit made while a conflict was on screen',async()=>{
  const {run,host}=harness(),sync=syncHarness(host);
  run("state.bodyRecords=[{id:'b',weight:82}]");
  sync.run(`putMeta=()=>{};meta.conflicts['bodyRecords::b']={
    kind:'bodyRecords',entityId:'b',local:{id:'b',weight:80},remote:{id:'b',weight:81},remoteRev:2};
    meta.pending['bodyRecords::b']={value:{id:'b',weight:82},deleted:false,baseRev:1}`);
  await sync.run("resolveConflict('bodyRecords::b','local')");
  assert.equal(sync.run("meta.pending['bodyRecords::b'].value.weight"),82);
});
test('release: a transient metadata failure can be retried without another edit',async()=>{
  const {host}=harness(),sync=syncHarness(host);
  sync.run("let attempts=0;putMeta=()=>{if(++attempts===1)throw Error('interrupted')}");
  await assert.rejects(sync.run("saveMeta()"),/interrupted/);
  await sync.run("awaitMetadata()");
  assert.equal(sync.run('attempts'),2);
});
test('release: offline boot keeps v1 stores, preferences, current workout and illustration (simulated IDB)',async()=>{
  const {run,context,host}=harness();
  const saved=run(`({...defaultState(),settings:{...defaultState().settings,restSeconds:105},
    activeWorkout:{id:'local',name:'Offline',startedAt:now(),exercises:[sessionToActive(newSessionExercise('pushup'))]},
    bodyRecords:[{id:'one',date:day(),weight:82}]})`);
  const store=new Map([['state',structuredClone(saved)],['exerciseIllustrations',{'db-bench':'data:image/jpeg;base64,YQ=='}]]);
  function success(result){const req={result};queueMicrotask(()=>req.onsuccess());return req;}
  context.window.indexedDB=context.indexedDB={open(name,version){
    assert.equal(name,'forge-fitness-db');assert.equal(version,1);
    return success({transaction(name,mode){
      assert.equal(name,'kv');
      const staged=new Map(),tx={objectStore:()=>({get:key=>success(structuredClone(store.get(key))),
        put:(v,k)=>staged.set(k,structuredClone(v))})};
      if(mode==='readwrite')queueMicrotask(()=>{staged.forEach((v,k)=>store.set(k,v));tx.oncomplete()});
      return tx;
    }});
  }};
  context.navigator.onLine=false;
  await run('init()');
  const migrated=host.getState();
  assert.equal(migrated.progressionFacts.length,1);
  assert.equal(migrated.progressionFacts[0].type,'start');
  assert.deepEqual({...migrated,progressionFacts:[]},structuredClone(saved));
  run("state.activeWorkout.exercises[0].sets[0].reps=12;save()");
  await host.durable();
  await run('state=defaultState();init()');
  assert.deepEqual(host.getState().progressionFacts,migrated.progressionFacts);
  assert.equal(host.getState().activeWorkout.exercises[0].sets[0].reps,12);
  assert.equal(host.getState().settings.restSeconds,105);
  assert.equal(run("exerciseIllustrations['db-bench']"),'data:image/jpeg;base64,YQ==');
  assert.deepEqual(host.getState().bodyRecords,structuredClone(saved.bodyRecords));
});
test('release: simulated sign-in, offline queue, lost acknowledgement and reconnect preserve a single ID',async()=>{
  const {run,host}=harness();
  const sync=syncHarness(host,{apiKey:'mock',projectId:'mock',authDomain:'mock',appId:'mock'});
  sync.run(`
    let signedIn=false,attempt=0,stored=null,writes=0;
    auth={};user={uid:'synthetic'};meta.uid=user.uid;meta.deviceId='mock-device';
    putMeta=()=>{};fetchCloud=async()=>stored?[stored]:[];
    class FormData {get(key){return key==='email'?'test@example.invalid':'synthetic'}}
    fns={signInWithEmailAndPassword:async()=>{signedIn=true},doc:(_db,...path)=>path.join('/'),
      serverTimestamp:()=>0,setDoc:async()=>{},runTransaction:async(_,fn)=>{
        const result=await fn({get:async()=>({exists:()=>!!stored,data:()=>stored}),
          set:(ref,value)=>{stored=value;writes++}});
        if(!attempt++)throw Error('acknowledgement lost');
        return result;
      }};
  `);
  await sync.run("handleForm({preventDefault(){},target:{closest:()=>({dataset:{syncForm:'login'},querySelector:()=>null,reset(){}})}})");
  assert.equal(sync.run('signedIn'),true);
  sync.c.navigator.onLine=false;
  run("state.bodyRecords.push({id:'b',date:'2026-01-01',weight:82})");
  sync.run("updatePending([{key:'bodyRecords::b',kind:'bodyRecords',entityId:'b',value:host.getState().bodyRecords[0],deleted:false}])");
  await sync.run('syncNow()');assert.equal(sync.run('writes'),0);
  sync.c.navigator.onLine=true;
  await sync.run('syncNow()');
  assert.equal(sync.run("statusLabel"),'Sync error');
  assert.equal(sync.run("meta.pending['bodyRecords::b'].value.weight"),82);
  assert.equal(host.getState().bodyRecords.length,1);
  await sync.run('syncNow()');await sync.run('syncNow()');
  assert.equal(sync.run('statusLabel'),'Synced');
  assert.equal(sync.run('writes'),1);
  assert.equal(sync.run('Object.keys(meta.pending).length'),0);
  assert.equal(host.getState().bodyRecords.length,1);
  assert.equal(host.getState().bodyRecords[0].weight,82);
});
test('release: wrong-account session never enables writes',async()=>{
  const {host}=harness(),sync=syncHarness(host);
  sync.run("readMeta=async()=>({enabled:true,uid:'first',pending:{},conflicts:{},baseline:{}})");
  await sync.run("startUserSession({uid:'second'})");
  assert.equal(sync.run('statusLabel'),'Account mismatch');
  assert.equal(sync.run('enabled'),false);
});
test('release: restore historical v1.5 fractional loads without rounding',()=>{
  const {run}=harness();
  const weight=run(`(()=>{
    const data=defaultState(),exercise=sessionToActive(newSessionExercise('db-bench'));
    Object.assign(exercise.sets[0],{weight:11.25,reps:8,complete:true});
    data.workouts=[{id:'legacy',startedAt:now(),finishedAt:now(),durationSec:120,name:'Legacy',exercises:[exercise]}];
    return validateBackup({app:'FORGE',schemaVersion:1,data}).workouts[0].exercises[0].sets[0].weight;
  })()`);
  assert.equal(weight,11.25);
});
test('Stage A backup round trip, legacy import, invalid protection and aborted replacement',async()=>{
  const {run,transactions,host}=harness();
  run(`initializeProgression(state);state.progressionFacts.push(Ascension.fact(uid(),'pause',Date.now(),{end:'2199-01-01',reason:'Deload'}));
    const backup={app:'FORGE',schemaVersion:1,data:JSON.parse(JSON.stringify(state))};`);
  assert.deepEqual(structuredClone(run('validateBackup(backup)')),host.getState());
  run("backup.data.progressionFacts[1].reason='unknown'");
  assert.throws(()=>run('validateBackup(backup)'),/progression/);
  run('delete backup.data.progressionFacts');
  const before=host.getState(),write=run('replaceLocal(validateBackup(backup))');
  assert.equal(transactions[0].writes.state.progressionFacts.length,1);
  transactions[0].abort();await assert.rejects(write);
  assert.deepEqual(host.getState(),before);
});
test('schedule changes share a durable write with preferences',async()=>{
  const {run,transactions,host}=harness();
  run(`initializeProgression(state);update(s=>{const p=homeWeeklyProgram();s.programs.push(p);s.settings.selectedProgramId=p.id;s.settings.scheduleMode='fixed'},false)`);
  const data=transactions[0].writes.state;
  assert.deepEqual(data.progressionFacts.at(-1).days,[0,1,2,3,4,5]);
  assert.equal(data.settings.selectedProgramId,data.programs[0].id);
  transactions[0].oncomplete();await host.durable();
});
test('rank UI renders history, saves protection and supports ending it after today',async()=>{
  const {run,nodes,transactions,host}=harness();
  run(`initializeProgression(state);
    state.workouts.push({id:'demo',finishedAt:now(),exercises:[{exerciseId:'pushup',sets:[1,2].map(()=>({complete:true,reps:5}))}]});
    navigate('ascension')`);
  assert.match(nodes['#app'].innerHTML,/Source demo/);
  assert.match(nodes['#app'].innerHTML,/100 XP/);
  run("recoveryDialog()");
  assert.match(run('modal.html'),/xp-protect/);
  run(`onSubmit({preventDefault(){},target:{closest:()=>({dataset:{form:'xp-protect'},data:{reason:'Deload',end:'2199-01-01'}})}})`);
  transactions[0].oncomplete();await host.durable();
  assert.match(nodes['#app'].innerHTML,/Protection active/);
  assert.match(nodes['#app'].innerHTML,/End after today/);
  run("btnClick({target:{closest:()=>({dataset:{action:'xp-end',id:state.progressionFacts.at(-1).id}})}})");
  transactions[1].oncomplete();await host.durable();
  assert.doesNotMatch(nodes['#app'].innerHTML,/End after today/);
  assert.equal(host.getState().progressionFacts.at(-1).type,'end');
});
test('Stage B upgrades Stage A once, without rewriting historical XP, facts or workout rows',()=>{
  const {run,host}=harness();
  run(`state.progressionFacts=[Ascension.fact(uid(),'start',Date.parse('2025-01-06T10:00Z'),{days:[0,1]})];
    state.workouts=[{id:'old',finishedAt:'2025-01-10T12:00Z',exercises:[{exerciseId:'pushup',sets:[1,2].map(()=>({complete:true,reps:9}))}]}];
    const beforeXP=progression().history;`);
  const previous=host.getState();
  assert.equal(run('initializeProgression(state)'),true);
  assert.equal(run('initializeProgression(state)'),false);
  assert.deepEqual(host.getState().workouts,previous.workouts);
  assert.deepEqual(host.getState().progressionFacts[0],previous.progressionFacts[0]);
  assert.deepEqual(run('progression().history'),run('beforeXP'));
  const r=run('Athlete.replay(state,exercise,Ascension.dateOf(Date.now()))');
  assert.equal(r.active.STR,r.migration.STR);assert.ok(r.active.STR>0);assert.equal(r.active.DIS,0);
});
test('custom profile revisions round trip, keep historical classification and reject malformed AP',()=>{
  const {run}=harness();
  run(`initializeProgression(state);
    const custom={id:'mine',name:'Custom',kind:'strength',primary:'Chest',equipment:'Dumbbells',track:'weight',custom:true,difficulty:'Beginner'};
    state.exercises.push(custom);
    const work={name:'A',id:'w',startedAt:now(),finishedAt:now(),durationSec:600,exercises:[sessionToActive(newSessionExercise('mine'))]};
    work.exercises[0].sets.forEach(x=>{x.complete=true;x.weight=12});
    state.workouts.push(work);
    const totals=()=>Athlete.replay(state,exercise,Ascension.dateOf(Date.now())).active;
    const original=totals();
    const revised={...custom,kind:'power'};
    classifyCustom(revised,{apSTR:'0',apEND:'0',apPWR:'100',apMOB:'0',apAGI:'0',convention:'pair',side:'bilateral'},custom);
    Object.assign(custom,revised);
    exerciseDialog('mine');`);
  assert.match(run('modal.html'),/apPWR/);assert.match(run('modal.html'),/Per dumbbell/);
  assert.deepEqual(run('totals()'),run('original'));
  run(`const next=structuredClone(work);next.id='w2';freezeProfiles(next);state.workouts.push(next);
    custom.ap.vector=[10,20,60,0,10];
    const doc=JSON.parse(JSON.stringify({app:'FORGE',schemaVersion:1,data:state}));
    const restored=validateBackup(doc)`);
  assert.ok(run('totals().PWR')>0);
  assert.deepEqual(run('restored.workouts[1].exercises[0].apProfile.vector'),run('[0,0,100,0,0]'));
  assert.throws(()=>run('doc.data.workouts[1].exercises[0].apProfile.vector[0]=85;validateBackup(doc)'),/scoring profile/);
});
test('Stage B anchor and records roll back together on interrupted import',async()=>{
  const {run,host,transactions}=harness();
  const before=host.getState(),promise=run('replaceLocal(defaultState())');
  assert.equal(transactions[0].writes.state.progressionFacts[0].apVersion,1);
  transactions[0].abort();await assert.rejects(promise);
  assert.deepEqual(host.getState(),before);
});
test('athlete navigation, radar labels, every detail, history filters and session credit',()=>{
  const {run,nodes}=harness();
  run(`initializeProgression(state);
    function tap(action,id){btnClick({target:{closest:()=>({dataset:{action,id}})}})}
    quickStart();state.activeWorkout.exercises.push(sessionToActive(newSessionExercise('db-bench')));
    state.activeWorkout.exercises[0].sets.forEach(x=>Object.assign(x,{weight:15,reps:8,complete:true}));
    finishWorkout()`);
  assert.match(nodes['#app'].innerHTML,/Session credit · \+100 XP/);
  const net=run('athleteProjection().active');
  assert.match(nodes['#app'].innerHTML,new RegExp('STR \\+'+net.STR+' · END \\+'+net.END));
  run("exerciseDetails('db-bench')");
  assert.match(run('modal.html'),/STR 85% · END 15%/);
  assert.match(run('modal.html'),/Per dumbbell/);
  run("navigate('home')");assert.match(nodes['#app'].innerHTML,/Athlete · Developing/);
  run("navigate('athlete')");assert.match(nodes['#app'].innerHTML,/Attribute scores out of 100/);
  assert.equal((nodes['#app'].innerHTML.match(/data-action="ap-detail"/g)||[]).length,6);
  for(const key of ['STR','END','PWR','MOB','AGI','DIS']){
    run("tap('ap-detail','"+key+"')");
    assert.match(nodes['#app'].innerHTML,/AP history/);
    assert.doesNotMatch(nodes['#app'].innerHTML,/data-action="ap-detail"/);
    run("tap('ap-loss')");assert.match(nodes['#app'].innerHTML,/All entries/);
  }
});
test('cardio completion uses the actual active award and edits replace it',()=>{
  const {run,nodes}=harness();
  run(`initializeProgression(state);navigate('cardio');
    function record(minutes,id){onSubmit({preventDefault(){},target:{closest:()=>({dataset:{form:'cardio-save'},data:{date:Ascension.dateOf(Date.now()),type:'Running',minutes,distanceKm:3,id}})}})}
    record(20)`);
  assert.match(nodes['#app'].innerHTML,/Session credit · \+60 XP/);
  assert.ok(run('athleteProjection().active.END')>0);
  run('record(2,state.cardioSessions[0].id)');
  assert.match(nodes['#app'].innerHTML,/No eligible AP/);
  assert.equal(run('athleteProjection().active.END'),0);
});
test('progression interface renders populated profiles with bounded transaction pages',()=>{
  const {run,context}=harness();
  const {build}=require('./development/athlete-sim.cjs');
  context.sample=build('Balanced',36);
  run(`Object.assign(state,sample);Date.now=()=>Date.parse('2026-09-14T10:00Z');view.stat='MOB'`);
  assert.equal((run('athletePage()').match(/Source w/g)||[]).length,20);
  assert.match(run('athletePage()'),/Older/);
  assert.match(run('view.apOffset=20;athletePage()'),/Newer/);
});
test('custom form saves a valid template and protects historical units on later edits',()=>{
  const {run,host}=harness();
  run(`initializeProgression(state);
    const data={name:'Lateral drill',primary:'Quads',equipment:'Bodyweight',kind:'agility',track:'time',difficulty:'Beginner',
      convention:'seconds',side:'alternating',apSTR:'0',apEND:'25',apPWR:'0',apMOB:'5',apAGI:'70'};
    function submitExercise(){onSubmit({preventDefault(){},target:{closest:()=>({dataset:{form:'exercise-save'},data})}})}
    submitExercise();`);
  assert.deepEqual(host.getState().exercises[0].ap.vector,[0,25,0,5,70]);
  run("data.apAGI='72';submitExercise()");
  assert.equal(host.getState().exercises.length,1);
  assert.equal(run("sessionToActive(newSessionExercise('db-bench')).apUnit"),'pair');
  assert.equal(run("loggedUnit({exerciseId:'db-bench'},exercise('db-bench'))"),'total');
});
test('Stage C backup validation accepts previous data, preserves campaign, rejects corrupt quests and aborts atomically',async()=>{
  const {run,host,transactions}=harness();
  run(`initializeProgression(state);
    state.progressionFacts.push(Ascension.fact(uid(),'quest',Date.now(),{action:'create',spec:{metric:'manual',link:'',unit:'laps',target:3,starting:0,name:'Pool',description:'',due:''}}));
    const backupC={app:'FORGE',schemaVersion:1,data:JSON.parse(JSON.stringify(state))};`);
  assert.deepEqual(structuredClone(run('validateBackup(backupC)')),host.getState());
  assert.throws(()=>run('backupC.data.progressionFacts[1].spec.target=-5;validateBackup(backupC)'),/progression/);
  const before=host.getState(),write=run("replaceLocal(defaultState())");
  assert.equal(transactions[0].writes.state.progressionFacts[0].campaign.version,1);
  transactions[0].abort();await assert.rejects(write);assert.deepEqual(host.getState(),before);
});
test('failed local writes never deliver celebrations and successful writes deliver a single batch',async()=>{
  const {run,context,transactions,host}=harness();const batches=[];
  context.window.FORGE_REWARDS={onBatch:x=>batches.push(x)};
  run(`initializeProgression(state);
    update(s=>s.sleepRecords.push({id:'s',date:Ascension.dateOf(Date.now()),durationHours:7,quality:4}),false)`);
  assert.equal(batches.length,0);transactions[0].oncomplete();await host.durable();
  assert.equal(batches.length,1);
  run('update(s=>s.sleepRecords.push({id:"s2",date:day(),durationHours:7,quality:4}),false)');
  transactions[1].abort();await assert.rejects(host.durable());assert.equal(batches.length,1);
});
test('collection hides secret criteria from HTML and search, filters and pages',()=>{
  const {run,nodes}=harness();
  run(`initializeProgression(state);navigate('rewards');rewardAction('rw-tab','collection')`);
  assert.equal((nodes['#app'].innerHTML.match(/data-action="rw-detail"/g)||[]).length,12);
  assert.match(nodes['#app'].innerHTML,/0 \/ 100/);
  run("view.rewardSearch='Table for Two';render()");
  assert.match(nodes['#app'].innerHTML,/0 matches/);
  run("view.rewardSearch='';view.rewardState='Secret';render()");
  assert.match(nodes['#app'].innerHTML,/10 matches/);
  assert.doesNotMatch(nodes['#app'].innerHTML,/Bookends|Table for Two|pairing/);
  run("achievementDetail(RewardDB.definitions.findIndex(x=>x.id==='pairing'))");
  assert.doesNotMatch(run('modal.html'),/Table for Two|meal slots/);
  run("closeModal();view.rewardState='';view.rewardRarity='Mythic';view.rewardCategory='Hybrid';render()");
  assert.match(nodes['#app'].innerHTML,/2 matches/);
  run("view.rewardRarity='';view.rewardCategory='';rewardAction('rw-page','1')");
  assert.match(nodes['#app'].innerHTML,/Page 2 of 9/);
});
test('quest UI creates, updates, archives and deletes without touching training records',()=>{
  const {run,nodes,host}=harness();
  run(`initializeProgression(state);navigate('rewards');rewardAction('rw-tab','quests');
    saveQuest({name:'My <plan>',description:'Example',metric:'manual',target:'10',unit:'laps'});
    const key=questList()[0].id;
    rewardFact('quest',{action:'manual',quest:key,value:10})`);
  assert.match(nodes['#app'].innerHTML,/My &lt;plan&gt;/);
  assert.match(nodes['#app'].innerHTML,/Manual entry · Complete/);
  run("rewardAction('rw-toggle',key);rewardAction('rw-archive-list')");
  assert.match(nodes['#app'].innerHTML,/Archived/);
  run("rewardAction('rw-delete',key)");
  assert.equal(run("questList().length"),0);assert.equal(host.getState().workouts.length,0);
  assert.equal(run('rewardProjection().xp.lifetime'),0);
});
test('pre-week substitution is single-use, new settings do not mutate a closed plan',()=>{
  const {run,host}=harness();
  run(`initializeProgression(state);navigate('rewards');rewardAction('rw-substitute');rewardAction('rw-substitute')`);
  assert.equal(host.getState().progressionFacts.filter(x=>x.type==='substitute').length,1);
  assert.ok(run("rewardsPage().includes('Nutrition logging selected')"));
  const briefs=host.getState().progressionFacts.filter(x=>x.type==='brief');
  assert.equal(briefs.length,1);
  assert.equal(briefs[0].period,run('rewardProjection().ctx.start'));
});
test('workout receipt is delivered after commit and shows actual matching totals',async()=>{
 const {run,context,transactions,host}=harness(),receipts=[];
 context.window.FORGE_REWARDS={onBatch:(...args)=>receipts.push(args)};
 run(`initializeProgression(state);quickStart();
 state.activeWorkout.exercises.push(sessionToActive(newSessionExercise('db-bench')));
 state.activeWorkout.exercises[0].sets.forEach(x=>Object.assign(x,{weight:15,reps:8,complete:true}));
 finishWorkout()`);
 assert.equal(receipts.length,0);
 transactions.forEach(tx=>tx.oncomplete());await host.durable();
 assert.equal(receipts.length,1);
 const [events,before,after,activity]=receipts[0];
 const F=require('./motion-results.js'),q=F.queue();q.add(events,before,after,activity);
 const item=q.take();
 assert.equal(item.base,100);assert.equal(item.competitive,after.xp.balance-before.xp.balance);
 assert.equal(item.points[0].earned,after.athlete.lifetime.STR);
 assert.match(F.results(item),/Freestyle Workout/);assert.match(activity.stats,/sets/);
});

test('E2 full v1.6 source round-trip, historical recognition and repeat restore',async t=>{
 const {run,host,transactions}=harness();
 run(`Date.now=()=>Date.parse('2026-12-10T12:00Z');
 const legacy=defaultState();delete legacy.progressionFacts;
 const p=homeWeeklyProgram();legacy.programs.push(p);legacy.settings.selectedProgramId=p.id;
 legacy.exercises.push({id:'mine',name:'Custom row',kind:'strength',primary:'Back',equipment:'Dumbbells',track:'weight',custom:true,difficulty:'Beginner'});
 legacy.favorites.push('mine');legacy.foodFavorites.push('rice');
 legacy.goals.push({id:'g',name:'Train',metric:'workouts',target:5});
 for(let i=0;i<2;i++){
  const x=sessionToActive(newSessionExercise('db-bench'));
  delete x.apUnit;x.sets.forEach(t=>Object.assign(t,{weight:10+i,reps:8,complete:true,rpe:7,rir:3}));
  const d='2026-01-0'+(i+1);
  legacy.workouts.push({id:'w'+i,name:'Test',startedAt:d+'T10:00Z',finishedAt:d+'T10:30Z',durationSec:1800,exercises:[x]});
 }
 legacy.bodyRecords.push({id:'b',date:'2026-01-02',weight:82});
 legacy.sleepRecords.push({id:'s',date:'2026-01-02',durationHours:8,quality:4});
 legacy.cardioSessions.push({id:'c',date:'2026-01-03',type:'Running',durationSec:1200,distanceKm:3,route:[]});
 legacy.foodsCustom.push({id:'rice',name:'Rice',unit:'g',serving:100,kcal:130,protein:3,carbs:28,fat:0});
 const line={foodId:'rice',amount:100,unit:'g'};
 legacy.foodLogs.push({...line,id:'f',meal:'Lunch',date:'2026-01-02'});
 legacy.savedMeals.push({id:'m',name:'Lunch',items:[line]});
 const backup16=JSON.parse(JSON.stringify({app:'FORGE',schemaVersion:1,data:legacy,exerciseIllustrations:{mine:'data:image/jpeg;base64,YQ=='}}));
 function totals(){const r=rewardProjection();return JSON.stringify([r.xp.balance,r.xp.lifetime,r.athlete.active,r.unlocked.map(x=>x.id),derivePRs().length])}`);
 const restore=run('replaceLocal(validateBackup(backup16),cleanIllustrations(backup16.exerciseIllustrations))');
 transactions.at(-1).oncomplete();await restore;
 const copy=host.getState();delete copy.progressionFacts;
 assert.deepEqual(copy,structuredClone(run('backup16.data')));
 assert.equal(run('initializeProgression(state)'),false);
 assert.equal(run('rewardProjection().objectives.some(o=>o.completed)'),false);
 assert.equal(run('rewardProjection().athlete.active.DIS'),0);
 assert.equal(run('rewardProjection().xp.history.some(h=>h.delta<0)'),false);
 const first=run('totals()'),[active,lifetime,ap,ids,prs]=JSON.parse(first);
 assert.equal(active,lifetime);assert.ok(active>0&&ap.STR>0&&ids.length>0&&prs>0);
 t.diagnostic(JSON.stringify({active,lifetime,ap,achievements:ids.length,prs}));
 run('const backup17=JSON.parse(JSON.stringify({app:"FORGE",schemaVersion:1,data:state,exerciseIllustrations}))');
 for(let i=0;i<2;i++){
  const restore=run('replaceLocal(validateBackup(backup17),cleanIllustrations(backup17.exerciseIllustrations))');
  transactions.at(-1).oncomplete();await restore;
  assert.equal(run('totals()'),first);assert.equal(run('exerciseIllustrations.mine'), 'data:image/jpeg;base64,YQ==');
 }
 const merged=core.makeInitialMerge(host.getState(),[...core.flatten(host.getState()).values()].map(row=>({...row,rev:1,deleted:false})),()=>assert.fail('duplicate'));
 assert.equal(merged.uploads.length,0);assert.equal(merged.forks,0);
});
test('E2 invalid cloud payload cannot replace local history or advance a checkpoint',async()=>{
 const {context,host,transactions}=harness();context.window.FORGE_SYNC=core;
 const before=host.getState();
 await assert.rejects(host.applyCloudChanges([{kind:'workouts',entityId:'x',value:{name:'Partial'}}]),/Invalid backup/);
 await assert.rejects(host.replaceFromSync({...before,bodyRecords:[{id:'y',weight:NaN}]}),/Invalid backup/);
 assert.equal(transactions.length,0);assert.deepEqual(host.getState(),before);assert.equal(host.checkpoint(),null);
});
test('E2 success notice waits for durable state and stays silent on failure',async()=>{
 const {run,transactions}=harness();
 run("let notes=[];toast=msg=>notes.push(msg);save();savedNotice('saved')");
 assert.equal(run('notes.length'),0);
 transactions[0].oncomplete();await new Promise(setImmediate);assert.equal(run('notes.join()'),'saved');
 run("save();savedNotice('second')");transactions[1].abort();await new Promise(setImmediate);
 assert.equal(run("notes.includes('second')"),false);
});
test('E3 skip local-only sync snapshots while still tracking offline owner edits',()=>{
  const sync=syncHarness(harness().host);
  assert.equal(sync.run('window.FORGE_SYNC.shouldTrack()'),false);
  assert.equal(sync.run("user={uid:'a'};meta.uid='b';shouldTrack()"),false);
  assert.equal(sync.run("meta.uid='a';navigator.onLine=false;shouldTrack()"),true);
  assert.equal(sync.run("restoring=true;shouldTrack()"),false);
  assert.equal(sync.run("restoring=false;meta.enabled=false;shouldTrack()"),false);
});
