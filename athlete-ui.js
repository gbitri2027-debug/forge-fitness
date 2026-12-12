/* Small editor helpers and renderers using the existing FORGE components. */
'use strict';
const apUnits={total:'Total resistance (kg)',pair:'Per dumbbell · two in use',single:'One dumbbell (kg)',seconds:'Active seconds',bodyweight:'Bodyweight + optional load',assisted:'Assistance (kg)'};
const apLabels={STR:'Strength',END:'Endurance',PWR:'Power',MOB:'Mobility',AGI:'Agility',DIS:'Discipline',HYB:'Hybrid'};
function conventionOptions(track){
  return AthleteDB.conventions(track).map(k=>[k,apUnits[k]]);
}
function attributeEditor(x){
  const p=x?.ap||(x&&AthleteDB.defaultProfile(x)),track=x?.track||'weight';
  const vector=p?.vector||AthleteDB.templates.strength;
  return `<fieldset class="ap-editor"><legend>Attribute scoring</legend>
    <div class="form-grid">${selectField('convention','Measurement',conventionOptions(track),p?.convention)}
    ${selectField('side','Execution',[['bilateral','Bilateral'],['unilateral','Unilateral'],['alternating','Alternating']],p?.side)}</div>
    <p class="micro">Training type suggests a split. The largest share is primary. Other nonzero shares are secondary. Only dedicated power and agility drills can allocate PWR or AGI.</p>
    <div class="ap-vector">${AthleteDB.keys.map((k,i)=>field('ap'+k,k+' %',vector[i],'number','required min="0" max="100" step="1"')).join('')}</div>
    <p data-ap-sum aria-live="polite">${distributionText(vector)}</p>
    <p class="micro">Changes apply to new sessions. Older records keep their original scoring profile.</p></fieldset>`;
}
function distributionText(vector){
  const total=vector.reduce((a,b)=>a+b,0);
  return total===100?'100% · Primary '+apLabels[AthleteDB.keys[vector.indexOf(Math.max(...vector))]]:total+'% · Must total 100%';
}
function previewDistribution(el){
  const form=el.form;
  if(form?.dataset.form!=='exercise-save')return;
  const get=key=>form.elements.namedItem(key);
  if(el.name==='kind'){
    const vector=AthleteDB.templates[el.value];
    AthleteDB.keys.forEach((k,i)=>get('ap'+k).value=vector[i]);
  }
  if(el.name==='track')get('convention').innerHTML=conventionOptions(el.value).map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
  form.querySelector('[data-ap-sum]').textContent=distributionText(AthleteDB.keys.map(k=>Number(get('ap'+k).value)));
}
function classifyCustom(x,d,previous){
  x.ap=AthleteDB.profile(x,AthleteDB.keys.map(k=>Number(d['ap'+k])),d.convention,d.side);
  if(previous){
    // Pre-B workouts have no embedded metadata. Freeze the pre-edit template once.
    x.legacyAP=previous.legacyAP||previous.ap||AthleteDB.defaultProfile(previous)||undefined;
    if(!x.legacyAP)delete x.legacyAP;
  }
}
function freezeProfiles(w){
  for(const item of w.exercises){
    if(item.apProfile)continue;
    const ex=state.exercises.find(x=>x.id===item.exerciseId);
    if(!ex)continue;
    const p=(w.editOriginalId&&ex.legacyAP)||ex.ap||AthleteDB.defaultProfile(ex);
    if(p)item.apProfile=structuredClone(p);
  }
}
function checkProfiles(s){
  for(const x of s.exercises){
    if(x.ap!==undefined&&(!AthleteDB.validProfile(x.ap)||x.ap.kind!==x.kind||x.ap.track!==x.track||x.ap.difficulty!==x.difficulty))
      throw Error('Invalid exercise scoring profile');
    if(x.legacyAP!==undefined&&!AthleteDB.validProfile(x.legacyAP))throw Error('Invalid historical scoring profile');
  }
  for(const w of [...s.workouts,s.activeWorkout].filter(Boolean))for(const x of w.exercises){
    if(x.apProfile!==undefined&&(!AthleteDB.validProfile(x.apProfile)||AthleteDB.table.has(x.exerciseId)))
      throw Error('Invalid workout scoring profile');
    if(x.sets.some(set=>set.warmup!==undefined&&typeof set.warmup!=='boolean'))throw Error('Invalid warmup flag');
  }
}
