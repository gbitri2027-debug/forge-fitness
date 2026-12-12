// Standalone offline gallery of isolated application renderers and synthetic events.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const V=require('../visual.js'),F=require('../motion-results.js'),Q=require('../rewards-quests.js');
const {build}=require('./athlete-sim.cjs'),{activate,project,date,A}=require('./rewards-fixtures.cjs');
const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const sample=activate(build('Balanced',52));
for(const w of sample.workouts)w.name='Hybrid training';
const env=vm.createContext({window:{},document:{addEventListener(){},querySelector(){return {addEventListener(){}}}},
 location:{protocol:'file:'},navigator:{},structuredClone,crypto:require('node:crypto').webcrypto,sample,when:date(363)});
for(const [,file] of source('index.html').matchAll(/<script src="([a-z-]+\.js)\?/g)){
 if(['firebase-config.js','forge-ui.js'].includes(file))continue;
 vm.runInContext(source(file).replace('window.FORGE_HOST.ready=init();',''),env);
}
const ui=vm.runInContext(`
 Object.assign(state,sample);const at=Date.parse(when+'T15:00Z');globalThis.Date=class extends Date{constructor(...v){super(...(v.length?v:[at]))}static now(){return at}};
 const r=rewardProjection();
 state.activeWorkout={restUntil:Date.now()+62000,id:'demo',name:'Upper body',startedAt:when+'T14:43Z',exercises:['db-bench','db-row'].map(k=>sessionToActive(newSessionExercise(k)))};
 Object.assign(state.activeWorkout.exercises[0].sets[0],{weight:16,reps:9,complete:true});
 const panels=[['Today',homePage()],['Workout',liveWorkoutPage()],['Athlete',athletePage()],['Strength',apDetailPage(r.athlete,'STR')],['Collection',collectionView(r)],['Missions',missionsView(r)],['Medals',(view.historyType='medals',historyView(r))]];
 panels
`,env);
const full=activate(build('Balanced',208)),end=project(full,1456);
const samples=[...Q.events(end).values()];
const scenes=[['Rank','rank-up',4],['Attribute','attribute-up',3],['Hybrid','hybrid-up',3],['Ascendant','rank-up',9],['Perfect Hybrid','hybrid-up',5],['Mythic','achievement',4]];
const previews=scenes.map(([name,type,target])=>{
 const event=samples.find(e=>e.type===type&&(e.data.to??e.data.tier)===target);
 const i=A.number(event.date)-A.number(date(0)),a=project(full,i),b=project(full,i-1);
 const lead=Q.events(a).get(event.id),s=F.summary(b,a,Q.changes(b,a,Date.parse(event.date+'T19:00Z')));
 return [name,F.reveal({...s,lead,items:[lead]}),true];
});
const w=sample.workouts.at(-1),i=A.number(w.finishedAt.slice(0,10))-A.number(date(0));
const a=project(sample,i),b=project({...sample,workouts:sample.workouts.slice(0,-1)},i);
const result=F.summary(b,a,Q.changes(b,a,Date.parse(date(i)+'T16:00Z')),vm.runInContext('savedActivity(state.workouts.at(-1))',env));
const groups=[['rank','Overall ranks'],['attribute','Attribute divisions'],['hybrid','Hybrid'],['achievement','Achievements'],['medal','Monthly medals']];
const sheet=groups.map(([category,name])=>'<h2>'+name+'</h2>'+(category==='achievement'?'<p>Design review · Includes the artwork and names of all ten secret achievements.</p>':'')+'<div class="tiles">'+[...V.registry.values()].filter(x=>x.category===category).map(x=>
 '<figure>'+V.svg(x.id.slice(6),category==='rank'?122:80)+'<figcaption>'+x.label+'</figcaption></figure>').join('')+'</div>').join('');
const pages=[['Artwork',sheet],...ui,['Results',F.results(result),true],...previews];
const handle=name=>name.toLowerCase().replaceAll(' ','-');
const menu=pages.map(([name])=>'<a href="#'+handle(name)+'">'+name+'</a>').join('');
const clean=html=>html.replaceAll(' id="fg-title"','').replace(/<(button|input|select|textarea)\b/g,'<$1 disabled').replace(/<img[^>]*>/g,'');
process.stdout.write(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FORGE · ASCENSION</title>
<style>${['styles.css','forge-ui.css','motion.css'].map(source).join('\n')}
body{padding:0;margin:0}main{max-width:1080px;padding:14px;margin:auto}main>section{display:none;scroll-margin-top:180px}main>section:target,main:not(:has(>section:target))>#artwork{display:block}
header.showcase{position:sticky;top:0;z-index:200;background:#10151d;color:#eef3fa;padding:14px 16px}
.showcase>div{max-width:1052px;margin:auto;font-size:13px}.showcase nav{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.showcase a{padding:8px 10px;background:#242d39;border-radius:6px;color:#eef3fa;text-decoration:none}
${pages.map(([n])=>'body:has(#'+handle(n)+':target) a[href="#'+handle(n)+'"]').join(',')}{background:#ff916e;color:#211108}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(114px,1fr));gap:6px}figure{display:grid;align-content:center;justify-items:center;gap:10px;padding:14px 6px;margin:0;background:#171d26;color:#fafafa;border-radius:10px;text-align:center;font-size:13px}
#artwork h2{margin-top:24px}.fg-demo{padding:20px;min-height:60vh;border-radius:14px}main button:disabled{opacity:1}main .workout-sticky{position:static}
@media(max-width:600px){.showcase nav{overflow:auto;flex-wrap:nowrap}.showcase a{flex:none}.tiles{grid-template-columns:repeat(3,1fr)}main>section{scroll-margin-top:128px}}
</style><body><header class="showcase"><div><b>FORGE · ASCENSION</b> &nbsp; Synthetic previews · Read-only controls. Switch tabs to replay motion.<nav>${menu}</nav></div></header>
<main>${pages.map(([name,html,dark])=>'<section id="'+handle(name)+'" class="'+(dark?'fg-demo':'')+'">'+clean(html)+'</section>').join('')}</main></body></html>`);
