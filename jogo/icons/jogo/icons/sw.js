/* Service worker do Arrancada 3D: serve o jogo da cópia instalada (offline) e deixa a atualização por conta do botão ATUALIZAR. */
const META='bgs-meta';let active=null,index='Arrancada_3D.html';
async function load(){if(active)return active;try{const m=await caches.open(META),a=await m.match('active'),i=await m.match('index');if(a)active=await a.text();if(i)index=await i.text()}catch(e){}return active}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{const d=e.data||{};if(d.type==='active'){active=d.name;if(d.index)index=d.index}});
self.addEventListener('fetch',e=>{
 const rq=e.request;if(rq.method!=='GET')return;
 const u=new URL(rq.url);if(u.searchParams.has('bgsdl'))return;if(u.origin===location.origin&&(/\/(version\.json|sw\.js)$/.test(u.pathname)))return;
 e.respondWith((async()=>{
  const a=await load();
  if(a){const c=await caches.open(a);let r=await c.match(rq,{ignoreSearch:true});
   if(!r&&rq.mode==='navigate'&&u.origin===location.origin)r=await c.match(index,{ignoreSearch:true});
   if(r)return r}
  return fetch(rq)})())});
