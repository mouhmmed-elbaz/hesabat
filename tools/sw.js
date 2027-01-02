/* كاش بسيط لأدوات المتاجر: أول زيارة تخزّن الصفحات، وبعدها تشتغل أوفلاين */
var CACHE = 'tools-v2';
var FILES = ['./', './index.html', './tools.css', '../assets/style.css',
  './compare.html', './finder.html', './service-cost.html', './materials.html', './subscription-cost.html', './sizing.html', './shipping.html', './tracking.html', './satisfaction.html'];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(FILES); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(function(hit){
    return hit || fetch(e.request).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(e.request, copy); });
      return res;
    }).catch(function(){ return caches.match('./index.html'); });
  }));
});
