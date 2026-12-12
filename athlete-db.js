/* Linked definitions. Physical vectors follow STR END PWR MOB AGI. */
(function(root){
'use strict';
const version=1,keys=['STR','END','PWR','MOB','AGI'],stats=[...keys,'DIS'];
const drills=[
 ['explosive-pushup','Explosive Push-Up','Chest','Triceps','Bodyweight','power','bodyweight','Controlled landing','Advanced'],
 ['box-jump','Box Jump','Quads','Glutes','Box','power','bodyweight','Record completed jumps','Intermediate'],
 ['rope','Jump Rope','Calves','Shoulders','Jump Rope','agility','time','Record active seconds','Beginner'],
 ['ladder','Agility Ladder','Calves','Quads','Agility Ladder','agility','time','Record drill time','Beginner'],
 ['shadow','Shadow Boxing','Shoulders','Core','Bodyweight','agility','time','Record active rounds','Beginner'],
 ['shuffle','Lateral Shuffle','Quads','Calves','Bodyweight','agility','time','Record side-to-side drill time','Beginner'],
 ['squat-jump','Squat Jump','Quads','Glutes','Bodyweight','power','bodyweight','Count completed jumps','Intermediate'],
 ['db-squat','Dumbbell Squat','Quads','Glutes','Dumbbells','strength','weight','Log one dumbbell in each hand','Beginner']
];
const table=new Map();
function group(ids,vector){
  for(const id of ids.split(' ')){
    if(table.has(id))throw Error('Repeated AP mapping '+id);
    table.set(id,vector);
  }
}
group('barbell-bench db-bench incline-db bb-row lat-pull db-row cable-row ohp db-ohp legpress',[85,15,0,0,0]);
group('bb-curl db-curl hammer cable-fly tricep-push overhead-tri legcurl db-calf',[75,25,0,0,0]);
group('lateral facepull',[65,25,0,10,0]);
group('pushup inverted-row pike',[65,30,0,5,0]);
group('dip pullup chinup assisted-pullup negative-pull',[80,20,0,0,0]);
group('squat goblet db-squat rdl db-rdl',[75,15,0,10,0]);
group('lunge split-squat',[70,20,0,10,0]);
group('bw-squat glute-bridge calf',[50,40,0,10,0]);
group('plank hollow dead-bug hanging-knee',[45,45,0,10,0]);
group('wall-handstand',[50,30,0,20,0]);
group('hip-flexor deep-squat t-spine hamstring-stretch shoulder-pass cat-cow ankle',[0,0,0,100,0]);
group('explosive-pushup',[30,10,55,0,5]);
group('box-jump squat-jump',[15,10,60,0,15]);
group('rope',[0,55,10,0,35]);
group('ladder',[0,20,10,0,70]);
group('shadow',[0,40,15,10,35]);
group('shuffle',[0,20,0,5,75]);
const templates={strength:[85,15,0,0,0],calisthenics:[65,30,0,5,0],mobility:[0,0,0,100,0],
  power:[20,15,55,0,10],agility:[0,25,0,5,70]};
const modes={Running:[1,12,5],Walking:[.65,6,0],Cycling:[.9,30,0],Hiking:[.8,6,5],Swimming:[1,4,0],Rowing:[.95,15,0],Other:[.7,0,0]};
const weights=[1,.72,.48,.25,.12];
const valid=v=>Array.isArray(v)&&v.length===5&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=100)&&v.reduce((a,b)=>a+b,0)===100;
const tracks=['weight','bodyweight','assisted','time'];
function allowed(kind,track,v){
  return Object.hasOwn(templates,kind)&&tracks.includes(track)&&valid(v)&&
    (!v[2]||kind==='power'||kind==='agility')&&(!v[4]||kind==='agility'||kind==='power');
}
function conventions(track){
  return track==='weight'?['total','pair','single']:track==='time'?['seconds']:track==='assisted'?['assisted']:['bodyweight'];
}
function profile(x,vector,convention,side){
  if(!allowed(x.kind,x.track,vector)||!conventions(x.track).includes(convention)||!['bilateral','unilateral','alternating'].includes(side))
    throw Error('Check measurement, category and percentages. Use whole percentages totaling 100. Power and agility require a dedicated category.');
  return {version,kind:x.kind,track:x.track,vector:[...vector],convention,side,difficulty:['Beginner','Intermediate','Advanced'].includes(x.difficulty)?x.difficulty:'Beginner'};
}
function validProfile(p){
  return !!p&&p.version===version&&allowed(p.kind,p.track,p.vector)&&conventions(p.track).includes(p.convention)&&
    ['bilateral','unilateral','alternating'].includes(p.side)&&['Beginner','Intermediate','Advanced'].includes(p.difficulty);
}
function defaultProfile(x){
  const built=!x.custom&&table.has(x.id);
  const vector=built?table.get(x.id):templates[x.kind];
  if(!vector||!allowed(x.kind,x.track,vector))return null;
  let unit=conventions(x.track)[0],side='bilateral';
  if(built){
    if(x.equipment==='Dumbbells')unit=['goblet','overhead-tri','db-row'].includes(x.id)?'single':'pair';
    if(['db-row','split-squat','hip-flexor','hamstring-stretch','ankle','t-spine'].includes(x.id))side='unilateral';
    if(['lunge','dead-bug','hammer','db-curl','shuffle','shadow','ladder'].includes(x.id))side='alternating';
  }
  return profile(x,vector,unit,side);
}
function describe(x,p=x?.ap||defaultProfile(x)){
  if(!validProfile(p))return null;
  const order=keys.filter((k,i)=>p.vector[i]).sort((a,b)=>p.vector[keys.indexOf(b)]-p.vector[keys.indexOf(a)]);
  const model=['power','agility','mobility'].includes(p.kind)?p.kind:p.track==='weight'?'resistance':'bodyweight';
  const metrics={weight:['kg','reps'],time:['seconds'],assisted:['assistance kg','reps'],bodyweight:['reps','optional extra kg']}[p.track];
  return {...x,...p,model,metrics,primaryStat:order[0],secondaryStats:order.slice(1),weights,
    compare:'Prior-day best for matching profile',validation:'Completed working sets with positive metrics'};
}
function cardio(type){
  const name=Object.hasOwn(modes,type)?type:'Other',[factor,speed,agi]=modes[name];
  return {id:'cardio-'+name,name,version,model:'cardio',kind:'cardio',factor,speed,vector:[0,100-agi,0,0,agi],
    primaryStat:'END',secondaryStats:agi?['AGI']:[],metrics:['seconds','optional km','derived pace'],convention:'seconds',
    side:'alternating',compare:'Same modality, prior day',validation:'At least 300 seconds',limit:45};
}
const api={version,keys,stats,drills,table,templates,modes,weights,valid,profile,validProfile,defaultProfile,describe,cardio,conventions};
if(typeof module!=='undefined')module.exports=api;else root.AthleteDB=api;
})(globalThis);
