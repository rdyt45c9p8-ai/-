/*
 * スマホ審判 service worker（オフラインで使うため）
 * 一度開いたら、アプリの全ファイルを端末に保存する。
 * 開くときは保存した版をすぐ出し、裏で新しい版を取りに行く（次に開いたとき新しくなる）。
 * VERSION は npm run build で自動更新される。ここは直接編集しない。
 */
'use strict';
var VERSION = '48a817b3df46';
var CACHE = 'badminton-referee-' + VERSION;
var FILES = [
  './',
  './index.html',
  './badminton_referee.html',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './vendor/qrcode.min.js',
  './vendor/jsQR.min.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k.indexOf('badminton-referee-') === 0 && k !== CACHE;   // 古い版を消す
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
