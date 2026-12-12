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
 for(const file of ['visual.js','motion.js']){
  assert.ok(shell.includes("'"+file+"'"));
  assert.ok(index.indexOf(file)>index.indexOf('rewards-db.js'));
 }
});
