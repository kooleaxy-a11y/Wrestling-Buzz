/* Wrestling Buzz service worker: lets the site install as an app and open even with a weak connection.
   It tries the network first, so updates show up straight away on a good connection. If the network
   takes more than 3 seconds, the saved copy opens instead and the new one is saved for next time. */
var CACHE = "wb-v2", WAIT = 3000;
var CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(CORE); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k!==CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var r = e.request;
  if(r.method!=="GET") return;
  var u = new URL(r.url);
  if(u.origin!==location.origin) return;            /* fonts, forms and WhatsApp go straight to the network */
  var saved = function(){ return caches.match(r).then(function(m){ return m || (r.mode==="navigate" ? caches.match("index.html") : undefined); }); };
  var net = fetch(r).then(function(res){
    if(!res || !res.ok || res.status===206) return res;
    var copy = res.clone();
    e.waitUntil(caches.open(CACHE).then(function(c){ return c.put(r, copy); }).catch(function(){}));
    return res;
  });
  e.waitUntil(net.catch(function(){}));             /* let a slow download finish, so the next open has it */
  e.respondWith(new Promise(function(done){
    var timer = setTimeout(function(){ saved().then(function(m){ if(m) done(m); }); }, WAIT);
    net.then(function(res){ clearTimeout(timer); done(res); })
       .catch(function(){ clearTimeout(timer); saved().then(function(m){ done(m || Response.error()); }); });
  }));
});
