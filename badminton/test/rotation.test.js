'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../rotation.js');

const names = (n) => Array.from({ length: n }, (_, i) => 'P' + (i + 1));
const make = (n, courts = 1, seed = 42) => M.createRotation({ names: names(n), courts, seed });
const playersOf = (r) => r.matches.flatMap((m) => m.teams.flat());
const pairKey = (a, b) => (a < b ? a + '-' + b : b + '-' + a);

/** ラウンドごとに: 同じ人が2回出ていない・出る人＋休む人＝全員 */
function checkRounds(s, nActive) {
  s.rounds.forEach((r, i) => {
    const p = playersOf(r);
    assert.equal(new Set(p).size, p.length, `第${i + 1}試合で同じ人が2回出ている`);
    assert.equal(p.length + r.rest.length, nActive, `第${i + 1}試合の人数`);
    r.rest.forEach((id) => assert.ok(!p.includes(id)));
  });
}
/** 途中のどの時点でも、試合数の差が1以内 */
function checkFairCounts(s, ids) {
  const played = Object.fromEntries(ids.map((id) => [id, 0]));
  s.rounds.forEach((r, i) => {
    playersOf(r).forEach((id) => played[id]++);
    const v = Object.values(played);
    assert.ok(Math.max(...v) - Math.min(...v) <= 1, `第${i + 1}試合のあとで試合数の差が2以上: ${v}`);
  });
}
/** 2回続けて休む人がいない */
function checkNoDoubleRest(s) {
  for (let i = 1; i < s.rounds.length; i++) {
    const both = s.rounds[i].rest.filter((id) => s.rounds[i - 1].rest.includes(id));
    assert.deepEqual(both, [], `第${i}・${i + 1}試合で続けて休み`);
  }
}

test('[2-3] 名前の読み取り: 改行・読点・カンマ区切り、空は捨て、同じ名前に番号', () => {
  assert.deepEqual(M.parseNames('山田\n佐藤、鈴木, 高橋\n\n  田中  '), ['山田', '佐藤', '鈴木', '高橋', '田中']);
  assert.deepEqual(M.parseNames('山田\n山田\n山田'), ['山田', '山田2', '山田3']);
  assert.deepEqual(M.parseNames(''), []);
});

test('[2-3] 4人未満は作れない。コート数は1〜3', () => {
  assert.throws(() => M.createRotation({ names: ['a', 'b', 'c'] }));
  assert.equal(M.createRotation({ names: names(8), courts: 9 }).courts, 3);
  assert.equal(M.createRotation({ names: names(8), courts: 0 }).courts, 1);
});

test('[2-3] 4人: 3試合でペアが一巡し、同じペアが続かない', () => {
  const s = make(4);
  const pairs = s.rounds.slice(0, 3).flatMap((r) => r.matches[0].teams.map((t) => pairKey(...t)));
  assert.equal(new Set(pairs).size, 6);           // 4人の全ペア6通りが1回ずつ
  assert.deepEqual(s.rounds[0].rest, []);
});

for (const n of [5, 6, 7]) {
  test(`[2-3] ${n}人・1面: 試合数がそろい、休みが続かず、休みが順番に回る`, () => {
    const s = make(n);
    assert.equal(s.rounds.length, 10);
    checkRounds(s, n);
    checkFairCounts(s, names(n).map((_, i) => i));
    checkNoDoubleRest(s);
  });
}

test('[2-3] 5人・1面: 5試合で全員がちょうど1回ずつ休む', () => {
  const s = make(5);
  const rests = s.rounds.slice(0, 5).flatMap((r) => r.rest).sort();
  assert.deepEqual(rests, [0, 1, 2, 3, 4]);
});

