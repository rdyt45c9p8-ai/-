/*
 * スマホ審判（バドミントン） 戦績（フェーズ3-2）。試合結果の履歴から、個人・ペア・相手別の勝率を出す。画面に依存しない。
 *
 *  - 最後まで終わった試合だけを数える（途中終了は数えない）
 *  - 名前を登録していない選手（A1・Bチームなど）は数えない
 *  - 名前は前後の空白を除いて比べる。ペアは名前の順番を問わない（「山田・佐藤」=「佐藤・山田」）
 *
 * ブラウザでは window.BadmintonStats、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonStats = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function isDefault(n) { return !n || /^[AB][12]?$/.test(n) || /^[AB]チーム$/.test(n); }

  /** 記録の各チームの選手名（登録された名前だけ） */
  function playersOf(rec, t) {
    var ps = rec.players && rec.players[t] ? rec.players[t] : String(rec.teams[t] || '').split('・');
    return ps.map(function (p) { return String(p || '').trim(); }).filter(function (p) { return !isDefault(p); });
  }

  function finished(history) {
    return (history || []).filter(function (r) { return r && r.finished && (r.winner === 0 || r.winner === 1) && r.teams; });
  }

  function row(map, key, label) {
    if (!map[key]) map[key] = { name: label, played: 0, wins: 0, losses: 0, rate: 0 };
    return map[key];
  }
  function done(map) {
    var rows = Object.keys(map).map(function (k) { var r = map[k]; r.rate = r.played ? r.wins / r.played : 0; return r; });
    return rows.sort(function (a, b) { return (b.rate - a.rate) || (b.wins - a.wins) || (b.played - a.played) || (a.name < b.name ? -1 : 1); });
  }
  function count(r, won) { r.played++; if (won) r.wins++; else r.losses++; }

  /** 個人の成績（シングルスもダブルスも） */
  function playerStats(history) {
    var m = {};
    finished(history).forEach(function (rec) {
      [0, 1].forEach(function (t) {
        playersOf(rec, t).forEach(function (p) { count(row(m, p, p), rec.winner === t); });
      });
    });
    return done(m);
  }

  /** ペアの成績（ダブルスで2人とも名前があるときだけ） */
  function pairStats(history) {
    var m = {};
    finished(history).forEach(function (rec) {
      if (rec.type !== 'doubles') return;
      [0, 1].forEach(function (t) {
        var ps = playersOf(rec, t);
        if (ps.length !== 2) return;
        var key = ps.slice().sort().join('・');
        count(row(m, key, key), rec.winner === t);
      });
    });
    return done(m);
  }

  /** name の相手別の成績（相手の選手ごと） */
  function vsStats(history, name) {
    var m = {}, me = String(name || '').trim();
    finished(history).forEach(function (rec) {
      [0, 1].forEach(function (t) {
        if (playersOf(rec, t).indexOf(me) < 0) return;
        playersOf(rec, 1 - t).forEach(function (o) { count(row(m, o, o), rec.winner === t); });
      });
    });
    return done(m);
  }

  /** name と組んだ相手（パートナー）別の成績 */
  function partnerStats(history, name) {
    var m = {}, me = String(name || '').trim();
    finished(history).forEach(function (rec) {
      if (rec.type !== 'doubles') return;
      [0, 1].forEach(function (t) {
        var ps = playersOf(rec, t);
        if (ps.indexOf(me) < 0) return;
        ps.filter(function (p) { return p !== me; }).forEach(function (o) { count(row(m, o, o), rec.winner === t); });
      });
    });
    return done(m);
  }

  function percent(rate) { return Math.round(rate * 100) + '%'; }

  return { playersOf: playersOf, playerStats: playerStats, pairStats: pairStats, vsStats: vsStats,
           partnerStats: partnerStats, percent: percent };
});
