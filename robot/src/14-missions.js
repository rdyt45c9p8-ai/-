// ───────── 作戦1〜5と無限戦線（6〜20 は 14e-campaign.js） ─────────
const CAST = {
  republic: { boss: 'オルガ提督', op: '管制官ミオ', rival: 'セヴラン', foe: '帝国軍', ally: 'セントリー隊' },
  empire: { boss: 'ドレイク司令', op: '管制官ヘルガ', rival: 'ユナ', foe: '共和国軍', ally: 'ガルム隊' },
};
const MISSIONS = {
  republic: [
    { stage: 'city', name: '首都防衛', brief: '帝国軍の先遣隊が首都ルミナに降下した。市街に入った敵機をすべて倒せ。', goal: '敵をすべて倒す', song: 'battle', run: opening },
    { stage: 'desert', name: '砂塵の砲台', brief: '帝国の対空砲台が補給船の道をふさいでいる。味方と砂漠へ降り、4基の砲台を壊せ。', goal: '砲台を4基壊す', song: 'battle', run: turrets },
    { stage: 'ice', name: '氷原の影', brief: '氷の衛星で通信が途絶えた。帝国の隊長機「エリートストライカー」が目撃されている。', goal: '敵の部隊を退ける', song: 'battle', run: firstDuel },
    { stage: 'night', name: '灯の消えた街', brief: '停電した首都に親衛隊が侵入した。エリートストライカーとの決着をつけろ。', goal: 'エリートストライカーを倒す', song: 'battle', run: lastDuel },
    { stage: 'moon', name: '動き出した要塞', brief: '帝国の移動要塞「テュポーン」が月で起動した。撃たれる前に止めろ。', goal: 'テュポーンを破壊する', song: 'battle', run: fortress },
  ],
  empire: [
    { stage: 'desert', name: '砂漠の夜明け', brief: '共和国軍の駐屯地を叩く。最初の一撃で、帝国の力を思い知らせろ。', goal: '敵をすべて倒す', song: 'battle', run: opening },
    { stage: 'ice', name: '氷下の砲列', brief: '氷原に並ぶ共和国の砲台が艦隊の道をふさいでいる。4基とも沈黙させろ。', goal: '砲台を4基壊す', song: 'battle', run: turrets },
    { stage: 'city', name: '首都急襲', brief: '首都ルミナへ降下する。共和国の隊長機「ヴァンガード」が迎え撃ってくるはずだ。', goal: '敵の部隊を退ける', song: 'battle', run: firstDuel },
    { stage: 'night', name: '灯の消えた街', brief: '停電した首都に近衛隊が集結した。ヴァンガードとの決着をつけろ。', goal: 'ヴァンガードを倒す', song: 'battle', run: lastDuel },
    { stage: 'moon', name: '月を落とす日', brief: '共和国最後の盾、移動要塞「アトラス」を破壊せよ。月をとれば戦争は終わる。', goal: 'アトラスを破壊する', song: 'battle', run: fortress },
  ],
};
// 声の持ち主。数字はパイロットの番号
const WHO = { republic: { op: 4, boss: 'olga', rival: 8 }, empire: { op: 9, boss: 13, rival: 2 } };
const LINES = {
  opening: { republic: ['ルミナ管制です。敵機は市街の中央に集まっています。', '新型の初陣だな。街ごと守りきれ。'], empire: ['こちらヘルガ。敵の駐屯地を捕捉しました。', '容赦はいらん。一機も帰すな。'] },
  rivalIn: { republic: ['その白い機体……共和国の新型か。どれほどのものか見せてもらう。', '帝国の隊長機です。気をつけて。'], empire: ['ここから先へは行かせない。ヴァンガード、出ます。', '共和国の隊長機です。油断なさらずに。'] },
  rivalOut: { republic: ['……いい腕だ。次は仕留める。', '敵の隊長機、離脱しました。'], empire: ['この機体じゃ、まだ……。必ず、あなたを止める。', '敵の隊長機、離脱しました。'] },
  duel: { republic: ['待っていたぞ。今夜はどちらかが灰になる。', '全機、手を出すな。これは二機の戦いだ。'], empire: ['この街には、まだ人がいる。ここで終わらせる。', '好きにさせてやれ。邪魔は許さん。'] },
  duelHalf: { republic: 'まだだ。まだ、落ちんよ。', empire: 'まだ動く……動いて、ヴァンガード！' },
  duelEnd: { republic: ['……見事だ。帝国の夜は、長かった。', '敵の隊長機、撃破。みんな、あなたを待っています。'], empire: ['ごめん、みんな……あとは、月で……。', '敵の隊長機、撃破。残るは月だけです。'] },
  boss: { republic: ['地震計に反応。……違う、歩いてる。あれが全部、機体です！', '脚を狙え。倒れれば動力炉がむき出しになる。'], empire: ['巨大な熱源、接近。共和国の移動要塞です！', '脚を狙え。倒れれば動力炉がむき出しになる。'] },
  bossHalf: { republic: '出力が上がっています。攻撃が激しくなります。', empire: '敵の動力炉、限界を超えています。攻撃が来ます。' },
  end: { republic: ['要塞、沈黙。……終わったんですね。', '全艦に告ぐ。戦争は、今日で終わりだ。'], empire: ['要塞、沈黙。月は我々のものです。', 'よくやった。今日から、ここも帝国だ。'] },
};
// 話す人の顔と声を付けて出す。その人が自分のパイロットのときは、ほかの人が伝える（声なし）
const say = (g, who, t) => { const q = WHO[g.side][who], id = q > 0 ? 'p' + q : q, S = SAYS[id] || {}; if (g.player && g.player.pl === q) return hud.say(who === 'op' ? '管制室' : who === 'king' ? '敵の通信' : '司令部', t); hud.say(CAST[g.side][who], t, { p: q > 0 ? q : 0, id, key: Object.keys(S).find((k) => S[k] === t) }); };
function* opening(g) {
  yield 1.6; say(g, 'op', LINES.opening[g.side][0]); const H = (...a) => input.how(...a); hud.tip(H('左を指でなぞって移動。右の空いた所をなぞると向きが変わる', 'WASDで移動、マウスで向きを変える', '左スティックで移動、右スティックで向きを変える。メインの武器はRT'), 8); yield g.wave([['grunt', 1]]);
  g.heal(0.2); say(g, 'boss', LINES.opening[g.side][1]);
  yield g.wave([['grunt', 2]]); g.heal(0.25); hud.tip(H('武器は「メイン」と「サブ」。', '左クリックがメイン、右クリックがサブの武器。', 'RTがメイン、RBがサブの武器。') + (g.player.shared ? '片方の弾がなくなったら、もう片方で戦う' : 'いっしょに押すと、両方で撃てる'), 6);
  yield g.wave([['grunt', 2], ['flyer', 1]]); g.heal(0.25); const B = g.player.slashy ? '斬る。続けて押すと3段まで出る' : '体当たりする'; hud.tip(H('「格闘」で敵へ飛びこんで', 'Fで敵へ飛びこんで', 'Xで敵へ飛びこんで') + B, 5); yield 5; hud.tip(H('黄色い「!」が出たら「ダッシュ」でよけるか、「シールド」で受ける', '黄色い「!」が出たらShiftでよけるか、Eで受ける', '黄色い「!」が出たらBでよけるか、LTで受ける'), 6); yield 1.5;
  say(g, 'op', '増援を確認。大きい反応がひとつ混じっています。'); { hud.tip(H('「肩」を押すと、肩の装備を使う', 'Cで肩の装備を使う', 'LBで肩の装備を使う'), 5); yield 5; } hud.tip(H('ゲージが満ちたら「解除」。もう一度押すと必殺技', 'ゲージが満ちたらRでリミッター解除。もう一度押すと必殺技', 'ゲージが満ちたらYでリミッター解除。もう一度押すと必殺技'), 7); yield g.wave([['heavy', 1], ['grunt', 2]]); g.heal(0.3);
  yield g.wave([['unit', 1], ['grunt', 2], ['flyer', 1]]); say(g, 'op', '敵の反応、すべて消えました。'); yield 2.4;
}
function* turrets(g) {
  const A = [[-120, 150], [150, 120], [110, -150], [-160, -90]].map(([x, z]) => { const q = g.free(x, z, 0, 40, 0, PI); return g.spawn('turret', g.foe, 1, q.x, q.z); }); g.ally(2); const left = () => A.filter((m) => m.alive).length; g.goalFn = () => `砲台 残り ${left()} 基`;
  yield 1.4; say(g, 'op', '砲台を4基確認。撃つ前に赤い線が見えます。線から外れてください。'); yield 5; g.wave([['grunt', 3]]); yield () => left() <= 3; g.heal(0.25); say(g, 'boss', 'いいぞ、その調子で落としていけ。'); g.wave([['flyer', 2], ['grunt', 1]]);
  yield () => left() <= 2; g.heal(0.25); say(g, 'op', '重装機が2機、こちらへ向かっています。'); g.wave([['heavy', 2]]); yield () => left() <= 1; g.heal(0.3); g.wave([['unit', 1], ['elite', 1], ['flyer', 1]]); yield () => left() === 0; g.heal(0.2); g.goalFn = null; g.goal = '残りの敵を倒す'; say(g, 'op', '砲台、すべて沈黙。残りを片づけましょう。'); yield () => !g.foes().length; yield 2;
}
function* firstDuel(g) {
  yield 1.6; say(g, 'op', '反応が多い……待ち伏せです。'); yield g.wave([['grunt', 3], ['flyer', 1]]); g.heal(0.3); yield g.wave([['heavy', 1], ['flyer', 2]]); g.heal(0.3); yield g.wave([['unit', 1], ['elite', 1], ['grunt', 1]]); g.heal(0.5); yield 1.5;
  audio.play('rival'); const R = g.rival(1500); R.minHp = R.maxHp * 0.3; g.goal = R.name + 'を退ける'; say(g, 'rival', LINES.rivalIn[g.side][0]); say(g, 'op', LINES.rivalIn[g.side][1]); yield () => R.hp <= R.maxHp * 0.31; yield 0.4; R.leave(); g.score += 600; for (const l of [['rival', LINES.rivalOut[g.side][0]], ['op', LINES.rivalOut[g.side][1]]]) say(g, l[0], l[1]); yield () => !hud.talking; yield 0.6;
}
function* lastDuel(g) {
  yield 1.6; say(g, 'op', '街の電力が落ちています。敵の光だけが頼りです。'); g.ally(1); yield g.wave([['elite', 2], ['grunt', 1]]); g.heal(0.3); yield g.wave([['flyer', 3], ['heavy', 1]]); g.heal(0.3); yield g.wave([['unit', 2], ['elite', 1]]); g.heal(0.7); yield 1.2; for (const a of g.allies()) a.leave();
  audio.play('rival'); const R = g.rival(2100, true); hud.boss(R); g.goal = R.name + 'を倒す'; say(g, 'rival', LINES.duel[g.side][0]); say(g, 'boss', LINES.duel[g.side][1]); yield () => R.hp < R.maxHp * 0.5; say(g, 'rival', LINES.duelHalf[g.side]); g.heal(0.25); if (R.alive) R.gauge = 100; yield () => !R.alive; hud.boss(null); say(g, 'rival', LINES.duelEnd[g.side][0]); say(g, 'op', LINES.duelEnd[g.side][1]); yield () => !hud.talking; yield 0.8;
}
function* fortress(g) {
  yield 1.6; say(g, 'op', '月面に降下成功。要塞まで、あとわずかです。'); g.ally(1); yield g.wave([['unit', 1], ['grunt', 2]]); g.heal(0.3); yield g.wave([['heavy', 2], ['flyer', 1]]); g.heal(1); yield 1.2;
  const B = g.bossIn(); say(g, 'op', LINES.boss[g.side][0]); say(g, 'boss', LINES.boss[g.side][1]); g.goal = B.name + 'を破壊する'; let n = 0; g.bossHelp = () => { if (n++ < 3) g.wave([['grunt', 1], ['flyer', 1]]); }; yield () => !B.alive; for (const e of g.foes()) if (e !== B) e.damage(9999, { pierce: true }); yield 6.6; say(g, 'op', LINES.end[g.side][0]); say(g, 'boss', LINES.end[g.side][1]); yield () => !hud.talking; yield 1;
}
// 無限戦線：波を重ねるほど強くなる
const SURVIVAL = { stage: 'city', name: '無限戦線', brief: '終わりのない防衛戦。何波まで耐えられるか。', goal: '', song: 'battle', survival: true, run: endless };
function* endless(g) {
  yield 1.4; for (let w = 1; ; w++) { g.waveNo = w; hud.note(`第 ${w} 波`); audio.play(w % 5 === 0 ? 'rival' : 'battle'); const k = 1 + w * 0.05, L = []; let pts = 2 + w * 1.1; if (w % 5 === 0) { const R = g.rival(900 + w * 90); g.waveX = R; pts *= 0.4; } const C = [['grunt', 1, 1], ['flyer', 1.2, 2], ['elite', 2, 3], ['heavy', 2.4, 4], ['unit', 2.8, 3]].filter((c) => c[2] <= w); while (pts > 0.8 && L.length < 7) { const c = pick(C); L.push([c[0], 1]); pts -= c[1]; } yield g.wave(L, k); yield () => !g.foes().length; g.score += 100 * w; g.heal(0.35); if (w > save.survival) { save.survival = w; save.store(); } yield 2; }
}
// 試し撃ち：撃ち返してこない的が、倒してもまた出てくる
// 管理者パネルから出撃する、専用機との決闘
function* kingDuel(g) {
  yield 1.2; say(g, 'op', '所属のわからない機体が、こちらへ来ます。……速い！'); yield 2; audio.play('rival'); const P = g.player, R = g.king(1, g.free(P.pos.x, P.pos.z, 66, 90, g.camYaw, 0.35)); hud.boss(R); g.later(3.6, () => bark(R, 'go'));
  yield () => R.hp < R.maxHp * 0.5; if (R.alive) { R.gauge = 100; g.heal(0.35); bark(R, 'low'); } yield () => !R.alive; hud.boss(null); bark(R, 'lose'); yield 2.4;
}
const KINGM = { stage: 'night', name: 'ソブリンと戦う', brief: '王を名乗る黒と金の機体が、街に降りてくる。', goal: 'ソブリンを倒す', song: 'battle', extra: true, run: kingDuel };
const TRAIN = { stage: 'desert', name: '試し撃ち', brief: '', goal: '武器を試す。終わるときは一時停止から', song: 'hangar', train: true, run: range };
function* range(g) {
  yield 0.6; const P = g.player, put = (k, d, a) => { const y = g.camYaw + a, q = g.free(P.pos.x + Math.sin(y) * d, P.pos.z + Math.cos(y) * d, 0, 8, 0, PI), m = g.spawn(k, g.foe, 1, q.x, q.z, { dropT: 0.8 }); m.brain = null; m.dummy = [k, q]; return m; };
  const T = [put('grunt', 58, 0), put('grunt', 66, 0.28), put('grunt', 66, -0.28), put('heavy', 96, 0.1), put('flyer', 84, -0.5), put('elite', 84, 0.6)]; hud.tip(input.how('「メイン」「サブ」「肩」を試す。的は撃ち返してこない', '左クリック、右クリック、Cで武器を試す。的は撃ち返してこない', 'RT、RB、LBで武器を試す。的は撃ち返してこない'), 7);
  for (;;) { yield 0.5; P.hp = P.maxHp; T.forEach((m, i) => { if (!m.alive && !m.wait) { m.wait = true; g.later(1.6, () => { const [k, q] = m.dummy, n = (T[i] = g.spawn(k, g.foe, 1, q.x, q.z, { dropT: 0.8 })); n.brain = null; n.dummy = [k, q]; }); } }); }
}
