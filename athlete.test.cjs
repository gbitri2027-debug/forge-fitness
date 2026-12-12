const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const D=require('./athlete-db.js');
const src=fs.readFileSync(__dirname+'/app.js','utf8');
const lib=vm.runInNewContext(src.slice(src.indexOf('const EXERCISES='),src.indexOf('const EQUIPMENT='))+';EXERCISES',{AthleteDB:D});
test('all original movements and drills have explicit valid profiles',()=>{
  assert.equal(lib.length,57);assert.equal(D.table.size,57);
  assert.equal(new Set(lib.map(x=>x.id)).size,57);
  for(const x of lib){
    assert.ok(D.table.has(x.id),x.id);
    const p=D.describe(x);assert.ok(D.validProfile(p),x.id);
    assert.ok(p.name&&p.equipment&&p.primary&&p.primaryStat&&p.model&&p.metrics.length&&p.compare&&p.validation);
    if(!['power','agility'].includes(p.kind))assert.equal(p.vector[2],0);
  }
  for(const mode of Object.keys(D.modes))assert.ok(D.valid(D.cardio(mode).vector));
});
test('custom distributions enforce model restrictions and conventions',()=>{
  const x={kind:'strength',track:'weight',custom:true};
  assert.ok(D.validProfile(D.defaultProfile(x)));
  for(const v of [[100,0,0,0],[90,0,0,0,0],[50,0,50,0,0],[0,0,0,0,100],[101,-1,0,0,0]])
    assert.throws(()=>D.profile(x,v,'pair','bilateral'));
  assert.throws(()=>D.profile(x,[80,20,0,0,0],'seconds','bilateral'));
});
