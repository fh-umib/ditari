/* works without internet: newest version when online, saved copy otherwise */
const C='ditari-4',FILES=['./','index.html','stili.css','permbajtja.js','provo.js','kurioziteti.js','pushimi.js','fillimi.js','app.js','manifest.webmanifest','vajza-180.png','vajza-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!font&&u.origin!==location.origin)return;
  if(u.pathname.endsWith('.ics'))return e.respondWith(caches.open('kalendari').then(c=>c.match(r)).then(x=>x||new Response('',{status:404})));
  e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(r,{ignoreSearch:!font});
    if(font&&old)return old;
    const net=fetch(r,font?{}:{cache:'no-cache'}).then(x=>{if(x.ok||x.type==='opaque')c.put(r,x.clone());return x});
    if(!old)return net;
    net.catch(()=>{});
    return Promise.race([net.catch(()=>old),new Promise(k=>setTimeout(()=>k(old),2500))]);
  })());
});
