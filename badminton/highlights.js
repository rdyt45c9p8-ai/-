/*
 * スマホ審判（バドミントン） ハイライト（13.3-8）の判定。画面・カメラに依存しない。
 *
 *  - 長いラリー: 点数入力の間隔からラリーの長さを推定する。
 *      20秒以上、または（12秒以上で、最近のラリーの中央値の2倍以上）
 *      インターバル・ゲームの切れ目・取り消しをはさんだ間隔は数えない
 *  - 逆転: そのゲームで5点以上リードされていた側が、リードを奪った点（ゲームごと・チームごとに1回）
 *  - デュースからの決着: 両方が「勝ち点 - 1」（21点なら20点）以上になってから決まったゲーム
 *
 * 録画（カメラ）があるときは、画面側がこの判定を使って該当部分の映像を残す。
 * ブラウザでは window.BadmintonHighlights、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonHighlights = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var LONG_MS = 20000;
  var LONG_MIN_MS = 12000;
  var COMEBACK = 5;
  var MAX_EVENTS = 20;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function createTracker() {
    return { lastAt: null, skip: true, rallies: [], maxBehind: [0, 0], cameBack: [false, false], events: [] };
  }

  function median(a) {
    if (!a.length) return 0;
    var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function pointsPlayed(state) {
    var n = state.score[0] + state.score[1];
    state.games.forEach(function (g) { n += g.score[0] + g.score[1]; });
    return n;
  }

  /**
   * 1点入ったときに呼ぶ。prev: 入る前の状態、next: 入った後の状態、now: 時刻(ms)
   * 戻り値: { tracker, tags: [{ type, ... }], ms（推定したラリーの長さ。分からなければ null） }
   */
  function onPoint(tracker, prev, next, now) {
    var t = clone(tracker || createTracker());
    var ev = next.lastEvent || {};
    var team = ev.team;
    var ms = (t.lastAt != null && !t.skip) ? now - t.lastAt : null;
    var tags = [];

    // 長いラリー
    if (ms != null && ms > 0 && ms < 10 * 60000) {
      var med = median(t.rallies);
      if (ms >= LONG_MS || (ms >= LONG_MIN_MS && t.rallies.length >= 4 && ms >= 2 * med)) {
        tags.push({ type: 'long', sec: Math.round(ms / 1000) });
      }
      t.rallies.push(ms);
      if (t.rallies.length > 15) t.rallies.shift();
    }

    // 逆転（この点を入れる前の点差で判定）
    var score = ev.gameScore || next.score;           // ゲームが終わった点は終わったときの点数
    var before = prev.score;
    [0, 1].forEach(function (x) {
      t.maxBehind[x] = Math.max(t.maxBehind[x], before[1 - x] - before[x], score[1 - x] - score[x]);
    });
    if ((team === 0 || team === 1) && !t.cameBack[team] && t.maxBehind[team] >= COMEBACK &&
        score[team] > score[1 - team] && before[team] <= before[1 - team]) {
      t.cameBack[team] = true;
      tags.push({ type: 'comeback', from: t.maxBehind[team] });
    }

    // デュースからの決着
    if (ev.type === 'gameEnd' || ev.type === 'matchEnd') {
      var need = next.rules.pointsToWin - 1;
      if (score[0] >= need && score[1] >= need) tags.push({ type: 'deuce' });
      t.maxBehind = [0, 0]; t.cameBack = [false, false];
    }

    if (tags.length) {
      t.events.push({ game: prev.gameNumber, score: score.slice(), team: team, n: pointsPlayed(next), tags: tags });
      if (t.events.length > MAX_EVENTS) t.events.shift();
    }
    t.lastAt = now;
    // インターバル・ゲームの切れ目をはさむ次の間隔は数えない
    t.skip = !!(ev.interval || ev.type === 'gameEnd' || ev.type === 'matchEnd');
    return { tracker: t, tags: tags, ms: ms };
  }

  /** 取り消したとき: 取り消した点のハイライトを外し、次の間隔は数えない */
  function onUndo(tracker, state, now) {
    var t = clone(tracker || createTracker());
    var n = pointsPlayed(state);
    t.events = t.events.filter(function (e) { return e.n <= n; });
    t.lastAt = now; t.skip = true;
    return t;
  }

  /** インターバル明けなど、ここから計り直すとき */
  function restart(tracker, now) {
    var t = clone(tracker || createTracker());
    t.lastAt = now; t.skip = false;
    return t;
  }

  function tagLabel(tag) {
    if (tag.type === 'long') return '長いラリー（' + tag.sec + '秒）';
    if (tag.type === 'comeback') return '逆転（' + tag.from + '点差から）';
    if (tag.type === 'deuce') return 'デュースからの決着';
    return '';
  }

  /** 「第1ゲーム 18-16 長いラリー（24秒）・逆転（5点差から）」 */
  function eventLabel(e) {
    return '第' + e.game + 'ゲーム ' + e.score[0] + '-' + e.score[1] + ' ' + e.tags.map(tagLabel).join('・');
  }

  /** 録画から残す長さ（秒）: 推定ラリー + 前後の余裕。最大 maxSec */
  function clipSeconds(ms, maxSec) {
    var sec = ms ? ms / 1000 + 2 : 8;
    return Math.max(4, Math.min(maxSec || 10, sec));
  }

  return {
    LONG_MS: LONG_MS, COMEBACK: COMEBACK,
    createTracker: createTracker, onPoint: onPoint, onUndo: onUndo, restart: restart,
    tagLabel: tagLabel, eventLabel: eventLabel, clipSeconds: clipSeconds
  };
});
