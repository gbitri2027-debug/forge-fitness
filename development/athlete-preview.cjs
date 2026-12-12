// Static, synthetic preview. No browser storage, user data or Firebase.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {build}=require('./athlete-sim.cjs');
const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const env=vm.createContext({window:{},document:{addEventListener(){},querySelector(){return {addEventListener(){}}}},
  location:{protocol:'file:'},navigator:{},structuredClone,crypto:require('node:crypto').webcrypto,
  sample:build('Balanced',52)});
for(const f of ['progression.js','athlete-db.js','athlete.js','athlete-ui.js','rewards-db.js','rewards.js','rewards-calendar.js','rewards-quests.js','visual.js','motion.js','motion-results.js','rewards-ui.js','progression-ui.js','nutrition-core.js','nutrition-ui.js','app.js'])
  vm.runInContext(source(f).replace('window.FORGE_HOST.ready=init();',''),env);
const html=vm.runInContext(`
  Object.assign(state,sample);
  Date.now=()=>Date.parse('2027-01-03T18:00Z');
  const overview=athletePage();
  const details=AthleteDB.stats.map(k=>{
    view={stat:k};
    return '<section id="'+k+'">'+athletePage().replace(/<button[^>]*>‹ Athlete profile<\\/button>/,'<a class="btn small" href="#profile">‹ Athlete profile</a>')+'</section>';
  }).join('');
  '<section id="profile">'+overview+'</section>'+details
`,env);
const preview=html.replace(/<button[^>]*data-action="ap-detail" data-id="(\w+)"[^>]*>([^<]+)<\/button>/g,'<a class="btn small" href="#$1">$2</a>')
  .replace(/<button[^>]*>([^<]*)<\/button>/g,'<span class="micro">$1</span>');
process.stdout.write(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>FORGE · Athlete profile preview</title>
<style>${source('styles.css')}\n${source('forge-ui.css')}
main{max-width:980px;margin:auto;padding:clamp(12px,4vw,36px)}main>section{display:none}main>section:target,main:not(:has(>section:target))>#profile{display:block}
header{margin-bottom:24px;color:var(--muted);font-size:14px}a{text-decoration:none}</style>
<main><header>FORGE · ASCENSION / Stage B preview · Synthetic week 52<br>Open a score for details. This snapshot shows the first page of history.</header>${preview}</main></html>`);
