/*
 * スマホ審判（バドミントン） ネットなしラリーモード（フェーズ3-1）。画面に依存しない。
 *
 *  - 続いたラリーの回数を数え、途切れたら1回分の記録にする（最高記録・平均）
 *  - 数え方は2つ: 打つたびに画面をタップ / マイクで打球音を数える（自動）
 *  - 打球音の検出: 音の大きさが「まわりの雑音の何倍か」で判定し、連続して数えすぎないよう間をあける。
 *    しばらく音がなければ「途切れた」とみなす
 *
 * ブラウザでは window.BadmintonRally、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonRally = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_RECORDS = 50;

  // ---------- 回数 ----------
  function createSession() { return { count: 0, attempts: [], best: 0, past: [] }; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function hit(s) {
    var n = clone(s);
    n.past = (s.past || []).concat([{ count: s.count, attempts: s.attempts.length }]).slice(-50);
    n.count++;
    return n;
  }
  /** 途切れた: 今の回数を記録して0に戻す（0回は記録しない） */
  function miss(s) {
    var n = clone(s);
    if (s.count > 0) {
      n.past = (s.past || []).concat([{ count: s.count, attempts: s.attempts.length }]).slice(-50);
      n.attempts.push(s.count);
      n.best = Math.max(s.best, s.count);
    }
    n.count = 0;
    return n;
  }
  /** 1つ前に戻す（数えすぎ・途切れの間違いを直す） */
  function undo(s) {
    if (!s.past || !s.past.length) return s;
    var n = clone(s), last = n.past.pop();
    n.count = last.count;
    n.attempts = n.attempts.slice(0, last.attempts);
    n.best = n.attempts.reduce(function (m, x) { return Math.max(m, x); }, 0);
    return n;
  }
  function stats(s) {
    var a = s.attempts, total = a.reduce(function (x, y) { return x + y; }, 0);
    return { attempts: a.length, best: Math.max(s.best, s.count), avg: a.length ? Math.round(total / a.length * 10) / 10 : 0,
             total: total + s.count, current: s.count };
  }
  /** 読み上げる区切り: 10回ごと、または最高記録を超えたとき。なければ null */
  function milestone(s) {
    if (s.count > 0 && s.best > 0 && s.count === s.best + 1) return { type: 'best', count: s.count };
    if (s.count > 0 && s.count % 10 === 0) return { type: 'ten', count: s.count };
    return null;
  }

  // ---------- 打球音の検出 ----------
  /**
   * opts: { ratio: 雑音の何倍で「音」とするか, floor: 最低の大きさ(0〜1), gapMs: 次の音まで最低あける時間, idleMs: 途切れとみなす無音 }
   */
  function createDetector(opts) {
    opts = opts || {};
    return { ratio: opts.ratio || 4, floor: opts.floor || 0.06, gapMs: opts.gapMs || 280, idleMs: opts.idleMs || 3500,
             noise: 0.01, lastHit: null, armed: true };
  }
  /**
   * 音の大きさ level（0〜1。短い区間のピーク）を時刻 t(ms) に入れる。
   * 戻り値: { det, hit: 打球音だった, idle: しばらく音がなく途切れた }
   */
  function feed(det, level, t) {
    var d = Object.assign({}, det);
    var thr = Math.max(d.floor, d.noise * d.ratio);
    var isHit = false, idle = false;
    if (level >= thr && d.armed && (d.lastHit == null || t - d.lastHit >= d.gapMs)) {
      isHit = true; d.lastHit = t; d.armed = false;
    }
    if (level < thr * 0.6) d.armed = true;                       // 一度静かになってから次を数える
    if (!isHit) d.noise = d.noise * 0.97 + Math.min(level, thr) * 0.03;   // 雑音の大きさを追う（音そのものは入れない）
    if (d.lastHit != null && !isHit && t - d.lastHit >= d.idleMs) { idle = true; d.lastHit = null; }
    return { det: d, hit: isHit, idle: idle };
  }

  // ---------- 記録 ----------
  function record(s, date, mode) {
    var st = stats(miss(s));
    return { date: (date instanceof Date ? date : new Date(date)).toISOString(), best: st.best, attempts: st.attempts,
             avg: st.avg, mode: mode === 'mic' ? 'mic' : 'tap' };
  }
  function addRecord(list, rec) {
    if (!rec || !rec.attempts) return (list || []).slice();
    return [rec].concat(list || []).slice(0, MAX_RECORDS);
  }
  function parseRecords(json) {
    try {
      var a = JSON.parse(json);
      return Array.isArray(a) ? a.filter(function (r) { return r && typeof r.best === 'number'; }).slice(0, MAX_RECORDS) : [];
    } catch (e) { return []; }
  }
  function allTimeBest(list) { return (list || []).reduce(function (m, r) { return Math.max(m, r.best || 0); }, 0); }

  return {
    MAX_RECORDS: MAX_RECORDS,
    createSession: createSession, hit: hit, miss: miss, undo: undo, stats: stats, milestone: milestone,
    createDetector: createDetector, feed: feed,
    record: record, addRecord: addRecord, parseRecords: parseRecords, allTimeBest: allTimeBest
  };
});
