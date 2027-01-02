// ───────── 空母、隊長機、艦載機の動き ─────────
Object.assign(ANIM, {
  // 隊長機と艦載機。艦載機は速いほど翼をたたむ。隊長機は止まるか上がるときに、ふたを開き、後ろの噴射口を下へ向ける
  wing(R, dt, s) {
    const B = (n) => R.bone(n), t = (R.t += dt), mv = clamp01(s.speed / 50), T = tumble(R, s, dt), fast = s.boost || s.dash ? 1 : 0, O = R.model.o; R.stepped = 0; R.aim = 1; R.aimed = true; R.fs = damp(R.fs || 0, fast, O.vtol ? 5 : 3.4, dt);
    R.px = damp(R.px || 0, s.dirZ * mv * 0.17 - clamp((s.vy || 0) * 0.012, -0.3, 0.3) - (s.aimPitch || 0) * 0.35, 5, dt); R.rz = damp(R.rz || 0, -s.dirX * mv * (0.5 + R.fs * 0.55), 5, dt); R.roll = s.dash ? (R.roll || 0) + dt * 21 * (s.dirX < 0 ? 1 : -1) * (Math.abs(s.dirX) > 0.4 ? 1 : 0) : 0;
    const h = B('hips'); h.position.y = R.model.bones[R.model.idx.hips].y + Math.sin(t * 1.5) * 0.3; h.rotation.set(R.px + Math.sin(t * 1.1) * 0.015 + T * 0.5 - (s.jolt || 0) * 0.1, 0, R.rz + Math.sin(t * 0.9) * 0.02 + (R.roll || 0) + T * Math.sin(R.tq + 1) * 1.2);
    const A = O.ang, put = (n, k) => { B(n).rotation[A[n][0]] = A[n][1] * k; };
    if (!O.vtol) { for (const n in A) put(n, clamp01(0.06 + mv * 0.2 + R.fs)); return; }
    R.vt = damp(R.vt ?? 1, s.st === 'dead' ? 0 : clamp01(1 - (s.speed - 8) / 22) * (1 - fast) + ((s.vy || 0) > 14 && !fast ? 0.6 : 0), 3.2, dt); const v = clamp01(R.vt); for (const n in A) if (n !== 'p1') put(n, smooth(v)); B('p1').rotation.y = (B('p1').rotation.y + dt * v * 26) % TAU;
  },
  // 空母。ゆっくりかたむき、砲塔は1基ずつ狙う向きへ回る。飛び立った数だけ、甲板の艦載機が消える
  carrier(R, dt, s) {
    const B = (n) => R.bone(n), t = (R.t += dt), mv = clamp01(s.speed / 36), T = tumble(R, s, dt), fast = s.boost || s.dash ? 1 : 0; R.stepped = 0; R.aim = 1; R.aimed = true; R.fs = damp(R.fs || 0, fast, 2, dt); R.px = damp(R.px || 0, s.dirZ * mv * 0.05 - clamp((s.vy || 0) * 0.006, -0.14, 0.14), 1.6, dt); R.rz = damp(R.rz || 0, -s.dirX * mv * 0.15, 1.6, dt);
    const h = B('hips'); h.position.y = R.model.bones[R.model.idx.hips].y + Math.sin(t * 0.7) * 0.5; h.rotation.set(R.px + Math.sin(t * 0.5) * 0.008 + T * 0.12, 0, R.rz + Math.sin(t * 0.43) * 0.012 + T * Math.sin(R.tq + 1) * 0.25);
    const idle = !s.speed && !s.aimYaw && !s.aiming, y = R.group.rotation.y; for (let i = 0; i < 7; i++) { const q = B('t' + i), g = B('tg' + i), want = idle ? Math.sin(t * 0.35 + i * 1.7) * 0.7 * (i < 6 ? 1 : 0.5) : (s.aimYaw || 0); q.rotation.y = turnTo(q.rotation.y, want, (2.6 + (i % 3) * 0.5) * dt); g.rotation.x = damp(g.rotation.x, -clamp((s.aimPitch || 0) + R.px, -0.3, 1.1), 8, dt); g.position.z = -(s.recoil || 0) * 0.35 * ((i + Math.floor(t * 9)) % 2 ? 1 : 0.4); } void y;
    R.fan = ((R.fan || 0) + dt * (7 + mv * 9 + R.fs * 16)) % TAU; B('fan0').rotation.z = R.fan; B('fan1').rotation.z = -R.fan; for (let i = 0; i < 12; i++) { const b = B('ac' + i), w = i < (R.out || 0) ? 0.0001 : 1; if (Math.abs(b.scale.x - w) > 0.001) b.scale.setScalar(w < 0.5 ? w : Math.min(1, b.scale.x + dt * 1.6)); }
  },
});
