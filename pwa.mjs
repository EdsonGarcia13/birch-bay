import {readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const assets=(await readdir('dist/assets')).map(n=>'./assets/'+n);
const name='birch-bay-'+createHash('sha256').update(assets.sort().join()).digest('hex').slice(0,12);
await writeFile('dist/sw.js',`const C=${JSON.stringify(name)},A=${JSON.stringify(['./','./index.html','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png',...assets])};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('birch-bay-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.open(C).then(c=>c.match('./index.html'))));return;}
e.respondWith(caches.open(C).then(c=>c.match(e.request)).then(v=>v||fetch(e.request)));});`);
