var CACHE = 'billing-app-v3-name';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', function(e) { e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(FILES.map(function(f){return new Request(f,{cache:'reload'});})); }).then(function(){return self.skipWaiting();})); });
self.addEventListener('activate', function(e) { e.waitUntil(caches.keys().then(function(keys){return Promise.all(keys.filter(function(k){return k.indexOf('billing-app-')===0 && k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();})); });
self.addEventListener('fetch', function(e) {
  var u = new URL(e.request.url);
  if(e.request.method!=='GET' || u.origin!==location.origin) return;
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(function(r){
    if(r.ok){var copy=r.clone(); e.waitUntil(caches.open(CACHE).then(function(c){return c.put(e.request,copy);}).catch(function(){}));} return r;
  }).catch(function(){return caches.match(e.request).then(function(m){return m || (e.request.mode==='navigate' ? caches.match('./index.html') : Response.error());});}));
});
