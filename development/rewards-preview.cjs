// Offline snapshot from the same UI renderers. Only synthetic activities are included.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {build}=require('./athlete-sim.cjs');
const {activate,entry,date}=require('./rewards-fixtures.cjs');
const {logs}=require('./fixtures.cjs');
const sample=activate(build('Balanced',52),['resistance','mobility','agility','power']);
for(let i=0;i<350;i++)if(i%7<4)logs(sample,i);
for(const [id,name,metric,target,unit,link] of [
  ['a','On the move','mobility',24,'days',''],['b','First pull-up','pullup',1,'reps',''],
  ['c','Stronger foundations','attribute',70,'points','STR']]){
  sample.progressionFacts.push(entry('quest',319,{action:'create',spec:{name,metric,target,description:'',unit,link,starting:0,due:date(420)}},id));
}
const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const env=vm.createContext({window:{},document:{addEventListener(){},querySelector(){return {addEventListener(){}}}},
  location:{protocol:'file:'},navigator:{},structuredClone,crypto:require('node:crypto').webcrypto,sample,when:date(353)});
for(const [,file] of source('index.html').matchAll(/<script src="([a-z-]+\.js)\?/g)){
  if(['firebase-config.js','forge-ui.js'].includes(file))continue;
  vm.runInContext(source(file).replace('window.FORGE_HOST.ready=init();',''),env);
}
const preview=vm.runInContext(`
  Object.assign(state,sample);Date.now=()=>Date.parse(when+'T15:00Z');
  const r=rewardProjection();
  const panels=[['missions','Missions',missionsView(r)],['collection','Collection',collectionView(r)],['quests','Quests',questsView()],['history','Medals',(view.historyType='medals',historyView(r))]];
  panels.map(([id,title,html])=>'<section id="'+id+'"><div class="eyebrow">Ascension</div><h1>Rewards</h1><nav class="rw-tabs">'+
    panels.map(([key,name])=>'<a href="#'+key+'" class="btn small" aria-pressed="'+(key===id)+'">'+name+'</a>').join('')+
    '</nav>'+html+'</section>').join('')
`,env).replace(/<button[^>]*class="rw-item"[^>]*>([\s\S]*?)<\/button>/g,'<div class="rw-item">$1</div>')
  .replace(/<button[^>]*>[\s\S]*?<\/button>/g,'').replace(/<(input|select) /g,'<$1 disabled ');
process.stdout.write(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FORGE · Rewards preview</title>
<style>${source('styles.css')}\n${source('forge-ui.css')}
main{max-width:980px;margin:auto;padding:clamp(12px,4vw,36px)}main>section{display:none}main>section:target,main:not(:has(>section:target))>#missions{display:block}
header{margin-bottom:24px;color:var(--muted);font-size:14px}a{text-decoration:none}.rw-tabs{margin-top:20px}</style>
<main><header>FORGE · ASCENSION / Stage C · Synthetic week 51<br>Explore four tabs. This read-only snapshot shows the first page of each list.</header>${preview}</main></html>`);
