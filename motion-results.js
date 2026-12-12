/* The renderer only reads committed Stage C projections. */
(function(root){
'use strict';
const node=typeof module!=='undefined',V=node?require('./visual.js'):root.ForgeArt,
 A=node?require('./progression.js'):root.Ascension,B=node?require('./athlete.js'):root.Athlete,
 Q=node?require('./rewards-quests.js'):root.RewardQuests,M=node?require('./motion.js'):root.ForgeMotion;
const labels={STR:'Strength',END:'Endurance',AGI:'Agility',MOB:'Mobility',PWR:'Power',DIS:'Discipline'};
const esc=s=>String(s??'').replace(/[<>&"']/g,x=>'&#'+x.charCodeAt(0)+';');
const num=n=>n.toLocaleString('en-US'),signed=n=>(n>0?'+':'')+num(n);
const ranks=A.config.ranks.map(x=>x[0]);
function weight({type,data:d}){
 if(type==='hybrid-up')return d.to===5?120:d.to>=3?96:62;
 if(type==='rank-up')return d.to===9?119:100;
 if(type==='attribute-up')return d.to>=4?82:60;
 if(type==='achievement')return [22,30,51,75,90][d.tier];
 return {medal:70,'level-up':53,weekly:47,quest:39,daily:20,monthly:46}[type]||0;
}
function eligible(event,before,after){
 const {type,data:d,date,presentation}=event;
 if(!before||presentation!=='queued'||date!==after.ctx.today||d.isHistory||d.historical)return false;
 if(type==='rank-up'||type==='level-up'){
  const k=type==='rank-up'?'rank':'level';
  return d.to>before.xp[k]&&after.xp[k]>=d.to;
 }
 if(type==='attribute-up'||type==='hybrid-up'){
  const idx=r=>B.division(d.k,d.k==='HYB'?r.athlete.lowest:r.athlete.scores[d.k]);
  return d.to>idx(before)&&idx(after)>=d.to;
 }
 return true;
}
function summary(before,after,events,activity){
 const xp=after.xp,ap=after.athlete;
 const rows=events.filter(x=>x.type==='xp-earned').map(x=>x.data);
 const source=rows.filter(h=>h.id===activity?.id||h.id.startsWith(activity?.id+' / '));
 const base=source.reduce((n,h)=>n+h.raw,0),bonus=source.reduce((n,h)=>n+h.extra,0);
 const lifetime=xp.lifetime-before.xp.lifetime;
 const awards=events.filter(x=>weight(x)&&!(x.type==='monthly'&&events.some(y=>y.type==='medal'&&y.data.id==='medal/'+x.data.id)));
 const items=awards.sort((a,b)=>weight(b)-weight(a));
 const points=Object.keys(labels).map(k=>({k,earned:ap.lifetime[k]-before.athlete.lifetime[k],score:ap.scores[k],from:before.athlete.scores[k]})).filter(x=>x.earned>0);
 return {items,points,base,bonus,boost:before.xp.boost,extra:lifetime-base-bonus,lifetime,competitive:xp.balance-before.xp.balance,
  activity,after,rows,lead:items[0]};
}
function title(ev){
 const d=ev.data;
 switch(ev.type){
  case 'rank-up':return ranks[d.to];
  case 'attribute-up':case 'hybrid-up':return B.names[d.k][d.to];
  case 'level-up':return 'Level '+d.to;
  default:return d.title||d.name;
 }
}
function info(ev,s){
 const d=ev.data,r=s.after,ap=r.athlete;
 const o={name:title(ev),kind:ev.type,caption:'',detail:'',old:'',art:'',duration:1.6,sound:'award',color:'#ff916e'};
 const art=(key)=>{o.art=V.svg(key,252);o.color=V.registry.get('forge/'+key)?.color||o.color};
 if(ev.type==='rank-up'){
  o.old=V.svg('rank/'+d.from,210);art('rank/'+d.to);o.caption=ranks[d.from]+' → Rank promotion';
  o.duration=d.to===9?4.7:3.4;o.sound=d.to===9?'major':'rank';if(d.to===9)o.kind='ascendant';
  o.detail='Level '+r.xp.level+' · '+num(r.xp.balance)+' competitive XP · '+num(r.xp.lifetime)+' lifetime XP';
 }else if(d.k==='HYB'){
  if(d.from)o.old=V.svg('hybrid/'+d.from,210);
  art('hybrid/'+d.to);o.caption=B.names.HYB[d.from]+' → Hybrid promotion';
  o.kind=d.to===5?'perfect':'hybrid';o.duration=d.to===5?4.8:3;o.sound=d.to===5?'major':'rank';
  const low=Object.keys(labels).filter(k=>ap.scores[k]===ap.lowest);
  o.detail=Object.entries(labels).map(([k])=>k+' '+ap.scores[k]).join(' · ')+' · Lowest '+low.join('/')+' '+ap.lowest;
 }else if(ev.type==='attribute-up'){
  o.old=V.svg('attribute/'+d.k+'/'+d.from,190);art('attribute/'+d.k+'/'+d.to);
  o.caption=labels[d.k]+' · '+B.names[d.k][d.from];o.duration=d.to>=4?2.9:2.3;o.sound='level';
  const gain=s.points.find(x=>x.k===d.k);
  o.detail=labels[d.k]+' '+ap.scores[d.k]+(gain?' · '+signed(gain.earned)+' AP':'');
 }else if(ev.type==='achievement'){
  art('achievement/'+d.id);o.kind='tier-'+d.tier;o.caption=(d.secret?'Secret discovered · ':'')+d.rarity+' achievement';
  if(d.secret)o.old=V.svg('system/hidden',174);
  o.duration=[.8,1.2,2,3.2,4.6][d.tier];o.sound=d.tier===4?'major':'award';
  const row=s.rows.find(h=>h.id==='achievement/'+d.id);
  o.detail=d.description+(row?' · '+signed(row.delta)+' competitive XP':'');
 }else if(ev.type==='medal'){
  const obj=r.objectives.find(x=>'medal/'+x.id===d.id);
  o.art=V.medalArt(obj||d,224);o.caption='Monthly medal · '+d.month;o.duration=2.7;
  o.detail=obj?obj.description:'';
 }else if(ev.type==='level-up'){
  art('rank/'+r.xp.rank);o.caption='Level advanced';o.detail=num(r.xp.balance)+' competitive XP';o.sound='level';
 }else{
  o.caption={daily:'Daily mission',weekly:'Weekly challenge',monthly:'Monthly challenge',quest:'Personal quest'}[ev.type]+' complete';
  o.detail=d.description||'';o.art=V.svg('system/default',96);
 }
 return o;
}
function list(s,skip=0){
 return s.items.slice(skip).map(ev=>{
  const o=info(ev,s);
  return `<div class="fg-row"><span class="fg-mini">${o.art}</span><div><small>${esc(o.caption)}</small><b>${esc(o.name)}</b></div></div>`;
 }).join('');
}
function results(s){
 const a=s.activity;
 return `<div class="fg-result"><div class="eyebrow">Saved · ${a.cardio?'Cardio':'Workout'} complete</div>
 <h1 id="fg-title">${esc(a.name)}</h1><p>${esc(a.stats)}</p>
 <div class="fg-total"><strong>${signed(s.competitive)}</strong> competitive XP</div>
 <div class="fg-break"><span>Base XP <b>${s.base}</b></span><span>Consistency ${(s.boost/100).toFixed(2)}× <b>${signed(s.bonus)}</b></span>
 ${s.extra?'<span>Additional rewards <b>'+signed(s.extra)+'</b></span>':''}
 ${s.lifetime!==s.competitive?'<span>Lifetime XP <b>'+signed(s.lifetime)+'</b></span>':''}</div>
 <div class="fg-points">${s.points.map(p=>`<div style="--metal:${V.colors[p.k]}"><b>${labels[p.k]} · ${signed(p.earned)} AP</b>
 <small>Score ${p.from} → ${p.score}</small><div><i style="width:${p.score}%"></i></div></div>`).join('')}</div>
 <div class="fg-wins">${a.records?.length?'<h3>Personal records</h3>'+a.records.map(x=>'<p>'+esc(x)+'</p>').join(''):''}
 ${list(s)}</div></div>`;
}
function reveal(s){
 const o=info(s.lead,s),n=['perfect','hybrid'].includes(o.kind)?6:o.kind==='ascendant'?8:o.kind==='tier-4'?5:4;
 const pieces=Array.from({length:n},(_,i)=>{
  const angle=i*360/n;
  const xy=a=>[50+90*Math.cos(a*Math.PI/180),50+90*Math.sin(a*Math.PI/180)].map(v=>v.toFixed(2)+'%').join(' ');
  return `<i aria-hidden="true" style="--angle:${angle+180/n}deg;clip-path:polygon(50% 50%,${xy(angle-.5)},${xy(angle+360/n+.5)})">${o.art}</i>`;
 }).join('');
 return `<div class="fg-scene fg-${o.kind} ${o.old?'fg-has-old':''}" style="--metal:${o.color};--run:${o.duration}s">
 <div class="fg-orbit"><div class="fg-old">${o.old}</div><div class="fg-impact"></div>
 <div class="fg-pieces">${pieces}</div><div class="fg-final">${o.art}</div></div>
 <div class="fg-titles"><div class="eyebrow">${esc(o.caption)}</div><h1 id="fg-title">${esc(o.name)}</h1>
 <p>${esc(o.detail)}</p></div>${!s.activity?list(s,1):''}</div>`;
}
function queue(){
 const seen=new Set(),pending=[];
 return {add(batch,before,after,activity){
  if(!before)return;
  const events=batch.filter(x=>eligible(x,before,after)&&!seen.has(x.id));
  const key=activity&&'result/'+activity.id;
  if(key&&seen.has(key))return;
  if(!activity&&!events.length)return;
  for(const x of events)seen.add(x.id);
  if(key)seen.add(key);
  while(seen.size>1024)seen.delete(seen.values().next().value);
  const s=summary(before,after,events,activity);
  if(activity||s.items.length||s.competitive>0||s.points.length)pending.push(s);
 },take:()=>pending.shift(),clear:()=>{pending.length=0},get size(){return pending.length}};
}
const api={weight,eligible,summary,info,results,reveal,queue,list};
if(node)module.exports=api;else root.ForgeResults=api;
})(globalThis);

/* Native modal focus scope, no changes to the application's modal stack. */
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 (function(){
 const pending=ForgeResults.queue();
 let current,dialog,notice,previous,timer,wake,advance;
 function flush(){
  clearTimeout(advance);clearTimeout(timer);clearTimeout(wake);notice?.remove();notice=null;
  dialog?.close();dialog?.remove();dialog=null;current=null;
  if(previous?.isConnected)previous.focus({preventScroll:true});
  previous=null;
  if(pending.size)wake=setTimeout(pump,120);
 }
 function skip(){
  dialog?.classList.add('fg-skip');
  const btn=dialog?.querySelector('[data-fg="skip"]');
  if(btn){dialog.querySelector('[data-fg="go"]').focus({preventScroll:true});btn.hidden=true}
 }
 function open(summary,review=false){
  clearTimeout(advance);clearTimeout(timer);
  const s=current,major=ForgeMotion.prefs.major&&s.lead&&ForgeResults.weight(s.lead)>=50;
  if(!dialog){
   previous=document.activeElement;
   dialog=document.createElement('dialog');dialog.className='fg-dialog';
   dialog.setAttribute('aria-labelledby','fg-title');
   dialog.addEventListener('cancel',e=>{e.preventDefault();flush()});
   dialog.addEventListener('click',ev=>{
    const action=ev.target.closest('[data-fg]')?.dataset.fg;
    if(action==='skip')skip();
    if(action==='next'||action==='review'){try{open(action==='review',action==='review')}catch(err){console.warn('Reveal skipped',err);flush()}}
    if(action==='go')flush();
   });
   const pause=()=>clearTimeout(advance);
   for(const name of ['wheel','touchstart','keydown','pointerdown'])dialog.addEventListener(name,pause,{passive:true});
   document.body.append(dialog);
  }
  const motion=!review&&!ForgeMotion.reduced()&&ForgeMotion.prefs.major;
  dialog.classList.toggle('fg-skip',!motion);
  const next=summary&&major&&!review;
  const content=summary?ForgeResults.results(s):ForgeResults.reveal(s);
  dialog.innerHTML=`<div class="fg-body">${content}</div><footer>
   ${motion?'<button class="btn" data-fg="skip">Skip animation</button>':''}
   ${next?'<button class="btn primary" data-fg="next">Reveal reward</button>':''}
   ${!summary&&s.activity?'<button class="btn" data-fg="review">Results</button>':''}
   <button class="btn ${next?'':'primary'}" data-fg="go">${next?'Done':'Continue'}</button></footer>`;
  if(!dialog.open)dialog.showModal();
  dialog.querySelector('[data-fg]').focus({preventScroll:true});
  const detail=summary?null:ForgeResults.info(s.lead,s);
  if(!review)ForgeMotion.feedback(summary?'workout':detail.sound);
  if(next&&motion){
   dialog.querySelector('.fg-body')?.addEventListener('scroll',()=>clearTimeout(advance),{once:true});
   advance=setTimeout(()=>{
    if(!dialog||document.hidden||ForgeMotion.reduced())return;
    try{open(false)}catch(err){console.warn('Reveal skipped',err);flush()}
   },5200);
  }
  if(motion)timer=setTimeout(()=>{
   const btn=dialog?.querySelector('[data-fg="skip"]');
   if(btn&&btn!==document.activeElement)btn.hidden=true;
   else if(btn)skip();
  },summary?1450:detail.duration*1000);
 }
 function compact(){
  const s=current,o=s.lead&&ForgeResults.info(s.lead,s);
  notice=document.createElement('div');notice.className='fg-notice '+(o?'fg-'+o.kind:'');
  notice.setAttribute('role','status');
  const gains=[s.competitive>0&&!o?.detail.includes('competitive XP')?signedXP(s.competitive):'',...s.points.map(x=>x.k+' +'+x.earned+' AP')].filter(Boolean).join(' · ');
  const name=document.createElement('b'),text=document.createElement('small'),close=document.createElement('button');
  name.textContent=o?o.name:'Progress saved';
  text.textContent=[o?.caption,o?.detail,gains,s.items.length>1?'+'+(s.items.length-1)+' more in Rewards':''].filter(Boolean).join(' · ');
  if(o)notice.innerHTML='<span class="fg-mini">'+(o.old&&o.kind.startsWith('tier-')?'<span class="fg-mask">'+o.old+'</span>':'')+o.art+'</span>';
  const content=document.createElement('div');content.append(name,text);
  close.textContent='×';close.setAttribute('aria-label','Dismiss reward');close.onclick=flush;
  notice.append(content,close);document.body.append(notice);
  ForgeMotion.feedback(o?.sound||'set');ForgeMotion.enter(notice);
  timer=setTimeout(flush,o?4900:2400);
 }
 function signedXP(x){return '+'+x+' XP'}
 function pump(){
  clearTimeout(wake);
  if(current||!pending.size||document.hidden)return;
  if(document.querySelector('.modal-overlay')||document.activeElement?.matches?.('input,textarea,select,[contenteditable=true]')){
   wake=setTimeout(pump,500);return;
  }
  current=pending.take();
  try{
   if(document.createElement('dialog').showModal&&(current.activity||
     ForgeMotion.prefs.major&&current.lead&&ForgeResults.weight(current.lead)>=50&&!state.activeWorkout&&!state.activeCardio))
    open(!!current.activity);
   else compact();
  }catch(err){console.warn('Saved reward view unavailable',err);flush()}
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearTimeout(advance);clearTimeout(wake);if(dialog)skip();if(notice)flush()}
  else pump();
 });
 window.FORGE_REWARDS={onBatch(batch,before,after,activity){
  pending.add(batch,before,after,activity);
  if(!current&&pending.size){clearTimeout(wake);wake=setTimeout(pump,100)}
 },reset(){pending.clear();flush()}};
 })();
}
