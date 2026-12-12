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
function loggedExercise(x){
  const ex=exercise(x.exerciseId),snapshot=x.apProfile||(state.activeWorkout?.editOriginalId&&ex.legacyAP);
  return snapshot?{...ex,...snapshot,ap:snapshot}:ex;
}
function loggedUnit(x,ex){
  const convention=(ex.ap||AthleteDB.defaultProfile(ex))?.convention;
  return !ex.custom&&convention==='pair'&&!x.apUnit?'total':convention;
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
    if(x.apUnit!==undefined&&(x.apUnit!=='pair'||!AthleteDB.table.has(x.exerciseId)))throw Error('Invalid dumbbell convention');
    if(x.apProfile!==undefined&&(!AthleteDB.validProfile(x.apProfile)||AthleteDB.table.has(x.exerciseId)))
      throw Error('Invalid workout scoring profile');
    if(x.sets.some(set=>set.warmup!==undefined&&typeof set.warmup!=='boolean'))throw Error('Invalid warmup flag');
  }
}
function athleteProjection(xp=progression()){
  const byID=new Map(allExercises().map(x=>[x.id,x]));
  return Athlete.replay(state,id=>byID.get(id),progressionDay,xp);
}
const apSigned=n=>(n>0?'+':'')+xpNumber(n);
const apList=values=>AthleteDB.stats.filter(k=>values[k]).map(k=>k+' '+apSigned(values[k])).join(' · ')||'No AP';
function athleteSummary(xp){
  const r=rewardProjection().athlete;
  return `<button class="ap-link" data-action="nav" data-page="athlete"><span>Athlete · ${r.archetype}</span><span>${r.lowest>=40?r.hybrid:'Lowest score '+r.lowest} ›</span></button>`;
}
function athleteRadar(r){
  const point=(i,radius)=>{
    const a=i*Math.PI/3;
    return [160+radius*Math.sin(a),145-radius*Math.cos(a)].map(x=>x.toFixed(2)).join(',');
  };
  const poly=fn=>AthleteDB.stats.map((k,i)=>point(i,fn(k))).join(' ');
  return `<svg viewBox="0 0 320 290" class="ap-radar" role="img" aria-label="Attribute scores out of 100. ${AthleteDB.stats.map(k=>apLabels[k]+' '+r.scores[k]).join(', ')}">
    ${[20,40,60,80,100].map(v=>`<polygon points="${poly(()=>v)}" fill="none" stroke="var(--border)"/>`).join('')}
    ${AthleteDB.stats.map((k,i)=>`<polyline points="160,145 ${point(i,100)}" stroke="var(--border)"/>`).join('')}
    <polygon data-polygon points="${poly(k=>r.scores[k])}" fill="var(--accent)" fill-opacity=".12" stroke="var(--accent)" stroke-width="2"/>
    ${AthleteDB.stats.map((k,i)=>{
      const [x,y]=point(i,129).split(','),[cx,cy]=point(i,r.scores[k]).split(',');
      return `<g class="ap-${k}"><circle cx="${cx}" cy="${cy}" r="4" fill="var(--stat)"/>
        <text x="${x}" y="${+y+4}" text-anchor="middle" fill="var(--stat)" font-size="12" font-weight="700">${k} ${r.scores[k]}</text></g>`;
    }).join('')}</svg>`;
}
function apProgress(r,k){
  const current=r.scores[k],value=r.active[k],division=Athlete.division(k,current);
  const next=Athlete.rules.divisions[division+1];
  function bar(label,from,to){
    return meter(label,value-Athlete.threshold(from),Athlete.threshold(to)-Athlete.threshold(from),xpNumber(Athlete.threshold(to)-value)+' AP left');
  }
  return (current===100?'<p>Maximum score</p>':bar('Score '+(current+1),current,current+1))+
    (next?bar(Athlete.title(k,next)+' · '+next,Athlete.rules.divisions[division],next):'<p>Division VI · Highest rank</p>');
}
function apEvents(r,k){
  const items=r.events.filter(x=>!k||x.k===k).reverse();
  return `<details class="ap-fold"><summary>Rank changes (${items.length})</summary>${items.map(x=>`<p>${x.date} · ${x.k} · ${label(x.kind)}<br>${Athlete.names[x.k][x.from]} → ${Athlete.names[x.k][x.to]}${x.isHistory?' · Historical':''}</p>`).join('')||'<p>No rank changes yet.</p>'}</details>`;
}
function apCard(r,k,link=true){
  return `<section class="card ap-${k}"><div class="row between">${ForgeArt.svg('attribute/'+k+'/'+Athlete.division(k,r.scores[k]),52)}<div style="flex:1"><div class="eyebrow">${k} · ${apLabels[k]}</div>
    <h3>${r.ranks[k]}</h3></div><b class="ap-score">${r.scores[k]}</b></div>
    <p>${r.status[k]} · ${apSigned(r.recent[k])} AP in 7 days</p>
    ${apProgress(r,k)}
    <p>Active ${xpNumber(r.active[k])} · Lifetime ${xpNumber(r.lifetime[k])} AP<br>Peak ${r.peak[k]} · ${r.peakRanks[k]}</p>
    ${link?action('ap-detail','View '+apLabels[k].toLowerCase(),'btn small','data-id="'+k+'"'):''}</section>`;
}
function apHistory(r,k){
  const rows=r.history.filter(h=>(h.earned[k]||h.delta[k])&&(!view.lossOnly||h.delta[k]<0)).reverse();
  const pos=Math.min(view.apOffset||0,Math.floor(Math.max(0,rows.length-1)/20)*20);
  return `<section class="card"><div class="row between wrap"><h3>${view.lossOnly?'Deductions':'AP history'}</h3>
    ${action('ap-loss',view.lossOnly?'All entries':'Deductions','btn small')}</div>
    ${rows.slice(pos,pos+20).map(h=>`<details class="ap-fold"><summary>${h.date} · ${e(h.name)} · ${apSigned(h.delta[k])} AP</summary>
      <p>${e(h.reason)} · Active ${xpNumber(h.active[k])} AP · Lifetime credit ${h.earned[k]} AP<br>${h.source?'Source '+e(h.source):'Calendar review'}${h.isHistory?' · Historical':''}</p></details>`).join('')||'<p>No matching entries.</p>'}
    <div class="row between">${pos?action('ap-page','Newer','btn small','data-id="'+(pos-20)+'"'):''}
    ${rows.length>pos+20?action('ap-page','Older','btn small','data-id="'+(pos+20)+'"'):''}</div></section>`;
}
function apDetailPage(r,k){
  const moves=allExercises().filter(x=>AthleteDB.describe(x)?.vector[AthleteDB.keys.indexOf(k)]>0);
  const cardio=Object.keys(AthleteDB.modes).filter(type=>AthleteDB.cardio(type).vector[AthleteDB.keys.indexOf(k)]>0);
  const recent=r.history.filter(x=>x.earned[k]).slice(-5).reverse();
  return `<div class="ap-page">${action('nav','‹ Athlete profile','btn small','data-page="athlete"')}
    <h1>${apLabels[k]}</h1><div class="ap-grid">${apCard(r,k,false)}
    <section class="card"><h3>Maintenance</h3>
    <p>${k==='DIS'?'One award per closed scheduled week. Three consecutive eligible weeks below 40% start a 1% weekly loss. A protected week freezes this review.':r.idle[k]+' eligible days since meaningful work. Maintenance requires 15 base points in a day or 30 in a week. Protected breaks and confirmed rest pause the clock.'}</p>
    ${action('nav','Manage recovery','btn small','data-page="ascension"')}
    ${apEvents(r,k)}</section>
    <section class="card"><h3>Recent contributions</h3>
    ${recent.map(h=>`<p>${h.date} · ${e(h.name)} · +${h.earned[k]} AP</p>`).join('')||'<p>No contributions yet.</p>'}
    ${k!=='DIS'?`<details class="ap-fold"><summary>Relevant exercises</summary><div class="row wrap">
    ${moves.map(x=>action('exercise-details',e(x.name),'btn small','data-id="'+e(x.id)+'"')).join('')}</div>
    ${cardio.length?'<p>Cardio · '+cardio.join(', ')+'</p>':''}</details>`:'<p>Follow your plan. Extra exercises and heavier loads do not raise this weekly award.</p>'}</section>
    ${apHistory(r,k)}</div></div>`;
}
function athletePage(){
  const {athlete:r,xp}=rewardProjection();
  if(AthleteDB.stats.includes(view.stat))return apDetailPage(r,view.stat);
  const next=Athlete.rules.hybrid.find(x=>x>r.lowest);
  const lowest=AthleteDB.stats.filter(k=>r.scores[k]===r.lowest);
  const deficits=AthleteDB.stats.filter(k=>r.scores[k]<next).map(k=>k+' +'+(next-r.scores[k])).join(' · ');
  return `<div class="ap-page"><div class="eyebrow">Athlete profile</div><h1>${r.archetype}</h1>
    <p>Game indicators based on your logs. Scores and titles do not measure athletic ability or certify professional status.</p>
    <section class="card fg-profile">${ForgeArt.svg('rank/'+xp.rank,76)}
    <div><h2>${Ascension.config.ranks[xp.rank][0]} · Level ${xp.level}</h2>
    <p>${xpNumber(xp.balance)} competitive XP · ${xpNumber(xp.lifetime)} lifetime XP</p>
    <div class="micro">Peak · ${Ascension.config.ranks[Ascension.rank(xp.peak)][0]} · Consistency ${xpMultiplier(xp)}</div></div>
    ${xpMeter(xp,true)}</section>
    <div class="ap-grid"><section class="card">${athleteRadar(r)}</section>
    <section class="card">${r.lowest>=40?ForgeArt.svg('hybrid/'+Athlete.division('HYB',r.lowest),72):''}<div class="eyebrow">Hybrid rank</div><h2>${r.hybrid}</h2><p>Peak · ${r.peakHybrid}</p>
    <p>Lowest · ${lowest.join(', ')} (${r.lowest})</p>
    ${next?meter(Athlete.title('HYB',next),r.lowest,next,r.lowest+' / '+next)+'<p>Every score must reach '+next+'. Remaining score points<br>'+deficits+'</p>':'<p>All six scores are at 100.</p>'}
    ${apEvents(r,'HYB')}</section>
    ${AthleteDB.stats.map(k=>apCard(r,k)).join('')}
    <section class="card"><h3>Development history</h3>
    <p>Credit before ${r.start} · ${apList(r.migration)}. Unmarked historical dumbbell weights count once. No earlier losses or estimated discipline.</p>
    ${apEvents(r)}
    <details class="ap-fold"><summary>Archetype history</summary>${r.archetypes.map(x=>`<p>${x.date} · ${x.next}</p>`).join('')||'<p>Still developing.</p>'}</details></section>
    <section class="card"><h3>Scoring guide</h3>
    <details class="ap-fold"><summary>How AP works</summary>
    <p>AP is separate from XP. Score floors are 2.5 × score², rounded. Active AP stops at 25,000. Lifetime credit continues. Your XP multiplier does not affect AP.</p>
    <p>Working sets count at 100%, 72%, 48%, 25% and 12%. Warm-ups do not count. An exercise needs 3 total reps or 10 seconds. Maintenance needs 6 reps, 30 seconds or 10 minutes of cardio. A prior best can add 5%. Caps apply before tapering, up to 85 per exercise, 120 per cardio mode, 360 per session, 460 per day and 125 per physical attribute daily or 310 weekly.</p>
    <p>At scores 40, 60, 80 and 95, credit slows to 90%, 70%, 43% and 20%. For Discipline, weekly adherence multiplies 245 plus up to 35 for rolling adherence and 30 for consistency over 26 weeks.</p>
    <p>After 14 days without meaningful work, weekly losses start on day 21 at 0.5%, rise to 1% after 30 days and 2% after 60. Only active AP declines. Corrections rebuild the timeline.</p></details>
    <details class="ap-fold"><summary>How titles are chosen</summary><p>After 24 training days, the same candidate must lead for three weekly reviews. Hybrid requires all six at 40+ within 25 points. Marathoner requires leading END at 40+, 20 runs on distinct days and 65% of END credit from running.</p>
    <p>Otherwise the strongest group minimum of at least 30 wins. Titan uses STR/PWR, Spartan STR/END, Fighter PWR/AGI/END with a four-point preference, Phantom AGI/MOB. Developing is the starting title.</p></details></section>
    </div></div>`;
}
function exerciseAP(x){
  const p=AthleteDB.describe(x);
  if(!p)return '';
  const rows=athleteProjection().history.filter(h=>h.exercise===x.id).slice(-3).reverse();
  return `<section class="ap-exercise"><h3>Attribute points</h3>
    <p>Primary · ${apLabels[p.primaryStat]}<br>Secondary · ${p.secondaryStats.map(k=>apLabels[k]).join(', ')||'None'}</p>
    <b>${p.vector.map((n,i)=>n?AthleteDB.keys[i]+' '+n+'%':'').filter(Boolean).join(' · ')}</b>
    <p>${label(p.model)} · ${e(apUnits[p.convention])} · ${p.side}<br>Working sets · ${p.metrics.join(' · ')} · optional effort</p>
    <p>${p.model==='resistance'?'Load and reps can shift up to seven points between STR and END. ':''}Improving a previous best can add 5%. Additional sets earn less.</p>
    ${rows.map(h=>`<p>${h.date} · ${apList(h.earned)}</p>`).join('')||'<p>No credited sets yet.</p>'}</section>`;
}
function completionSummary(id,before){
  const {xp,athlete:after}=rewardProjection();
  const rows=after.history.filter(h=>h.source===id);
  const credit=xp.history.filter(h=>h.id===id||h.id.startsWith(id+' / ')).reduce((sum,h)=>sum+h.delta,0);
  view.apReceipt={id,credit,rows};
  if(before)durable().then(()=>Athlete.emitLocal(before,after,id,event=>window.FORGE_ATHLETE?.onRankChange?.(event))).catch(()=>{});
}
function apReceipt(){
  const receipt=view.apReceipt;
  if(!receipt||![...state.workouts,...state.cardioSessions].some(x=>x.id===receipt.id))return '';
  const {credit,rows}=receipt;
  return `<section class="card ap-receipt" role="status"><div class="row between"><b>Session credit · ${apSigned(credit)} XP</b>${action('ap-dismiss','×','btn small')}</div>
    ${rows.map(h=>`<p>${e(h.name)} · ${apList(h.earned)}</p>`).join('')||'<p>No eligible AP, or a limit was reached.</p>'}
    ${action('nav','Athlete profile','btn small','data-page="athlete"')}</section>`;
}
