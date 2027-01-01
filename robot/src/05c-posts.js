// ───────── 新しい機体の動き：四脚、履帯、布 ─────────
POST.quad = (R, dt, s) => {
  const B = (n) => R.bone(n), g = R.group, t = R.t, y = g.rotation.y, sn = Math.sin(y), cs = Math.cos(y), S = game.stage, px = g.position.x, py = g.position.y, pz = g.position.z, sc = R.scale || g.scale.x, air = !s.ground, top = py + 14, H = (x, z) => (S && S.surf ? Math.max(S.surf(x, z, top), py - 7) : py); R.stepped = 0;
  const vx = (s.dirZ * sn + s.dirX * cs) * s.speed, vz = (s.dirZ * cs - s.dirX * sn) * s.speed, F = R.feet4 || (R.feet4 = QL.map(([a, z]) => ({ a, z, p: V3(), o: V3(), u: 1, set: false })));
  F.forEach((f, i) => {
    const X = f.a * 6.3 * sc, Z = f.z * 4.6 * sc; _v0.set(px + X * cs + Z * sn, 0, pz - X * sn + Z * cs); if (air) { _v0.y = py + 1.2; _v0.x = lerp(_v0.x, px, 0.25) - vx * 0.03; _v0.z = lerp(_v0.z, pz, 0.25) - vz * 0.03; if (!f.set) f.p.copy(_v0); f.p.lerp(_v0, 1 - Math.exp(-13 * dt)); f.u = 1; f.set = true; return; }
    _v0.x += vx * 0.11; _v0.z += vz * 0.11; _v0.y = H(_v0.x, _v0.z); if (!f.set) { f.p.copy(_v0); f.set = true; } const d = f.p.distanceTo(_v0); if (d > 24) f.p.copy(_v0); if (f.u >= 1 && d > 2.2 + s.speed * 0.04 && !F.some((q, j) => q.u < 0.7 && (j === 0 || j === 3) !== (i === 0 || i === 3))) { f.u = 0; f.o.copy(f.p); }
    if (f.u < 1) { f.u = Math.min(1, f.u + dt / clamp(5 / (s.speed + 8), 0.1, 0.34)); f.p.lerpVectors(f.o, _v0, smooth(f.u)); f.p.y += Math.sin(f.u * PI) * 2.4; if (f.u >= 1) { R.stepped = 3; (R.stepP = R.stepP || V3()).copy(f.p); } }
  });
  const low = s.st === 'down' ? 3.6 : s.guard ? 1.2 : 0, h = B('hips'); R.q4 = damp(R.q4 || 0, low, 8, dt); h.position.set(0, R.hip0 - R.q4 - (s.land || 0) * 2 + Math.sin(t * 1.5) * 0.08, 0); h.rotation.set(h.rotation.x * 0.3, 0, h.rotation.z * 0.3);
  // 砲は下げず、いつも前へ向けておく
  for (const [n, k] of SIDES) { const a = B('arm' + n), up = Math.min(a.rotation.x + B('fore' + n).rotation.x, -1.15); a.rotation.set(up, 0, 0.02 * k); B('shoulder' + n).rotation.set(0, 0, 0); B('fore' + n).rotation.set(0, 0, 0); }
  g.updateMatrixWorld(true);
  F.forEach((f, i) => { const J = B('qy' + i); _v1.copy(f.p); _v1.y += 0.95 * sc; const q = J.parent.worldToLocal(_v1).sub(J.position), yw = Math.atan2(q.x, q.z), d = hyp(q.x, q.z) - 0.5, D = clamp(hyp(d, q.y), QB - QA + 0.3, QA + QB - 0.1), ph = Math.atan2(q.y, d), A = Math.acos(clamp((QA * QA + D * D - QB * QB) / (2 * QA * D), -1, 1)), K = Math.acos(clamp((QA * QA + QB * QB - D * D) / (2 * QA * QB), -1, 1)); J.rotation.y = yw; B('qa' + i).rotation.x = -(ph + A); B('qb' + i).rotation.x = PI - K; B('qc' + i).rotation.x = ph + A - (PI - K); });
};
POST.track = (R, dt, s) => {
  if (['fly', 'down', 'rise', 'dead'].includes(s.st)) return; R.stepped = 0; const mv = clamp01(s.speed / 30), B = (n) => R.bone(n), h = B('hips'), y = (s.land || 0) * 1.1 + (s.guard ? 0.5 : 0); R.tl = damp(R.tl || 0, (s.dirZ || 0) * mv * (s.boost ? 0.2 : 0.08), 5, dt); R.ts = (R.ts || 0) + (s.dirZ || 0) * s.speed * dt * 0.5;
  for (const [n, k] of SIDES) { const a = 0.34 + y * 0.18, b = a * (R.L1 / R.L2) + 0.1; B('thigh' + n).rotation.set(-a, 0, 0.2 * k); B('shin' + n).rotation.set(a + b, 0, 0); B('foot' + n).rotation.set(-b - R.tl * 0, 0.1 * k, -0.2 * k); for (const i of [0, 1]) B('trk' + n + i).rotation.x = R.ts; h.position.y = R.ank0 ?? (R.ank0 = 0); h.position.y = 2.2 + (R.L1 * Math.cos(a) + R.L2 * Math.cos(b)) * Math.cos(0.2) - R.hy + (s.ground ? Math.sin(R.t * 31) * 0.03 * mv : 0); }
  h.rotation.x = h.rotation.x * 0.2; h.rotation.z *= 0.2; B('waist').rotation.x += R.tl;
};
// 布は、進む向きと逆へなびく
POST.cloth = (R, dt, s) => { const mv = clamp01(s.speed / 40), fw = (s.dirZ || 0) * mv, t = R.t; R.cl = damp(R.cl || 0, fw, 4, dt); R.cf = damp(R.cf || 0, clamp(-(s.vy || 0) * 0.02, -0.5, 0.7), 4, dt); const B = (n) => R.bone(n), leg = Math.min(B('thighL').rotation.x, B('thighR').rotation.x), w = Math.sin(t * 2.1) * 0.03 + Math.sin(t * 9) * 0.05 * mv; B('tabF').rotation.x = Math.min(leg * 0.72, R.cl * 0.3 + w - Math.max(0, R.cf)); B('tabF2').rotation.x = clamp(-B('tabF').rotation.x * 0.7 + R.cl * 0.25 + w * 2, -0.4, 1.1); B('tabB').rotation.x = Math.max(0.05 - B('hips').rotation.x * 0.4, R.cl * 0.75 + w + R.cf); B('tabB2').rotation.x = R.cl * 0.3 - w * 2; for (const [n] of SIDES) { const q = B('skirt' + n); q.rotation.x = clamp(B('thigh' + n).rotation.x * 0.5, -0.9, 0.3); } };
