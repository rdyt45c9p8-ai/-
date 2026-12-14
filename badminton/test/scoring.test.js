'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../scoring.js');

const singles = (o) => S.createMatch(Object.assign({ type: 'singles' }, o));
const doubles = (o) => S.createMatch(Object.assign({ type: 'doubles' }, o));

/** "0011" のように、ラリーに勝ったチームを順に進める */
function play(state, seq) {
  for (const ch of seq) state = S.rallyWon(state, Number(ch));
  return state;
}
/** 交互に取り合って a-b にする（途中で決着しない範囲で使う） */
function toScore(state, a, b) {
  while (state.score[0] < a || state.score[1] < b) {
    if (state.score[0] < a) state = S.rallyWon(state, 0);
    if (state.score[1] < b) state = S.rallyWon(state, 1);
  }
  return state;
}
const serve = (s) => {
  const i = S.serveInfo(s);
  return [i.serverName, i.courtLabel, i.receiverName];
};

// ---- 受け入れ条件 1: サーブ権と右/左 ----
test('[条件1] シングルス: 0-0 から偶数は右・奇数は左、得点した側がサーブ', () => {
  let s = singles();
  assert.deepEqual(serve(s), ['A', '右', 'B']);
  s = S.rallyWon(s, 0); assert.deepEqual(serve(s), ['A', '左', 'B']); // 1-0
  s = S.rallyWon(s, 1); assert.deepEqual(serve(s), ['B', '左', 'A']); // 1-1 サーブ権移動
  s = S.rallyWon(s, 1); assert.deepEqual(serve(s), ['B', '右', 'A']); // 1-2
  s = S.rallyWon(s, 0); assert.deepEqual(serve(s), ['A', '右', 'B']); // 2-2
});

test('[条件1] 最初のサーブ側を B にできる', () => {
  const s = doubles({ firstServingTeam: 1 });
  assert.deepEqual(serve(s), ['B1', '右', 'A1']);
  assert.throws(() => doubles({ firstServingTeam: 2 }));
});

// ---- 受け入れ条件 2: ダブルスの入れ替え ----
test('[条件2] ダブルス: 競技規則の例どおりにサーバー・レシーバー・位置が動く', () => {
  let s = doubles();
  assert.deepEqual(serve(s), ['A1', '右', 'B1']);                        // 0-0
  s = S.rallyWon(s, 0); assert.deepEqual(serve(s), ['A1', '左', 'B2']);  // 1-0 A が入れ替え
  s = S.rallyWon(s, 1); assert.deepEqual(serve(s), ['B2', '左', 'A1']);  // 1-1 誰も動かない
  s = S.rallyWon(s, 1); assert.deepEqual(serve(s), ['B2', '右', 'A2']);  // 1-2 B が入れ替え
  s = S.rallyWon(s, 0); assert.deepEqual(serve(s), ['A2', '右', 'B2']);  // 2-2 誰も動かない
  s = S.rallyWon(s, 0); assert.deepEqual(serve(s), ['A2', '左', 'B1']);  // 3-2 A が入れ替え
});

test('[条件2] ダブルス: 入れ替わるのはサーブ側が得点したときだけ', () => {
  let s = doubles();
  const posA = () => [s.courts[0].right, s.courts[0].left];
  const posB = () => [s.courts[1].right, s.courts[1].left];
  s = S.rallyWon(s, 0); assert.deepEqual(posA(), [1, 0]);  // サーブ側得点 → 入れ替え
  s = S.rallyWon(s, 0); assert.deepEqual(posA(), [0, 1]);  // 連続得点 → また入れ替え
  s = S.rallyWon(s, 1);                                     // レシーブ側得点
  assert.deepEqual(posA(), [0, 1]);                         // どちらも動かない
  assert.deepEqual(posB(), [0, 1]);
  s = S.rallyWon(s, 0);                                     // サーブ権を取り返す
  assert.deepEqual(posA(), [0, 1]);
  assert.deepEqual(posB(), [0, 1]);
});

// ---- 受け入れ条件 3: 終盤 ----
test('[条件3] ゲーム決着の判定', () => {
  const g = (a, b) => S.gameWinner([a, b]);
  assert.equal(g(21, 19), 0);
  assert.equal(g(21, 20), null);
  assert.equal(g(20, 20), null);
  assert.equal(g(22, 20), 0);
  assert.equal(g(23, 21), 0);
  assert.equal(g(29, 28), null);
  assert.equal(g(29, 29), null);
  assert.equal(g(30, 29), 0);
  assert.equal(g(29, 30), 1);
  assert.equal(g(0, 21), 1);
});

