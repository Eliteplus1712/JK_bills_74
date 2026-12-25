// J.K Billing. Only cache this installation's static app files, never API calls.
var ROOT=new URL('./', self.registration.scope);
var PREFIX='jk-billing:'+ROOT.pathname+':';
var CACHE=PREFIX+'mobile-offline-1';
var ENTRY=new URL('index.html',ROOT).href;
var FILES=['index.html','manifest.webmanifest','jk-billing-192.png','jk-billing-512.png','jk-billing-180.png'].map(function(name){return new URL(name,ROOT).href;});
function usable(r,url) {
  return r && r.ok && !r.redirected && (url!==ENTRY || (r.headers.get('Content-Type')||'').indexOf('text/html')>=0);
}
self.addEventListener('install',function(e){
  e.waitUntil((async function(){
    var c=await caches.open(CACHE);
    var res=await fetch(ENTRY,{cache:'reload'});
    if(!usable(res,ENTRY) || !(await res.clone().text()).includes('JK_MOBILE_OFFLINE=1')) throw new Error('Waiting for the updated index.html');
    await c.put(ENTRY,res);
    await Promise.all(FILES.slice(1).map(async function(url){
      try{var r=await fetch(url,{cache:'reload'}); if(usable(r,url)) await c.put(url,r);} catch(ignore){}
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',function(e){
  e.waitUntil((async function(){
    var keys=await caches.keys();
    await Promise.all(keys.filter(function(k){return k.startsWith(PREFIX)&&k!==CACHE;}).map(function(k){return caches.delete(k);}));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',function(e){
  var url=new URL(e.request.url);
  if(e.request.method!=='GET' || url.origin!==ROOT.origin) return;
  url.search='';url.hash='';
  var key=url.href===ROOT.href?ENTRY:url.href;
  if(FILES.indexOf(key)===-1)return;
  e.respondWith((async function(){
    var c=await caches.open(CACHE),r;
    var cached=await c.match(key), timer, options={cache:'no-store'};
    if(cached && key!==ENTRY) return cached;
    if(cached && typeof AbortController!=='undefined'){
      var abort=new AbortController();
      options.signal=abort.signal;
      timer=setTimeout(function(){abort.abort();},3500);
    }
    try {
      r=await fetch(e.request,options);
      if(usable(r,key)){
        if(key!==ENTRY || (await r.clone().text()).includes('JK_MOBILE_OFFLINE=1')){
          try{await c.put(key,r.clone());}catch(ignore){}
          return r;
        }
      }
    }catch(ignore){}finally{if(timer!==undefined)clearTimeout(timer);}
    return cached||r||Response.error();
  })());
});
