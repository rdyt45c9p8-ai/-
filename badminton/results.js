/*
 * スマホ審判（バドミントン） 試合結果・履歴ロジック（フェーズ2-2）
 * 画面に依存しない。結果の記録、共有用テキスト、履歴リストの操作。
 * 結果カード画像の描画（canvas）は画面側で行う。
 * ブラウザでは window.BadmintonResults、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./scoring.js'));
  else root.BadmintonResults = factory(root.BadmintonScoring);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';

  var MAX_HISTORY = 100;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /** 2026/12/1 14:05 （端末の時刻で表示） */
  function formatDate(date) {
    var d = date instanceof Date ? date : new Date(date);
    return d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' +
           d.getHours() + ':' + pad2(d.getMinutes());
  }

  /**
   * 試合の状態から結果を作る。
   * id: 試合ごとの ID（同じ試合を記録し直すと上書きされる）
   * date: 記録した日時
   */
  function matchResult(state, id, date, extra) {
    var games = state.games.map(function (g) { return { score: g.score.slice(), winner: g.winner }; });
    var finished = state.status === 'matchOver';
    if (!finished && hasPlay(Object.assign({}, state, { games: [] }))) {
      games.push({ score: state.score.slice(), winner: null, partial: true }); // 途中のゲーム
    }
    return {
      id: String(id),
      date: (date instanceof Date ? date : new Date(date)).toISOString(),
      type: state.type,
      teams: [S.teamName(state, 0), S.teamName(state, 1)],
      players: state.teams.map(function (t) { return t.players.slice(); }),   // 戦績の集計用（空欄は ''）
      rules: S.ruleLabel(state.rules),
      handicap: (state.handicap || [0, 0]).slice(),
      highlights: ((extra && extra.highlights) || []).slice(0, 10).map(String),
      games: games,
      gamesWon: S.winsCount(state),
      winner: finished ? state.matchWinner : null,
      finished: finished
    };
  }

  /** 記録する価値があるか（1点も入っていない試合は残さない） */
  function hasPlay(state) {
    var h = state.handicap || [0, 0];
    return state.games.length > 0 || state.score[0] !== h[0] || state.score[1] !== h[1];
  }

  /** 「ハンデあり（B +3）」。ハンデなしなら '' */
  function handicapText(rec) {
    var h = rec.handicap || [0, 0];
    if (!h[0] && !h[1]) return '';
    return 'ハンデあり（' + [0, 1].filter(function (t) { return h[t]; }).map(function (t) {
      return rec.teams[t] + ' +' + h[t];
    }).join('、') + '）';
  }
  function typeLabel(type) { return type === 'singles' ? 'シングルス' : 'ダブルス'; }

  /** 一覧用の1行: 山田・佐藤 2 - 1 鈴木・高橋 */
  function summaryLine(rec) {
    return rec.teams[0] + ' ' + rec.gamesWon[0] + ' - ' + rec.gamesWon[1] + ' ' + rec.teams[1];
  }

  /** 各ゲームの点数: ['21-19', '18-21', '10-8（途中）'] */
  function gameLines(rec) {
    return rec.games.map(function (g) {
      return g.score[0] + '-' + g.score[1] + (g.partial ? '（途中）' : '');
    });
  }

  /** 共有用テキスト */
  function resultText(rec) {
    var lines = ['🏸 バドミントン試合結果', formatDate(rec.date) + ' ' + typeLabel(rec.type) + (rec.rules ? '（' + rec.rules + '）' : ''),
                 summaryLine(rec)];
    if (handicapText(rec)) lines.push(handicapText(rec));
    gameLines(rec).forEach(function (g, i) { lines.push('第' + (i + 1) + 'ゲーム ' + g); });
    lines.push(rec.finished ? '勝者：' + rec.teams[rec.winner] : '途中終了');
    (rec.highlights || []).forEach(function (h) { lines.push('⭐ ' + h); });
    return lines.join('\n');
  }

  /** 履歴に追加（新しい順。同じ id は置き換え。最大 max 件） */
  function addToHistory(list, rec, max) {
    max = max || MAX_HISTORY;
    var rest = (Array.isArray(list) ? list : []).filter(function (r) { return r && r.id !== rec.id; });
    return [rec].concat(rest).slice(0, max);
  }

  function removeFromHistory(list, id) {
    return (Array.isArray(list) ? list : []).filter(function (r) { return r && r.id !== String(id); });
  }

  /** 保存データの読み込み。壊れた項目は捨てる */
  function parseHistory(json) {
    try {
      var list = JSON.parse(json);
      if (!Array.isArray(list)) return [];
      return list.filter(function (r) {
        return r && typeof r.id === 'string' && Array.isArray(r.teams) && r.teams.length === 2 &&
               Array.isArray(r.games) && Array.isArray(r.gamesWon) && !isNaN(new Date(r.date).getTime());
      });
    } catch (e) { return []; }
  }

  return {
    MAX_HISTORY: MAX_HISTORY,
    formatDate: formatDate,
    matchResult: matchResult,
    hasPlay: hasPlay,
    typeLabel: typeLabel,
    handicapText: handicapText,
    summaryLine: summaryLine,
    gameLines: gameLines,
    resultText: resultText,
    addToHistory: addToHistory,
    removeFromHistory: removeFromHistory,
    parseHistory: parseHistory
  };
});