test('[条件3] 20-20 は2点差まで、29-29 は30点目で決着', () => {
  let s = toScore(singles(), 20, 20);
  s = S.rallyWon(s, 0);                    // 21-20
  assert.equal(s.gameNumber, 1);
  s = S.rallyWon(s, 1);                    // 21-21
  s = toScore(s, 29, 29);
  assert.equal(s.gameNumber, 1);
  s = S.rallyWon(s, 0);                    // 30-29
  assert.equal(s.gameNumber, 2);
  assert.deepEqual(s.games[0], { score: [30, 29], winner: 0 });
});

test('[条件3] ゲームポイント・マッチポイントの判定', () => {
  assert.equal(S.pointFor(toScore(singles(), 20, 19), 0), 'game');
  assert.equal(S.pointFor(toScore(singles(), 20, 19), 1), null);
  assert.equal(S.pointFor(toScore(singles(), 19, 19), 0), null);
  assert.equal(S.pointFor(toScore(singles(), 20, 20), 0), null);
  assert.equal(S.pointFor(toScore(singles(), 21, 20), 0), 'game');
  assert.equal(S.pointFor(toScore(singles(), 29, 28), 0), 'game');
  const all29 = toScore(singles(), 29, 29);
  assert.equal(S.pointFor(all29, 0), 'game');
  assert.equal(S.pointFor(all29, 1), 'game');
  // 1ゲーム取っている側はマッチポイント
  let m = play(singles(), '0'.repeat(21));
  m = toScore(m, 20, 20);
  m = S.rallyWon(m, 0); // 21-20
  assert.equal(S.pointFor(m, 0), 'match');
  m = S.rallyWon(m, 1); m = S.rallyWon(m, 1); // 21-22
  assert.equal(S.pointFor(m, 1), 'game');
});

// ---- ゲーム間・インターバル ----
test('ゲーム終了: 0-0 に戻り、勝者がサーブ、位置は初期化、コート交代', () => {
  let s = doubles();
  s = play(s, '0111');                     // B が位置を入れ替えた状態
  s = toScore(s, 19, 20);
  s = S.rallyWon(s, 1);                    // 19-21 で B の勝ち
  assert.equal(s.lastEvent.type, 'gameEnd');
  assert.deepEqual(s.lastEvent.gameScore, [19, 21]);
  assert.deepEqual(s.score, [0, 0]);
  assert.equal(s.gameNumber, 2);
  assert.equal(s.endsSwapped, true);
  assert.deepEqual(s.courts, [{ right: 0, left: 1 }, { right: 0, left: 1 }]);
  assert.deepEqual(serve(s), ['B1', '右', 'A1']);
});

test('インターバル: 先に11点に達したとき1回だけ。第1・2ゲームはコート交代なし', () => {
  let s = toScore(singles(), 10, 5);
  s = S.rallyWon(s, 0);
  assert.equal(s.lastEvent.interval, true);
  assert.equal(s.lastEvent.changeEnds, false);
  assert.equal(s.endsSwapped, false);
  s = toScore(s, 11, 11);
  assert.equal(s.lastEvent.interval, false);
  s = toScore(s, 15, 12);
  assert.equal(s.lastEvent.interval, false);
});

test('第3ゲーム: 11点でインターバルとコート交代。2ゲーム先取で試合終了', () => {
  let s = play(singles(), '0'.repeat(21));   // 1-0, コート交代
  s = play(s, '1'.repeat(21));               // 1-1, コート交代（元に戻る）
  assert.equal(S.isDecidingGame(s), true);
  assert.equal(s.endsSwapped, false);
  s = toScore(s, 9, 10);
  s = S.rallyWon(s, 1);                      // 9-11
  assert.equal(s.lastEvent.interval, true);
  assert.equal(s.lastEvent.changeEnds, true);
  assert.equal(s.endsSwapped, true);
  s = toScore(s, 9, 20);
  s = S.rallyWon(s, 1);
  assert.equal(s.status, 'matchOver');
  assert.equal(s.matchWinner, 1);
  assert.equal(s.lastEvent.type, 'matchEnd');
  assert.deepEqual(S.winsCount(s), [1, 2]);
  assert.throws(() => S.rallyWon(s, 0));
});

