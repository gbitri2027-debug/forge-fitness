// The default waiting phase keeps the active shell in place until its last tab closes.
const VERSION='1.7.0';
const scope=new URL(self.registration.scope);
const prefix='forge-core:'+scope.pathname+':';
const CACHE=prefix+VERSION;
const shell=[
  './','./index.html','./manifest.webmanifest','./assets/icon.svg',
  './assets/icon-192.png','./assets/icon-512.png','./sync-core.mjs',
  './nutrition-scanners.mjs','./nutrition-recognition.mjs',
  ...['sync-core.mjs','styles.css','forge-ui.css','motion.css','firebase-config.js','nutrition-core.js',
      'nutrition-ui.js','progression.js','athlete-db.js','athlete.js','athlete-ui.js','rewards-db.js','rewards.js','rewards-calendar.js','rewards-quests.js','visual.js','motion.js','motion-results.js','rewards-ui.js','progression-ui.js','app.js','sync-client.mjs','forge-ui.js'].map(file=>'./'+file+'?v='+VERSION)
].map(path=>new URL(path,scope).href);

self.addEventListener('install',event=>{
  // A failed download rejects the install without replacing the previous worker.
  event.waitUntil(caches.open(CACHE).then(async cache=>{
    await cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})));
    // A Pages rollout can briefly serve the prior index with the new worker.
    const html=await (await cache.match(shell[1])).text();
    const app=await (await cache.match(new URL('./app.js?v='+VERSION,scope).href)).text();
    if(!html.includes('<meta name="application-version" content="'+VERSION+'">')||
       !html.includes('app.js?v='+VERSION+'"')||!app.includes('<span class="tag">'+VERSION+'</span>'))
      throw Error('Incomplete FORGE release. Retry online.');
  }));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==CACHE)await caches.delete(key);
      // The old cache was shared by origin. Remove only entries in our scope.
      if(key==='forge-core-v1.5.0-smart-nutrition'){
        const legacy=await caches.open(key);
        for(const req of await legacy.keys()){
          if(req.url.startsWith(scope.href))await legacy.delete(req);
        }
        if(!(await legacy.keys()).length)await caches.delete(key);
      }
    }
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(scope.href))return;
  const url=new URL(req.url);
  const entry=req.mode==='navigate'&&[scope.pathname,scope.pathname+'index.html'].includes(url.pathname);
  const key=entry?shell[1]:req.url;
  if(!shell.includes(key))return;
  event.respondWith((async()=>{
    const cached=await caches.open(CACHE).then(cache=>cache.match(key)).catch(()=>null);
    return cached||fetch(req);
  })());
});
