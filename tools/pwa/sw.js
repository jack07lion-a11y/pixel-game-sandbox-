// Коинот: як бор фуроварда мешавад, баъд офлайн кор мекунад. VERSION ҳангоми build иваз мешавад.
const VERSION='__VERSION__',CACHE='cosmos-'+VERSION,FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./models/ship.glb','./models/astronaut.glb','./earth/color.jpg','./earth/water.jpg','./earth/dem.jpg','./earth/clouds.png','./earth/gday.jpg','./earth/gnight.jpg','./earth/gcloud.png','./earth/rivers.json','./earth/stars.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('cosmos-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
async function range(hit,req){const rg=/bytes=(\d*)-(\d*)/.exec(req.headers.get('range')||'');const buf=await hit.arrayBuffer(),n=buf.byteLength;if(!rg)return hit;
  let s=rg[1]?+rg[1]:0,e=rg[2]?+rg[2]:n-1;if(e>=n)e=n-1;return new Response(buf.slice(s,e+1),{status:206,statusText:'Partial Content',headers:{'Content-Type':hit.headers.get('Content-Type')||'audio/mp4','Content-Range':`bytes ${s}-${e}/${n}`,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}})}
async function cacheFull(url){const c=await caches.open(CACHE);if(await c.match(url))return;try{const r=await fetch(url);if(r&&r.ok)await c.put(url,r)}catch(e){}}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const url=new URL(r.url);if(url.origin!==location.origin)return;
  if(r.headers.has('range')){e.respondWith((async()=>{const c=await caches.open(CACHE),hit=await c.match(r.url);if(hit)return range(hit,r);e.waitUntil(cacheFull(r.url));return fetch(r)})());return}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>{const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>hit);return hit||net}))});
