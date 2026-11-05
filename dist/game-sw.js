/* Same-origin, content-addressed game resources. Navigation/bootstrap stay network-first. */
const ASSETS='pm-game-assets-v1',BOOT='pm-game-bootstrap-v1',CONFIG='pm-game-config-v1';
const base=new URL('./',self.location.href),configURL=new URL('__manifest__',base).href;
let manifestPromise=null;const clientManifests=new Map();
const key=r=>new URL(r.url.split('?')[0]+'?__pm_hash='+r.hash,base).href;
async function manifest(){
  if(!manifestPromise)manifestPromise=caches.open(CONFIG).then(c=>c.match(configURL)).then(r=>r?r.json():null);
  return manifestPromise;
}
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{
  if(e.data?.type!=='PM_MANIFEST')return;
  const data=e.data.manifest;
  if(!Array.isArray(data?.resources)||data.resources.some(r=>new URL(r.url,base).origin!==base.origin))return;
  manifestPromise=Promise.resolve(data);
  if(e.source?.id)clientManifests.set(e.source.id,data);
  e.waitUntil(caches.open(CONFIG).then(c=>c.put(configURL,new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json'}}))).then(()=>e.ports[0]?.postMessage({ok:true})));
});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
  const name=url.pathname.slice(base.pathname.length);
  const bootstrap=e.request.mode==='navigate'||['index.html','game-assets.json','game-loader.js','game-loader.css'].includes(name);
  if(bootstrap){
    e.respondWith((async()=>{
      const cache=await caches.open(BOOT),cacheURL=url.origin+url.pathname;
      try{const response=await fetch(e.request);if(response.ok)await cache.put(cacheURL,response.clone());return response;}
      catch(error){const saved=await cache.match(cacheURL);if(saved)return saved;throw error;}
    })());return;
  }
  e.respondWith((async()=>{
    const data=clientManifests.get(e.clientId)||await manifest(),resource=data?.resources.find(r=>new URL(r.url,base).pathname===url.pathname);
    if(resource){const saved=await (await caches.open(ASSETS)).match(key(resource));if(saved)return saved;}
    return fetch(e.request);
  })());
});