test('[2-3] 9人・2面: 毎回1人休み、9試合で全員1回ずつ休む', () => {
  const s = make(9, 2);
  checkRounds(s, 9);
  s.rounds.forEach((r) => { assert.equal(r.matches.length, 2); assert.equal(r.rest.length, 1); });
  assert.deepEqual(s.rounds.slice(0, 9).flatMap((r) => r.rest).sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
});

test('[2-3] 8人・2面: 全員毎回出て、7試合で同じペアがほとんど重ならない', () => {
  const s = make(8, 2);
  checkRounds(s, 8);
  const count = {};
  s.rounds.slice(0, 7).forEach((r) => r.matches.forEach((m) => m.teams.forEach((t) => {
    const k = pairKey(...t); count[k] = (count[k] || 0) + 1;
  })));
  assert.ok(Math.max(...Object.values(count)) <= 2, '同じペアが3回以上');
  assert.ok(Object.keys(count).length >= 22, `ペアの種類が少ない: ${Object.keys(count).length}/28`);
});

test('[2-3] 人数がコートに足りないときは使えるコートだけ（6人・2面 → 1面）', () => {
  const s = make(6, 2);
  s.rounds.forEach((r) => assert.equal(r.matches.length, 1));
});

test('[2-3] 同じ seed なら同じ組み合わせ、違う seed なら別の組み合わせ', () => {
  assert.deepEqual(make(7, 1, 1).rounds, make(7, 1, 1).rounds);
  assert.notDeepEqual(make(7, 1, 1).rounds, make(7, 1, 2).rounds);
});

test('[2-3] 試合を終えると次へ進み、先の組み合わせを足していく', () => {
  let s = make(9, 2);
  s = M.markDone(s, 0, 0);
  assert.equal(s.current, 0);                    // まだもう1面ある
  s = M.markDone(s, 0, 1);
  assert.equal(s.current, 1);
  for (let i = 0; i < 9; i++) s = M.nextRound(s);
  assert.equal(s.current, 10);
  assert.ok(s.rounds.length - s.current >= 3, '先の組み合わせが足りない');
  assert.throws(() => M.markDone(s, 99, 0));
});

test('[2-3] 集計: 終わった試合だけ数える', () => {
  let s = make(5);
  s = M.nextRound(M.nextRound(s));
  const sum = M.summary(s);
  assert.equal(sum.reduce((a, p) => a + p.played, 0), 8);   // 2試合 × 4人
  assert.equal(sum.reduce((a, p) => a + p.rested, 0), 2);
});

test('[2-3] 途中参加: 終わった試合は変えず、新しい人は少ない人に合わせて入る', () => {
  let s = make(5);
  for (let i = 0; i < 4; i++) s = M.nextRound(s);
  const before = JSON.stringify(s.rounds.slice(0, 4));
  s = M.addPlayer(s, '新人');
  assert.equal(JSON.stringify(s.rounds.slice(0, 4)), before);
  const id = s.players.find((p) => p.name === '新人').id;
  const future = s.rounds.slice(4, 10);
  assert.ok(future.some((r) => playersOf(r).includes(id)), '新しい人が出ていない');
  assert.ok(future.some((r) => r.rest.includes(id)), '新しい人が休まずに出続けている');
  checkNoDoubleRest({ rounds: s.rounds.slice(4) });
  assert.equal(M.summary(s).find((p) => p.id === id).played, 0); // 表示は実際の試合数
  assert.equal(M.addPlayer(s, '新人').players.at(-1).name, '新人2');
  assert.throws(() => M.addPlayer(s, '  '));
});

test('[2-3] 帰る人は先の組み合わせから外れ、戻ると入る。4人を切る操作はできない', () => {
  let s = make(6);
  s = M.nextRound(s);
  s = M.setActive(s, 2, false);
  s.rounds.slice(1).forEach((r) => {
    assert.ok(!playersOf(r).includes(2) && !r.rest.includes(2));
  });
  checkRounds({ rounds: s.rounds.slice(1) }, 5);
  s = M.setActive(s, 2, true);
  assert.ok(s.rounds.slice(1, 4).some((r) => playersOf(r).includes(2)));
  let t = make(4);
  assert.throws(() => M.setActive(t, 0, false));
  assert.throws(() => M.setActive(t, 99, false));
});

test('[2-3] 状態はイミュータブル', () => {
  const s = make(6);
  const snap = JSON.stringify(s);
  M.markDone(s, 0, 0); M.nextRound(s); M.addPlayer(s, 'x'); M.setActive(s, 1, false);
  assert.equal(JSON.stringify(s), snap);
});

test('[2-3] コートの数を変えると、先の組み合わせがその面数で作り直される', () => {
  let s = M.createRotation({ names: Array.from({ length: 9 }, (_, i) => 'P' + i), courts: 1, seed: 3 });
  s = M.markDone(s, 0, 0);
  const done = JSON.stringify(s.rounds[0]);
  s = M.setCourts(s, 2);
  assert.equal(s.courts, 2);
  assert.equal(JSON.stringify(s.rounds[0]), done, '終わった回は変わらない');
  s.rounds.slice(1).forEach((r) => assert.equal(r.matches.length, 2));
  assert.equal(M.setCourts(s, 9).courts, 3);
  assert.equal(M.setCourts(s, 0).courts, 1);
});
