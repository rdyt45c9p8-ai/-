'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../highlights.js');
const S = require('../scoring.js');

/** seq の各点を、間隔 gaps[i] ミリ秒で入れていく */
function run(seq, gaps, setup) {
  let st = S.createMatch(Object.assign({ type: 'singles' }, setup));
  let tr = H.restart(H.createTracker(), 0);
  let now = 0;
  const all = [];
  [...seq].forEach((ch, i) => {
    now += gaps ? gaps[i] : 5000;
    const prev = st;
    st = S.rallyWon(st, Number(ch));
    const r = H.onPoint(tr, prev, st, now);
    tr = r.tracker;
    all.push(r);
  });
  return { st, tr, all };
}
const types = (r) => r.tags.map((t) => t.type);

test('[13.3-8] 長いラリー: 20秒以上、または最近のラリーの2倍以上（12秒以上）', () => {
  const { all } = run('010101', [5000, 6000, 25000, 6000, 13000, 9000]);
  assert.deepEqual(types(all[2]), ['long']);
  assert.equal(all[2].tags[0].sec, 25);
  assert.equal(all[2].ms, 25000);
  assert.deepEqual(types(all[3]), []);
  assert.deepEqual(types(all[4]), ['long']);        // 13秒 ≥ 中央値6秒の2倍
  assert.deepEqual(types(all[5]), []);
  assert.equal(H.tagLabel(all[2].tags[0]), '長いラリー（25秒）');
});

test('[13.3-8] インターバルをはさんだ間隔は、ラリーの長さとして数えない', () => {
  const gaps = Array(11).fill(4000).concat([90000, 4000]);   // 11点目でインターバル → 90秒後に次の点
  const { all } = run('0'.repeat(13), gaps);
  assert.equal(all[10].tags.length, 0);
  assert.equal(all[11].ms, null);
  assert.deepEqual(types(all[11]), []);
  assert.equal(all[12].ms, 4000);
});

test('[13.3-8] 逆転: 5点以上リードされた側がリードを奪った点。1ゲームに1回', () => {
  // B が 0-6 とリード → A が 7-6 で逆転
  const { all, tr } = run('1111110000000' + '1' + '0');
  const idx = all.findIndex((r) => types(r).includes('comeback'));
  assert.equal(idx, 12);
  assert.equal(all[12].tags.find((t) => t.type === 'comeback').from, 6);
  assert.equal(all.filter((r) => types(r).includes('comeback')).length, 1);   // 7-7 → 8-7 では出ない
  assert.equal(H.eventLabel(tr.events[0]), '第1ゲーム 7-6 逆転（6点差から）');
  // 4点差からでは逆転にしない
  assert.equal(run('11110000' + '0').all.some((r) => types(r).includes('comeback')), false);
});

test('[13.3-8] デュースからの決着（21点は20-20から、11点は10-10から）', () => {
  let seq = '';
  for (let i = 0; i < 20; i++) seq += '01';
  seq += '00';                                                 // 22-20
  let { all } = run(seq);
  assert.deepEqual(types(all[all.length - 1]), ['deuce']);
  assert.equal(all[all.length - 1].tracker.events.slice(-1)[0].score.join('-'), '22-20');
  // ストレートの 21-5 はデュースではない
  assert.equal(run('00000' + '1'.repeat(5) + '0'.repeat(16)).all.some((r) => types(r).includes('deuce')), false);
  // 11点ルール
  let s11 = '';
  for (let i = 0; i < 10; i++) s11 += '01';
  ({ all } = run(s11 + '11', null, { rules: S.rulesFor(11, 1) }));
  assert.deepEqual(types(all[all.length - 1]), ['deuce']);
});

test('[13.3-8] 取り消すと、その点のハイライトを外す', () => {
  let { st, tr } = run('010', [5000, 5000, 30000]);
  assert.equal(tr.events.length, 1);
  const r = S.Referee.create({ type: 'singles' });
  r.rally(0); r.rally(1);                                      // 取り消した後の状態 = 2点目まで
  tr = H.onUndo(tr, r.state, 99999);
  assert.equal(tr.events.length, 0);
  assert.equal(tr.skip, true);
  assert.ok(st);
});

test('[13.3-8] 録画から残す長さ: 推定ラリー + 2秒、4〜10秒', () => {
  assert.equal(H.clipSeconds(25000, 10), 10);
  assert.equal(H.clipSeconds(5000, 10), 7);
  assert.equal(H.clipSeconds(1000, 10), 4);
  assert.equal(H.clipSeconds(null, 10), 8);
});
