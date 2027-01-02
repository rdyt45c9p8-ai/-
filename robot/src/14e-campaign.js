// ───────── 作戦6〜20：黒い王冠の軍との戦い ─────────
const CAMP = 20;
// 物語とせりふは 14a-story.js、敵や設備の形は 09e-crown.js にある
const CHAPTERS = { republic: ['首都の戦い', '黒い旗', '昨日の敵', '王の座'], empire: ['月への道', '黒い旗', '昨日の敵', '王の座'] };
const CROWN_UNITS = ['u0', 'u1', 'u2', 'u3', 'u4', 'u6', 'u7', 'u8', 'u9', 'u11', 'u12', 'u13', 'u14', 'u16', 'u17', 'u18', 'u19', 'u20', 'u21', 'u22', 'u23', 'u24', 'u25', 'u26', 'u28', 'u29', 'u30', 'u31', 'u32', 'u33', 'u34', 'u35', 'u36', 'u37', 'u39', 'u40', 'u41', 'u42', 'u44', 'u45', 'u46', 'u47'];
for (const s of ['republic', 'empire']) { WHO[s].king = KING; CAST[s].king = PILOT[KING].name; }
// 目標の印と、味方にする物の色
const GOAL_C = '#7fd8ff', KEEP_C = '#9fd8a8', _rt = [];
// 物語の i 番目のせりふを流す
const tell = (g, i) => { const l = g.mission.lines[i]; if (l) say(g, l[0], l[1]); };
const quiet = () => !hud.talking;
const open = (g, x, z, r = 12) => g.free(x, z, 0, 8, 0, PI, r);
const say2 = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
const away = (g) => { for (const e of g.foes()) if (e.leave) e.leave(); };
// ── 道さがし：建物や岩をよけて、点から点へ進む道を作る ──
const blockedAt = (S, x, z, r) => { if (hyp(x, z) > S.R - 12) return true; for (const o of S.near(x, z, r, _rt)) if (o.round ? hyp(o.x - x, o.z - z) < o.hw + r * 0.75 : Math.abs(o.x - x) < o.hw + r && Math.abs(o.z - z) < o.hd + r) return true; return false; };
function route(g, pts, r = 9) {
  const S = g.stage, C = 11, n = Math.ceil(S.R / C), W = 2 * n + 1, cell = (x, z) => [clamp(Math.round(x / C) + n, 0, W - 1), clamp(Math.round(z / C) + n, 0, W - 1)], bad = new Int8Array(W * W).fill(-1), shut = (i, j) => { const k = j * W + i; if (bad[k] < 0) bad[k] = blockedAt(S, (i - n) * C, (j - n) * C, r) ? 1 : 0; return bad[k]; };
  const clear = (a, b) => { const d = hyp(b.x - a.x, b.z - a.z), m = Math.ceil(d / 5); for (let q = 1; q < m; q++) if (blockedAt(S, lerp(a.x, b.x, q / m), lerp(a.z, b.z, q / m), r - 1.5)) return false; return true; }, out = [pts[0]];
  for (let q = 1; q < pts.length; q++) {
    const a = out[out.length - 1], b = pts[q], [ai, aj] = cell(a.x, a.z), [bi, bj] = cell(b.x, b.z), from = new Int32Array(W * W).fill(-1), Q = [bj * W + bi]; from[Q[0]] = Q[0]; const goal = aj * W + ai;
    for (let h = 0; h < Q.length && from[goal] < 0; h++) { const k = Q[h], i = k % W, j = (k / W) | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = i + u, y = j + v; if (x < 0 || y < 0 || x >= W || y >= W) continue; const t = y * W + x; if (from[t] >= 0 || (t !== goal && shut(x, y)) || (u && v && (shut(i + u, j) || shut(i, j + v)))) continue; from[t] = k; Q.push(t); } }
    const L = [a]; if (from[goal] >= 0) for (let k = goal; k !== from[k]; k = from[k]) L.push({ x: (k % W - n) * C, z: (((k / W) | 0) - n) * C }); L.push(b);
    for (let i = 0; i < L.length - 1;) { let j = L.length - 1; while (j > i + 1 && !clear(L[i], L[j])) j--; out.push(L[j]); i = j; }
  }
  return out;
}
// ── 目印：光の柱と、地面の輪。end() で消える ──
function beacon(g, x, z, o = {}) {
  const S = g.stage, y = S.h(x, z), r = o.r || 9, B = { p: V3(x, y + (o.y ?? 12), z), x, z, r, t: o.t || '', c: o.c || GOAL_C, v: o.v, on: true, end() { this.on = false; const i = g.marks.indexOf(this); if (i >= 0) g.marks.splice(i, 1); } }; g.marks.push(B); const n = Math.max(14, Math.round(r * 1.1));
  g.procs.push(() => { if (!B.on) return false; if (B.dim) return true; const k = col(B.c), a = 0.55 + 0.12 * Math.sin(g.time * 3), u = g.time * 0.35; fx.quad(x, y + 85, z, 176, Math.min(11, r * 0.8), 5, k.r * 1.5, k.g * 1.5, k.b * 1.5, a * 0.5, 1, 1, 0, 1, 0); fx.quad(x, y + 85, z, 176, 1.6, 5, 2, 2, 2, a, 1, 1, 0, 1, 0); for (let i = 0; i < n; i++) { const b = (i / n) * TAU + u, s = Math.sin(b), c = Math.cos(b), X = x + s * r, Z = z + c * r; fx.quad(X, S.h(X, Z) + 1.1, Z, (TAU * r / n) * 0.74, 1.5, 5, k.r * 1.9, k.g * 1.9, k.b * 1.9, 0.95, 1, 1, c, 0, -s); } return true; }); return B;
}
// 追いかける相手や守る相手に付ける印
const flag = (g, m, t, c = GOAL_C, o = {}) => { const k = { m, t, c, ...o }; g.marks.push(k); return k; };
// 地面に置く飾り
function decor(g, kind, side, x, z, s = 1) { const R = new Rig(foeModel(kind, side), s), y = g.stage.h(x, z); R.group.position.set(x, y, z); R.group.updateMatrixWorld(true); scene.add(R.group); let on = true; g.procs.push((dt) => { if (on) { ANIM.still(R, dt); R.group.updateMatrixWorld(true); } return on; }); const D = { R, removeFromParent() { if (on) { on = false; R.dispose(); g.props.delete(D); } } }; g.props.add(D); return D; }
// 建物や船を置く
const site = (g, kind, side, team, q, o = {}) => { const m = g.spawn(kind, side, team, q.x, q.z, { here: true, ...o, yaw: o.yaw || 0 }); m.brain = null; m.lure = o.lure; return m; };
// 道を走る車
function convoy(g, side, team, way, o) { const a = way[0], b = way[1], m = g.spawn('truck', side, team, a.x, a.z, { here: true, yaw: Math.atan2(b.x - a.x, b.z - a.z), name: o.name, hp: o.hp }); m.brain = new Driver(m, way, o.pace); m.lure = o.lure; return m; }
// 守る物：落とされたら失敗。耐久を画面の上に出す
const guardIt = (g, m, tag, lost) => { m.vital = true; m.tag = tag; m.lost = lost; m.name = tag; hud.boss(m); flag(g, m, tag, KEEP_C); };
const closest = (g, p, r) => g.foes().some((e) => hyp(e.pos.x - p.x, e.pos.z - p.z) < r);
// 名前のある強敵
function chief(g, o) { const P = g.player, q = g.free(P.pos.x, P.pos.z, 62, 86, g.camYaw + (o.a || 0), 0.3), m = g.spawn('ace', 'crown', 1, q.x, q.z, { veh: o.veh, kit: o.kit || randKit(o.veh), look: o.look || CROWN_LOOK, hp: o.hp, name: o.name, dropT: 1.4 }); m.dmgMul *= o.dmg || 0.4; m.gauge = o.g || 0; m.en2 = o.en; if (o.cine) { g.enter(m, o.zoom || 1.1); } return m; }
// 昨日までの敵だった隊長機が、味方として加わる
function comrade(g, hp, q) { const s = g.side === 'republic' ? 'empire' : 'republic', v = RIVAL[s], P = g.player; q = q || g.free(P.pos.x, P.pos.z, 24, 42, g.camYaw + 1.5, 0.6); const m = g.spawn('ace', s, 0, q.x, q.z, { hp, veh: v, pl: WHO[g.side].rival, kit: { o: 1, a: v === 'u10' ? 1 : 0, s: 0, b: 4, w: v === 'u10' ? [1, 2] : [4, 0] }, dropT: 1.4 }); m.sub = true; m.tag = CAST[g.side].rival + '機'; m.dmgMul *= 1.25; return m; }
// 少しずつ敵を出し続ける。f() が真になったら終わり。L は出す順番
function* press(g, f, L, o = {}) { let i = 0, t = 0; const d = 0.5; while (!f()) { t -= d; if (!g.foes().length) t = Math.min(t, o.rest ?? 4); if (t <= 0 && g.foes().length < (o.max || 6)) { g.wave(L[Math.min(i, L.length - 1)], o.k, o); i++; t = o.gap || 16; } yield d; } }
// 空の艦隊が、地上の敵を1機ずつ撃つ
function skyfall(g) { g.foes().forEach((e, i) => g.later(0.3 + i * 0.28, () => { if (!e.alive) return; const p = e.pos, c = C_BLUE; let t = 0; g.procs.push((dt) => { t += dt; const a = 1 - t / 0.6; if (a <= 0) return false; fx.quad(p.x, p.y + 180, p.z, 380, 16 * a, 5, c.r * 3, c.g * 3, c.b * 3, 1, 1, 1, 0, 1, 0); fx.quad(p.x, p.y + 180, p.z, 380, 5 * a, 5, 3, 3, 3, 1, 1, 1, 0, 1, 0); return true; }); audio.sfx('bigbeam', e.center, 1.1); g.shake(0.5); e.inv = 0; e.damage(9999, { pierce: true }); })); }

