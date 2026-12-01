'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../camera.js');

const near = (a, b, eps = 1e-6) => {
  assert.equal(a.length, b.length);
  a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < eps, `${a} ≒ ${b}`));
};
// 奥が狭く見える（遠近のある）台形: 奥左・奥右・手前右・手前左
const trapezoid = [[300, 200], [700, 200], [950, 700], [50, 700]];

test('[12] コートの寸法とライン（シングルス/ダブルスで境界が切り替わる）', () => {
  assert.equal(C.NET_Y, 6.7);
  const d = C.courtLines('doubles'), s = C.courtLines('singles');
  assert.equal(d.length, 12);
  const xs = (lines) => lines.filter((l) => l.kind === 'boundary' && l.a[0] === l.b[0]).map((l) => l.a[0]).sort((a, b) => a - b);
  assert.deepEqual(xs(d), [0, 6.1]);                   // ダブルスはダブルスのサイドライン
  near(xs(s), [0.46, 5.64]);                           // シングルスは内側のサイドライン
  const ys = d.filter((l) => l.a[1] === l.b[1]).map((l) => +l.a[1].toFixed(2)).sort((a, b) => a - b);
  assert.deepEqual(ys, [0, 0.76, 4.72, 8.68, 12.64, 13.4]); // エンド・ロングサービス・ショートサービス
});

test('[12] 射影変換: 4隅は指定した点にぴったり重なる', () => {
  const H = C.solveHomography(C.CORNERS, trapezoid);
  C.CORNERS.forEach((p, i) => near(C.applyHomography(H, p), trapezoid[i]));
});

test('[12] 射影変換: 既知の変換を復元でき、遠近で奥ほど縮む', () => {
  const Hk = [80, 12, 100, 4, -30, 700, 0.002, 0.06, 1];
  const dst = C.CORNERS.map((p) => C.applyHomography(Hk, p));
  const H = C.solveHomography(C.CORNERS, dst);
  for (const p of [[3.05, 6.7], [1, 2], [5.5, 12]]) near(C.applyHomography(H, p), C.applyHomography(Hk, p), 1e-6);
  // 台形では、ネット（中央）は画面上で中央より奥（上）に見える
  const Ht = C.solveHomography(C.CORNERS, trapezoid);
  const net = C.applyHomography(Ht, [3.05, C.NET_Y]);
  assert.ok(net[1] < 450, `ネットの位置 ${net[1]} は単純な中点 450 より上`);
});

test('[12] 4隅の順番チェック: 交差・一直線・重なりは不可、逆回りは可', () => {
  assert.equal(C.isConvexQuad(trapezoid), true);
  assert.equal(C.isConvexQuad(trapezoid.slice().reverse()), true);
  assert.equal(C.isConvexQuad([trapezoid[0], trapezoid[2], trapezoid[1], trapezoid[3]]), false); // 交差
  assert.equal(C.isConvexQuad([[0, 0], [1, 1], [2, 2], [0, 5]]), false);                        // 一直線
  assert.equal(C.isConvexQuad([[0, 0], [0, 0], [5, 5], [0, 5]]), false);
  assert.equal(C.isConvexQuad([[0, 0], [1, 0]]), false);
  assert.equal(C.solveHomography(C.CORNERS, [[0, 0], [1, 1], [2, 2], [3, 3]]), null);           // 退化
});

test('[12] projectCourt: ラインとネットを返し、不正な4点では null', () => {
  const r = C.projectCourt(trapezoid, 'doubles');
  assert.equal(r.lines.length, 12);
  assert.equal(r.lines.filter((l) => l.kind === 'boundary').length, 4);
  const [l, rr, tr, tl] = r.net;
  assert.ok(tl[1] < l[1] && tr[1] < rr[1], 'ネットの上端は地面の線より上');
  const pxPerM = Math.hypot(rr[0] - l[0], rr[1] - l[1]) / C.COURT.width;
  near([l[1] - tl[1]], [pxPerM * 1.55], 1e-6);       // 高さはその場の 1m あたり画素数 × 1.55m
  assert.equal(C.projectCourt([[0, 0], [1, 1], [2, 2], [0, 5]], 'doubles'), null);
});

test('[12] 表示位置の変換（object-fit: contain の余白を考える）', () => {
  // 縦長の画面(400x800)に横長の映像(1280x720)を表示 → 上下に余白
  const rect = C.contentRect(400, 800, 1280, 720);
  near([rect.x, rect.y, rect.w, rect.h], [0, 287.5, 400, 225]);
  near(C.toVideoNorm(200, 400, rect), [0.5, 0.5]);
  assert.equal(C.toVideoNorm(200, 100, rect), null);  // 余白をタップ
  near(C.fromVideoNorm([0.25, 1], rect), [100, 512.5]);
  near(C.fromVideoNorm(C.toVideoNorm(123, 456, rect), rect), [123, 456]);
});

test('[12] スロー再生用リングバッファ: 古い順に並び、容量を超えたら古いものから上書き', () => {
  const r = new C.RingBuffer(3);
  assert.deepEqual(r.ordered(), []);
  assert.deepEqual([r.push(), r.push()], [0, 1]);
  assert.deepEqual(r.ordered(), [0, 1]);
  assert.deepEqual([r.push(), r.push(), r.push()], [2, 0, 1]);
  assert.deepEqual(r.ordered(), [2, 0, 1]);
  assert.equal(r.size, 3);
  r.clear();
  assert.deepEqual(r.ordered(), []);
  assert.throws(() => new C.RingBuffer(0));
});