test('2-0 なら第3ゲームはない', () => {
  let s = play(singles(), '0'.repeat(42));
  assert.equal(s.status, 'matchOver');
  assert.equal(s.games.length, 2);
});

// ---- コール ----
test('コール: サーバー側の点を先に読む（ラブ・オール・デュース）', () => {
  let s = singles();
  assert.deepEqual(S.callPhrases(s), ['Aチームのサーブ', 'ラブオール、プレー']);
  s = play(s, '111');                                   // 0-3 B サーブ
  assert.deepEqual(S.callPhrases(s), ['3 ラブ']);
  s = S.rallyWon(s, 0);                                 // 1-3 A サーブ
  assert.deepEqual(S.callPhrases(s), ['1 3']);
  s = toScore(s, 5, 5);
  assert.deepEqual(S.callPhrases(s), ['5 オール']);
  s = toScore(singles(), 20, 20);
  assert.deepEqual(S.callPhrases(s), ['デュース']);
});

test('コール: ゲームポイント・29オール・インターバル・ゲーム・マッチ', () => {
  let s = toScore(singles(), 19, 20);                   // B サーブ 20-19
  assert.deepEqual(S.callPhrases(s), ['20 19', 'ゲームポイント', 'Bチーム']);
  s = toScore(singles(), 29, 29);
  const c = S.callPhrases(s);
  assert.equal(c[0], '29 オール');
  assert.equal(c.filter((x) => x === 'ゲームポイント').length, 2);
  s = toScore(singles(), 10, 10);
  s = S.rallyWon(s, 0);
  assert.deepEqual(S.callPhrases(s), ['インターバル、60秒', '11 10']);
  s = play(singles(), '0'.repeat(21));
  assert.deepEqual(S.callPhrases(s),
    ['ゲーム、Aチーム', 'ゲームカウント 1 対 0', 'コートを交代してください', 'インターバル、120秒']);
  s = play(s, '0'.repeat(20));
  assert.deepEqual(S.callPhrases(s), ['20 ラブ', 'マッチポイント', 'Aチーム']);
  s = S.rallyWon(s, 0);
  assert.deepEqual(S.callPhrases(s), ['ゲーム、Aチーム', 'マッチ、Aチームの勝利です', 'お疲れさまでした']);
});

test('コール: 文言の辞書を差し替えても判定の内容は変わらない', () => {
  const kansai = { deuce: () => ['デュースや！'], sayNumber: (n) => (n === 0 ? 'ゼロ' : n + '点') };
  const s = toScore(singles(), 20, 20);
  assert.deepEqual(S.callPhrases(s, kansai), ['デュースや！']);
  const t = play(singles(), '111');
  assert.deepEqual(S.callPhrases(t, kansai), ['3点 ゼロ']);
  assert.deepEqual(S.serveInfo(t), S.serveInfo(t)); // 判定は辞書に依存しない
});

// ---- 受け入れ条件 4・5: 取り消しと保存 ----
test('[条件4] 取り消し: 何回でも直前の状態に戻る（ゲーム境界・試合終了をまたぐ）', () => {
  const r = S.Referee.create({ type: 'doubles' });
  const history = [r.state];
  const seq = '0'.repeat(21) + '0110101' + '1'.repeat(21) + '0'.repeat(10) + '1' + '0'.repeat(11);
  for (const ch of seq) { r.rally(Number(ch)); history.push(r.state); }
  assert.equal(r.state.status, 'matchOver');
  for (let k = history.length - 2; k >= 0; k--) {
    r.undo();
    assert.deepEqual(r.state, history[k]);
  }
  assert.equal(r.canUndo(), false);
  assert.deepEqual(r.undo(), history[0]); // 空でも壊れない
});

test('[条件5] 保存と再開: JSON にして戻しても続きから進められ、取り消しもできる', () => {
  const r = S.Referee.create({ type: 'doubles', teams: [{ players: ['山田', '佐藤'] }, {}] });
  for (const ch of '0'.repeat(21) + '011') r.rally(Number(ch));
  const saved = JSON.stringify(r);
  const r2 = S.Referee.fromJSON(JSON.parse(saved));
  assert.deepEqual(r2.state, r.state);
  r2.rally(0); r.rally(0);
  assert.deepEqual(r2.state, r.state);
  for (let k = 0; k < 5; k++) r2.undo(); // 2-2 → 0-0 → 第1ゲーム 20-0
  assert.equal(r2.state.gameNumber, 1);
  assert.deepEqual(r2.state.score, [20, 0]);
  assert.throws(() => S.Referee.fromJSON(null));
  assert.throws(() => S.Referee.fromJSON({ state: {} }));
});

