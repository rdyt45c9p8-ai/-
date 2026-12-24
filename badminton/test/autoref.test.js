'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../autoref.js');
const Cam = require('../camera.js');

// 縮めた映像（192x108）を作る: 緑っぽい床、白いライン、暗い人、白いシャトル
const W = 192, H = 108;
function frame({ shuttle, player, lineY = 80 } = {}) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    let c = [60, 110, 80];
    if (y === lineY) c = [235, 235, 235];                       // 床の白いライン（背景）
    if (player && Math.abs(x - player[0]) < 8 && y > player[1] - 30 && y <= player[1]) c = [40, 40, 60];
    if (shuttle && Math.abs(x - shuttle[0]) <= 1 && Math.abs(y - shuttle[1]) <= 1) c = [245, 245, 240];
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  return { width: W, height: H, data: d };
}
function run(seq, opts) {
  let tr = A.createTracker(opts);
  const out = [];
  seq.forEach((f, k) => { const r = A.step(tr, f, k * 33); tr = r.tr; if (r.landing) out.push(r.landing); });
  return out;
}

test('[12.2-3] 飛んできて止まったシャトルの着地を見つける（人が動いていても）', () => {
  const seq = [];
  for (let k = 0; k < 10; k++) seq.push(frame({ player: [20 + k, 100] }));        // 背景を覚える
  // 放物線で右下へ落ちてくる
  const y = (k) => 15 + k * 3 + k * k * 0.12;
  for (let k = 0; k < 14; k++) seq.push(frame({ shuttle: [60 + k * 5, y(k)], player: [30 + k, 100] }));
  const stop = [60 + 13 * 5, Math.round(y(13)) + 2];
  for (let k = 0; k < 15; k++) seq.push(frame({ shuttle: stop, player: [44 + k, 100] }));   // 止まる
  const got = run(seq);
  assert.equal(got.length, 1);
  assert.ok(Math.abs(got[0].x - stop[0]) <= 1.5, 'x ' + got[0].x);
  assert.ok(Math.abs(got[0].y - (stop[1] + 1)) <= 3, 'y ' + got[0].y);
});

test('[12.2-3] 見えなくなっただけ（画面の外・人の陰）は着地にしない', () => {
  const seq = [];
  for (let k = 0; k < 10; k++) seq.push(frame());
  for (let k = 0; k < 10; k++) seq.push(frame({ shuttle: [40 + k * 6, 60 - k * 4] }));   // 上へ飛んで消える
  for (let k = 0; k < 20; k++) seq.push(frame());
  assert.equal(run(seq).length, 0);
  // 人の陰に入って消える（その場に白いものは残らない）
  const s2 = [];
  for (let k = 0; k < 10; k++) s2.push(frame({ player: [120, 100] }));
  for (let k = 0; k < 10; k++) s2.push(frame({ shuttle: [60 + k * 5, 40 + k * 4], player: [120, 100] }));
  for (let k = 0; k < 20; k++) s2.push(frame({ player: [120, 100] }));
  assert.equal(run(s2).length, 0);
});

test('[12.2-3] 照明の変化や手ぶれ（画面全体が変わる）コマは使わない', () => {
  let tr = A.createTracker();
  tr = A.step(tr, frame(), 0).tr;
  const bright = frame(); for (let i = 0; i < bright.data.length; i += 4) { bright.data[i] = bright.data[i + 1] = bright.data[i + 2] = 250; }
  const r = A.step(tr, bright, 33);
  assert.equal(r.skipped, true);
  assert.equal(r.landing, null);
});

test('[12.2-3] イン/アウトの判定（ラインの上はイン、近いと「微妙」）', () => {
  const C = Cam.COURT;
  assert.deepEqual([A.judge([3, 3], 'doubles').inside, A.judge([3, 3], 'doubles').close], [true, false]);
  assert.equal(A.judge([-0.3, 3], 'doubles').inside, false);
  assert.equal(A.judge([-0.3, 3], 'doubles').close, false);
  assert.equal(A.judge([0.2, 3], 'singles').inside, false);               // シングルスのサイドラインの外
  assert.equal(A.judge([0.2, 3], 'doubles').inside, true);
  assert.equal(A.judge([0.01, 3], 'doubles').close, true);                // ラインのすぐ近く
  assert.equal(A.judge([-0.03, 3], 'doubles').inside, true);              // ラインの上（幅4cm）はイン
  assert.equal(A.judge([3, C.length + 0.1], 'doubles', 0.12).close, true);   // 映像の誤差が大きいと微妙
  assert.equal(A.judge([3, 2], 'doubles').side, 'near');
  assert.equal(A.judge([3, 10], 'doubles').side, 'far');
  assert.match(A.describe(A.judge([-0.5, 3], 'doubles')), /^アウト（手前・ラインの外側50cm）/);
});

