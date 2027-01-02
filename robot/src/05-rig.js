// ───────── 骨組みと動き：歩行はIK、攻撃はキーポーズの補間 ─────────

function bladeGeometry(len, w) {
  // 光の刀身（+Z方向）
  const pts = [], n = 4;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([t * len, w * (1 - t * 0.35)]); }
  pts.push([len * 1.05, 0]);
  for (let i = n; i >= 0; i--) { const t = i / n; pts.push([t * len, -w * (1 - t * 0.6)]); }
  const s = new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0], q[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: w * 0.7, bevelEnabled: true, bevelSize: w * 0.5, bevelThickness: w * 0.5, bevelSegments: 1 });
  g.translate(1.2, 0, -w * 0.35); g.rotateY(-PI / 2);
  return g;
}

class Rig {
  constructor(model, scale = 1, o = {}) {
    this.model = model; this.scale = scale;
    this.group = new THREE.Object3D(); this.group.scale.setScalar(scale);
    this.bones = model.bones.map((d) => { const b = new THREE.Bone(); b.position.set(d.x, d.y, d.z); b.rotation.order = 'YXZ'; b.name = d.name; return b; });
    model.bones.forEach((d, i) => (d.parent ? this.bones[model.idx[d.parent]] : this.group).add(this.bones[i]));
    const inv = model.bones.map((d) => new THREE.Matrix4().makeTranslation(-d.wx, -d.wy, -d.wz));
    this.skel = new THREE.Skeleton(this.bones, inv);
    this.mat = armorMaterial(); dress(this.mat, model, o.look, o.mark);
    this.mesh = new THREE.SkinnedMesh(model.geo, this.mat); this.mesh.bind(this.skel, new THREE.Matrix4());
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.group.add(this.mesh);
    this.cur = {}; for (const d of model.bones) this.cur[d.name] = [0, 0, 0];
    this.phase = rand(TAU); this.hipY = 0; this.t = rand(10); this.stepL = this.stepR = 1; this.blend = {};
    const g = (n) => model.bones[model.idx[n]];
    if (g('shinL')) { this.L1 = -g('shinL').y; this.L2 = -g('footL').y; this.hip0 = g('hips').y; this.hy = g('thighL').y; this.pk = model.o.man ? this.hip0 / 11.6 : 1; }
    this.bd = model.o.drop || 0; this.fo = model.o.foot || 0; if (this.has('saber')) { this.bone('saber').rotation.x = PI / 2; this.bone('saberL').rotation.x = PI / 2; }
    if (model.o.guns) model.o.guns.forEach((q, i) => { if (i > 1) this.bone('gux_' + q.id).rotation.x = -PI / 2; }); this.blades = [];
    if (o.blade) for (const [b, on] of [['saber', 1], ['saberL', o.dual]]) if (on) {
      const len = o.bladeLen || 11, c = col(o.blade);
      const core = new THREE.Mesh(bladeGeometry(len, 0.17), new THREE.MeshBasicMaterial({ color: col('#ffffff').lerp(c, 0.18).multiplyScalar(2.2) }));
      const aura = new THREE.Mesh(bladeGeometry(len * 1.02, 0.5), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(1.5), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
      core.frustumCulled = aura.frustumCulled = false; core.add(aura); this.bone(b).add(core);
      this.blades.push({ core, aura, bone: b, len, tip: V3(), root: V3(), on: 0 });
    }
    this.show('saber', false); this.show('saberL', false); this.hold('');
  }
  bone(n) { return this.bones[this.model.idx[n]]; }
  has(n) { return this.model.idx[n] !== undefined; }
  show(n, on) { if (this.has(n)) this.bone(n).scale.setScalar(on ? 1 : 0.0001); }
  worldOf(n, x, y, z, out) { return out.set(x, y, z).applyMatrix4(this.bone(n).matrixWorld); }
  muzzle(out) { const m = this.model.muzzle || [0, 0, 0]; return this.worldOf('rifle', m[0], m[1], m[2], out); }

  // 足先の位置から、もも・ひざの角度を求める
  leg(P, n, s, f, down, out, toe) {
    down -= this.bd; f += this.fo; const { L1, L2 } = this, d = clamp(hyp(f, down), Math.abs(L1 - L2) + 0.3, (L1 + L2) * 0.998);
    const a = Math.atan2(f, down), A = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), K = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
    const th = -(a + A);
    P['thigh' + n] = [th, 0.08 * s, out * s]; P['shin' + n] = [K, 0, 0]; P['foot' + n] = [-(th + K) + toe, 0, -out * s * 0.8];
    P['skirt' + n] = [clamp(th * 0.62, -1.5, 0.05), 0, out * s * 0.5];
  }

