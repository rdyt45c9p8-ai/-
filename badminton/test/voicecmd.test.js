'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../voicecmd.js');
const S = require('../scoring.js');

const P = (team) => ({ type: 'point', team });

test('[13.1-2] チームの呼び方いろいろで得点になる', () => {
  for (const t of ['Aチーム', 'エーチーム', 'ａチーム', 'A チーム', 'えーちーむ', '青', 'あお', 'A', 'a', 'Aに1点', '青チーム']) {
    assert.deepEqual(V.parse(t), P(0), t);
  }
  for (const t of ['Bチーム', 'ビーチーム', 'ｂ', 'ビー', '赤', 'あか', 'レッド', 'B', 'ビー点']) {
    assert.deepEqual(V.parse(t), P(1), t);
  }
});

test('[13.1-2] 取り消し・レット', () => {
  for (const t of ['取り消し', 'とりけし', '戻して', 'キャンセル', 'Aチーム取り消し']) assert.deepEqual(V.parse(t), { type: 'undo' }, t);
  assert.deepEqual(V.parse('レット'), { type: 'let' });
});

test('[13.1-2] 誤認識で点が入らないように、あいまいな言葉は無視する', () => {
  assert.equal(V.parse(''), null);
  assert.equal(V.parse('Aチームと Bチーム'), null);            // 両方
  assert.equal(V.parse('今日はいい天気ですねバドミントン日和'), null);  // 長い会話
  assert.equal(V.parse('ナイスショット'), null);
  assert.equal(V.parse('バドミントン'), null);                  // 「ビー」「エー」を含まない
  assert.equal(V.parse('びっくり'), null);                      // 1文字の「び」はそれだけのときだけ
  assert.equal(V.parse('あかん'), null);                         // 関西弁の「だめだ」
  assert.equal(V.parse('えー'), null);                           // つなぎの言葉
  assert.equal(V.parse('えっと'), null);
  assert.equal(V.parse('あおい'), null);
});

test('[13.1-2] 登録した選手名・チーム名でも得点できる', () => {
  const st = S.createMatch({ type: 'doubles', teams: [{ players: ['山田', '佐藤'] }, { players: ['鈴木', '高橋'] }] });
  const names = V.namesFromState(st);
  assert.deepEqual(names[0], ['山田', '佐藤', '山田佐藤']);
  assert.deepEqual(V.parse('山田', names), P(0));
  assert.deepEqual(V.parse('鈴木さん', names), P(1));
  assert.deepEqual(V.parse('山田佐藤', names), P(0));
  assert.equal(V.parse('山田と鈴木', names), null);
  assert.deepEqual(V.pick(['やまだ', '山田'], names), { cmd: P(0), text: '山田' });
  assert.equal(V.pick(['こんにちは'], names), null);
});

test('[13.6-2] 音声で得点して誤認識しても、取り消し1回で戻せる', () => {
  const r = S.Referee.create({ type: 'singles' });
  r.rally(0); r.rally(0);
  const before = JSON.stringify(r.state);
  const cmd = V.parse('赤');                                     // 本当は A のつもりだった
  r.rally(cmd.team);
  assert.notEqual(JSON.stringify(r.state), before);
  assert.deepEqual(V.parse('取り消し'), { type: 'undo' });
  r.undo();
  assert.equal(JSON.stringify(r.state), before);
});
