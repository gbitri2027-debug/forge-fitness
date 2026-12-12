/** Dependency-free rendering & calculation smoke tests. Run: node smoke-test.cjs */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes={'#app':{innerHTML:''},'#modal-root':{innerHTML:''},'#import-file':{addEventListener(){}}};
const shim={console:{...console,warn(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,Date,Math,JSON,Number,String,Array,Promise,Set,Map,Intl,structuredClone,crypto:require('node:crypto').webcrypto,location:{protocol:'file:'},navigator:{},confirm:()=>true,prompt:()=>null,window:{scrollTo(){}},document:{querySelector:s=>nodes[s]||null,querySelectorAll:()=>[],addEventListener(){},body:{append(){}},createElement:()=>({click(){},remove(){},setAttribute(){}})},URL:{createObjectURL:()=>'',revokeObjectURL(){}},Blob};
shim.globalThis=shim;vm.createContext(shim);
for(const file of ['progression.js','athlete-db.js','athlete.js','athlete-ui.js','rewards-db.js','rewards.js','rewards-calendar.js','rewards-quests.js','visual.js','motion.js','motion-results.js','rewards-ui.js','progression-ui.js','nutrition-core.js','nutrition-ui.js']) vm.runInContext(fs.readFileSync(__dirname+'/'+file,'utf8'),shim);
vm.runInContext(fs.readFileSync(__dirname+'/app.js','utf8')+'\nglobalThis.test={pages,generateProgram,homeWeeklyProgram,addHomeRecoveryDays,upgradeSavedHomeWeekly,sessionToActive,validIllustration,cleanIllustrations,illustrationPanel,exercise,foodMacros,derivePRs,volume,validSets,periodReport,foodDaily,defaultState,validateBackup,saveSmartNutrition,btnClick,totalRange,recipeRange,labelValues,barcodeValid,productNutrition};globalThis.stateRef=()=>state;',shim);
(async()=>{await Promise.resolve();await Promise.resolve();const t=shim.test,s=shim.stateRef();
 for(const [name,render]of Object.entries(t.pages)){const html=render();assert.equal(typeof html,'string',name);assert.ok(html.length>100,name)}
 const plan=t.generateProgram(4,60,'gym','beginner');assert.equal(plan.sessions.length,4);assert.ok(plan.sessions.every(x=>x.exercises.length>=3));
 const home=t.generateProgram(3,45,'home','beginner');assert.ok(home.sessions.flatMap(x=>x.exercises).every(x=>s.settings.homeEquipment.includes(t.exercise(x.exerciseId).equipment)));
 const preset=t.homeWeeklyProgram();assert.deepEqual(Array.from(preset.sessions,x=>x.weekday),[0,1,2,3,4,5]);assert.ok(preset.sessions.every(x=>x.exercises.length>=5));assert.ok(preset.sessions.flatMap(x=>x.exercises).every(x=>s.settings.homeEquipment.includes(t.exercise(x.exerciseId).equipment)&&t.exercise(x.exerciseId).name!=='Deleted exercise'));assert.ok(preset.sessions.flatMap(x=>x.exercises).every(x=>t.sessionToActive(x).sets.length===x.sets));assert.ok(t.pages.programs().includes('Use home weekly plan'));
 const old={...preset,sessions:preset.sessions.filter(x=>x.weekday!==2&&x.weekday!==5)};const original=old.sessions.map(x=>x.id);assert.equal(t.addHomeRecoveryDays(old),2);assert.equal(t.addHomeRecoveryDays(old),0);assert.deepEqual(Array.from(old.sessions.filter(x=>x.weekday!==2&&x.weekday!==5),x=>x.id),Array.from(original));assert.deepEqual(Array.from(old.sessions,x=>x.weekday),[0,1,2,3,4,5]);
 const legacy={...preset,id:preset.id+'-legacy',description:"Mon / Tue / Thu / Fri · 40–55 min · Dumbbells, bench and bodyweight. Wed/Sat: easy walking and mobility; Sun: rest. Use controlled reps, leave 2–3 reps in reserve, and log your actual weight. Unilateral reps are per side.",sessions:preset.sessions.filter(x=>x.weekday!==2&&x.weekday!==5)};s.programs.push(legacy);s.settings.selectedProgramId=legacy.id;s.settings.days=4;assert.equal(t.upgradeSavedHomeWeekly(),2);assert.equal(s.settings.days,6);assert.equal(t.upgradeSavedHomeWeekly(),0);assert.equal(legacy.sessions.length,6);
 assert.ok(t.validIllustration('data:image/jpeg;base64,YQ=='));assert.equal(t.validIllustration('data:image/svg+xml;base64,YQ=='),false);assert.throws(()=>t.cleanIllustrations({x:'javascript:bad'}));assert.ok(t.illustrationPanel(t.exercise('db-bench')).includes('Upload image'));
 const macros=t.foodMacros({foodId:'f-chicken',amount:200,unit:'g'});assert.equal(macros.kcal,330);assert.equal(macros.protein,62);
 s.workouts.push({id:'test-session',name:'Test workout',startedAt:new Date().toISOString(),finishedAt:new Date().toISOString(),durationSec:1800,exercises:[{uid:'wx',exerciseId:'db-bench',notes:'',sets:[{id:'set1',reps:10,weight:20,rpe:7,rir:3,complete:true,skipped:false}]}]});
 s.foodLogs.push({id:'food-test',foodId:'f-chicken',date:new Date().toISOString().slice(0,10),meal:'Lunch',amount:100,unit:'g'});
 assert.equal(t.validSets(s.workouts[0]),1);assert.equal(t.volume(s.workouts[0]),200);assert.equal(t.foodDaily().kcal,165);
 // Schema-v1 backups still restore manual foods, saved meals and illustration payloads.
 const legacyState=t.defaultState();
 legacyState.foodLogs.push(structuredClone(s.foodLogs[0]));
 legacyState.savedMeals.push({id:'legacy-template',name:'Legacy lunch',items:[{foodId:'f-chicken',amount:100,unit:'g'}]});
 const illustrations={'db-bench':'data:image/jpeg;base64,YQ=='};
 const backup={app:'FORGE',schemaVersion:1,data:legacyState,exerciseIllustrations:illustrations};
 const restored=t.validateBackup(backup);
 assert.equal(t.foodMacros(restored.foodLogs[0]).kcal,165);
 assert.equal(restored.savedMeals[0].items[0].foodId,'f-chicken');
 assert.equal(t.cleanIllustrations(backup.exerciseIllustrations)['db-bench'],illustrations['db-bench']);

 const date=s.foodLogs[0].date;
 t.saveSmartNutrition('nutrition-photo-save',{date,meal:'Lunch',recipe:'steak',portion:'medium'});
 const photo=s.foodLogs.at(-1), [low,high]=photo.smart.range.kcal;
 assert.ok(low<high);
 const total=t.totalRange(s.foodLogs,t.foodMacros);
 assert.equal(total.kcal[0],165+low);
 assert.equal(total.kcal[1],165+high);
 assert.ok(t.pages.nutrition().includes('Reference estimate'));
 shim.prompt=()=> 'Test meal';
 t.btnClick({target:{closest:()=>({dataset:{action:'meal-save',date,meal:'Lunch'}})}});
 const template=s.savedMeals.at(-1);
 assert.equal(template.items[1].smart.range.kcal[0],low);
 shim.prompt=()=> 'Lunch';
 t.btnClick({target:{closest:()=>({dataset:{action:'saved-meal-use',id:template.id}})}});
 assert.equal(s.foodLogs.at(-1).smart.range.kcal[1],high);
 assert.equal(t.validateBackup(JSON.parse(JSON.stringify({...backup,data:s}))).foodLogs.at(-1).smart.range.kcal[1],high);
 assert.equal(t.barcodeValid('3017620422003'),true);
 assert.equal(t.barcodeValid('3017620422004'),false);
 assert.equal(t.productNutrition({nutrition:{input_sets:[{per:'100g',preparation:'as_sold',source:'estimate',nutrients:{fat:{value:0,unit:'g'}}}]}}),null);
 assert.equal(t.labelValues('Total Fat 8 g 10 g').fat,undefined);
 assert.equal(t.labelValues('Energy 837 kJ 200 kcal').kcal,200);
 assert.equal(t.labelValues('Grassi 7,5 g').fat,7.5);
 for(const [name,render]of Object.entries(t.pages)){assert.ok(render().length>100,name+' populated')}
 // Stage B: check generated UI and logging against synthetic data only.
 assert.match(t.pages.settings(),/>1\.7\.0-dev\.D</);
 assert.match(t.pages.home(),/training-focus/);
 assert.match(t.pages.nutrition(),/Saved meals/);
 const run=script=>vm.runInContext(script,shim);
 assert.match(run("foodOptions('chick breast')"),/Chicken Breast/);
 assert.doesNotMatch(run("foodOptions('chick breast')"),/Banana/);
 assert.match(run("foodOptions('not-a-match')"),/No matching foods/);
 const chart=run("trendChart([{date:'2026-03-01',value:1},{date:'2026-03-02',value:2},{date:'2026-03-11',value:3}],'kg')");
 assert.match(chart,/34\.80,55\.00/); // day 1 of 10 lies 10% along the time axis
 assert.doesNotMatch(chart,/NaN|Infinity/);
 s.bodyRecords.push({id:'m1',date:'2026-03-01',weight:83.5},{id:'m2',date:'2026-03-02',waist:88});
 assert.match(t.pages.progress(),/83\.5 <span>kg/);
 const live=['db-bench','plank','assisted-pullup','pushup'].map(exerciseId=>t.sessionToActive({exerciseId,sets:2,reps:8,rest:60}));
 s.activeWorkout={id:'active',name:'A',startedAt:new Date().toISOString(),exercises:live};
 const workout=t.pages.workout();
 for(const key of ['weight','reps','durationSec','assisted','rpe','rir','restSec','notes'])
   assert.ok(workout.includes('data-field="'+key+'"'),key);
 assert.match(workout,/20 × 10/);
 assert.doesNotMatch(workout,/set-table/);
 assert.match(workout,/data-action="exercise-details"/);
 const set=live[0].sets[0],dataset={ex:live[0].uid,set:set.id};
 const press=action=>t.btnClick({target:{closest:()=>({dataset:{...dataset,action}})}});
 const before=nodes['#app'].innerHTML;
 press('copy-set');assert.equal(set.weight,20);assert.equal(set.reps,10);
 press('set-done');assert.ok(set.complete&&s.activeWorkout.restUntil>Date.now());
 const until=s.activeWorkout.restUntil;press('rest-add');assert.equal(s.activeWorkout.restUntil,until+15000);
 press('rest-skip');assert.equal(s.activeWorkout.restUntil,null);
 press('set-skip');assert.ok(set.skipped&&!set.complete);
 assert.equal(nodes['#app'].innerHTML,before);
 console.log('PASS: Stage B navigation, body history, dated trends, food filtering, four logging modes, repeat set and rest actions.');
 console.log('PASS: 10 pages, generated plans, equipment filtering, macros, weighted volume, populated dashboards, Smart Nutrition ranges, v1 backups and saved meals.');
})().catch(e=>{console.error(e);process.exitCode=1});