  animate(dt, s) {
    if (this.model.o.anim) return ANIM[this.model.o.anim](this, dt, s);
    this.t += dt;
    const P = {}, t = this.t, len = this.L1 + this.L2, bodyLen = len * 0.985;
    const mv = clamp01(s.speed / 14), run = clamp01((s.speed - 18) / 26);
    // 脚を進行方向へ向ける（後退のときは逆再生）
    let ly = 0, rev = 1;
    if (mv > 0.05) { ly = Math.atan2(s.dirX, s.dirZ); if (Math.abs(ly) > 1.9) { ly = angDiff(PI, ly); rev = -1; } ly = clamp(ly, -1.25, 1.25); }
    this.legYaw = dampAng(this.legYaw || 0, (s.ground && !s.boost ? ly : ly * 0.45) * mv, 9, dt);
    const L = this.legYaw, breathe = Math.sin(t * 1.7) * 0.02;
    let drop = 0.35, hipsX = 0, hipsZ = 0;
    this.stepped = 0;
    if (s.ground && !s.boost) {
      // 歩行・走行
      const A = lerp(1.5, 2.9, run) * mv, lift = lerp(1.15, 2.0, run) * mv, stride = Math.max(2.4, A * 2.15) * 2;
      const p0 = this.phase; this.phase += (rev * s.speed * dt * TAU) / (stride * this.scale) * 0.92;
      const strike = (o) => Math.floor((this.phase + o) / TAU) !== Math.floor((p0 + o) / TAU);
      if (mv > 0.3 && (strike(0) || strike(PI))) this.stepped = strike(0) ? 1 : 2;
      drop = 0.42 + mv * 0.35 + run * 0.4 + Math.abs(Math.sin(this.phase)) * -0.25 * mv + (s.land || 0) * 2.6 + (s.crouch || 0);
      for (const [n, sd, off] of [['L', 1, 0], ['R', -1, PI]]) {
        const p = this.phase + off, sw = Math.max(0, -Math.sin(p)), f = Math.cos(p) * A + (1 - mv) * (n === 'L' ? 1.0 : -0.95), up = sw * lift;
        this.leg(P, n, sd, f - 0.1, bodyLen - drop - up, lerp(0.17, 0.05, mv), sw * 0.5 * mv - Math.max(0, Math.cos(p)) * 0.2 * mv);
      }
      hipsX = 0.06 * mv + run * 0.2 * rev + (s.land || 0) * 0.3; hipsZ = Math.sin(this.phase) * 0.04 * mv;
      P.waist = [0.02 + breathe, -L * 0.45, -hipsZ]; P.chest = [0.02 + breathe, -L * 0.55 + Math.sin(this.phase) * -0.09 * mv, 0];
    } else {
      // 空中・ブースト
      const f = s.ground ? 1 : 0, bz = clamp(s.dirZ * mv, -1, 1), bx = clamp(s.dirX * mv, -1, 1), wob = Math.sin(t * 2.3) * 0.15;
      hipsX = bz * (s.dash ? 0.62 : 0.42) - f * 0.02; hipsZ = -bx * (s.dash ? 0.5 : 0.34); drop = f ? 1.35 : 0.5;
      const up = s.vy > 4 ? 0.5 : 0;
      this.leg(P, 'L', 1, 1.5 - bz * 1.2 + up * 0.8, bodyLen * (0.8 - up * 0.12) + wob, 0.16, 0.45); this.leg(P, 'R', -1, -0.9 - bz * 1.0, bodyLen * 0.9 - wob, 0.2, 0.75);
      P.waist = [-hipsX * 0.45, -L * 0.5, -hipsZ * 0.5]; P.chest = [-hipsX * 0.35 + breathe, -L * 0.5, -hipsZ * 0.4];
    }
    P.hips = [hipsX, L, hipsZ];
    // 上半身：照準
    const ay = clamp(s.aimYaw || 0, -1.3, 1.3), ap = clamp(s.aimPitch || 0, -0.9, 0.9), aim = (this.aim = damp(this.aim || 0, s.aiming ? 1 : 0, s.aiming ? 22 : 5, dt)), rec = s.recoil || 0, aimL = (this.aimL = damp(this.aimL || 0, s.aimL ? 1 : 0, s.aimL ? 22 : 5, dt)), recL = s.recoilL || 0;
    P.waist[1] += ay * 0.35; P.chest[1] += ay * 0.5 + (aim - aimL) * 0.12; P.chest[0] -= ap * 0.35 + Math.max(rec, recL) * 0.06;
    P.head = [-ap * 0.5 - hipsX * 0.2, ay * 0.25 - aim * 0.1, 0];
    const sway = Math.sin(this.phase + PI) * mv * (s.ground && !s.boost ? 1 : 0);
    const air = s.ground && !s.boost ? 0 : 1;
    // 右腕（銃）
    const am = this.model.o.mr ? 0 : aim, al = this.model.o.ml ? 0 : aimL, rx = lerp(-0.18 + sway * 0.3 + air * 0.1, -1.46 - ap * 0.7 + rec * 0.26, am), rf = lerp(-1.02 - air * 0.12, -0.14 - rec * 0.35, am);
    P.shoulderR = [rx * 0.25, 0, -0.04 - am * 0.02]; P.armR = [rx * 0.75, lerp(0.12, 0.0, am), lerp(-0.16 - air * 0.12, -0.05, am)]; P.foreR = [rf, 0, 0]; P.handR = [0, 0, 0];
    // 左腕（盾、サブの武器）
    if (s.guard) { P.shoulderL = [-0.35, -0.2, 0.1]; P.armL = [-0.75, -0.95, 0.2]; P.foreL = [-1.25, 0, 0]; P.handL = [0, 0, 0]; P.chest[1] -= 0.25; drop += 0.5; } else {
      const lx = lerp(-0.12 - sway * 0.32 + air * 0.15, -0.55, am * 0.6); P.shoulderL = [lx * 0.25, 0, 0.04]; P.armL = [lx * 0.8, -0.18, 0.2 + air * 0.16]; P.foreL = [-0.62 - am * 0.35 - (this.model.o.lift || 0), 0, 0]; P.handL = [0, 0, 0];
      if (al > 0.01) { const r = -1.46 - ap * 0.7 + recL * 0.26, to = (p, x, y, z) => { p[0] = lerp(p[0], x, al); p[1] = lerp(p[1], y, al); p[2] = lerp(p[2], z, al); }; to(P.shoulderL, r * 0.25, 0, 0.06); to(P.armL, r * 0.75, 0, 0.05); to(P.foreL, -0.14 - recL * 0.35, 0, 0); }
      if (s.both) { P.shoulderL = [rx * 0.25, 0, 0.04]; P.armL = [rx * 0.75, 0, 0.12 - aim * 0.07]; P.foreL = [rf, 0, 0]; } // 両腕で撃つ機体
      if (s.claw) { P.shoulderL = [-0.4, 0, 0.05]; P.armL = [-1.1 - ap * 0.7, 0, 0.1]; P.foreL = [-0.1, 0, 0]; } // 左手から電撃を出す
    }
    // 背中の翼
    const spread = s.dash ? 1 : s.boost || (!s.ground && s.vy > 2) ? 0.65 : s.awaken ? 0.55 : 0;
    for (const [n, sd] of SIDES) P['binder' + n] = [spread * 0.55 + (s.bank || 0) * 0.1, spread * 0.2 * sd, spread * 0.62 * sd + Math.sin(t * 1.3) * 0.015];
    let k = 13, hy = -drop, hz = 0;
    // 上書きポーズ（格闘・よろけ・ダウンなど）
    if (s.pose) {
      for (const b in s.pose) { if (b === 'k') k = s.pose.k; else if (b === 'drop') hy = -s.pose.drop * this.pk; else if (b === 'hz') hz = s.pose.hz; else if (b === 'legs') { const g = s.pose.legs, q = this.pk, D = bodyLen + (s.pose.drop !== undefined ? -s.pose.drop * q : hy); this.leg(P, 'L', 1, g[0] * q, D - g[1] * q, g[4] ?? 0.16, g[5] || 0); this.leg(P, 'R', -1, g[2] * q, D - g[3] * q, g[4] ?? 0.16, g[6] || 0); } else P[b] = b[0] === 'h' && b[1] === 'a' ? [0, 0, 0] : s.pose[b]; }
    }
    if (s.jolt) { P.chest[0] -= s.jolt * 0.35; P.head[0] -= s.jolt * 0.3; }
    for (const b in P) { const c = this.cur[b]; if (!c) continue; const q = P[b], kk = b[0] === 't' || b[0] === 's' && b[1] === 'h' && b[2] === 'i' || b[0] === 'f' && b[2] === 'o' ? Math.max(k, 24) : k; for (let i = 0; i < 3; i++) c[i] = damp(c[i], q[i], kk, dt); this.bone(b).rotation.set(c[0], c[1], c[2]); }
    this.hipY = damp(this.hipY, hy, 16, dt); this.hz = damp(this.hz || 0, hz, 14, dt);
    const h = this.bone('hips'); h.position.set(0, this.hip0 + this.hipY - this.bd, this.hz); if (this.model.o.post) POST[this.model.o.post](this, dt, s); if (this.model.o.mt) this.turrets(ap, aim, aimL, rec, recL, dt);
  }
  // 体に固定した砲を、狙いの高さへ向ける。撃つと後ろへ下がる
  turrets(ap, aim, aimL, rec, recL, dt) {
    const lean = this.bone('hips').rotation.x + this.bone('waist').rotation.x + this.bone('chest').rotation.x;
    for (const q of this.model.o.mt) { const b = this.bone(q.n), d = this.model.bones[this.model.idx[q.n]]; b.rotation.x = damp(b.rotation.x, lerp(-q.rest, -ap - lean, q.L ? aimL : aim), 10, dt); b.position.z = d.z - (q.L ? recL : rec) * 0.9; }
  }
  // 持っている武器を見せる。右手のメインと左手のサブは出したままで、両手で使う武器のときだけ、もう一方をしまう。fist は左腕で殴るとき
  hold(id, fist = false) {
    const A = this.model.arms, B = this.model.arms2 || {}, G = this.model.o.guns; this.fist = fist; if (G) { const on = G.find((q) => q.id === id) || G[0], [M, S] = G; this.show(A[M.id], !S || !S.two || on === M); if (S) this.show(B[S.id], (!M.two || on === S) && !fist); if (M.two) this.show(B[M.id], on === M && !fist); if (S && S.two) this.show(A[S.id], on === S); this.show('shield', !on.two || fist); this.held = on.id; return; }
    if (this.held && !A[id]) return; const on = A[id] ? id : Object.keys(A)[0]; for (const k in A) this.show(A[k], k === on); this.held = on;
  }
  // 背中と腰に積んだ武器を、狙いの高さに向ける。撃つと後ろへ下がる
  mounts(L, ap, dt) { for (let i = 2; i < L.length; i++) { const n = 'gux_' + L[i].id, b = this.bone(n), d = this.model.bones[this.model.idx[n]]; b.rotation.x = damp(b.rotation.x, -PI / 2 - ap, 9, dt); b.position.z = d.z - L[i].kb * 0.9; } }
  // ガトリングの銃身は、骨ごと少し揺らして回っているように見せる
  spinGun(id, a) { const b = this.model.arms[id] || (this.model.arms2 || {})[id]; if (b) { const B = this.bone(b); this.sg = (this.sg || 0) + a; B.position.x = Math.sin(this.sg * 3) * Math.min(0.05, a * 0.1); } }
  setBlades(on, dt, color) {
    for (const b of this.blades) {
      b.on = damp(b.on, on ? 1 : 0, on ? 26 : 14, dt); const v = b.on > 0.03; b.core.visible = v;
      this.show(b.bone, on || v);
      if (v) { const f = 0.94 + Math.random() * 0.12; b.core.scale.set(f, f, Math.max(0.02, b.on)); if (color) { b.aura.material.color.set(color).multiplyScalar(1.5); } }
    }
  }
  bladeEnds() { for (const b of this.blades) { this.worldOf(b.bone, 0, 0, 2.4, b.root); this.worldOf(b.bone, 0, 0, b.len + 1.2, b.tip); } }
  dispose() { this.group.removeFromParent(); this.mat.dispose(); this.skel.dispose(); for (const b of this.blades) { b.core.geometry.dispose(); b.aura.geometry.dispose(); b.core.material.dispose(); b.aura.material.dispose(); } }
}

