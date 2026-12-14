'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../scoring.js');
const R = require('../results.js');

function play(state, seq) {
  for (const ch of seq) state = S.rallyWon(state, Number(ch));
  return state;
}
const when = new Date(2026, 11, 1, 14, 5); // 端末の時刻で 2026/12/1 14:05
const names = [{ players: ['山田', '佐藤'] }, { players: ['鈴木', '高橋'] }];

test('[2-2] 日付の表示', () => {
  assert.equal(R.formatDate(when), '2026/12/1 14:05');
  assert.equal(R.formatDate(new Date(2026, 0, 9, 9, 0).toISOString()), '2026/1/9 9:00');
});

test('[2-2] 終わった試合の結果: 各ゲームの点数・ゲーム数・勝者', () => {
  let s = S.createMatch({ type: 'doubles', teams: names });
  s = play(s, '0'.repeat(19) + '1'.repeat(19) + '00');   // 21-19
  s = play(s, '1'.repeat(21));                            // 0-21
  s = play(s, '0'.repeat(21));                            // 21-0
  const r = R.matchResult(s, 'm1', when);
  assert.equal(r.finished, true);
  assert.equal(r.winner, 0);
  assert.deepEqual(r.gamesWon, [2, 1]);
  assert.deepEqual(r.teams, ['山田・佐藤', '鈴木・高橋']);
  assert.deepEqual(R.gameLines(r), ['21-19', '0-21', '21-0']);
  assert.equal(R.summaryLine(r), '山田・佐藤 2 - 1 鈴木・高橋');
  assert.equal(R.resultText(r), [
    '🏸 バドミントン試合結果',
    '2026/12/1 14:05 ダブルス（21点・3ゲームマッチ）',
    '山田・佐藤 2 - 1 鈴木・高橋',
    '第1ゲーム 21-19',
    '第2ゲーム 0-21',
    '第3ゲーム 21-0',
    '勝者：山田・佐藤'
  ].join('\n'));
});

test('[2-2] 途中で終えた試合: 途中のゲームも残し、勝者なし', () => {
  let s = S.createMatch({ type: 'singles' });
  s = play(s, '1'.repeat(21) + '0001');
  const r = R.matchResult(s, 'm2', when);
  assert.equal(r.finished, false);
  assert.equal(r.winner, null);
  assert.deepEqual(R.gameLines(r), ['0-21', '3-1（途中）']);
  assert.match(R.resultText(r), /シングルス（21点・3ゲームマッチ）\nAチーム 0 - 1 Bチーム\n第1ゲーム 0-21\n第2ゲーム 3-1（途中）\n途中終了$/);
  // ゲームが終わった直後（0-0）なら途中のゲームは付けない
  const t = play(S.createMatch({ type: 'singles' }), '1'.repeat(21));
  assert.deepEqual(R.gameLines(R.matchResult(t, 'x', when)), ['0-21']);
});

test('[2-2] 1点も入っていない試合は記録しない', () => {
  const s = S.createMatch({ type: 'singles' });
  assert.equal(R.hasPlay(s), false);
  assert.equal(R.hasPlay(S.rallyWon(s, 0)), true);
  assert.equal(R.hasPlay(play(s, '0'.repeat(21))), true);
});

test('[2-2] 履歴: 新しい順、同じ試合は上書き、最大件数、削除', () => {
  const rec = (id) => ({ id, teams: ['a', 'b'], games: [], gamesWon: [0, 0], date: when.toISOString() });
  let list = [];
  list = R.addToHistory(list, rec('1'));
  list = R.addToHistory(list, rec('2'));
  assert.deepEqual(list.map((r) => r.id), ['2', '1']);
  const updated = Object.assign(rec('1'), { gamesWon: [2, 0] });
  list = R.addToHistory(list, updated);                 // 取り消して付け直した試合
  assert.deepEqual(list.map((r) => r.id), ['1', '2']);
  assert.deepEqual(list[0].gamesWon, [2, 0]);
  for (let i = 3; i <= 5; i++) list = R.addToHistory(list, rec(String(i)), 3);
  assert.deepEqual(list.map((r) => r.id), ['5', '4', '3']);
  list = R.removeFromHistory(list, '4');
  assert.deepEqual(list.map((r) => r.id), ['5', '3']);
  assert.deepEqual(R.addToHistory(null, rec('9')).map((r) => r.id), ['9']);
});

test('[2-2] 履歴の読み込み: 壊れたデータは捨てる', () => {
  const ok = R.matchResult(play(S.createMatch({ type: 'singles' }), '0'), 'a', when);
  assert.deepEqual(R.parseHistory(JSON.stringify([ok, { id: 1 }, null, 'x'])), [ok]);
  assert.deepEqual(R.parseHistory('{'), []);
  assert.deepEqual(R.parseHistory(null), []);
  assert.deepEqual(R.parseHistory('{"a":1}'), []);
});

test('[2-2] 結果は選手名の表示名を使う（未登録なら Aチーム）', () => {
  const s = play(S.createMatch({ type: 'singles', teams: [{ players: ['田中'] }, {}] }), '0');
  assert.deepEqual(R.matchResult(s, 'a', when).teams, ['田中', 'Bチーム']);
});

test('[2-4][13.1-3] 結果にルールとハンデを残す', () => {
  const S = require('../scoring.js');
  let s = S.createMatch({ type: 'singles', rules: S.rulesFor(11, 1), handicap: [0, 3],
    teams: [{ players: ['田中'] }, { players: ['伊藤'] }] });
  for (let i = 0; i < 11; i++) s = S.rallyWon(s, 0);
  const rec = R.matchResult(s, 'x', new Date('2026-12-14T10:00:00Z'));
  assert.equal(rec.rules, '11点・1ゲームマッチ');
  assert.deepEqual(rec.handicap, [0, 3]);
  assert.deepEqual(rec.players, [['田中'], ['伊藤']]);
  assert.equal(R.handicapText(rec), 'ハンデあり（伊藤 +3）');
  const text = R.resultText(rec);
  assert.match(text, /シングルス（11点・1ゲームマッチ）/);
  assert.match(text, /ハンデあり（伊藤 \+3）/);
  assert.equal(R.handicapText({ teams: ['a', 'b'] }), '');     // 古い記録にはない
});

test('[13.3-8] 結果にハイライトを残す', () => {
  const S = require('../scoring.js');
  let s = S.createMatch({ type: 'singles', rules: S.rulesFor(11, 1) });
  for (let i = 0; i < 11; i++) s = S.rallyWon(s, 0);
  const rec = R.matchResult(s, 'h', new Date(), { highlights: ['第1ゲーム 5-3 長いラリー（25秒）'] });
  assert.deepEqual(rec.highlights, ['第1ゲーム 5-3 長いラリー（25秒）']);
  assert.match(R.resultText(rec), /⭐ 第1ゲーム 5-3 長いラリー（25秒）$/);
  assert.deepEqual(R.matchResult(s, 'h', new Date()).highlights, []);
});
