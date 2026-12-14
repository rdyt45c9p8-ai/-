'use strict';
// アプリとしてインストール（PWA）に必要なファイルがそろっているか
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { APP_FILES, computeVersion } = require('../build.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f));
/** PNG の幅と高さ（IHDR） */
const pngSize = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];

test('[PWA] manifest: 起動ページ・名前・アイコンがそろっている', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.ok(m.name && m.short_name);
  assert.ok(fs.existsSync(path.join(root, m.start_url)), 'start_url のファイルがない');
  const sizes = m.icons.map((i) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  for (const icon of m.icons) {
    const [w, h] = pngSize(read(icon.src));
    assert.equal(w + 'x' + h, icon.sizes, icon.src + ' の大きさ');
  }
  assert.deepEqual(pngSize(read('icons/icon-180.png')), [180, 180]); // iPhone のホーム画面用
});

test('[PWA] HTML が manifest とアイコンを読み込んでいる', () => {
  const html = read('badminton_referee.html').toString();
  assert.match(html, /<link rel="manifest" href="manifest.webmanifest">/);
  assert.match(html, /<link rel="apple-touch-icon" href="icons\/icon-180.png">/);
  assert.match(html, /serviceWorker\.register\('sw\.js'\)/);
});

test('[PWA] service worker: 保存するファイルがすべてあり、build.js と同じ一覧', () => {
  const sw = read('sw.js').toString();
  const files = [...sw.match(/var FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(files.filter((f) => f !== './').map((f) => f.replace(/^\.\//, '')), APP_FILES);
  for (const f of APP_FILES) assert.ok(fs.existsSync(path.join(root, f)), f + ' がない');
});

test('[PWA] sw.js の版番号が最新（npm run build のし忘れ検出）', () => {
  const sw = read('sw.js').toString();
  const v = sw.match(/var VERSION = '([^']*)';/)[1];
  assert.equal(v, computeVersion(), 'npm run build で sw.js を更新してください');
});
