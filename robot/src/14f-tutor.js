// ───────── 練習ステージ：整備長が、動かし方を1つずつ教える ─────────
// 声は pilots/lines.json の chief。的は撃ち返してこない。どの段も、しばらくできなければ次へ進む
const TUTOR = { stage: 'desert', name: '練習', brief: '', goal: '整備長の言うとおりに動かす', song: 'hangar', train: true, run: tutorial };
function* tutorial(g) {
  const P = g.player, H = (...a) => input.how(...a);
  const chief = (key) => { const t = SAYS.chief && SAYS.chief[key]; if (t) hud.say('整備長', t, { p: 0, id: 'chief', key }); };
  g.procs.push(() => { if (g.over || g.mission !== TUTOR) return false; P.hp = P.maxHp; return true; });
  const dummy = (d, a) => { const y = g.camYaw + a, q = g.free(P.pos.x + Math.sin(y) * d, P.pos.z + Math.cos(y) * d, 0, 8, 0, PI), m = g.spawn('grunt', g.foe, 1, q.x, q.z, { dropT: 0.6 }); m.brain = null; return m; };
  let n = 0; const TOTAL = 10;
  // 1段ぶん。done() が本当になるか、40秒たつと次へ
  const step = function* (key, tip, done, can = true) {
    n++; if (!can) return; chief(key); g.goal = `練習 ${n} / ${TOTAL}`; hud.tip(tip, 12); yield 1.2; const t0 = g.time; yield () => done() || g.time - t0 > 40; hud.note(done() ? 'よし' : '次へ'); yield 1.4;
  };
  yield 1.4; chief('hello'); yield 5;
  { const x = P.pos.x, z = P.pos.z; yield* step('move', H('左を指でなぞって移動する', 'W、A、S、Dで移動する', '左スティックで移動する'), () => hyp(P.pos.x - x, P.pos.z - z) > 30); }
  { let sum = 0, last = g.camYaw; yield* step('look', H('右の空いた所を指でなぞって向きを変える', 'マウスで向きを変える', '右スティックで向きを変える'), () => { sum += Math.abs(angDiff(last, g.camYaw)); last = g.camYaw; return sum > 2; }); }
  let T = dummy(70, 0); const hurt = () => !T.alive || T.hp < T.maxHp * 0.7, again = (d) => { if (!T.alive) T = dummy(d, 0); else { T.hp = T.maxHp; } P.tgt = T.part; };
  again(70); yield* step('fire', H('「メイン」を押し続けて撃つ', '左クリックで撃つ', 'RTで撃つ'), hurt);
  again(80); { let used = false; yield* step('sub', H('「サブ」か「肩」を押す', '右クリックがサブ、Cが肩の装備', 'RBがサブ、LBが肩の装備'), () => (used = used || P.ctrl.sub || P.ctrl.pod || P.ctrl.podH)); }
  yield* step('dash', H('移動しながら「ダッシュ」を押す', '移動しながらShiftを押す', '左スティックを倒しながらダッシュのボタンを押す'), () => P.state === 'dash');
  yield* step('jump', H('「上昇」を押し続ける', 'スペースを押し続ける', 'Aを押し続ける'), () => P.pos.y - g.stage.h(P.pos.x, P.pos.z) > 14);
  again(40); yield* step('melee', H('的に向かって「格闘」を押す', '的に向かってFを押す', '的に向かってXを押す'), () => P.state === 'slash' || P.state === 'lunge', P.slashy || P.ace);
  yield* step('guard', H('「シールド」を押し続ける', 'Eを押し続ける', 'LTを押し続ける'), () => P.guard, P.ace);
  P.gauge = 100; yield* step('ult', H('光っている「解除」を押す', 'Rを押す', 'Yを押す'), () => P.awake > 0, P.ace);
  chief('done'); for (const m of goals.add({ tut: 1 })) pad.toast(m); g.goal = '練習は終わり'; hud.tip('このまま自由に試せる。やめるときは一時停止から', 12); yield 2; again(60); yield () => false;
}
