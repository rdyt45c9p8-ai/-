'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../tournament.js');

const names = (n) => Array.from({ length: n }, (_, i) => 'P' + (i + 1)).join('\n');
const league = (n, kind = 'singles') => T.createTournament({ format: 'league', kind, entrants: T.parseEntrants(names(n), kind) });

test('[13.2-5] 参加者の入力: 1人ずつ／ペア固定（1行に2人）', () => {
  assert.deepEqual(T.parseEntrants('山田\n佐藤、鈴木\n\n山田', 'singles').map((e) => e.name), ['山田', '佐藤', '鈴木', '山田2']);
  const pairs = T.parseEntrants('山田・佐藤\n鈴木 高橋\n田中/伊藤\n渡辺', 'pairs');
  assert.deepEqual(pairs.map((e) => e.name), ['山田・佐藤', '鈴木・高橋', '田中・伊藤', '渡辺']);
  assert.deepEqual(pairs[1].players, ['鈴木', '高橋']);
  assert.deepEqual(pairs[3].players, ['渡辺', '']);
});

test('[13.2-5] 総当たり: 全員が全員と1回ずつ当たり、同じ回に2試合する人はいない', () => {
  for (let n = 2; n <= 9; n++) {
    const t = league(n);
    const seen = new Set();
    t.matches.forEach((m) => {
      const [a, b] = [m.sides[0][0], m.sides[1][0]];
      const key = Math.min(a, b) + '-' + Math.max(a, b);
      assert.ok(!seen.has(key), `${n}人: ${key} が2回`);
      seen.add(key);
    });
    assert.equal(seen.size, (n * (n - 1)) / 2);
    for (let r = 0; r < t.rounds; r++) {
      const ids = t.matches.filter((m) => m.round === r).flatMap((m) => [m.sides[0][0], m.sides[1][0]]);
      assert.equal(new Set(ids).size, ids.length);
    }
    assert.equal(t.rounds, n % 2 ? n : n - 1);
  }
  assert.throws(() => league(1));
});

test('[13.2-5] 結果の入力と順位表（勝ち数 → 得失点差 → 直接対決）', () => {
  let t = league(3);
  const find = (a, b) => t.matches.find((m) => {
    const x = [m.sides[0][0], m.sides[1][0]];
    return x.includes(a) && x.includes(b);
  });
  const put = (a, b, ga, gb) => {
    const m = find(a, b);
    t = T.setResult(t, m.id, m.sides[0][0] === a ? [[ga, gb]] : [[gb, ga]]);
  };
  put(0, 1, 21, 10);   // P1 勝ち +11
  put(1, 2, 21, 19);   // P2 勝ち +2
  assert.equal(T.champion(t), null);                     // まだ残っている
  put(2, 0, 21, 15);   // P3 勝ち
  const s = T.standings(t);
  assert.deepEqual(s.map((r) => [r.name, r.wins, r.diff, r.rank]), [['P1', 1, 5, 1], ['P3', 1, 4, 2], ['P2', 1, -9, 3]]);
  assert.equal(T.champion(t), 'P1');
  assert.equal(T.pending(t).length, 0);
  // 結果を消すと優勝はなくなる
  t = T.clearResult(t, find(2, 0).id);
  assert.equal(T.champion(t), null);
  assert.match(T.summaryText(T.setResult(t, find(2, 0).id, [[21, 3]]), '月例会'), /月例会[\s\S]*1位/);
});

test('[13.2-5] 3ゲームの結果: 勝ったゲームの多いほうが勝ち。おかしな入力ははじく', () => {
  assert.deepEqual(T.judge([[21, 15], [18, 21], [21, 19]]), { games: [[21, 15], [18, 21], [21, 19]], winner: 0 });
  assert.equal(T.judge([[10, 21], [15, 21]]).winner, 1);
  assert.throws(() => T.judge([[21, 21]]));
  assert.throws(() => T.judge([[21, 15], [15, 21]]));
  assert.throws(() => T.judge([]));
  assert.throws(() => T.judge([[-1, 21]]));
});

