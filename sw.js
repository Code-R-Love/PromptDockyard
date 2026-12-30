const CACHE='promptdockyard-v1.0.0';
const FILES=['./','./index.html','./styles.css','./app.js','./src/core.js','./data/recipes.json','./assets/icon.svg','./assets/social.jpg','./manifest.webmanifest'];
const ALLOWED=new Set(FILES.map(path=>new URL(path,self.location).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('promptdockyard-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);url.search='';url.hash='';
  if(!ALLOWED.has(url.href))return;
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const stored=await cache.match(url.href);return stored||fetch(event.request);
  }));
});