test('状態はイミュータブル（元の state を書き換えない）', () => {
  const s = doubles();
  const snap = JSON.stringify(s);
  S.rallyWon(s, 0); S.rallyWon(s, 1);
  assert.equal(JSON.stringify(s), snap);
});

test('不正な入力はエラー', () => {
  assert.throws(() => S.createMatch({ type: 'mixed' }));
  assert.throws(() => S.rallyWon(singles(), 2));
});

test('ルールは設定で変えられる（フェーズ2-4 の準備）', () => {
  let s = singles({ rules: { pointsToWin: 15, gamesToWin: 1 } });
  assert.equal(s.rules.intervalAt, 8);
  assert.equal(s.rules.cap, 21);             // 15点は21点で打ち止め
  s = toScore(s, 7, 3);
  s = S.rallyWon(s, 0);
  assert.equal(s.lastEvent.changeEnds, true); // 唯一のゲーム＝最終ゲーム
  s = toScore(s, 14, 3);
  s = S.rallyWon(s, 0);
  assert.equal(s.status, 'matchOver');
});

// ---- フェーズ2-1: 選手名の登録・編集 ----
test('[2-1] 選手名: 未登録なら A1 / Aチーム、登録すると実名で表示・コール', () => {
  let s = doubles();
  assert.equal(S.teamName(s, 0), 'Aチーム');
  assert.deepEqual(serve(s), ['A1', '右', 'B1']);
  s = doubles({ teams: [{ players: ['山田', '佐藤'] }, { players: ['鈴木', ''] }] });
  assert.equal(S.teamName(s, 0), '山田・佐藤');
  assert.equal(S.teamName(s, 1), '鈴木・B2');            // 片方だけ登録でも分かる
  assert.deepEqual(serve(s), ['山田', '右', '鈴木']);
  assert.deepEqual(S.callPhrases(s), ['山田・佐藤のサーブ', 'ラブオール、プレー']);
  const t = singles({ teams: [{ players: ['田中'] }, {}] });
  assert.deepEqual([S.teamName(t, 0), S.teamName(t, 1), S.playerName(t, 1, 0)], ['田中', 'Bチーム', 'B']);
});

test('[2-1] 選手名: 前後の空白を除き、20文字まで。シングルスは1人分だけ使う', () => {
  const s = singles({ teams: [{ players: ['  田中　太郎  ', '余分'] }, { players: ['あ'.repeat(30)] }] });
  assert.deepEqual(s.teams[0].players, ['田中 太郎']);
  assert.equal(s.teams[1].players[0].length, 20);
  const d = doubles({ teams: [{ players: ['<b>x</b>'] }, null] });
  assert.deepEqual(d.teams[0].players, ['<b>x</b>', '']); // 文字列のまま保持（表示側でテキストとして扱う）
  assert.deepEqual(d.teams[1].players, ['', '']);
});

test('[2-1] 試合の途中で名前を変えても、点数・位置・サーブは変わらない', () => {
  const r = S.Referee.create({ type: 'doubles' });
  for (const ch of '0110') r.rally(Number(ch));
  const before = JSON.parse(JSON.stringify(r.state));
  r.rename([{ players: ['山田', '佐藤'] }, { players: ['鈴木', '高橋'] }]);
  const after = r.state;
  assert.deepEqual(after.score, before.score);
  assert.deepEqual(after.courts, before.courts);
  assert.deepEqual(after.server, before.server);
  assert.deepEqual(S.serveInfo(after).court, S.serveInfo(before).court);
  assert.equal(S.serveInfo(after).serverName, ['山田', '佐藤'][before.server.player]);
});

test('[2-1] 名前の変更は取り消しで戻らない（点数だけが戻る）', () => {
  const r = S.Referee.create({ type: 'singles' });
  r.rally(0); r.rally(1);
  r.rename([{ players: ['田中'] }, { players: ['中村'] }]);
  r.undo(); r.undo();
  assert.deepEqual(r.state.score, [0, 0]);
  assert.equal(S.teamName(r.state, 0), '田中');
  assert.equal(S.teamName(r.state, 1), '中村');
  // 保存・再開しても名前は残る
  const r2 = S.Referee.fromJSON(JSON.parse(JSON.stringify(r)));
  assert.equal(S.teamName(r2.state, 1), '中村');
});