const RUNS = {
  // 6：輸送車を守る。敵が近いと、車は遅くなる
  *escort(g) {
    const L = [[24, -88], [150, -20], [60, 90], [-110, 60], [-70, 205]].map(([x, z]) => open(g, x, z)), T = convoy(g, g.side, 0, route(g, L), { name: '', hp: 2300, lure: 0.8, pace: () => (hyp(T.pos.x - g.player.pos.x, T.pos.z - g.player.pos.z) > 150 ? 0 : closest(g, T.pos, 80) ? 0.34 : 1) }), n = g.side === 'republic' ? '輸送車' : '補給車', D = T.brain, E = L[4]; guardIt(g, T, n); const B = beacon(g, E.x, E.z, { t: '目的地', r: 14 });
    g.goalFn = () => `${n}を守る　目的地まで ${Math.round(D.left * 1.2)} m`; yield 1.4; tell(g, 0); hud.tip('敵が近づくと、車は遅くなる。離れすぎると止まる', 6); yield () => D.u > 0.08; g.wave([['grunt', 3]], 1, { at: T, a: T.yaw, r0: 70, r1: 100 }); tell(g, 1); tell(g, 2);
    for (const [u, W] of [[0.28, [['grunt', 2], ['flyer', 2]]], [0.46, [['elite', 2], ['grunt', 1]]], [0.64, [['unit', 1], ['flyer', 2]]], [0.82, [['heavy', 1], ['elite', 1], ['grunt', 2]]]]) { yield () => D.u >= u && g.foes().length < 4; g.heal(0.22); g.wave(W, 1, { at: T, a: T.yaw, sp: 1.8, r0: 70, r1: 105 }); }
    yield () => D.done; B.end(); T.inv = 99; away(g); tell(g, 3); yield quiet; yield 0.6;
  },
  // 7：避難が終わるまで、設備を守る
  *defend(g) {
    const rep = g.side === 'republic', q = open(g, 0, 6, 16), B = site(g, 'base', g.side, 0, q, { hp: 3600, lure: 0.62 }), n = rep ? '発電所' : '動力炉', LEN = 140; guardIt(g, B, n); let t = 0; g.procs.push((dt) => { if (!g.over && !g.calm) t += dt; return t < LEN; }); g.goalFn = () => `${n}を守る　${rep ? '避難' : '移送'} ${Math.min(100, Math.round((t / LEN) * 100))}%`;
    yield 1.4; tell(g, 0); yield 3; tell(g, 1); let half = false; const f = () => { if (!half && t > LEN / 2) { half = true; tell(g, 2); g.heal(0.4); } return t >= LEN; };
    yield* press(g, f, [[['grunt', 3]], [['grunt', 2], ['flyer', 1]], [['elite', 1], ['grunt', 2]], [['flyer', 3]], [['heavy', 1], ['grunt', 2]], [['unit', 1], ['elite', 1]], [['elite', 2], ['flyer', 1]]], { at: B, r0: 120, r1: 170, a: 0, sp: PI, gap: 17, max: 5 });
    B.inv = 99; away(g); tell(g, 3); yield quiet; yield 0.6;
  },
  // 8：砂嵐の中で、記録装置を探して回収する
  *collect(g) {
    let n = 0; const A = [[10, -20], [150, -60], [120, 130], [-60, 170], [-170, 10]], N = A.length, I = A.map(([x, z], i) => { const q = open(g, x, z), B = beacon(g, q.x, q.z, { t: '記録装置' }); B.D = decor(g, 'cache', g.side, q.x, q.z, 1.2); B.i = i; return B; }); g.goalFn = () => `記録装置を回収する　${n} / ${N}`;
    g.procs.push(() => { const P = g.player; for (const B of I) if (B.on && P.alive && hyp(P.pos.x - B.x, P.pos.z - B.z) < 13 && P.pos.y - g.stage.h(B.x, B.z) < 30) { B.end(); B.D.removeFromParent(); n++; audio.sfx('ready'); hud.note(`回収 ${n} / ${N}`); g.score += 200; for (let k = 0; k < 14; k++) fx.add({ x: B.x + randS(4), y: B.p.y - 6, z: B.z + randS(4), vy: rand(10, 24), life: rand(0.5, 1), s0: 1.6, s1: 0.2, cell: 0, c: GOAL_K, k: 2 }); } return n < N; });
    yield 1.4; tell(g, 0); yield 3; g.wave([['grunt', 3]]); const W = [[['grunt', 2], ['elite', 1]], [['flyer', 3]], [['unit', 1], ['grunt', 1]], [['heavy', 1], ['elite', 1]], [['unit', 1], ['elite', 1], ['flyer', 1]]]; for (let k = 0; k < N; k++) { yield () => n > k; g.heal(0.25); if (n === 3) tell(g, 1); if (k < N - 1 && g.foes().length < 4) { g.wave(W[k]); yield 3; } }
    g.goalFn = null; g.goal = '残りの敵を倒す'; yield () => g.foes().length < 3; g.wave(W[4], 1.05); yield 2.5; yield () => !g.foes().length; tell(g, 2); yield quiet; yield 0.6;
  },
  // 9：境界線を越えられる前に、輸送車を止める
  *chase(g) {
    const L = [[0, -40], [190, -70], [190, 120], [20, 210], [-170, 140], [-200, -60], [-90, -215], [120, -250]].map(([x, z]) => open(g, x, z)), T = convoy(g, 'crown', 1, route(g, L), { name: '王冠軍の輸送車', hp: 4000, pace: () => (g.calm ? 0 : 1) }), D = T.brain, E = L[L.length - 1]; T.K = { ...T.K, walk: 20 }; hud.boss(T); flag(g, T, '輸送車', '#ffab36'); const B = beacon(g, E.x, E.z, { t: '境界線', r: 16, c: '#ff6a4a' });
    g.goalFn = () => `輸送車を止める　境界線まで ${Math.round(D.left * 1.2)} m`; yield 1.2; g.player.tgt = T.part; tell(g, 0); g.wave([['grunt', 2]], 1, { at: T, a: T.yaw, r0: 40, r1: 70 }); let low = false; const G = [[0.16, [['flyer', 2]]], [0.34, [['elite', 1], ['grunt', 1]]], [0.54, [['flyer', 2], ['elite', 1]]], [0.74, [['unit', 1]]]];
    yield () => { if (!low && T.hp < T.maxHp * 0.45) { low = true; T.K.walk = 22.5; tell(g, 1); } if (G.length && D.u > G[0][0] && g.foes().length < 5) g.wave(G.shift()[1], 1, { at: T, a: T.yaw, sp: 0.7, r0: 45, r1: 80 }); if (D.done && T.alive) { g.fail('輸送車に逃げられた'); return true; } return !T.alive; };
    if (T.alive) { yield () => false; } B.end(); hud.boss(null); g.goalFn = null; g.goal = '残りの敵を倒す'; tell(g, 2); yield 1; yield () => !g.foes().length; yield quiet; yield 0.6;
  },
  // 10：2機同時の決闘。片方が落ちると、残りが強くなる
  *twins(g) {
    yield 1.4; tell(g, 0); yield g.wave([['elite', 2], ['flyer', 1]]); g.heal(0.4); yield 1; audio.play('rival'); const A = chief(g, { veh: 'u1', name: '黒騎士ルーン', hp: 1050, a: -0.35, cine: true, dmg: 0.34 }), B = chief(g, { veh: 'u8', name: '黒騎士ソーン', hp: 900, a: 0.4, dmg: 0.34 }), L = [A, B]; for (const m of L) flag(g, m, m.name.slice(3), '#ffab36'); g.goal = '黒騎士を2機とも倒す'; g.later(3.6, () => tell(g, 1));
    yield () => L.some((m) => !m.alive); const R = L.find((m) => m.alive); if (R) { tell(g, 2); g.heal(0.35); R.hp = Math.min(R.maxHp, R.hp + R.maxHp * 0.3); R.dmgMul *= 1.3; R.gauge = 100; hud.boss(R); g.goal = R.name + 'を倒す'; } yield () => L.every((m) => !m.alive); hud.boss(null); yield 0.8; tell(g, 3); tell(g, 4); yield quiet; yield 0.6;
  },
  // 11：昨日の敵を助ける
  *rescue(g) {
    const q = open(g, 10, 50), n = CAST[g.side].rival, R = comrade(g, 1500, q); R.set('move'); R.pos.y = g.stage.h(q.x, q.z); R.hp = R.maxHp * 0.62; R.brain.home = q; guardIt(g, R, n + '機'); R.lure = 0.72; g.goal = `${n}の機体を守る`; let left = 5; g.goalFn = () => `${n}の機体を守る　残り ${left} 波`;
    const near = { at: R, r0: 70, r1: 115, a: 0, sp: PI }; g.wave([['grunt', 3]], 1, near); yield 1.6; tell(g, 0); tell(g, 1); yield 3;
    for (const W of [[['grunt', 2], ['elite', 1]], [['flyer', 3]], [['heavy', 1], ['elite', 1], ['grunt', 1]], [['unit', 1], ['elite', 2]]]) { yield () => g.foes().length < 2; left--; g.heal(0.3); R.hp = Math.min(R.maxHp, R.hp + R.maxHp * 0.12); yield g.wave(W, 1, near); }
    left = 0; g.goalFn = null; yield () => !g.foes().length; R.inv = 99; tell(g, 2); yield quiet; yield 0.6;
  },
  // 12：光の中に立って、中継局を制圧する
  *zones(g) {
    const Z = [[-150, 40], [130, 130], [90, -170]].map(([x, z]) => { const q = open(g, x, z), B = beacon(g, q.x, q.z, { t: '中継局', r: 27, v: () => B.p1 }); B.p1 = 0; decor(g, 'relay', 'crown', q.x, q.z, 1.3); return B; }), left = () => Z.filter((B) => B.p1 < 1); let msg = '';
    g.goalFn = () => `中継局を制圧する　${3 - left().length} / 3${msg}`; const R = comrade(g, 1100); yield 1.2; tell(g, 0); tell(g, 1); for (const B of Z) g.wave([['grunt', 1], [B === Z[0] ? 'grunt' : 'elite', 1]], 1, { at: B, r0: 14, r1: 40, a: 0, sp: PI });
    let done = 0; g.procs.push((dt) => { const P = g.player; msg = ''; for (const B of Z) { if (B.p1 >= 1 || !P.alive) continue; const inn = hyp(P.pos.x - B.x, P.pos.z - B.z) < 28; if (!inn) { B.p1 = Math.max(0, B.p1 - dt * 0.02); continue; } if (closest(g, B, 32)) msg = '　敵がいて進まない'; else { msg = '　制圧中'; B.p1 += dt / 8; if (B.p1 >= 1) { done++; B.end(); audio.sfx('ready'); hud.note(`制圧 ${done} / 3`); g.score += 400; g.heal(0.35); if (done < 3) g.wave(done === 1 ? [['flyer', 2], ['elite', 1]] : [['unit', 1], ['heavy', 1]]); } } } return done < 3; });
    yield () => done >= 3; g.goalFn = null; g.goal = '残りの敵を倒す'; tell(g, 2); g.wave([['unit', 1], ['elite', 1], ['grunt', 2]], 1.05); yield 2.5; yield () => !g.foes().length; R.inv = 99; tell(g, 3); yield quiet; yield 0.6;
  },
  // 13：時間内に、光の目印をたどって抜け出す
  *dash(g) {
    const A = [[70, -40], [150, 60], [70, 150], [-50, 90], [-150, 150], [-215, 30], [-120, -70], [-190, -190], [-20, -230], [130, -215]].map(([x, z]) => open(g, x, z)), P = g.player, sp = 0.5 * (P.K.walk * P.mod.walk + P.K.boost * P.mod.boost), N = A.length; let i = 0, t = 24, B = null, d0 = 0; const next = () => { const q = A[i], p = i ? A[i - 1] : P.pos; d0 = hyp(q.x - p.x, q.z - p.z); t += d0 / sp * 1.7 + 2.5; B = beacon(g, q.x, q.z, { t: i === N - 1 ? '出口' : `目印 ${i + 1}`, r: 15, c: i === N - 1 ? KEEP_C : GOAL_C }); };
    next(); let go = false; g.goalFn = () => `光の目印へ　${i} / ${N}　残り ${Math.max(0, Math.ceil(t))} 秒`; g.procs.push((dt) => { if (g.over || i >= N) return false; if (go && !g.calm) { const o = t; t -= dt; if (t < 10 && Math.ceil(t) !== Math.ceil(o)) audio.sfx('lock', null, 0.8); if (t <= 0) { g.fail('時間切れ'); return false; } } if (P.alive && hyp(P.pos.x - B.x, P.pos.z - B.z) < 17) { B.end(); i++; audio.sfx('ready'); g.score += 150; if (i < N) next(); } return true; });
    g.wave([['grunt', 3], ['flyer', 1]], 1, { r0: 45, r1: 80, a: 0, sp: PI }); yield 1.2; tell(g, 0); tell(g, 1); go = true; for (const [k, W] of [[2, [['flyer', 2]]], [4, [['elite', 2]]], [6, [['flyer', 2], ['grunt', 1]]], [8, [['unit', 1], ['flyer', 1]]]]) { yield () => i >= k; g.heal(0.2); if (g.foes().length < 6) g.wave(W, 1, { r0: 60, r1: 100 }); }
    yield () => i >= N; away(g); tell(g, 2); yield quiet; yield 0.4;
  },
  // 14：2分半、生き残る
  *hold(g) {
    const LEN = 150; let t = 0, R = null; g.ally(1); g.procs.push((dt) => { if (!g.over && !g.calm) t += dt; return t < LEN; }); g.goalFn = () => `援軍が来るまで ${say2(Math.max(0, Math.ceil(LEN - t)))}`; yield 1.4; tell(g, 0); yield 2; tell(g, 1);
    const f = () => { if (!R && t > LEN - 62) { R = comrade(g, 1300); tell(g, 2); g.heal(0.6); g.player.gauge = Math.max(g.player.gauge, 60); } return t >= LEN; };
    yield* press(g, f, [[['grunt', 4]], [['flyer', 2], ['grunt', 1]], [['elite', 2], ['grunt', 1]], [['heavy', 1], ['flyer', 2]], [['unit', 1], ['elite', 1]], [['heavy', 1], ['elite', 2]], [['unit', 1], ['flyer', 2]]], { gap: 15, max: 6, r0: 75, r1: 125 }); g.goalFn = null; g.goal = '援軍が来た'; g.player.inv = 6; tell(g, 3); skyfall(g); yield 3.4; yield () => !g.foes().length; yield quiet; yield 0.6;
  },
  // 15：王冠軍の移動要塞
  *queen(g) {
    yield 1.4; tell(g, 0); g.ally(1); yield g.wave([['elite', 2], ['grunt', 1]]); g.heal(0.3); yield g.wave([['unit', 1], ['flyer', 2]]); g.heal(1); yield 1; const B = g.bossIn(); tell(g, 1); g.goal = B.name + 'を破壊する'; let n = 0; g.bossHelp = () => { if (n++ < 3) g.wave([['elite', 1], ['flyer', 1]]); };
    yield () => !B.alive; for (const e of g.foes()) if (e !== B) e.damage(9999, { pierce: true }); yield 6.6; tell(g, 2); tell(g, 3); yield quiet; yield 1;
  },
  // 16：盾の塔を壊すまで、ほかの敵に攻撃が効かない
  *wall(g) {
    const T = [[-160, 20], [120, 160], [150, -150]].map(([x, z]) => { const m = site(g, 'tower', 'crown', 1, open(g, x, z), { name: '盾の塔' }); flag(g, m, '盾の塔', '#ffab36'); return m; }), up = () => T.some((m) => m.alive), left = () => T.filter((m) => m.alive).length, W = []; g.goalFn = () => `盾の塔を壊す　残り ${left()} 基`; const shield = (m) => { m.ward = up; m.part.lock = false; W.push(m); };
    g.procs.push(() => { if (!up()) { for (const m of W) { m.ward = null; m.part.lock = true; } return false; } for (const m of W) if (m.alive) for (const t of T) if (t.alive) { const d = hyp(t.pos.x - m.pos.x, t.pos.z - m.pos.z); if (d < 130 && Math.random() < 0.3) { t.rig.worldOf('spin', 0, 0, 0, _v3); fx.arc(_v3, m.center, m.beamC, 1.4, 2.2); } break; } return true; });
    const R = comrade(g, 1100); yield 1.2; g.wave([['elite', 1], ['grunt', 1]], 1, { f: shield }); for (const m of T) g.wave([[m === T[0] ? 'grunt' : m === T[1] ? 'flyer' : 'elite', 1]], 1, { at: m, r0: 16, r1: 36, a: 0, sp: PI }); tell(g, 0); tell(g, 1); for (let k = 2; k > 0; k--) { yield () => left() <= k; g.heal(0.35); if (g.foes().length < 6) g.wave(k > 1 ? [['elite', 1], ['flyer', 1]] : [['heavy', 1], ['grunt', 1]], 1, { f: k > 1 ? undefined : shield }); }
    yield () => !up(); g.goalFn = null; g.goal = '残りの敵を倒す'; tell(g, 2); g.heal(0.55); g.wave([['unit', 1], ['grunt', 1]]); yield 2.5; yield () => !g.foes().length; R.inv = 99; tell(g, 3); yield quiet; yield 0.6;
  },
  // 17：爆撃機から旗艦を守る
  *bombers(g) {
    const S = site(g, 'ship', g.side, 0, { x: 0, z: 0 }, { hp: 5000, lure: 2 }); guardIt(g, S, '旗艦', '旗艦が沈んだ'); let wv = 0; const all = [4, 5, 6]; g.goalFn = () => `爆撃機を落とす　第 ${Math.max(1, wv)} 編隊　残り ${g.foes().filter((e) => e.kind === 'bomber').length} 機`;
    yield 1.2; tell(g, 0); tell(g, 1); for (const n of all) { wv++; const a = rand(TAU), M = []; if (wv === 3) tell(g, 2); for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * 0.17, d = 292 - (i % 2) * 26, m = g.spawn('bomber', 'crown', 1, Math.sin(q) * d, Math.cos(q) * d, { here: true, name: '爆撃機' }); m.pos.y += 60; m.yaw = q + PI; m.brain = new Bomber(m, S, 36 + (i % 3) * 5); m.syncPart(); flag(g, m, '', '#ffab36', { y: 8 }); M.push(m); } audio.sfx('alert'); hud.note(`第 ${wv} 編隊`); g.wave([[], [['grunt', 2]], [['flyer', 2]], [['elite', 2], ['flyer', 1]]][wv]); yield 1; yield () => M.every((m) => !m.alive); g.heal(0.35); yield 1; }
    g.goalFn = null; g.goal = '残りの敵を倒す'; yield () => !g.foes().length; S.inv = 99; tell(g, 3); yield quiet; yield 0.6;
  },
  // 18：自分と同じ機体、同じ武器の影と戦う
  *shadow(g) {
    const P = g.player; yield 1.2; yield g.wave([['elite', 2], ['flyer', 1]]); g.heal(0.4); yield g.wave([['unit', 1], ['elite', 1]]); g.heal(0.6); yield 1; audio.play('rival'); const q = g.free(P.pos.x, P.pos.z, 62, 84, g.camYaw, 0.35), R = g.spawn('ace', g.side, 1, q.x, q.z, { veh: P.veh, kit: P.kit, look: SHADOW_LOOK, hp: 1600, name: '影の' + P.name, dropT: 1.4 }); R.dmgMul *= 0.31; R.gauge = 30; g.enter(R, 1); hud.boss(R); g.goal = '自分の影を倒す'; tell(g, 0); g.later(3.6, () => tell(g, 1));
    yield () => R.hp < R.maxHp * 0.5; if (R.alive) { tell(g, 2); g.heal(0.3); R.gauge = 100; hud.note('影が分かれた'); for (let i = 0; i < 2; i++) { const p = g.free(R.pos.x, R.pos.z, 14, 34, 0, PI), m = g.spawn('ace', g.side, 1, p.x, p.z, { veh: P.veh, kit: P.kit, look: SHADOW_LOOK, hp: 260, name: '影の分身', here: true }); m.sub = true; m.dmgMul *= 0.18; fx.boom(m.center, 0.8); } }
    yield () => !R.alive; hud.boss(null); for (const e of g.foes()) e.damage(9999, { pierce: true }); yield 1; tell(g, 3); yield quiet; yield 0.6;
  },
  // 19：3人の将軍。両軍が肩を並べて戦う
  *generals(g) {
    const R = comrade(g, 1500); g.ally(2); yield 1.2; tell(g, 0); tell(g, 1); yield g.wave([['grunt', 4], ['flyer', 1]]); g.heal(0.3); yield g.wave([['heavy', 1], ['elite', 2], ['flyer', 1]]); g.heal(0.5); yield 1; tell(g, 2); audio.play('rival'); const A = chief(g, { veh: 'u12', name: '疾風の将ファルク', en: 'GENERAL FALK', hp: 1300, cine: true, dmg: 0.4, look: crownLook({ b: '#8fa6b2', c: '#cfe4ea', g: '#9fe8ff', w: '#8fe0ff' }) }); hud.boss(A); const K = flag(g, A, '将軍', '#ffab36'); g.goalFn = () => `将軍を倒す　残り ${left()} 人`; const G = [A]; let come = 1; const left = () => 3 - come + G.filter((m) => m.alive).length;
    yield () => !A.alive; g.heal(0.45); yield 1.6; come = 3; const B = chief(g, { veh: 'u13', name: '鉄壁の将ガルド', en: 'GENERAL GARD', hp: 1500, cine: true, zoom: 1.4, dmg: 0.4, a: -0.4, look: crownLook({ a: '#33363c', b: '#6e7a5a', c: '#b8c49a', g: '#c8ff9a', w: '#b8f07a' }) }), C = chief(g, { veh: 'u14', name: '獣の将ヴォルグ', en: 'GENERAL VOLG', hp: 1350, dmg: 0.36, a: 0.5, look: crownLook({ b: '#8a2a1c', c: '#d8a878', g: '#ff7a4a', w: '#ff6a3a' }) }); G.push(B, C); flag(g, B, '将軍', '#ffab36'); flag(g, C, '将軍', '#ffab36'); hud.boss(B); void K;
    yield () => !B.alive || !C.alive; g.heal(0.35); hud.boss(B.alive ? B : C.alive ? C : null); yield () => !B.alive && !C.alive; hud.boss(null); g.goalFn = null; g.goal = '残りの敵を倒す'; yield () => !g.foes().length; R.inv = 99; tell(g, 3); yield quiet; yield 0.6;
  },
  // 20：王との決着
  *throne(g) {
    const P = g.player; yield 1; tell(g, 0); tell(g, 1); yield g.wave([['elite', 2]]); g.heal(0.3); yield g.wave([['unit', 1], ['heavy', 1]]); g.heal(1); yield quiet; yield 0.6; audio.play('rival'); const R = g.king(1, g.free(P.pos.x, P.pos.z, 66, 90, g.camYaw, 0.35)); R.dmgMul *= 0.62; R.hp = R.maxHp = Math.round(R.maxHp * 0.94); hud.boss(R); g.goal = 'ソブリンを倒す'; g.later(3.6, () => bark(R, 'go'));
    yield () => R.hp < R.maxHp * 0.55; if (R.alive) { tell(g, 2); audio.play('boss'); g.heal(1); R.inv = 2.6; R.gauge = 100; R.dmgMul *= 1.1; R.hp = Math.max(R.hp, R.maxHp * 0.55); fx.boom(R.center, 1.6); g.shake(0.9); hud.cut('王のすべて', 'SOVEREIGN'); g.wave([['grunt', 2]]); }
    yield () => R.hp < R.maxHp * 0.36; if (R.alive) { tell(g, 3); comrade(g, 1200); g.heal(0.7); P.gauge = 100; hud.note('援軍が来た'); } yield () => !R.alive; hud.boss(null); for (const e of g.foes()) e.damage(9999, { pierce: true }); yield 2; tell(g, 4); yield quiet; yield 0.6; tell(g, 5); tell(g, 6); yield quiet; yield 1.2;
  },
};
const GOAL_K = col(GOAL_C), PAR = { escort: 200, defend: 190, collect: 200, chase: 120, twins: 170, rescue: 180, zones: 210, dash: 100, hold: 200, queen: 250, wall: 190, bombers: 180, shadow: 180, generals: 210, throne: 210 };
for (const s of ['republic', 'empire']) for (const m of STORY[s]) MISSIONS[s].push({ ...m, foe: 'crown', par: PAR[m.run], song: m.song || 'battle', run: RUNS[m.run] });
