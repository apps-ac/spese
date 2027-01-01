// Prima la rete (cosi gli aggiornamenti arrivano subito), senza internet la copia salvata.
const V='spese-di-casa-1.2.0';
const F=['./','index.html','app.js','manifest.webmanifest','icona-180.png','icona-192.png','icona-512.png','barlow-latin-500-normal.woff2','barlow-latin-600-normal.woff2','barlow-latin-700-normal.woff2','barlow-condensed-latin-700-normal.woff2'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('spese-di-casa-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin||r.headers.get('accept')==='text/event-stream')return;
  if(r.mode==='navigate'){const b=new URL('./',location.href).pathname,p=new URL(r.url).pathname;if(p!==b&&p!==b+'index.html')return} // gli altri file non sono l'app
  e.respondWith((async()=>{const c=await caches.open(V),k=r.mode==='navigate'?'index.html':r,salvata=await c.match(k,{ignoreSearch:true});
    const rete=fetch(r.mode==='navigate'?r.url:r,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(k,x.clone());return x});
    if(!salvata)return rete;
    const attesa=new Promise(ok=>setTimeout(()=>ok(salvata),2500));
    return Promise.race([rete.then(x=>x.ok?x:salvata).catch(()=>salvata),attesa])})())});
