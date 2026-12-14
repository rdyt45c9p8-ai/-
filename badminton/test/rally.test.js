'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../rally.js');

test('[3-1] ラリーを数え、途切れたら記録（最高・平均）', () => {
  let s = R.createSession();
  for (let i = 0; i < 12; i++) s = R.hit(s);
  assert.equal(s.count, 12);
  s = R.miss(s);
  for (let i = 0; i < 8; i++) s = R.hit(s);
  s = R.miss(s);
  s = R.miss(s);                                           // 0回の途切れは数えない
  const st = R.stats(s);
  assert.deepEqual([st.attempts, st.best, st.avg, st.current], [2, 12, 10, 0]);
});

test('[3-1] 取り消しで1つ前に戻せる（数えすぎ・途切れの押し間違い）', () => {
  let s = R.createSession();
  s = R.hit(R.hit(R.hit(s)));
  s = R.undo(s);
  assert.equal(s.count, 2);
  s = R.miss(s);
  assert.equal(R.stats(s).attempts, 1);
  s = R.undo(s);                                           // 途切れを取り消すと続きから
  assert.equal(s.count, 2);
  assert.equal(R.stats(s).attempts, 0);
  assert.equal(s.best, 0);
  assert.equal(R.undo(R.createSession()).count, 0);
});

test('[3-1] 読み上げの区切り: 10回ごと、最高記録を超えた瞬間', () => {
  let s = R.createSession();
  const marks = [];
  for (let i = 0; i < 20; i++) { s = R.hit(s); const m = R.milestone(s); if (m) marks.push(m.type + m.count); }
  assert.deepEqual(marks, ['ten10', 'ten20']);
  s = R.miss(s);
  for (let i = 0; i < 21; i++) s = R.hit(s);
  assert.deepEqual(R.milestone(s), { type: 'best', count: 21 });
});

test('[3-1] 打球音の検出: 雑音の中の大きな音を数え、続けて数えすぎない', () => {
  let d = R.createDetector({ gapMs: 300, idleMs: 3000 });
  const hits = [];
  let t = 0;
  // 雑音 0.02 前後を1秒、そのあと 0.6 秒ごとに打球音（2コマ続く）
  const feed = (lv) => { const r = R.feed(d, lv, t); d = r.det; if (r.hit) hits.push(t); t += 20; return r; };
  for (let i = 0; i < 50; i++) feed(0.02 + (i % 3) * 0.005);
  for (let k = 0; k < 5; k++) {
    feed(0.5); feed(0.45);                                // 同じ音のなごりは数えない
    for (let i = 0; i < 28; i++) feed(0.02);
  }
  assert.equal(hits.length, 5);
  // 間が短すぎる音（ラケットの2度当たりなど）は1回
  d = R.createDetector({ gapMs: 300 });
  hits.length = 0;
  feed(0.5); feed(0.01); feed(0.5);
  assert.equal(hits.length, 1);
});

test('[3-1] しばらく音がなければ途切れたとみなす', () => {
  let d = R.createDetector({ idleMs: 3000 });
  let idle = 0;
  let r = R.feed(d, 0.8, 0); d = r.det;
  for (let t = 20; t <= 4000; t += 20) { r = R.feed(d, 0.01, t); d = r.det; if (r.idle) idle++; }
  assert.equal(idle, 1);                                   // 1回だけ
});

test('[3-1] 記録の保存', () => {
  let s = R.createSession();
  for (let i = 0; i < 7; i++) s = R.hit(s);
  const rec = R.record(s, new Date('2026-12-14T00:00:00Z'), 'mic');   // 途中の回数も記録に入る
  assert.deepEqual([rec.best, rec.attempts, rec.avg, rec.mode], [7, 1, 7, 'mic']);
  let list = R.addRecord([], rec);
  list = R.addRecord(list, R.record(R.createSession(), new Date(), 'tap'));   // 0回は残さない
  assert.equal(list.length, 1);
  assert.equal(R.allTimeBest(list), 7);
  assert.deepEqual(R.parseRecords('x'), []);
  assert.equal(R.parseRecords(JSON.stringify(list)).length, 1);
});
