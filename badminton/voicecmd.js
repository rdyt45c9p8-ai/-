/*
 * スマホ審判（バドミントン） 音声で得点（13.1-2 / フェーズ3-4）の聞き取り結果を操作に変える。画面に依存しない。
 *
 *  - 「Aチーム」「青」→ Aに1点、「Bチーム」「ビー」「赤」→ Bに1点
 *    （「エー」だけはつなぎの言葉と区別できないので使わない。「あかん」なども点にしない）
 *  - 登録した選手名・チーム名（「山田」「山田佐藤」など）でもそのチームに1点
 *  - 「取り消し」「戻して」→ 取り消し、「レット」→ レット
 *  - A と B の両方が聞こえたとき、長すぎる言葉のときは何もしない（誤認識で点が入らないように）
 *
 * ブラウザでは window.BadmintonVoiceCmd、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonVoiceCmd = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_LEN = 16;   // これより長い言葉は会話とみなして無視する

  /** 全角・半角、カタカナ・ひらがな、大文字・小文字、空白と記号の違いをなくす */
  function normalize(text) {
    var s = String(text || '');
    if (s.normalize) s = s.normalize('NFKC');
    s = s.toLowerCase().replace(/[\s、。,.!！?？・ー\-〜~「」『』"']/g, function (c) { return c === 'ー' ? 'ー' : ''; });
    // カタカナ → ひらがな
    s = s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
    return s;
  }

  var UNDO = ['とりけし', '取り消し', '取消', '取りけし', 'もどして', '戻して', 'もどす', '戻す', 'きゃんせる', 'あんどぅ', 'undo'];
  var LET = ['れっと', 'let'];
  // チームの呼び方。LONG は文の中に含まれていればよい。EXACT はそれだけを言ったとき
  // （「あかん」「えー（つなぎの言葉）」「びっくり」などで点が入らないように）
  var LONG = [
    ['aちーむ', 'えーちーむ', 'えいちーむ', '青ちーむ', 'ぶるー', 'blue'],
    ['bちーむ', 'びーちーむ', 'びーちむ', '赤ちーむ', 'れっど', 'red']
  ];
  var EXACT = [['a', 'あお', '青'], ['b', 'び', 'びー', 'あか', '赤']];
  var SUFFIX = ['', 'ちーむ', 'てん', '点', 'に1点', 'に1てん'];

  function hasAny(s, words) {
    for (var i = 0; i < words.length; i++) if (s.indexOf(normalize(words[i])) >= 0) return true;
    return false;
  }

  function teamHit(s, t) {
    if (LONG[t].some(function (w) { return s.indexOf(normalize(w)) >= 0; })) return true;
    return EXACT[t].some(function (w) {
      var n = normalize(w);
      return SUFFIX.some(function (x) { return s === n + normalize(x); });
    });
  }

  /** 選手名・チーム名の一致（2文字以上の名前だけ） */
  function nameHit(s, names) {
    return (names || []).some(function (n) {
      var k = normalize(n);
      return k.length >= 2 && s.indexOf(k) >= 0;
    });
  }

  /**
   * 聞き取った文字列を操作に変える。
   * names: [[Aの名前...], [Bの名前...]]（選手名・チーム名。空欄は無視）
   * 戻り値: { type: 'point', team } | { type: 'undo' } | { type: 'let' } | null
   */
  function parse(text, names) {
    var s = normalize(text);
    if (!s || s.length > MAX_LEN) return null;
    if (hasAny(s, UNDO)) return { type: 'undo' };
    if (hasAny(s, LET)) return { type: 'let' };
    var hit = [0, 1].map(function (t) { return teamHit(s, t) || nameHit(s, names && names[t]); });
    if (hit[0] && !hit[1]) return { type: 'point', team: 0 };
    if (hit[1] && !hit[0]) return { type: 'point', team: 1 };
    return null;
  }

  /** 認識候補（複数）のうち、最初に操作になるもの */
  function pick(alternatives, names) {
    for (var i = 0; i < (alternatives || []).length; i++) {
      var c = parse(alternatives[i], names);
      if (c) return { cmd: c, text: alternatives[i] };
    }
    return null;
  }

  /** 状態から、聞き取りに使う名前の一覧を作る */
  function namesFromState(state) {
    return [0, 1].map(function (t) {
      var ps = (state.teams[t] && state.teams[t].players || []).filter(Boolean);
      return ps.length > 1 ? ps.concat([ps.join('')]) : ps;
    });
  }

  return { MAX_LEN: MAX_LEN, normalize: normalize, parse: parse, pick: pick, namesFromState: namesFromState };
});
