// CPU-only timings, excluding layout, paint, input and frame scheduling.
const V=require('../visual.js'),F=require('../motion-results.js'),Q=require('../rewards-quests.js');
const {build}=require('./athlete-sim.cjs'),{activate,project}=require('./rewards-fixtures.cjs');
const fs=require('node:fs'),z=require('node:zlib');
const sample=activate(build('Balanced',208)),r=project(sample,1456),events=[...Q.events(r).values()];
const lead=events.find(e=>e.type==='rank-up'&&e.data.to===9);
const s={lead,after:r,items:[lead],points:[],rows:[]};
const files=['visual.js','motion.js','motion-results.js','motion.css'];
const buffers=files.map(f=>fs.readFileSync(__dirname+'/../'+f));
console.log('Bytes and gzip by module',files.map((f,i)=>[f,buffers[i].length,z.gzipSync(buffers[i]).length]));
console.log('Combined bytes',Buffer.concat(buffers).length,'gzip separately',buffers.reduce((n,b)=>n+z.gzipSync(b).length,0));
for(const [name,fn] of Object.entries({
 all:()=>[...V.registry.values()].map(a=>V.svg(a.id.slice(6))).join(''),
 page:()=>r.items.slice(0,12).map(a=>V.award(a)).join(''),
 ascendant:()=>F.reveal(s)
})){
 const times=[];let total=0;
 for(let i=0;i<110;i++){
  const t=performance.now();total+=Buffer.byteLength(fn());
  if(i>=10)times.push(performance.now()-t);
 }
 times.sort((a,b)=>a-b);
 console.log(name,total/110,'bytes per render','median',times[49].toFixed(3),'ms','p95',times[94].toFixed(3),'ms');
}
