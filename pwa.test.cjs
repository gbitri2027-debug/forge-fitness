// Test the real service worker handlers against an isolated CacheStorage double.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const scope='https://test.invalid/forge-fitness/';
const legacy='forge-core-v1.5.0-smart-nutrition';
function worker(fail=false){
  const events={},storage=new Map([[legacy,new Map([[scope+'index.html','old']])],['other-app',new Map()]]);
  const caches={keys:async()=>[...storage.keys()],delete:async key=>storage.delete(key),open:async name=>{
    if(!storage.has(name))storage.set(name,new Map());
    const entries=storage.get(name);
    return {
      async addAll(requests){
        if(fail)throw Error('simulated outage');
        for(const r of requests){assert.equal(r.cache,'reload');entries.set(r.url,r.url)}
      },
      keys:async()=>[...entries.keys()].map(url=>({url})),
      delete:async req=>entries.delete(req.url),match:async url=>entries.get(url)
    };
  }};
  const context=vm.createContext({URL,Request,caches,fetch:async()=>{throw Error('offline')},
    self:{registration:{scope},addEventListener:(name,fn)=>events[name]=fn}});
  vm.runInContext(source('sw.js'),context);
  function dispatch(type,req){
    let result;
    events[type]({request:req,waitUntil:p=>result=p,respondWith:p=>result=p});
    return result;
  }
  return {dispatch,storage};
}
test('incomplete install preserves prior shell and does not force activation',async()=>{
  const {dispatch,storage}=worker(true);
  await assert.rejects(dispatch('install'),/outage/);
  assert.equal(storage.get(legacy).get(scope+'index.html'),'old');
  assert.doesNotMatch(source('sw.js'),/skipWaiting|clients\.claim|indexedDB/);
});
test('development shell starts offline, covers the manifest and leaves unrelated caches alone',async()=>{
  const {dispatch,storage}=worker();
  storage.get(legacy).set('https://test.invalid/another-site/','untouched');
  await dispatch('install');await dispatch('activate');
  assert.ok(storage.has('other-app'));assert.equal(storage.get(legacy).size,1);
  const get=(url,mode='same-origin')=>dispatch('fetch',{method:'GET',mode,url});
  assert.equal(await get(scope+'?installed=1','navigate'),scope+'index.html');
  const html=source('index.html'),manifest=JSON.parse(source('manifest.webmanifest'));
  assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');
  const urls=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
  urls.push(...manifest.icons.map(icon=>icon.src),'sync-core.mjs','nutrition-scanners.mjs','nutrition-recognition.mjs');
  for(const path of urls)assert.equal(await get(scope+path),scope+path);
  assert.doesNotMatch(html,/1\.5\.0/);
  assert.equal(get('https://firestore.googleapis.com/'),undefined);
  assert.equal(get('https://test.invalid/another-site/'),undefined);
  assert.equal(dispatch('fetch',{method:'POST',url:scope}),undefined);
});
test('mobile CSS guardrails and viewport are present (static only)',()=>{
  const css=source('forge-ui.css');
  assert.match(source('index.html'),/viewport-fit=cover/);
  assert.doesNotMatch(source('index.html'),/user-scalable=no|maximum-scale=1/);
  assert.match(css,/safe-area-inset-bottom/);assert.match(css,/safe-area-inset-top/);
  assert.match(css,/prefers-reduced-motion/);assert.match(css,/font-size:\s*16px\s*!important/);
  assert.match(css,/\.log-grid .*grid-template-columns:44px/);
  assert.doesNotMatch(css,/min-width:\s*440px/);
});