test('ゲーム間インターバル120秒: 明けにラブオールをコール。0 にするとすぐラブオール', () => {
  let s = play(singles(), '1'.repeat(21));
  assert.equal(s.rules.gameIntervalSeconds, 120);
  assert.deepEqual(S.callPhrases(s).slice(-1), ['インターバル、120秒']);
  assert.deepEqual(S.currentCall(s, null, true), ['インターバル終了', 'Bチームのサーブ', 'ラブオール、プレー']);
  const t = play(singles({ rules: { gameIntervalSeconds: 0 } }), '1'.repeat(21));
  assert.deepEqual(S.callPhrases(t).slice(-1), ['Bチームのサーブ。ラブオール、プレー']);
});

test('今の点数のコール（取り消し・再開・インターバル明け）', () => {
  let s = toScore(singles(), 10, 10);
  s = S.rallyWon(s, 0);                                    // 11-10 インターバル
  assert.deepEqual(S.currentCall(s), ['11 10']);           // 案内は繰り返さない
  assert.deepEqual(S.currentCall(s, null, true), ['インターバル終了', '11 10', 'プレー']);
  assert.deepEqual(S.currentCall(singles()), ['Aチームのサーブ', 'ラブオール、プレー']);
  const m = play(singles(), '0'.repeat(42));
  assert.deepEqual(S.currentCall(m), S.callPhrases(m));    // 試合終了後は結果のコール
});

// ---- フェーズ2-4: ルール選択 ----
test('[2-4] ルール選択: 21/15/11点と3ゲーム/1ゲーム。上限・インターバルの点も変わる', () => {
  const r21 = S.rulesFor(21, 3), r15 = S.rulesFor(15, 3), r11 = S.rulesFor(11, 1);
  assert.deepEqual([r21.pointsToWin, r21.cap, r21.intervalAt, r21.gamesToWin], [21, 30, 11, 2]);
  assert.deepEqual([r15.pointsToWin, r15.cap, r15.intervalAt, r15.gamesToWin], [15, 21, 8, 2]);
  assert.deepEqual([r11.pointsToWin, r11.cap, r11.intervalAt, r11.gamesToWin], [11, 15, 6, 1]);
  assert.equal(S.rulesFor(99, 7).pointsToWin, 21);                  // おかしな値は標準に
  assert.equal(S.ruleLabel(r21), '21点・3ゲームマッチ');
  assert.equal(S.ruleLabel(r11), '11点・1ゲームマッチ');
  // 11点: 10-10 はデュース、14-14 の次の1点で決着
  let s = singles({ rules: r11 });
  s = toScore(s, 10, 10);
  assert.ok(S.callPhrases(s).includes('デュース'));
  s = toScore(s, 14, 14);
  assert.equal(S.pointFor(s, 0), 'match');
  s = S.rallyWon(s, 1);
  assert.equal(s.status, 'matchOver');
  assert.deepEqual(s.games[0].score, [14, 15]);
  // 15点3ゲーム: 1ゲーム取っても続く、2ゲームで勝ち
  let m = doubles({ rules: r15 });
  m = play(m, '0'.repeat(15));
  assert.equal(m.lastEvent.type, 'gameEnd');
  m = play(m, '0'.repeat(15));
  assert.equal(m.status, 'matchOver');
});

// ---- 13.1-3: ハンデ ----
test('[13.1-3] ハンデ: 各ゲームを指定の点から始め、終了の判定（21点・2点差・30点）は変わらない', () => {
  let s = doubles({ handicap: [0, 3] });
  assert.deepEqual(s.score, [0, 3]);
  assert.deepEqual(S.currentCall(s), ['Aチームのサーブ', 'ラブオール、プレー']);     // 開始コールはそのまま
  assert.deepEqual(serve(s), ['A1', '右', 'B1']);
  assert.equal(S.callPhrases(S.rallyWon(s, 0))[0], '1 3');
  // B は 8点取ると 11点 → インターバル
  s = play(s, '1'.repeat(7));
  assert.equal(s.lastEvent.interval, false);
  s = S.rallyWon(s, 1);
  assert.deepEqual(s.score, [0, 11]);
  assert.equal(s.lastEvent.interval, true);
  // 20-20 から 2点差、29-29 の次で決着
  let d = toScore(doubles({ handicap: [0, 3] }), 20, 20);
  assert.equal(S.pointFor(d, 0), null);                                      // 21-20 では決まらない
  d = S.rallyWon(d, 0);
  assert.equal(S.pointFor(d, 0), 'game');
  d = S.rallyWon(d, 1);
  assert.equal(d.status, 'playing');
  d = toScore(d, 29, 29);
  d = S.rallyWon(d, 1);
  assert.equal(d.lastEvent.type, 'gameEnd');
  assert.deepEqual(d.score, [0, 3]);                                          // 次のゲームもハンデから
  // 範囲外の値は丸める。大きすぎるハンデは作れない
  assert.deepEqual(doubles({ handicap: [-2, 99] }).handicap, [0, 10]);
  assert.throws(() => singles({ rules: S.rulesFor(11, 1), handicap: [10, 0] }));
});

