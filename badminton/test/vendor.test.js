'use strict';
// 2台連動で使う QRコードのライブラリ: 作ったQRを読み取ると元の文字列に戻る
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const L = require('../link.js');

function loadGlobal(file, name) {
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'vendor', file), 'utf8'), ctx);
  return ctx[name] || (ctx.module && ctx.module.exports);
}

test('[13.2-4] 相手用リンク（約500文字）を QR にして読み取ると元に戻る', () => {
  const qrcode = loadGlobal('qrcode.min.js', 'qrcode');
  const ctx = { console, self: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'vendor', 'jsQR.min.js'), 'utf8'), ctx);
  const jsQR = ctx.jsQR || ctx.self.jsQR;
  assert.equal(typeof qrcode, 'function');
  assert.equal(typeof jsQR, 'function');
  const sdp = fs.readFileSync(path.join(__dirname, 'link.test.js'), 'utf8');   // テスト内の SDP を流用
  const lines = /const CHROME = \[([\s\S]*?)\]\.join/.exec(sdp)[1];
  const CHROME = eval('[' + lines + ']').join('\r\n');
  const text = L.joinUrl('https://rdyt45c9p8-ai.github.io/-rdyt45c9p8-ai/badminton/badminton_referee.html', L.encode('o', CHROME));
  const qr = qrcode(0, 'L');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount(), cell = 4, margin = 4, size = (n + margin * 2) * cell;
  const px = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!qr.isDark(r, c)) continue;
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      const i = (((r + margin) * cell + y) * size + (c + margin) * cell + x) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }
  const found = jsQR(px, size, size);
  assert.ok(found, 'QR を読み取れなかった');
  assert.equal(found.data, text);
  assert.ok(n <= 97, 'QR が大きすぎる: ' + n);
});
