/*
 * スマホ審判（バドミントン） 貸切時間モード（13.2-6）
 * コートの残り時間から、収まる試合の形（21点3ゲーム・1ゲームだけ・11点マッチなど）を提案する。画面に依存しない。
 *
 * 目安の考え方
 *  - 1ラリー（サーブから次のサーブまで）を平均25秒とする（仲間内のダブルスの実測に近い値）
 *  - 1ゲームのラリー数は「勝ち点 × 1.65」が平均（負けた側が勝ち点の6〜7割を取る）。
 *    長引いたとき（デュースで2点差）は「勝ち点 × 2 + 1」
 *  - 3ゲームマッチの平均は2.4ゲーム、長引くと3ゲーム
 *  - インターバル（ゲーム中60秒、ゲーム間120秒）も足す
 *
 * ブラウザでは window.BadmintonTimePlan、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonTimePlan = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SEC_PER_RALLY = 25;
  var FORMATS = [
    { points: 21, games: 3 }, { points: 21, games: 1 },
    { points: 15, games: 3 }, { points: 15, games: 1 },
    { points: 11, games: 3 }, { points: 11, games: 1 }
  ];

  function label(f) { return f.points + '点・' + (f.games === 1 ? '1ゲームだけ' : '3ゲームマッチ'); }

  /** 試合にかかる時間（分）。typical: ふつう、long: 長引いたとき */
  function estimate(points, games, secPerRally) {
    var spr = secPerRally || SEC_PER_RALLY;
    var gameTypical = points * 1.65 * spr + 60;
    var gameLong = (points * 2 + 1) * spr + 60;
    var nTypical = games === 1 ? 1 : 2.4, nLong = games === 1 ? 1 : 3;
    return {
      typical: Math.round((gameTypical * nTypical + 120 * (nTypical - 1)) / 60),
      long: Math.round((gameLong * nLong + 120 * (nLong - 1)) / 60)
    };
  }

  /**
   * 残り minutes 分で、どの形が収まるか。
   * 戻り値: [{ points, games, label, typical, long, fit: 'ok'|'maybe'|'no' }]（上ほど長い試合）
   *  ok: 長引いても収まる / maybe: ふつうなら収まる / no: 収まらない
   */
  function suggest(minutes, secPerRally) {
    var m = Number(minutes) || 0;
    return FORMATS.map(function (f) {
      var e = estimate(f.points, f.games, secPerRally);
      return { points: f.points, games: f.games, label: label(f), typical: e.typical, long: e.long,
               fit: e.long <= m ? 'ok' : e.typical <= m ? 'maybe' : 'no' };
    });
  }

  /** いちばんのおすすめ: 長引いても収まる中でいちばん長い形。なければ、ふつうなら収まる形。どれもだめなら null */
  function best(minutes, secPerRally) {
    var list = suggest(minutes, secPerRally);
    var pick = function (fit) {
      var c = list.filter(function (x) { return x.fit === fit; });
      c.sort(function (a, b) { return b.typical - a.typical; });
      return c[0] || null;
    };
    return pick('ok') || pick('maybe');
  }

  /** 残り時間の表示: 「残り 23分」「残り 0:45」「時間です」 */
  function remainText(ms) {
    if (ms <= 0) return '時間です';
    var sec = Math.ceil(ms / 1000);
    if (sec < 60) return '残り 0:' + (sec < 10 ? '0' : '') + sec;
    return '残り ' + Math.ceil(sec / 60) + '分';
  }

  /**
   * 知らせるタイミング。warned = { five, end } はもう知らせたか。
   * 戻り値: 'five'（5分前）| 'end'（時間）| null
   */
  function alertDue(ms, warned) {
    warned = warned || {};
    if (ms <= 0 && !warned.end) return 'end';
    if (ms > 0 && ms <= 5 * 60000 && !warned.five) return 'five';
    return null;
  }

  return {
    SEC_PER_RALLY: SEC_PER_RALLY,
    FORMATS: FORMATS,
    estimate: estimate,
    suggest: suggest,
    best: best,
    remainText: remainText,
    alertDue: alertDue
  };
});
