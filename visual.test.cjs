const test=require('node:test'),assert=require('node:assert/strict');
const V=require('./visual.js'),C=require('./rewards-db.js'),B=require('./athlete.js'),A=require('./progression.js');
test('asset keys resolve to distinct local geometry without executable markup',()=>{
 const drawings=new Set();
 for(const a of V.registry.values()){
  const svg=V.svg(a.id.slice(6));
  assert.doesNotMatch(svg,/undefined|NaN|href|<script|on\w+=|url\(/i);
  assert.match(svg,/^<svg .*<\/svg>$/);
  drawings.add(a.draw(a.color));
 }
 assert.equal(drawings.size,173);
 assert.equal(V.svg('bad"<script>'),V.svg('system/default'));
});
test('all overall, division and hybrid ranks map to their titles',()=>{
 A.config.ranks.forEach(([n],i)=>assert.ok(V.svg('rank/'+i).includes(n)));
 for(const [k,list] of Object.entries(B.names))list.forEach((n,i)=>{
  if(k!=='HYB'||i)assert.ok(V.svg(k==='HYB'?'hybrid/'+i:'attribute/'+k+'/'+i).includes(n));
 });
});
test('all achievement IDs match and concealed items have identical neutral art',()=>{
 for(const a of C.definitions){
  assert.ok(V.registry.has(a.icon));
  assert.ok(V.award({...a,unlocked:true}).includes(a.name));
  if(a.secret)assert.equal(V.award(a),V.svg('system/hidden'));
  else assert.match(V.award(a),/Locked/);
 }
});
test('each monthly template has four medal variations',()=>{
 for(const title of ['Stay the Course','Unbroken Rhythm','Foundation','Keep a Record','The Comeback']){
  assert.equal(new Set(C.difficulty.map(difficulty=>V.medalArt({title,difficulty}))).size,4);
 }
});
