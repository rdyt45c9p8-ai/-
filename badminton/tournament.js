/*
 * スマホ審判（バドミントン） 大会モード（13.2-5）
 * 参加者から対戦表を作り、結果を入れると順位表（勝ち数・得失点差）や勝ち上がりを更新する。画面に依存しない。
 *
 *  - 形式: 総当たり（league）/ トーナメント（knockout）
 *  - 種目: シングルス / ダブルス（ペア固定）/ ダブルス（ペア入れ替え。毎回ペアが変わる。総当たりのみ）
 *  - 総当たりは「円卓方式」で、全員が1回ずつ当たる。奇数のときは毎回1人（1組）が休み
 *  - トーナメントは入力順をシード順とし、上位シードに不戦勝を割り当てる
 *  - ペア入れ替えはメンバー回し（rotation.js）で組み、個人ごとに勝ち数・得失点差を数える
 *
 * 状態はイミュータブル。ブラウザでは window.BadmintonTournament、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./rotation.js'));
  else root.BadmintonTournament = factory(root.BadmintonRotation);
})(typeof self !== 'undefined' ? self : this, function (Rot) {
  'use strict';

  var MAX_ENTRANTS = 32;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function cleanName(n) { return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().slice(0, 20); }

  /**
   * 入力（1行に1人、またはペア固定なら1行に「山田・佐藤」）を参加者の配列に。
   * kind: 'singles' | 'pairs' | 'rotate'
   */
  function parseEntrants(text, kind) {
    var lines = String(text || '').split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (kind !== 'pairs') {
      // 1人ずつ。「、」「,」区切りも可
      lines = lines.join('\n').split(/[\n,、，]+/).map(cleanName).filter(Boolean);
      return uniq(lines).map(function (n, i) { return { id: i, name: n, players: [n] }; });
    }
    return lines.map(function (l, i) {
      var ps = l.split(/[・\/／,、，\s]+/).map(cleanName).filter(Boolean).slice(0, 2);
      if (ps.length < 2) ps.push('');
      return { id: i, name: ps.filter(Boolean).join('・'), players: ps };
    }).filter(function (e) { return e.name; });
  }
  function uniq(names) {
    var seen = {};
    return names.map(function (n) {
      seen[n] = (seen[n] || 0) + 1;
      return seen[n] > 1 ? n + seen[n] : n;
    });
  }

  // ---------- 総当たり（円卓方式） ----------
  function roundRobin(n) {
    var ids = [];
    for (var i = 0; i < n; i++) ids.push(i);
    if (n % 2) ids.push(null);                  // 休み
    var m = ids.length, rounds = [];
    for (var r = 0; r < m - 1; r++) {
      var pairs = [];
      for (var k = 0; k < m / 2; k++) {
        var a = ids[k], b = ids[m - 1 - k];
        if (a !== null && b !== null) pairs.push(r % 2 ? [b, a] : [a, b]);
      }
      rounds.push(pairs);
      ids.splice(1, 0, ids.pop());              // 1番目を固定して回す
    }
    return rounds;
  }

  // ---------- トーナメント ----------
  /** シードの並び（1, 8, 4, 5, 2, 7, 3, 6 …）。size は2のべき乗 */
  function seedOrder(size) {
    var order = [1];
    while (order.length < size) {
      var next = [], s = order.length * 2 + 1;
      order.forEach(function (x) { next.push(x, s - x); });
      order = next;
    }
    return order;
  }
  function roundName(fromEnd) {
    return fromEnd === 0 ? '決勝' : fromEnd === 1 ? '準決勝' : fromEnd === 2 ? '準々決勝' : null;
  }

  /**
   * 大会を作る。
   * opts = { format: 'league'|'knockout', kind: 'singles'|'pairs'|'rotate', entrants: [...]（parseEntrants の結果）,
   *          courts（rotate のみ）, gamesEach（rotate: 1人あたりの試合数）, seed }
   */
  function createTournament(opts) {
    opts = opts || {};
    var kind = opts.kind === 'pairs' || opts.kind === 'rotate' ? opts.kind : 'singles';
    var format = opts.format === 'knockout' ? 'knockout' : 'league';
    if (kind === 'rotate') format = 'league';
    var ents = (opts.entrants || []).slice(0, MAX_ENTRANTS).map(function (e, i) {
      return { id: i, name: e.name, players: e.players.slice() };
    });
    var need = kind === 'rotate' ? 4 : 2;
    if (ents.length < need) throw new Error((kind === 'rotate' ? '4人' : kind === 'pairs' ? '2組' : '2人') + '以上が必要です');
    var t = { version: 1, format: format, kind: kind, entrants: ents, matches: [], rounds: 0 };
    if (kind === 'rotate') buildRotate(t, opts);
    else if (format === 'league') buildLeague(t);
    else buildKnockout(t);
    return t;
  }

  function buildLeague(t) {
    var rr = roundRobin(t.entrants.length);
    t.rounds = rr.length;
    rr.forEach(function (pairs, r) {
      pairs.forEach(function (p) {
        t.matches.push({ id: t.matches.length, round: r, sides: [[p[0]], [p[1]]], result: null });
      });
    });
  }

  function buildRotate(t, opts) {
    var target = Math.max(1, Math.min(20, Math.floor(opts.gamesEach || 3)));
    var st = Rot.createRotation({ names: t.entrants.map(function (e) { return e.name; }),
                                  courts: opts.courts || 1, seed: opts.seed == null ? 1 : opts.seed });
    var rounds = [];
    for (var guard = 0; guard < 200; guard++) {
      if (st.rounds.length < rounds.length + 2) st = Rot.planMore(st, 10);
      var r = st.rounds[rounds.length];
      if (!r) break;
      rounds.push(r);
      var cnt = {};
      rounds.forEach(function (x) { x.matches.forEach(function (m) { m.teams.forEach(function (s) { s.forEach(function (id) { cnt[id] = (cnt[id] || 0) + 1; }); }); }); });
      if (t.entrants.every(function (e) { return (cnt[e.id] || 0) >= target; })) break;
    }
    t.rounds = rounds.length;
    t.gamesEach = target;
    rounds.forEach(function (r, ri) {
      r.matches.forEach(function (m) {
        t.matches.push({ id: t.matches.length, round: ri, sides: clone(m.teams), result: null });
      });
    });
  }

  function buildKnockout(t) {
    var n = t.entrants.length, size = 1;
    while (size < n) size *= 2;
    var order = seedOrder(size), levels = Math.log(size) / Math.log(2);
    t.rounds = levels;
    // 1回戦
    for (var k = 0; k < size / 2; k++) {
      var a = order[2 * k] - 1, b = order[2 * k + 1] - 1;
      var m = { id: t.matches.length, round: 0, slot: k, sides: [a < n ? [a] : null, b < n ? [b] : null], result: null };
      t.matches.push(m);
    }
    for (var r = 1; r < levels; r++) {
      var count = size / Math.pow(2, r + 1);
      for (var j = 0; j < count; j++) t.matches.push({ id: t.matches.length, round: r, slot: j, sides: [null, null], result: null });
    }
    advanceByes(t);
  }

  function matchAt(t, round, slot) {
    return t.matches.filter(function (m) { return m.round === round && m.slot === slot; })[0];
  }
  /** 不戦勝（相手がいない1回戦）を進める */
  function advanceByes(t) {
    t.matches.forEach(function (m) {
      if (m.round !== 0) return;
      var has = [!!m.sides[0], !!m.sides[1]];
      if (has[0] !== has[1]) {
        m.bye = true;
        m.result = { games: [], winner: has[0] ? 0 : 1 };
        propagate(t, m);
      }
    });
  }
  function propagate(t, m) {
    if (t.format !== 'knockout') return;
    var next = matchAt(t, m.round + 1, Math.floor(m.slot / 2));
    if (!next) return;
    var pos = m.slot % 2;
    var win = m.result ? m.sides[m.result.winner] : null;
    var before = JSON.stringify(next.sides[pos]);
    next.sides[pos] = win ? win.slice() : null;
    if (JSON.stringify(next.sides[pos]) !== before && next.result) {
      // 勝ち上がる人が変わったら、その先の結果は消す
      next.result = null;
      propagate(t, next);
    }
  }

  /** games = [[a,b], ...]（左が sides[0]）。勝ったゲームの多い側が勝ち */
  function judge(games) {
    if (!Array.isArray(games) || !games.length) throw new Error('点数を入れてください');
    var w = [0, 0];
    var clean = games.map(function (g) {
      var a = Math.floor(Number(g[0])), b = Math.floor(Number(g[1]));
      if (!(a >= 0) || !(b >= 0) || a > 99 || b > 99) throw new Error('点数は0〜99で入れてください');
      if (a === b) throw new Error('同点のゲームがあります');
      w[a > b ? 0 : 1]++;
      return [a, b];
    });
    if (w[0] === w[1]) throw new Error('勝ったゲームの数が同じです');
    return { games: clean, winner: w[0] > w[1] ? 0 : 1 };
  }

  function setResult(t, matchId, games) {
    var s = clone(t);
    var m = s.matches[matchId];
    if (!m) throw new Error('その試合はありません');
    if (!m.sides[0] || !m.sides[1]) throw new Error('対戦相手がまだ決まっていません');
    if (m.bye) throw new Error('不戦勝の試合です');
    m.result = judge(games);
    propagate(s, m);
    return s;
  }

  function clearResult(t, matchId) {
    var s = clone(t);
    var m = s.matches[matchId];
    if (!m || m.bye) return s;
    m.result = null;
    propagate(s, m);
    return s;
  }

  /** 名前の単位（シングルス・ペア固定は参加者、ペア入れ替えは個人） */
  function unitName(t, id) {
    var e = t.entrants[id];
    return e ? e.name : '?';
  }
  function sideName(t, side) {
    if (!side) return '（未定）';
    return side.map(function (id) { return unitName(t, id); }).join('・');
  }
  /** 審判画面に渡す選手名 [{ players: [...] }, { players: [...] }] */
  function sideTeams(t, m) {
    return m.sides.map(function (side) {
      if (t.kind === 'rotate') return { players: side.map(function (id) { return unitName(t, id); }) };
      return { players: t.entrants[side[0]].players.slice() };
    });
  }
  function matchType(t) { return t.kind === 'singles' ? 'singles' : 'doubles'; }

  function roundLabel(t, r) {
    if (t.format === 'knockout') return roundName(t.rounds - 1 - r) || (r + 1) + '回戦';
    return (r + 1) + '回戦';
  }

  /** 試合できる（両方決まっていて、結果がまだ）試合 */
  function pending(t) {
    return t.matches.filter(function (m) { return !m.result && m.sides[0] && m.sides[1]; });
  }

  /**
   * 順位表: [{ id, name, played, wins, losses, pf, pa, diff, rate, rank }]
   * 勝ち数（ペア入れ替えは勝率）→ 得失点差 → 総得点 → 直接対決 の順
   */
  function standings(t) {
    var rows = t.entrants.map(function (e) {
      return { id: e.id, name: e.name, played: 0, wins: 0, losses: 0, pf: 0, pa: 0, diff: 0, rate: 0, rank: 0 };
    });
    var h2h = {};
    t.matches.forEach(function (m) {
      if (!m.result || m.bye) return;
      [0, 1].forEach(function (side) {
        var pf = 0, pa = 0;
        m.result.games.forEach(function (g) { pf += g[side]; pa += g[1 - side]; });
        var won = m.result.winner === side;
        m.sides[side].forEach(function (id) {
          var r = rows[id];
          r.played++; r.pf += pf; r.pa += pa;
          if (won) r.wins++; else r.losses++;
          if (t.kind !== 'rotate' && won) h2h[id + '>' + m.sides[1 - side][0]] = true;
        });
      });
    });
    rows.forEach(function (r) { r.diff = r.pf - r.pa; r.rate = r.played ? r.wins / r.played : 0; });
    var byRate = t.kind === 'rotate';
    var cmp = function (a, b) {
      return (byRate ? b.rate - a.rate : b.wins - a.wins) || (b.diff - a.diff) || (b.pf - a.pf) ||
             (h2h[a.id + '>' + b.id] ? -1 : h2h[b.id + '>' + a.id] ? 1 : 0);
    };
    var sorted = rows.slice().sort(function (a, b) { return cmp(a, b) || a.id - b.id; });
    sorted.forEach(function (r, i) {
      r.rank = i > 0 && cmp(sorted[i - 1], r) === 0 ? sorted[i - 1].rank : i + 1;
    });
    return sorted;
  }

  /** トーナメントの優勝者の名前（決まっていなければ null） */
  function champion(t) {
    if (t.format !== 'knockout') {
      if (pending(t).length) return null;
      var s = standings(t);
      return s.length && (s.length < 2 || s[0].rank !== s[1].rank) ? s[0].name : null;
    }
    var fin = t.matches.filter(function (m) { return m.round === t.rounds - 1; })[0];
    return fin && fin.result ? sideName(t, fin.sides[fin.result.winner]) : null;
  }

  function isDone(t) { return pending(t).length === 0 && t.matches.every(function (m) { return m.result || !m.sides[0] || !m.sides[1]; }); }

  function scoreText(m) {
    if (!m.result) return '';
    if (m.bye) return '不戦勝';
    return m.result.games.map(function (g) { return g[0] + '-' + g[1]; }).join(', ');
  }

  /** LINE などに貼る文章 */
  function summaryText(t, title) {
    var lines = ['🏆 ' + (title || 'バドミントン大会'), formatLabel(t)];
    var ch = champion(t);
    if (ch) lines.push('優勝：' + ch);
    if (t.format === 'league') {
      lines.push('', '【順位】');
      standings(t).forEach(function (r) {
        lines.push(r.rank + '位 ' + r.name + '　' + r.wins + '勝' + r.losses + '敗　得失点差 ' + (r.diff > 0 ? '+' : '') + r.diff);
      });
    }
    lines.push('', '【結果】');
    t.matches.forEach(function (m) {
      if (!m.result || m.bye) return;
      var w = m.result.winner;
      lines.push(roundLabel(t, m.round) + '　' + sideName(t, m.sides[0]) + (w === 0 ? '○' : '●') + ' ' + scoreText(m) + ' ' +
                 (w === 1 ? '○' : '●') + sideName(t, m.sides[1]));
    });
    return lines.join('\n');
  }

  function formatLabel(t) {
    var kind = t.kind === 'singles' ? 'シングルス' : t.kind === 'pairs' ? 'ダブルス（ペア固定）' : 'ダブルス（ペア入れ替え）';
    return (t.format === 'knockout' ? 'トーナメント' : '総当たり') + '・' + kind;
  }

  return {
    MAX_ENTRANTS: MAX_ENTRANTS,
    parseEntrants: parseEntrants,
    roundRobin: roundRobin,
    seedOrder: seedOrder,
    createTournament: createTournament,
    judge: judge,
    setResult: setResult,
    clearResult: clearResult,
    sideName: sideName,
    sideTeams: sideTeams,
    matchType: matchType,
    roundLabel: roundLabel,
    pending: pending,
    standings: standings,
    champion: champion,
    isDone: isDone,
    scoreText: scoreText,
    summaryText: summaryText,
    formatLabel: formatLabel
  };
});
