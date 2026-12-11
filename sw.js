/* Service worker do SITE (não mexe no jogo: /jogo/ tem o próprio service worker e sistema de atualização). */
const V='site-v1.0.0';
const SHELL=['./','index.html','css/site.css','js/site.js','js/data.js','manifest.webmanifest','icons/favicon.png','icons/icon-192.png','img/logo.png','img/ref-carros.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('site-')&&k!==V)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);if(u.origin!==location.origin)return;
 const p=u.pathname;
 if(/\/jogo\//.test(p)||/\/downloads\//.test(p)||/\/video\//.test(p)||/sw\.js$/.test(p))return;   // jogo, arquivos grandes e vídeo: direto da rede
 if(r.mode==='navigate'||/\.(html|js|css|webmanifest)$/.test(p)){          // rede primeiro, cache se estiver offline
  e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(V).then(k=>k.put(r,c));return x}).catch(()=>caches.match(r).then(x=>x||caches.match('index.html'))));return}
 e.respondWith(caches.match(r).then(x=>x||fetch(r).then(y=>{if(y.ok){const c=y.clone();caches.open(V).then(k=>k.put(r,c))}return y})));
});