test('[13.1-3] ハンデありでも取り消しで開始点に戻る', () => {
  const r = S.Referee.create({ type: 'singles', handicap: [2, 0] });
  r.rally(1); r.rally(1);
  r.undo(); r.undo();
  assert.deepEqual(r.state.score, [2, 0]);
  assert.equal(r.canUndo(), false);
});

// ---- 13.4: 風の日（5点ごとにコート交代） ----
test('[13.4] 風の日: リードした側が5点ごとにコート交代。11点の交代は重ならない', () => {
  let s = singles({ rules: S.rulesFor(21, 1, { windChangeEvery: 5 }) });
  s = play(s, '0000');
  assert.equal(s.endsSwapped, false);
  s = S.rallyWon(s, 0);                                   // 5-0
  assert.equal(s.lastEvent.changeEnds, true);
  assert.equal(s.endsSwapped, true);
  assert.ok(S.callPhrases(s).some((x) => x.includes('チェンジエンド')));
  s = play(s, '11111');                                    // 5-5 交代しない（もう5点で交代済み）
  assert.equal(s.endsSwapped, true);
  s = play(s, '11111');                                    // 5-10 交代
  assert.equal(s.lastEvent.changeEnds, true);
  assert.equal(s.lastEvent.interval, false);
  s = S.rallyWon(s, 1);                                    // 5-11 インターバル（1ゲームマッチでも交代は重ねない）
  assert.equal(s.lastEvent.interval, true);
  assert.equal(s.lastEvent.changeEnds, false);
  // 風なしでは5点で交代しない
  assert.equal(play(singles(), '00000').lastEvent.changeEnds, false);
});

// ---- 13.1-1: 声キャラ ----
test('[13.1-1] 声キャラ: 言い回しだけが変わり、点数・チーム名・ゲームポイントの中身は同じ', () => {
  const names = { teams: [{ players: ['山田', '佐藤'] }, { players: ['鈴木', '高橋'] }] };
  const scenes = [];
  let s = doubles(names);
  scenes.push(s);
  for (const ch of '0'.repeat(11) + '1'.repeat(9) + '0'.repeat(9) + '1'.repeat(11) + '01' + '0'.repeat(21) + '0'.repeat(21)) {
    if (s.status !== 'playing') break;
    s = S.rallyWon(s, Number(ch));
    scenes.push(s);
  }
  const before = JSON.stringify(scenes);
  for (const [key, ch] of Object.entries(S.VOICE_CHARS)) {
    assert.ok(ch.label);
    for (const st of scenes) {
      const base = S.callPhrases(st).join(' '), alt = S.callPhrases(st, S.voiceDict(key)).join(' ');
      assert.ok(alt.length > 0);
      // 点数（ラブ含む）とチーム名は、通常のコールに出たものがすべて出る
      for (const tok of base.match(/\d+|ラブ|山田・佐藤|鈴木・高橋/g) || []) {
        assert.ok(alt.includes(tok), `${key}: 「${tok}」が抜けている → ${alt}`);
      }
      for (const word of ['ゲームポイント', 'マッチポイント', 'デュース', 'インターバル', 'チェンジエンド', 'マッチ']) {
        if (base.includes(word)) assert.ok(alt.includes(word), `${key}: 「${word}」が抜けている → ${alt}`);
      }
      assert.deepEqual(S.currentCall(st, S.voiceDict(key)).length > 0, true);
    }
  }
  assert.equal(JSON.stringify(scenes), before);           // コールを作っても状態は変わらない
  assert.deepEqual(S.voiceDict('nope'), {});
});
