// ───────── 基地「M01」の動き。扉、カタパルト、整備の腕、筒、円盤 ─────────
const HVN = ['hvR', 'hvC', 'hvA', 'hvB', 'hvM', 'hvD', 'hvE', 'hvF', 'hvG', 'hvH', 'hvT'];
const ramp01 = (t, a, b) => smooth(clamp01((t - a) / (b - a)));
// 1機出す。lane 0=前に倒れる扉 1=カタパルト。出てくるまで HV_GO 秒かかる
const HV_GO = 0.85;
const hiveGo = (r, lane) => { const H = r.hv; if (!H) return; H.ln[lane] = H.ln[lane] > 0.45 && H.ln[lane] < 2.4 ? 0.4 : 0; H.busy = 4; };
const hiveSalvo = (r) => { if (r.hv) { r.hv.sal = 0; r.hv.busy = 11; } };
function hiveTick(r, dt) {
  const H = r.hv, S = HV.s, B = H.b, P = H.p, set = (n, x = 0, y = 0, z = 0) => B[n].position.set(P[n].x + x * S, P[n].y + y * S, P[n].z + z * S); H.t += dt; H.busy = Math.max(0, H.busy - dt); const menu = game.state === 'menu', hot = H.sal >= 0 && H.sal < 10;
  // 格納庫とロビーでは、順番に見せる
  if (menu && (H.next -= dt) < 0 && !(H.still ??= matchMedia('(prefers-reduced-motion: reduce)').matches)) { H.n = (H.n || 0) + 1; H.next = 2.7; if (H.n % 5 === 0) { H.sal = 0; H.busy = 4; } else hiveGo(r, H.n & 1); }
  for (let i = 0; i < 2; i++) if (H.ln[i] >= 0) { const t0 = H.ln[i]; H.ln[i] += dt; if (t0 < 0.62 && H.ln[i] >= 0.62 && dt < 0.049) { const b = B[i ? 'hvC' : 'hvR']; for (const s of S2) { _v3.set(s * (i ? 0.3 : 0.5), 0, i ? 1.1 : 0.2).applyMatrix4(b.matrixWorld); fx.add({ x: _v3.x, y: _v3.y, z: _v3.z, vx: randS(4), vy: 3, vz: randS(4), life: 0.5, s0: 0.5, s1: 3, cell: 10, c: C_WHITE, k: 0.5, add: 0.2 }); } if (!menu) audio.sfx('dash', _v3, 0.5); } if (H.ln[i] > 3) H.ln[i] = -1; }
  // 扉：倒れ、機体がすべり出て、閉まる。閉まったあと、次の機体が奥から進む
  { const t = H.ln[0], on = t >= 0, op = on ? ramp01(t, 0, 0.42) * (1 - ramp01(t, 1.35, 1.95)) : 0, over = on ? Math.sin(clamp01((t - 0.36) / 0.3) * PI) * 0.09 : 0; B.hvR.rotation.x = -PI / 2 * (1 - op) + over; const out = on ? clamp01((t - 0.45) / 0.4) ** 2 : 0, back = on ? ramp01(t, 2.0, 2.8) : 1, gone = on && t > HV_GO && t < 2.0; r.show('hvA', !gone); set('hvA', 0, on && t < HV_GO ? Math.sin(out * PI) * 0.12 : 0, on ? (t < HV_GO ? out * 2.1 : (back - 1) * 0.9) : 0); }
  // カタパルト：のびて、機体を撃ち出し、反動ではねて、もどる
  { const t = H.ln[1], on = t >= 0, k = on ? ramp01(t, 0, 0.42) * (1 - ramp01(t, 1.35, 1.95)) : 0, kick = on && t > HV_GO ? Math.exp(-(t - HV_GO) * 9) * Math.cos((t - HV_GO) * 34) * 0.16 : 0; set('hvC', 0, 0, k * 1.95 - 0.45 - kick); B.hvC.rotation.x = -k * 0.07; const go = on ? clamp01((t - 0.5) / 0.35) ** 3 : 0, back = on ? ramp01(t, 2.0, 2.8) : 1, gone = on && t > HV_GO && t < 2.0; r.show('hvB', !gone); set('hvB', 0, on && t < HV_GO ? k * 0.04 + go * 0.12 : 0, on ? (t < HV_GO ? k * 0.95 + go * 2.0 : (back - 1) * 0.9) : 0); }
  // 12本の筒：1発ごとに下がる
  if (H.sal >= 0) { H.sal += dt; if (H.sal > 10) H.sal = -1; } { const s = H.sal, f = s >= 0 && s < 1.1 ? 0.5 + 0.5 * Math.cos((s / 0.075) * TAU) : 0; H.rec = damp(H.rec, f, f ? 40 : 7, dt); set('hvM', 0, 0, 0.12 - H.rec * 0.3); }
  // 整備の台と2本の腕：出したあとは台が前に出て、忙しく動く
  { const on = menu ? Math.sin(H.t * 0.7) > -0.55 : H.busy > 0; H.d = damp(H.d, on ? 1 : 0, 4, dt); const d = H.d, q = H.t * (hot ? 7 : H.busy > 0 ? 3.6 : 1.9), w = (k, o) => Math.sin(q * k + o) * 0.6 + Math.sin(q * k * 2.3 + o * 2) * 0.4; set('hvD', 0, 0, (d - 1) * 1.0); B.hvE.rotation.set(lerp(-1.1, 0.1 + w(0.8, 0) * 0.5, d), w(0.5, 1) * 0.9 * d, lerp(0, 0.25, d)); B.hvF.rotation.x = lerp(2.2, -1.5 + w(1.1, 2) * 0.7, d); B.hvG.rotation.set(lerp(-1.1, 0.3 + w(0.7, 3) * 0.5, d), w(0.6, 4) * 0.9 * d, lerp(0, -0.25, d)); B.hvH.rotation.x = lerp(2.2, -1.2 + w(1.3, 5) * 0.7, d); }
  // 横の円盤：ふだんはゆっくり、総攻撃では速く
  H.sp = damp(H.sp, hot ? 9 : H.busy > 0 ? 2.6 : 0.5, 2.5, dt); B.hvT.rotation.x += H.sp * dt;
}
{ const base = Rig.prototype.animate; Rig.prototype.animate = function (dt, s) { base.call(this, dt, s); if (this.hv === undefined) { this.hv = null; if (this.has('hvR')) { const b = {}, p = {}; for (const n of HVN) { b[n] = this.bone(n); p[n] = b[n].position.clone(); } this.hv = { b, p, t: rand(9), ln: [-1, -1], sal: -1, busy: 0, next: 1.2, rec: 0, d: 0, sp: 0.5 }; } } if (this.hv) hiveTick(this, dt); }; }
