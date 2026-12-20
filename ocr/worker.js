// 端末内OCR用のワーカー。日本語データ(jpn.js)を読み込み、fetchの代わりに渡してから tesseract のワーカーを起動する。
importScripts('jpn.js');
var JPN_BIN = (function (s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; })(self.JPN_GZ_B64);
self.JPN_GZ_B64 = null;
var origFetch = self.fetch.bind(self);
self.fetch = function (url, opts) {
  if (/\/jpn\.traineddata(\.gz)?$/.test(String(url))) return Promise.resolve(new Response(JPN_BIN.slice()));
  return origFetch(url, opts);
};
importScripts('worker.min.js');
