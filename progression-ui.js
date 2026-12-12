/* Views are projections. Opening a page never writes XP. */
'use strict';
let progressionDay;
function progression(){
  const exercises=new Map(allExercises().map(x=>[x.id,x]));
  progressionDay=Ascension.dateOf(Date.now());
  return Ascension.replay(state,id=>exercises.get(id),progressionDay);
}
const xpNumber=n=>n.toLocaleString('en-US');
const xpMultiplier=r=>(r.boost/100).toFixed(2)+'×';
function xpMeter(r,rank=false){
  const floors=rank?Ascension.config.ranks.map(x=>x[2]):Ascension.levels;
  const i=rank?r.rank:r.level,from=floors[i],to=floors[i+1];
  if(!to)return rank?'':meter('Level 100',1,1,'Maximum');
  const title=rank?Ascension.config.ranks[i+1][0]:'Level '+(i+1);
  return meter(title,r.balance-from,to-from,xpNumber(to-r.balance)+' XP left');
}
function progressionCard(){
  const r=rewardProjection().xp;
  return `<section class="card xp-summary">
    <div>${ForgeArt.svg('rank/'+r.rank,40)}<b>${Ascension.config.ranks[r.rank][0]} · Level ${r.level}</b>
    <div class="micro">${xpNumber(r.balance)} XP · ${xpMultiplier(r)} · ${r.status}</div></div>
    ${action('nav','My rank','btn small','data-page="ascension"')}
    ${xpMeter(r)}${athleteSummary(r)}${rewardShortcut()}</section>`;
}
function xpRows(r){
  const size=20,offset=Math.max(0,Math.min(view.xpOffset||0,Math.max(0,r.history.length-1)));
  const top=r.history.length-offset;
  const rows=r.history.slice(Math.max(0,top-size),top).reverse().map(h=>`
    <details><summary>${h.date} · ${e(label(h.type))} <b>${h.delta>0?'+':''}${h.delta} XP</b></summary>
    <p>${h.raw>0?`Base ${h.raw} + bonus ${h.extra} lifetime XP. ${h.delta<h.raw+h.extra?'Competitive cap applied. ':''}Source ${e(h.id)}`:e(h.id)}
    · Balance ${xpNumber(h.balance)}</p></details>`).join('');
  return `<section class="card"><h3>XP history</h3>${rows||'<p>Your first eligible activity will appear here.</p>'}
    <div class="row between">${offset?action('xp-page','Newer','btn small','data-id="'+(offset-size)+'"'):''}
    ${top>size?action('xp-page','Older','btn small','data-id="'+(offset+size)+'"'):''}</div></section>`;
}
function ascensionPage(){
  const r=rewardProjection().xp,A=Ascension,c=A.config,R=c.ranks,m=r.migration;
  const prev=c.boosts.findLast(([n])=>r.weeks>=n)[0];
  const stat=(name,value)=>`<div><div class="micro">${name}</div><b>${value}</b></div>`;
  const plan=r.days.map(i=>['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]).join(' · ');
  return `<div class="page-header"><div>${ForgeArt.svg('rank/'+r.rank,72)}<div class="eyebrow">Ascension</div><h1>${R[r.rank][0]} · Level ${r.level}</h1></div></div>
  <div class="xp-page">
  <section class="card"><div class="xp-stats">
    ${stat('Competitive XP',xpNumber(r.balance))}${stat('Lifetime XP',xpNumber(r.lifetime))}
    ${stat('Weekly XP',r.earned+' / '+c.weekly)}${stat('Personal best',R[A.rank(r.peak)][0]+' · '+A.level(r.peak))}
    ${stat('Base XP',xpNumber(r.base))}${stat('Bonus XP','+'+xpNumber(r.bonus))}
  </div>${xpMeter(r)}${xpMeter(r,true)}</section>
  <section class="card"><div class="row between"><h3>Consistency</h3><span class="tag orange">${xpMultiplier(r)}</span></div>
    <p>${r.weeks} consistency weeks · ${r.status}</p>
    ${r.next?meter((r.next[1]/100).toFixed(2)+'× at week '+r.next[0],r.weeks-prev,r.next[0]-prev,(r.next[0]-r.weeks)+' left'):'Maximum multiplier'}
    <p>28-day adherence · ${r.ratio===null?'No sessions due':Math.floor(r.ratio)+'%'} · Target ${r.target}%</p>
    <p>Current targets · ${plan||'No active schedule yet'}. Changes start next Monday. Flexible targets are spread across the week.</p>
    <p>${r.idle} unprotected days without training. ${r.low?'Below your rank target for '+r.low+' qualifying days.':''}</p>
  </section>
  <section class="card"><h3>Recovery</h3>
    <p>Protection pauses inactivity and freezes consistency for the week. No XP for starting a break. Dates use Rome time.</p>
    ${r.pauses.map(p=>`<p>${e(p.reason)} · through ${p.end}</p>${action('xp-end','End after today','btn','data-id="'+e(p.id)+'"')}`).join('')}
    ${action('xp-pause',r.pauses.length?'Add another period':'Protect a break','btn primary')}
    ${r.canRest?action('xp-rest','Confirm rest today','btn'):'<p class="micro">Rest credit is available after a training day this week, on an unprotected day off with an active schedule.</p>'}
  </section>
  <section class="card"><h3>Rank history</h3>
    ${r.changes.slice().reverse().map(h=>`<p>${h.date} · ${h.to>h.from?'Promotion':'Demotion'}<br>${R[h.from][0]} → ${R[h.to][0]} · ${xpNumber(h.balance)} XP</p>`).join('')||'<p>No rank changes yet.</p>'}
    <details><summary>All ranks and maintenance targets</summary>${R.map(([name,l,x,t])=>`<p>${name} · L${l} · ${xpNumber(x)} XP · ${t}%</p>`).join('')}</details>
  </section>
  <section class="card"><h3>Historical credit</h3>
    <p>Before ${r.origin} · ${m.count} awards · ${xpNumber(m.xp)} lifetime XP · ${xpNumber(m.competitive)} competitive XP. No earlier streaks or losses. Recovered sync copies share credit with their original.</p>
    <details><summary>How XP works</summary>
    <p>Log two completed working sets of one kind. Loaded exercises need a positive weight. Strength or calisthenics earns 100, power or agility 60, and mobility 30. A mobility session with two working sets each of at least three different movements earns 60 instead. The first qualifying session fills its daily slot. Mixed workouts use one leading kind. Cardio needs 10 minutes for 60. One per category daily. Up to two improved exercise records earn 20 each. Only these rewards get the multiplier.</p>
    <p>Food 10, sleep 5 and confirmed scheduled rest 15 after day close. Confirmed rest pauses the idle clock. Weekly overflow goes to lifetime only. The top rank holds up to ${c.buffer} extra competitive XP. Extra training is optional. Editing or deleting records recalculates totals and peaks.</p>
    <p>Each training day covers one target in that week. Closed weeks at 80% add one week, 60% freeze, 40% lose two, under 40% lose four and zero loses eight. Without a plan consistency freezes.</p>
    <p>After 14 idle days, the first loss is 1% at 21 days, then 2% at 28, 3% weekly through week eight and 5% weekly thereafter. Losses round up. After 28 qualifying days below target and multiple misses, a 1% loss applies if you trained in the last seven days. Idle deductions reset this warning. Only crossing a rank threshold changes rank. Lifetime stays intact.</p>
    </details></section>
  ${xpRows(r)}</div>`;
}
function recoveryDialog(){
  const today=Ascension.dateOf(Date.now());
  dialog('Protect a break','Starts today. Select the last protected day. Only the category and dates are saved.',
    selectField('reason','Reason',Ascension.config.reasons,'Temporary break')+
    field('end','Through',today,'date','required min="'+today+'"'),'xp-protect','Start protection');
}
function recordProgression(type,fields={}){
  const f=Ascension.fact(uid(),type,Date.now(),fields);
  if(type==='rest'&&!progression().canRest)return;
  update(s=>s.progressionFacts.push(f),false);
  closeModal();render();
  if(type==='rest')toast('Rest recorded. Credit applies after today if you do not train.');
}
