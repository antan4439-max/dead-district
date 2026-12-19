const prefix='district-'+self.registration.scope+'-', cacheName=prefix+'0.2.0'
const assets=['./','./index.html','./style.css','./src/world.js','./src/audio.js','./src/actions.js','./src/input.js','./src/camera.js','./src/navigation.js','./src/combat.js','./src/infected.js','./src/figures.js','./src/art.js','./src/game.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:"reload"}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const id of await caches.keys())if(id.startsWith(prefix)&&id!==cacheName)await caches.delete(id)
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET')e.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
self.addEventListener('message',e=>{if(e.data==='activate')e.waitUntil(self.skipWaiting())})
