const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const M=require('./motion.js');
test('effects are optional and absent hardware is hidden',()=>{
 assert.equal(M.prefs.sound,false);assert.equal(M.prefs.haptics,false);
 assert.doesNotMatch(M.controls(),/Sound effects|Haptic feedback/);
 M.set('haptics',true);assert.equal(M.prefs.haptics,false);
 M.set('reduce',true);assert.ok(M.reduced());M.set('reduce',false);
});
test('OS reduction overrides settings, audio needs an interaction and supports independent mute',()=>{
 const events={};let played=0,created=0;
 const env=vm.createContext({document:{addEventListener(k,f){events[k]=f}},matchMedia:()=>({matches:true}),
 AudioContext:class{constructor(){created++;this.state='running'} createOscillator(){played++;throw Error('stub')} suspend(){return Promise.resolve()}}});
 vm.runInContext(fs.readFileSync('motion.js','utf8'),env);
 const m=env.ForgeMotion;
 m.set('sound',true);m.feedback('set');assert.equal(created,0);
 events.click();m.feedback('set');assert.equal(played,1);assert.ok(m.reduced());
 m.set('sound',false);m.feedback('set');assert.equal(played,1);
});
test('repeated navigation cancels pending animations exactly once',()=>{
 let cancelled=0;
 const el={animate(){return {cancel(){cancelled++}}}};
 for(let i=0;i<80;i++){M.enter(el);M.stop()}
 M.stop();assert.equal(cancelled,80);
});
test('presentation files ship in versioned shell and load after definitions',()=>{
 const shell=fs.readFileSync('sw.js','utf8'),index=fs.readFileSync('index.html','utf8');
 for(const file of ['visual.js','motion.js','motion-results.js','motion.css']){
  assert.ok(shell.includes("'"+file+"'"));
  assert.ok(file.endsWith('.css')?index.includes(file):index.indexOf(file)>index.indexOf('rewards-db.js'));
 }
});
const F=require('./motion-results.js'),Q=require('./rewards-quests.js'),{activate,project,state,session,date}=require('./development/rewards-fixtures.cjs');
function sample(){
 const s=activate(state()),b=project(s,0),w=session(s,0,['db-bench']),a=project(s,0);
 return {s,b,w,a,events:Q.changes(b,a,Date.parse(date(0)+'T13:00Z'))};
}
test('queue filters migration and historical dates and preserves data on interruption',()=>{
 const {s,b,w,a,events}=sample(),q=F.queue(),before=JSON.stringify(s);
 q.add(events,null,a);q.add(events.map(x=>({...x,presentation:'historical'})),b,a);
 assert.equal(q.size,0);
 q.add(events,b,a,w);q.add(events,b,a,w);
 assert.equal(q.size,1);q.clear();q.add(events,b,a,w);assert.equal(q.size,0);
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(project(s,0).xp,a.xp);assert.deepEqual(project(s,0).athlete,a.athlete);
});
test('one activity groups rewards and displays only earned credit with escaped input',()=>{
 const {b,w,a,events}=sample(),q=F.queue();w.name='<img onerror=alert()>';
 q.add(events,b,a,w);const s=q.take();
 assert.equal(s.competitive,s.base+s.bonus+s.extra);
 assert.ok(s.items.length>=3);assert.equal(s.base,100);
 assert.doesNotMatch(F.results(s),/<img/);assert.equal(q.size,0);
 q.add(events,b,a);assert.equal(q.size,0);
});
test('reject unearned high rank and hybrid events and order legitimate milestones',()=>{
 const {b,a}=sample();
 const e=(type,to,tier)=>({type,data:{to,tier,k:'HYB'},date:a.ctx.today,presentation:'queued'});
 const priority=[e('hybrid-up',5),e('rank-up',9),e('rank-up',3),e('achievement',0,4),e('attribute-up',5),e('achievement',0,3),e('medal'),e('daily')];
 for(const ev of priority.slice(0,3))assert.equal(F.eligible(ev,b,a),false);
 assert.deepEqual(priority.slice().reverse().sort((x,y)=>F.weight(y)-F.weight(x)),priority);
});
test('all cinematic templates resolve real milestones from simulated training',()=>{
 const {build}=require('./development/athlete-sim.cjs');
 const a=project(activate(build('Balanced',208)),1456),events=[...Q.events(a).values()];
 const kinds=new Set();
 for(const ev of events.filter(x=>F.weight(x)>=50)){
  const s={after:a,points:[],rows:[],lead:ev,items:[ev]},o=F.info(ev,s);
  kinds.add(o.kind);assert.doesNotMatch(F.reveal(s),/NaN|undefined|<script/);
 }
 for(const kind of ['perfect','hybrid','attribute-up','ascendant','rank-up','tier-3','tier-4','medal'])assert.ok(kinds.has(kind),kind);
});
test('native dialog receives focus, supports skip and Escape, restores its opener and does not replay',()=>{
 const {b,w,a,events}=sample(),tasks=[],handlers={};let focused='',closed=0;
 const el={showModal(){this.open=true},classList:{add(){},toggle(){}},setAttribute(){},addEventListener(k,f){handlers[k]=f},
 querySelector(sel){return {focus(){focused=sel}}},close(){closed++},remove(){}};
 const opener={isConnected:true,focus(){focused='opener'}};
 const document={body:{append(){}},activeElement:opener,querySelector(){return null},createElement(){return el},addEventListener(){}};
 const env=vm.createContext({document,window:{},ForgeArt:require('./visual.js'),Ascension:require('./progression.js'),
 Athlete:require('./athlete.js'),RewardQuests:Q,ForgeMotion:M,setTimeout(fn){tasks.push(fn)},clearTimeout(){},state:{}});
 vm.runInContext(fs.readFileSync('motion-results.js','utf8'),env);
 const send=()=>env.window.FORGE_REWARDS.onBatch(events,b,a,w);
 send();tasks.shift()();assert.equal(el.open,true);assert.equal(focused,'[data-fg]');
 handlers.click({target:{closest:()=>({dataset:{fg:'skip'}})}});assert.match(focused,/go/);
 handlers.cancel({preventDefault(){}});assert.equal(closed,1);assert.equal(focused,'opener');
 tasks.length=0;send();assert.equal(tasks.length,0);
});
test('radar interpolates known values and restores exact endpoints when interrupted',()=>{
 let tick,coords,points='1,2 3,4',cancelled=0;
 const poly={getAttribute:()=>points,setAttribute:(k,v)=>coords=v};
 const radar={isConnected:true,querySelector:()=>poly,querySelectorAll:()=>[]};
 const main={querySelector:()=>radar,querySelectorAll:()=>[]};
 const env=vm.createContext({performance:{now:()=>0},requestAnimationFrame:f=>{tick=f;return 7},cancelAnimationFrame(){cancelled++},
 document:{querySelector:()=>main,addEventListener(){}}});
 vm.runInContext(fs.readFileSync('motion.js','utf8'),env);
 const m=env.ForgeMotion;
 m.refresh('athlete');points='11,12 13,14';m.refresh('athlete');tick(120);
 assert.ok(Number(coords.split(' ')[0])>1&&Number(coords.split(' ')[0])<11);
 m.stop();assert.equal(coords,'11 12 13 14');assert.equal(cancelled,1);
});
