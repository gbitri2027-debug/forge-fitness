// Run from repository root with Node 24. No network, user records or UI.
const fs=require('node:fs'),vm=require('node:vm');
const {history}=require('./final-sim.cjs'),{project}=require('./rewards-fixtures.cjs');
const {flatten}=require('../sync-core.mjs');
const scope='https://example.invalid/forge-fitness/';
const shell=vm.runInNewContext(fs.readFileSync('sw.js','utf8')+'\nshell',{URL,self:{registration:{scope},addEventListener(){}}});
const sizes=shell.map(url=>fs.statSync(new URL(url).pathname.slice(new URL(scope).pathname.length)||'index.html').size);
const s=history('Balanced'),rows=[...flatten(s).values()];
const timings=Array.from({length:5},()=>{
  const start=performance.now();
  project(s,1456);
  return Math.round(performance.now()-start);
}).sort((a,b)=>a-b);
console.log({node:process.version,shellURLs:shell.length,rawShellBytes:sizes.reduce((a,b)=>a+b),
  rows:rows.length,rowJsonBytes:Buffer.byteLength(JSON.stringify(rows)),projectionMs:timings,medianMs:timings[2]});