test('[12.2-3] どちらの得点になりそうか（手前のチームから）', () => {
  // 手前 = Aチーム(0)
  assert.equal(A.suggest({ inside: true, side: 'near' }, 0), 1);          // 手前にイン → 奥(B)の得点
  assert.equal(A.suggest({ inside: false, side: 'near' }, 0), 0);         // 手前にアウト → 手前(A)の得点
  assert.equal(A.suggest({ inside: true, side: 'far' }, 0), 0);
  assert.equal(A.suggest({ inside: false, side: 'far' }, 1), 0);
});

test('[12.2-3] 映像の点 → コート座標（4隅の位置合わせから）', () => {
  const img = [[60, 20], [140, 20], [180, 100], [20, 100]];              // 奥左, 奥右, 手前右, 手前左
  const near = A.imageToCourt(img, [20, 100]);
  assert.ok(Math.hypot(near[0], near[1]) < 1e-6);
  const mid = A.imageToCourt(img, [100, 100]);
  assert.ok(Math.abs(mid[0] - Cam.COURT.width / 2) < 1e-6 && Math.abs(mid[1]) < 1e-6);
  assert.ok(A.metersPerPixel(img, [100, 25]) > A.metersPerPixel(img, [100, 95]));   // 奥ほど1画素が大きい
  const roi = A.roiFor(img, W, H);
  assert.equal(roi.y0, 0);
  assert.ok(roi.x0 < 20 && roi.x1 > 180);
  assert.equal(A.imageToCourt([[0, 0], [1, 0], [0, 1], [1, 1]], [0, 0]), null);     // 4隅がおかしい
});

test('[12.2-3] 人がラインの上を歩いても（ラインが見え隠れしても）着地にしない', () => {
  const seq = [];
  for (let k = 0; k < 60; k++) seq.push(frame({ player: [20 + k * 2, 100] }));
  for (let k = 0; k < 30; k++) seq.push(frame({ player: [140 - k * 3, 95] }));
  assert.equal(run(seq).length, 0);
});

test('[12.2-3] 着地のあとしばらくは次を探さない（同じシャトルを2回数えない）', () => {
  const seq = [];
  for (let k = 0; k < 10; k++) seq.push(frame());
  const y = (k) => 15 + k * 3 + k * k * 0.12;
  for (let k = 0; k < 12; k++) seq.push(frame({ shuttle: [40 + k * 5, y(k)] }));
  const stop = [40 + 11 * 5, Math.round(y(11)) + 2];
  for (let k = 0; k < 40; k++) seq.push(frame({ shuttle: [stop[0] + (k % 2), stop[1]] }));   // その場で少し揺れる
  assert.equal(run(seq).length, 1);
});

test('[12.2-3] 映像のざらつき（ノイズ）があっても、誤検出せず着地を見つける', () => {
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const noisy = (f) => { for (let i = 0; i < f.data.length; i += 4) { const n = Math.round((rnd() - 0.5) * 18); f.data[i] += n; f.data[i + 1] += n; f.data[i + 2] += n; } return f; };
  const quiet = [];
  for (let k = 0; k < 80; k++) quiet.push(noisy(frame({ player: [30 + k, 100] })));
  assert.equal(run(quiet).length, 0);
  const seq = [];
  for (let k = 0; k < 10; k++) seq.push(noisy(frame()));
  const y = (k) => 10 + k * 3 + k * k * 0.12;
  for (let k = 0; k < 12; k++) seq.push(noisy(frame({ shuttle: [150 - k * 6, y(k)] })));
  for (let k = 0; k < 15; k++) seq.push(noisy(frame({ shuttle: [150 - 11 * 6, Math.round(y(11)) + 1] })));
  assert.equal(run(seq).length, 1);
});

test('[12.2-3] ラインを人が速く横切っても、見え隠れするラインをシャトルと間違えない', () => {
  const seq = [];
  for (let k = 0; k < 20; k++) seq.push(frame({ player: [10, 95] }));
  for (let k = 0; k < 50; k++) seq.push(frame({ player: [10 + k * 3.5, 95 - (k % 7)] }));   // 速く動き、上下にも揺れる
  for (let k = 0; k < 50; k++) seq.push(frame({ player: [185 - k * 3.5, 90] }));
  assert.equal(run(seq).length, 0);
});
