'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const ST = require('../stats.js');

const rec = (type, a, b, winner, finished = true) => ({
  type, teams: [a.join('・'), b.join('・')], players: [a, b], winner: finished ? winner : null, finished
});
const H = [
  rec('doubles', ['山田', '佐藤'], ['鈴木', '高橋'], 0),
  rec('doubles', ['佐藤', '山田'], ['鈴木', '田中'], 1),
  rec('doubles', ['山田', '鈴木'], ['佐藤', '高橋'], 0),
  rec('singles', ['山田'], ['鈴木'], 0),
  rec('singles', ['山田'], ['鈴木'], 1, false),                 // 途中終了は数えない
  rec('doubles', ['', ''], ['鈴木', '高橋'], 1),                  // 名前なしの側は数えない
  { type: 'doubles', teams: ['伊藤・A2', 'Bチーム'], winner: 0, finished: true }   // 古い記録（players なし）
];

test('[3-2] 個人の勝率', () => {
  const s = ST.playerStats(H);
  const get = (n) => s.find((r) => r.name === n);
  assert.deepEqual([get('山田').played, get('山田').wins, get('山田').losses], [4, 3, 1]);
  assert.deepEqual([get('鈴木').played, get('鈴木').wins], [5, 3]);
  assert.equal(get('伊藤').wins, 1);
  assert.equal(s.some((r) => /^[AB]/.test(r.name)), false);
  assert.equal(ST.percent(get('山田').rate), '75%');
  assert.equal(s[0].name, '伊藤');                               // 100% が先頭
});

test('[3-2] ペアの勝率（名前の順番は問わない）', () => {
  const p = ST.pairStats(H);
  const yamasato = p.find((r) => r.name === '佐藤・山田');
  assert.deepEqual([yamasato.played, yamasato.wins], [2, 1]);
  assert.equal(p.find((r) => r.name === '鈴木・高橋').played, 2);
  assert.equal(p.some((r) => r.name.includes('伊藤')), false);   // 相方が未登録
});

test('[3-2] 相手別・パートナー別の勝率', () => {
  const vs = ST.vsStats(H, '山田');
  assert.deepEqual(vs.map((r) => [r.name, r.played, r.wins]).sort(), [['佐藤', 1, 1], ['田中', 1, 0], ['鈴木', 3, 2], ['高橋', 2, 2]].sort());
  const pt = ST.partnerStats(H, '山田');
  assert.deepEqual(pt.map((r) => [r.name, r.played, r.wins]).sort(), [['佐藤', 2, 1], ['鈴木', 1, 1]].sort());
  assert.deepEqual(ST.vsStats(H, 'いない人'), []);
  assert.deepEqual(ST.playerStats([]), []);
});
