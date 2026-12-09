/* ===== sw.js — offline shell =====
   Caches the app's own files so it opens with no connection. User data is in
   IndexedDB and is never touched by this cache. */
const V = 'forge-v1';
const SHELL = [
  './','./index.html','./manifest.json','./css/app.css',
  './js/app.js','./js/store.js','./js/auth.js','./js/exercises.js','./js/program.js',
  './js/photos.js','./js/bodymap.js','./js/body3d.js','./js/charts.js',
  './js/view-today.js','./js/view-train.js','./js/view-photos.js','./js/view-body.js','./js/view-me.js',
];
self.addEventListener('install', e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()).catch(()=>{}));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const u = new URL(e.request.url);
  if(e.request.method!=='GET') return;
  if(u.origin!==location.origin) return;              /* let the CDN handle three.js */
  /* network first, cache as the fallback: you always get the newest code when
     you have signal, and the app still opens with none. */
  e.respondWith(
    fetch(e.request).then(res=>{
      const copy = res.clone();
      caches.open(V).then(c=>c.put(e.request, copy)).catch(()=>{});
      return res;
    }).catch(()=> caches.match(e.request))
  );
});
