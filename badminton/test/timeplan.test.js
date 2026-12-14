'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../timeplan.js');

test('[13.2-6] 時間の目安: 長い形ほど時間がかかり、長引いたときはふつうより長い', () => {
  const list = T.suggest(999);
  list.forEach((x) => assert.ok(x.long >= x.typical && x.typical > 0));
  const e = (p, g) => T.estimate(p, g).typical;
  assert.ok(e(21, 3) > e(21, 1) && e(21, 1) > e(15, 1) && e(15, 1) > e(11, 1));
  assert.ok(e(21, 3) > e(15, 3) && e(15, 3) > e(11, 3));
  // 21点1ゲームはふつう15分ほど、3ゲームマッチは40分前後
  assert.ok(e(21, 1) >= 12 && e(21, 1) <= 18, String(e(21, 1)));
  assert.ok(e(21, 3) >= 35 && e(21, 3) <= 50, String(e(21, 3)));
});

test('[13.2-6] 残り時間に合わせて提案する', () => {
  assert.deepEqual([T.best(120).points, T.best(120).games], [21, 3]);    // たっぷりあれば通常の試合
  const b20 = T.best(20);
  assert.ok(b20 && b20.games === 1, JSON.stringify(b20));                // 20分なら1ゲーム
  assert.ok(T.best(20).long <= 20);
  const b10 = T.best(10);
  assert.ok(b10 && b10.points === 11 && b10.games === 1, JSON.stringify(b10)); // 10分なら11点1ゲーム
  assert.equal(T.best(2), null);                                          // 何も収まらない
  const s = T.suggest(20);
  assert.equal(s.find((x) => x.points === 21 && x.games === 3).fit, 'no');
  assert.ok(s.every((x) => ['ok', 'maybe', 'no'].includes(x.fit)));
  assert.ok(s.every((x) => /点・/.test(x.label)));
});

test('[13.2-6] 残り時間の表示と、5分前・時間の知らせ', () => {
  assert.equal(T.remainText(23 * 60000), '残り 23分');
  assert.equal(T.remainText(22 * 60000 + 1), '残り 23分');               // 切り上げ
  assert.equal(T.remainText(45000), '残り 0:45');
  assert.equal(T.remainText(5000), '残り 0:05');
  assert.equal(T.remainText(0), '時間です');
  assert.equal(T.alertDue(10 * 60000, {}), null);
  assert.equal(T.alertDue(5 * 60000, {}), 'five');
  assert.equal(T.alertDue(4 * 60000, { five: true }), null);
  assert.equal(T.alertDue(0, { five: true }), 'end');
  assert.equal(T.alertDue(-1000, {}), 'end');                            // 5分前を逃しても時間は知らせる
  assert.equal(T.alertDue(-1000, { five: true, end: true }), null);
});
