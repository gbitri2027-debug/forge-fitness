/* Lazy projection. No derived balances are sent to Firestore. */
'use strict';
let rewardCache=null;
function rewardPlan(s){
  const byID=new Map([...EXERCISES,...s.exercises].map(x=>[x.id,x]));
  return RewardCalendar.plan(s,id=>byID.get(id));
}
function rewardProjection(){
  const today=Ascension.dateOf(Date.now());
  progressionDay=today;
  if(rewardCache?.ctx.s===state&&rewardCache.ctx.today===today)return rewardCache;
  const byID=new Map(allExercises().map(x=>[x.id,x]));
  rewardCache=RewardCalendar.project(state,id=>byID.get(id),today);
  return rewardCache;
}
// Freeze period inputs on first local write. Simultaneous offline records resolve by time then ID.
function freezeBrief(s,previous){
  if(!previous?.ctx.activation)return;
  const ctx=previous.ctx,date=ctx.today;
  for(const period of new Set([Rewards.monday(date),date.slice(0,7)+'-01'].map(day=>day<ctx.start?ctx.start:day))){
    if(ctx.facts.some(f=>f.type==='brief'&&f.period===period))continue;
    s.progressionFacts.push(Ascension.fact(uid(),'brief',Date.now(),{period,baseline:RewardCalendar.baseline(ctx,period)}));
  }
}
function savedActivity(completion){
  if(!completion)return null;
  const {id,cardio}=completion;
  if(cardio){
    const c=state.cardioSessions.find(x=>x.id===id);
    return c&&{id,cardio,name:c.type,stats:durationFmt(c.durationSec)+(c.distanceKm?' · '+f(c.distanceKm,2)+' km':'')};
  }
  const done=completion.exercises.filter(x=>x.sets.some(s=>s.complete&&!s.skipped));
  const kg=volume(completion);
  return {id,name:completion.name,stats:[durationFmt(completion.durationSec),countLabel(done.length,'exercise'),countLabel(validSets(completion),'set'),kg?f(kg,0)+' kg volume':''].filter(Boolean).join(' · '),
    records:derivePRs().filter(x=>x.workoutId===id).map(x=>exercise(x.exerciseId).name+' · '+prLabel(x.metric,x.value))};
}
function trackRewards(before,write,completion){
  if(!before||!persistent||!db)return;
  const at=Date.now(),owner=state;
  // Do not block IndexedDB commits or fire events after failed transactions.
  const after=rewardProjection();
  write.then(()=>{
    if(owner!==state||!persistent)return;
    const queue=RewardQuests.changes(before,after,at);
    const removed=before.unlocked.filter(x=>!after.items.find(y=>y.id===x.id)?.unlocked).length+
      before.medals.filter(m=>!after.medals.some(n=>n.id===m.id)).length;
    if(removed)toast('Source correction · '+removed+' collection entries recalculated. Review Rewards.');
    if(queue.length||completion)window.FORGE_REWARDS?.onBatch?.(queue,before,after,savedActivity(completion));
  }).catch(err=>console.warn('Reward presentation skipped',err));
}
const rewardButton=(actionName,id,title,css='btn small')=>action(actionName,title,css,'data-id="'+e(id)+'"');
const rewardValue=v=>Number(v.toFixed(3)).toLocaleString('en-US',{maximumFractionDigits:3});
function currentObjectives(r){
  const d=r.ctx.today;
  return r.objectives.filter(x=>x.start<=d&&x.end>=d||x.status==='Upcoming');
}
function rewardShortcut(){
  const r=rewardProjection(),rows=currentObjectives(r),o=rows.find(x=>x.period==='daily'&&x.status==='Active')||rows.find(x=>x.status==='Active');
  return `<button class="ap-link rw-shortcut" data-action="nav" data-page="rewards"><span>Rewards · ${o?e(o.title):r.unlocked.length+' / 100'}</span><span>${o?o.current+' / '+o.target:'Collection'} ›</span></button>`;
}
function rewardPages(rows,renderer,size=12){
  const last=Math.max(0,Math.ceil(rows.length/size)-1),page=Math.min(last,Math.max(0,view.rewardPage||0));
  return `<div class="rw-list">${rows.slice(page*size,(page+1)*size).map(renderer).join('')||'<p>No matching entries.</p>'}</div>
    ${last?`<div class="row between wrap rw-pages">${page?rewardButton('rw-page',page-1,'Previous'):''}
      <span class="micro">Page ${page+1} of ${last+1}</span>${page<last?rewardButton('rw-page',page+1,'Next'):''}</div>`:''}`;
}
function achievementRow(a){
  const x=Rewards.visible(a);
  return `<button type="button" class="rw-item" data-action="rw-detail" data-id="${RewardDB.definitions.findIndex(d=>d.id===a.id)}">
    ${ForgeArt.award(x,36)}
    <span><b>${e(x.name)}</b><small>${x.rarity} · ${x.category}</small></span>
    <span class="rw-count">${x.unlocked?'Earned':x.secret?'Hidden':rewardValue(x.current)+' / '+x.target}</span></button>`;
}
function achievementDetail(id){
  const r=rewardProjection(),item=r.items[Number(id)];if(!item)return;
  const x=Rewards.visible(item);
  const event=r.xp.history.find(h=>h.id==='achievement/'+item.id);
  showModal(`<div class="row between">${ForgeArt.award(x,86)}${action('close-modal','×','btn small')}</div>
    <h2>${e(x.name)}</h2><p>${x.category} · ${x.rarity}</p><p>${e(x.description)}</p>
    ${x.target?meter(x.unlocked?'Collected':'Progress',x.current,x.target,rewardValue(x.current)+' / '+x.target):''}
    ${x.reward?`<p>${x.reward} XP${event?' · '+event.delta+' competitive XP credited':''}</p>`:''}
    ${x.unlocked?`<p>Unlocked ${x.date}${x.historical?' · Recognized '+x.recognition:''}</p>
    <p class="micro">Permanent through inactivity and demotion. Source corrections can change eligibility.</p>
    <details class="ap-fold"><summary>Evidence</summary><p class="rw-wrap">${x.sources.map(e).join(' · ')||'Calendar review ending '+x.date}</p></details>`:''}`);
}
function rewardMatches(r){
  const query=(view.rewardSearch||'').trim().toLowerCase();
  return r.items.filter(a=>{
    const v=Rewards.visible(a);
    return (!view.rewardCategory||a.category===view.rewardCategory)&&(!view.rewardRarity||a.rarity===view.rewardRarity)&&
      (!view.rewardState||(view.rewardState==='Earned'?a.unlocked:view.rewardState==='Secret'?a.secret:!a.unlocked))&&
      [v.name,v.description,v.category,v.rarity].join(' ').toLowerCase().includes(query);
  });
}
function rewardResults(r){
  const rows=rewardMatches(r);
  return '<p class="micro" aria-live="polite">'+rows.length+' matches</p>'+rewardPages(rows,achievementRow);
}
function collectionView(r){
  const categories=[...new Set(r.items.map(a=>a.category))],rarest=[...r.unlocked].sort((a,b)=>b.tier-a.tier).slice(0,3);
  const counts=(key,values)=>values.map(v=>[v,v+' · '+r.unlocked.filter(a=>a[key]===v).length+'/'+r.items.filter(a=>a[key]===v).length]);
  return `<section class="card">${meter('Permanent collection',r.unlocked.length,100,r.unlocked.length+' / 100 · '+r.unlocked.length+'%')}
    <p>Latest · ${r.unlocked.slice(0,3).map(x=>e(x.name)).join(' · ')||'No achievements yet'}</p>
    <p>Rarest · ${rarest.map(x=>e(x.name)+' ('+x.rarity+')').join(' · ')||'None yet'}</p>
    <div class="rw-filters">
      ${field('rewardSearch','Search',view.rewardSearch||'','search','placeholder="Name or requirement"')}
      ${selectField('rewardCategory','Category',[['','All categories'],...counts('category',categories)],view.rewardCategory)}
      ${selectField('rewardRarity','Rarity',[['','All rarities'],...counts('rarity',RewardDB.rarities)],view.rewardRarity)}
      ${selectField('rewardState','Collection status',[['','All'],'Earned','Locked','Secret'],view.rewardState)}
    </div><div id="reward-results">${rewardResults(r)}</div></section>`;
}
function objectiveRow(x){
  const left=x.target-x.current;
  return `<article class="rw-objective">${x.period==='monthly'&&x.target?ForgeArt.medalArt(x,60):''}<div class="row between wrap"><b>${e(x.title)}</b>
    <span class="micro">${x.target?x.difficulty+' · '+x.reward+' XP':''}</span></div>
    <p>${e(x.description)}</p>
    ${x.target?meter(x.status,x.current,x.target,x.current+' / '+x.target+(left&&x.status==='Active'?' · '+left+' left':'')):''}
    <p class="micro">${x.start===x.end?x.start:x.start+' – '+x.end}${x.completed?' · Earned '+x.completed:''}</p></article>`;
}
function missionsView(r){
  const today=r.ctx.today,rows=currentObjectives(r),next=Rewards.offset(Rewards.monday(today),7);
  const taken=r.ctx.facts.some(f=>f.type==='substitute'&&Rewards.offset(Rewards.monday(f.date),7)===next);
  const section=(period,title)=>`<section class="card"><h3>${title}</h3>
    ${rows.filter(x=>x.period===period).map(objectiveRow).join('')||'<p>No objectives scheduled.</p>'}
    ${period==='weekly'?`<details class="ap-fold"><summary>Next week · ${next}</summary>
    <p>${taken?'Nutrition logging selected for the second slot.':'If the optional focus is unsuitable, replace it with three nutrition log days for 25 XP. This selection is final for next week.'}</p>
    ${taken?'':action('rw-substitute','Use nutrition next week','btn small')}</details>`:''}</section>`;
  return `<p>Rome calendar · ${r.ctx.days.get(today)?.protected?'Protection active. Physical goals can expire without penalty.':'No penalties for missed objectives.'} Rewards are automatic.</p>
    <div class="ap-grid">${section('daily','Today')}${section('weekly','This week')}${section('monthly','Monthly medal')}
    <section class="card"><h3>Your collection</h3><p>${r.unlocked.length} achievements · ${r.medals.length} medals</p>
    ${r.unlocked.slice(0,3).map(achievementRow).join('')}${rewardButton('rw-tab','collection','Browse all achievements')}</section></div>`;
}
function historyView(r){
  const filter=view.historyType||'rewards',old=r.unlocked.filter(x=>x.historical);
  const rows=filter==='medals'?r.medals.slice().reverse():filter==='achievements'?r.unlocked:
    filter==='challenges'?r.objectives.filter(x=>x.completed||x.end<r.ctx.today||x.status==='Protected expiration').reverse():
    r.xp.history.filter(x=>['daily','weekly','monthly','achievement'].includes(x.type)).reverse();
  const names=new Map([...r.items.map(a=>['achievement/'+a.id,a.name]),...r.objectives.map(o=>[o.id,o.title])]);
  const row=x=>filter==='medals'?`<div class="rw-item">${ForgeArt.medalArt(r.objectives.find(o=>'medal/'+o.id===x.id)||x,38)}<span><b>${x.title}</b><small>${x.month} · Earned ${x.date}</small></span></div>`:
    filter==='achievements'?'<div>'+achievementRow(x)+'<small>Unlocked '+x.date+'</small></div>':filter==='challenges'?objectiveRow(x):
    `<div class="rw-line"><b>${e(names.get(x.id))}</b><p>${x.date} · ${label(x.type)} · +${x.raw} lifetime XP · +${x.delta} competitive XP</p></div>`;
  return `<section class="card"><h3>Collection history</h3><p>Since ${r.start} · ${r.medals.length} permanent medals</p>
    <p>Earlier activity · ${old.length} achievements recognized for ${old.reduce((n,x)=>n+x.reward,0)} lifetime XP. No earlier challenges were created.</p>
    <p class="micro">Inactivity never removes awards. Editing or deleting evidence recalculates eligible awards and credited XP.</p>
    ${selectField('historyType','Show',[['rewards','Reward ledger'],['achievements','Unlock history'],['challenges','Challenge history'],['medals','Monthly medals']],filter)}
    ${rewardPages(rows,row)}</section>`;
}
const questList=()=>RewardQuests.quests(rewardProjection());
function questTarget(q){
  if(q.metric==='rank')return Ascension.config.ranks[q.target][0];
  if(q.metric==='hybrid')return Athlete.names.HYB[q.target];
  return rewardValue(q.target)+' '+e(q.unit);
}
function questsView(){
  const list=questList().filter(q=>q.archived===!!view.archived);
  return `<div class="row between wrap">${action('rw-quest','New quest','btn primary')}${action('rw-archive-list',view.archived?'Current quests':'Archive','btn')}</div>
    <p>Personal objectives earn no XP or AP. Dates are optional.</p>${rewardPages(list,q=>`
    <section class="card"><h3>${e(q.name)}</h3><p>${e(q.description)}</p><p>${q.category} · ${q.manual?'Manual entry':'Automatic'} · ${q.status}</p>
    <p>${RewardQuests.metrics[q.metric][0]} ${q.link?e(q.metric==='attribute'?apLabels[q.link]:exercise(q.link).name):''} · Target ${questTarget(q)}</p>
    ${meter('Current',q.current,q.target,rewardValue(q.current)+' / '+q.target)}
    <p class="micro">Started ${q.created} at ${q.starting} ${e(q.unit)}${q.due?' · Target date '+q.due:''}${q.completed?' · Completed '+q.completed:''}</p>
    <div class="row wrap">${q.manual&&!q.archived?rewardButton('rw-manual',q.id,'Log progress'):''}
    ${rewardButton('rw-quest',q.id,'Edit')}${rewardButton('rw-toggle',q.id,q.archived?'Restore':'Archive')}${rewardButton('rw-delete',q.id,'Delete','btn small danger')}</div>
    <details class="ap-fold"><summary>Quest history</summary>
      ${q.history.map(h=>'<p>'+h.date+' · '+label(h.action)+(h.action==='manual'?' · '+h.value:h.spec?' · '+e(h.spec.name)+' / '+h.spec.target:'')+'</p>').join('')}
      ${q.steps.map(h=>'<p>'+h.date+' · '+rewardValue(h.value)+' '+e(q.unit)+'</p>').join('')}</details></section>`) }`;
}
function questFields(metric,q){
  const link=q?.link,target=q?.target||1;
  let html='';
  if(['weight','reps'].includes(metric)&&!q){
    const choices=allExercises().filter(x=>metric==='weight'?x.track==='weight':x.track!=='time');
    html+=selectField('link','Exercise',choices.map(x=>[x.id,x.name]),metric==='weight'?'db-bench':'pullup');
  }
  if(metric==='attribute'&&!q)html+=selectField('link','Attribute',AthleteDB.stats.map(k=>[k,apLabels[k]]),link);
  if(['rank','hybrid'].includes(metric)){
    const ranks=metric==='rank'?Ascension.config.ranks.map(x=>x[0]):Athlete.names.HYB;
    html+=selectField('target','Target title',ranks.slice(1).map((name,i)=>[String(i+1),name]),String(target));
  }else if(metric!=='pullup')html+=field('target','Target · '+(q?.unit||RewardQuests.metrics[metric][1]),target,'number','required min="0.001" step="any"');
  if(metric==='manual'&&!q)html+=field('unit','Unit','units','text','required maxlength="30"');
  if(['workouts','mobility'].includes(metric))html+='<p class="micro">Counts from the creation date, including that day.</p>';
  return html;
}
function questDialog(id){
  const q=questList().find(x=>x.id===id);
  dialog(q?'Edit quest':'New personal quest','Automatically tracked when supported. Manual progress is self-reported.',
    `<input type="hidden" name="id" value="${e(q?.id||'')}">${field('name','Quest name',q?.name||'','text','required maxlength="90"')}
    ${q?'<p>'+RewardQuests.metrics[q.metric][0]+'</p>':selectField('metric','Objective',Object.entries(RewardQuests.metrics).map(([v,[title]])=>[v,title]),'pullup')}
    <div id="quest-fields">${questFields(q?.metric||'pullup',q)}</div>
    ${field('due','Target date (optional)',q?.due||'','date')}${textareaField('description','Description',q?.description||'')}`,'reward-quest');
}
function rewardFact(type,fields){
  const f=Ascension.fact(uid(),type,Date.now(),fields);
  if(!RewardQuests.validate(f))throw Error('Check the target, unit and description.');
  update(s=>s.progressionFacts.push(f),false);closeModal();render();
}
function saveQuest(d){
  const q=questList().find(x=>x.id===d.id),metric=q?.metric||d.metric;
  if(d.id&&!q)throw Error('Quest no longer available.');
  const spec={name:d.name.trim(),description:d.description||'',due:d.due||'',metric,link:q?.link||d.link||'',
    unit:q?.unit||(metric==='manual'?d.unit.trim():RewardQuests.metrics[metric][1]),target:metric==='pullup'?1:Number(d.target),starting:0};
  spec.starting=q?.starting??RewardQuests.initial(rewardProjection(),spec);
  rewardFact('quest',q?{action:'edit',quest:q.id,spec}:{action:'create',spec});
}
function rewardsPage(){
  const r=rewardProjection(),tab=view.rewardTab||'missions';
  return `<div class="rw-page"><div class="eyebrow">Ascension</div><h1>Rewards</h1>
    <div class="rw-tabs" role="group" aria-label="Rewards sections">${[['missions','Missions'],['collection','Collection'],['quests','Quests'],['history','History']].map(([key,title])=>
      action('rw-tab',title,'btn small','data-id="'+key+'" aria-pressed="'+(key===tab)+'"')).join('')}</div>
    ${tab==='collection'?collectionView(r):tab==='quests'?questsView():tab==='history'?historyView(r):missionsView(r)}</div>`;
}
function rewardAction(a,id){
  const q=id&&a.startsWith('rw-')&&['rw-delete','rw-toggle','rw-manual'].includes(a)?questList().find(x=>x.id===id):null;
  switch(a){
    case 'rw-tab':view={rewardTab:id};render();break;
    case 'rw-page':view.rewardPage=Number(id);render();window.scrollTo({top:0});break;
    case 'rw-detail':achievementDetail(id);break;
    case 'rw-substitute':
      if(rewardProjection().ctx.facts.some(f=>f.type==='substitute'&&Rewards.monday(f.date)===Rewards.monday(progressionDay)))break;
      if(confirm('Replace next week’s second slot with nutrition logging? This is final for that week.'))rewardFact('substitute',{});
      break;
    case 'rw-archive-list':view.archived=!view.archived;view.rewardPage=0;render();break;
    case 'rw-quest':questDialog(id);break;
    case 'rw-toggle':if(q)rewardFact('quest',{action:q.archived?'resume':'archive',quest:id});break;
    case 'rw-delete':if(q&&confirm('Remove this quest? Training records remain unchanged.'))rewardFact('quest',{action:'delete',quest:id});break;
    case 'rw-manual':if(q?.manual)dialog('Log progress',q.name,'<input type="hidden" name="id" value="'+e(id)+'">'+field('value','Current total · '+q.unit,q.current,'number','required min="0" step="any"'),'reward-manual');break;
  }
}
function filterRewards(el){
  view[el.name]=el.value;view.rewardPage=0;
  if(el.name==='historyType')render();
  else {const el=$('#reward-results');el.innerHTML=rewardResults(rewardProjection());ForgeMotion.enter(el)}
}
