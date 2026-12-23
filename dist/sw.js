const CACHE='sat-math-v1-1';
const FILES=['./','./index.html','./style.css?v=1.1','./app.mjs?v=1.1','./engine-v2.mjs?v=1.1','./engine.mjs','./extra-algebra.mjs','./extra-advanced.mjs','./extra-psda.mjs','./extra-geometry.mjs','./scratchpad.mjs?v=1.1','./scratchpad.css?v=1.1','./calculator.mjs?v=1.1','./calculator.css?v=1.1','./math-render.mjs?v=1.1','./adaptive.mjs?v=1.1','./curriculum.mjs?v=1.1','./manifest.webmanifest?v=1.1','./icon.svg','./icon-192.png','./icon-512.png','./fonts/selawk.ttf','./fonts/selawkl.ttf','./fonts/selawkb.ttf'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sat-math-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(CACHE).then(async cache=>{
   if(req.mode==='navigate'){try{const r=await fetch(req,{cache:'no-store'});if(r.ok)return r;}catch{}return await cache.match('./index.html')||Response.error()}
   const cached=await cache.match(req);if(cached)return cached;
   return fetch(req)
 }));
});
