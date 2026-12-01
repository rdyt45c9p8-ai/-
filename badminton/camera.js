/*
 * スマホ審判（バドミントン） カメラの仮想ネット・コート計算（企画書 第12章）
 * 画面やカメラには触れない純粋な計算だけ。
 *
 *  - コート座標（メートル）: x = 0〜6.10（幅）、y = 0〜13.40（長さ）。y = 0 が手前のエンドライン、
 *    y = 6.70 がネット。
 *  - 地面の4隅（奥左・奥右・手前右・手前左）を画面でタップ → 射影変換（ホモグラフィ）を求め、
 *    コートのラインを映像の上に描く。
 *  - ネットの高さは地面の変換だけでは決まらないため、ネット位置での「1mあたりの画素数」から
 *    真上に伸ばした目安として描く（カメラがほぼ水平に立っている前提）。
 *
 * ブラウザでは window.BadmintonCamera、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonCamera = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** BWF の公式寸法（メートル） */
  var COURT = {
    length: 13.40,
    width: 6.10,             // ダブルスの幅
    singlesWidth: 5.18,
    shortService: 1.98,      // ネットからショートサービスラインまで
    longServiceDoubles: 0.76, // エンドラインからダブルスのロングサービスラインまで
    netHeight: 1.55          // ポストでの高さ（中央は 1.524）
  };
  var NET_Y = COURT.length / 2;
  var SINGLES_IN = (COURT.width - COURT.singlesWidth) / 2; // 0.46

  /** タップする順番（コート座標）: 奥左 → 奥右 → 手前右 → 手前左 */
  var CORNERS = [[0, COURT.length], [COURT.width, COURT.length], [COURT.width, 0], [0, 0]];
  var CORNER_LABELS = ['奥の左の角', '奥の右の角', '手前の右の角', '手前の左の角'];

  /**
   * コートのライン。kind: 'boundary'（その種目のイン/アウトの境界）| 'line'（その他）
   */
  function courtLines(type) {
    var L = COURT.length, W = COURT.width, s = SINGLES_IN;
    var sf = NET_Y - COURT.shortService, sb = NET_Y + COURT.shortService; // 4.72, 8.68
    var lf = COURT.longServiceDoubles, lb = L - COURT.longServiceDoubles; // 0.76, 12.64
    var singles = type === 'singles';
    var seg = function (a, b, boundary) { return { a: a, b: b, kind: boundary ? 'boundary' : 'line' }; };
    return [
      // エンドライン（両種目の境界）
      seg([0, 0], [W, 0], true),
      seg([0, L], [W, L], true),
      // ダブルスのサイドライン
      seg([0, 0], [0, L], !singles),
      seg([W, 0], [W, L], !singles),
      // シングルスのサイドライン
      seg([s, 0], [s, L], singles),
      seg([W - s, 0], [W - s, L], singles),
      // ショートサービスライン
      seg([0, sf], [W, sf], false),
      seg([0, sb], [W, sb], false),
      // ダブルスのロングサービスライン
      seg([0, lf], [W, lf], false),
      seg([0, lb], [W, lb], false),
      // センターライン（ショートサービスラインからエンドラインまで）
      seg([W / 2, 0], [W / 2, sf], false),
      seg([W / 2, sb], [W / 2, L], false)
    ];
  }

  /** 8元連立一次方程式をガウスの消去法で解く。解けなければ null */
  function solve(A, b) {
    var n = b.length, M = A.map(function (row, i) { return row.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var piv = c;
      for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-12) return null;
      var tmp = M[c]; M[c] = M[piv]; M[piv] = tmp;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === c) continue;
        var f = M[r2][c] / M[c][c];
        for (var k = c; k <= n; k++) M[r2][k] -= f * M[c][k];
      }
    }
    return M.map(function (row, i) { return row[n] / row[i]; });
  }

  /** 4点の対応 src[i] → dst[i] から射影変換 H（長さ9、h33=1）を求める。退化していれば null */
  function solveHomography(src, dst) {
    if (!src || !dst || src.length !== 4 || dst.length !== 4) return null;
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    var h = solve(A, b);
    if (!h || h.some(function (n) { return !isFinite(n); })) return null;
    return h.concat([1]);
  }

  /** 点 p に H を適用。無限遠（カメラの後ろ側）なら null */
  function applyHomography(H, p) {
    var x = p[0], y = p[1];
    var w = H[6] * x + H[7] * y + H[8];
    if (Math.abs(w) < 1e-12) return null;
    return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
  }

  /** 4点が凸四角形をなすか（順番どおりにタップされたか。時計回り・反時計回りどちらでも可） */
  function isConvexQuad(pts) {
    if (!pts || pts.length !== 4) return false;
    var sign = 0;
    for (var i = 0; i < 4; i++) {
      var a = pts[i], b = pts[(i + 1) % 4], c = pts[(i + 2) % 4];
      var cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(cross) < 1e-9) return false;
      var s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s; else if (s !== sign) return false;
    }
    return true;
  }

  /** 線分の両端がカメラの前にあるか（w の符号が四隅と同じか） */
  function sameSide(H, p, refSign) {
    var w = H[6] * p[0] + H[7] * p[1] + H[8];
    return w * refSign > 0;
  }

  /**
   * 画面上の4隅（CORNERS と同じ順、画素）からコートとネットの描画位置を求める。
   * 4隅が不正なら null。
   */
  function projectCourt(imagePts, type) {
    if (!isConvexQuad(imagePts)) return null;
    var H = solveHomography(CORNERS, imagePts);
    if (!H) return null;
    var refSign = H[6] * CORNERS[0][0] + H[7] * CORNERS[0][1] + H[8] > 0 ? 1 : -1;
    var lines = [];
    courtLines(type).forEach(function (l) {
      if (!sameSide(H, l.a, refSign) || !sameSide(H, l.b, refSign)) return;
      var a = applyHomography(H, l.a), b = applyHomography(H, l.b);
      if (a && b) lines.push({ a: a, b: b, kind: l.kind });
    });
    return { H: H, lines: lines, net: netQuad(H) };
  }

  /**
   * ネットの面（目安）。地面上のネット線（ポスト間）から、そこでの1mあたりの画素数 ×
   * ネットの高さだけ画面の真上に伸ばした四角形。[左下, 右下, 右上, 左上]
   */
  function netQuad(H) {
    var l = applyHomography(H, [0, NET_Y]), r = applyHomography(H, [COURT.width, NET_Y]);
    if (!l || !r) return null;
    var pxPerM = Math.hypot(r[0] - l[0], r[1] - l[1]) / COURT.width;
    var h = pxPerM * COURT.netHeight;
    return [l, r, [r[0], r[1] - h], [l[0], l[1] - h]];
  }

  /**
   * object-fit: contain で表示した映像の、要素内での表示範囲。
   * ew, eh: 要素の大きさ / vw, vh: 映像の大きさ
   */
  function contentRect(ew, eh, vw, vh) {
    if (!(ew > 0 && eh > 0 && vw > 0 && vh > 0)) return { x: 0, y: 0, w: ew || 0, h: eh || 0 };
    var s = Math.min(ew / vw, eh / vh);
    var w = vw * s, h = vh * s;
    return { x: (ew - w) / 2, y: (eh - h) / 2, w: w, h: h };
  }
  /** 要素内の点（画素）→ 映像に対する割合（0〜1）。映像の外なら null */
  function toVideoNorm(px, py, rect) {
    var u = (px - rect.x) / rect.w, v = (py - rect.y) / rect.h;
    if (!(u >= 0 && u <= 1 && v >= 0 && v <= 1)) return null;
    return [u, v];
  }
  /** 映像に対する割合 → 要素内の点（画素） */
  function fromVideoNorm(p, rect) { return [rect.x + p[0] * rect.w, rect.y + p[1] * rect.h]; }

  /**
   * スロー再生用のリングバッファ（コマの置き場所の番号だけを管理）。
   * push() は次に書き込む場所の番号を返す。ordered() は古い順の番号。
   */
  function RingBuffer(capacity) {
    if (!(capacity > 0)) throw new Error('capacity は1以上');
    this.capacity = capacity;
    this.next = 0;
    this.size = 0;
  }
  RingBuffer.prototype.push = function () {
    var slot = this.next;
    this.next = (this.next + 1) % this.capacity;
    if (this.size < this.capacity) this.size++;
    return slot;
  };
  RingBuffer.prototype.ordered = function () {
    var out = [], start = (this.next - this.size + this.capacity) % this.capacity;
    for (var i = 0; i < this.size; i++) out.push((start + i) % this.capacity);
    return out;
  };
  RingBuffer.prototype.clear = function () { this.next = 0; this.size = 0; };

  return {
    COURT: COURT,
    NET_Y: NET_Y,
    CORNERS: CORNERS,
    CORNER_LABELS: CORNER_LABELS,
    courtLines: courtLines,
    solveHomography: solveHomography,
    applyHomography: applyHomography,
    isConvexQuad: isConvexQuad,
    projectCourt: projectCourt,
    netQuad: netQuad,
    contentRect: contentRect,
    toVideoNorm: toVideoNorm,
    fromVideoNorm: fromVideoNorm,
    RingBuffer: RingBuffer
  };
});
