// ───────── 歩行機ではない機体の動き ─────────
// R=骨組み, s=いまの状態（speed, dirX/dirZ=進む向き, aimYaw/aimPitch=狙う向き, st=行動 など）
const turretYaw = (R, s, dt, v) => { const y = R.group.rotation.y, want = y + (s.aimYaw || 0); R.tw = turnTo(R.tw ?? y, want, v * dt); R.aimed = Math.abs(angDiff(R.tw, want)) < 0.3; return angDiff(y, R.tw); };
// よろけ・吹き飛び・ダウンのときの傾き
const tumble = (R, s, dt) => { const k = s.st === 'fly' ? 1 : s.st === 'down' ? 0.5 : s.st === 'stagger' ? 0.28 : 0; R.tm = damp(R.tm || 0, k, 7, dt); R.tq = (R.tq || 0) + dt * (s.st === 'fly' ? 4 : 0); if (R.tm < 0.02) R.tq = 0; return R.tm; };
const ANIM = {
  tank(R, dt, s) {
    const B = (n) => R.bone(n), t = (R.t += dt), mv = clamp01(s.speed / 30), T = tumble(R, s, dt); R.stepped = 0; R.aim = damp(R.aim || 0, s.aiming ? 1 : 0, s.aiming ? 14 : 4, dt);
    const px = damp(R.px || 0, clamp(s.dirZ * mv, -1, 1) * (s.boost ? -0.09 : 0.05) - (s.vy || 0) * 0.006, 5, dt), rz = damp(R.rz || 0, -s.dirX * mv * 0.17, 5, dt); R.px = px; R.rz = rz; const h = B('hips');
    h.position.y = R.model.bones[R.model.idx.hips].y + Math.sin(t * 1.9) * 0.22 + (s.boost ? 0.5 : 0) - (s.land || 0) * 1.6 - (s.jolt || 0) * 0.4; h.rotation.set(px + Math.sin(t * 1.3) * 0.012 + T * 0.3, 0, rz + Math.cos(t * 1.6) * 0.012 + T * Math.sin(R.tq + 1) * 0.7);
    B('chest').rotation.y = turretYaw(R, s, dt, 5.2); const r = B('rifle'); r.rotation.x = damp(r.rotation.x, -clamp(s.aimPitch || 0, -0.22, 0.85), 10, dt); r.position.z = 2.1 - (s.recoil || 0) * 1.1; B('head').rotation.y = Math.sin(t * 0.7) * 0.8;
    for (let i = 0; i < 4; i++) { const p = B('pad' + i); p.rotation.x = damp(p.rotation.x, s.dirZ * mv * (s.boost ? 0.55 : 0.3), 8, dt); p.rotation.z = damp(p.rotation.z, -s.dirX * mv * 0.4, 8, dt); }
  },
  jet(R, dt, s) {
    const B = (n) => R.bone(n), t = (R.t += dt), mv = clamp01(s.speed / 50), T = tumble(R, s, dt), fast = s.boost || s.dash ? 1 : 0; R.stepped = 0; R.aim = 1; R.aimed = true; R.fs = damp(R.fs || 0, fast, 5, dt);
    R.px = damp(R.px || 0, s.dirZ * mv * 0.2 - clamp((s.vy || 0) * 0.012, -0.3, 0.3) - (s.aimPitch || 0) * 0.35, 5, dt); R.rz = damp(R.rz || 0, -s.dirX * mv * (0.42 + R.fs * 0.55), 5, dt); R.roll = s.dash ? (R.roll || 0) + dt * 21 * (s.dirX < 0 ? 1 : -1) * (Math.abs(s.dirX) > 0.4 ? 1 : 0) : 0;
    const h = B('hips'); h.position.y = R.model.bones[R.model.idx.hips].y + Math.sin(t * 1.5) * 0.3; h.rotation.set(R.px + Math.sin(t * 1.1) * 0.015 + T * 0.5 - (s.jolt || 0) * 0.1, 0, R.rz + (R.roll || 0) + T * Math.sin(R.tq + 1) * 1.2);
    for (const [n, k] of SIDES) { B('wing' + n).rotation.y = k * (R.fs * 0.5); const e = B('eng' + n); e.rotation.x = damp(e.rotation.x, lerp(-1.15, 0.05, clamp01(R.fs + mv * s.dirZ * 0.45)), 6, dt); B('can' + n).rotation.x = -R.px * 0.9 + k * R.rz * 0.4; }
    const b = B('ball'); b.rotation.set(-clamp((s.aimPitch || 0) + R.px, -1.2, 0.3), clamp(s.aimYaw || 0, -1.2, 1.2), 0);
  },
  spider(R, dt, s) {
    const B = (n) => R.bone(n), t = (R.t += dt), g = R.group, y = g.rotation.y, sn = Math.sin(y), cs = Math.cos(y), S = game.stage, T = tumble(R, s, dt), px = g.position.x, py = g.position.y, pz = g.position.z; R.stepped = 0; R.aim = damp(R.aim || 0, s.aiming ? 1 : 0, s.aiming ? 14 : 4, dt);
    const top = py + 14, H = (x, z) => Math.max(S.surf(x, z, top), py - 7), vx = (s.dirZ * sn + s.dirX * cs) * s.speed, vz = (s.dirZ * cs - s.dirX * sn) * s.speed; if (!R.feet) R.feet = LEG6.map(([a, z]) => ({ a, z, p: V3(), o: V3(), n: V3(), u: 1, set: false })); const F = R.feet;
    const home = (f, out) => { const x = f.a * 9.0, z = f.z * 3.0 + (f.z > 0 ? 1 : f.z < 0 ? -1 : 0); return out.set(px + x * cs + z * sn, 0, pz - x * sn + z * cs); }, air = !s.ground;
    F.forEach((f, i) => { home(f, _v0); if (air) { _v0.y = py + 1.5 + Math.sin(t * 5 + i) * 0.5; _v0.x = lerp(_v0.x, px, 0.22) - vx * 0.03; _v0.z = lerp(_v0.z, pz, 0.22) - vz * 0.03; if (!f.set) f.p.copy(_v0); f.p.lerp(_v0, 1 - Math.exp(-14 * dt)); f.u = 1; f.set = true; return; } _v0.x += vx * 0.1; _v0.z += vz * 0.1; _v0.y = H(_v0.x, _v0.z); if (!f.set) { f.p.copy(_v0); f.set = true; } const d = f.p.distanceTo(_v0); if (d > 26) f.p.copy(_v0); if (f.u >= 1 && d > 2.4 + s.speed * 0.03 && !F.some((q, j) => q.u < 0.75 && (j === 0 || j === 3 || j === 4) !== (i === 0 || i === 3 || i === 4))) { f.u = 0; f.o.copy(f.p); } if (f.u < 1) { f.u = Math.min(1, f.u + dt / clamp(4.4 / (s.speed + 9), 0.07, 0.26)); f.p.lerpVectors(f.o, _v0, smooth(f.u)); f.p.y += Math.sin(f.u * PI) * 2.6; if (f.u >= 1) { R.stepped = 3; (R.stepP = R.stepP || V3()).copy(f.p); } } });
    // 胴の高さと傾きは足場に合わせる
    const av = (q) => { let v = 0, n = 0; for (const f of F) if (q(f)) { v += f.p.y - (f.u < 1 ? Math.sin(f.u * PI) * 2.6 : 0); n++; } return v / n; }, pit = air ? 0 : clamp(Math.atan2(av((f) => f.z < 0) - av((f) => f.z > 0), 17), -0.95, 0.95), rol = air ? 0 : clamp(Math.atan2(av((f) => f.a > 0) - av((f) => f.a < 0), 18), -0.6, 0.6), low = s.st === 'down' ? 4 : s.guard ? 1.6 : (s.land || 0) * 3;
    R.px = damp(R.px || 0, pit + (air ? -(s.vy || 0) * 0.006 : 0), 8, dt); R.rz = damp(R.rz || 0, rol, 8, dt); R.hy = damp(R.hy || 0, -low + Math.sin(t * 1.6) * 0.15 + (s.boost ? -0.8 : 0), 9, dt); const h = B('hips'); h.position.y = 7.4 + R.hy; h.rotation.set(R.px - (s.jolt || 0) * 0.12, 0, R.rz + T * Math.sin(R.tq + 1) * 0.8);
    B('chest').rotation.y = clamp(s.aimYaw || 0, -1.2, 1.2); const r = B('rifle'); r.rotation.x = damp(r.rotation.x, clamp(-(s.aimPitch || 0) - R.px, -1.1, 1.0), 10, dt); r.position.z = -1.0 - (s.recoil || 0) * 1.6; g.updateMatrixWorld(true);
    F.forEach((f, i) => { const J = B('hipJ' + i); _v1.copy(f.p); _v1.y += 0.7; const q = J.parent.worldToLocal(_v1).sub(J.position), yw = Math.atan2(q.x, q.z), d = hyp(q.x, q.z), D = clamp(hyp(d, q.y), SPL2 - SPL1 + 0.4, SPL1 + SPL2 - 0.15), ph = Math.atan2(q.y, d), A = Math.acos(clamp((SPL1 * SPL1 + D * D - SPL2 * SPL2) / (2 * SPL1 * D), -1, 1)), K = Math.acos(clamp((SPL1 * SPL1 + SPL2 * SPL2 - D * D) / (2 * SPL1 * SPL2), -1, 1)); J.rotation.y = yw; B('leg' + i).rotation.x = -(ph + A); B('knee' + i).rotation.x = PI - K; B('toe' + i).rotation.x = 0; });
  },
  wheel(R, dt, s) {
    const B = (n) => R.bone(n), t = (R.t += dt), y = R.group.rotation.y, mv = clamp01(s.speed / 40), T = tumble(R, s, dt); R.stepped = 0; R.aim = damp(R.aim || 0, s.aiming ? 1 : 0, s.aiming ? 16 : 4, dt);
    // 輪は進む向きへ、操縦席は狙う向きへ
    const want = s.speed > 2 ? y + Math.atan2(s.dirX, s.dirZ) : (R.rw ?? y); if (R.rw === undefined) R.rw = y; let d = angDiff(R.rw, want), dir = 1; if (Math.abs(d) > PI / 2) { d = angDiff(R.rw + PI, want); dir = -1; } const dy = d * (1 - Math.exp(-9 * dt)); R.rw += dy; R.lean = damp(R.lean || 0, clamp((dy / Math.max(dt, 0.001)) * dir * 0.1, -0.55, 0.55) * mv, 6, dt);
    R.spin = (R.spin || 0) + (s.speed * dt * dir) / (R.model.o.R * R.scale) + (s.boost ? dt * 2 * dir : 0); const Y = B('yoke'); Y.rotation.set(0, angDiff(y, R.rw), -R.lean); B('wheel').rotation.x = R.spin;
    const h = B('hips'); h.position.y = R.model.o.R - (s.land || 0) * 0.9 + (s.ground ? Math.abs(Math.sin(t * 9)) * 0.08 * mv : 0); h.rotation.set(0, 0, T * Math.sin(R.tq + 1) * 1.2); R.px = damp(R.px || 0, s.dirZ * mv * (s.boost ? 0.24 : 0.12), 5, dt); R.rz = damp(R.rz || 0, -s.dirX * mv * 0.26, 5, dt); B('chest').rotation.set(R.px + Math.sin(t * 1.7) * 0.03 - (s.jolt || 0) * 0.2, 0, R.rz + Math.sin(t * 1.2) * 0.03);
    for (const [n] of SIDES) { const a = B('arm' + n); a.rotation.set(damp(a.rotation.x, -clamp((s.aimPitch || 0) + R.px, -0.8, 0.9), 12, dt), clamp(s.aimYaw || 0, -0.5, 0.5), 0); a.position.z = 0.2 - (s.recoil || 0) * 0.3; }
  },
};
// 歩行の動きに足す分
const POST = {
  titan(R, dt, s) { const c = R.bone('cannon'), on = s.sel === 'mega' || s.st === 'cannon'; R.cn = damp(R.cn || 0, on ? 1 : 0, 6, dt); c.rotation.x = lerp(-1.25, -clamp(s.aimPitch || 0, -0.5, 0.6), R.cn); c.position.z = -0.2 - (s.st === 'cannon' ? (s.recoil || 0) * 0.8 : 0); R.bone('dish').rotation.y += dt * (s.sel === 'orbit' ? 2.4 : 0.35); },
};
