/*
 * スマホ審判（バドミントン） カメラによる自動判定（企画書 12.2-3。実験的・精度の保証なし）。画面に依存しない。
 *
 * しくみ（機械学習を使わない、軽い画像処理）:
 *  1. 小さく縮めた映像で、背景（ゆっくり更新する平均）と前のコマを覚えておく
 *  2. 「白っぽい」かつ「前のコマから動いた」小さなかたまりをシャトルの候補にする（人の体は大きいので除く）
 *  3. 候補をコマごとにつないで軌跡にする
 *  4. 軌跡が下向きに動いたあと止まり、その場所に白いもの（背景にないもの）が残っていたら「着地」
 *  5. 着地点をコート座標に直し、イン/アウトと、ラインまでの距離を出す。ラインに近いときは「微妙」
 *
 * 判定は「補助」で、得点は人がボタンで入れる（企画書 12.2-3）。
 * ブラウザでは window.BadmintonAutoRef、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./camera.js'));
  else root.BadmintonAutoRef = factory(root.BadmintonCamera);
})(typeof self !== 'undefined' ? self : this, function (Cam) {
  'use strict';

  var DEFAULTS = {
    white: 165,          // これより明るい
    chroma: 45,          // 色みがこれより少ない（白〜灰色）
    motion: 22,          // 前のコマとの明るさの差
    fg: 28,              // 背景との明るさの差
    minArea: 1,
    maxArea: 60,         // 縮めた映像（幅320）での画素数。これより大きいかたまりは人や物
    maxCandidates: 6,    // これより候補が多いコマは、手ぶれや照明の変化とみなして使わない
    maxJump: 0.18,       // 1コマで動ける距離（映像の幅に対する割合）
    lostMs: 450,         // これだけ見えなければ軌跡を捨てる
    minTrack: 4,         // 着地とみなすのに必要な軌跡の点数
    minSpeed: 0.012,     // 軌跡のどこかで、1コマ(33ms)あたり映像の幅のこの割合より速く動いていること（人の影や、人が離れて見えたラインを除く）
    maxTracks: 6,
    nearMoved: 14,       // 候補のまわり 7x7 で、白くないのに動いた画素がこれより多ければ人のそば
    settleMs: 250,       // 止まってから白いものが残っている時間
    bgAlpha: 0.04,       // 背景の更新の速さ
    swRise: 0.03,
    swAlpha: 0.005,      // 「ずっと白い場所（ラインなど）」の覚え方の速さ。人が上を通っても数秒は忘れない
    cooldownMs: 1500     // 着地のあと、次の着地を探さない時間
  };

  function lumAt(d, i) { return (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; }
  function isWhite(d, i, o) {
    var r = d[i], g = d[i + 1], b = d[i + 2];
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return lumAt(d, i) >= o.white && mx - mn <= o.chroma;
  }

  /** roi: 調べる範囲 {x0,y0,x1,y1}（画素）。null なら全体 */
  function createTracker(opts) {
    var o = {};
    for (var k in DEFAULTS) o[k] = (opts && opts[k] != null) ? opts[k] : DEFAULTS[k];
    return { o: o, w: 0, h: 0, bg: null, prev: null, sw: null, tracks: [], cooldownUntil: 0, frames: 0 };
  }
  function reset(tr) { tr.w = 0; tr.bg = null; tr.prev = null; tr.sw = null; tr.tracks = []; }

  /** 2値の画像からかたまりを探す（4近傍）。{x, y(下端), cx, cy, area} の配列 */
  function blobs(mask, w, h, roi, maxArea) {
    var seen = new Uint8Array(w * h), out = [], stack = [];
    for (var y = roi.y0; y < roi.y1; y++) {
      for (var x = roi.x0; x < roi.x1; x++) {
        var p = y * w + x;
        if (!mask[p] || seen[p]) continue;
        var area = 0, sx = 0, sy = 0, maxY = 0, big = false;
        stack.length = 0; stack.push(p); seen[p] = 1;
        while (stack.length) {
          var q = stack.pop(), qx = q % w, qy = (q - qx) / w;
          area++; sx += qx; sy += qy; if (qy > maxY) maxY = qy;
          if (area > maxArea) big = true;
          var nb = [q - 1, q + 1, q - w, q + w];
          for (var k = 0; k < 4; k++) {
            var n = nb[k];
            if (n < 0 || n >= w * h) continue;
            if ((k === 0 && qx === 0) || (k === 1 && qx === w - 1)) continue;
            var nx = n % w, ny = (n - nx) / w;
            if (nx < roi.x0 || nx >= roi.x1 || ny < roi.y0 || ny >= roi.y1) continue;
            if (mask[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
          }
        }
        if (!big) out.push({ cx: sx / area, cy: sy / area, bottom: maxY, area: area });
      }
    }
    return out;
  }

  /** 点 (x,y) のまわり r 画素に、白くて背景と違う画素があるか */
  function whiteStays(tr, d, x, y, r) {
    var o = tr.o, w = tr.w, h = tr.h, n = 0;
    for (var yy = Math.max(0, Math.round(y) - r); yy <= Math.min(h - 1, Math.round(y) + r); yy++) {
      for (var xx = Math.max(0, Math.round(x) - r); xx <= Math.min(w - 1, Math.round(x) + r); xx++) {
        var p = yy * w + xx, i = p * 4;
        if (tr.sw[p] < 0.5 && isWhite(d, i, o) && Math.abs(lumAt(d, i) - tr.bg[p]) >= o.fg) n++;
      }
    }
    return n > 0;
  }

  /**
   * 1コマ分を処理する。frame: { width, height, data: RGBA }, t: ミリ秒, roi: {x0,y0,x1,y1} または null
   * 戻り値: { tr, landing: { x, y, t } | null, candidates: n, skipped: bool }
   *  x, y は着地点（縮めた映像の画素。シャトルの下端）
   */
  function step(tr, frame, t, roi) {
    var o = tr.o, w = frame.width, h = frame.height, d = frame.data, N = w * h;
    tr.frames++;
    if (tr.w !== w || tr.h !== h || !tr.bg) {
      tr.w = w; tr.h = h; tr.bg = new Float32Array(N); tr.prev = new Uint8Array(N); tr.sw = new Float32Array(N); tr.prev2 = new Uint8Array(N); tr.tracks = [];
      for (var p0 = 0; p0 < N; p0++) { var l0 = lumAt(d, p0 * 4); tr.bg[p0] = l0; tr.prev[p0] = l0; tr.sw[p0] = isWhite(d, p0 * 4, o) ? 1 : 0; tr.prev2[p0] = l0; }
      return { tr: tr, landing: null, candidates: 0, skipped: true };
    }
    var R = roi ? { x0: Math.max(0, roi.x0 | 0), y0: Math.max(0, roi.y0 | 0), x1: Math.min(w, Math.ceil(roi.x1)), y1: Math.min(h, Math.ceil(roi.y1)) }
                : { x0: 0, y0: 0, x1: w, y1: h };
    var mask = new Uint8Array(N), movedMap = new Uint8Array(N), changed = 0;
    for (var p = 0; p < N; p++) {
      var i = p * 4, l = lumAt(d, i);
      var moved = Math.abs(l - tr.prev[p]) >= o.motion;
      if (moved) { changed++; movedMap[p] = 1; }
      if (moved && tr.sw[p] < 0.5 && isWhite(d, i, o) && Math.abs(l - tr.bg[p]) >= o.fg) mask[p] = 1;
    }
    var landing = null, skipped = false, cands = [];
    // 画面の大部分が変わった（手ぶれ・照明）ときは使わない
    if (changed > N * 0.3) skipped = true;
    else cands = blobs(mask, w, h, R, o.maxArea).filter(function (c) {
      // 大きく動くもの（人）のすぐそばの白い点は、人が離れて見えたラインなどなので除く
      var n = 0, r = 3, cx = Math.round(c.cx), cy = Math.round(c.cy);
      for (var yy = Math.max(0, cy - r); yy <= Math.min(h - 1, cy + r); yy++)
        for (var xx = Math.max(0, cx - r); xx <= Math.min(w - 1, cx + r); xx++) {
          var q = yy * w + xx;
          if (movedMap[q] && !mask[q]) n++;
        }
      return n <= o.nearMoved;
    });
    if (cands.length > o.maxCandidates) { skipped = true; cands = []; }

    if (!skipped) {
      // 候補を、予測した位置がいちばん近い軌跡につなぐ（同時に複数の軌跡を追う）
      var used = {};
      cands.forEach(function (c) {
        var bestTr = null, best = o.maxJump * w;
        tr.tracks.forEach(function (k) {
          if (used[k.id]) return;
          var last = k.pts[k.pts.length - 1];
          if (t - last.t > o.lostMs) return;
          var prev2 = k.pts[k.pts.length - 2], px = last.x, py = last.y;
          if (prev2) { var f = (t - last.t) / Math.max(1, last.t - prev2.t); px += (last.x - prev2.x) * f; py += (last.y - prev2.y) * f; }
          var dd = Math.hypot(c.cx - px, c.cy - py);
          if (dd < best) { best = dd; bestTr = k; }
        });
        if (!bestTr) {
          bestTr = { id: tr.frames + ':' + c.cx.toFixed(1) + ',' + c.cy.toFixed(1), pts: [], pending: null };
          tr.tracks.push(bestTr);
          if (tr.tracks.length > o.maxTracks) tr.tracks.shift();
        }
        used[bestTr.id] = true;
        bestTr.pts.push({ x: c.cx, y: c.cy, bottom: c.bottom, t: t });
        if (bestTr.pts.length > 60) bestTr.pts.shift();
        bestTr.pending = null;
      });
      // 今回見えなかった軌跡: 下向きに速く動いてきて、その場に白いものが残っていれば着地
      tr.tracks = tr.tracks.filter(function (k) {
        if (landing) return true;
        if (used[k.id]) {
          // 見えているが、その場でほとんど動かなくなった（着地して小さく揺れている）
          var st = settled(k.pts, t - o.settleMs, 2.5);
          if (st && t >= tr.cooldownUntil && st.before.length >= o.minTrack && descending(st.before) && fastEnough(st.before, o.minSpeed * w / 33)) {
            landing = { x: st.at.x, y: st.at.bottom, t: st.at.t };
            tr.cooldownUntil = t + o.cooldownMs;
            return false;
          }
          return true;
        }
        var lt = k.pts[k.pts.length - 1];
        if (!k.pending && t >= tr.cooldownUntil && k.pts.length >= o.minTrack && descending(k.pts) &&
            fastEnough(k.pts, o.minSpeed * w / 33) && whiteStays(tr, d, lt.x, lt.bottom, 2)) {
          k.pending = { x: lt.x, y: lt.bottom, since: t, tLand: lt.t };
        }
        if (k.pending) {
          if (!whiteStays(tr, d, k.pending.x, k.pending.y, 2)) { k.pending = null; return t - lt.t <= o.lostMs; }
          if (t - k.pending.since >= o.settleMs) {
            landing = { x: k.pending.x, y: k.pending.y, t: k.pending.tLand };
            tr.cooldownUntil = t + o.cooldownMs;
            return false;
          }
          return true;
        }
        return t - lt.t <= o.lostMs;
      });
      if (landing) tr.tracks = [];
    }
    // 背景と前のコマを更新（着地を待っている間は、その周りの背景を変えない）
    for (var q = 0; q < N; q++) {
      var lq = lumAt(d, q * 4);
      tr.prev[q] = lq;
      if (!mask[q]) tr.bg[q] += (lq - tr.bg[q]) * o.bgAlpha;
      // 白くて動かない場所は早めに覚え（起動時に人が立っていたラインも、見えてから約1秒で覚える）、白くなくなったらゆっくり忘れる
      if (isWhite(d, q * 4, o)) { if (Math.abs(lq - tr.prev2[q]) < o.motion) tr.sw[q] += (1 - tr.sw[q]) * o.swRise; }
      else tr.sw[q] -= tr.sw[q] * o.swAlpha;
      tr.prev2[q] = lq;
    }
    return { tr: tr, landing: landing, candidates: cands.length, skipped: skipped };
  }

  /** 時刻 since 以降の点がすべて半径 r 画素に収まっていれば { at: 止まった最初の点, before: それまでの軌跡 } */
  function settled(pts, since, r) {
    var first = -1;
    for (var i = 0; i < pts.length; i++) if (pts[i].t <= since) first = i;
    if (first < 0) return null;
    var c = pts[first];
    for (var j = first + 1; j < pts.length; j++) if (Math.hypot(pts[j].x - c.x, pts[j].y - c.y) > r) return null;
    // 止まり始めの点までさかのぼる
    var s0 = first;
    while (s0 > 0 && Math.hypot(pts[s0 - 1].x - c.x, pts[s0 - 1].y - c.y) <= r) s0--;
    if (s0 === 0) return null;
    return { at: pts[s0], before: pts.slice(0, s0 + 1) };
  }
  /** 軌跡のどこかで、速さ（画素/ms）が v を超えたか */
  function fastEnough(pts, v) {
    for (var i = 1; i < pts.length; i++) {
      var dt = pts[i].t - pts[i - 1].t;
      if (dt > 0 && Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y) / dt >= v) return true;
    }
    return false;
  }
  /** 軌跡の終わりが下向き（画面の下へ）か、ほぼ止まっているか */
  function descending(track) {
    var n = track.length, a = track[Math.max(0, n - 4)], b = track[n - 1];
    return b.y - a.y >= -0.5;
  }

  // ---------- 判定 ----------
  /** 映像の4隅（CORNERS と同じ順・画素）から、映像の点 → コート座標（m） */
  function imageToCourt(imagePts, p) {
    if (!Cam.isConvexQuad(imagePts)) return null;
    var H = Cam.solveHomography(imagePts, Cam.CORNERS);
    return H ? Cam.applyHomography(H, p) : null;
  }
  /** 映像の1画素がその場所で何メートルにあたるか（判定の誤差の目安） */
  function metersPerPixel(imagePts, p) {
    var a = imageToCourt(imagePts, p), b = imageToCourt(imagePts, [p[0] + 1, p[1]]), c = imageToCourt(imagePts, [p[0], p[1] + 1]);
    if (!a || !b || !c) return Infinity;
    return Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));
  }

  /**
   * コート座標 [x, y]（m）がインかアウトか。type: 'singles' | 'doubles'
   * 戻り値: { inside, margin(m: 内側が正), close: ラインに近く判定が怪しい, side: 'near' | 'far' }
   * ラインの上はイン（ラインはコートの一部）。uncertainty: 誤差の目安（m）
   */
  function judge(pt, type, uncertainty) {
    var C = Cam.COURT, s = type === 'singles' ? (C.width - C.singlesWidth) / 2 : 0;
    var x0 = s, x1 = C.width - s, y0 = 0, y1 = C.length;
    var x = pt[0], y = pt[1];
    var dx = Math.min(x - x0, x1 - x), dy = Math.min(y - y0, y1 - y);
    var margin;
    if (dx >= 0 && dy >= 0) margin = Math.min(dx, dy);
    else margin = -Math.hypot(Math.min(dx, 0), Math.min(dy, 0));
    var tol = 0.04 + Math.max(0, uncertainty || 0);   // ラインの幅 4cm ＋ 映像の誤差
    return { inside: margin >= -0.04, margin: margin, close: Math.abs(margin + 0.02) <= tol,
             side: y < Cam.NET_Y ? 'near' : 'far' };
  }

  /**
   * 着地から、どちらの得点になりそうか。nearTeam: 手前のコートにいるチーム（0/1）
   * 手前に落ちた = 奥のチームが打った、とみなす（ネットに当たって落ちた場合などは外れる）
   *  イン → 打った側（落ちたのと反対側）の得点 / アウト → 落ちた側の得点
   */
  function suggest(result, nearTeam) {
    var landedTeam = result.side === 'near' ? nearTeam : 1 - nearTeam;
    return result.inside ? 1 - landedTeam : landedTeam;
  }

  function describe(result) {
    var cm = Math.round(Math.abs(result.margin) * 100);
    var where = result.side === 'near' ? '手前' : '奥';
    if (result.close) return '微妙（' + where + '・ラインから' + cm + 'cm）。スロー再生で確認してください';
    return (result.inside ? 'イン' : 'アウト') + '（' + where + '・ライン' + (result.inside ? 'の内側' : 'の外側') + cm + 'cm）';
  }

  /** 調べる範囲: コートを外側に margin(m) 広げた四角形を映像に写し、その上（空中）も含める */
  function roiFor(imagePts, w, h, margin) {
    if (!Cam.isConvexQuad(imagePts)) return null;
    var H = Cam.solveHomography(Cam.CORNERS, imagePts);
    if (!H) return null;
    var C = Cam.COURT, m = margin == null ? 1.5 : margin;
    var pts = [[-m, -m], [C.width + m, -m], [C.width + m, C.length + m], [-m, C.length + m]]
      .map(function (p) { return Cam.applyHomography(H, p); }).filter(Boolean);
    if (pts.length < 4) return { x0: 0, y0: 0, x1: w, y1: h };
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    return { x0: Math.max(0, Math.min.apply(null, xs)), x1: Math.min(w, Math.max.apply(null, xs)),
             y0: 0, y1: Math.min(h, Math.max.apply(null, ys)) };
  }

  return {
    DEFAULTS: DEFAULTS, createTracker: createTracker, reset: reset, step: step, blobs: blobs,
    imageToCourt: imageToCourt, metersPerPixel: metersPerPixel, judge: judge, suggest: suggest,
    describe: describe, roiFor: roiFor
  };
});
