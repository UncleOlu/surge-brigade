const cacheName='brigade2-v3.2.0';
const files=['./','index.html','style.css','art.js','batch.js','sprites.js','campaign.js','siege.js','fort.js','scene.js','battle.js','game.js','engine.js','brigade.glb','crowd.wasm','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','maskable.png'];
const paths=files.map(f=>new URL(f,self.registration.scope).pathname);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await Promise.all(files.map(async f=>{
  let response=await fetch(f,{cache:'reload',credentials:'same-origin'});
  if(!response.ok||response.redirected||(!['./','index.html'].includes(f)&&response.headers.get('content-type')?.includes('text/html')))throw Error(f);
  await cache.put(f,response)
 }));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('brigade2-')&&k!==cacheName)await caches.delete(k);
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(url.origin!==location.origin||e.request.method!=='GET'||!paths.includes(url.pathname))return;
 e.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(e.request,{ignoreSearch:true,ignoreVary:true}))||fetch(e.request)))
});
