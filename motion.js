(function(root){
'use strict';
const defaults={animations:true,major:true,sound:false,haptics:false,reduce:false};
let prefs={...defaults},audio,previous='',radar,frame,finishRadar,old=new Map();
const easing='cubic-bezier(.18,.76,.22,1)',micro=150,ui=280;
const supported=k=>k==='haptics'?typeof root.navigator?.vibrate==='function':k!=='sound'||!!(root.AudioContext||root.webkitAudioContext);
const reduced=()=>!prefs.animations||prefs.reduce||!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||root.navigator?.connection?.saveData===true;
function apply(){
 root.document?.documentElement?.classList.toggle('fg-still',reduced());
 if(reduced())stop();
}
function set(k,v){
 if(!Object.hasOwn(defaults,k)||!supported(k))return;
 prefs[k]=!!v;
 try{root.localStorage.setItem('forge.display.1',JSON.stringify(prefs))}catch{}
 if(k==='sound'&&!v)audio?.suspend?.().catch(()=>{});
 apply();
}
function controls(){
 const labels={animations:'Interface animations',major:'Major celebrations',reduce:'Reduce motion',sound:'Sound effects',haptics:'Haptic feedback'};
 return '<section class="card fg-preferences"><h3>Motion &amp; feedback</h3>'+Object.entries(labels).filter(([k])=>supported(k)).map(([k,title])=>
 '<label>'+title+'<input type="checkbox" data-display="'+k+'" '+(prefs[k]?'checked':'')+'></label>').join('')+
 '<p class="micro">On this device. System reduced motion always takes priority. Turning off celebrations keeps a compact summary.</p></section>';
}
function unlock(){
 if(!prefs.sound||!supported('sound'))return;
 try{audio??=new (root.AudioContext||root.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
const notes={set:[390],workout:[330,495],level:[440,660,880],award:[523,784],rank:[294,440,587,880],major:[196,294,392,587,784,988]};
function feedback(key){
 if(prefs.haptics&&supported('haptics'))try{root.navigator.vibrate(key==='set'?9:[16,35,12])}catch{}
 if(!prefs.sound||audio?.state!=='running')return;
 try{notes[key].forEach((hz,i)=>{
  const t=audio.currentTime+i*.095,d=key==='set'?.075:.38,o=audio.createOscillator(),g=audio.createGain();
  o.frequency.value=hz;o.type=i?'sine':'triangle';
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.045,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(audio.destination);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+d);
 })}catch{}
}
const active=new Set();
function stop(){
 for(const a of active)a.cancel();active.clear();
 if(frame)root.cancelAnimationFrame?.(frame);frame=0;finishRadar?.();finishRadar=null;
}
function play(el,from,to={},duration=ui){
 if(!el?.animate||reduced()||root.document?.hidden)return;
 const a=el.animate([from,to],{duration,easing});
 active.add(a);a.onfinish=a.oncancel=()=>active.delete(a);
 return a;
}
function enter(el){play(el,{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'})}
function tweenRadar(el){
 if(!el)return;
 const poly=el.querySelector('[data-polygon]'),dots=el.querySelectorAll('circle');
 const next=poly.getAttribute('points').split(/[ ,]/).map(Number),start=radar;radar=next;
 if(reduced()||!start||next.join()===start.join()||!root.requestAnimationFrame)return;
 const begin=root.performance.now();
 function step(t){
  if(!el.isConnected||root.document.hidden)return;
  const u=Math.min(1,Math.max(0,(t-begin)/360)),v=1-(1-u)**3;
  const pts=next.map((n,i)=>start[i]+(n-start[i])*v);
  poly.setAttribute('points',pts.join(' '));
  dots.forEach((dot,i)=>{dot.setAttribute('cx',pts[i*2]);dot.setAttribute('cy',pts[i*2+1])});
  if(u<1)frame=root.requestAnimationFrame(step);else finishRadar=null;
 }
 finishRadar=()=>{if(el.isConnected){poly.setAttribute('points',next.join(' '));dots.forEach((dot,i)=>{dot.setAttribute('cx',next[i*2]);dot.setAttribute('cy',next[i*2+1])})}};
 frame=root.requestAnimationFrame(step);
}
function refresh(key){
 const main=root.document?.querySelector('main.main');if(!main)return;
 stop();
 if(previous&&previous!==key)enter(main);
 previous=key;
 tweenRadar(main.querySelector('.ap-radar'));
 const nodes=main.querySelectorAll('.metric,.ap-score,.progress-fill,.bar-well span,.plot polyline,.xp-summary .micro,.meter .row span,.macros b,.ap-link');
 nodes.forEach((el,i)=>{
  const k=key+'|'+i+'|'+el.tagName,prior=old.get(k),bar=el.matches('.progress-fill,.bar-well span'),x=el.matches('.progress-fill');
  const value=bar?parseFloat(x?el.style.width:el.style.height):el.getAttribute('points')||el.textContent;
  old.set(k,value);
  if(prior===undefined||prior===value)return;
  if(bar&&value>0)play(el,{transform:'scale'+(x?'X':'Y')+'('+Math.min(1.3,prior/value)+')'},{transform:'none'},340);
  else play(el,{opacity:.35},{opacity:1});
 });
 if(old.size>600)old.clear();
}
function close(el){
 if(!el||reduced()||!el.animate||el.querySelector('video,canvas,iframe'))return;
 const ghost=el.cloneNode(true);
 ghost.inert=true;ghost.setAttribute('aria-hidden','true');ghost.style.pointerEvents='none';
 ghost.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
 root.document.body.append(ghost);
 const a=play(ghost,{opacity:1},{opacity:0},micro);
 if(a)a.finished.catch(()=>{}).then(()=>ghost.remove());else ghost.remove();
}
const api={prefs,supported,reduced,apply,set,controls,feedback,refresh,close,stop,enter,play};
if(typeof module!=='undefined')module.exports=api;
else{
 root.ForgeMotion=api;
 try{const p=JSON.parse(root.localStorage.getItem('forge.display.1'));for(const k in defaults)if(typeof p?.[k]==='boolean'&&supported(k))prefs[k]=p[k]}catch{}
 apply();
 root.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change',apply);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 document.addEventListener('click',unlock,true);
 document.addEventListener('change',ev=>{
  const k=ev.target.dataset?.display;
  if(k){set(k,ev.target.checked);if(k==='sound'&&prefs.sound){unlock();feedback('set')}}
  if(ev.target.matches('select,input[type=checkbox]'))play(ev.target,{opacity:.5},{opacity:1},micro);
 },true);
 document.addEventListener('toggle',ev=>{if(ev.target.matches('details'))enter(ev.target.open?ev.target:ev.target.querySelector('summary'))},true);
}
})(globalThis);