test('[13.2-5] トーナメント: シード順と不戦勝、勝ち上がり、優勝', () => {
  assert.deepEqual(T.seedOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  let t = T.createTournament({ format: 'knockout', kind: 'singles', entrants: T.parseEntrants(names(6), 'singles') });
  assert.equal(t.rounds, 3);
  assert.equal(T.roundLabel(t, 0), '準々決勝');
  assert.equal(T.roundLabel(t, 2), '決勝');
  const byes = t.matches.filter((m) => m.bye);
  assert.deepEqual(byes.map((m) => T.sideName(t, m.sides[m.result.winner])).sort(), ['P1', 'P2']);  // 上位2シードが不戦勝
  // 1回戦の残り2試合 → 準決勝 → 決勝
  const winFirst = () => { for (const m of T.pending(t)) t = T.setResult(t, m.id, [[21, 5]]); };
  assert.equal(T.pending(t).length, 2);
  winFirst();
  assert.equal(T.pending(t).length, 2);                  // 準決勝
  winFirst();
  assert.equal(T.pending(t).length, 1);                  // 決勝
  const fin = T.pending(t)[0];
  t = T.setResult(t, fin.id, [[15, 21], [21, 19], [21, 17]]);
  assert.ok(T.champion(t));
  assert.ok(T.isDone(t));
  // 準決勝の結果を変えると、決勝の相手が変わり決勝の結果は消える
  const semi = t.matches.find((m) => m.round === 1 && m.result);
  t = T.setResult(t, semi.id, [[0, 21]]);
  assert.equal(t.matches.find((m) => m.round === 2).result, null);
  assert.equal(T.champion(t), null);
  assert.throws(() => T.setResult(t, byes[0].id, [[21, 0]]));
});

test('[13.2-5] トーナメント: 2〜32人でちょうど1人の優勝が決まる', () => {
  for (const n of [2, 3, 5, 8, 13, 16, 32]) {
    let t = T.createTournament({ format: 'knockout', kind: 'singles', entrants: T.parseEntrants(names(n), 'singles') });
    for (let guard = 0; guard < 64 && T.pending(t).length; guard++) {
      for (const m of T.pending(t)) t = T.setResult(t, m.id, [[21, 10]]);
    }
    assert.ok(T.champion(t), `${n}人`);
    assert.equal(t.matches.filter((m) => m.result && !m.bye).length, n - 1);   // 試合数は n-1
  }
});

test('[13.2-5] ペア固定のダブルス: 審判画面に2人ずつ渡す', () => {
  const t = T.createTournament({ format: 'league', kind: 'pairs', entrants: T.parseEntrants('山田・佐藤\n鈴木・高橋', 'pairs') });
  assert.equal(T.matchType(t), 'doubles');
  assert.deepEqual(T.sideTeams(t, t.matches[0]).map((x) => x.players).sort(), [['山田', '佐藤'], ['鈴木', '高橋']]);
});

test('[13.2-5] ペア入れ替え: 毎回ペアが変わり、全員が決めた試合数以上出る。順位は個人の勝率', () => {
  let t = T.createTournament({ format: 'knockout', kind: 'rotate', entrants: T.parseEntrants(names(6), 'rotate'), gamesEach: 4, seed: 7 });
  assert.equal(t.format, 'league');                      // 入れ替えは総当たりだけ
  const played = {};
  t.matches.forEach((m) => m.sides.flat().forEach((id) => { played[id] = (played[id] || 0) + 1; }));
  Object.values(played).forEach((c) => assert.ok(c >= 4 && c <= 5));
  assert.equal(Object.keys(played).length, 6);
  t.matches.forEach((m) => assert.equal(m.sides[0].length, 2));
  assert.deepEqual(T.sideTeams(t, t.matches[0])[0].players.length, 2);
  for (const m of t.matches) t = T.setResult(t, m.id, [[21, 15]]);
  const s = T.standings(t);
  s.forEach((r) => assert.ok(r.rate >= 0 && r.rate <= 1));
  assert.ok(s[0].rate >= s[s.length - 1].rate);
  assert.throws(() => T.createTournament({ kind: 'rotate', entrants: T.parseEntrants(names(3), 'rotate') }));
});

test('[13.2-5] 状態はイミュータブル', () => {
  const t = league(4);
  const snap = JSON.stringify(t);
  T.setResult(t, 0, [[21, 1]]); T.clearResult(t, 0);
  assert.equal(JSON.stringify(t), snap);
});
