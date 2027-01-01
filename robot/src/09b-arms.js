// ───────── 武器：1台に5種ずつ、撃ち方もすべて違う ─────────
// s=短い名前, k=撃ち方(FIREの名前), ammo=弾数, rt=1発が戻る秒数, cd=次を撃つまで, spd=弾の速さ, dmg=威力, st=よろけ
// rng=AIが使う距離, ai=AIが選ぶ重み, free=腕や砲塔の向きを待たずに使える, auto=押しっぱなしで撃つ
const WPN = {
  // アルカリオン（共和国軍のエース機）
  rifle: { name: 'ブラスターライフル', s: 'ライフル', note: '威力と連射のつり合いがよい', k: 'gun', ammo: 9, rt: 0.85, cd: 0.36, spd: 390, dmg: 92, st: 34, w: 1.5, len: 17, turn: 0.75, sfx: 'beam', rng: [0, 190], ai: 2 },
  gat: { name: 'ガトリング砲', s: 'ガトリング', note: '弾をばらまいて足を止める', k: 'gun', ammo: 90, rt: 0.07, cd: 0.062, spd: 330, dmg: 15.5, st: 7, w: 0.62, len: 9, spread: 0.022, turn: 0.35, sfx: 'gat', shell: 1, auto: 1, rng: [0, 120], ai: 1.6 },
  spread: { name: '拡散ブラスター', s: '拡散砲', note: '9発を扇のように撃つ。近いほど効く', k: 'gun', n: 9, ammo: 5, rt: 1.15, cd: 0.62, spd: 320, dmg: 26, st: 17, w: 0.9, len: 9, spread: 0.075, life: 0.3, push: 9, sfx: 'scatter', rng: [0, 48], ai: 2.4 },
  baz: { name: 'プラズマランチャー', s: 'ランチャー', note: '着弾で爆発。建物ごと吹き飛ばす', k: 'gun', ammo: 4, rt: 1.9, cd: 0.95, spd: 185, dmg: 210, st: 90, w: 3.4, len: 7, splash: 19, turn: 0.95, sfx: 'bazooka', rng: [25, 150], ai: 1 },
  missile: { name: '多連装ミサイル', s: 'ミサイル', note: '6発が敵を追いかける', k: 'missile', n: 6, gap: 0.075, ammo: 1, rt: 6.5, cd: 0.6, dmg: 46, free: 1, rng: [25, 170], ai: 1.4 },
  // ノクス（帝国軍のエース機）
  charge: { name: 'チャージライフル', s: 'チャージ', note: '押し続けてため、離すと撃つ。最大で敵を貫く', k: 'charge', ammo: 6, rt: 1.0, cd: 0.34, spd: 440, dmg: 78, st: 34, w: 1.4, len: 18, sfx: 'beam', rng: [0, 200], ai: 2 },
  wave: { name: '衝撃波砲', s: '衝撃波', note: '敵を押し返し、飛んでくる弾も消す', k: 'wave', ammo: 3, rt: 2.8, cd: 0.7, dmg: 130, st: 150, free: 1, rng: [0, 60], ai: 1.6 },
  chain: { name: '連鎖電撃', s: '電撃', note: '左手から放つ。近くの敵へ次々に飛び移る', k: 'chain', ammo: 60, rt: 0.075, cd: 0.1, dmg: 18, st: 9, auto: 1, rng: [0, 78], ai: 1.6 },
  cannon: { name: '肩部ビームキャノン', s: 'キャノン', note: '足を止めて、2本の太いビームを撃つ', k: 'cannon', ammo: 1, rt: 7.5, cd: 0.5, wind: 0.5, spd: 470, dmg: 170, st: 100, w: 4.6, len: 46, splash: 9, free: 1, rng: [30, 190], ai: 1 },
  drone: { name: '攻撃ドローン', s: 'ドローン', note: '4機が離れて敵を囲み、撃ち続ける', k: 'drone', ammo: 1, rt: 13, cd: 0.4, dmg: 25, free: 1, rng: [0, 170], ai: 1 },
  // サンドレイ（ホバー戦車）
  shell: { name: '主砲', s: '主砲', note: '重い一発。着弾のまわりも巻きこむ', k: 'gun', ammo: 5, rt: 1.5, cd: 0.85, spd: 330, dmg: 185, st: 95, w: 2.4, len: 12, splash: 9, turn: 0.4, sfx: 'bazooka', kick: 16, rng: [0, 200], ai: 2 },
  coax: { name: '同軸機関砲', s: '機関砲', note: '主砲のとなりから撃ち続ける', k: 'gun', ammo: 80, rt: 0.075, cd: 0.07, spd: 340, dmg: 16, st: 7, w: 0.62, len: 9, spread: 0.018, turn: 0.35, sfx: 'gat', shell: 1, auto: 1, rng: [0, 130], ai: 1.6 },
  mortar: { name: '三連迫撃砲', s: '迫撃砲', note: '山なりに3発。建物の向こうの敵にも届く', k: 'lob', n: 3, gap: 0.12, T: 1.25, sp: 6, ammo: 3, rt: 3.2, cd: 0.8, dmg: 105, st: 70, splash: 17, free: 1, sfx: 'thump', rng: [35, 190], ai: 1.3 },
  flame: { name: '火炎放射器', s: '火炎', note: '近くを焼き払う。燃えた敵は傷つき続ける', k: 'flame', ammo: 90, rt: 0.06, cd: 0.08, dmg: 17, st: 6, auto: 1, free: 1, rng: [0, 32], ai: 3 },
  mine: { name: '跳躍地雷', s: '地雷', note: '前へまく。近づいた敵に飛びついて爆発する', k: 'mine', ammo: 4, rt: 2.6, cd: 0.4, dmg: 150, st: 110, splash: 15, free: 1, rng: [0, 80], ai: 1 },
  // ヴェスパー（戦闘機）
  twin: { name: '連装レーザー', s: 'レーザー', note: '左右の翼から細かく撃ち続ける', k: 'gun', all: 1, ammo: 44, rt: 0.13, cd: 0.105, spd: 430, dmg: 15, st: 8, w: 0.8, len: 13, spread: 0.006, turn: 0.6, sfx: 'pew', auto: 1, rng: [0, 180], ai: 2 },
  hunter: { name: '追尾ミサイル', s: '追尾弾', note: '1発ずつ別の敵を狙い、強く曲がって追う', k: 'missile', n: 1, ammo: 4, rt: 2.3, cd: 0.24, dmg: 105, turn: 5.4, v1: 200, splash: 9, free: 1, rng: [30, 200], ai: 1.4 },
  bomb: { name: '投下爆弾', s: '爆弾', note: '3発を落とす。大きく爆発する', k: 'lob', n: 3, gap: 0.14, T: 0.95, sp: 5, drop: 1, ammo: 3, rt: 3.4, cd: 0.7, dmg: 125, st: 95, splash: 19, free: 1, sfx: 'thump', rng: [0, 90], ai: 1.4 },
  beam: { name: '照射ビーム', s: '照射', note: '押している間、焼き切る光を当て続ける', k: 'beam', ammo: 60, rt: 0.085, cd: 0.1, dmg: 23, st: 8, auto: 1, free: 1, rng: [0, 150], ai: 1.5 },
  emp: { name: '電磁パルス', s: '電磁波', note: 'まわりの敵の動きを止め、弾もすべて消す', k: 'emp', ammo: 1, rt: 13, cd: 0.5, dmg: 45, r: 62, free: 1, rng: [0, 58], ai: 1.2 },
  // アラクネ（六脚機）
  rail: { name: 'レールガン', s: 'レールガン', note: '目にも止まらない弾が、敵も壁も貫く', k: 'rail', ammo: 3, rt: 2.4, cd: 0.95, dmg: 265, st: 110, sfx: 'rail', kick: 15, rng: [20, 260], ai: 2 },
  anchor: { name: '捕縛アンカー', s: 'アンカー', note: '敵を引き寄せる。重い敵には自分が飛びつく', k: 'anchor', ammo: 2, rt: 3.6, cd: 0.7, spd: 260, dmg: 85, st: 40, free: 1, rng: [30, 110], ai: 1.1 },
  net: { name: '拘束ネット', s: 'ネット', note: 'からまった敵は、しばらく動けない', k: 'net', ammo: 2, rt: 5, cd: 0.7, spd: 170, dmg: 40, splash: 15, free: 1, rng: [15, 110], ai: 1.1 },
  cluster: { name: 'クラスター弾', s: '拡散弾', note: '空中で割れ、8つの小型爆弾をばらまく', k: 'cluster', ammo: 3, rt: 3, cd: 0.8, dmg: 56, st: 40, splash: 10, free: 1, sfx: 'thump', rng: [30, 150], ai: 1.5 },
  sentry: { name: '自動砲台', s: '砲台', note: '置くと16秒のあいだ敵を撃ち続ける。2基まで', k: 'sentry', ammo: 1, rt: 11, cd: 0.5, dmg: 21, free: 1, rng: [0, 140], ai: 1.3 },
  // ロンド（一輪機）
  smg: { name: '双発機銃', s: '機銃', note: '走りながら左右の銃を撃ち続ける', k: 'gun', all: 1, ammo: 70, rt: 0.07, cd: 0.075, spd: 340, dmg: 9.5, st: 5, w: 0.56, len: 8, spread: 0.026, turn: 0.4, sfx: 'gat', shell: 1, auto: 1, rng: [0, 120], ai: 1.8 },
  disc: { name: 'ブーメランカッター', s: 'カッター', note: '飛んで戻る光の輪。行きと帰りで2回切る', k: 'disc', ammo: 2, rt: 5, cd: 0.35, dmg: 105, st: 60, free: 1, rng: [0, 90], ai: 1.6 },
  shock: { name: '放電', s: '放電', note: '自分のまわり全部に電気を放つ', k: 'shock', ammo: 3, rt: 2.8, cd: 0.55, dmg: 130, st: 120, r: 27, free: 1, rng: [0, 24], ai: 3 },
  rocket: { name: 'ロケット連射', s: 'ロケット', note: '8発をまっすぐ撃ちこむ', k: 'gun', burst: 8, gap: 0.065, ammo: 2, rt: 4.4, cd: 0.9, spd: 190, dmg: 40, st: 26, w: 1.5, len: 6, spread: 0.035, splash: 8, sfx: 'missile', rkt: 1, rng: [20, 130], ai: 1.3 },
  trail: { name: '炎のわだち', s: 'わだち', note: '5秒のあいだ、走った跡が燃え上がる', k: 'trail', ammo: 1, rt: 9, cd: 0.4, dmg: 34, free: 1, rng: [0, 50], ai: 1.2 },
  // ドルメン（重砲撃機）
  quad: { name: '八連機関砲', s: '機関砲', note: '両腕の8本の砲で押しつぶす', k: 'gun', all: 1, ammo: 90, rt: 0.075, cd: 0.085, spd: 330, dmg: 15, st: 9, w: 0.8, len: 9, spread: 0.028, jit: 0.6, turn: 0.35, sfx: 'gat', shell: 1, auto: 1, rng: [0, 140], ai: 2 },
  hole: { name: '重力弾', s: '重力弾', note: 'まわりの敵を1点に吸い寄せ、最後につぶす', k: 'hole', ammo: 1, rt: 10, cd: 0.6, spd: 105, dmg: 230, st: 200, r: 44, free: 1, rng: [25, 130], ai: 1.3 },
  orbit: { name: '衛星砲', s: '衛星砲', note: '空から光の柱を落とす。敵を追って焼く', k: 'orbit', ammo: 1, rt: 15, cd: 0.6, dmg: 44, st: 26, r: 12, free: 1, rng: [25, 220], ai: 1.3 },
  swarm: { name: 'マイクロミサイル', s: 'ミサイル', note: '両肩から16発を一度に放つ', k: 'missile', n: 16, gap: 0.045, ammo: 1, rt: 7.5, cd: 0.8, dmg: 30, splash: 7, free: 1, rng: [25, 180], ai: 1.4 },
  mega: { name: '殲滅砲', s: '殲滅砲', note: '1秒ためて、すべてを貫く極太のビーム', k: 'cannon', ammo: 1, rt: 12, cd: 0.6, wind: 0.95, spd: 430, dmg: 560, st: 300, w: 9, len: 80, splash: 14, free: 1, rng: [35, 220], ai: 1 },
};
const ARMS = {
  republic: ['rifle', 'gat', 'spread', 'baz', 'missile'], empire: ['charge', 'wave', 'chain', 'cannon', 'drone'],
  tank: ['shell', 'coax', 'mortar', 'flame', 'mine'], jet: ['twin', 'hunter', 'bomb', 'beam', 'emp'], spider: ['rail', 'anchor', 'net', 'cluster', 'sentry'],
  wheel: ['smg', 'disc', 'shock', 'rocket', 'trail'], titan: ['quad', 'hole', 'orbit', 'swarm', 'mega'],
};
// その機体に付けている武器
const armsOf = (side, v, kit) => (MODS[v] ? kitW(v, kit) : gunsOf(v, kit).map((i) => (ARMS[v] || ARMS[side])[i]));
// 引き金とその名前。同じ引き金の武器は、いっしょに撃つ。設計図の機体の肩は 09c の usePod が受け持つ
const TRIG = ['fire', 'sub', 'podH'], PLACE = ['メイン', 'サブ', '肩'];

