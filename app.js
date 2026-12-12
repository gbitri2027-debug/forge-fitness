/* FORGE · A private, offline-first personal fitness app. No external dependencies. */
'use strict';
const $=(sel,root=document)=>root.querySelector(sel);
const $$=(sel,root=document)=>Array.from(root.querySelectorAll(sel));
const uid=()=>globalThis.crypto?.randomUUID?.()||('id'+Date.now().toString(36)+Math.random().toString(36).slice(2));
const now=()=>new Date().toISOString();
const day=(date=new Date())=>{let d=new Date(date);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const localDate=(s)=>new Date(`${s}T12:00:00`);
const dateFmt=(v,opts={month:'short',day:'numeric'})=>{if(!v)return '—';let d=/^\d{4}-\d\d-\d\d$/.test(v)?localDate(v):new Date(v);return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('en-GB',opts)};
const dayOfWeek=(date=new Date())=>{let n=new Date(date).getDay();return (n+6)%7};
const weekStart=(date=new Date())=>{let d=new Date(date);d.setHours(0,0,0,0);d.setDate(d.getDate()-dayOfWeek(d));return d};
const mondayKey=(date)=>day(weekStart(date));
const addDays=(base,offset)=>{let d=new Date(base);d.setDate(d.getDate()+offset);return day(d)};
const e=(val)=>String(val??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=(v,d=1)=>Number.isFinite(Number(v))?Number(v).toLocaleString('en-GB',{maximumFractionDigits:d}):'0';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const num=(v,def=0)=>Number.isFinite(Number(v))?Number(v):def;
const parseNum=(v)=>{if(v===''||v==null)return null;const x=Number(v);return Number.isFinite(x)?x:null};
const sum=(arr,fn=x=>x)=>arr.reduce((s,x)=>s+num(fn(x)),0);
const avg=(arr)=>arr.length?sum(arr)/arr.length:0;
const label=(s)=>String(s||'').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const cap=(s)=>String(s||'').charAt(0).toUpperCase()+String(s||'').slice(1);
const limit=(s,n=70)=>String(s||'').length>n?String(s).slice(0,n-1)+'…':String(s||'');
const EXERCISES=[
['barbell-bench','Barbell Bench Press','Chest','Triceps, Shoulders','Barbell','strength','weight','Compound horizontal press','Intermediate'],
['db-bench','Dumbbell Bench Press','Chest','Triceps, Shoulders','Dumbbells','strength','weight','Controlled horizontal press','Beginner'],
['incline-db','Incline Dumbbell Press','Chest','Shoulders, Triceps','Dumbbells','strength','weight','Incline chest press','Beginner'],
['pushup','Push-Up','Chest','Triceps, Shoulders','Bodyweight','calisthenics','bodyweight','Keep your core braced and body straight','Beginner'],
['dip','Parallel Bar Dip','Chest','Triceps, Shoulders','Dip Bars','calisthenics','bodyweight','Use a controlled range of motion','Intermediate'],
['cable-fly','Cable Chest Fly','Chest','Shoulders','Cable Machine','strength','weight','Soft elbows, controlled squeeze','Beginner'],
['pullup','Pull-Up','Back','Biceps','Pull-Up Bar','calisthenics','bodyweight','Start from a comfortable full hang','Intermediate'],
['assisted-pullup','Assisted Pull-Up','Back','Biceps','Pull-Up Bar','calisthenics','assisted','Record assistance load in the assist field','Beginner'],
['chinup','Chin-Up','Back','Biceps','Pull-Up Bar','calisthenics','bodyweight','Supinated grip, controlled reps','Intermediate'],
['lat-pull','Lat Pulldown','Back','Biceps','Cable Machine','strength','weight','Pull elbows toward hips','Beginner'],
['bb-row','Barbell Bent-Over Row','Back','Biceps','Barbell','strength','weight','Keep back neutral','Intermediate'],
['db-row','One-Arm Dumbbell Row','Back','Biceps','Dumbbells','strength','weight','Stable torso, full pull','Beginner'],
['cable-row','Seated Cable Row','Back','Biceps','Cable Machine','strength','weight','No excessive swinging','Beginner'],
['inverted-row','Inverted Row','Back','Biceps','Pull-Up Bar','calisthenics','bodyweight','Keep hips lifted','Beginner'],
['ohp','Overhead Press','Shoulders','Triceps','Barbell','strength','weight','Press with braced core','Intermediate'],
['db-ohp','Dumbbell Shoulder Press','Shoulders','Triceps','Dumbbells','strength','weight','Controlled overhead press','Beginner'],
['lateral','Dumbbell Lateral Raise','Shoulders','Upper Back','Dumbbells','strength','weight','Lead with elbows, avoid swinging','Beginner'],
['facepull','Cable Face Pull','Shoulders','Upper Back','Cable Machine','strength','weight','Pull to upper face','Beginner'],
['pike','Pike Push-Up','Shoulders','Triceps','Bodyweight','calisthenics','bodyweight','Elevate hips and lower head gently','Intermediate'],
['bb-curl','Barbell Curl','Biceps','Forearms','Barbell','strength','weight','Avoid momentum','Beginner'],
['db-curl','Dumbbell Curl','Biceps','Forearms','Dumbbells','strength','weight','Keep elbows near sides','Beginner'],
['hammer','Hammer Curl','Biceps','Forearms','Dumbbells','strength','weight','Neutral-grip curl','Beginner'],
['tricep-push','Triceps Pushdown','Triceps','—','Cable Machine','strength','weight','Keep upper arms stationary','Beginner'],
['overhead-tri','Overhead Dumbbell Extension','Triceps','—','Dumbbells','strength','weight','Controlled elbow movement','Beginner'],
['squat','Barbell Back Squat','Quads','Glutes, Core','Barbell','strength','weight','Controlled depth and stable torso','Intermediate'],
['goblet','Goblet Squat','Quads','Glutes, Core','Dumbbells','strength','weight','Keep feet planted','Beginner'],
['bw-squat','Bodyweight Squat','Quads','Glutes','Bodyweight','calisthenics','bodyweight','Controlled full range','Beginner'],
['legpress','Leg Press','Quads','Glutes','Leg Press','strength','weight','Avoid lifting hips from seat','Beginner'],
['lunge','Dumbbell Walking Lunge','Quads','Glutes','Dumbbells','strength','weight','Control front knee and trunk','Beginner'],
['split-squat','Bulgarian Split Squat','Quads','Glutes','Dumbbells','strength','weight','Use balance support if needed','Intermediate'],
['rdl','Romanian Deadlift','Hamstrings','Glutes, Back','Barbell','strength','weight','Hinge at hips with neutral spine','Intermediate'],
['db-rdl','Dumbbell Romanian Deadlift','Hamstrings','Glutes','Dumbbells','strength','weight','Hinge at hips, soft knees','Beginner'],
['legcurl','Leg Curl','Hamstrings','—','Leg Curl Machine','strength','weight','Control both phases','Beginner'],
['glute-bridge','Glute Bridge','Glutes','Hamstrings','Bodyweight','calisthenics','bodyweight','Keep ribs down','Beginner'],
['calf','Standing Calf Raise','Calves','—','Bodyweight','calisthenics','bodyweight','Pause at top and bottom','Beginner'],
['db-calf','Dumbbell Calf Raise','Calves','—','Dumbbells','strength','weight','Controlled ankle movement','Beginner'],
['plank','Front Plank','Core','Shoulders','Bodyweight','calisthenics','time','Hold neutral spine','Beginner'],
['hanging-knee','Hanging Knee Raise','Core','Hip Flexors','Pull-Up Bar','calisthenics','bodyweight','Avoid excessive swinging','Intermediate'],
['dead-bug','Dead Bug','Core','—','Bodyweight','calisthenics','bodyweight','Keep lower back gently braced','Beginner'],
['hollow','Hollow Body Hold','Core','—','Bodyweight','calisthenics','time','Maintain comfortable trunk position','Intermediate'],
['hip-flexor','Half-Kneeling Hip Flexor Stretch','Mobility','Hip Flexors','Bodyweight','mobility','time','Gentle stretch without pain','Beginner'],
['deep-squat','Deep Squat Hold','Mobility','Hips, Ankles','Bodyweight','mobility','time','Use support and comfortable depth','Beginner'],
['t-spine','Thoracic Rotation','Mobility','Upper Back','Bodyweight','mobility','bodyweight','Rotate gently, breathe normally','Beginner'],
['hamstring-stretch','Seated Hamstring Stretch','Mobility','Hamstrings','Bodyweight','mobility','time','Avoid forcing range','Beginner'],
['shoulder-pass','Shoulder Wall Slides','Mobility','Shoulders','Bodyweight','mobility','bodyweight','Maintain a pain-free range','Beginner'],
['cat-cow','Cat-Cow','Mobility','Back','Bodyweight','mobility','bodyweight','Controlled spinal movement','Beginner'],
['ankle','Knee-to-Wall Ankle Mobilization','Mobility','Calves, Ankles','Bodyweight','mobility','bodyweight','Keep heel grounded','Beginner'],
['wall-handstand','Wall Handstand Hold','Shoulders','Core','Wall','calisthenics','time','Only progress when ready; use safe setup','Advanced'],
['negative-pull','Negative Pull-Up','Back','Biceps','Pull-Up Bar','calisthenics','bodyweight','Controlled lowering','Intermediate']
,...AthleteDB.drills].map(([id,name,primary,secondary,equipment,kind,track,instructions,difficulty])=>({id,name,primary,secondary:secondary==='—'?'':secondary,equipment,kind,track,instructions,difficulty,custom:false}));
const EQUIPMENT=['Box','Jump Rope','Agility Ladder','Bodyweight','Dumbbells','Barbell','Bench','Cable Machine','Pull-Up Bar','Dip Bars','Leg Press','Leg Curl Machine','Wall','Resistance Bands','Kettlebell'];
const FOODS=[
['chicken','Chicken Breast, Cooked',165,31,3.6,0,'g',120],['egg','Whole Egg',143,12.6,9.5,.7,'g',55],['rice','White Rice, Cooked',130,2.7,.3,28.2,'g',150],['pasta','Pasta, Cooked',158,5.8,.9,30.9,'g',150],['oats','Rolled Oats, Dry',389,16.9,6.9,66.3,'g',50],['banana','Banana',89,1.1,.3,22.8,'g',120],['apple','Apple',52,.3,.2,13.8,'g',170],['potato','Potato, Boiled',87,1.9,.1,20.1,'g',180],['sweetpotato','Sweet Potato, Cooked',90,2,.2,20.7,'g',150],['salmon','Salmon, Cooked',206,22.1,12.4,0,'g',150],['tuna','Tuna, Canned in Water',116,25.5,.8,0,'g',100],['beef','Lean Beef, Cooked',217,26,12,0,'g',150],['turkey','Turkey Breast, Cooked',135,29,1.6,0,'g',120],['yogurt','Greek Yogurt, Plain Nonfat',59,10.3,.4,3.6,'g',170],['milk','Milk, Whole',61,3.2,3.3,4.8,'ml',250],['skim','Milk, Skim',34,3.4,.1,5,'ml',250],['cheese','Feta Cheese',264,14.2,21.3,4.1,'g',40],['bread','White Bread',265,9,3.2,49,'g',60],['wholebread','Whole Wheat Bread',247,13,4.2,41,'g',60],['peanut','Peanut Butter',588,25,50,20,'g',20],['almond','Almonds',579,21.2,49.9,21.6,'g',30],['olive','Olive Oil',884,0,100,0,'g',10],['butter','Butter',717,.9,81.1,.1,'g',10],['avocado','Avocado',160,2,14.7,8.5,'g',80],['broccoli','Broccoli',35,2.4,.4,7.2,'g',100],['spinach','Spinach, Raw',23,2.9,.4,3.6,'g',100],['tomato','Tomato',18,.9,.2,3.9,'g',100],['cucumber','Cucumber',15,.7,.1,3.6,'g',100],['lentils','Lentils, Cooked',116,9,.4,20.1,'g',150],['beans','Kidney Beans, Cooked',127,8.7,.5,22.8,'g',150],['whey','Whey Protein Powder (Typical)',400,80,6,8,'g',30],['honey','Honey',304,.3,0,82.4,'g',15],['orange','Orange',47,.9,.1,11.8,'g',130],['strawberry','Strawberries',32,.7,.3,7.7,'g',150],['darkchoc','Dark Chocolate 70–85%',598,7.8,42.6,45.9,'g',20],['cottage','Cottage Cheese, Low-Fat',82,11.1,2.3,3.4,'g',150],['quinoa','Quinoa, Cooked',120,4.4,1.9,21.3,'g',150],['pork','Pork Tenderloin, Cooked',143,26.2,3.5,0,'g',150],['water','Water',0,0,0,0,'ml',250],['coffee','Black Coffee',1,0,0,0,'ml',200]
].map(([id,name,kcal,protein,fat,carbs,unit,serving])=>({id:'f-'+id,name,kcal,protein,fat,carbs,unit,serving,custom:false,approx:true}));
const NAV=[['home','⌂','Dashboard'],['workout','◈','Train'],['programs','▦','Programs'],['exercises','◇','Exercises'],['progress','◉','Body'],['analytics','▥','Analytics'],['nutrition','◌','Nutrition'],['cardio','↗','Cardio'],['sleep','☾','Sleep'],['settings','⚙','Settings']];
const defaultState=()=>({schemaVersion:1,settings:{days:4,scheduleMode:'flex',environment:'gym',experience:'beginner',gymEquipment:['Bodyweight','Dumbbells','Barbell','Bench','Cable Machine','Pull-Up Bar','Dip Bars','Leg Press','Leg Curl Machine','Wall'],homeEquipment:['Bodyweight','Dumbbells','Bench','Wall'],selectedProgramId:null,pointer:0,targets:{calories:2400,protein:150},restSeconds:90},exercises:[],favorites:[],programs:[],workouts:[],activeWorkout:null,bodyRecords:[],goals:[],foodsCustom:[],foodFavorites:[],savedMeals:[],foodLogs:[],cardioSessions:[],activeCardio:null,sleepRecords:[],progressionFacts:[]});
let state=defaultState();let db=null,persistent=true,lastWrite=Promise.resolve(),checkpoint=null,replacing=false,screen='home',modal=null,view={},intervalId=null,gpsWatch=null,toastTimer=null;
const allExercises=()=>[...EXERCISES,...state.exercises];
const exercise=(id)=>allExercises().find(x=>x.id===id)||{id,name:'Deleted exercise',primary:'Other',secondary:'',equipment:'Bodyweight',kind:'strength',track:'weight'};
const allFoods=()=>[...FOODS,...state.foodsCustom];
const food=(id)=>allFoods().find(x=>x.id===id)||{id,name:'Deleted food',kcal:0,protein:0,fat:0,carbs:0,unit:'g',serving:100};
const asDate=(v)=>v||day();
const lastWorkout=()=>[...state.workouts].sort((a,b)=>new Date(b.finishedAt)-new Date(a.finishedAt))[0];
const doneSets=(w)=>w.exercises.flatMap(x=>x.sets.filter(s=>s.complete&&!s.skipped).map(s=>({...s,exerciseId:x.exerciseId}))) ;
const countLabel=(n,noun)=>n+' '+noun+(n===1?'':'s');
const validSets=(w)=>w.exercises.reduce((n,x)=>n+x.sets.filter(s=>s.complete&&!s.skipped).length,0);
const volume=(w)=>sum(doneSets(w).filter(s=>exercise(s.exerciseId).track==='weight'),s=>Math.max(0,num(s.reps))*Math.max(0,num(s.weight)));
const durationFmt=(sec)=>{sec=Math.max(0,Math.round(sec));return sec>=3600?`${Math.floor(sec/3600)}h ${Math.floor(sec%3600/60)}m`:`${Math.floor(sec/60)}m ${sec%60}s`};
const clockFmt=(sec)=>`${Math.floor(Math.max(0,sec)/60).toString().padStart(2,'0')}:${Math.floor(Math.max(0,sec)%60).toString().padStart(2,'0')}`;
const weekWorkouts=(start=weekStart())=>state.workouts.filter(w=>mondayKey(w.finishedAt)===day(start));
const groupSets=()=>{let obj={};state.workouts.forEach(w=>w.exercises.forEach(x=>{const ex=exercise(x.exerciseId),n=x.sets.filter(s=>s.complete&&!s.skipped).length;obj[ex.primary]=(obj[ex.primary]||0)+n}));return obj};
const round=(v,d=1)=>Number(num(v).toFixed(d));
function derivePRs(){let prs=[],tops={};const workouts=[...state.workouts].sort((a,b)=>new Date(a.finishedAt)-new Date(b.finishedAt));workouts.forEach(w=>w.exercises.forEach(x=>x.sets.forEach(s=>{if(!s.complete||s.skipped)return;const ex=exercise(x.exerciseId),weight=num(s.weight),reps=num(s.reps),time=num(s.durationSec);let metrics=[];if(ex.track==='weight'){if(reps>0&&weight>0){metrics=[['weight',weight],['e1rm',weight*(1+reps/30)],['reps@'+weight,reps]]}}else if(ex.track==='time')metrics=[['time',time]];else if(ex.track==='assisted')metrics=[['assistance',-num(s.assisted)],['reps',reps]];else metrics=[['reps',reps]];metrics.forEach(([metric,val])=>{if(val<=0&&metric!=='assistance')return;let key=x.exerciseId+'|'+metric;if(tops[key]===undefined||val>tops[key]){const prev=tops[key];tops[key]=val;if(prev!==undefined)prs.push({id:w.id+'-'+s.id+'-'+metric,exerciseId:x.exerciseId,metric,value:metric==='assistance'?-val:val,date:w.finishedAt,workoutId:w.id})}})})));return prs.reverse()}
const exerciseHistory=(id)=>state.workouts.filter(w=>w.exercises.some(x=>x.exerciseId===id)).sort((a,b)=>new Date(b.finishedAt)-new Date(a.finishedAt));
const foodMacros=(entry)=>{const item=entry.snapshot||food(entry.foodId),amount=num(entry.amount),u=entry.unit||item.unit;let basis=u==='serving'?amount*num(item.serving,100):amount;return {kcal:round(item.kcal*basis/100),protein:round(item.protein*basis/100),carbs:round(item.carbs*basis/100),fat:round(item.fat*basis/100)}};
const foodDaily=(date=day())=>{const entries=state.foodLogs.filter(x=>x.date===date);return {entries,kcal:sum(entries,x=>foodMacros(x).kcal),protein:sum(entries,x=>foodMacros(x).protein),carbs:sum(entries,x=>foodMacros(x).carbs),fat:sum(entries,x=>foodMacros(x).fat)}};
function newSessionExercise(exId,sets=3,reps=10,rest=90){return {uid:uid(),exerciseId:exId,sets:Math.max(1,num(sets,3)),reps:Math.max(1,num(reps,10)),rest:Math.max(0,num(rest,90))}}
function sessionToActive(pr){let ex=exercise(pr.exerciseId);return {...(!ex.custom&&AthleteDB.defaultProfile(ex)?.convention==='pair'?{apUnit:'pair'}:{}),uid:uid(),exerciseId:pr.exerciseId,notes:'',restSec:pr.rest??state.settings.restSeconds,sets:Array.from({length:pr.sets||3},()=>({id:uid(),reps:ex.track==='time'?0:pr.reps||10,weight:0,assisted:0,durationSec:ex.track==='time'?30:0,rpe:'',rir:'',complete:false,skipped:false}))}}
function defaultOptions(select,selected,withBlank=false){return (withBlank?'<option value="">All</option>':'')+select.map(x=>`<option value="${e(x)}" ${String(x)===String(selected)?'selected':''}>${e(x)}</option>`).join('')}
async function openDB(){return new Promise((resolve,reject)=>{if(!('indexedDB'in window))return reject(new Error('IndexedDB unavailable'));const req=indexedDB.open('forge-fitness-db',1);req.onupgradeneeded=()=>req.result.createObjectStore('kv');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function idbGet(key){return new Promise((res,rej)=>{const tx=db.transaction('kv','readonly'),rq=tx.objectStore('kv').get(key);rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error)})}
// Start the transaction in the input event itself. IndexedDB serializes writes
// to this store and snapshots put() values synchronously, including on iOS.
function writeEntries(entries){
  return new Promise((resolve,reject)=>{
    if(!db||!persistent)throw Error('Local storage unavailable.');
    const tx=db.transaction('kv','readwrite');
    tx.oncomplete=()=>resolve();
    tx.onabort=()=>reject(tx.error||Error('Local write aborted.'));
    try{
      const store=tx.objectStore('kv');
      for(const [key,value] of entries)store.put(value,key);
    }catch(error){tx.abort();reject(error);}
  });
}
function idbSet(key,value){return writeEntries([[key,value]])}
function save(){
  rewardCache=null;
  if(!persistent||replacing)return;
  lastWrite=idbSet('state',state);
  lastWrite.catch(()=>{
    persistent=false;
    toast('Storage failed. Export a backup immediately.','error');
    render();
  });
}
async function durable(){
  await lastWrite;
  if(!persistent||!db)throw Error('Local storage unavailable. Sync paused.');
}
// Block concurrent edits only while committing a replacement. A checkpoint in
// the same transaction detects interrupted cross-database writes on next boot.
async function replaceLocal(next,images=null){
  if(replacing||illustrationBusy)throw Error('Another local write is in progress. Try again.');
  initializeProgression(next);
  const token=uid(),entries=[['state',next],['syncCheckpoint',token]];
  if(images)entries.push(['exerciseIllustrations',images]);
  replacing=true;
  const root=$('#app');
  const focused=document.activeElement;
  if(root)root.inert=true;
  try{
    await writeEntries(entries);
    state=next;rewardCache=null;delete view.apReceipt;
    try{window.FORGE_REWARDS?.reset?.()}catch(err){console.warn('Reward view cleanup failed',err)}
    checkpoint=token;
    if(images)exerciseIllustrations=images;
  }finally{
    replacing=false;
    if(root)root.inert=false;
    if(focused?.isConnected && focused.form?.dataset.form==='settings')focused.focus({preventScroll:true});
  }
}
function initializeProgression(s){
  s.progressionFacts??=[];
  if(!Array.isArray(s.progressionFacts)||!s.progressionFacts.every(RewardQuests.validate))
    throw Error('Invalid progression data');
  checkProfiles(s);
  const campaign=rewardPlan(s);
  if(!s.progressionFacts.some(f=>f.type==='start'))
    s.progressionFacts.push(Ascension.fact(uid(),'start',Date.now(),{days:Ascension.schedule(s),apVersion:1,campaign}));
  else if(!s.progressionFacts.some(f=>f.type==='athlete'||(f.type==='start'&&f.apVersion===1)))
    s.progressionFacts.push(Ascension.fact(uid(),'athlete',Date.now(),{campaign}));
  else if(!s.progressionFacts.some(f=>f.campaign&&['start','athlete','campaign'].includes(f.type)))
    s.progressionFacts.push(Ascension.fact(uid(),'campaign',Date.now(),{campaign}));
  else return false;
  return true;
}
function update(fn,rerender=true,completion=null){
  if(replacing)throw Error("Local replacement in progress.");
  const before=window.FORGE_SYNC?.onLocalUpdate&&window.FORGE_SYNC.shouldTrack?.()!==false?structuredClone(state):null;
  const oldPlan=rewardPlan(state),previous=oldPlan.days;
  const prior=state.progressionFacts.some(f=>f.campaign)?rewardProjection():null;
  freezeBrief(state,prior);
  fn(state);
  const campaign=rewardPlan(state),days=campaign.days;
  if(JSON.stringify(oldPlan)!==JSON.stringify(campaign))
    state.progressionFacts.push(Ascension.fact(uid(),'context',Date.now(),{campaign}));
  if(previous.join()!==days.join())
    state.progressionFacts.push(Ascension.fact(uid(),'plan',Date.now(),{days}));
  save();
  if(before)window.FORGE_SYNC.onLocalUpdate(before,state);
  trackRewards(prior,lastWrite,completion);
  if(rerender)render();
}
function toast(message,type='success'){let prev=$('.toast');prev?.remove();const n=document.createElement('div');n.className='toast '+(type==='error'?'error':'');n.setAttribute('role','status');n.textContent=message;document.body.append(n);clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.remove(),3700)}
function navigate(page){stopNutritionScan();screen=page;modal=null;view={};window.scrollTo({top:0,behavior:'instant'});render()}
let modalOpener=null;
function showModal(html,wide=false){
  if(!modal)modalOpener=document.activeElement;
  stopNutritionScan();modal={html,wide};renderModal();
}
function closeModal(){
  ForgeMotion.close($('.modal-overlay'));stopNutritionScan();modal=null;renderModal();
  if(modalOpener?.isConnected)modalOpener.focus({preventScroll:true});
  modalOpener=null;
}
function renderModal(){
  const el=$('#modal-root');if(!el)return;
  const layout=$('.layout');if(layout)layout.inert=!!modal;
  el.innerHTML=modal?`<div class="modal-overlay" data-action="overlay"><div class="modal ${modal.wide?'wide':''}" role="dialog" aria-modal="true" tabindex="-1">${modal.html}</div></div>`:'';
  if(!modal)return;
  const box=$('.modal',el);
  if(!box)return;
  const title=$('h2',box);
  if(title){title.id='dialog-title';box.setAttribute('aria-labelledby',title.id)}
  else box.setAttribute('aria-label','FORGE');
  box.focus({preventScroll:true});
}
document.addEventListener('keydown',event=>{
  if(!modal)return;
  if(event.key==='Escape'){event.preventDefault();closeModal();return;}
  if(event.key!=='Tab')return;
  const controls=$$('.modal :is(button,input,textarea,select,a[href]):not(:disabled)').filter(el=>el.getClientRects().length);
  if(!controls.length){event.preventDefault();return;}
  const index=controls.indexOf(document.activeElement);
  if(event.shiftKey&&index<=0){event.preventDefault();controls.at(-1).focus();}
  else if(!event.shiftKey&&index===controls.length-1){event.preventDefault();controls[0].focus();}
});
const empty=(icon,title,message,action='')=>`<div class="empty"><div class="empty-icon">${icon}</div><h3>${e(title)}</h3><p>${e(message)}</p>${action}</div>`;
const action=(name,txt,cls='btn',extra='')=>{
  if(!extra.includes('aria-label=')&&['×','↑','↓','★','☆','✎','▶'].includes(txt))
    extra+=' aria-label="'+e(label(name.replaceAll('-',' ')))+'"';
  return `<button type="button" class="${cls}" data-action="${name}" ${extra}>${txt}</button>`;
};
const field=(name,text,value='',type='text',extra='')=>`<div class="field"><label for="${e(name)}">${e(text)}</label><input id="${e(name)}" name="${e(name)}" type="${type}" value="${e(value)}" ${extra}></div>`;
const selectField=(name,text,values,selected)=>`<div class="field"><label for="${e(name)}">${e(text)}</label><select id="${e(name)}" name="${e(name)}">${values.map(x=>{let [val,lab]=Array.isArray(x)?x:[x,x];return `<option value="${e(val)}" ${val==selected?'selected':''}>${e(lab)}</option>`}).join('')}</select></div>`;
const textareaField=(name,text,value='')=>`<div class="field"><label for="${e(name)}">${e(text)}</label><textarea id="${e(name)}" name="${e(name)}">${e(value)}</textarea></div>`;
const formButtons=(title='Save')=>`<div class="modal-actions">${action('close-modal','Cancel','btn ghost')}<button class="btn primary" type="submit">${e(title)}</button></div>`;
const formData=(form)=>Object.fromEntries(new FormData(form).entries());
const metric=(name,value,sub='')=>`<div class="card kpi"><div class="metric-label">${e(name)}</div><div class="metric">${value}</div><div class="micro">${sub||'&nbsp;'}</div></div>`;
function trendChart(data,unit){
  const points=data.map(p=>({date:p.date,time:Date.parse(p.date),value:Number(p.value)}))
    .filter(p=>Number.isFinite(p.value)&&Number.isFinite(p.time)).sort((a,b)=>a.time-b.time);
  if(!points.length)return '<p class="muted">No readings yet</p>';
  const last=points.at(-1),first=points[0],change=last.value-first.value;
  const summary=`<div class="trend-top"><strong>${f(last.value)} <small>${e(unit)}</small></strong><span>${points.length>1?signed(change)+' '+e(unit)+' over period':'First entry'}</span></div>`;
  if(points.length===1)return summary+`<p class="micro">${dateFmt(last.date)} · Add a second reading to see the trend.</p>`;
  const values=points.map(p=>p.value),lo=Math.min(...values),hi=Math.max(...values),span=last.time-first.time;
  const coords=points.map((p,i)=>[6+288*(span?(p.time-first.time)/span:i/(points.length-1)),hi===lo?55:102-94*(p.value-lo)/(hi-lo)]);
  const path=coords.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ');
  return `${summary}<div class="plot"><div class="scale">${hi===lo?f(lo):`<span>${f(hi)}</span><span>${f(lo)}</span>`}</div>
    <svg viewBox="0 0 300 110" preserveAspectRatio="none" role="img" aria-label="${dateFmt(first.date)} ${f(first.value)} to ${dateFmt(last.date)} ${f(last.value)} ${e(unit)}">
    <path d="M0 8H300M0 55H300M0 102H300" stroke="var(--border)" stroke-dasharray="4 4"/>
    <polyline fill="none" stroke="var(--accent)" stroke-linejoin="round" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${path}"/>
    ${coords.map(([x,y],i)=>coords.length<32||i===0||i===coords.length-1?`<circle cx="${x}" cy="${y}" r="3" fill="var(--accent)" stroke="var(--panel)"><title>${dateFmt(points[i].date)} · ${f(values[i])} ${e(unit)}</title></circle>`:'').join('')}</svg></div>
    <div class="row between micro"><span>${dateFmt(first.date)}</span><span>${dateFmt(last.date)}</span></div>`;
}
function bars(data,labels,selectedColor='var(--accent)'){
  const max=Math.max(1,...data);
  return `<div class="columns">${data.map((v,i)=>{
    const value=v>=1000?f(v/1000)+'k':f(v);
    const description=e(labels[i])+' · '+f(v);
    return `<div title="${description}" aria-label="${description}"><small>${value}</small>
      <div class="bar-well"><span style="height:${Math.max(0,v/max*100)}%;background:${selectedColor}"></span></div>
      <span>${e(labels[i])}</span></div>`;
  }).join('')}</div>`;
}
function layout(){let content;try{content=pages[screen]?.()||homePage()}catch(err){console.error(err);content=`<div class="notice error">This screen encountered an error: ${e(err.message)}. Your saved data has not been deleted.</div>${action('go-home','Dashboard','btn primary')}`}
$('#app').innerHTML=`<div class="layout"><aside class="sidebar"><div class="brand"><span>FORGE<span class="accent">.</span></span></div><div class="nav-label">Training</div>${NAV.slice(0,4).map(n=>navBtn(n)).join('')}<div class="nav-label">Your data</div>${NAV.slice(4,9).map(n=>navBtn(n)).join('')}<div class="nav-label">App</div>${navBtn(NAV[9])}</aside><main class="main"><div class="topbar"><div class="wordmark">FORGE<span class="accent">.</span></div><div class="head-right"><span class="date-pill">${dateFmt(new Date(),{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span><span id="forge-sync-pill" class="tag" title="Cloud sync status">${e(window.FORGE_SYNC?.status?.()||'Local only')}</span>${action('open-settings',navIcon('settings'),'btn icon','aria-label="Settings"')}</div></div>${!persistent?'<div class="notice error"><b>Storage unavailable.</b> Changes may not survive reopening. Use a supported browser and export backups.</div>':''}${['workout','programs','exercises'].includes(screen)&&!(screen==='workout'&&state.activeWorkout)?trainingLinks():['analytics','progress','ascension','athlete','rewards'].includes(screen)?progressLinks():''}${content}</main><nav class="bottom-nav" aria-label="Main">${[NAV[0],NAV[6],NAV[1],NAV[5],['more','','More']].map(n=>navBtn(n,true)).join('')}</nav></div><div id="modal-root"></div>`;renderModal();refreshTimers()}
function navIcon(key){
  const paths={
    home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
    workout:'M2 10v4m3-8v12m3-10v8m0-4h8m0-4v8m3-10v12m3-8v4',
    programs:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 14h2m4 0h2',
    exercises:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    nutrition:'M4 3v5a3 3 0 0 0 6 0V3M7 3v18M19 3q-5 3-5 11h5m0-11v18',
    analytics:'M3 20h18M4 15l6-6 4 4 7-9m-6 0h6v6',
    progress:'M3 5h18v14H3zM7 5v5m5-5v7m5-7v5',
    cardio:'M2 12h5l3-8 4 16 3-8h5',
    sleep:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
    settings:'M3 7h5m4 0h9M3 17h9m4 0h5M8 5h4v4H8zM12 15h4v4h-4z',
    more:'M4 6h16M4 12h16M4 18h16'
  };
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
}
function navBtn(n,mobile=false){
  const key=n[0],label=({home:'Home',analytics:'Progress',progress:'Body'})[key]||n[2];
  const section=({programs:'workout',exercises:'workout',progress:'analytics',ascension:'analytics',athlete:'analytics',rewards:'analytics',sleep:'more',cardio:'more',settings:'more'})[screen]||screen;
  const active=(mobile?section:screen)===key;
  return `<button class="${mobile?'':'nav-link '}${active?'active':''}" ${active?'aria-current="page"':''} data-action="${key==='more'?'mobile-more':'nav'}" data-page="${key}"><span class="nav-icon">${navIcon(key)}</span><span>${e(label)}</span></button>`;
}
function sectionLinks(items){
  return `<nav class="section-links" aria-label="Related screens">${items.map(([page,title])=>`<button data-action="nav" data-page="${page}" ${screen===page?'aria-current="page"':''}>${title}</button>`).join('')}</nav>`;
}
const trainingLinks=()=>sectionLinks([['workout','Workouts'],['programs','Programs'],['exercises','Exercises']]);
const progressLinks=()=>sectionLinks([['analytics','Performance'],['progress','Body'],['ascension','Rank'],['athlete','Athlete'],['rewards','Rewards']]);
function render(){
  const form=screen==='settings' && $('form[data-form="settings"]');
  const draft=form ? Array.from(form.elements).filter(el=>el.dataset.dirty)
    .map(el=>[el.name,el.value,el===document.activeElement]) : [];
  layout();
  ForgeMotion.refresh([screen,view.rewardTab,view.stat,view.historyType,view.rewardPage,view.range,view.tab].join('|'));
  for(const [name,value,focused] of draft){
    const input=$('form[data-form="settings"]')?.elements.namedItem(name);
    if(input){input.value=value;input.dataset.dirty='1';if(focused)input.focus({preventScroll:true});}
  }
}
function refreshSyncPanel(){
  if(screen!=='settings')return;
  const panel=$('#forge-sync-panel');
  if(panel && !panel.contains(document.activeElement?.closest('input')))
    panel.outerHTML=window.FORGE_SYNC.panelHTML();
}
function refreshTimers(){if(replacing)return;
if(!modal&&['home','ascension','athlete','rewards'].includes(screen)&&progressionDay&&progressionDay!==Ascension.dateOf(Date.now())){
  progressionDay=null;render();return;
}
const w=state.activeWorkout,c=state.activeCardio;if(w){const el=$('#workout-clock');if(el)el.textContent=durationFmt((Date.now()-new Date(w.startedAt).getTime())/1000);const rt=$('#rest-clock');if(rt){let secs=Math.ceil((num(w.restUntil)-Date.now())/1000);rt.textContent=secs>0?clockFmt(secs):'00:00';if(secs<=0&&w.restUntil){w.restUntil=null;save();rt.closest('.rest-area')?.classList.add('hide');if(document.visibilityState==='visible')toast('Rest complete — ready for your next set.')}}}
if(c){let elapsed=Date.now()-new Date(c.startedAt).getTime()-num(c.pauseMs)-(c.pausedAt?Date.now()-new Date(c.pausedAt).getTime():0);const el=$('#cardio-clock');if(el)el.textContent=durationFmt(elapsed/1000);const d=$('#cardio-distance');if(d)d.textContent=f(c.distanceKm,2)+' km'}}
async function init(){try{db=await openDB();checkpoint=(await idbGet('syncCheckpoint'))??null;await loadIllustrations();const saved=await idbGet('state');if(saved&&saved.schemaVersion!==1)throw Error('Unsupported database version');if(saved&&saved.schemaVersion===1){state={...defaultState(),...saved,settings:{...defaultState().settings,...saved.settings}}}}catch(err){persistent=false;console.warn('IndexedDB unavailable',err)}if(!state.settings.gymEquipment)state.settings.gymEquipment=defaultState().settings.gymEquipment;if(!state.settings.homeEquipment)state.settings.homeEquipment=defaultState().settings.homeEquipment;upgradeSavedHomeWeekly();if(persistent&&initializeProgression(state))save();render();intervalId=setInterval(refreshTimers,1000);if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>toast('Offline setup failed. Reopen online to retry.','error'));if(state.activeCardio?.gpsEnabled&&!state.activeCardio.pausedAt)startGPS()}
/* Dashboard, programs, exercise library, live training */
const activeProgram=()=>state.programs.find(p=>p.id===state.settings.selectedProgramId)||null;
function nextSession(){const p=activeProgram();if(!p?.sessions?.length)return null;if(state.settings.scheduleMode==='flex')return {program:p,session:p.sessions[(state.settings.pointer||0)%p.sessions.length],index:(state.settings.pointer||0)%p.sessions.length};let wd=dayOfWeek();if(p.id.startsWith(HOME_WEEKLY_PREFIX)){const completed=new Set(weekWorkouts().filter(w=>w.programId===p.id&&validSets(w)>0).map(w=>w.sessionId));for(let offset=0;offset<=7;offset++){const target=(wd+offset)%7;const ss=p.sessions.find(s=>num(s.weekday,-1)===target&&(wd+offset>=7||!completed.has(s.id)));if(ss)return {program:p,session:ss,index:p.sessions.indexOf(ss),...(offset?{inDays:offset}:{})}}}let assigned=p.sessions.find(s=>num(s.weekday,-1)===wd);if(assigned)return {program:p,session:assigned,index:p.sessions.indexOf(assigned)};for(let i=1;i<=7;i++){const target=(wd+i)%7,ss=p.sessions.find(s=>num(s.weekday,-1)===target);if(ss)return {program:p,session:ss,index:p.sessions.indexOf(ss),inDays:i}}return {program:p,session:p.sessions[0],index:0}}
function sessionName(){const n=nextSession();return n?.session?.name||'Your next session'}
function meter(label,value,target,display,green=false){
  const percent=Math.max(0,Math.min(100,value/Math.max(1,target)*100));
  return `<div class="meter"><div class="row between"><b>${label}</b><span>${display}</span></div>
    <div class="progress-track" aria-hidden="true"><div class="progress-fill ${green?'lime':''}" style="width:${percent}%"></div></div></div>`;
}
function homePage(){
  const live=state.activeWorkout,next=nextSession(),week=weekWorkouts(),today=day(),target=state.settings.days;
  const recent=[...state.workouts].sort((a,b)=>new Date(b.finishedAt)-new Date(a.finishedAt)).slice(0,3);
  const completed=week.filter(w=>day(w.finishedAt)===today);
  const food=foodDaily(),range=totalRange(food.entries,foodMacros),goals=state.settings.targets;
  const body=[...state.bodyRecords].filter(b=>b.weight!=null&&b.weight!=='').sort((a,b)=>a.date.localeCompare(b.date));
  const latest=body.at(-1),prs=derivePRs();
  const status=live?'In progress':next?.inDays?'Next · '+dateFmt(addDays(today,next.inDays),{weekday:'long',day:'numeric',month:'short'}):next?'Up next':'Training';
  const launch=live?action('nav','Resume workout','btn primary','data-page="workout"'):next?
    action('start-session',next.inDays?'Start early':'Start workout','btn primary',`data-program="${e(next.program.id)}" data-session="${e(next.session.id)}"`):
    action('nav','Choose program','btn primary','data-page="programs"');
  return `<div class="row between day-title"><h1>Today</h1><span class="muted">${dateFmt(today,{weekday:'long',day:'numeric',month:'short'})}</span></div>
    <div class="home-board">
    <section class="card training-focus">
      <div class="eyebrow">${status}</div>
      <h2>${e(live?.name||next?.session.name||'Ready to train?')}</h2>
      <div class="muted">${live?countLabel(validSets(live),'set')+' logged · '+countLabel(live.exercises.length,'exercise'):next?
        e(next.program.name)+' · '+countLabel(next.session.exercises.length,'exercise'):'Start a blank workout or follow a program.'}</div>
      <div class="focus-actions">${launch}${live?'':action('quick-start','Freestyle','btn ghost')}</div>
    </section>
    ${progressionCard()}<section class="card weekly"><div class="row between"><h3>This week</h3><b>${week.length} / ${target} sessions</b></div>
    <div class="seven">${Array.from({length:7},(_,i)=>{
      const date=addDays(weekStart(),i),done=week.some(w=>day(w.finishedAt)===date);
      return `<div class="${done?'trained':''} ${today===date?'today':''}" aria-label="${dateFmt(date)}${done?', trained':''}">${'MTWTFSS'[i]}<b>${done?'✓':localDate(date).getDate()}</b></div>`;
    }).join('')}</div>
    <div class="micro">${completed.length?e(completed.map(w=>w.name).join(', '))+' completed today':next?.inDays?'No workout scheduled today':week.length>=target?'Weekly target reached':(target-week.length)+' sessions to your target'}</div></section>
    <section class="card"><div class="row between"><h3>Nutrition</h3>${action('nutrition-add','+ Log food','btn small')}</div>
      ${meter('Energy',food.kcal,goals.calories,boundsText(range.kcal)+' / '+f(goals.calories)+' kcal')}
      ${meter('Protein',food.protein,goals.protein,boundsText(range.protein)+' / '+f(goals.protein)+' g',true)}
    </section>
    <section class="card"><div class="row between"><h3>Body weight</h3>${action('body-add','+ Measure','btn small')}</div>
      ${latest?`<div class="metric">${f(latest.weight)} <span>kg · ${dateFmt(latest.date)}</span></div>`:'<p class="muted">Add your first measurement to start tracking.</p>'}
      ${body.length>1?`<span class="micro">${signed(latest.weight-body.at(-2).weight)} kg since ${dateFmt(body.at(-2).date)}</span>`:''}
      ${action('nav','View measurements','btn small text-link','data-page="progress"')}</section>
    <section class="card"><div class="row between"><h3>Recent workouts</h3>${action('nav','History','btn small text-link','data-page="workout"')}</div>
      ${recent.map(w=>`<button class="history-line" data-action="workout-detail" data-id="${e(w.id)}"><span>${e(w.name)}<small>${dateFmt(w.finishedAt)} · ${durationFmt(w.durationSec)}</small></span><b>${validSets(w)} sets</b></button>`).join('')||'<p class="muted">Your first finished workout will appear here.</p>'}
    </section><section class="card"><div class="row between"><h3>Personal records</h3>${action('nav','Progress','btn small text-link','data-page="analytics"')}</div>
      ${prs.slice(0,3).map(recordLine).join('')||'<p class="muted">Repeat a lift to compare your best sets.</p>'}
    </section></div>`;
}
function signed(n){return (n>0?'+':'')+f(n)}
function recordLine(p){
  return `<div class="list-item"><div><b>${e(exercise(p.exerciseId).name)}</b><div class="sub-line">${e(prLabel(p.metric,p.value))}</div></div><span class="micro">${dateFmt(p.date)}</span></div>`;
}
function prLabel(m,v){if(m==='weight')return `${f(v)} kg max weight`;if(m==='e1rm')return `${f(v)} kg estimated 1RM`;if(m.startsWith('reps@'))return `${f(v,0)} reps at ${m.slice(5)} kg`;if(m==='time')return `${f(v,0)} sec hold`;if(m==='assistance')return `${f(v)} kg assistance`;return `${f(v,0)} repetitions`}
function availableExercises(env){const allowed=state.settings[env==='home'?'homeEquipment':'gymEquipment']||[];return allExercises().filter(x=>allowed.includes(x.equipment)||x.equipment==='Bodyweight')}
function generateProgram(daysCount,duration,env,experience){const eligible=availableExercises(env);const has=id=>eligible.some(x=>x.id===id);const choose=(ids)=>ids.find(has);const split=daysCount>=4?['Upper A','Lower A','Upper B','Lower B']:daysCount===3?['Full Body A','Full Body B','Full Body C']:daysCount===2?['Full Body A','Full Body B']:['Full Body'];const sessions=[];for(let index=0;index<daysCount;index++){let type=split[index%split.length],upper=type.startsWith('Upper'),lower=type.startsWith('Lower'),even=index%2===0;let groups=upper?[['db-bench','barbell-bench','pushup'],['pullup','assisted-pullup','lat-pull','db-row','inverted-row'],['db-ohp','ohp','pike'],['db-row','cable-row','bb-row'],['lateral','facepull'],['db-curl','bb-curl','hammer'],['overhead-tri','tricep-push','dip']]:lower?[['goblet','squat','bw-squat','legpress'],['db-rdl','rdl','glute-bridge'],['lunge','split-squat','bw-squat'],['legcurl','glute-bridge'],['db-calf','calf'],['plank','hollow','dead-bug']]:[['goblet','squat','bw-squat'],['pushup','db-bench','barbell-bench'],['pullup','assisted-pullup','db-row','inverted-row'],['db-rdl','rdl','glute-bridge'],['db-ohp','pike','ohp'],['plank','dead-bug']];if(!even)groups=groups.map(a=>[...a].reverse());const result=[];groups.forEach(g=>{let ex=choose(g);if(ex&&!result.some(x=>x.exerciseId===ex))result.push(newSessionExercise(ex,experience==='advanced'?4:3,experience==='beginner'?10:8,90))});const cali=upper?['pullup','assisted-pullup','pushup','dip','inverted-row']:lower?['glute-bridge','hanging-knee','plank']:['pushup','inverted-row','hollow'];let cal=cali.find(x=>has(x)&&!result.some(a=>a.exerciseId===x));if(cal)result.push(newSessionExercise(cal,2,8,80));let mobility=['hip-flexor','deep-squat','t-spine','hamstring-stretch','shoulder-pass','ankle','cat-cow'].filter(has);mobility.slice(index%2,2+index%2).forEach(ex=>result.push(newSessionExercise(ex,2,exercise(ex).track==='time'?30:10,30)));const maxExercises=Math.max(3,Math.floor((duration-9)/12));const limited=result.slice(0,Math.min(result.length,maxExercises));if(limited.length>2&&!limited.some(x=>exercise(x.exerciseId).kind==='mobility')&&mobility.length)limited[limited.length-1]=newSessionExercise(mobility[0],2,30,30);sessions.push({id:uid(),name:type,weekday:daysCount===4?[0,1,3,4][index]:daysCount===3?[0,2,4][index]:index%7,exercises:limited})}return {id:uid(),name:`${daysCount}-Day ${env==='gym'?'Gym':'Home'} Training`,createdAt:now(),environment:env,description:`${duration}-minute target · ${experience} · Muscle, calisthenics and mobility`,sessions}}

const HOME_WEEKLY_PREFIX='forge-home-weekly-v1-';
const HOME_WEEKLY_EXTRA=[
  [2,'Full-Body Mobility',[['cat-cow',2,10,30],['t-spine',2,8,30],['shoulder-pass',2,12,30],['hip-flexor',2,30,30],['deep-squat',2,30,30],['ankle',2,10,30]]],
  [5,'Calisthenics & Core',[['pushup',2,10,60],['bw-squat',2,12,60],['glute-bridge',2,12,45],['dead-bug',2,10,45],['plank',2,30,45],['hollow',2,30,45]]]
];
const HOME_WEEKLY_DESCRIPTION="Mon/Tue/Thu/Fri: strength (40–55 min); Wed: mobility (20–25 min); Sat: easy calisthenics & core (20–30 min); Sun: rest. Dumbbells, bench and bodyweight. Leave 2–3 reps in reserve; Saturday stay comfortably below failure. Unilateral reps and stretches are per side. Log your actual weight.";
function addHomeRecoveryDays(plan){
  let added=0;
  for(const [weekday,name,rows] of HOME_WEEKLY_EXTRA){
    if(plan.sessions.some(s=>num(s.weekday,-1)===weekday))continue;
    const id=plan.id+'-day-'+weekday;
    if(plan.sessions.some(s=>s.id===id))continue;
    const session={id,name,weekday,exercises:rows.map((row,i)=>({...newSessionExercise(...row),uid:id+'-ex-'+i}))};
    const index=plan.sessions.findIndex(s=>num(s.weekday,-1)>weekday);
    if(index<0)plan.sessions.push(session);else plan.sessions.splice(index,0,session);
    added++;
  }
  if(added&&plan.description==="Mon / Tue / Thu / Fri · 40–55 min · Dumbbells, bench and bodyweight. Wed/Sat: easy walking and mobility; Sun: rest. Use controlled reps, leave 2–3 reps in reserve, and log your actual weight. Unilateral reps are per side.")plan.description=HOME_WEEKLY_DESCRIPTION;
  return added;
}
function upgradeSavedHomeWeekly(){
  // Only migrate original presets. Never recreate a deleted plan or overwrite custom sessions.
  const candidates=state.programs.filter(p=>typeof p.id==='string'&&p.id.startsWith(HOME_WEEKLY_PREFIX)&&p.description==="Mon / Tue / Thu / Fri · 40–55 min · Dumbbells, bench and bodyweight. Wed/Sat: easy walking and mobility; Sun: rest. Use controlled reps, leave 2–3 reps in reserve, and log your actual weight. Unilateral reps are per side."&&Array.isArray(p.sessions)&&HOME_WEEKLY_EXTRA.some(([weekday])=>!p.sessions.some(s=>num(s.weekday,-1)===weekday)));
  if(!candidates.length)return 0;
  let added=0;
  update(s=>{
    for(const plan of candidates){
      const active=s.settings.selectedProgramId===plan.id;
      const previousNext=active?plan.sessions[s.settings.pointer%plan.sessions.length]?.id:null;
      const count=addHomeRecoveryDays(plan);
      added+=count;
      if(active&&count){
        if(s.settings.days===4)s.settings.days=plan.sessions.length;
        const nextIndex=plan.sessions.findIndex(x=>x.id===previousNext);
        if(nextIndex>=0)s.settings.pointer=nextIndex;
      }
    }
  },false);
  return added;
}
function homeWeeklyProgram(){
  const days=[
    [0,'Upper Body A',[['db-bench',3,8,120],['db-row',3,10,120],['db-ohp',3,8,120],['lateral',2,12,60],['hammer',2,10,60],['overhead-tri',2,10,60],['shoulder-pass',2,10,30]]],
    [1,'Lower Body A',[['goblet',3,10,120],['db-rdl',3,10,120],['split-squat',2,8,90],['db-calf',2,15,60],['plank',3,30,45],['hip-flexor',2,30,30]]],
    [3,'Upper Body B',[['pushup',3,10,90],['db-row',3,12,90],['db-ohp',2,10,90],['lateral',2,15,60],['db-curl',2,12,60],['overhead-tri',2,12,60],['t-spine',2,8,30]]],
    [4,'Lower Body B',[['split-squat',3,8,120],['db-rdl',3,12,120],['glute-bridge',3,12,60],['calf',2,15,60],['dead-bug',3,10,45],['hamstring-stretch',2,30,30]]]
  ];
  const plan={id:HOME_WEEKLY_PREFIX+uid(),name:'Home Strength & Athleticism',createdAt:now(),environment:'home',description:HOME_WEEKLY_DESCRIPTION,sessions:days.map(([weekday,name,rows])=>({id:uid(),name,weekday,exercises:rows.map(row=>newSessionExercise(...row))}))};
  addHomeRecoveryDays(plan);
  return plan;
}
function activateHomeWeekly(){
  let plan=state.programs.find(p=>p.id.startsWith(HOME_WEEKLY_PREFIX));
  if(!plan)plan=homeWeeklyProgram();
  const active=state.settings.selectedProgramId===plan.id;
  if(!active&&state.settings.selectedProgramId&&!confirm('Activate Home Strength & Athleticism? Your other plans and workout history will be kept.'))return;
  let added=0;
  update(s=>{
    const existing=s.programs.find(p=>p.id===plan.id);
    const previousNext=existing?.sessions[s.settings.pointer%existing.sessions.length]?.id;
    if(!existing)s.programs.push(plan);
    else added=addHomeRecoveryDays(existing);
    if(!active){s.settings.selectedProgramId=plan.id;s.settings.pointer=0;s.settings.scheduleMode='fixed';s.settings.days=plan.sessions.length;s.settings.environment='home';}
    else if(added){
      s.settings.days=plan.sessions.length;
      const nextIndex=plan.sessions.findIndex(x=>x.id===previousNext);
      if(nextIndex>=0)s.settings.pointer=nextIndex;
    }
  },false);
  view.programId=plan.id;render();toast(added?'Mobility and calisthenics added.':active?'Weekly plan opened.':'Weekly home plan activated.');
}

function programsPage(){const selected=state.programs.find(p=>p.id===view.programId);return `<div class="page-header"><div><h1>Programs</h1></div><div class="page-actions">${action('create-program','+ Manual plan','btn')}${action('generate-program','Generate plan','btn primary')}</div></div>
<div class="card" style="margin-bottom:18px"><div class="card-head"><div><span class="tag orange">WEEKLY HOME PLAN</span><h2 style="margin-top:10px">Home Strength &amp; Athleticism</h2><p class="micro">Mon–Sat · 4 strength + mobility + calisthenics · Sunday rest</p></div></div><div class="row wrap">${action('home-weekly',state.programs.some(p=>p.id.startsWith(HOME_WEEKLY_PREFIX)&&HOME_WEEKLY_EXTRA.some(([weekday])=>!p.sessions.some(s=>num(s.weekday,-1)===weekday)))?'Update home weekly plan':'Use home weekly plan','btn primary')}</div></div>
${selected?`<div class="card" style="margin-bottom:18px"><div class="card-head"><div><h2>${e(selected.name)}</h2><div class="micro">${e(selected.description||'Custom training program')} · ${e(cap(selected.environment))}</div></div>${action('program-back','Close','btn small')}</div><div class="row wrap" style="margin-bottom:14px">${action('program-edit','Edit details','btn small',`data-id="${e(selected.id)}"`)}${action('program-session-add','+ Add session','btn small primary',`data-id="${e(selected.id)}"`)}${action('program-activate',activeProgram()?.id===selected.id?'✓ Active program':'Set active','btn small',`data-id="${e(selected.id)}"`)}${action('program-duplicate','Duplicate','btn small',`data-id="${e(selected.id)}"`)}${action('program-delete','Delete','btn small danger',`data-id="${e(selected.id)}"`)}</div>${selected.sessions.length?selected.sessions.map((ss,i)=>`<div class="session-block"><div class="session-top"><div><b>${e(ss.name)}</b><div class="micro">${ss.exercises.length} exercises · ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][num(ss.weekday)]}</div></div><div class="row wrap">${action('start-session','▶','btn small primary',`data-program="${e(selected.id)}" data-session="${e(ss.id)}"`)}${action('session-edit','Edit','btn small',`data-program="${e(selected.id)}" data-session="${e(ss.id)}"`)}${action('session-delete','✕','btn small danger',`data-program="${e(selected.id)}" data-session="${e(ss.id)}"`)}</div></div>${ss.exercises.length?ss.exercises.map(x=>`<div class="list-item"><div><div class="main-line">${e(exercise(x.exerciseId).name)}</div><div class="sub-line">${e(exercise(x.exerciseId).primary)} · ${x.sets} sets × ${x.reps} ${exercise(x.exerciseId).track==='time'?'seconds':'reps'} · ${x.rest}s rest</div></div>${action('exercise-details','Details','btn small ghost',`data-id="${e(x.exerciseId)}"`)}</div>`).join(''):empty('＋','No exercises','Edit this session to add exercises.')}</div>`).join(''):empty('▦','No sessions yet','Add a session to build this program.')}</div>`:''}
${!state.programs.length?empty('▦','No training plans yet','Generate a personalized program in seconds, or design your own.',action('generate-program','Generate your first plan','btn primary')):`<div class="grid cols-2 program-grid">${state.programs.map(p=>`<div class="program-card ${p.id===state.settings.selectedProgramId?'active':''}"><div class="row between"><span class="tag ${p.id===state.settings.selectedProgramId?'orange':''}">${p.id===state.settings.selectedProgramId?'● ACTIVE':'SAVED PROGRAM'}</span><span class="micro">${dateFmt(p.createdAt)}</span></div><h2 style="margin-top:17px">${e(p.name)}</h2><p class="micro">${e(p.description||'Your own training plan')}</p><div class="row wrap" style="margin:18px 0"><span class="tag">${p.sessions.length} sessions</span><span class="tag">${cap(p.environment)}</span><span class="tag">${sum(p.sessions,x=>x.exercises.length)} exercises</span></div><div class="program-actions">${action('program-view','View plan','btn primary',`data-id="${e(p.id)}"`)}${p.id!==state.settings.selectedProgramId?action('program-activate','Activate','btn',`data-id="${e(p.id)}"`):''}</div></div>`).join('')}</div>`}`}
function exercisesPage(){const q=String(view.search||'').toLowerCase(),kind=view.kind||'all',equipment=view.equipment||'all',all=allExercises().filter(x=>(x.name+' '+x.primary+' '+x.secondary).toLowerCase().includes(q)&&(kind==='all'||x.kind===kind)&&(equipment==='all'||x.equipment===equipment)&&(view.favoritesOnly?state.favorites.includes(x.id):true));return `<div class="page-header"><div><h1>Exercises</h1></div>${action('exercise-create','+ Custom exercise','btn primary')}</div><div class="card"><div class="filters"><div class="field" style="flex:2;min-width:190px"><label for="exercise-search">Search exercises</label><input id="exercise-search" placeholder="Search by name or muscle…" value="${e(view.search||'')}"></div><div class="field"><label for="exercise-kind">Type</label><select id="exercise-kind">${[['all','All types'],['strength','Strength'],['calisthenics','Calisthenics'],['mobility','Mobility'],['power','Power'],['agility','Agility']].map(([v,t])=>`<option value="${v}" ${kind===v?'selected':''}>${t}</option>`).join('')}</select></div><div class="field"><label for="exercise-equipment">Equipment</label><select id="exercise-equipment"><option value="all">All equipment</option>${defaultOptions(EQUIPMENT,equipment)}</select></div></div><div class="row between" style="margin-bottom:10px"><span class="micro">${all.length} exercises</span>${action('favorites-toggle',view.favoritesOnly?'★ Favorites only':'☆ Show favorites','btn small')}</div>${all.length?`<div class="grid cols-2">${all.map(x=>`<div class="card soft"><div class="row between"><span class="tag ${x.kind==='mobility'?'lime':x.kind==='calisthenics'?'orange':''}">${e(cap(x.kind))}</span>${action('exercise-favorite',state.favorites.includes(x.id)?'★':'☆','tiny-btn',`data-id="${e(x.id)}" aria-label="Favorite ${e(x.name)}"`)}</div><h3 style="margin:13px 0 6px">${e(x.name)}</h3><div class="micro">${e(x.primary)} ${x.secondary?'· '+e(x.secondary):''} · ${e(x.equipment)}</div><div class="micro" style="margin:11px 0">${e(x.instructions)}</div><div class="row between"><span class="tag">${e(x.difficulty)}</span><div class="row">${action('exercise-details','Exercise details','btn small',`data-id="${e(x.id)}"`)}${x.custom?action('exercise-edit','Edit','btn small',`data-id="${e(x.id)}"`):''}</div></div></div>`).join('')}</div>`:empty('◇','No matching exercises','Try another filter or add a custom exercise.')}</div>`}
function workoutPage(){if(state.activeWorkout)return liveWorkoutPage();const history=state.workouts.slice().sort((a,b)=>new Date(b.finishedAt)-new Date(a.finishedAt));return `${apReceipt()}<div class="page-header"><div><h1>Workouts</h1></div><div class="page-actions">${action('quick-start','Freestyle','btn')}${nextSession()?action('start-next','Start next session','btn primary'):action('nav','Choose program','btn primary','data-page="programs"')}</div></div><div class="card" style="margin-bottom:18px"><div class="card-head"><h3>Workout history</h3><span class="tag">${history.length} sessions · ${sum(history,validSets)} sets</span></div>${history.length?history.map(w=>`<div class="list-item"><div class="row"><div><div class="main-line">${e(w.name)}</div><div class="sub-line">${dateFmt(w.finishedAt,{month:'short',day:'numeric',year:'numeric'})} · ${validSets(w)} sets · ${durationFmt(w.durationSec)}</div></div></div><div class="row"><span class="tag">${f(volume(w),0)} kg</span>${action('workout-detail','View','btn small',`data-id="${e(w.id)}"`)}</div></div>`).join(''):empty('◈','No completed workouts','Starting and finishing a workout creates your first permanent training record.')}</div>`}
function liveWorkoutPage(){
  const w=state.activeWorkout;
  return `<div class="page-header"><div><div class="eyebrow">Live workout</div><h1>${e(w.name)}</h1></div>
    ${action('workout-rename','Rename','btn small ghost')}</div>
    <div class="workout-sticky">
      <div class="row between"><b id="workout-clock">${durationFmt((Date.now()-new Date(w.startedAt).getTime())/1000)}</b>
      <span class="micro" id="set-count" aria-live="polite">${countLabel(validSets(w),'set')} done</span>
      ${action('workout-finish','Finish','btn primary')}</div>
      <div class="rest-area row between ${w.restUntil>Date.now()?'':'hide'}">
        <b>Rest <span id="rest-clock">${clockFmt(w.restUntil?Math.ceil((w.restUntil-Date.now())/1000):0)}</span></b>
        <div class="row">${action('rest-add','+15s','btn small','aria-label="Add 15 seconds"')}${action('rest-skip','Skip rest','btn small ghost')}</div>
      </div>
    </div>
    ${w.exercises.map(exerciseLog).join('')}
    ${action('workout-add-exercise','+ Add exercise','add-row')}
    <div class="row between end-session">${action('workout-abandon','Discard session','btn danger')}${action('workout-finish','Finish workout','btn primary')}</div>`;
}
function priorSets(x){
  const previous=exerciseHistory(x.exerciseId).find(w=>w.id!==state.activeWorkout?.editOriginalId&&w.exercises.some(a=>a.exerciseId===x.exerciseId&&a.sets.some(s=>s.complete&&!s.skipped)));
  return previous?.exercises.find(a=>a.exerciseId===x.exerciseId)?.sets.filter(s=>s.complete&&!s.skipped)||[];
}
function logFields(track){
  if(track==='time')return ['durationSec'];
  if(track==='weight')return ['weight','reps'];
  if(track==='assisted')return ['assisted','reps'];
  return ['reps'];
}
const setLabels={durationSec:'Sec',weight:'Kg',assisted:'Assist kg',reps:'Reps',rpe:'RPE',rir:'RIR'};
function exerciseLog(x,i){
  const ex=loggedExercise(x),prev=priorSets(x),fields=logFields(ex.track);
  const target=`data-ex="${e(x.uid)}"`;
  return `<section class="card exercise-log">
    <div class="row between"><span class="metric-label">${String(i+1).padStart(2,'0')} / ${e(ex.primary)} · ${e(ex.kind)}</span>
      ${action('exercise-details',exerciseIllustrations[ex.id]?'Illustration & details':'Details','btn small text-link',`data-id="${e(ex.id)}"`)}</div>
    <h2>${e(ex.name)}</h2>
    ${ex.track==='weight'?'<div class="micro">'+e(apUnits[loggedUnit(x,ex)]||'Total kg')+'</div>':''}
    <div class="log-grid log-labels ${fields.length===1?'one-value':''}" aria-hidden="true"><span>Set</span><span>Previous</span>${fields.map(key=>`<span>${setLabels[key]}</span>`).join('')}<span>Done</span></div>
    <div class="log-rows">${x.sets.map((set,index)=>setRow(x,set,index,prev[index])).join('')}</div>
    <div class="log-footer">${action('set-add','+ Set','btn small',target)}
      <label>Rest <input type="number" inputmode="numeric" min="0" max="600" step="1" id="log-${e(x.uid)}-restSec" data-field="restSec" ${target} value="${e(x.restSec??0)}" aria-label="Rest seconds"> s</label>
      ${action('log-tools','Options','btn small ghost','aria-expanded="false"')}
    </div>
    <div class="log-tools hide"><div class="exercise-note"><input placeholder="Exercise notes" value="${e(x.notes||'')}" id="log-${e(x.uid)}-notes" data-field="notes" ${target} aria-label="Exercise notes"></div>
      <div class="row wrap">${action('workout-ex-move','Move up','btn small',target+' data-direction="-1"')}${action('workout-ex-move','Down','btn small',target+' data-direction="1"')}${action('workout-ex-remove','Remove','btn small danger',target)}</div></div>
    <div class="micro log-note">${e(x.notes||'')}</div></section>`;
}
function setRow(x,set,index,prev){
  const fields=logFields(loggedExercise(x).track),n=index+1;
  const attrs=`data-ex="${e(x.uid)}" data-set="${e(set.id)}"`;
  const prior=prev?fields.map(k=>f(prev[k]||0,3)).join(' × ')+(fields[0]==='durationSec'?'s':''):'—';
  const input=key=>{
    const [min,max,step]=workoutLimits[key];
    return `<input type="number" id="log-${e(x.uid)}-${e(set.id)}-${key}" ${attrs} data-field="${key}" aria-label="Set ${n} ${setLabels[key]}" inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" value="${e(set[key]??'')}">`;
  };
  return `<div class="set-block ${set.complete?'done':set.skipped?'skipped':''}">
    <div class="log-grid ${fields.length===1?'one-value':''}">
      ${action('set-options',(set.warmup?'W':n)+' ˅','set-index',`aria-label="Set ${n} effort and options" aria-expanded="false"`)}
      ${prev?action('copy-set',prior,'copy-set',attrs+` aria-label="Use previous set ${n}, ${prior}"`):'<span class="micro">—</span>'}
      ${fields.map(input).join('')}
      ${action('set-done',set.skipped?'–':set.complete?'✓':'○','complete-set',attrs+` aria-pressed="${set.complete}" aria-label="Complete set ${n}"`)}
    </div>
    <div class="set-tools hide"><label>RPE${input('rpe')}</label><label>RIR${input('rir')}</label>
      ${loggedExercise(x).track==='bodyweight'?'<label>Extra kg'+input('weight')+'</label>':''}
      ${action('ap-warmup',set.warmup?'Warm-up ✓':'Warm-up','btn small',attrs+' aria-pressed="'+!!set.warmup+'"')}
      ${action('set-skip',set.skipped?'Restore':'Skip','btn small',attrs)}${action('set-remove','Remove','btn small danger',attrs)}</div>
  </div>`;
}
function updateSessionBar(){
  const w=state.activeWorkout,count=$('#set-count'),rest=$('.workout-sticky .rest-area');
  if(!w)return;
  if(count)count.textContent=countLabel(validSets(w),'set')+' done';
  if(rest){rest.classList.toggle('hide',!(w.restUntil>Date.now()));refreshTimers();}
}
function refreshSet(button,x,set){
  const row=button.closest?.('.set-block');
  if(row){
    const index=x.sets.indexOf(set);
    const open=!row.querySelector('.set-tools').classList.contains('hide');
    const focused=document.activeElement===button;
    const container=row.parentElement;
    row.outerHTML=setRow(x,set,index,priorSets(x)[index]);
    const next=container.children[index];
    if(set.complete&&button.dataset.action==='set-done'){
      ForgeMotion.play(next.querySelector('.complete-set'),{transform:'scale(.72)'},{transform:'scale(1)'},170);
      ForgeMotion.enter($('#set-count'));ForgeMotion.feedback('set');
    }
    if(open)toggleTools(next.querySelector('.set-index'),next.querySelector('.set-tools'));
    if(focused)next.querySelector('[data-action="'+button.dataset.action+'"]')?.focus({preventScroll:true});
  }
  updateSessionBar();
}
function toggleTools(button,tools){
  const hidden=tools.classList.toggle('hide');
  ForgeMotion.enter(hidden?button:tools);
  button.setAttribute('aria-expanded',String(!hidden));
}
function repeatSet(button){
  const {x,s}=editActiveSet(button);
  if(!s)return;
  const prev=priorSets(x)[x.sets.indexOf(s)];
  if(!prev)return;
  const fields=logFields(loggedExercise(x).track);
  const values=Object.fromEntries(fields.map(k=>[k,prev[k]??0]));
  if(!checkSet(x,{...s,...values}))return;
  Object.assign(s,values);
  save();refreshSet(button,x,s);
}
function progressPage(){const all=[...state.bodyRecords].sort((a,b)=>a.date.localeCompare(b.date));const latest=[...all].reverse().find(x=>x.weight!=null&&x.weight!==''),fat=[...all].reverse().find(x=>x.bodyFat!=null&&x.bodyFat!==''),metricKey=view.bodyMetric||'weight',allowed=['weight','bodyFat','chest','waist','arms','shoulders','hips','thighs'];const data=all.filter(x=>Number.isFinite(Number(x[metricKey]))&&x[metricKey]!==''&&x[metricKey]!=null);const delta=data.length>1?num(data.at(-1)[metricKey])-num(data.at(-2)[metricKey]):null;return `<div class="page-header"><div><h1>Body measurements</h1></div>${action('body-add','+ Add measurement','btn primary')}</div><div class="grid cols-3">${metric('LATEST WEIGHT',latest?f(latest.weight)+' <span>kg</span>':'—',latest?dateFmt(latest.date):'No readings')}${metric('BODY FAT',fat?f(fat.bodyFat)+' <span>% est.</span>':'—',fat?dateFmt(fat.date):'No readings')}${metric('CHECK-INS',all.length,'Measurement entries')}</div><div class="card" style="margin-top:17px"><div class="card-head"><h3>Measurement trend</h3><div class="field"><select aria-label="Measurement" id="body-metric">${allowed.map(x=>`<option value="${x}" ${metricKey===x?'selected':''}>${label(x)}</option>`).join('')}</select></div></div>${data.length?trendChart(data.map(x=>({date:x.date,value:x[metricKey]})),metricKey==='bodyFat'?'%':metricKey==='weight'?'kg':'cm'):empty('◉','No readings for this metric','Add measurements to display your trend.')}<div class="row between"><span class="tag ${delta!=null?'orange':''}">${delta!=null?(delta>0?'+':'')+f(delta)+' '+(metricKey==='bodyFat'?'pp':metricKey==='weight'?'kg':'cm')+' since last entry':'Need 2 entries for changes'}</span></div></div>
<div class="card" style="margin-top:17px"><div class="card-head"><h3>Measurement history</h3><span class="tag">${all.length} records</span></div>${all.length?[...all].reverse().map(x=>`<div class="list-item"><div><div class="main-line">${dateFmt(x.date,{month:'short',day:'numeric',year:'numeric'})}</div><div class="sub-line">${x.weight!==''&&x.weight!=null?f(x.weight)+' kg':''}${x.bodyFat!==''&&x.bodyFat!=null?' · '+f(x.bodyFat)+'% body fat (estimated)':''}${['chest','waist','arms','shoulders','hips','thighs'].filter(k=>x[k]!==''&&x[k]!=null).map(k=>` · ${label(k)} ${f(x[k])} cm`).join('')}</div></div><div class="row">${action('body-edit','Edit','btn small',`data-id="${e(x.id)}"`)}${action('body-delete','×','btn small danger',`data-id="${e(x.id)}"`)}</div></div>`).join(''):empty('◉','No measurements','Add a measurement to start your history.')}</div>`}
function exerciseSeries(id,range='all'){const start=range==='30'?Date.now()-30*864e5:range==='90'?Date.now()-90*864e5:0;return exerciseHistory(id).filter(w=>new Date(w.finishedAt).getTime()>=start).reverse().map(w=>{const x=w.exercises.find(x=>x.exerciseId===id);const sets=x.sets.filter(s=>s.complete&&!s.skipped);const t=exercise(id).track;return {date:w.finishedAt,value:t==='weight'?Math.max(0,...sets.map(s=>num(s.weight)*(1+num(s.reps)/30))):t==='time'?Math.max(0,...sets.map(s=>num(s.durationSec))):Math.max(0,...sets.map(s=>num(s.reps)))}}).filter(x=>x.value>0)}
function goalCurrent(g){if(g.metric==='workouts')return state.workouts.length;if(g.metric==='cardio')return sum(state.cardioSessions,x=>x.distanceKm);if(g.metric==='reps')return Math.max(0,...state.workouts.flatMap(w=>w.exercises.filter(x=>x.exerciseId===g.exerciseId).flatMap(x=>x.sets.filter(s=>s.complete&&!s.skipped).map(s=>num(s.reps)))));const arr=exerciseSeries(g.exerciseId);if(g.metric==='e1rm')return Math.max(0,...arr.map(x=>x.value));if(g.metric==='weight')return Math.max(0,...state.workouts.flatMap(w=>w.exercises.filter(x=>x.exerciseId===g.exerciseId).flatMap(x=>x.sets.filter(s=>s.complete&&!s.skipped).map(s=>num(s.weight)))));return 0}
function analyticsPage(){let range=view.range||'30',exId=view.exerciseId||lastWorkout()?.exercises.find(x=>x.sets.some(s=>s.complete&&!s.skipped))?.exerciseId||EXERCISES[0].id,trend=exerciseSeries(exId,range),prs=derivePRs(),thisWeek=weekWorkouts(),lastWeek=weekWorkouts(new Date(weekStart().getTime()-7*864e5)),counts=groupSets();const periodDays=range==='all'?36500:num(range);const cutoff=Date.now()-periodDays*864e5;const filtered=state.workouts.filter(w=>new Date(w.finishedAt).getTime()>=cutoff);const weekLabels=Array.from({length:8},(_,i)=>{let d=new Date(weekStart().getTime()-(7-i)*7*864e5);return dateFmt(d,{month:'short',day:'numeric'})});const weekCounts=Array.from({length:8},(_,i)=>{let d=new Date(weekStart().getTime()-(7-i)*7*864e5);return weekWorkouts(d).length});const weekVolume=Array.from({length:8},(_,i)=>{let d=new Date(weekStart().getTime()-(7-i)*7*864e5);return sum(weekWorkouts(d),volume)});const recommendations=[];const byEx=[...new Set(state.workouts.flatMap(w=>w.exercises.map(x=>x.exerciseId)))];byEx.slice(0,8).forEach(id=>{let hist=exerciseHistory(id).slice(0,2);if(hist.length<2)return;let item=exercise(id);if(item.track!=='weight')return;let ex=hist[0].exercises.find(x=>x.exerciseId===id),prev=hist[1].exercises.find(x=>x.exerciseId===id);let active=ex.sets.filter(s=>s.complete&&!s.skipped),older=prev.sets.filter(s=>s.complete&&!s.skipped);if(!active.length||!older.length)return;let curVal=Math.max(...active.map(s=>num(s.weight)*(1+num(s.reps)/30))),prevVal=Math.max(...older.map(s=>num(s.weight)*(1+num(s.reps)/30)));let repsGood=active.length>=3&&active.every(s=>num(s.reps)>=10&&(s.rpe===''||num(s.rpe)<=8));recommendations.push(`${item.name}: ${repsGood?'All logged working sets reached 10+ reps'+(active.some(s=>s.rpe!=='' )?' with moderate effort':'')+'. Consider a small 1–2.5 kg increase next time if form stays sound.':curVal>prevVal?'Estimated performance improved by '+f((curVal/prevVal-1)*100)+'%; keep progressing gradually.':'Performance has not exceeded the previous session. Repeat your current load and focus on consistent technique.'}`)});
return `<div class="page-header"><div><h1>Performance</h1></div>${action('goal-add','+ Set performance goal','btn primary')}</div><div class="grid cols-4">${metric('THIS WEEK',thisWeek.length+' <span>sessions</span>',`Prior week: ${lastWeek.length}`)}${metric('WORKING SETS',sum(filtered,validSets),'Selected period')}${metric('WEIGHTED VOLUME',f(sum(filtered,volume),0)+' <span>kg</span>','Weighted sets only')}${metric('PERSONAL RECORDS',prs.length,'All time')}</div>
${prs.length?`<button class="record-highlight" data-action="show-records"><span>Latest record</span><b>${e(exercise(prs[0].exerciseId).name)} · ${e(prLabel(prs[0].metric,prs[0].value))}</b><span>View records ↓</span></button>`:''}<div class="split" style="margin-top:16px"><div class="card"><div class="card-head"><h3>Exercise progression</h3><select class="control flat-select" aria-label="Exercise progression" id="analytics-exercise">${allExercises().map(x=>`<option value="${e(x.id)}" ${x.id===exId?'selected':''}>${e(x.name)}</option>`).join('')}</select></div><div class="row wrap" style="margin-bottom:13px"><span class="tag">${exercise(exId).track==='weight'?'Estimated 1RM (kg)':exercise(exId).track==='time'?'Hold time (seconds)':'Best repetitions'}</span><div class="row">${['30','90','all'].map(v=>`<button data-action="analytics-range" aria-pressed="${range===v}" data-range="${v}" class="pill ${range===v?'active':''}">${v==='all'?'All time':v+'d'}</button>`).join('')}</div></div>${trend.length?trendChart(trend,exercise(exId).track==='weight'?'kg':exercise(exId).track==='time'?'s':'reps'):empty('▥','No strength history','Log this exercise in a completed session to see its trend.')}</div><div class="card"><div class="card-head"><h3>Training consistency</h3><span class="tag">Last 8 weeks</span></div>${bars(weekCounts,weekLabels)}<div class="divider"></div><div class="metric-label">Weekly volume (kg)</div>${bars(weekVolume,weekLabels,'var(--lime)')}<div class="micro">Volume excludes bodyweight, assistance and timed exercises.</div></div></div>
<div class="split" style="margin-top:16px"><div class="card"><div class="card-head"><h3>Muscle group balance</h3><span class="micro">Completed primary-muscle sets, all time</span></div>${Object.keys(counts).length?Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<div class="row" style="gap:12px;margin:13px 0"><span style="width:99px;font-size:12px">${e(k)}</span><div class="bar-meter" style="flex:1"><span style="width:${v/Math.max(...Object.values(counts))*100}%"></span></div><b style="min-width:24px;text-align:right">${v}</b></div>`).join(''):empty('▥','No muscle data yet','Finish workouts to analyze your training distribution.')}</div>
<div class="card"><div class="card-head"><h3>Progression guidance</h3><span class="tag lime">Rule-based</span></div>${recommendations.length?recommendations.slice(0,5).map(x=>`<div class="panel-strip" style="margin:8px 0;align-items:flex-start"><span class="lime-text">↗</span><span style="flex:1;font-size:12px;line-height:1.5">${e(x)}</span></div>`).join(''):empty('◈','Keep logging','After two workouts containing the same weighted exercise, tailored suggestions appear.')}</div></div>
<div class="split" style="margin-top:16px"><div class="card"><div class="card-head"><h3>Performance goals</h3>${action('goal-add','+ New','btn small')}</div>${state.goals.length?state.goals.map(g=>{let current=goalCurrent(g),pct=Math.min(100,current/Math.max(1,g.target)*100);return `<div class="goal-row"><div class="row between"><b>${e(g.name)}</b>${action('goal-delete','×','tiny-btn',`data-id="${e(g.id)}"`)}</div><div class="row between" style="margin:9px 0"><span class="micro">${f(current)} / ${f(g.target)} ${e(g.metric==='workouts'?'sessions':g.metric==='cardio'?'km':g.metric==='reps'?'reps':'kg')}</span><span class="tag ${pct>=100?'lime':''}">${Math.round(pct)}%</span></div><div class="progress-track"><div class="progress-fill lime" style="width:${pct}%"></div></div></div>`}).join(''):empty('◎','No goals set','Set a measurable bench press, pull-up, session or cardio goal.')}</div>
<div id="records" tabindex="-1" class="card"><div class="card-head"><h3>Recent personal records</h3><span class="tag">${prs.length} milestones</span></div>${prs.length?prs.slice(0,12).map(p=>`<div class="list-item"><div><div class="main-line">${e(exercise(p.exerciseId).name)}</div><div class="sub-line">${e(prLabel(p.metric,p.value))}</div></div><span class="micro">${dateFmt(p.date)}</span></div>`).join(''):empty('★','No personal records yet','PRs are detected by comparing logged sets against earlier workouts.')}</div></div>
<div class="card" style="margin-top:16px"><div class="card-head"><h3>Weekly / monthly report</h3><span class="tag">Current periods</span></div>${periodReport()}</div>`}
function periodReport(){function report(days){let cut=Date.now()-days*864e5,work=state.workouts.filter(x=>new Date(x.finishedAt).getTime()>=cut),cardio=state.cardioSessions.filter(x=>new Date(x.finishedAt||x.createdAt).getTime()>=cut),sleep=state.sleepRecords.filter(x=>new Date(x.date).getTime()>=cut);return `<div class="card soft"><h3>Last ${days} days</h3><div class="divider"></div><div class="list-item"><span>Training sessions</span><b>${work.length}</b></div><div class="list-item"><span>Working sets</span><b>${sum(work,validSets)}</b></div><div class="list-item"><span>Weighted volume</span><b>${f(sum(work,volume),0)} kg</b></div><div class="list-item"><span>Cardio distance</span><b>${f(sum(cardio,x=>x.distanceKm),1)} km</b></div><div class="list-item"><span>Average sleep</span><b>${sleep.length?f(avg(sleep.map(x=>num(x.durationHours))))+' h':'—'}</b></div></div>`}return `<div class="grid cols-2">${report(7)}${report(30)}</div>`}
function nutritionPage(){
  const dt=view.nutritionDate||day(),d=foodDaily(dt),targets=state.settings.targets;
  const range=totalRange(d.entries,foodMacros),hasEstimates=d.entries.some(x=>x.smart?.source==='photo');
  const week=Array.from({length:7},(_,i)=>addDays(dt,i-6));
  const balance=targets.calories-d.kcal;
  return `<div class="page-header"><h1>Nutrition</h1>
    <div class="row"><input aria-label="Log date" type="date" id="nutrition-date" value="${e(dt)}"></div></div>
    <div class="fuel-actions">${action('nutrition-add','+ Log food','btn primary')}${action('nutrition-meals','Saved meals','btn')}${action('nutrition-smart','Smart Nutrition','btn')}</div>
    <div class="food-grid">
    <section class="card fuel">
      <div class="row between"><b class="metric-label">Daily energy</b>${action('nutrition-targets','Edit targets','btn text-link')}</div>
      <div class="metric">${boundsText(range.kcal,0)} <span>/ ${f(targets.calories)} kcal</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${clamp(100*d.kcal/Math.max(1,targets.calories),0,100)}%"></div></div>
      <div class="micro">${hasEstimates?'Approx. ':''}${f(Math.abs(balance),0)} kcal ${balance<0?'above target':'remaining'} · ${d.entries.length} entries</div>
      ${meter('Protein',d.protein,targets.protein,boundsText(range.protein)+' / '+f(targets.protein)+' g',true)}
      <div class="row between macros"><span>Carbs <b>${boundsText(range.carbs)} g</b></span><span>Fat <b>${boundsText(range.fat)} g</b></span></div>
      ${hasEstimates?'<p class="micro">Bars use the midpoint of each estimate.</p>':''}
    </section>
    <section class="card meals"><div class="card-head"><h3>Meal log</h3>${action('nutrition-foods','Food library','btn text-link')}</div>
      ${MEAL_NAMES.map(m=>{
        const entries=d.entries.filter(x=>x.meal===m);
        return `<section class="meal"><div class="row between"><div><b>${m}</b><div class="micro">${boundsText(totalRange(entries,foodMacros).kcal)} kcal</div></div>
          <div class="row">${entries.length?action('meal-save','Save meal','btn small text-link',`data-meal="${m}" data-date="${e(dt)}"`):''}
          ${action('nutrition-add','+','btn icon',`data-meal="${m}" aria-label="Add food to ${m}"`)}</div></div>
          ${entries.length?'<details open class="fg-meals"><summary>'+entries.length+(entries.length===1?' entry':' entries')+'</summary>':''}
          ${entries.map(x=>{
            const a=entryRange(x,foodMacros(x));
            return `<div class="list-item"><button class="meal-item" data-action="nutrition-edit" data-id="${e(x.id)}">
              <span class="main-line">${e(x.snapshot?.name||food(x.foodId).name)}</span>
              <span class="sub-line">${x.smart?e(x.smart.source==='photo'?'Reference estimate · '+x.smart.portion:SCAN_SOURCES[x.smart.source]):f(x.amount)+' '+e(x.unit==='serving'?'serving(s)':x.unit)} · ${boundsText(a.kcal)} kcal · ${boundsText(a.protein)} g protein</span></button>
              ${action('nutrition-edit','Edit','btn small ghost',`data-id="${e(x.id)}"`)}
              ${action('nutrition-delete','×','btn icon danger',`data-id="${e(x.id)}" aria-label="Remove food"`)}</div>`;
          }).join('')}${entries.length?'</details>':''}</section>`;
      }).join('')}
      ${action('nutrition-food-create','+ Custom food','btn text-link')}
    </section>
    <section class="card"><h3>Energy · last 7 days</h3>
      ${bars(week.map(x=>foodDaily(x).kcal),week.map(x=>dateFmt(x,{weekday:'short'})))}
      <div class="micro">Daily kcal · estimates use midpoints</div></section></div>`;
}
function foodOptions(query='',selected=''){
  const terms=query.trim().toLowerCase().split(/\s+/);
  const favorite=f=>state.foodFavorites.includes(f.id);
  const items=allFoods().filter(y=>terms.every(t=>y.name.toLowerCase().includes(t)))
    .sort((a,b)=>Number(favorite(b))-Number(favorite(a)));
  return items.map(y=>`<option value="${e(y.id)}" ${selected===y.id?'selected':''}>${favorite(y)?'★ ':''}${e(y.name)}${y.custom?' (custom)':''}</option>`).join('')||'<option value="">No matching foods</option>';
}
function updateFoodChoice(form,reset=false){
  const {foodId,amount,unit}=form.elements,summary=form.querySelector('output');
  const match=allFoods().find(x=>x.id===foodId.value);
  if(!match){summary.textContent='Try a different search.';return;}
  if(reset){unit.value=match.unit;amount.value=match.serving;}
  const values=foodMacros({foodId:match.id,unit:unit.value,amount:amount.value});
  summary.textContent=unit.value==='serving'||unit.value===match.unit?
    f(values.kcal)+' kcal · '+f(values.protein)+' g protein · '+f(values.carbs)+' g carbs · '+f(values.fat)+' g fat':
    'Select '+match.unit+' or servings.';
}
function cardioPage(){const c=state.activeCardio,record=[...state.cardioSessions].sort((a,b)=>new Date(b.finishedAt)-new Date(a.finishedAt)),recent=record.slice(0,7);const total=sum(record,x=>x.distanceKm);return `${apReceipt()}<div class="page-header"><div><h1>Cardio</h1></div>${action('cardio-add','+ Manual session','btn primary')}</div><div class="grid cols-3">${metric('TOTAL DISTANCE',f(total)+' <span>km</span>','All-time distance')}${metric('CARDIO SESSIONS',record.length,'Sessions recorded')}${metric('TOTAL TIME',durationFmt(sum(record,x=>x.durationSec)),'All-time active time')}</div><div class="split" style="margin-top:16px"><div class="card emphasis"><div class="card-head"><h3>${c?'Live cardio session':'Start live tracking'}</h3><span class="tag ${c?'lime':'orange'}">${c?(c.pausedAt?'PAUSED':'● LIVE'):'GPS OPTIONAL'}</span></div>${c?`<div class="row between"><div><div class="metric-label">Duration</div><div class="metric" id="cardio-clock">${durationFmt((Date.now()-new Date(c.startedAt).getTime()-num(c.pauseMs))/1000)}</div></div><div><div class="metric-label">Distance</div><div class="metric" id="cardio-distance">${f(c.distanceKm,2)} km</div></div></div><div class="micro">${e(c.type)} · ${c.gpsEnabled?'GPS enabled':'Manual distance entry at finish'}</div>${routeSVG(c.route)}<div class="row wrap" style="margin-top:14px">${action(c.pausedAt?'cardio-resume':'cardio-pause',c.pausedAt?'▶ Resume':'Ⅱ Pause','btn')}${action('cardio-stop','■ Finish and save','btn primary')}${action('cardio-discard','Discard','btn small danger')}</div>`:`<p class="muted">Track activity time live. Enable GPS to estimate routes and distance while this page is open.</p><div class="form-grid" style="margin-bottom:13px"><div class="field"><label for="live-cardio-type">Activity</label><select id="live-cardio-type">${Object.keys(AthleteDB.modes).map(x=>`<option>${x}</option>`).join('')}</select></div><div class="field"><label for="live-cardio-gps">Location</label><label class="check-row"><input type="checkbox" id="live-cardio-gps"> Use GPS when available</label></div></div>${action('cardio-start','▶ START TRACKING','btn primary full')}<div class="micro" style="margin-top:11px">GPS requires a secure HTTPS or localhost origin and location permission. Background tracking is not guaranteed.</div>`}</div><div class="card"><div class="card-head"><h3>Recent activity</h3><span class="tag">${record.length} saved</span></div>${recent.length?recent.map(x=>`<div class="list-item"><div><div class="main-line">${e(x.type)}</div><div class="sub-line">${dateFmt(x.finishedAt||x.date)} · ${durationFmt(x.durationSec)}</div></div><div class="row"><b>${f(x.distanceKm,2)} km</b>${action('cardio-view','View','btn small',`data-id="${e(x.id)}"`)}</div></div>`).join(''):empty('↗','No cardio sessions','Start a live timer or manually add your previous runs and rides.')}</div></div>
<div class="card" style="margin-top:16px"><div class="card-head"><h3>Distance progression</h3><span class="tag">Last 8 sessions</span></div>${record.length?trendChart(record.slice(0,8).map(x=>({date:x.finishedAt||x.date,value:x.distanceKm})),'km'):empty('↗','Nothing to chart','Finish cardio sessions to build your distance chart.')}</div>`}
function routeSVG(route){if(!route?.length)return `<div class="gps-map" style="display:grid;place-items:center;margin-top:14px"><span class="micro">No route coordinates recorded</span></div>`;let lats=route.map(x=>x.lat),lons=route.map(x=>x.lon),minLat=Math.min(...lats),maxLat=Math.max(...lats),minLon=Math.min(...lons),maxLon=Math.max(...lons);let pts=route.map(x=>[10+(x.lon-minLon)/(maxLon-minLon||1)*580,170-(10+(x.lat-minLat)/(maxLat-minLat||1)*150)]).map(x=>x.join(',')).join(' ');return `<div class="gps-map" style="margin-top:12px"><svg viewBox="0 0 600 180" preserveAspectRatio="xMidYMid meet"><polyline points="${pts}" stroke="var(--green)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="${pts.split(' ').at(-1).split(',')[0]}" cy="${pts.split(' ').at(-1).split(',')[1]}" r="7" fill="#ff663d"/></svg></div><div class="micro" style="margin-top:5px">Route shape only — no map tiles or internet service.</div>`}
function sleepPage(){const all=[...state.sleepRecords].sort((a,b)=>b.date.localeCompare(a.date)),last=all[0],week=all.filter(x=>new Date(x.date).getTime()>Date.now()-7*864e5);return `<div class="page-header"><div><h1>Sleep</h1></div><div class="page-actions">${action('sleep-quick','+ Quick log','btn primary')}${action('sleep-detailed','Detailed log','btn')}</div></div><div class="grid cols-3">${metric('LAST NIGHT',last?f(last.durationHours)+' <span>hours</span>':'—','Latest sleep record')}${metric('7-DAY AVERAGE',week.length?f(avg(week.map(x=>x.durationHours)))+' <span>hours</span>':'—',`${week.length} records in last 7 days`)}${metric('SLEEP QUALITY',last?f(last.quality,0)+' <span>/ 5</span>':'—','Latest self-rating')}</div><div class="split" style="margin-top:16px"><div class="card"><div class="card-head"><h3>Sleep duration</h3><span class="tag">Recent entries</span></div>${all.length?trendChart(all.slice(0,12).map(x=>({date:x.date,value:x.durationHours})),'h'):empty('☾','No sleep data yet','Log your sleep to identify your patterns.')}</div><div class="card"><div class="card-head"><h3>Sleep quality</h3><span class="tag">1–5 scale</span></div>${all.length?bars(all.slice(0,7).reverse().map(x=>x.quality),all.slice(0,7).reverse().map(x=>dateFmt(x.date,{weekday:'short'}))):empty('☾','No quality ratings','Sleep quality ratings will appear here.')}</div></div><div class="card" style="margin-top:16px"><div class="card-head"><h3>Sleep history</h3><span class="tag">${all.length} entries</span></div>${all.length?all.map(x=>`<div class="list-item"><div><div class="main-line">${dateFmt(x.date,{weekday:'short',month:'short',day:'numeric'})} — ${f(x.durationHours)} hours</div><div class="sub-line">Quality ${e(x.quality)}/5 ${x.bedtime?'· '+e(x.bedtime)+' to '+e(x.wakeup):''}${x.awakenings?' · '+e(x.awakenings)+' awakenings':''}${x.naps?' · '+e(x.naps)+' min nap':''}${x.notes?' · '+e(limit(x.notes,55)):''}</div></div><div class="row">${action('sleep-edit','Edit','btn small',`data-id="${e(x.id)}"`)}${action('sleep-delete','×','btn small danger',`data-id="${e(x.id)}"`)}</div></div>`).join(''):empty('☾','No sleep entries','Use quick logging or fill in detailed sleep information.')}</div>`}
function settingsPage(){const s=state.settings;return `<div class="page-header"><div><h1>Settings</h1></div></div>${ForgeMotion.controls()}${window.FORGE_SYNC?.panelHTML?.()||'<div id="forge-sync-panel" class="card"><h3>Cloud synchronization</h3><p>Loading optional cloud integration…</p></div>'}<div class="split"><div class="card"><div class="card-head"><h3>Training preferences</h3><span class="tag">Personal defaults</span></div><form data-form="settings"><div class="form-grid">${field('days','Default workout days/week',s.days,'number','min="1" max="7"')}${selectField('experience','Experience',['beginner','intermediate','advanced'].map(x=>[x,cap(x)]),s.experience)}${selectField('scheduleMode','Program schedule',[['flex','Flexible sequence'],['fixed','Fixed weekdays']],s.scheduleMode)}${selectField('environment','Default environment',[['gym','Gym'],['home','Home']],s.environment)}${field('restSeconds','Rest timer (seconds)',s.restSeconds,'number','min="0" max="600"')}</div><div class="modal-actions"><button type="submit" class="btn primary">Save preferences</button></div></form></div><div class="card"><div class="card-head"><h3>Data safety</h3><span class="tag ${persistent?'lime':'red'}">${persistent?'LOCAL STORAGE READY':'STORAGE UNAVAILABLE'}</span></div><div class="info-box">Your records are saved in this browser's IndexedDB. Clearing browser/site data or removing an app may delete them. Export backups regularly and keep them somewhere safe.</div><div class="stack" style="margin-top:15px">${action('backup-export','↓ Export complete JSON backup','btn full primary')}${action('backup-import','↑ Restore from JSON backup','btn full')}${action('csv-all','↓ Export data to CSV…','btn full')}${action('backup-help','Backup and install instructions','btn full ghost')}</div></div></div>
<div class="split" style="margin-top:16px"><div class="card"><div class="card-head"><h3>Gym equipment</h3><span class="micro">Saves automatically</span></div><div class="grid cols-2 equipment-grid">${EQUIPMENT.map((x,i)=>`<label class="check-row"><input type="checkbox" id="equipment-gym-${i}" data-equipment="gym" value="${e(x)}" ${s.gymEquipment.includes(x)?'checked':''}><span>${e(x)}</span></label>`).join('')}</div></div><div class="card"><div class="card-head"><h3>Home equipment</h3><span class="micro">Saves automatically</span></div><div class="grid cols-2 equipment-grid">${EQUIPMENT.map((x,i)=>`<label class="check-row"><input type="checkbox" id="equipment-home-${i}" data-equipment="home" value="${e(x)}" ${s.homeEquipment.includes(x)?'checked':''}><span>${e(x)}</span></label>`).join('')}</div></div></div>
<div class="card" style="margin-top:16px"><div class="card-head"><h3>App information</h3></div><div class="row between"><span>Version</span><span class="tag">1.7.0</span></div><p class="micro">ASCENSION · Earn your rank. Build your athlete.</p><div class="divider"></div><div class="row between"><span>Cloud synchronization</span><span class="tag">Optional • Private</span></div><div class="divider"></div><div class="row between"><span>Personal data</span><span class="tag">Local + optional cloud</span></div><div class="divider"></div><div class="row between"><span>Backend / paid APIs</span><span class="tag">Free Spark only</span></div><div class="divider"></div><div class="micro">FORGE uses metric units and includes built-in reference food/exercise data. The interface and workout generator use no external services.</div></div>`}
const pages={rewards:rewardsPage,athlete:athletePage,ascension:ascensionPage,home:homePage,workout:workoutPage,programs:programsPage,exercises:exercisesPage,progress:progressPage,analytics:analyticsPage,nutrition:nutritionPage,cardio:cardioPage,sleep:sleepPage,settings:settingsPage};
/* Forms and editor dialogs */
function dialog(title,intro,fields,formName,submit='Save',wide=false){showModal(`<h2>${e(title)}</h2><p class="modal-intro">${e(intro)}</p><form data-form="${formName}">${fields}${formButtons(submit)}</form>`,wide)}
function generateDialog(){dialog('Generate training program','Build a free, rules-based program. No AI account or internet needed.',`<div class="form-grid">${field('days','Sessions per week',state.settings.days,'number','min="1" max="7"')}${selectField('duration','Target minutes',[30,45,60,75,90,120].map(x=>[x,x+' minutes']),60)}${selectField('environment','Available equipment',[['gym','Gym equipment'],['home','Home equipment']],state.settings.environment)}${selectField('experience','Your experience',[['beginner','Beginner'],['intermediate','Intermediate'],['advanced','Advanced']],state.settings.experience)}</div><div class="info-box" style="margin-top:15px">Includes strength, accessible calisthenics, and mobility. Review and adjust exercise selection, reps and loads for your experience.</div>`,'program-generate','Generate and save')}
function programDialog(id){const p=state.programs.find(x=>x.id===id);dialog(p?'Edit program':'Create manual program',p?'Update details without losing sessions.':'Start with an empty program and add training sessions.',`<input type="hidden" name="id" value="${e(id||'')}">${field('name','Program name',p?.name||'My Training Plan','','required maxlength="90"')}${textareaField('description','Description',p?.description||'')}${selectField('environment','Primary environment',[['gym','Gym'],['home','Home']],p?.environment||state.settings.environment)}`,'program-save',p?'Save changes':'Create program')}
function sessionDialog(programId,sessionId){const p=state.programs.find(x=>x.id===programId),ss=p?.sessions.find(x=>x.id===sessionId);if(!p)return;const s=ss||{id:'',name:`Session ${p.sessions.length+1}`,weekday:p.sessions.length%7,exercises:[]};const xs=s.exercises.map((x,i)=>`<div class="session-block" data-edit-row="${e(x.uid)}"><div class="row between"><b>${e(exercise(x.exerciseId).name)}</b>${action('session-ex-remove','×','tiny-btn',`data-program="${e(p.id)}" data-session="${e(s.id)}" data-ex="${e(x.uid)}"`)}</div><div class="form-grid" style="grid-template-columns:repeat(3,1fr);margin-top:11px">${field('count-'+e(x.uid),'Sets',x.sets,'number','min="1" max="12"')}${field('reps-'+e(x.uid),exercise(x.exerciseId).track==='time'?'Seconds':'Target reps',x.reps,'number','min="1" max="300"')}${field('rest-'+e(x.uid),'Rest seconds',x.rest,'number','min="0" max="600"')}</div><div class="micro" style="margin-top:6px">${e(exercise(x.exerciseId).primary)} · ${e(exercise(x.exerciseId).equipment)}</div></div>`).join('');dialog(ss?'Edit workout session':'Add training session','Adjust session details and set targets. Use Add Exercise to expand your routine.',`<input name="programId" type="hidden" value="${e(p.id)}"><input name="sessionId" type="hidden" value="${e(s.id)}">${field('name','Session name',s.name,'text','required maxlength="90"')}${selectField('weekday','Scheduled day',[['0','Monday'],['1','Tuesday'],['2','Wednesday'],['3','Thursday'],['4','Friday'],['5','Saturday'],['6','Sunday']],s.weekday)}<div class="section-header"><h3>Exercises (${s.exercises.length})</h3>${action('session-ex-pick','+ Add Exercise','btn small',`data-program="${e(p.id)}" data-session="${e(s.id)}"`)}</div>${xs||empty('◇','No exercises','Add an exercise from the built-in library.')}`,'session-save','Save session',true)}
function pickExercise(context,programId='',sessionId=''){const items=allExercises().filter(x=>context!=='session'||true);showModal(`<h2>Choose an exercise</h2><p class="modal-intro">Tap an exercise to add it. All available exercises are listed.</p><div class="field" style="margin-bottom:10px"><label for="picker-search">Search the library</label><input id="picker-search" placeholder="Start typing to search…" autofocus></div><div id="picker-list" class="item-scroll">${pickerItems(items,context,programId,sessionId)}</div><div class="modal-actions">${action('close-modal','Done','btn')}</div>`,true)}
function pickerItems(items,context,programId,sessionId){return items.map(x=>`<div class="list-item picker-result" data-label="${e((x.name+' '+x.primary).toLowerCase())}"><div><b>${e(x.name)}</b><div class="micro">${e(x.primary)} · ${e(x.equipment)} · ${e(x.kind)}</div></div>${action('picker-add','+ Add','btn small primary',`data-context="${context}" data-exercise="${e(x.id)}" data-program="${e(programId)}" data-session="${e(sessionId)}"`)}</div>`).join('')}
function exerciseDialog(id){const x=state.exercises.find(x=>x.id===id);dialog(x?'Edit custom exercise':'Create custom exercise','A custom entry will appear alongside the built-in exercise library.',`<input name="id" type="hidden" value="${e(id||'')}"><div class="form-grid">${field('name','Exercise name',x?.name||'','text','required maxlength="90"')}${selectField('primary','Primary muscle',['Chest','Back','Shoulders','Biceps','Triceps','Quads','Hamstrings','Glutes','Calves','Core','Mobility','Other'],x?.primary||'Chest')}${field('secondary','Secondary muscles',x?.secondary||'')}${selectField('equipment','Equipment',EQUIPMENT,x?.equipment||'Bodyweight')}${selectField('kind','Training type',[['strength','Strength'],['calisthenics','Calisthenics'],['mobility','Mobility'],['power','Power'],['agility','Agility']],x?.kind||'strength')}${selectField('track','Track as',[['weight','Weight + reps'],['bodyweight','Bodyweight reps'],['assisted','Assisted reps'],['time','Timed holds']],x?.track||'weight')}${selectField('difficulty','Difficulty',['Beginner','Intermediate','Advanced'],x?.difficulty||'Beginner')}</div>${attributeEditor(x)}${textareaField('instructions','Technique instructions',x?.instructions||'')}${x?`<div style="margin-top:10px">${action('exercise-delete','Delete exercise','btn small danger',`data-id="${e(id)}"`)}</div>`:''}`,'exercise-save',x?'Update exercise':'Create exercise')}

/* Private, local-only illustrations, separate from synced workout records. */
let exerciseIllustrations=Object.create(null),illustrationBusy=false;
const ILLUSTRATION_LIMIT=300000,ILLUSTRATION_TOTAL=12000000;
function validIllustration(value){return typeof value==='string'&&value.length<=ILLUSTRATION_LIMIT&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)}
function cleanIllustrations(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid exercise illustrations.');
 const result=Object.create(null);let total=0;
 for(const [id,img] of Object.entries(value)){
  if(!id||id.length>512||!validIllustration(img))throw Error('Invalid exercise illustration.');
  total+=img.length;if(total>ILLUSTRATION_TOTAL)throw Error('Exercise illustrations exceed the storage limit.');
  result[id]=img;
 }return result;
}
async function loadIllustrations(){if(!db)return;try{const saved=await idbGet('exerciseIllustrations');if(saved!==undefined)exerciseIllustrations=cleanIllustrations(saved);}catch(err){console.warn('Could not load exercise illustrations',err);}}
async function persistIllustrations(next){const valid=cleanIllustrations(next);if(!db)throw Error('Local storage unavailable. Your illustration was not saved.');await idbSet('exerciseIllustrations',valid);exerciseIllustrations=valid;}
async function compressIllustration(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP image.');
 if(file.size>20*1024*1024)throw Error('Choose an image smaller than 20 MB.');
 const url=URL.createObjectURL(file);
 try{
  const img=await new Promise((resolve,reject)=>{const picture=new Image();picture.onload=()=>resolve(picture);picture.onerror=()=>reject(Error('Could not open this image.'));picture.src=url;});
  if(!img.naturalWidth||!img.naturalHeight)throw Error('Invalid image dimensions.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Image processing unavailable.');
  for(const max of [1200,1000,800,600,450]){
   const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   for(const q of [.9,.78,.65,.5]){const data=canvas.toDataURL('image/jpeg',q);if(validIllustration(data))return data;}
  }throw Error('Image could not be compressed. Choose a smaller image.');
 }finally{URL.revokeObjectURL(url);}
}
function illustrationPanel(x){
 const src=exerciseIllustrations[x.id];
 return `<section class="exercise-illustration"><div class="section-header"><h3>Movement illustration</h3></div>${validIllustration(src)?`<img class="exercise-art" src="${e(src)}" alt="Movement illustration for ${e(x.name)}">`:'<div class="illustration-empty"><span aria-hidden="true">◇</span><b>No illustration yet</b><span>Add a movement guide with highlighted muscles.</span></div>'}
 <div class="illustration-actions">${action('illustration-pick',src?'Replace image':'Upload image','btn primary',`data-id="${e(x.id)}"`)}${src?action('illustration-remove','Remove image','btn danger',`data-id="${e(x.id)}"`):''}</div><input hidden type="file" id="exercise-illustration-file" data-exercise-id="${e(x.id)}" accept="image/jpeg,image/png,image/webp"><p class="micro">JPG, PNG or WebP · Stored on this device · Included in JSON backups · Not cloud synced</p></section>`;
}
async function handleIllustrationFile(el){
 const file=el.files?.[0],id=el.dataset.exerciseId;el.value='';if(!file||!id||illustrationBusy)return;illustrationBusy=true;
 try{const data=await compressIllustration(file);await persistIllustrations({...exerciseIllustrations,[id]:data});if($('#exercise-illustration-file')?.dataset.exerciseId===id)exerciseDetails(id);toast('Illustration saved.');}
 catch(err){toast(err.message||'Unable to save illustration.','error');}finally{illustrationBusy=false;}
}
async function removeIllustration(id){
 if(illustrationBusy||!exerciseIllustrations[id]||!confirm('Remove this exercise illustration?'))return;illustrationBusy=true;
 try{const next={...exerciseIllustrations};delete next[id];await persistIllustrations(next);if($('#exercise-illustration-file')?.dataset.exerciseId===id)exerciseDetails(id);toast('Illustration removed.');}
 catch(err){toast(err.message||'Unable to remove illustration.','error');}finally{illustrationBusy=false;}
}