// ── キーポーズ ──
function seqPose(keys, t) {
  let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], u = b[0] > a[0] ? smooth((t - a[0]) / (b[0] - a[0])) : 0, o = {};
  const all = { ...a[1], ...b[1] };
  for (const k in all) { const p = a[1][k] ?? b[1][k], q = b[1][k] ?? a[1][k]; o[k] = Array.isArray(p) ? p.map((v, j) => lerp(v, q[j] ?? v, u)) : lerp(p, q, u); }
  o.k = 40; return o;
}
const mirrorArm = (p) => { const o = { ...p }; for (const b of ['shoulder', 'arm', 'fore', 'hand']) { const r = p[b + 'R']; if (r) o[b + 'L'] = [r[0], -r[1], -r[2]]; } return o; };
// 斬撃。hit=[当たりの始まり, 終わり], len=全体, dmg=倍率, push=吹き飛ばし
const SLASH = [
  { len: 0.52, hit: [0.13, 0.27], dmg: 1, push: 10, step: 26, keys: [ // 右上から左下
    [0, { chest: [-0.1, -0.75, 0], waist: [0, -0.45, 0], shoulderR: [-0.3, 0, -0.3], armR: [-1.9, -0.7, 0], foreR: [-0.7, 0, 0], handR: [0.5, 0, 0], legs: [1.4, 0, -1.6, 0, 0.18], drop: 1.0 }],
    [0.13, { chest: [-0.12, -0.95, 0.1], waist: [0, -0.5, 0], shoulderR: [-0.4, 0, -0.4], armR: [-2.2, -0.8, 0], foreR: [-0.6, 0, 0], handR: [0.6, 0, 0], legs: [1.9, 0.1, -1.8, 0, 0.2], drop: 1.2 }],
    [0.25, { chest: [0.32, 0.8, -0.1], waist: [0.15, 0.5, 0], shoulderR: [-0.3, 0.3, 0], armR: [-0.95, 0.85, 0], foreR: [-0.15, 0, 0], handR: [1.15, 0, 0], legs: [2.9, 0, -2.6, 0, 0.2, 0, 0.4], drop: 2.1 }],
    [0.52, { chest: [0.28, 0.88, -0.1], waist: [0.12, 0.5, 0], shoulderR: [-0.2, 0.3, 0], armR: [-0.7, 0.95, 0], foreR: [-0.3, 0, 0], handR: [1.0, 0, 0], legs: [2.6, 0, -2.4, 0, 0.2, 0, 0.4], drop: 1.9 }]] },
  { len: 0.5, hit: [0.1, 0.24], dmg: 1.05, push: 12, step: 24, keys: [ // 左から右へ水平
    [0, { chest: [0.2, 0.95, 0], waist: [0.1, 0.5, 0], shoulderR: [-0.2, 0.3, 0], armR: [-1.2, 1.0, 0], foreR: [-0.7, 0, 0], handR: [0.8, 0, 0], legs: [2.4, 0, -2.2, 0, 0.2], drop: 1.8 }],
    [0.1, { chest: [0.1, 1.05, 0], waist: [0.05, 0.55, 0], shoulderR: [-0.3, 0.3, 0], armR: [-1.35, 1.05, 0], foreR: [-0.8, 0, 0], handR: [0.8, 0, 0], legs: [2.0, 0, -2.2, 0, 0.2], drop: 1.7 }],
    [0.22, { chest: [0.05, -0.8, 0], waist: [0, -0.5, 0], shoulderR: [-0.3, -0.2, -0.1], armR: [-1.4, -0.95, 0], foreR: [-0.1, 0, 0], handR: [1.25, 0, 0], legs: [-1.8, 0, 2.4, 0, 0.2, 0.4], drop: 1.6 }],
    [0.5, { chest: [0.05, -0.95, 0], waist: [0, -0.5, 0], shoulderR: [-0.3, -0.2, -0.1], armR: [-1.3, -1.1, 0], foreR: [-0.3, 0, 0], handR: [1.1, 0, 0], legs: [-1.8, 0, 2.3, 0, 0.2, 0.4], drop: 1.5 }]] },
  { len: 0.86, hit: [0.27, 0.42], dmg: 1.9, push: 62, step: 34, heavy: true, keys: [ // 真上から叩き斬る
    [0, { chest: [-0.2, -0.4, 0], waist: [-0.1, -0.2, 0], shoulderR: [-0.6, 0, -0.2], armR: [-2.4, -0.1, 0], foreR: [-0.9, 0, 0], handR: [0, 0, 0], legs: [1.2, 0.8, -1.8, 0, 0.2], drop: 0.8 }],
    [0.25, { chest: [-0.5, -0.25, 0], waist: [-0.3, 0, 0], shoulderR: [-0.7, 0, -0.1], armR: [-2.75, 0.1, 0], foreR: [-0.9, 0, 0], handR: [-0.1, 0, 0], legs: [2.4, 2.0, -2.2, 0, 0.2], drop: 0.6 }],
    [0.38, { chest: [0.6, 0.25, 0], waist: [0.45, 0.1, 0], shoulderR: [-0.3, 0, 0], armR: [-0.75, 0.25, 0], foreR: [-0.1, 0, 0], handR: [1.1, 0, 0], legs: [3.4, 0, -3.0, 0, 0.22, 0, 0.5], drop: 2.8 }],
    [0.86, { chest: [0.55, 0.25, 0], waist: [0.4, 0.1, 0], shoulderR: [-0.3, 0, 0], armR: [-0.7, 0.3, 0], foreR: [-0.15, 0, 0], handR: [1.0, 0, 0], legs: [3.2, 0, -2.8, 0, 0.22, 0, 0.5], drop: 2.6 }]] },
];
const DUAL = SLASH.map((s, i) => ({ ...s, keys: s.keys.map(([t, p]) => { const q = mirrorArm(p); if (i < 2) { q.armL = [q.armR[0] * 0.9, q.armR[1] + (i ? 0.9 : -0.6), 0]; q.foreL = q.foreR; q.handL = q.handR; } return [t, q]; }) }));
const POSES = {
  lunge: { chest: [0.35, -0.6, 0], waist: [0.25, -0.35, 0], hips: [0.4, 0, 0], shoulderR: [-0.1, 0, -0.2], armR: [0.5, -0.5, -0.4], foreR: [-0.7, 0, 0], handR: [0.4, 0, 0], legs: [2.2, 1.8, -2.4, 0.6, 0.12, 0.4, 0.8], drop: 1.0, k: 20 },
  stagger: { chest: [-0.45, 0.3, 0.1], waist: [-0.25, 0.1, 0], head: [-0.4, 0.2, 0.1], armR: [0.3, -0.4, -0.7], foreR: [-0.7, 0, 0], armL: [0.2, 0.4, 0.8], foreL: [-0.6, 0, 0], legs: [2.0, 0, -2.0, 0.3, 0.22, -0.3, 0.2], drop: 1.3, k: 18 },
  fly: { hips: [-0.9, 0, 0.1], chest: [0.35, 0, 0], waist: [0.3, 0, 0], head: [0.3, 0, 0], armR: [-1.0, -0.3, -0.7], foreR: [-0.5, 0, 0], armL: [-1.0, 0.3, 0.7], foreL: [-0.5, 0, 0], legs: [3.6, 2.2, 3.0, 2.6, 0.2, 0.2, 0.2], drop: 1.5, k: 12 },
  down: { hips: [-1.45, 0, 0], chest: [0.05, 0, 0], waist: [0.05, 0, 0], head: [0.2, 0.3, 0], armR: [-0.2, 0, -0.9], foreR: [-0.3, 0, 0], armL: [-0.2, 0, 0.9], foreL: [-0.3, 0, 0], legs: [0.6, -5.4, 1.2, -4.8, 0.2, 0, 0], drop: 7.3, k: 14 },
  rise: { hips: [0.35, 0, 0], chest: [0.4, 0, 0], waist: [0.3, 0, 0], armR: [-0.5, 0, -0.3], armL: [-0.6, 0, 0.3], foreL: [-0.5, 0, 0], legs: [2.6, 0, -1.8, 0, 0.18, 0, 0.7], drop: 4.0, k: 10 },
  roar: { chest: [-0.35, 0, 0], waist: [-0.15, 0, 0], head: [-0.35, 0, 0], shoulderR: [0, 0, -0.2], armR: [0.35, -0.3, -0.75], foreR: [-0.9, 0, 0], shoulderL: [0, 0, 0.2], armL: [0.35, 0.3, 0.75], foreL: [-0.9, 0, 0], legs: [1.6, 0, -1.4, 0, 0.3], drop: 1.6, k: 12 },
  hero: { chest: [0.02, 0.35, 0], waist: [0, 0.12, 0], hips: [0, -0.35, 0], head: [-0.02, -0.12, 0], shoulderR: [-0.1, 0, -0.05], armR: [-0.3, -0.3, -0.24], foreR: [-0.7, 0, 0], armL: [-0.1, -0.2, 0.28], foreL: [-0.45, 0, 0], legs: [1.3, 0, -1.2, 0, 0.24], drop: 0.5, binderL: [0.25, 0.1, 0.4], binderR: [0.25, -0.1, -0.4], k: 9 },
  cannon: { chest: [0.12, 0, 0], waist: [0.1, 0, 0], armR: [0.1, 0, -0.35], foreR: [-0.8, 0, 0], armL: [0.1, 0, 0.35], foreL: [-0.8, 0, 0], legs: [2.2, 0, -2.0, 0, 0.26, 0, 0.3], drop: 1.8, k: 16 },
  ultra: { chest: [0.3, 0.75, 0], waist: [0.25, 0.4, 0], hips: [0.45, 0, 0], head: [-0.5, -0.5, 0], shoulderR: [-0.2, 0.2, 0], armR: [-0.7, 0.9, 0], foreR: [-0.9, 0, 0], handR: [-0.9, 0, 0], armL: [-0.4, -0.6, 0.1], foreL: [-1.1, 0, 0], legs: [2.8, 0, -2.6, 0.2, 0.2, 0, 0.6], drop: 2.6, k: 20 },
};