// ── 共通の道具 ──
const power = (m) => m.fireMul * m.dmgMul * (m.awake > 0 ? 1.35 : 1) * (m.mod && m.mod.still > 1 && hyp(m.vel.x, m.vel.z) < 5 && m.ground ? m.mod.still : 1);
const mount = (m, id, i = 0) => { const L = m.model.mz[id] || m.model.mz[m.arm.id], q = L[i % L.length]; return m.rig.worldOf(q[0], q[1], q[2], q[3], m.muz); };
const flashAt = (m, p, s, v, c) => { fx.add({ x: p.x, y: p.y, z: p.z, life: 0.08, s0: s, s1: s * 0.4, cell: 4, c: c || m.beamC, k: 2.6 }); fx.flash(p, v, c || m.beamC); };
// いちばん近い部位までの距離
const nearPart = (e, p) => { let b = null, s = 1e9; for (const q of e.parts) if (q.alive) { const d = q.pos.distanceTo(p) - q.r; if (d < s) { s = d; b = q; } } return b && { part: b, d: s }; };
function hitArea(src, team, p, r, dmg, o = {}, skip) { let n = 0; for (const e of game.ents) { if (e === skip || !e.alive || e.team === team) continue; const q = nearPart(e, p); if (q && q.d < r) { n++; e.damage(dmg * (o.flat ? 1 : 1 - clamp01(q.d / r) * 0.6), { src, from: p, type: 'blast', ...o, part: q.part }); if (o.each) o.each(e); } } return n; }
// 山なりに投げる。T秒後に to へ落ちる
function lob(src, from, to, T, o) { const G = 62, x = (to.x - from.x) / T, z = (to.z - from.z) / T, y = (to.y - from.y) / T + 0.5 * G * T, s = hyp(x, y, z) || 1; return shots.add({ p: from.clone(), d: V3(x / s, y / s, z / s), spd: s, g: G / s, src, c: src.beamC, r: 1.8, w: 1.6, len: 5, life: T + 1.6, bomb: 1, ...o }); }
const groundAim = (m, T, k = 1) => { const t = m.tgt && m.tgt.alive ? m.tgt : null, o = V3(); if (t) { const v = t.owner.vel || _v4.set(0, 0, 0); o.set(t.pos.x + v.x * T * 0.8 * k, 0, t.pos.z + v.z * T * 0.8 * k); o.y = Math.max(game.stage.h(o.x, o.z), t.owner.kind === 'boss' ? t.pos.y : t.owner.pos.y); } else { o.set(m.pos.x + Math.sin(m.yaw) * 70, 0, m.pos.z + Math.cos(m.yaw) * 70); o.y = game.stage.h(o.x, o.z); } return o; };
// 残光の線
const trace = (a, b, c, w, life) => { const A = a.clone(), D = b.clone().sub(a), L = D.length() || 1; D.divideScalar(L); const M = A.clone().addScaledVector(D, L / 2); let t = 0; game.procs.push((dt) => { t += dt; const u = 1 - t / life; if (u <= 0) return false; fx.quad(M.x, M.y, M.z, L * 1.02, w * 3 * u, 5, c.r * 2, c.g * 2, c.b * 2, u, 1, 1, D.x, D.y, D.z); fx.quad(M.x, M.y, M.z, L, w * u, 5, 3, 3, 3, u, 1, 1, D.x, D.y, D.z); return true; }); };
const beamLine = (a, b, c, w) => { _v0.subVectors(b, a); const L = _v0.length() || 1, f = rand(0.85, 1.15); _v0.divideScalar(L); fx.quad((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, L * 1.04, w * 3.4 * f, 5, c.r * 1.9, c.g * 1.9, c.b * 1.9, 0.95, 1, 1, _v0.x, _v0.y, _v0.z); fx.quad((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, L * 1.04, w * 1.1 * f, 5, 3, 3, 3, 1, 1, 1, _v0.x, _v0.y, _v0.z); };
// 相手の弾を消す
const eraseShots = (team, p, r) => { for (const o of shots.list) if (o.team !== team && !o.f && o.p.distanceTo(p) < r) { o.life = 0; o.onEnd = null; fx.add({ x: o.p.x, y: o.p.y, z: o.p.z, life: 0.25, s0: 5, s1: 1, cell: 4, c: C_WHITE, k: 1.6 }); } };
// 置いて使う物の見た目
const propMat = () => { if (!propMat.m) { propMat.m = armorMaterial(); propMat.m.userData.u.uGlow.value = 2.4; } return propMat.m; };
const addProp = (side, n, s = 1) => { const q = new THREE.Mesh(gadget(side, n), propMat()); q.castShadow = q.receiveShadow = true; q.scale.setScalar(s); scene.add(q); game.props.add(q); return q; };
const cutProp = (q) => { q.removeFromParent(); game.props.delete(q); };
// 世界に残る物（地雷・砲台・竜巻など）。f が true を返すと消える
const live = (m, o) => shots.add({ src: m, c: m.beamC, d: V3(0, 0, 1), ms: true, life: 99, r: 1, ...o });

const FIRE = {
  // ふつうの弾。n=散弾の数, all=すべての砲口から同時, burst=続けて撃つ数
  gun(m, W, A) {
    const go = () => {
      if (!m.alive) return; const L = m.model.mz[A.id], P = power(m), sp = (W.spread || 0) * m.mod.spread, hit = W.snare || W.burn || W.refund ? (o, e) => { if (W.refund && Math.random() < W.refund) A.n = Math.min(W.ammo, A.n + 1); if (W.snare && e.snareBy && e.alive) e.snareBy(e.ace ? W.snare * 0.6 : W.snare, m.beamC); if (W.burn && e.ignite) e.ignite(m, W.burn); } : null; m.mi = (m.mi || 0) + 1; const big = W.nth && (A.c6 = (A.c6 || 0) + 1) % W.nth === 0; for (let j = 0; j < (W.all ? L.length : 1); j++) {
        mount(m, A.id, W.all ? j : m.mi); if (W.jit) { m.muz.x += randS(W.jit); m.muz.y += randS(W.jit); m.muz.z += randS(W.jit); }
        for (let i = 0; i < (W.n || 1); i++) { const d = _v1.subVectors(m.aim, m.muz).normalize(); if (sp) { d.x += randS(sp); d.y += randS(sp * (W.n ? 0.6 : 1)); d.z += randS(sp); d.normalize(); } shots.add({ p: m.muz.clone(), d: d.clone(), spd: W.spd * m.mod.spd * (W.n ? rand(0.9, 1.1) : 1), dmg: W.dmg * P * (big ? W.nk : 1), st: W.st * (big ? 3 : 1), r: W.splash || big ? 2.2 : 1.3, mark: W.mark, onHit: hit, src: m, c: W.rkt || big ? C_FIRE : m.beamC, w: big ? 3.4 : W.w, len: W.len, splash: big ? W.nsp : W.splash, tgt: W.n ? null : m.tgt, turn: W.turn, trk: W.trk, shell: W.shell, life: W.life || (W.trk ? 3.4 : 2.4), push: W.push, rkt: W.rkt, pierce: W.prc, prc: W.prc }); }
        fx.add({ x: m.muz.x, y: m.muz.y, z: m.muz.z, life: 0.07, s0: W.shell ? 5 : W.n ? 13 : W.splash ? 11 : 8, s1: 3, cell: W.shell || W.n ? 11 : 4, c: W.shell ? C_FIRE : m.beamC, k: 2.6 });
        if (W.shell && Math.random() < 0.5) fx.add({ x: m.muz.x - Math.sin(m.yaw) * 4, y: m.muz.y, z: m.muz.z - Math.cos(m.yaw) * 4, vx: randS(6), vy: 12, vz: randS(6), g: 40, life: 0.8, s0: 0.5, cell: 7, c: C_BRASS, add: 0, floor: 1 });
      }
      if (A.sub) { audio.sfx(W.sfx, m.muz, 0.6); return; } audio.sfx(big ? 'bigbeam' : W.sfx, m.muz, big ? 0.6 : W.quiet ? 0.5 : 1); fx.flash(m.muz, W.shell ? 500 : 1300, m.beamC); m.kick(A, W.shell ? 0.35 : W.auto ? 0.5 : 1); if (m.player && !W.shell && !W.auto) game.shake(W.splash && !W.burst ? 0.32 : W.n ? 0.24 : 0.1, m);
    };
    go(); for (let i = 1; i < (W.burst || 0); i++) game.later(i * W.gap, go); if (!A.sub && (W.kick || W.splash > 15)) { _v1.subVectors(m.aim, m.pos).normalize(); m.vel.x -= _v1.x * (W.kick || 9); m.vel.z -= _v1.z * (W.kick || 9); if (W.kick) fx.dust(m.pos, 0.9); }
  },
  missile(m, W, A) {
    const T = m.player && !m.net ? game.foesInView(W.n > 1 ? 8 : 4) : m.tgt ? [m.tgt] : [], P = power(m); m.mn = (m.mn || 0) + (W.n > 1 ? 0 : 1); const b = m.mn;
    for (let i = 0; i < W.n; i++) game.later(i * (W.gap || 0), () => { if (!m.alive) return; mount(m, A.id, W.n > 1 ? i : b); m.muz.x += randS(0.8); m.muz.y += randS(0.6); const o = {}; for (const k of ['turn', 'v1', 'splash']) if (W[k]) o[k] = W[k]; shots.missile(m, m.muz, T.length ? T[(i + b) % T.length] : null, W.dmg * P, o); flashAt(m, m.muz, 6, 700, C_FIRE); });
  },
  // 迫撃砲と投下爆弾
  lob(m, W, A) {
    const P = power(m); for (let i = 0; i < W.n; i++) game.later(i * W.gap, () => { if (!m.alive) return; mount(m, A.id, i); let T = W.T; const to = groundAim(m, T), a = i * 2.2 + 1, d = hyp(to.x - m.pos.x, to.z - m.pos.z); if (W.drop && d > 105) { to.set(m.pos.x + m.vel.x + Math.sin(m.yaw) * 40, 0, m.pos.z + m.vel.z + Math.cos(m.yaw) * 40); to.y = game.stage.h(to.x, to.z); } if (!W.drop) T += clamp(d / 260, 0, 0.7); to.x += Math.sin(a) * W.sp * (i ? 1 : 0); to.z += Math.cos(a) * W.sp * (i ? 1 : 0); lob(m, m.muz, to, T, { dmg: W.dmg * P, st: W.st, splash: W.splash }); audio.sfx(W.sfx, m.muz); if (!W.drop) flashAt(m, m.muz, 9, 1200, C_FIRE); m.kick(A, 0.6); if (m.player) game.shake(0.16, m); });
  },
  cluster(m, W, A) {
    const P = power(m), T = 0.95 + clamp(hyp(m.aim.x - m.pos.x, m.aim.z - m.pos.z) / 260, 0, 0.6); mount(m, A.id); audio.sfx(W.sfx, m.muz); flashAt(m, m.muz, 10, 1200, C_FIRE); if (m.player) game.shake(0.2, m);
    lob(m, m.muz, groundAim(m, T), T, { dmg: W.dmg * P * 1.5, st: W.st, splash: W.splash, w: 2.4, tick: (o) => { if (o.t < T * 0.72) return false; audio.sfx('scatter', o.p, 0.8); fx.boom(o.p, 0.4, { nochunk: true }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3, q = _v3.set(o.p.x + o.d.x * o.spd * T * 0.24 + Math.sin(a) * rand(5, 15), 0, o.p.z + o.d.z * o.spd * T * 0.24 + Math.cos(a) * rand(5, 15)); q.y = game.stage.h(q.x, q.z); lob(m, o.p, q, rand(0.4, 0.62), { dmg: W.dmg * P, st: W.st, splash: W.splash, w: 1.1 }); } return true; } });
  },
  // 足を止めて撃つ大砲
  cannon(m, W, A) { m.shot = false; m.cw = W; m.ca = A.id; m.set('cannon'); audio.sfx('charge', m.center, W.wind > 0.8 ? 2 : 1); },
  drone(m, W) { for (let i = 0; i < (W.N || 4); i++) m.drones.push({ p: m.center.clone().add(_v0.set(randS(3), 5, randS(3))), i, t: 0, cd: 0.7 + i * 0.16, n: W.sn || 6, T: W.dT || 9, sz: W.sz || 1, mk: W.mk, d: V3(0, 0, 1), dmg: W.dmg }); audio.sfx('dash', m.center); },
  // 前へ広がりながら進む衝撃波
  wave(m, W, A) {
    mount(m, A.id); const P = power(m), d = V3().subVectors(m.aim, m.muz).normalize(), hit = new Set(); audio.sfx('wave', m.muz); m.kick(A, 1.2); m.vel.x -= d.x * 14; m.vel.z -= d.z * 14; if (m.player) game.shake(0.4, m); fx.dust(m.pos, 1.2); let q = 0;
    live(m, { p: m.muz.clone(), d, f(o, dt) { o.p.addScaledVector(o.d, 128 * dt); const g = game.stage.h(o.p.x, o.p.z) + 5; if (o.p.y < g) o.p.y = g; const u = o.t / 0.8, r = lerp(7, 20, u), a = 1 - u; if (u >= 1) return true; for (let i = 0; i < 3; i++) { const k = 1 - i * 0.16; fx.quad(o.p.x - o.d.x * i * 5, o.p.y - o.d.y * i * 5, o.p.z - o.d.z * i * 5, r * 2.6 * k, r * 2.6 * k, 3, o.c.r * 2.2, o.c.g * 2.2, o.c.b * 2.2, a * (0.9 - i * 0.25), 1); } fx.quad(o.p.x, o.p.y, o.p.z, r * 2.2, r * 2.2, 0, 1.4, 1.4, 1.4, a * 0.22, 1); eraseShots(o.team, o.p, r + 3); for (const e of game.ents) { if (e.team === o.team || !e.alive || hit.has(e)) continue; const n = nearPart(e, o.p); if (n && n.d < r) { hit.add(e); e.damage(W.dmg * P, { src: m, from: m.pos, st: W.st, push: 62, type: 'blast', part: n.part }); fx.hit(n.part.pos, o.c, 1.3); audio.sfx('hit', n.part.pos); } } q -= dt; if (q <= 0) { q = 0.07; game.stage.blast(o.p, r * 0.8, 90); _v0.set(o.p.x, g - 4, o.p.z); fx.dust(_v0, 0.6); } return false; } });
  },
  // 敵から敵へ飛び移る電撃
  chain(m, W, A) {
    mount(m, A.id); const P = power(m), T = m.tgt && m.tgt.alive ? m.tgt : null; const K = (m.arcs[A.id] = m.arcs[A.id] || { t: 0, L: [] }); K.L = []; audio.sfx('zap', m.muz); if (!T || T.pos.distanceTo(m.muz) - T.r > 82) { K.L.push(m.muz.clone(), m.muz.clone().addScaledVector(_v1.subVectors(m.aim, m.muz).normalize(), rand(18, 34)).add(_v0.set(randS(8), randS(8), randS(8)))); K.t = 0.09; return; }
    let at = m.muz.clone(), cur = T, k = 1; const seen = new Set(); K.L.push(at); if (W.stun) { A.zc = A.zt === T.owner ? (A.zc || 0) + 1 : 0; A.zt = T.owner; if (A.zc >= W.stun && T.owner.zap && !(T.owner.firm > 0)) { A.zc = 0; T.owner.zap(T.owner.ace ? 0.5 : 1.2); audio.sfx('emp', T.pos, 0.4); fx.hit(T.pos, C_WHITE, 1.6); } } for (let i = 0; i < (W.hops || 4) && cur; i++) { seen.add(cur.owner); K.L.push(cur.pos.clone()); cur.owner.damage(W.dmg * P * k, { src: m, from: m.pos, st: W.st, type: 'beam', part: cur }); if (Math.random() < 0.5) fx.sparks(cur.pos, 4, 30, m.beamC); at = cur.pos; k *= 0.62; let b = null, s = 46; for (const e of game.ents) { if (e.team === m.team || !e.alive || seen.has(e)) continue; const n = nearPart(e, at); if (n && n.d < s) { s = n.d; b = n.part; } } cur = b; } K.t = 0.1; fx.flash(m.muz, 900, m.beamC);
  },
  flame(m, W, A) {
    const P = power(m); audio.sfx('flame', m.center); const rg = W.rg || 38; m.fires[A.id] = { t: 0.12, k: rg / 38 }; const y = Math.atan2(m.aim.x - m.pos.x, m.aim.z - m.pos.z); for (const e of game.ents) { if (e.team === m.team || !e.alive) continue; for (const q of e.parts) { if (!q.alive) continue; const dx = q.pos.x - m.pos.x, dz = q.pos.z - m.pos.z, d = hyp(dx, dz) - q.r; if (d < rg && Math.abs(q.pos.y - m.center.y) < 14 + q.r && (d < 5 || Math.abs(angDiff(y, Math.atan2(dx, dz))) < 0.42)) { e.damage(W.dmg * P, { src: m, from: m.pos, st: W.st, type: 'beam', part: q }); if (e.ignite) e.ignite(m, W.burn || 3); break; } } }
    _v0.set(m.pos.x + Math.sin(y) * 20, m.pos.y + 3, m.pos.z + Math.cos(y) * 20); game.stage.blast(_v0, 9, 26);
  },
  beam(m, W, A) { const B = m.beams[A.id] || (m.beams[A.id] = { id: A.id }), q = B.hit; if (W.ramp) { A.rp = q && q.e && q.e.alive && q.e === A.re && m.t - A.rt < 0.4 ? Math.min(1, A.rp + 0.05) : 0; A.re = q && q.e; A.rt = m.t; } const rp = W.ramp ? A.rp : 0; B.t = 0.13; B.w = (W.bw || 1.5) * (1 + rp * 1.3); audio.sfx('laser', m.center); const P = power(m) * (1 + rp * (W.ramp || 0)); if (q && q.e && q.e.alive) { q.e.damage(W.dmg * P, { src: m, from: m.pos, st: W.st, type: 'beam', part: q.part }); fx.sparks(q.p, 5, 40, m.beamC, 3); } else if (q && q.p) { const b = game.stage.hitPoint(q.p.x, q.p.y, q.p.z, 2); if (b) game.stage.damageOb(b, W.dmg * 2.4 * P); fx.sparks(q.p, 3, 30, C_FIRE); } },
  mine(m, W, A) {
    mount(m, A.id); const P = power(m), q = addProp(m.side, 'mine', 1.3), T = m.tgt && m.tgt.alive ? m.tgt : null, d = T ? clamp(hyp(T.pos.x - m.pos.x, T.pos.z - m.pos.z) * 0.6, 14, 42) : 26, y = T ? Math.atan2(T.pos.x - m.pos.x, T.pos.z - m.pos.z) + randS(0.5) : m.yaw + randS(0.6), v = V3(Math.sin(y) * d / 0.9, 27, Math.cos(y) * d / 0.9), G = 60; let st = 0, w = 0, pr = null; audio.sfx('thump', m.muz, 0.7);
    const mine = live(m, { p: m.muz.clone(), life: 32, own: 'mine', f(o, dt) {
      const S = game.stage; if (st === 0) { v.y -= G * dt; o.p.addScaledVector(v, dt); q.rotation.x += dt * 7; const h = S.h(o.p.x, o.p.z); if (o.p.y <= h && v.y < 0) { o.p.y = h; st = 1; q.rotation.set(0, rand(TAU), 0); audio.sfx('step', o.p, 0.7); } }
      else if (st === 1) { w += dt; fx.quad(o.p.x, o.p.y + 1.6, o.p.z, 3, 3, 0, m.beamC.r * 2, m.beamC.g * 2, m.beamC.b * 2, w % 0.8 < 0.14 ? 1 : 0.15, 1); if (w > 0.35) { let b = null, s = 40; for (const e of game.ents) if (e.team !== o.team && e.alive && e.state !== 'drop') { const n = nearPart(e, o.p); if (n && n.d < s) { s = n.d; b = n.part; } } if (b) { pr = b; st = 2; w = 0; v.set(0, 34, 0); audio.sfx('lock', o.p, 0.9); fx.dust(o.p, 0.8); } } }
      else { w += dt; if (pr.alive) { _v0.subVectors(pr.pos, o.p); const l = _v0.length(); _v0.multiplyScalar(105 / (l || 1)); v.lerp(_v0, 1 - Math.exp(-5 * dt)); if (l - pr.r < 4) o.life = 0; } o.p.addScaledVector(v, dt); q.rotation.y += dt * 18; fx.streak(_v1.copy(o.p).addScaledVector(v, -0.03), _v2.copy(v).normalize(), 7, 1.8, C_FIRE, 2.4); if (w > 1.6 || o.p.y < S.h(o.p.x, o.p.z) - 1) o.life = 0; }
      q.position.copy(o.p); if (o.t > o.life) { cutProp(q); shots.end({ p: o.p, splash: W.splash, dmg: W.dmg * P, st: W.st, src: m, team: o.team }); return true; } return false; } }); void mine; const L = shots.list.filter((o) => o.own === 'mine' && o.src === m); if (L.length > 8) L[0].life = 0;
  },
  emp(m, W) {
    const P = power(m), p = m.center.clone(); audio.sfx('emp', p); game.shake(0.7); fx.flash(p, 9000, m.beamC); fx.add({ x: p.x, y: p.y, z: p.z, life: 0.3, s0: 60, s1: 20, cell: 0, c: C_WHITE, k: 1.8 }); eraseShots(m.team, p, W.r); hitArea(m, m.team, p, W.r, W.dmg * P, { flat: 1, st: 0, type: 'beam', each: (e) => { if (e.zap) e.zap(e.ace ? 1.1 : 2.8); const n = nearPart(e, p); if (n) for (let i = 0; i < 4; i++) fx.arc(n.part.pos, _v3.copy(n.part.pos).add(_v1.set(randS(9), randS(9), randS(9))), m.beamC, 3, 4); } });
    let t = 0; game.procs.push((dt) => { t += dt; const u = t / 0.55, r = easeOut(u) * W.r, a = 1 - u; if (u >= 1) return false; for (const y of [0, 1]) fx.quad(p.x, y ? p.y : game.stage.h(p.x, p.z) + 1, p.z, r * 2.7, r * 2.7, 3, m.beamC.r * 2.4, m.beamC.g * 2.4, m.beamC.b * 2.4, a, 1, y ? 0 : 2); for (let i = 0; i < 3; i++) { const b = rand(TAU); _v2.set(p.x + Math.sin(b) * r, p.y + randS(12), p.z + Math.cos(b) * r); _v3.set(p.x + Math.sin(b + 0.35) * r, p.y + randS(12), p.z + Math.cos(b + 0.35) * r); fx.arc(_v2, _v3, m.beamC, 3 * a, 6); } return true; });
  },
  // 一瞬で届く弾
  rail(m, W, A) {
    if (W.twin) game.later(0.14, () => m.alive && FIRE.rail(m, { ...W, twin: 0 }, { id: A.id, i: 1 })); mount(m, A.id, A.i || 0); const P = power(m), S = game.stage, a = m.muz.clone(), d = V3().subVectors(m.aim, a).normalize(), hit = new Set(), b = a.clone(); audio.sfx('rail', a); let L = 0; for (; L < 460; L += 4) { b.copy(a).addScaledVector(d, L); if (b.y < S.h(b.x, b.z)) { fx.boom(b, 0.5); break; } const o = S.hitPoint(b.x, b.y, b.z, 0.5); if (o) { S.damageOb(o, 420); if (o.alive && o.hp > 1e8) { fx.boom(b, 0.5); break; } } for (const e of game.ents) { if (e.team === m.team || !e.alive || hit.has(e)) continue; const q = e.hitTest(b, 2.6); if (!q) continue; hit.add(e); if (e.damage(W.dmg * P * (hit.size > 1 ? 0.75 : 1), { src: m, from: a, st: W.st, push: 24, type: 'shot', part: q, pierce: true }) > 0) { fx.hit(q.pos, m.beamC, 1.9); audio.sfx('slash', q.pos, 0.7); if (m.player) game.hitstop(0.05); } } }
    trace(a, b, m.beamC, 2.1, 0.42); for (let i = 1; i < 9; i++) { _v0.copy(a).addScaledVector(d, i * 7); fx.add({ x: _v0.x, y: _v0.y, z: _v0.z, life: 0.25 + i * 0.03, s0: 2, s1: 9 - i * 0.6, cell: 3, c: m.beamC, k: 1.8, ease: 1 }); } flashAt(m, a, 18, 4200); m.kick(A, 1.5); m.vel.x -= d.x * W.kick; m.vel.z -= d.z * W.kick; if (m.player) game.shake(0.45, m); fx.dust(m.pos, 1);
  },
  // 引き寄せるアンカー
  anchor(m, W, A) {
    mount(m, A.id); const P = power(m), d = V3().subVectors(m.aim, m.muz).normalize(); audio.sfx('hook', m.muz); const line = (p) => { mount(m, A.id); beamLine(m.muz, p, m.beamC, 0.32); };
    shots.add({ p: m.muz.clone(), d, spd: W.spd, dmg: W.dmg * P, st: W.st, r: 2.6, src: m, c: m.beamC, w: 1.4, len: 5, tgt: m.tgt, turn: 2.6, life: 0.5, tick: (o) => { if (m.alive) line(o.p); return !m.alive; }, onHit: (o, e, part) => {
      if (!e.alive || !m.alive) return; const heavy = e.kind === 'boss' || e.K.fixed || e.K.heavy || e.kind === 'heavy'; audio.sfx('clash', o.p, 0.6); if (!heavy && e.stagger) e.stagger(e.ace ? 0.7 : 1.5); let t = 0; game.procs.push((dt) => { t += dt; if (!m.alive || t > 0.75 || !e.alive || m.state === 'ult') return false; line(part.pos); const a = heavy ? m : e, b = heavy ? part : m, dx = (b.pos.x - a.pos.x), dz = (b.pos.z - a.pos.z), l = hyp(dx, dz) || 1, g = l - e.K.r - m.K.r - (heavy ? part.r * 0.4 : 0); if (g < 7) { a.vel.x *= 0.2; a.vel.z *= 0.2; return false; } const v = Math.min(150, g * 5 + 50); a.vel.x = (dx / l) * v; a.vel.z = (dz / l) * v; if (!heavy) a.vel.y = Math.max(a.vel.y, clamp((m.pos.y - a.pos.y) * 3, -40, 30)); else if (m.pos.y < part.pos.y - 9) { m.vel.y = 20; m.ground = false; } return true; }); } });
  },
  net(m, W, A) {
    mount(m, A.id); const P = power(m), d = V3().subVectors(m.aim, m.muz).normalize(); audio.sfx('hook', m.muz, 0.8); flashAt(m, m.muz, 9, 900);
    const burst = (o) => { const p = o.p.clone(); audio.sfx('zap', p, 1.6); let t = 0; game.procs.push((dt) => { t += dt; const u = t / 0.5; if (u >= 1) return false; const s = easeOut(u) * 38; fx.quad(p.x, p.y, p.z, s, s, 12, m.beamC.r * 2, m.beamC.g * 2, m.beamC.b * 2, 1 - u, 1); return true; }); hitArea(m, o.team, p, W.splash, W.dmg * P, { flat: 1, st: 20, each: (e) => { if (e.snareBy) e.snareBy(e.ace ? 1.5 : 4, m.beamC); } }); };
    shots.add({ p: m.muz.clone(), d, spd: W.spd, dmg: 1, st: 5, r: 3.4, src: m, c: m.beamC, w: 4, len: 4, tgt: m.tgt, turn: 1.6, life: 0.9, net: 1, onEnd: burst });
  },
  sentry(m, W, A) {
    mount(m, A.id); const L = shots.list.filter((o) => o.own === 'sentry' && o.src === m); if (L.length > 1) L[0].life = 0; const P = power(m), base = addProp(m.side, 'base', 1.5), gun = addProp(m.side, 'gun', 1.5), y0 = m.yaw + 0.5, to = V3(m.pos.x + Math.sin(y0) * 14, 0, m.pos.z + Math.cos(y0) * 14), p0 = m.muz.clone(); to.y = game.stage.h(to.x, to.z); let cd = 1, yaw = m.yaw, pit = 0, i = 0; audio.sfx('thump', m.muz);
    live(m, { p: p0.clone(), life: 16.8, own: 'sentry', f(o, dt) {
      const u = clamp01(o.t / 0.7); o.p.lerpVectors(p0, to, u); o.p.y += Math.sin(u * PI) * 9; if (u >= 1 && !o.l) { o.l = 1; audio.sfx('land', o.p, 0.5); fx.dust(o.p, 0.8); } base.position.copy(o.p); gun.position.set(o.p.x, o.p.y + 6.6, o.p.z);
      let b = null, s = 165; for (const e of game.ents) if (e.team !== o.team && e.alive && e.state !== 'drop') { const n = nearPart(e, o.p); if (n && n.d < s && n.part.lock !== false) { s = n.d; b = n.part; } } if (b) { const v = b.owner.vel, k = (s / 330) * 0.9; _v2.set(b.pos.x + v.x * k, b.pos.y, b.pos.z + v.z * k).sub(gun.position); yaw = dampAng(yaw, Math.atan2(_v2.x, _v2.z), 9, dt); pit = damp(pit, Math.atan2(_v2.y, hyp(_v2.x, _v2.z)), 9, dt); } gun.rotation.set(-pit, yaw, 0, 'YXZ'); cd -= dt; if (b && cd <= 0 && u >= 1) { cd = 0.17; _v2.normalize(); const q = ++i % 2 ? 0.75 : -0.75, a = V3(gun.position.x + Math.cos(yaw) * q + _v2.x * 5.6, gun.position.y - 0.3 + _v2.y * 5.6, gun.position.z - Math.sin(yaw) * q + _v2.z * 5.6); shots.add({ p: a, d: V3(_v2.x + randS(0.014), _v2.y + randS(0.014), _v2.z + randS(0.014)).normalize(), spd: 330, dmg: W.dmg * P, st: 8, r: 1.3, src: m, c: m.beamC, w: 0.8, len: 10, life: 0.7 }); fx.add({ x: a.x, y: a.y, z: a.z, life: 0.06, s0: 5, s1: 2, cell: 11, c: m.beamC, k: 2.4 }); audio.sfx('pew', a, 0.7); }
      if (o.t > o.life - 0.8) base.scale.setScalar(Math.max(0.01, (o.life - o.t) / 0.8) * 1.5), gun.scale.copy(base.scale); if (o.t > o.life) { cutProp(base); cutProp(gun); fx.boom(o.p, 0.5); return true; } return false; } });
  },
  // 行って戻る光の輪
  disc(m, W, A) {
    m.di = (m.di || 0) + 1; mount(m, A.id, m.di); const P = power(m), T = m.tgt && m.tgt.alive ? m.tgt : null, d = V3().subVectors(m.aim, m.muz).normalize(), sd = m.di % 2 ? 1 : -1, hit = new Map(), reach = T ? clamp(T.pos.distanceTo(m.muz) + 16, 40, 110) : 70; let back = false, gone = 0; audio.sfx('disc', m.muz); const v = d.clone().multiplyScalar(170); v.x += Math.cos(m.yaw) * sd * 46; v.z -= Math.sin(m.yaw) * sd * 46;
    live(m, { p: m.muz.clone(), life: 4, f(o, dt) {
      if (!back) { _v0.subVectors(T && T.alive ? T.pos : m.aim, o.p).normalize().multiplyScalar(175); if (T && T.alive && gone < reach - 22) v.lerp(_v0, 1 - Math.exp(-5 * dt)); gone += v.length() * dt; if (gone > reach || o.t > 1.1) back = true; } else { _v0.subVectors(m.center, o.p); const l = _v0.length(); v.lerp(_v0.multiplyScalar(190 / (l || 1)), 1 - Math.exp(-6 * dt)); if (l < 9 || o.t > o.life) { if (l < 14) { A.n = Math.min(W.ammo, A.n + 1); if (m.player) audio.sfx('reload'); } return true; } }
      o.p.addScaledVector(v, dt); const g = game.stage.h(o.p.x, o.p.z) + 3; if (o.p.y < g) o.p.y = g; const c = o.c; fx.quad(o.p.x, o.p.y, o.p.z, 13, 13, 3, c.r * 2.4, c.g * 2.4, c.b * 2.4, 1, 1, 2); fx.quad(o.p.x, o.p.y, o.p.z, 11, 11, 13, 3, 3, 3, 0.9, 1, 2, 0, 0, 0, o.t * 26); fx.quad(o.p.x, o.p.y, o.p.z, 11, 11, 13, 3, 3, 3, 0.9, 1, 2, 0, 0, 0, o.t * 26 + PI); fx.quad(o.p.x, o.p.y, o.p.z, 9, 9, 0, c.r, c.g, c.b, 0.6, 1); fx.add({ x: o.p.x, y: o.p.y, z: o.p.z, life: 0.2, s0: 7, s1: 2, cell: 0, c, a: 0.5 });
      const b = game.stage.hitPoint(o.p.x, o.p.y, o.p.z, 2); if (b) game.stage.damageOb(b, 900 * dt); for (const e of game.ents) { if (e.team === o.team || !e.alive || o.t - (hit.get(e) ?? -9) < 0.42) continue; const n = nearPart(e, o.p); if (n && n.d < 5.5) { hit.set(e, o.t); if (e.damage(W.dmg * P, { src: m, from: o.p, st: W.st, push: 8, type: 'shot', part: n.part }) > 0) { fx.hit(o.p, c, 1.2); audio.sfx('slash', o.p, 0.7); } } } return false; } });
  },
  shock(m, W) {
    const P = power(m), p = V3(m.pos.x, m.pos.y + 2, m.pos.z); audio.sfx('zap', p, 2); audio.sfx('wave', p, 0.7); if (m.player) game.shake(0.4, m); else game.shake(0.1); fx.dust(m.pos, 2); fx.flash(m.center, 4200, m.beamC); hitArea(m, m.team, m.center.clone(), W.r, W.dmg * P, { st: W.st, push: 46, flat: 1, each: (e) => { const n = nearPart(e, p); if (n) { for (let i = 0; i < 3; i++) fx.arc(m.center, n.part.pos, m.beamC, 3.4, 7); fx.hit(n.part.pos, m.beamC, 1.1); } } }); game.stage.blast(p, W.r * 0.7, 150); eraseShots(m.team, m.center, W.r * 0.6);
    let t = 0; game.procs.push((dt) => { t += dt; const u = t / 0.38; if (u >= 1) return false; const r = easeOut(u) * W.r; fx.quad(p.x, p.y, p.z, r * 2.7, r * 2.7, 3, m.beamC.r * 2.6, m.beamC.g * 2.6, m.beamC.b * 2.6, 1 - u, 1, 2); for (let i = 0; i < 4; i++) { const a = rand(TAU), b = a + randS(0.5); _v2.set(p.x + Math.sin(a) * r * 0.25, p.y + rand(8), p.z + Math.cos(a) * r * 0.25); _v3.set(p.x + Math.sin(b) * r, p.y + rand(6), p.z + Math.cos(b) * r); fx.arc(_v2, _v3, m.beamC, 3, 7); } return true; });
  },
  // 走った跡を燃やす
  trail(m, W) {
    const P = power(m), N = [], hit = new Map(); let run = 5; audio.sfx('dash', m.center, 1.2); if (m.player) m.hud.note('5秒間、走った跡が燃える'); live(m, { p: m.pos.clone(), life: 12, f(o, dt) {
      run -= dt; const L = N[N.length - 1]; if (run > 0 && m.alive && m.pos.y - game.stage.h(m.pos.x, m.pos.z) < 12 && (!L || hyp(L.x - m.pos.x, L.z - m.pos.z) > 4.5)) { N.push({ x: m.pos.x, y: game.stage.surf(m.pos.x, m.pos.z, m.pos.y + 3), z: m.pos.z, t: 0 }); if (N.length > 70) N.shift(); } audio.sfx('flame', L ? _v0.set(L.x, L.y, L.z) : m.center, 0.7);
      for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; n.t += dt; if (n.t > 4.2) { N.splice(i, 1); continue; } if (Math.random() < dt * 11 * (1 - n.t / 5)) fx.add({ x: n.x + randS(2.4), y: n.y + 1.5, z: n.z + randS(2.4), vy: rand(8, 18), vx: randS(2), life: rand(0.35, 0.65), s0: rand(6, 9), s1: 2, cell: 10, c: C_FIRE, c2: C_EMBER, k: 1.9, add: 0.4, spin: randS(2) }); }
      for (const e of game.ents) { if (e.team === o.team || !e.alive || o.t - (hit.get(e) ?? -9) < 0.28) continue; const F = e.kind === 'boss' ? e.feet.map((f) => f.p) : [e.pos]; if (N.some((n) => F.some((f) => hyp(n.x - f.x, n.z - f.z) < 6 + (e.K.r > 9 ? 4 : e.K.r) && f.y - n.y < 9))) { hit.set(e, o.t); e.damage(W.dmg * P, { src: m, st: 16, type: 'beam' }); if (e.ignite) e.ignite(m, 2.5); } } return run <= 0 && !N.length; } });
  },
  // 吸い寄せる重力の穴
  hole(m, W, A) {
    mount(m, A.id); const P = power(m), d = V3().subVectors(m.aim, m.muz).normalize(); audio.sfx('gravity', m.muz); flashAt(m, m.muz, 14, 2000); m.kick(A, 1); if (m.player) game.shake(0.3, m);
    const open = (q) => { const c = q.p.clone(); c.y = Math.max(c.y, game.stage.h(c.x, c.z) + 9); audio.sfx('gravity', c, 1.6); live(m, { p: c, life: 3.1, f(o, dt) {
      const u = o.t / 3.1, s = 1 + Math.sin(o.t * 21) * 0.06, k = clamp01(o.t * 4) * (u > 0.93 ? (1 - u) / 0.07 : 1); fx.quad(c.x, c.y, c.z, 42 * k * s, 42 * k * s, 0, o.c.r * 0.9, o.c.g * 0.9, o.c.b * 0.9, 0.55, 1); fx.quad(c.x, c.y, c.z, 17 * k, 17 * k, 1, 0, 0, 0, 1, 0); fx.quad(c.x, c.y, c.z, 25 * k * s, 25 * k * s, 3, o.c.r * 3, o.c.g * 3, o.c.b * 3, 1, 1); fx.quad(c.x, c.y, c.z, 74 * k, 74 * k, 3, o.c.r * 1.5, o.c.g * 1.5, o.c.b * 1.5, 0.5, 1, 2);
      for (let i = 0; i < 2; i++) { const a = rand(TAU), r = rand(16, 40), y = randS(12); fx.add({ x: c.x + Math.sin(a) * r, y: c.y + y, z: c.z + Math.cos(a) * r, vx: -Math.sin(a) * r * 2.6 + Math.cos(a) * 16, vy: -y * 2.6, vz: -Math.cos(a) * r * 2.6 - Math.sin(a) * 16, life: 0.36, s0: 1.2, s1: 0.4, cell: 6, c: o.c, k: 2.4, stretch: 0.06 }); }
      for (const e of game.ents) { if (e.team === o.team || !e.alive || e.kind === 'boss' || e.K.fixed || e.state === 'drop' || e.state === 'ult') continue; const dx = c.x - e.pos.x, dz = c.z - e.pos.z, l = hyp(dx, dz); if (l > W.r) continue; const f = (e.kind === 'heavy' || e.ace ? 130 : 300) * dt * clamp01(l / 7); e.vel.x += (dx / (l || 1)) * f; e.vel.z += (dz / (l || 1)) * f; if (e.brain && !e.ace) e.brain.cd = Math.max(e.brain.cd, 0.7); }
      o.k = (o.k || 0) - dt; if (o.k <= 0) { o.k = 0.25; hitArea(m, o.team, c, 20, 20 * P, { st: 14, flat: 1, type: 'beam' }); game.stage.blast(c, 22, 80); } if (o.t < o.life) return false; fx.boom(c, 2.2); fx.add({ x: c.x, y: c.y, z: c.z, life: 0.5, s0: 10, s1: 95, cell: 3, c: o.c, k: 2.6, ease: 1 }); audio.sfx('bigboom', c); game.shake(0.8); game.stage.blast(c, 28, 400); hitArea(m, o.team, c, 28, W.dmg * P, { st: W.st, launch: 26 }); return true; } }); };
    shots.add({ p: m.muz.clone(), d, spd: W.spd, dmg: 40 * P, st: 20, r: 3, src: m, c: m.beamC, w: 6, len: 4, tgt: m.tgt, turn: 1.1, life: 1.5, orb: 1, onEnd: open });
  },
  // 空から落ちる光の柱
  orbit(m, W) {
    const P = power(m), T = m.tgt && m.tgt.alive ? m.tgt : null, c = groundAim(m, 0); audio.sfx('charge', c, 2); if (m.player) m.hud.note('衛星砲、照準'); let k = 0, on = false; live(m, { p: c, life: 4.2, f(o, dt) {
      const S = game.stage, W1 = 1.25; if (T && T.alive) { _v0.set(T.pos.x - c.x, 0, T.pos.z - c.z); const l = _v0.length(), v = (o.t < W1 ? 90 : 19) * dt; c.addScaledVector(_v0, l > v ? v / l : 1); } c.y = S.h(c.x, c.z); if (o.t < W1) { const u = o.t / W1; fx.quad(c.x, c.y + 0.8, c.z, lerp(80, 30, u), lerp(80, 30, u), 3, o.c.r * 2.4, o.c.g * 2.4, o.c.b * 2.4, 0.4 + u * 0.6, 1, 2); fx.quad(c.x, c.y + 0.8, c.z, 34, 34, 4, o.c.r * 2, o.c.g * 2, o.c.b * 2, u, 1, 2, 0, 0, 0, o.t * 3); fx.quad(c.x, c.y + 200, c.z, 400, 0.7 + u, 5, o.c.r * 2, o.c.g * 2, o.c.b * 2, 0.4 + u * 0.6, 1, 1, 0, 1, 0); return false; }
      if (!on) { on = true; audio.sfx('orbit', c); game.shake(1); fx.add({ x: c.x, y: c.y + 2, z: c.z, life: 0.6, s0: 10, s1: 90, cell: 3, c: o.c, k: 2.4, flat: 1, ease: 1 }); fx.dust(c, 3); } const f = rand(0.88, 1.12) * clamp01((o.life - o.t) * 4); fx.quad(c.x, c.y + 260, c.z, 560, 46 * f, 5, o.c.r * 1.7, o.c.g * 1.7, o.c.b * 1.7, 0.95, 1, 1, 0, 1, 0); fx.quad(c.x, c.y + 260, c.z, 560, 17 * f, 5, 3, 3, 3, 1, 1, 1, 0, 1, 0); fx.quad(c.x, c.y + 3, c.z, 62 * f, 62 * f, 0, o.c.r * 2, o.c.g * 2, o.c.b * 2, 0.9, 1); fx.quad(c.x, c.y + 0.8, c.z, 48 * f, 48 * f, 3, o.c.r * 3, o.c.g * 3, o.c.b * 3, 0.9, 1, 2); fx.flash(_v1.set(c.x, c.y + 14, c.z), 9000, o.c); game.quake(c, 0.4, 700, 0, 0.35); if (Math.random() < 0.5) fx.sparks(_v1.set(c.x, c.y + 1, c.z), 4, 60, C_FIRE, 3); if (Math.random() < 0.22) fx.dust(_v1, 1.6);
      k -= dt; if (k <= 0) { k = 0.15; S.blast(c, W.r + 4, 260); for (const e of game.ents) { if (e.team === o.team || !e.alive) continue; let b = null, s = 1e9; for (const q of e.parts) if (q.alive) { const l = hyp(q.pos.x - c.x, q.pos.z - c.z) - q.r; if (l < s) { s = l; b = q; } } if (b && s < W.r) e.damage(W.dmg * P, { src: m, from: c, st: W.st, type: 'beam', part: b, pierce: true }); } } return o.t > o.life; } });
  },
};

// ── 機体に武器の動きを足す ──
Object.assign(Mech.prototype, {
  setupArms() {
    const ids = this.ace ? armsOf(this.side, this.veh, this.kit) : [], Q = this.ace ? VEH[this.veh] : {}; const g = this.ace ? TRIG0[this.veh] : []; this.arms = ids.map((id, i) => ({ id, W: WPN[id], g: g[i], x: this.man && i > 1, n: WPN[id].ammo, rel: 0, cd: 0, chg: 0, hold: 0, kb: 0 })); this.arcs = {}; this.fires = {}; this.beams = {};
    // 同時に使えない組み合わせ：両手で使う武器があるときと、1本の腕で持ち替える機体
    const [A, B] = this.arms, G = this.model.arms; this.shared = !!A && !!B && (this.man ? !!(A.W.both || B.W.both) : !!(G[A.id] && G[B.id])); this.arms.forEach((q, i) => { q.sh = this.shared && (this.man ? i < 2 : !!G[q.id] && !q.W.free); });
    // 必殺技で振る剣。付けていないときはほかの格闘武器を使い、それもなければ全門斉射に変わる
    this.ultA0 = null; if (this.man && Q.ultW !== undefined) { const own = wId(this.veh, Q.ultW); this.ultA0 = this.arms.find((q) => q.id === own) || this.arms.find((q) => q.W.k === 'melee') || null; } this.ultG = !!Q.gun || this.man && !this.ultA0; this.ultN = this.ultG && !Q.gun ? '全門斉射' : Q.ult; this.sel = 0; if (this.ace) this.rig.hold(this.arms[0].id);
  },
  // 使う武器を決める。持ち替える機体では、少しだけ間があく
  wield(i) { const A = this.arms[i]; if (i === this.sel || !A || A.x || this.shared && !A.sh) return; this.sel = i; if (this.shared) { this.fireCd = Math.max(this.fireCd, 0.12); if (this.player) audio.sfx('swap'); } this.rig.hold(this.arm.id); },
  // 反動は、撃った方の腕に出す
  kick(A, v) { if (A.x) A.kb = v; else if (this.man && A === this.arms[1]) this.recoilL = v; else this.recoil = v; },
  has(A) { return !A.dry && (A.W.k === 'melee' || A.n > 0); },
  tickArms(dt) {
    const c = this.ctrl, sp = this.awake > 0 ? 1.7 : 1; this.recoilL = damp(this.recoilL || 0, 0, 11, dt);
    this.arms.forEach((A, i) => {
      const W = A.W; if (A.hold > 0) A.hold -= dt; if (A.x) A.kb = damp(A.kb, 0, 9, dt); if (A.sp > 0 && this.t - A.ls > 0.4) A.sp = Math.max(0, A.sp - dt * 1.3);
      // ためるのをやめたら撃つ
      if (A.chg > 0 && !c[TRIG[A.g]] && !this.net) this.chargeShot(i); if (A.cd > 0) { A.cd -= dt; return; } if (!(A.n < W.ammo)) { A.rel = 0; return; }
      // 弾は撃っていない間に戻る。撃ちつくすと装填に入り、半分まで戻ると撃てる
      A.rel += dt * sp * this.mod.reload * this.pl2 * (W.ammo === 1 ? 1 : A.dry ? 2.3 : 1.35); while (A.rel >= W.rt && A.n < W.ammo) { A.rel -= W.rt; A.n++; if (this.player && W.ammo === 1) audio.sfx('reload'); } if (A.dry && A.n >= W.ammo * 0.5) { A.dry = false; if (this.player) audio.sfx('reload'); }
    });
    for (const id in this.arcs) { const K = this.arcs[id]; if (K.t > 0) { K.t -= dt; for (let i = 1; i < K.L.length; i++) for (let j = 0; j < 2; j++) fx.arc(i === 1 ? mount(this, id) : K.L[i - 1], K.L[i], this.beamC, 3, 5 + j * 3); } }
    for (const id in this.fires) { const F = this.fires[id]; if (!(F.t > 0)) continue; F.t -= dt; const L = this.model.mz[id]; for (let i = 0; i < L.length; i++) { mount(this, id, i); _v1.subVectors(this.aim, this.muz); _v1.y = clamp(_v1.y, -12, 12); _v1.normalize(); for (let j = 0; j < 2; j++) { const v = rand(62, 88) * F.k; fx.add({ x: this.muz.x, y: this.muz.y, z: this.muz.z, vx: _v1.x * v + randS(9) + this.vel.x * 0.6, vy: _v1.y * v + rand(-3, 7), vz: _v1.z * v + randS(9) + this.vel.z * 0.6, drag: 1.3, life: rand(0.36, 0.62), s0: 2.2, s1: rand(11, 17), cell: 10, c: C_FIRE, c2: C_EMBER, k: 2.1, add: 0.45, spin: randS(3), hold: 0.35 }); } fx.flash(this.muz, 2200, C_FIRE); } }
    for (const id in this.beams) { const B = this.beams[id]; if (B.t > 0) { B.t -= dt; this.beamCast(B); } }
    if (this.burnT > 0) { this.burnT -= dt; this.burnK = (this.burnK || 0) - dt; if (Math.random() < dt * 22) fx.add({ x: this.pos.x + randS(this.K.r * 0.7), y: this.pos.y + rand(this.K.h * 0.8), z: this.pos.z + randS(this.K.r * 0.7), vy: rand(6, 14), life: rand(0.3, 0.6), s0: rand(4, 7), s1: 1.5, cell: 10, c: C_FIRE, c2: C_EMBER, k: 1.9, add: 0.4 }); if (this.burnK <= 0) { this.burnK = 0.5; this.damage(11 * (this.burnP || 1), { src: this.burnBy, st: 2, type: 'beam' }); } }
    if (this.snare > 0) { this.snare -= dt; const c = this.snareC || this.beamC, s = this.K.h * 1.25; fx.quad(this.center.x, this.center.y, this.center.z, s, s, 12, c.r * 1.6, c.g * 1.6, c.b * 1.6, 0.75 * clamp01(this.snare * 3), 1); }
  },
  ignite(src, t) { if (this.state === 'drop') return; this.burnT = Math.max(this.burnT || 0, t); this.burnBy = src; this.burnP = power(src); },
  snareBy(t, c) { if (this.K.fixed) t *= 0.6; this.snare = t; this.snareC = c; this.boosting = false; if (this.brain) { this.brain.q = null; this.brain.cd = Math.max(this.brain.cd, t * 0.6); } },
  zap(t) { if (this.brain) { this.brain.q = null; this.brain.cd = Math.max(this.brain.cd, t + 0.3); } this.stagger(t); },
  // ── 引き金 ── 同じ引き金の武器は全部いっしょに、別々の手に持っていればメインとサブもいっしょに撃てる
  triggers(dt) {
    const c = this.ctrl, L = this.arms, s = this.state, on = [c.fire, c.sub, c.podH]; if (!L.length) return; let skip = -1; if (this.shared && L[1].sh && on[L[0].g] && on[L[1].g]) skip = this.has(L[1]) && L[1].cd < 0.2 ? 0 : 1;
    for (let i = 0; i < L.length && this.state === s; i++) if (on[L[i].g] && i !== skip) this.fire(i, dt);
  },
  fire(i, dt) {
    const A = this.arms[i], W = A.W, L = this.man && i === 1, keep = (t) => { this.aimHold = Math.max(this.aimHold, t); A.hold = Math.max(A.hold, t); }; if (W.k === 'melee') { if (A.cd <= 0 && this.snare <= 0) { A.cd = W.cd; this.wield(i); this.startMelee(A); } return; } if (A.sh) this.wield(i);
    if (this.fireCd > 0 && !A.x || A.cd > 0) { if (W.auto) keep(0.4); return; } if (!this.has(A) && !A.chg) { if (this.player && this.t - (this.dryS || 0) > 0.7) { this.dryS = this.t; audio.sfx('empty'); } return; }
    if (!W.free) { const R = this.rig; if (!this.K.turret && Math.abs(angDiff(this.yaw, Math.atan2(this.aim.x - this.pos.x, this.aim.z - this.pos.z))) > 1.4) return; keep(0.9); if (!A.x && (((L ? R.aimL : R.aim) || 0) < 0.55 || R.aimed === false)) return; } else keep(0.5);
    this.wield(i); if (this.player) game.lead(this, W); if (W.k === 'charge') { if (A.chg <= 0) audio.sfx('charge', this.center, 0.8); A.chg = Math.min(1, A.chg + dt / (1.05 * (W.ct || 1))); this.chargeFx(A, A.chg); if (A.chg >= 1 && !A.full) { A.full = true; if (this.player) audio.sfx('lock'); } return; }
    this.spend(A); A.cd = W.cd / (this.awake > 0 ? 1.3 : 1); if (W.spin) { A.sp = Math.min(1, (A.sp || 0) + 0.045); A.ls = this.t; A.cd *= lerp(3, 1, A.sp); } if (!W.quiet) this.lastShot = this.t; this.tell('f', i); FIRE[W.k](this, W, A);
  },
  spend(A) { A.n--; A.rel = 0; if (A.n <= 0 && A.W.ammo > 5) A.dry = true; },
  // ためている間の光
  chargeFx(A, u) { mount(this, A.id); fx.quad(this.muz.x, this.muz.y, this.muz.z, 3 + u * 12, 3 + u * 12, 0, this.beamC.r * 2, this.beamC.g * 2, this.beamC.b * 2, 0.9, 1); if (u >= 1) fx.quad(this.muz.x, this.muz.y, this.muz.z, rand(9, 13), rand(9, 13), 4, 3, 3, 3, 1, 1); if (Math.random() < 0.4) fx.arc(this.muz, _v0.copy(this.muz).add(_v1.set(randS(5), randS(5), randS(5))), this.beamC, 2.4, 2); },
  chargeShot(i) {
    const A = this.arms[i], W = A.W, u = A.chg, full = u >= 1; A.chg = 0; A.full = false; if (W.k !== 'charge' || !this.net && this.busy && this.state !== 'dash') return; this.tell('c', i, r2(u)); this.spend(A); A.cd = W.cd; this.lastShot = this.t; if (this.player) game.lead(this, W); mount(this, A.id); const d = _v1.subVectors(this.aim, this.muz).normalize(), k = 1 + u * 2.4 + (full ? 0.6 : 0);
    shots.add({ p: this.muz.clone(), d: d.clone(), spd: W.spd * this.mod.spd, dmg: W.dmg * k * power(this), st: W.st * k, mark: W.mark, r: 1.3 + u * 1.5, src: this, c: this.beamC, w: W.w * (1 + u * 2), len: W.len * (1 + u), tgt: this.tgt, turn: 0.75, life: 2.4, pierce: full, big: full, splash: full ? 8 : 0, sdmg: 60 * power(this) }); audio.sfx(u > 0.6 ? 'bigbeam' : 'beam', this.muz, u > 0.6 ? 0.7 : 1); flashAt(this, this.muz, 8 + u * 12, 1300 + u * 2600); this.kick(A, 1 + u * 0.4); if (this.player) game.shake(0.1 + u * 0.35, this);
  },
  cannonShot() {
    const W = this.cw, L = this.model.mz[this.ca], P = power(this); for (let i = 0; i < L.length; i++) { mount(this, this.ca, i); const d = _v1.subVectors(this.aim, this.muz).normalize(); shots.add({ p: this.muz.clone(), d: d.clone(), spd: W.spd, dmg: W.dmg * P, st: W.st, r: 1 + W.w * 0.4, src: this, c: this.beamC, w: W.w, len: W.len, pierce: true, big: true, life: 1.8, splash: W.splash, sdmg: W.dmg * 0.25 * P }); flashAt(this, this.muz, 9 + W.w * 2.2, 3600); }
    audio.sfx('bigbeam', this.center, W.w > 6 ? 1.8 : 1); this.recoil = 1.4; const k = W.w > 6 ? 34 : 20; this.vel.x -= Math.sin(this.yaw) * k; this.vel.z -= Math.cos(this.yaw) * k; fx.dust(this.pos, W.w > 6 ? 2.6 : 1); if (this.player) game.shake(W.w > 6 ? 1.1 : 0.7, this);
  },
  // 照射ビームの届く先を毎フレーム調べる
  beamCast(B) {
    mount(this, B.id); const S = game.stage, a = this.muz, d = _v2.subVectors(this.player && this.tgt && this.tgt.alive ? this.tgt.pos : this.aim, a).normalize(); const q = B.hit || (B.hit = { p: V3() }); q.e = q.part = null; let L = 4; out: for (; L < 210; L += 3) { q.p.copy(a).addScaledVector(d, L); if (q.p.y < S.h(q.p.x, q.p.z)) break; if (S.hitPoint(q.p.x, q.p.y, q.p.z, 0.5)) break; for (const e of game.ents) { if (e.team === this.team || !e.alive) continue; const h = e.hitTest(q.p, 1.8); if (h) { q.e = e; q.part = h; break out; } } }
    beamLine(a, q.p, this.beamC, B.w || 1.5); fx.quad(a.x, a.y, a.z, 6, 6, 4, 3, 3, 3, 1, 1); fx.quad(q.p.x, q.p.y, q.p.z, rand(9, 14), rand(9, 14), 0, this.beamC.r * 2.4, this.beamC.g * 2.4, this.beamC.b * 2.4, 1, 1); fx.flash(q.p, 2400, this.beamC);
  },
  // ── 剣を持たない機体の体当たり ──
  ramHit() {
    const T = this.mt; this.tell('R'); this.set('move'); this.ramCd = 0.85; this.mt = null; if (!T || !T.alive || this.gap(T) > 10) return; this.hitSet.clear(); this.strike(T.owner, T, RAM); if (this.K.heavy) { audio.sfx('land', this.pos, 1.4); fx.dust(this.pos, 2.6); hitArea(this, this.team, this.pos.clone(), 24, 90 * this.bladeMul * this.dmgMul, { st: 120, push: 30 }, T.owner); }
    const a = Math.atan2(this.pos.x - T.pos.x, this.pos.z - T.pos.z); this.vel.set(Math.sin(a) * 36, this.K.fly ? 10 : 6, Math.cos(a) * 36); this.inv = Math.max(this.inv, 0.25);
  },
  // ── 全門斉射 ──
  ultGun(dt) {
    this.vel.set(0, 0, 0); this.inv = 0.3; if (this.man && this.mt) { this.aim.copy(this.mt.pos); this.aimHold = 1; } if (this.ultS === 0) { if (Math.random() < 0.8) fx.arc(this.center, _v0.copy(this.center).add(_v1.set(randS(10), randS(9), randS(10))), this.beamC, 3, 4); if (this.st > 0.75) { this.ultS = 4; this.st = 0; this.ui = 0; } return this.man ? null : POSES.cannon; }
    const N = 24; while (this.ui < N && this.st > this.ui * 0.062) { const i = this.ui++, all = Object.keys(this.model.mz), F = []; for (const e of game.ents) if (e.team !== this.team && e.alive && e.state !== 'drop' && e.pos.distanceTo(this.pos) < 260) for (const p of e.parts) if (p.alive && p.lock !== false) F.push(p); const T = this.mt && this.mt.alive && i % 2 === 0 ? this.mt : F.length ? F[i % F.length] : null; mount(this, all[i % all.length], i); const b = T ? T.pos.clone().add(_v0.set(randS(3), randS(3), randS(3))) : this.muz.clone().add(_v0.set(Math.sin(this.yaw) * 160, 0, Math.cos(this.yaw) * 160)); trace(this.muz, b, this.beamC, 2.4, 0.26); flashAt(this, this.muz, 12, 3000); audio.sfx(i % 3 ? 'beam' : 'bigbeam', this.muz, 0.8); game.shake(0.45); this.recoil = 1; if (T) { fx.boom(b, 0.6, { nochunk: true }); if (i % 3 === 0) audio.sfx('boom', b, 0.7); T.owner.damage((this.vs ? 20 : this.player ? 46 : 14) * this.dmgMul * this.fireMul, { src: this, from: this.pos, st: 60, pierce: true, crit: i % 4 === 0, part: T }); } }
    if (this.st > 1.75) { audio.sfx('bigboom', this.center, 0.8); this.awake = 0.01; this.set('move'); this.inv = 0.6; } return this.man ? null : POSES.cannon;
  },
});
const RAM = { dmg: 1.5, push: 60, heavy: true };
// arm=最後に使った武器、chg=いちばんたまっている量
Object.defineProperties(Mech.prototype, { arm: { get() { return this.arms[this.sel]; } }, chg: { get() { let v = 0; for (const A of this.arms) v = Math.max(v, A.chg); return v; } } });
