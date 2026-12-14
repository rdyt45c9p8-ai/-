/*
 * スマホ審判（バドミントン） メンバー回し（フェーズ2-3）
 * 参加者の名前から、ダブルスの組み合わせと休む人を順番に自動で作る。画面に依存しない。
 *
 * 公平のルール（上ほど優先）
 *  1. 試合数をそろえる（試合数が少ない人から出る）
 *  2. 休みが続かない（休んだ人は次に出る。長く出ていない人から出る）
 *  3. 同じペアをなるべく繰り返さない。対戦相手もなるべくばらける
 *
 * 状態はイミュータブル。同じ seed なら同じ組み合わせになる（テストできる）。
 * ブラウザでは window.BadmintonRotation、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonRotation = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_COURTS = 3;
  var PLAN_AHEAD = 10;      // 先まで作っておく試合数
  var PARTNER_WEIGHT = 10;  // 同じペアの繰り返しは、同じ相手との対戦より10倍避ける
  var TRIES = 300;          // コートが2面以上のときに試す並べ方の数

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /** 決まった乱数（mulberry32） */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function cleanName(n) { return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, 20); }

  /** 改行・読点・カンマ区切りの文字列を名前の配列に。空は捨て、同じ名前には番号を付ける */
  function parseNames(text) {
    var seen = {};
    return String(text || '').split(/[\n,、，]+/).map(cleanName).filter(Boolean).map(function (n) {
      seen[n] = (seen[n] || 0) + 1;
      return seen[n] > 1 ? n + seen[n] : n;
    });
  }

  function activeIds(state) {
    return state.players.filter(function (p) { return p.active; }).map(function (p) { return p.id; });
  }

  /** そのラウンドで使うコートの数 */
  function courtsFor(state, nActive) {
    return Math.min(state.courts, Math.floor(nActive / 4));
  }

  /**
   * 作る。setup = { names: [...], courts: 1〜3, seed }
   */
  function createRotation(setup) {
    setup = setup || {};
    var names = (setup.names || []).map(cleanName).filter(Boolean);
    if (names.length < 4) throw new Error('ダブルスには4人以上が必要です');
    var courts = Math.max(1, Math.min(MAX_COURTS, Math.floor(setup.courts || 1)));
    var state = {
      version: 1,
      seed: (setup.seed == null ? Date.now() : setup.seed) >>> 0,
      courts: courts,
      players: names.map(function (n, i) { return { id: i, name: n, active: true, offset: 0 }; }),
      rounds: [],          // [{ matches: [{ teams: [[a,b],[c,d]], done }], rest: [...] }]
      current: 0           // いま行っているラウンド
    };
    return plan(state);
  }

  /**
   * 各選手の集計（ラウンド upto の手前まで）。
   * played: 試合数（途中参加の補正込み）、restStreak: 今続いている休み、lastPlayed: 最後に出たラウンド
   */
  function tally(state, upto) {
    var s = {};
    state.players.forEach(function (p) {
      s[p.id] = { played: p.offset || 0, rested: 0, restStreak: 0, lastPlayed: -1, partners: {}, opponents: {} };
    });
    var count = function (m, k) { m[k] = (m[k] || 0) + 1; };
    state.rounds.slice(0, upto).forEach(function (r, ri) {
      var playing = {};
      r.matches.forEach(function (m) {
        var t = m.teams;
        [0, 1].forEach(function (side) {
          t[side].forEach(function (id) {
            var st = s[id];
            if (!st) return;
            st.played++; st.lastPlayed = ri; st.restStreak = 0; playing[id] = true;
            t[side].forEach(function (o) { if (o !== id) count(st.partners, o); });
            t[1 - side].forEach(function (o) { count(st.opponents, o); });
          });
        });
      });
      r.rest.forEach(function (id) { if (s[id] && !playing[id]) { s[id].rested++; s[id].restStreak++; } });
    });
    return s;
  }

  function matchCost(st, a, b, c, d) {
    var pc = function (x, y) { return st[x].partners[y] || 0; };
    var oc = function (x, y) { return st[x].opponents[y] || 0; };
    return PARTNER_WEIGHT * (pc(a, b) + pc(c, d)) + oc(a, c) + oc(a, d) + oc(b, c) + oc(b, d);
  }

  /** 4人の分け方3通りから、いちばん良いものを選ぶ */
  function bestOfFour(st, g) {
    var opts = [[[g[0], g[1]], [g[2], g[3]]], [[g[0], g[2]], [g[1], g[3]]], [[g[0], g[3]], [g[1], g[2]]]];
    var best = null, bestCost = Infinity;
    opts.forEach(function (o) {
      var c = matchCost(st, o[0][0], o[0][1], o[1][0], o[1][1]);
      if (c < bestCost) { best = o; bestCost = c; }
    });
    return { teams: best, cost: bestCost };
  }

  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /** 次の1ラウンドを作る */
  function makeRound(state, index) {
    var rand = rng(state.seed + index * 7919);
    var st = tally(state, index);
    var ids = activeIds(state);
    var k = courtsFor(state, ids.length);
    if (k < 1) return null;
    // 出る人を選ぶ: 試合数が少ない → 休みが続いている → 長く出ていない → くじ
    var tie = {};
    ids.forEach(function (id) { tie[id] = rand(); });
    var order = ids.slice().sort(function (x, y) {
      var a = st[x], b = st[y];
      return (a.played - b.played) || (b.restStreak - a.restStreak) ||
             (a.lastPlayed - b.lastPlayed) || (tie[x] - tie[y]);
    });
    var playing = order.slice(0, 4 * k);
    var rest = order.slice(4 * k).sort(function (a, b) { return a - b; });
    // 組み合わせを決める
    var best = null, bestCost = Infinity;
    var tries = k === 1 ? 1 : TRIES;
    for (var t = 0; t < tries; t++) {
      var arr = k === 1 ? playing : shuffle(playing, rand);
      var matches = [], cost = 0;
      for (var c = 0; c < k; c++) {
        var m = bestOfFour(st, arr.slice(c * 4, c * 4 + 4));
        matches.push({ teams: m.teams, done: false });
        cost += m.cost;
      }
      if (cost < bestCost) { best = matches; bestCost = cost; if (cost === 0) break; }
    }
    return { matches: best, rest: rest };
  }

  /** 先の試合を作り直す（終わった試合・始まった試合はそのまま） */
  function plan(state, ahead) {
    var s = clone(state);
    var keep = s.current + (s.rounds[s.current] && s.rounds[s.current].matches.some(function (m) { return m.done; }) ? 1 : 0);
    s.rounds = s.rounds.slice(0, keep);
    var target = s.current + (ahead || PLAN_AHEAD);
    while (s.rounds.length < target) {
      var r = makeRound(s, s.rounds.length);
      if (!r) break;
      s.rounds.push(r);
    }
    return s;
  }

  /** 先をさらに作る */
  function planMore(state, n) {
    var s = clone(state);
    var target = s.rounds.length + (n || 5);
    while (s.rounds.length < target) {
      var r = makeRound(s, s.rounds.length);
      if (!r) break;
      s.rounds.push(r);
    }
    return s;
  }

  /** ラウンドの1試合を終わったことにする（全部終われば次のラウンドへ） */
  function markDone(state, roundIndex, matchIndex) {
    var s = clone(state);
    var r = s.rounds[roundIndex];
    if (!r || !r.matches[matchIndex]) throw new Error('その試合はありません');
    r.matches[matchIndex].done = true;
    if (roundIndex === s.current && r.matches.every(function (m) { return m.done; })) s.current++;
    return s.rounds.length - s.current < 3 ? planMore(s, PLAN_AHEAD) : s;
  }

  /** 今のラウンドを終えて次へ（試合をしなかったコートがあっても進める） */
  function nextRound(state) {
    var s = clone(state);
    if (s.current < s.rounds.length) s.current++;
    return s.rounds.length - s.current < 3 ? planMore(s, PLAN_AHEAD) : s;
  }

  /** 途中参加: 今いる人の最少試合数に合わせて加える（いきなり続けて出続けないように） */
  function addPlayer(state, name) {
    var n = cleanName(name);
    if (!n) throw new Error('名前を入れてください');
    var s = clone(state);
    var st = tally(s, s.current);
    var act = activeIds(s);
    var minPlayed = act.length ? Math.min.apply(null, act.map(function (id) { return st[id].played; })) : 0;
    var taken = {};
    s.players.forEach(function (p) { taken[p.name] = true; });
    var name2 = n, k = 2;
    while (taken[name2]) name2 = n + (k++);
    var id = s.players.reduce(function (m, p) { return Math.max(m, p.id); }, -1) + 1;
    s.players.push({ id: id, name: name2, active: true, offset: minPlayed });
    return plan(s);
  }

  /** 帰る / 戻る。戻ったときも最少試合数に合わせる */
  function setActive(state, id, active) {
    var s = clone(state);
    var p = s.players.filter(function (x) { return x.id === id; })[0];
    if (!p) throw new Error('その人はいません');
    if (p.active === !!active) return s;
    if (!active && activeIds(s).length - 1 < 4) throw new Error('ダブルスには4人以上が必要です');
    if (active) {
      var st = tally(s, s.current);
      var act = activeIds(s);
      var minPlayed = act.length ? Math.min.apply(null, act.map(function (x) { return st[x].played; })) : 0;
      p.offset += Math.max(0, minPlayed - st[id].played);
    }
    p.active = !!active;
    return plan(s);
  }

  /** コートの数を変える（今の回で終わった試合があればそのまま、先を作り直す） */
  function setCourts(state, courts) {
    var s = clone(state);
    s.courts = Math.max(1, Math.min(MAX_COURTS, Math.floor(courts || 1)));
    return plan(s);
  }

  function playerName(state, id) {
    var p = state.players.filter(function (x) { return x.id === id; })[0];
    return p ? p.name : '?';
  }

  /** 表示用の集計（終わったラウンドまで）: [{ id, name, active, played, rested }] */
  function summary(state) {
    var st = tally(state, state.current);
    return state.players.map(function (p) {
      return { id: p.id, name: p.name, active: p.active, played: st[p.id].played - (p.offset || 0), rested: st[p.id].rested };
    });
  }

  return {
    MAX_COURTS: MAX_COURTS,
    parseNames: parseNames,
    createRotation: createRotation,
    tally: tally,
    plan: plan,
    planMore: planMore,
    markDone: markDone,
    nextRound: nextRound,
    addPlayer: addPlayer,
    setActive: setActive,
    setCourts: setCourts,
    playerName: playerName,
    summary: summary
  };
});