function exerciseDetails(id){const x=exercise(id),hist=exerciseHistory(id),prs=derivePRs().filter(p=>p.exerciseId===id);showModal(`<div class="row between"><span class="tag orange">${e(x.kind)}</span>${action('close-modal','×','btn small')}</div><h2 style="margin-top:15px">${e(x.name)}</h2><p class="modal-intro">${e(x.equipment)} · ${e(x.difficulty)}</p>${illustrationPanel(x)}${exerciseAP(x)}<div class="exercise-muscles"><div><span class="micro">PRIMARY MUSCLES</span><b>${e(x.primary)}</b></div>${x.secondary?`<div><span class="micro">SECONDARY MUSCLES</span><b>${e(x.secondary)}</b></div>`:''}</div><div class="info-box">${e(x.instructions)}. Track type: ${e(x.track)}.</div><div class="section-header"><h3>Exercise history</h3><span class="tag">${countLabel(hist.length,'session')}</span></div>${hist.length?hist.slice(0,12).map(w=>{let ex=w.exercises.find(y=>y.exerciseId===id);return `<div class="list-item"><div><b>${dateFmt(w.finishedAt)}</b><div class="micro">${ex.sets.filter(s=>s.complete&&!s.skipped).map(s=>x.track==='time'?s.durationSec+'s':x.track==='weight'?`${s.weight}kg × ${s.reps}`:`${s.reps} reps`).join(' · ')}</div></div></div>`}).join(''):empty('◈','No performance yet','Your previous sets will appear here.')}<div class="section-header"><h3>Personal records</h3><span class="tag">${prs.length}</span></div>${prs.slice(0,7).map(p=>`<div class="list-item"><span>${e(prLabel(p.metric,p.value))}</span><span class="micro">${dateFmt(p.date)}</span></div>`).join('')||'<div class="micro">No improved records recorded yet.</div>'}`,true)}
function bodyDialog(id){const r=state.bodyRecords.find(x=>x.id===id);dialog(r?'Edit body measurement':'Log body measurement','Leave optional measurements blank. Body fat entries are estimates.',`<input type="hidden" name="id" value="${e(id||'')}"><div class="form-grid">${field('date','Date',r?.date||day(),'date','required')}${field('weight','Body weight (kg)',r?.weight??'','number','min="0" max="500" step="0.1"')}${field('bodyFat','Body fat % (estimate)',r?.bodyFat??'','number','min="0" max="100" step="0.1"')}${['chest','waist','arms','shoulders','hips','thighs'].map(x=>field(x,label(x)+' (cm)',r?.[x]??'','number','min="0" max="400" step="0.1"')).join('')}</div>`,'body-save')}
function goalDialog(){dialog('Set performance goal','Choose a measurable target. Current progress is calculated from your recorded sessions.',`${field('name','Goal name','15 pull-ups','text','required maxlength="90"')}${selectField('metric','Goal metric',[['reps','Maximum reps in one set'],['weight','Heaviest weight (kg)'],['e1rm','Estimated 1RM (kg)'],['workouts','Total completed workouts'],['cardio','Total cardio distance (km)']],'reps')}${selectField('exerciseId','Exercise (ignored for total sessions or cardio)',allExercises().map(x=>[x.id,x.name]),'pullup')}${field('target','Target value','15','number','required min="0.01" step="0.1"')}`,'goal-save','Create goal')}
function nutritionDialog(id='',meal='Breakfast'){const x=state.foodLogs.find(x=>x.id===id);if(x?.smart)return editSmartNutrition(x);const item=food(x?.foodId||state.foodFavorites.find(id=>allFoods().some(f=>f.id===id))||FOODS[0].id);dialog(x?'Edit food entry':'Log food to meal','Choose a food and quantity. Nutrients are calculated automatically.',`<input type="hidden" name="id" value="${e(id)}"><div class="form-grid">${field('date','Date',x?.date||view.nutritionDate||day(),'date','required')}${selectField('meal','Meal',['Breakfast','Lunch','Dinner','Snack'],x?.meal||meal)}</div><div class="field" style="margin-top:12px"><label for="food-select-search">Search foods</label><input id="food-select-search" autocomplete="off" placeholder="Name or ingredient"></div><div class="field food-options"><select id="foodId" name="foodId" required aria-label="Matching foods">${foodOptions('',item.id)}</select></div><div class="form-grid">${field('amount','Quantity',x?.amount||item.serving,'number','required min="0.1" step="0.1"')}${selectField('unit','Unit',[['g','grams'],['ml','milliliters'],['serving','serving(s)']],x?.unit||item.unit)}</div><output class="macro-preview" aria-live="polite"></output>`,'nutrition-save',x?'Save entry':'Log food',true);
  updateFoodChoice($('#foodId').form);
}
function customFoodDialog(id){const x=state.foodsCustom.find(x=>x.id===id);dialog(x?'Edit custom food':'New custom food','Enter values per 100 grams or per 100 milliliters, following the product label.',`<input type="hidden" name="id" value="${e(id||'')}">${field('name','Food name',x?.name||'','text','required maxlength="100"')}<div class="form-grid">${selectField('unit','Base unit',[['g','Per 100 grams'],['ml','Per 100 milliliters']],x?.unit||'g')}${field('serving','Serving size (in base units)',x?.serving||100,'number','required min="0.1" step="0.1"')}${field('kcal','Calories per 100',x?.kcal??0,'number','required min="0" step="0.1"')}${field('protein','Protein (g) per 100',x?.protein??0,'number','required min="0" step="0.1"')}${field('carbs','Carbs (g) per 100',x?.carbs??0,'number','required min="0" step="0.1"')}${field('fat','Fat (g) per 100',x?.fat??0,'number','required min="0" step="0.1"')}</div>`,'food-save')}
function foodLibraryDialog(){showModal(`<div class="row between"><h2>Food library</h2>${action('close-modal','×','btn small')}</div><p class="modal-intro">Food values are indicative reference data; custom foods use your values.</p><div class="field"><input aria-label="Search food library" id="food-list-search" placeholder="Search foods…"></div><div id="food-list-results" class="item-scroll">${foodLibraryRows()}</div><div class="modal-actions">${action('nutrition-food-create','+ New custom food','btn primary')}</div>`,true)}
function foodLibraryRows(){return allFoods().map(x=>`<div class="list-item food-result" data-label="${e(x.name.toLowerCase())}"><div><b>${e(x.name)}</b><div class="micro">Per 100 ${e(x.unit)}: ${f(x.kcal)} kcal · ${f(x.protein)} g protein ${x.custom?'· custom':'· approx.'}</div></div><div class="row">${action('food-favorite',state.foodFavorites.includes(x.id)?'★':'☆','tiny-btn',`data-id="${e(x.id)}"`)}${x.custom?action('nutrition-food-edit','Edit','btn small',`data-id="${e(x.id)}"`):''}</div></div>`).join('')}
function savedMealsDialog(){showModal(`<h2>Saved meals</h2><p class="modal-intro">Choose where to log a saved meal.</p>${selectField('saved-meal-slot','Meal',MEAL_NAMES,'Lunch')}${state.savedMeals.length?state.savedMeals.map(m=>`<div class="list-item"><div><b>${e(m.name)}</b><div class="micro">${m.items.length} food items · ${boundsText(totalRange(m.items,foodMacros).kcal)} kcal</div></div><div class="row">${action('saved-meal-use','+ Log','btn small primary',`data-id="${e(m.id)}"`)}${action('saved-meal-delete','×','btn small danger',`data-id="${e(m.id)}"`)}</div></div>`).join(''):empty('◌','No saved meals','Log foods in a meal and use Save as meal.')}<div class="modal-actions">${action('close-modal','Close','btn')}</div>`,true)}
function cardioDialog(id){const x=state.cardioSessions.find(x=>x.id===id);dialog(x?'Edit cardio session':'Manual cardio session','Log a treadmill run, walk, bike ride, or an activity recorded elsewhere.',`<input type="hidden" name="id" value="${e(id||'')}"><div class="form-grid">${field('date','Activity date',x?.date||day(),'date','required')}${selectField('type','Activity',Object.keys(AthleteDB.modes),x?.type||'Running')}${field('minutes','Duration (minutes)',x?round(x.durationSec/60,1):30,'number','required min="0.1" step="0.1"')}${field('distanceKm','Distance (km)',x?.distanceKm??0,'number','required min="0" step="0.01"')}</div>${textareaField('notes','Notes',x?.notes||'')}`,'cardio-save',x?'Save changes':'Save cardio')}
function cardioDetail(id){let x=state.cardioSessions.find(x=>x.id===id);if(!x)return;showModal(`<div class="row between"><h2>${e(x.type)}</h2>${action('close-modal','×','btn small')}</div><p class="modal-intro">${dateFmt(x.finishedAt||x.date,{month:'short',day:'numeric',year:'numeric'})} · ${x.mode==='live'?'Live tracked':'Manually logged'}</p><div class="grid cols-2">${metric('DISTANCE',f(x.distanceKm,2)+' km')}${metric('DURATION',durationFmt(x.durationSec))}</div><div class="divider"></div><div class="row between"><span>Average pace</span><b>${x.distanceKm>0?f(x.durationSec/60/x.distanceKm,1)+' min/km':'—'}</b></div><p class="micro">${e(x.notes||'')}</p>${routeSVG(x.route)}<div class="modal-actions">${action('cardio-delete','Delete','btn danger',`data-id="${e(x.id)}"`)}${action('cardio-edit','Edit','btn',`data-id="${e(x.id)}"`)}${action('close-modal','Close','btn')}</div>`,true)}
function sleepDialog(detailed=false,id){let x=state.sleepRecords.find(y=>y.id===id);if(x?.bedtime)detailed=true;dialog(x?'Edit sleep entry':detailed?'Detailed sleep log':'Quick sleep log','Record what you know. You can edit this entry later.',`<input type="hidden" name="id" value="${e(id||'')}"><input type="hidden" name="mode" value="${detailed?'detailed':'quick'}"><div class="form-grid">${field('date','Sleep date',x?.date||day(),'date','required')}${selectField('quality','Sleep quality',[1,2,3,4,5].map(v=>[v,v+' / 5']),x?.quality||3)}${detailed?`${field('bedtime','Bedtime',x?.bedtime||'23:00','time','required')}${field('wakeup','Wake-up time',x?.wakeup||'07:00','time','required')}${field('awakenings','Night awakenings',x?.awakenings??0,'number','min="0" max="99"')}${field('naps','Naps (minutes)',x?.naps??0,'number','min="0" max="600"')}`:field('durationHours','Hours slept',x?.durationHours??8,'number','required min="0.1" max="24" step="0.1"')}</div>${detailed?textareaField('notes','Notes',x?.notes||''):''}`,'sleep-save')}
function backupHelp(){showModal(`<h2>Storage, installation & backups</h2><p class="modal-intro">Read this before trusting the app with months of records.</p><div class="stack"><div class="info-box"><b>Where your data lives:</b> Your current browser's IndexedDB. There is no server and no account. Site data may be deleted by clearing storage, private browsing, system cleanup, or uninstalling the web app.</div><div class="info-box"><b>Backups:</b> Open Settings → Export complete JSON backup. Save the file in Files, iCloud Drive, a USB drive or wherever you choose. Restore using Import JSON, which replaces the current app data only after validation and confirmation. CSV exports are for analysis and cannot be re-imported.</div><div class="info-box"><b>Installing:</b> Serve these files from a secure HTTPS site or from localhost. Open the site in Safari on iPhone → Share → Add to Home Screen. On desktop, use your browser's Install option. Opening an HTML file directly may not support PWA install or reliable IndexedDB, depending on the browser.</div><div class="info-box"><b>Offline:</b> Once loaded through a supported origin, the service worker caches the app shell. GPS normally requires permission, HTTPS and an active tab; tracking can stop in the background.</div></div><div class="modal-actions">${action('close-modal','Got it','btn primary')}</div>`,true)}
/* Event handlers and persistence */
function byId(id,arr){return arr.find(x=>x.id===id)}
function editActiveSet(btn){const w=state.activeWorkout,x=w?.exercises.find(x=>x.uid===btn.dataset.ex),s=x?.sets.find(s=>s.id===btn.dataset.set);return {w,x,s}}
function chooseSession(programId,sessionId){const p=byId(programId,state.programs),ss=p?.sessions.find(x=>x.id===sessionId);if(!ss)return toast('Session not found.','error');if(state.activeWorkout)return toast('Finish or discard your current workout first.','error');update(st=>{st.activeWorkout={id:uid(),programId,sessionId,name:ss.name,startedAt:now(),restUntil:null,exercises:ss.exercises.map(pr=>sessionToActive(pr))}});navigate('workout');toast('Workout started. All changes are autosaved.')}
function quickStart(){if(state.activeWorkout)return navigate('workout');update(st=>{st.activeWorkout={id:uid(),programId:null,sessionId:null,name:'Freestyle Workout',startedAt:now(),restUntil:null,exercises:[]}});navigate('workout')}
const workoutLimits={
  reps:[0,100000,1],durationSec:[0,100000,1],weight:[0,100000,0.5],
  assisted:[0,100000,0.5],restSec:[0,600,1],rpe:[1,10,0.5],rir:[0,10,1]
};
function fieldError(key,value){
  if(value==null||value==='')return '';
  const [min,max,step]=workoutLimits[key];
  return typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max&&Number.isInteger(value/step)
    ? '' : key.toUpperCase()+' must be '+min+'–'+max+' in steps of '+step+'.';
}
// The v1.5 logger saved fractional loads even when the entry step was 0.5.
// Preserve those values on restore and when editing other fields in the set.
function storedFieldError(key,value){
  if((key==='weight'||key==='assisted')&&Number.isFinite(value)&&value>=0&&value<=workoutLimits[key][1])return '';
  return fieldError(key,value);
}
function checkSet(x,set){
  for(const key of Object.keys(workoutLimits)){
    const message=storedFieldError(key,key==='restSec'?x.restSec:set[key]);
    if(message){toast(message,'error');return false;}
  }
  const timed=loggedExercise(x).track==='time';
  if(num(timed?set.durationSec:set.reps)<=0){
    toast(timed?'Enter a positive duration.':'Enter at least one repetition.','error');return false;
  }
  return true;
}
function setDone(btn,skip=false){const {w,x,s}=editActiveSet(btn);if(!s)return;if(!skip&&!s.complete&&!checkSet(x,s))return;if(skip){s.skipped=!s.skipped;s.complete=false}else{s.complete=!s.complete;s.skipped=false;if(s.complete&&num(x.restSec)>0)w.restUntil=Date.now()+num(x.restSec)*1000}save();refreshSet(btn,x,s)}
function savedNotice(message){
  if(!db||!persistent)return;
  const owner=state;
  durable().then(()=>{if(owner===state)toast(message)}).catch(()=>{}); // save() reports the failed transaction
}
function finishWorkout(){const w=state.activeWorkout;if(!w)return;for(const x of w.exercises)for(const set of x.sets)if(set.complete&&!set.skipped&&!checkSet(x,set))return;if(!validSets(w)){if(!confirm('No completed working sets were logged. Save this workout anyway?'))return}const completed={...structuredClone(w),finishedAt:w.originalFinishedAt||now(),durationSec:w.originalDurationSec??Math.max(0,Math.round((Date.now()-new Date(w.startedAt).getTime())/1000))};freezeProfiles(completed);delete completed.restUntil;delete completed.editOriginalId;delete completed.originalFinishedAt;delete completed.originalDurationSec;if(!confirm(`Finish "${w.name}" and save ${validSets(w)} completed sets?`))return;const apBefore=w.editOriginalId?null:athleteProjection();update(s=>{if(w.editOriginalId){let idx=s.workouts.findIndex(x=>x.id===w.editOriginalId);if(idx>=0)s.workouts[idx]=completed;else s.workouts.push(completed)}else s.workouts.push(completed);if(!w.editOriginalId&&s.settings.scheduleMode==='flex'&&s.settings.selectedProgramId===w.programId){const p=activeProgram();if(p&&p.sessions[s.settings.pointer%p.sessions.length]?.id===w.sessionId)s.settings.pointer=(s.settings.pointer+1)%p.sessions.length}s.activeWorkout=null},true,w.editOriginalId?null:completed);navigate('workout');completionSummary(completed.id,apBefore);render();savedNotice('Workout saved to history. Strong work.')}
function btnClick(ev){const b=ev.target.closest('[data-action]');if(!b)return;let a=b.dataset.action,id=b.dataset.id,programId=b.dataset.program,sessionId=b.dataset.session;if(a.startsWith('rw-'))return rewardAction(a,id);const p=byId(programId,state.programs);switch(a){
case 'ap-detail':view={stat:id};window.scrollTo({top:0});render();break;
case 'ap-page':view.apOffset=Number(id);render();break;
case 'ap-loss':view.lossOnly=!view.lossOnly;view.apOffset=0;render();break;
case 'ap-dismiss':delete view.apReceipt;render();break;
case 'xp-page':view.xpOffset=Number(id);render();break;
case 'xp-pause':recoveryDialog();break;
case 'xp-end':if(confirm('Resume unprotected days tomorrow?'))recordProgression('end',{target:id});break;
case 'xp-rest':recordProgression('rest');break;
case 'show-records':$('#records')?.focus();break;case 'nav':navigate(b.dataset.page);break;case 'go-home':navigate('home');break;case 'open-settings':navigate('settings');break;case 'mobile-more':showModal(`<h2>More</h2><p class="modal-intro">Tracking, training and preferences</p><div class="grid cols-2">${[NAV[7],NAV[8],NAV[4],NAV[2],NAV[3],NAV[9]].map(n=>action('nav',n[2],'btn',`data-page="${n[0]}"`)).join('')}</div><div class="modal-actions">${action('close-modal','Close','btn')}</div>`);break;case 'overlay':if(ev.target===b)closeModal();break;case 'close-modal':closeModal();break;
case 'home-weekly':activateHomeWeekly();break;case 'generate-program':generateDialog();break;case 'create-program':programDialog();break;case 'program-view':view.programId=id;render();break;case 'program-back':delete view.programId;render();break;case 'program-edit':programDialog(id);break;case 'program-session-add':sessionDialog(id,'');break;case 'program-activate':update(s=>{s.settings.selectedProgramId=id;s.settings.pointer=0});toast('Active program updated.');break;
case 'program-duplicate':{let src=byId(id,state.programs);if(!src)break;let copy=structuredClone(src);copy.id=uid();copy.name=src.name+' (Copy)';copy.createdAt=now();copy.sessions.forEach(ss=>{ss.id=uid();ss.exercises.forEach(x=>x.uid=uid())});update(s=>s.programs.push(copy));view.programId=copy.id;render();toast('Program duplicated.');break}
case 'program-delete':if(!confirm('Delete this program? Completed workout history remains saved.'))break;update(s=>{s.programs=s.programs.filter(p=>p.id!==id);if(s.settings.selectedProgramId===id){s.settings.selectedProgramId=null;s.settings.pointer=0}});delete view.programId;render();break;
case 'session-edit':sessionDialog(programId,sessionId);break;case 'session-delete':if(!confirm('Delete this workout session from your program?'))break;update(s=>{const p=byId(programId,s.programs);p.sessions=p.sessions.filter(x=>x.id!==sessionId)});break;
case 'session-ex-pick':{const form=b.closest('form');if(form){const result=saveSession(form,true);if(!result)return;pickExercise('session',result.programId,result.sessionId)}else pickExercise('session',programId,sessionId);break}
case 'session-ex-remove':{if(!confirm('Remove this exercise from the session?'))break;const form=b.closest('form');if(form){const result=saveSession(form,true);if(!result)return;programId=result.programId;sessionId=result.sessionId}update(s=>{const ss=byId(programId,s.programs)?.sessions.find(x=>x.id===sessionId);if(ss)ss.exercises=ss.exercises.filter(x=>x.uid!==b.dataset.ex)});sessionDialog(programId,sessionId);break}
case 'picker-add':{const exId=b.dataset.exercise;if(b.dataset.context==='session'){const ss=byId(programId,state.programs)?.sessions.find(x=>x.id===sessionId);if(!ss)return toast('Session not found.','error');update(s=>{byId(programId,s.programs).sessions.find(x=>x.id===sessionId).exercises.push(newSessionExercise(exId,exercise(exId).kind==='mobility'?2:3,exercise(exId).track==='time'?30:10,90))});sessionDialog(programId,sessionId)}else{update(s=>s.activeWorkout.exercises.push(sessionToActive(newSessionExercise(exId,3,exercise(exId).track==='time'?30:10,90))));closeModal();toast('Exercise added to workout.')}break}
case 'start-session':chooseSession(programId,sessionId);break;case 'start-next':{let n=nextSession();if(n)chooseSession(n.program.id,n.session.id);break}case 'quick-start':quickStart();break;
case 'exercise-create':exerciseDialog();break;case 'exercise-edit':exerciseDialog(id);break;case 'exercise-details':exerciseDetails(id);break;case 'illustration-pick':if(!illustrationBusy)$('#exercise-illustration-file')?.click();break;case 'illustration-remove':removeIllustration(id);break;
case 'exercise-favorite':update(s=>s.favorites=s.favorites.includes(id)?s.favorites.filter(x=>x!==id):[...s.favorites,id]);break;case 'favorites-toggle':view.favoritesOnly=!view.favoritesOnly;render();break;
case 'exercise-delete':if(!confirm('Delete this custom exercise? Historical records referencing it will show a deleted exercise placeholder.'))break;update(s=>s.exercises=s.exercises.filter(x=>x.id!==id));closeModal();break;
case 'workout-rename':{let name=prompt('Workout name',state.activeWorkout?.name||'');if(name?.trim())update(s=>s.activeWorkout.name=name.trim().slice(0,90));break}
case 'workout-add-exercise':pickExercise('workout');break;
case 'workout-ex-remove':if(!confirm('Remove this exercise and its sets from the current workout?'))break;update(s=>s.activeWorkout.exercises=s.activeWorkout.exercises.filter(x=>x.uid!==b.dataset.ex));break;
case 'workout-ex-move':{let i=state.activeWorkout.exercises.findIndex(x=>x.uid===b.dataset.ex),j=i+num(b.dataset.direction);if(i<0||j<0||j>=state.activeWorkout.exercises.length)break;update(s=>{let ex=s.activeWorkout.exercises;[ex[i],ex[j]]=[ex[j],ex[i]]});break}
case 'set-add':{
  const x=state.activeWorkout.exercises.find(item=>item.uid===b.dataset.ex);
  if(!x)break;
  const last=x.sets.at(-1)||{reps:10,weight:0,assisted:0,durationSec:30,rpe:'',rir:''};
  const item={...last,id:uid(),complete:false,skipped:false,warmup:false};
  x.sets.push(item);save();
  const index=x.sets.length-1;
  b.closest('.exercise-log').querySelector('.log-rows').insertAdjacentHTML('beforeend',setRow(x,item,index,priorSets(x)[index]));
  break;
}
case 'set-remove':{
  const {x,s}=editActiveSet(b);
  if(!s||s.complete&&!confirm('Remove this completed set?'))break;
  x.sets=x.sets.filter(z=>z.id!==s.id);save();
  const prev=priorSets(x);
  b.closest('.log-rows').innerHTML=x.sets.map((item,i)=>setRow(x,item,i,prev[i])).join('');
  updateSessionBar();break;
}
case 'copy-set':repeatSet(b);break;
case 'ap-warmup':{
  const {s}=editActiveSet(b);if(!s)break;
  s.warmup=!s.warmup;save();
  b.setAttribute('aria-pressed',String(s.warmup));b.textContent=s.warmup?'Warm-up ✓':'Warm-up';
  const index=b.closest('.set-block').querySelector('.set-index');
  index.textContent=(s.warmup?'W':index.getAttribute('aria-label').split(' ')[1])+' ˅';break;
}
case 'set-options':toggleTools(b,b.closest('.set-block').querySelector('.set-tools'));break;
case 'log-tools':toggleTools(b,b.closest('.exercise-log').querySelector('.log-tools'));break;
case 'set-done':setDone(b,false);break;case 'set-skip':setDone(b,true);break;
case 'rest-add':state.activeWorkout.restUntil=Math.max(Date.now(),state.activeWorkout.restUntil||0)+15000;save();updateSessionBar();break;
case 'rest-skip':state.activeWorkout.restUntil=null;save();updateSessionBar();break;
case 'workout-finish':finishWorkout();break;case 'workout-abandon':if(!confirm('Discard the active workout and all its unsaved session data?'))break;update(s=>s.activeWorkout=null);navigate('workout');break;
case 'workout-detail':{let w=byId(id,state.workouts);if(!w)break;showModal(`<div class="row between"><h2>${e(w.name)}</h2>${action('close-modal','×','btn small')}</div><p class="modal-intro">${dateFmt(w.finishedAt,{year:'numeric',month:'short',day:'numeric'})} · ${durationFmt(w.durationSec)} · ${validSets(w)} working sets</p><div class="grid cols-2">${metric('VOLUME',f(volume(w),0)+' kg')}${metric('EXERCISES',w.exercises.length)}</div><div class="divider"></div>${w.exercises.map(x=>`<div class="session-block"><b>${e(exercise(x.exerciseId).name)}</b><div class="micro">${x.sets.filter(s=>s.complete&&!s.skipped).map(s=>exercise(x.exerciseId).track==='time'?`${s.durationSec}s`:`${s.weight||0} kg × ${s.reps||0}`).join(' / ')||'No completed sets'}</div>${x.notes?`<p class="micro">${e(x.notes)}</p>`:''}</div>`).join('')}<div class="modal-actions">${action('workout-delete','Delete workout','btn danger',`data-id="${e(w.id)}"`)}${action('workout-history-edit','Edit session','btn',`data-id="${e(w.id)}"`)}${action('close-modal','Close','btn')}</div>`,true);break}
case 'workout-history-edit':{if(state.activeWorkout)return toast('Finish your active session first.','error');let w=byId(id,state.workouts);if(!w)break;update(s=>{s.activeWorkout={...structuredClone(w),startedAt:now(),editOriginalId:id,originalFinishedAt:w.finishedAt,originalDurationSec:w.durationSec,restUntil:null}});closeModal();navigate('workout');toast('Editing historical session. Finish to apply changes or discard to retain the original.');break}
case 'workout-delete':if(!confirm('Delete this saved workout permanently? PRs and analytics will be recalculated.'))break;update(s=>s.workouts=s.workouts.filter(x=>x.id!==id));closeModal();break;
case 'body-add':bodyDialog();break;case 'body-edit':bodyDialog(id);break;case 'body-delete':if(!confirm('Delete this body measurement?'))break;update(s=>s.bodyRecords=s.bodyRecords.filter(x=>x.id!==id));break;
case 'goal-add':goalDialog();break;case 'goal-delete':if(!confirm('Delete this goal?'))break;update(s=>s.goals=s.goals.filter(x=>x.id!==id));break;
case 'analytics-range':view.range=b.dataset.range;render();
  $('.pill[aria-pressed="true"]')?.focus({preventScroll:true});break;
case 'nutrition-smart':smartNutritionDialog();break;
case 'nutrition-reference':photoReview();break;
case 'nutrition-label-manual':labelReview('label',{values:{}});break;
case 'nutrition-add':nutritionDialog('',b.dataset.meal||'Breakfast');break;case 'nutrition-edit':nutritionDialog(id);break;case 'nutrition-delete':if(!confirm('Delete this food entry?'))break;update(s=>s.foodLogs=s.foodLogs.filter(x=>x.id!==id));break;
case 'nutrition-targets':dialog('Daily nutrition targets','Customize your calorie and protein goals.',`${field('calories','Calories per day',state.settings.targets.calories,'number','required min="1" max="20000"')}${field('protein','Protein per day (g)',state.settings.targets.protein,'number','required min="1" max="1000"')}`,'nutrition-target-save');break;
case 'nutrition-food-create':customFoodDialog();break;case 'nutrition-food-edit':customFoodDialog(id);break;case 'nutrition-foods':foodLibraryDialog();break;case 'nutrition-meals':savedMealsDialog();break;
case 'food-favorite':update(s=>s.foodFavorites=s.foodFavorites.includes(id)?s.foodFavorites.filter(x=>x!==id):[...s.foodFavorites,id],false);foodLibraryDialog();break;
case 'meal-save':{const items=state.foodLogs.filter(x=>x.date===b.dataset.date&&x.meal===b.dataset.meal);if(!items.length)return toast('There are no food entries to save.','error');let name=prompt('Name this saved meal',b.dataset.meal+' favorite');if(!name?.trim())break;update(s=>s.savedMeals.push({id:uid(),name:name.trim(),items:items.map(x=>({foodId:x.foodId,amount:x.amount,unit:x.unit,snapshot:x.snapshot||null,...(x.smart?{smart:structuredClone(x.smart)}:{})}))}));toast('Meal saved for quick reuse.');break}
case 'saved-meal-delete':if(!confirm('Remove saved meal template? Already logged food remains.'))break;update(s=>s.savedMeals=s.savedMeals.filter(x=>x.id!==id));savedMealsDialog();break;
case 'saved-meal-use':{let meal=byId(id,state.savedMeals);if(!meal)break;const m=$('#saved-meal-slot')?.value||prompt('Which meal? (Breakfast, Lunch, Dinner, Snack)','Lunch');if(!m)break;let mealName=['Breakfast','Lunch','Dinner','Snack'].find(x=>x.toLowerCase()===m.trim().toLowerCase());if(!mealName)return toast('Choose Breakfast, Lunch, Dinner or Snack.','error');update(s=>meal.items.forEach(x=>s.foodLogs.push({id:uid(),date:view.nutritionDate||day(),meal:mealName,...structuredClone(x)})));closeModal();toast('Saved meal logged.');break}
case 'cardio-add':cardioDialog();break;case 'cardio-view':cardioDetail(id);break;case 'cardio-edit':cardioDialog(id);break;case 'cardio-delete':if(!confirm('Delete this cardio record?'))break;update(s=>s.cardioSessions=s.cardioSessions.filter(x=>x.id!==id));closeModal();break;
case 'cardio-start':{if(state.activeCardio)return;let type=$('#live-cardio-type')?.value||'Running',gps=$('#live-cardio-gps')?.checked||false;update(s=>s.activeCardio={id:uid(),type,createdAt:now(),startedAt:now(),pausedAt:null,pauseMs:0,distanceKm:0,route:[],gpsEnabled:gps,lastPoint:null});if(gps)startGPS();break}
case 'cardio-pause':update(s=>s.activeCardio.pausedAt=now());stopGPS();break;
case 'cardio-resume':update(s=>{let c=s.activeCardio;c.pauseMs+=Date.now()-new Date(c.pausedAt).getTime();c.pausedAt=null;c.lastPoint=null});if(state.activeCardio.gpsEnabled)startGPS();break;
case 'cardio-stop':{let c=state.activeCardio;if(!c)return;let elapsed=Math.max(1,Math.round((Date.now()-new Date(c.startedAt).getTime()-num(c.pauseMs)-(c.pausedAt?Date.now()-new Date(c.pausedAt).getTime():0))/1000));let dist=c.distanceKm;if(!c.gpsEnabled||dist<.01){let answer=prompt('Distance covered in km? Enter 0 if unknown.',f(dist,2));if(answer===null)break;dist=Number(answer);if(!Number.isFinite(dist)||dist<0)return toast('Enter a valid nonnegative distance.','error')}const apBefore=athleteProjection();stopGPS();update(s=>{s.cardioSessions.push({id:c.id,type:c.type,mode:'live',createdAt:c.createdAt,date:day(c.startedAt),finishedAt:now(),durationSec:elapsed,distanceKm:round(dist,3),route:c.route,notes:''});s.activeCardio=null},true,{id:c.id,cardio:true});completionSummary(c.id,apBefore);render();savedNotice('Cardio session saved.');break}
case 'cardio-discard':if(!confirm('Discard live cardio session?'))break;stopGPS();update(s=>s.activeCardio=null);break;
case 'sleep-quick':sleepDialog(false);break;case 'sleep-detailed':sleepDialog(true);break;case 'sleep-edit':sleepDialog(false,id);break;case 'sleep-delete':if(!confirm('Delete this sleep record?'))break;update(s=>s.sleepRecords=s.sleepRecords.filter(x=>x.id!==id));break;
case 'backup-export':exportBackup();break;case 'backup-import':$('#import-file')?.click();break;case 'csv-all':csvDialog();break;case 'csv-type':downloadCSV(b.dataset.type);break;case 'backup-help':backupHelp();break;
default:console.warn('No handler',a)} }
function saveSession(form,quiet=false){let d=formData(form),p=byId(d.programId,state.programs);if(!p)return null;let ss=p.sessions.find(x=>x.id===d.sessionId);let name=String(d.name||'').trim();if(!name){if(!quiet)toast('Enter a session name.','error');return null}if(ss){let rows=ss.exercises.map(x=>{let a=parseNum(d['count-'+x.uid]),b=parseNum(d['reps-'+x.uid]),c=parseNum(d['rest-'+x.uid]);return {...x,sets:clamp(a??x.sets,1,12),reps:clamp(b??x.reps,1,300),rest:clamp(c??x.rest,0,600)}});update(s=>{let target=byId(p.id,s.programs).sessions.find(x=>x.id===ss.id);Object.assign(target,{name:name.slice(0,90),weekday:num(d.weekday),exercises:rows})},false)}else{ss={id:uid(),name:name.slice(0,90),weekday:num(d.weekday),exercises:[]};update(s=>byId(p.id,s.programs).sessions.push(ss),false)}if(!quiet){closeModal();render();toast('Session saved.')}return {programId:p.id,sessionId:ss.id}}
function onSubmit(ev){const form=ev.target.closest('form[data-form]');if(!form)return;ev.preventDefault();const d=formData(form),type=form.dataset.form;function requiredNumber(key,min=0,max=Infinity){let val=parseNum(d[key]);if(val===null||val<min||val>max)throw new Error(`Enter a valid ${key} (${min}–${max===Infinity?'any':max}).`);return val}try{switch(type){
case 'reward-quest':saveQuest(d);break;
case 'reward-manual':rewardFact('quest',{action:'manual',quest:d.id,value:Number(d.value)});break;
case 'xp-protect':recordProgression('pause',{reason:d.reason,end:d.end});break;
case 'program-generate':{let days=requiredNumber('days',1,7),duration=requiredNumber('duration',15,180),p=generateProgram(days,duration,d.environment,d.experience);update(s=>{s.programs.push(p);if(!s.settings.selectedProgramId){s.settings.selectedProgramId=p.id;s.settings.pointer=0}});view.programId=p.id;closeModal();render();toast('Program generated. Review the sessions before starting.');break}
case 'program-save':{let name=String(d.name||'').trim();if(!name)throw new Error('Program name is required.');if(d.id){update(s=>Object.assign(byId(d.id,s.programs),{name:name.slice(0,90),description:String(d.description||''),environment:d.environment}))}else{let p={id:uid(),name:name.slice(0,90),description:String(d.description||''),environment:d.environment,createdAt:now(),sessions:[]};update(s=>{s.programs.push(p);if(!s.settings.selectedProgramId)s.settings.selectedProgramId=p.id});view.programId=p.id}closeModal();render();break}
case 'session-save':saveSession(form);break;
case 'exercise-save':{let name=String(d.name||'').trim();if(!name)throw new Error('Exercise name required.');const x={id:d.id||uid(),name:name.slice(0,90),primary:d.primary,secondary:String(d.secondary||''),equipment:d.equipment,kind:d.kind,track:d.track,difficulty:d.difficulty,instructions:String(d.instructions||''),custom:true};classifyCustom(x,d,byId(d.id,state.exercises));update(s=>{if(d.id)Object.assign(byId(d.id,s.exercises),x);else s.exercises.push(x)});closeModal();render();toast('Custom exercise saved.');break}
case 'body-save':{const r={id:d.id||uid(),date:d.date};let supplied=0;bodyFields.forEach(k=>{if(d[k]!==''&&d[k]!=null){let v=Number(d[k]);if(!Number.isFinite(v)||v<0||v>(k==='bodyFat'?100:500))throw new Error(`Invalid ${k} measurement.`);r[k]=v;supplied++}});if(!supplied)throw new Error('Enter at least one measurement.');update(s=>{if(d.id){
  const previous=byId(d.id,s.bodyRecords);
  if(!previous)throw Error('Measurement no longer exists.');
  for(const key of bodyFields)if(d[key]==='')delete previous[key];
  Object.assign(previous,r);
}else s.bodyRecords.push(r)});closeModal();render();toast('Measurement saved.');break}
case 'goal-save':{let v=requiredNumber('target',.01,1000000);if(!String(d.name||'').trim())throw new Error('Give your goal a name.');update(s=>s.goals.push({id:uid(),name:d.name.trim().slice(0,90),metric:d.metric,exerciseId:d.exerciseId,target:v}));closeModal();render();break}
case 'nutrition-barcode':void handleNutritionScan('barcode',d.barcode);break;
case 'nutrition-photo-save':case 'nutrition-label-save':saveSmartNutrition(type,d,requiredNumber);break;
case 'nutrition-save':{let amount=requiredNumber('amount',.1,100000),item=food(d.foodId);if(!allFoods().some(x=>x.id===d.foodId))throw new Error('Select a food.');if(d.unit!==item.unit&&d.unit!=='serving')throw new Error('Use '+item.unit+' or serving(s) for this food.');let row={id:d.id||uid(),date:d.date,meal:d.meal,foodId:d.foodId,amount,unit:d.unit,snapshot:{name:item.name,kcal:item.kcal,protein:item.protein,fat:item.fat,carbs:item.carbs,unit:item.unit,serving:item.serving}};update(s=>{if(d.id)Object.assign(byId(d.id,s.foodLogs),row);else s.foodLogs.push(row)});view.nutritionDate=d.date;closeModal();render();toast('Food added to meal log.');break}
case 'food-save':{let foodItem={id:d.id||uid(),name:String(d.name||'').trim().slice(0,100),unit:d.unit,serving:requiredNumber('serving',.1,100000),kcal:requiredNumber('kcal',0,10000),protein:requiredNumber('protein',0,1000),carbs:requiredNumber('carbs',0,1000),fat:requiredNumber('fat',0,1000),approx:false,custom:true};if(!foodItem.name)throw new Error('Food name required.');update(s=>{if(d.id)Object.assign(byId(d.id,s.foodsCustom),foodItem);else s.foodsCustom.push(foodItem)});foodLibraryDialog();toast('Custom food saved.');break}
case 'nutrition-target-save':{let calories=requiredNumber('calories',1,20000),protein=requiredNumber('protein',1,1000);update(s=>s.settings.targets={calories,protein});closeModal();render();break}
case 'cardio-save':{let minutes=requiredNumber('minutes',.1,100000),distanceKm=requiredNumber('distanceKm',0,100000);let old=byId(d.id,state.cardioSessions);let v={id:d.id||uid(),date:d.date,type:d.type,distanceKm,durationSec:Math.round(minutes*60),notes:String(d.notes||'').slice(0,2000),createdAt:old?.createdAt||new Date(d.date+'T12:00:00').toISOString(),finishedAt:old?.finishedAt||new Date(d.date+'T12:00:00').toISOString(),mode:old?.mode||'manual',route:old?.route||[]};const apBefore=old?null:athleteProjection();update(s=>{if(d.id)Object.assign(byId(d.id,s.cardioSessions),v);else s.cardioSessions.push(v)},true,!old&&v.date===Ascension.dateOf(Date.now())?{id:v.id,cardio:true}:null);closeModal();completionSummary(v.id,apBefore);render();savedNotice('Cardio session saved.');break}
case 'sleep-save':{let hours;if(d.mode==='detailed'){let b=d.bedtime.split(':').map(Number),w=d.wakeup.split(':').map(Number),mins=(w[0]*60+w[1])-(b[0]*60+b[1]);if(mins<=0)mins+=1440;hours=round(mins/60,2)}else hours=requiredNumber('durationHours',.1,24);let record={id:d.id||uid(),date:d.date,durationHours:hours,quality:requiredNumber('quality',1,5),bedtime:d.mode==='detailed'?d.bedtime:'',wakeup:d.mode==='detailed'?d.wakeup:'',awakenings:d.mode==='detailed'?num(d.awakenings):0,naps:d.mode==='detailed'?num(d.naps):0,notes:d.mode==='detailed'?String(d.notes||''):''};update(s=>{if(d.id)Object.assign(byId(d.id,s.sleepRecords),record);else s.sleepRecords.push(record)});closeModal();render();toast('Sleep saved.');break}
case 'settings':{let days=requiredNumber('days',1,7),rest=requiredNumber('restSeconds',0,600);if(!Number.isInteger(days)||!Number.isInteger(rest))throw Error('Enter whole days and seconds.');
  for(const field of form.elements)delete field.dataset.dirty;
  update(s=>{Object.assign(s.settings,{days,restSeconds:rest,experience:d.experience,environment:d.environment,scheduleMode:d.scheduleMode})});toast('Preferences saved.');break}
}}catch(err){toast(err.message||'Unable to save entry.','error')}}
function markPreference(el){if(el.form?.dataset.form==='settings')el.dataset.dirty='1'}
function onInput(ev){const el=ev.target;if(el.name==='rewardSearch')return filterRewards(el);markPreference(el);if(el.id==='picker-search'){const q=el.value.trim().toLowerCase();$$('.picker-result').forEach(x=>x.classList.toggle('hide',!x.dataset.label.includes(q)));return}if(el.id==='food-select-search'){
  const list=el.form.elements.foodId,previous=list.value;
  list.innerHTML=foodOptions(el.value,previous);
  updateFoodChoice(el.form,previous!==list.value);return;
}
if(el.form?.dataset.form==='nutrition-save'&&['amount','unit'].includes(el.name))updateFoodChoice(el.form);
if(el.id==='food-list-search'){const q=el.value.trim().toLowerCase();$$('.food-result').forEach(x=>x.classList.toggle('hide',!x.dataset.label.includes(q)));return}if(el.dataset.field&&el.dataset.ex){const x=state.activeWorkout?.exercises.find(x=>x.uid===el.dataset.ex);if(!x)return;let item=el.dataset.set?x.sets.find(s=>s.id===el.dataset.set):x;if(!item)return;const key=el.dataset.field;let val=el.value;if(Object.hasOwn(workoutLimits,key)){
  if(val!=='')val=Number(val);
  const error=fieldError(key,val);
  if(error||el.validity?.badInput){
    el.value=item[key]??'';
    toast(error||'Enter a valid number.','error');return;
  }
}else if(key!=='notes')return;
item[key]=val;
if(key==='notes'){
  const note=el.closest?.('.exercise-log')?.querySelector('.log-note');
  if(note)note.textContent=val;
}
if(item.complete && (key==='reps'||key==='durationSec') && !(val>0)){
  item.complete=false;
  const row=el.closest?.('.set-block');
  row?.classList.remove('done');
  const button=row?.querySelector('[data-action="set-done"]');
  if(button){button.setAttribute('aria-pressed','false');button.textContent='○';}
  updateSessionBar();
}
save()}}
function onChange(ev){const el=ev.target;markPreference(el);previewDistribution(el);
if(['rewardCategory','rewardRarity','rewardState','historyType'].includes(el.name))return filterRewards(el);
if(el.form?.dataset.form==='reward-quest'&&el.name==='metric'){$('#quest-fields').innerHTML=questFields(el.value);return}
if(el.id==='foodId'){updateFoodChoice(el.form,true);return;}
if(el.dataset.nutritionScan){void handleNutritionScan(el.dataset.nutritionScan,el);return;}
if(el.form?.dataset.form==='nutrition-photo-save' && ['recipe','portion'].includes(el.name)){
  const {recipe,portion}=formData(el.form);
  const ranges=recipeRange(Object.hasOwn(FOOD_RECIPES,recipe)?FOOD_RECIPES[recipe]:null,portion,food);
  $('#nutrition-estimate').textContent=ranges?nutritionEstimateText(ranges):'Choose a reference food to see a range.';
  return;
}
if(el.id==='exercise-illustration-file'){handleIllustrationFile(el);return;}if(el.dataset.equipment){let key=el.dataset.equipment+'Equipment',v=el.value;update(s=>{let arr=s.settings[key];s.settings[key]=el.checked?[...new Set([...arr,v])]:arr.filter(x=>x!==v)},false);return}switch(el.id){case'exercise-search':view.search=el.value;render();break;case'exercise-kind':view.kind=el.value;render();break;case'exercise-equipment':view.equipment=el.value;render();break;case'body-metric':view.bodyMetric=el.value;render();break;case'analytics-exercise':view.exerciseId=el.value;render();break;case'nutrition-date':view.nutritionDate=el.value;render();break}}
/* Backups, CSV export, GPS and startup */
const jsonBlob=(name,text,mime='application/json')=>{let url=URL.createObjectURL(new Blob([text],{type:mime+';charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)};
function exportBackup(){const data={app:'FORGE',schemaVersion:1,exportedAt:now(),data:structuredClone(state),exerciseIllustrations:structuredClone(exerciseIllustrations)};jsonBlob(`forge-backup-${day()}.json`,JSON.stringify(data,null,2));toast('Backup download requested. Check that the JSON file was saved.')}
const backupArrays=['exercises','favorites','programs','workouts','bodyRecords','goals','foodsCustom','foodFavorites','savedMeals','foodLogs','cardioSessions','sleepRecords'];
const bodyFields=['weight','bodyFat','chest','waist','arms','shoulders','hips','thighs'];
function validateBackup(doc){
  const check=(ok,where)=>{if(!ok)throw Error('Invalid backup: '+where)};
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const text=x=>typeof x==='string'&&x.trim().length>0;
  const id=x=>text(x)&&x.length<512&&!x.includes('::')&&!['__proto__','constructor','prototype'].includes(x);
  const number=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(x)&&x>=min&&x<=max;
  const whole=(x,min,max)=>Number.isInteger(x)&&number(x,min,max);
  const date=x=>text(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
  const timestamp=x=>text(x)&&date(x.slice(0,10))&&Number.isFinite(Date.parse(x));
  const rows=(items,where,key='id')=>{
    check(Array.isArray(items)&&items.length<=100000,where);
    const seen=new Set();
    for(const row of items){
      const k=key?row?.[key]:row;
      check((!key||object(row))&&id(k)&&!seen.has(k),where+' ID or duplicate');
      seen.add(k);
    }
    return items;
  };
  check(doc?.app==='FORGE'&&doc.schemaVersion===1&&object(doc.data)&&doc.data.schemaVersion===1,'expected FORGE v1');
  const st=doc.data,defaults=defaultState();
  if(Object.hasOwn(st,'progressionFacts'))
    check(rows(st.progressionFacts,'progression').every(RewardQuests.validate),'progression entry');
  for(const key of backupArrays)rows(st[key],key,['favorites','foodFavorites'].includes(key)?null:'id');
  check(object(st.settings)&&(!Object.hasOwn(st.settings,'targets')||object(st.settings.targets)),'settings');
  for(const key of ['gymEquipment','homeEquipment'])rows(st.settings[key],key,null);
  const prefs={...defaults.settings,...st.settings,targets:{...defaults.settings.targets,...st.settings.targets}};
  check(whole(prefs.days,1,7)&&whole(prefs.pointer,0)&&whole(prefs.restSeconds,0,600)&&
    ['fixed','flex'].includes(prefs.scheduleMode)&&['home','gym'].includes(prefs.environment)&&
    ['beginner','intermediate','advanced'].includes(prefs.experience)&&
    (prefs.selectedProgramId==null||id(prefs.selectedProgramId))&&
    number(prefs.targets.calories,1,20000)&&number(prefs.targets.protein,1,1000),'preferences or targets');
  for(const x of st.exercises)check(text(x.name)&&text(x.primary)&&text(x.equipment)&&
    ['weight','bodyweight','assisted','time'].includes(x.track)&&text(x.kind),'exercise');
  for(const p of st.programs){
    check(text(p.name)&&['home','gym'].includes(p.environment),'program');
    for(const session of rows(p.sessions,'sessions')){
      check(text(session.name)&&whole(session.weekday,0,6),'session');
      for(const x of rows(session.exercises,'session exercises','uid'))
        check(id(x.exerciseId)&&whole(x.sets,1,12)&&whole(x.reps,1,300)&&number(x.rest,0,600),'prescription');
    }
  }
  function workout(w,active){
    check(object(w)&&id(w.id)&&text(w.name)&&timestamp(w.startedAt)&&
      (w.restUntil==null||number(w.restUntil))&&(w.editOriginalId==null||id(w.editOriginalId))&&
      (active||(timestamp(w.finishedAt)&&number(w.durationSec))),'workout');
    for(const x of rows(w.exercises,'workout exercises','uid')){
      check(id(x.exerciseId)&&!fieldError('restSec',x.restSec),'exercise or rest');
      for(const set of rows(x.sets,'sets')){
        check((number(set.reps)||number(set.durationSec)||set.reps===''||set.durationSec==='')&&typeof set.complete==='boolean'&&typeof set.skipped==='boolean'&&!(set.complete&&set.skipped),'set flags');
        for(const key of Object.keys(workoutLimits))check(!storedFieldError(key,set[key]),'set '+key);
        if(set.complete)check(set.reps>0||set.durationSec>0,'completed set');
      }
    }
  }
  for(const w of st.workouts)workout(w,false);
  if(st.activeWorkout!=null)workout(st.activeWorkout,true);
  for(const x of st.bodyRecords){
    check(date(x.date)&&bodyFields.some(k=>x[k]!=null),'body measurement');
    for(const k of bodyFields)if(x[k]!=null)check(number(x[k],0,k==='bodyFat'?100:500),'body '+k);
  }
  for(const g of st.goals)check(text(g.name)&&number(g.target,0.01)&&
    ['weight','reps','e1rm','workouts','cardio'].includes(g.metric),'goal');
  const macros=['kcal','protein','carbs','fat'];
  function foodRecord(f){
    check(object(f)&&text(f.name)&&['g','ml','serving'].includes(f.unit)&&number(f.serving,0.001)&&
      macros.every(k=>number(f[k])),'food or snapshot');
  }
  function line(x){
    check(object(x)&&id(x.foodId)&&number(x.amount,0.001)&&['g','ml','serving'].includes(x.unit),'meal item');
    if(x.snapshot!=null)foodRecord(x.snapshot);
    if(x.smart!=null){
      check(object(x.smart)&&object(x.smart.range)&&x.snapshot&&['photo','barcode','label'].includes(x.smart.source),'estimate');
      for(const key of macros){
        const bounds=x.smart.range[key];
        check(Array.isArray(bounds)&&bounds.length===2&&number(bounds[0])&&number(bounds[1],bounds[0]),'estimate '+key);
      }
    }
  }
  for(const food of st.foodsCustom)foodRecord(food);
  for(const x of st.foodLogs){check(date(x.date)&&text(x.meal),'food log');line(x);}
  for(const x of st.savedMeals){
    check(text(x.name)&&Array.isArray(x.items)&&x.items.length<=100000,'saved meal');
    x.items.forEach(line);
  }
  function cardio(c,active){
    check(object(c)&&id(c.id)&&text(c.type)&&number(c.distanceKm)&&Array.isArray(c.route)&&
      (c.gpsEnabled==null||typeof c.gpsEnabled==='boolean')&&(c.pausedAt==null||timestamp(c.pausedAt))&&
      (active?timestamp(c.startedAt)&&number(c.pauseMs):date(c.date)&&number(c.durationSec)),'cardio');
    const point=p=>object(p)&&number(p.lat,-90,90)&&number(p.lon,-180,180)&&number(p.t);
    check(c.route.every(point)&&(c.lastPoint==null||point(c.lastPoint)),'GPS point');
  }
  for(const c of st.cardioSessions)cardio(c,false);
  if(st.activeCardio!=null)cardio(st.activeCardio,true);
  for(const x of st.sleepRecords)check(date(x.date)&&number(x.durationHours,0.01,24)&&number(x.quality,1,5),'sleep');
  if(Object.hasOwn(doc,'exerciseIllustrations'))cleanIllustrations(doc.exerciseIllustrations);
  checkProfiles(st);
  return {...defaults,...st,settings:prefs};
}
async function handleImport(ev){
  const file=ev.target.files?.[0];ev.target.value='';
  if(!file)return;
  if(file.size>30*1024*1024)return toast('Backup too large (limit 30 MB).','error');
  const sync=window.FORGE_SYNC;
  let locked=false;
  try{
    const doc=JSON.parse(await file.text()),incoming=validateBackup(doc);
    const images=Object.hasOwn(doc,'exerciseIllustrations')?Object.assign(Object.create(null),doc.exerciseIllustrations):null;
    if(!confirm('Restore backup from '+dateFmt(doc.exportedAt,{year:'numeric',month:'short',day:'numeric'})+
      '? This REPLACES current records and settings. Export your current data first.'))return;
    if(sync){sync.beginRestore();locked=true;}
    await replaceLocal(incoming,images);
    stopGPS();navigate('home');
    if(state.activeCardio?.gpsEnabled&&!state.activeCardio.pausedAt)startGPS();
    try{
      await sync?.onBackupRestored();
      toast('Backup restored locally. Check your workout and body history.');
    }catch{
      toast('Backup restored locally. Sync paused. Review before reconnecting.','error');
    }
  }catch(err){toast('Import failed: '+err.message,'error')}
  finally{if(locked)sync.endRestore()}
}
function csvEscape(value){if(value==null)return '';let s=String(value);return /[",\n\r]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}
function makeCSV(rows){const keys=[...new Set(rows.flatMap(x=>Object.keys(x)))];if(!keys.length)return 'No records\n';return [keys.join(','),...rows.map(row=>keys.map(k=>csvEscape(row[k])).join(','))].join('\r\n')}
function downloadCSV(kind){let data=[];switch(kind){case 'workouts':data=state.workouts.flatMap(w=>w.exercises.flatMap(x=>x.sets.map(s=>({sessionId:w.id,session:w.name,date:w.finishedAt,durationSec:w.durationSec,exercise:exercise(x.exerciseId).name,type:exercise(x.exerciseId).track,completed:s.complete,skipped:s.skipped,reps:s.reps,weightKg:s.weight,assistanceKg:s.assisted,holdSeconds:s.durationSec,rpe:s.rpe,rir:s.rir,notes:x.notes}))));break;case 'body':data=state.bodyRecords.map(x=>({...x}));break;case 'food':data=state.foodLogs.map(x=>{
  const {smart,snapshot,...record}=x,macros=foodMacros(x);
  const bounds=Object.entries(entryRange(x,macros)).flatMap(([key,[min,max]])=>[[key+'Min',min],[key+'Max',max]]);
  return {...record,snapshot,food:snapshot?.name||food(x.foodId).name,...macros,...Object.fromEntries(bounds),source:smart?.source||'manual'};
});break;case 'cardio':data=state.cardioSessions.map(x=>({date:x.date,type:x.type,durationSec:x.durationSec,distanceKm:x.distanceKm,mode:x.mode,notes:x.notes,routeJSON:JSON.stringify(x.route||[])}));break;case 'sleep':data=state.sleepRecords.map(x=>({...x}));break;case 'programs':data=state.programs.flatMap(p=>p.sessions.flatMap(ss=>ss.exercises.map(x=>({program:p.name,session:ss.name,weekday:ss.weekday,exercise:exercise(x.exerciseId).name,sets:x.sets,reps:x.reps,restSeconds:x.rest}))));break}jsonBlob(`forge-${kind}-${day()}.csv`,makeCSV(data),'text/csv');toast('CSV exported. These files are read-only exports, not backup restores.');closeModal()}
function csvDialog(){showModal(`<h2>Export data to CSV</h2><p class="modal-intro">Choose a category to download. For full restoration, use the JSON backup instead.</p><div class="grid cols-2">${[['workouts','Workout sets'],['body','Body measurements'],['food','Nutrition log'],['cardio','Cardio sessions'],['sleep','Sleep records'],['programs','Training programs']].map(([k,l])=>action('csv-type','↓ '+l,'btn',`data-type="${k}"`)).join('')}</div><div class="modal-actions">${action('close-modal','Close','btn')}</div>`) }
function kmBetween(a,b){const r=6371,rad=Math.PI/180,dlat=(b.lat-a.lat)*rad,dlon=(b.lon-a.lon)*rad;const h=Math.sin(dlat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dlon/2)**2;return 2*r*Math.asin(Math.min(1,Math.sqrt(h)))}
function stopGPS(){if(gpsWatch!=null&&navigator.geolocation){navigator.geolocation.clearWatch(gpsWatch);gpsWatch=null}}
function startGPS(){if(!state.activeCardio?.gpsEnabled||state.activeCardio.pausedAt)return;if(!navigator.geolocation){toast('GPS unavailable. The timer will continue; enter distance when finishing.','error');return}if(gpsWatch!=null)stopGPS();gpsWatch=navigator.geolocation.watchPosition(pos=>{if(replacing)return;let c=state.activeCardio;if(!c||c.pausedAt)return;if(pos.coords.accuracy>80)return;let x={lat:pos.coords.latitude,lon:pos.coords.longitude,t:pos.timestamp,accuracy:pos.coords.accuracy};if(c.lastPoint){let d=kmBetween(c.lastPoint,x),elapsed=(x.t-c.lastPoint.t)/1000;if(d<.005)return;if(elapsed<=0||d/(elapsed/3600)>50)return;c.distanceKm=round(c.distanceKm+d,4)}c.route.push(x);c.lastPoint=x;save();if(screen==='cardio'&&document.visibilityState==='visible')render()},err=>{stopGPS();toast('GPS unavailable: '+err.message+'. Time tracking continues.','error')},{enableHighAccuracy:true,maximumAge:5000,timeout:18000})}
document.addEventListener('click',btnClick);
document.addEventListener('submit',onSubmit);
document.addEventListener('input',onInput);
document.addEventListener('focusin',event=>{
  const input=event.target;
  if(input.matches?.('.exercise-log input[type=number]'))input.select();
});
document.addEventListener('change',onChange);
$('#import-file').addEventListener('change',handleImport);
// Reject malformed cloud data before any durable replacement. Draft sessions stay local.
function checkIncoming(next){
  validateBackup({app:'FORGE',schemaVersion:1,data:{...next,activeWorkout:null,activeCardio:null}});
}
window.FORGE_HOST={
  ready:null,
  getState:()=>structuredClone(state),
  activePage:()=>screen,
  refresh:refreshSyncPanel,
  durable,checkpoint:()=>checkpoint,
  toast,
  downloadBackup:exportBackup,
  async replaceFromSync(next){
    checkIncoming(next);
    await replaceLocal(structuredClone(next));
    render();
  },
  async applyCloudChanges(changes){
    const next=structuredClone(state);
    window.FORGE_SYNC.applyRecords(next,changes);
    checkIncoming(next);
    await replaceLocal(next);
    if(!modal && (screen==='settings'||(!state.activeWorkout && !state.activeCardio)))render();
  }

};
window.FORGE_HOST.ready=init();
