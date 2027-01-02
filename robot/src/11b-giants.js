// ───────── 巨大ボス3種：二脚の巨像、六脚の砲台蜘蛛、浮かぶ戦艦 ─────────
// 足や砲台（弱らせる部品）を全部壊すと、しばらく体勢をくずして弱点が出る。弱点を撃てない間は、ほとんど効かない
const GIANTS = {
  goliath: { name: '巨像ゴリアテ', hp: 9000, part: '脚の駆動部', down: '脚が砕けた。胸の炉が出ている', paint: [0x6b6253, 0x2b2a27, 0xb5652a] },
  arachne: { name: '砲台蜘蛛アラクネ', hp: 8500, part: '背中の砲台', down: '砲台がすべて沈黙。背中の殻が開いた', paint: [0x3d4a3a, 0x1f231f, 0x9a8a3c] },
  leviathan: { name: '空中戦艦リヴァイアサン', hp: 10000, part: '推進機', down: '推進機が止まった。墜ちて炉がむき出しだ', paint: [0x566070, 0x222834, 0x9c2f28] },
};
// 形を作る道具。材質ごとに使い回し、壊れたら全部片づける
function giantKit([main, dark, trim]) {
  const M = { a: new THREE.MeshStandardMaterial({ color: main, metalness: 0.62, roughness: 0.48, flatShading: true }), b: new THREE.MeshStandardMaterial({ color: dark, metalness: 0.75, roughness: 0.4, flatShading: true }), c: new THREE.MeshStandardMaterial({ color: trim, metalness: 0.5, roughness: 0.55, flatShading: true }), g: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff7a1e, emissiveIntensity: 2.6 }) };
  const G = [];
  const add = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, M[m]); G.push(geo); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = m !== 'g'; q.receiveShadow = true; p.add(q); return q; };
  const K = {
    M, G, add,
    node(p, x = 0, y = 0, z = 0) { const n = new THREE.Group(); n.position.set(x, y, z); p.add(n); return n; },
    box: (p, m, w, h, d, x, y, z, rx, ry, rz) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz),
    cyl: (p, m, r1, r2, h, x, y, z, rx, ry, rz, n = 10) => add(p, new THREE.CylinderGeometry(r1, r2, h, n), m, x, y, z, rx, ry, rz),
    ball: (p, m, r, x, y, z) => add(p, new THREE.SphereGeometry(r, 14, 10), m, x, y, z),
    ring: (p, m, r, t, x, y, z, rx, ry, rz) => add(p, new THREE.TorusGeometry(r, t, 8, 20), m, x, y, z, rx, ry, rz),
    // 面の上に、小さな部品を並べて大きさを出す
    studs(p, m, nx, nz, w, d, y, x0 = 0, z0 = 0) { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i * 7 + j * 3) % 5 !== 2) K.box(p, m, (w / nx) * (0.4 + ((i + j) % 3) * 0.14), 0.7 + ((i * j) % 3) * 0.6, (d / nz) * (0.35 + ((i * 2 + j) % 4) * 0.1), x0 - w / 2 + (i + 0.5) * (w / nx), y, z0 - d / 2 + (j + 0.5) * (d / nz)); },
  };
  return K;
}
// 弱点：炉と、それを隠す2枚の殻
function giantCore(K, p, x, y, z, r, axis) {
  const n = K.node(p, x, y, z); K.ball(n, 'g', r, 0, 0, 0); const ring = K.ring(n, 'b', r * 1.35, r * 0.22, 0, 0, 0, axis === 'y' ? PI / 2 : 0);
  const door = [1, -1].map((s) => { const h = K.node(n, s * r * 1.5, axis === 'y' ? r * 0.9 : 0, axis === 'y' ? 0 : r * 0.9); const d = K.node(h, -s * r * 0.75); if (axis === 'y') { K.box(d, 'a', r * 1.5, r * 0.45, r * 2.8); K.box(d, 'c', r * 0.3, r * 0.6, r * 2.4, -s * r * 0.4); } else { K.box(d, 'a', r * 1.5, r * 2.8, r * 0.45); K.box(d, 'c', r * 0.3, r * 2.4, r * 0.6, -s * r * 0.4); } return [h, s]; });
  return { node: n, open(u) { for (const [h, s] of door) { if (axis === 'y') h.rotation.z = -s * u * 2.1; else h.rotation.y = s * u * 2.1; } ring.rotation.z = u * 3; } };
}
const GIANT_BUILD = {
  // 二脚の巨像：高さ約125。太いひざの駆動部を両方壊すと、片ひざをつく
  goliath(K, root) {
    const body = K.node(root, 0, 62, 0), parts = [], hull = [], feet = [], legs = [];
    for (const s of [1, -1]) {
      const hip = K.node(body, s * 17, 0, 0), knee = K.node(hip, s * 3, -29, 2), foot = K.node(knee, 0, -29, -2);
      K.ball(hip, 'b', 8, 0, 0, 0); K.box(hip, 'a', 13, 27, 15, s * 1.5, -14, 0, 0, 0, s * 0.1); K.box(hip, 'c', 14.5, 5, 16.5, s * 1.5, -9, 0, 0, 0, s * 0.1); K.cyl(hip, 'b', 1.6, 1.6, 24, s * 2, -15, -10, 0.12);
      K.box(knee, 'a', 15, 26, 17, 0, -15, -1); K.box(knee, 'a', 10, 20, 4, 0, -16, 9, -0.08); K.cyl(knee, 'b', 1.8, 1.8, 22, -5, -13, -10, -0.15); K.cyl(knee, 'b', 1.8, 1.8, 22, 5, -13, -10, -0.15);
      K.box(foot, 'b', 19, 6, 30, 0, 0, 5); K.box(foot, 'a', 17, 4, 12, 0, 4, 13, 0.3); for (const t of [-6, 0, 6]) K.box(foot, 'c', 4, 4, 8, t, -1, 23); K.box(foot, 'b', 10, 4, 10, 0, -1, -13);
      const joint = K.node(knee, 0, 0, 0); K.cyl(joint, 'g', 6.2, 6.2, 19, 0, 0, 0, 0, 0, PI / 2, 14); for (const t of [-8.6, 8.6]) K.ring(joint, 'b', 7, 1.4, t, 0, 0, 0, PI / 2); K.box(joint, 'c', 13, 9, 5, 0, 1, 9);
      parts.push({ node: joint, r: 11 }); feet.push(foot); legs.push({ hip, knee, foot, s }); hull.push([hip, 11], [knee, 11]);
    }
    K.box(body, 'b', 30, 10, 20, 0, 2, 0); K.cyl(body, 'b', 11, 13, 14, 0, 12, 0);
    const chest = K.node(body, 0, 30, 0); K.box(chest, 'a', 52, 30, 30, 0, 6, -2); K.box(chest, 'a', 40, 12, 26, 0, -13, 0); for (const s of [1, -1]) { K.box(chest, 'c', 14, 26, 6, s * 17, 7, 14, 0, -s * 0.25); K.box(chest, 'b', 12, 10, 34, s * 20, 24, -2); K.studs(chest, 'b', 3, 4, 12, 28, 29.5, s * 20, -2); } for (let i = 0; i < 5; i++) K.box(chest, 'b', 34, 1.4, 2, 0, -4 - i * 2.6, 14);
    for (const s of [1, -1]) K.cyl(chest, 'b', 3.6, 4.4, 22, s * 12, 26, -20, -0.5);
    const head = K.node(chest, 0, 24, 6); K.box(head, 'b', 14, 9, 13); K.box(head, 'g', 11, 1.8, 1, 0, 0.6, 6.8); K.box(head, 'c', 2.5, 6, 14, 0, 7, -1); K.box(head, 'a', 16, 3, 10, 0, 5.4, 0);
    const guns = [], arms = [];
    for (const s of [1, -1]) {
      const sh = K.node(chest, s * 33, 14, 0); K.ball(sh, 'b', 7.5, 0, 0, 0); K.box(sh, 'a', 17, 13, 21, s * 4, 5, 0, 0, 0, -s * 0.15); K.studs(sh, 'c', 3, 3, 14, 17, 12.5, s * 4); K.box(sh, 'a', 8, 24, 10, s * 5, -15, 0, 0, 0, s * 0.12);
      const fore = K.node(sh, s * 7, -29, 2); K.box(fore, 'b', 12, 13, 24, 0, 0, 7); for (const [gx, gy] of [[-3, 3], [3, 3], [0, -3]]) K.cyl(fore, 'b', 1.7, 1.7, 22, gx, gy, 26, PI / 2); K.ring(fore, 'c', 6.2, 1.1, 0, 0, 33); guns.push(K.node(fore, 0, 0, 39)); arms.push(sh); hull.push([fore, 9]);
    }
    const pods = [1, -1].map((s) => { const n = K.node(chest, s * 21, 30, -8); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) K.cyl(n, 'g', 1.4, 1.4, 0.6, -3.6 + i * 3.6, 0.4 + j * 0, -2 + j * 4); return n; });
    const core = giantCore(K, chest, 0, 5, 16, 6.5, 'z');
    hull.push([chest, 27], [head, 8], [body, 14]);
    return { parts, core, guns, pods, hull, feet, mouth: head, h: 128, mid: chest, keep: 90, step: 1, speed: 9,
      pose(B) { const d = B.down, w = B.walkT; for (const L of legs) { const a = Math.sin(w + (L.s > 0 ? 0 : PI)), lift = Math.max(0, Math.cos(w + (L.s > 0 ? 0 : PI))) * B.mv; L.hip.rotation.x = a * 0.22 * B.mv - d * (L.s > 0 ? 1.15 : 0.15); L.knee.rotation.x = lift * 0.35 + d * (L.s > 0 ? 1.25 : 1.6); L.foot.rotation.x = -L.hip.rotation.x - L.knee.rotation.x; } body.position.y = 62 - d * 26 + Math.sin(w * 2) * 0.9 * B.mv; chest.rotation.x = d * 0.38; chest.rotation.y = Math.sin(w) * 0.05 * B.mv; head.rotation.y = B.look; for (let i = 0; i < 2; i++) arms[i].rotation.x = d * 0.5 - B.aim * 0.9; } };
  },
  // 六脚の砲台蜘蛛：幅約150。背中の4基を壊すと、殻が開く
  arachne(K, root) {
    const body = K.node(root, 0, 30, 0), parts = [], hull = [], feet = [], legs = [];
    K.cyl(body, 'a', 30, 38, 16, 0, 0, 0, 0, 0, 0, 12); K.cyl(body, 'b', 39, 30, 7, 0, -11, 0, 0, 0, 0, 12); K.cyl(body, 'c', 31, 31, 2.4, 0, 8, 0, 0, 0, 0, 12); K.ball(body, 'b', 14, 0, -10, 0);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; K.box(body, 'b', 8, 9, 3, Math.sin(a) * 36, 0, Math.cos(a) * 36, 0, a); K.box(body, 'g', 4, 1, 0.6, Math.sin(a) * 38, 1, Math.cos(a) * 38, 0, a); }
    const head = K.node(body, 0, -2, 40); K.box(head, 'a', 20, 12, 16); K.box(head, 'c', 22, 3, 12, 0, 7.5, -1); for (const s of [1, -1]) { K.ball(head, 'g', 2.8, s * 5, 1, 8.4); K.ball(head, 'g', 1.5, s * 9, -2.5, 7.6); K.cyl(head, 'b', 0.6, 2.4, 14, s * 7, -9, 9, 0.7, 0, s * 0.2); }
    const tail = K.node(body, 0, 4, -40); K.cyl(tail, 'a', 13, 17, 24, 0, 2, -6, PI / 2 - 0.25); for (let i = 0; i < 3; i++) K.ring(tail, 'b', 16 - i * 2, 1.3, 0, 2 + i * 2.2, -i * 8 - 1, -0.25);
    for (const s of [1, -1]) for (const [i, z] of [[0, 24], [1, 0], [2, -24]]) {
      const yaw = s * (PI / 2) - s * (i - 1) * 0.6, hip = K.node(body, s * 32, -2, z); hip.rotation.y = yaw; const up = K.node(hip); up.rotation.x = -0.55; K.box(up, 'a', 8, 8, 36, 0, 0, 18); K.box(up, 'c', 9, 3, 14, 0, 5, 20); K.cyl(up, 'b', 1.4, 1.4, 26, 0, -6, 16, PI / 2 - 0.1); K.ball(hip, 'b', 6.4, 0, 0, 0);
      const knee = K.node(up, 0, 0, 36); K.ball(knee, 'b', 5.4, 0, 0, 0); const low = K.node(knee); low.rotation.x = 1.85; K.box(low, 'a', 6, 6, 50, 0, 0, 25); K.box(low, 'b', 7.5, 7.5, 12, 0, 0, 12); const toe = K.node(low, 0, 0, 50); K.cyl(toe, 'b', 4, 0.8, 11, 0, 0, 3, PI / 2); feet.push(toe); legs.push({ hip, up, low, yaw, k: i + (s > 0 ? 0 : 1) }); hull.push([knee, 8]);
    }
    const guns = [];
    for (const [x, z] of [[20, 16], [-20, 16], [20, -18], [-20, -18]]) { const t = K.node(body, x, 15, z); K.cyl(t, 'b', 7, 9, 4, 0, -4, 0); K.box(t, 'a', 12, 8, 13, 0, 1, 0); K.box(t, 'c', 13, 2, 8, 0, 6, -1); for (const s of [1, -1]) K.cyl(t, 'b', 1.3, 1.3, 20, s * 3, 1.5, 15, PI / 2); K.box(t, 'g', 5, 1.4, 0.6, 0, 2, 6.8); guns.push(K.node(t, 0, 1.5, 26)); parts.push({ node: t, r: 10.5 }); }
    const pods = [1, -1].map((s) => { const n = K.node(body, s * 11, 11, -30); K.box(n, 'b', 9, 6, 12); for (let j = 0; j < 3; j++) K.cyl(n, 'g', 1.3, 1.3, 0.6, 0, 3.2, -3.6 + j * 3.6); return n; });
    const core = giantCore(K, body, 0, 12, 0, 6.8, 'y');
    hull.push([body, 34], [head, 11], [tail, 16]);
    return { parts, core, guns, pods, hull, feet, mouth: head, h: 70, mid: body, keep: 80, step: 2.4, speed: 13,
      pose(B) { const d = B.down, w = B.walkT; for (const L of legs) { const p = w + (L.k % 2) * PI, lift = Math.max(0, Math.sin(p)) * B.mv; L.hip.rotation.y = L.yaw + Math.cos(p) * 0.16 * B.mv; L.up.rotation.x = -0.55 - lift * 0.3 + d * 0.45; L.low.rotation.x = 1.85 + lift * 0.18 - d * 0.62; } body.position.y = 36 - d * 17 + Math.sin(w * 2) * 0.7 * B.mv; head.rotation.y = B.look; tail.rotation.x = Math.sin(B.t * 1.4) * 0.05 + d * 0.3; } };
  },
  // 空中戦艦：長さ約190。4つの推進機を壊すと墜ちて、艦底の炉が横に出る
  leviathan(K, root) {
    const body = K.node(root, 0, 84, 0), parts = [], hull = [], feet = [];
    K.box(body, 'a', 34, 20, 110, 0, 0, -6); K.box(body, 'b', 26, 10, 100, 0, -14, -8); K.box(body, 'c', 36, 3, 112, 0, 3, -6);
    K.cyl(body, 'a', 2, 19, 56, 0, 0, 76, PI / 2, PI / 4, 0, 4); K.cyl(body, 'b', 1, 11, 42, 0, -12, 72, PI / 2, PI / 4, 0, 4);
    K.box(body, 'a', 24, 16, 30, 0, 18, -30); const br = K.node(body, 0, 32, -30); K.box(br, 'b', 18, 11, 18); K.box(br, 'g', 16, 2, 0.8, 0, 1, 9.3); K.cyl(br, 'b', 0.5, 0.9, 22, 5, 16, -3); K.cyl(br, 'b', 0.4, 0.7, 15, -6, 12, -4); K.ring(br, 'c', 5, 0.6, -6, 20, -4, PI / 2);
    K.studs(body, 'b', 5, 12, 30, 100, 11, 0, -6);
    for (const s of [1, -1]) { for (let i = 0; i < 9; i++) K.box(body, 'g', 0.6, 1.6, 5, s * 17.4, -3, -52 + i * 11); K.box(body, 'b', 30, 4, 28, s * 30, -2, 14, 0, s * 0.35); K.box(body, 'b', 34, 5, 30, s * 32, 0, -46, 0, s * 0.2); K.box(body, 'c', 4, 14, 22, s * 16, 14, -60, 0, 0, -s * 0.3); }
    for (const s of [1, -1]) for (const z of [24, -50]) { const e = K.node(body, s * 47, -2, z); K.cyl(e, 'a', 9, 11, 30, 0, 0, 0, PI / 2); K.ring(e, 'b', 10, 1.6, 0, 0, 14); K.ring(e, 'b', 11.4, 1.8, 0, 0, -14); K.cyl(e, 'g', 7.4, 7.4, 1.4, 0, 0, -15.6, PI / 2); K.cyl(e, 'b', 4, 0.6, 9, 0, 0, 18.5, PI / 2); K.box(e, 'c', 3, 5, 18, 0, 11, 0); parts.push({ node: e, r: 15 }); }
    const guns = [];
    for (const [x, y, z] of [[10, 13, 34], [-10, 13, 34], [9, -21, 12], [-9, -21, 12]]) { const t = K.node(body, x, y, z); K.ball(t, 'b', 5, 0, 0, 0); for (const s of [1, -1]) K.cyl(t, 'c', 0.9, 0.9, 16, s * 2, 0, 9, PI / 2); guns.push(K.node(t, 0, 0, 20)); }
    const pods = [1, -1].map((s) => { const n = K.node(body, s * 12, 11, -2); K.box(n, 'b', 8, 4, 22); for (let j = 0; j < 5; j++) K.cyl(n, 'g', 1.2, 1.2, 0.6, 0, 2.2, -8 + j * 4); return n; });
    const mouth = K.node(body, 0, -14, 52); K.cyl(mouth, 'b', 7, 10, 14, 0, 0, 0, PI / 2); K.cyl(mouth, 'g', 5, 5, 0.8, 0, 0, 7.4, PI / 2);
    const core = giantCore(K, body, 0, -6, 102, 7.2, 'z');
    for (let z = -55; z <= 75; z += 26) { const n = K.node(body, 0, -2, z); hull.push([n, z > 50 ? 11 : 20]); } hull.push([br, 11]);
    return { parts, core, guns, pods, hull, feet, mouth, h: 130, mid: body, keep: 125, step: 0, speed: 12,
      pose(B) { const d = B.down; body.position.y = lerp(84 + Math.sin(B.t * 0.7) * 3, 30, d); body.rotation.x = d * -0.06; body.rotation.z = Math.sin(B.t * 0.5) * 0.02 + d * 0.12; } };
  },
};
class Giant {
  constructor(id, side, team, x, z) {
    const D = (this.D = GIANTS[id]), L = LEVEL[save.opt.level]; this.id = id; this.kind = 'boss'; this.giant = true; this.side = side; this.team = team; this.name = D.name; this.beamC = col(SIDE[side].beam);
    this.kit = giantKit(D.paint); this.group = new THREE.Group(); scene.add(this.group); const F = (this.F = GIANT_BUILD[id](this.kit, this.group)); this.K = { r: 30, h: F.h, scale: 1 };
    this.pos = V3(x, 0, z); this.vel = V3(); this.yaw = Math.atan2(-x, -z); this.alive = true; this.t = 0; this.st = 0; this.walkT = 0; this.mv = 0; this.look = 0; this.aim = 0; this.down = 0; this.open = 0; this.cd = 3; this.state = 'walk'; this.phase = 1; this.dmgMul = L.dmg; this.maxHp = this.hp = Math.round(D.hp * L.hp); this.ctr = V3(); this.q = {};
    const hp = Math.round((F.parts.length > 2 ? 520 : 1000) * L.hp);
    this.weakParts = F.parts.map((p) => ({ owner: this, name: D.part, pos: V3(), r: p.r, hp, max: hp, alive: true, node: p.node }));
    this.core = { owner: this, name: '弱点', pos: V3(), r: 9, alive: true, weak: true, main: true, lock: false }; this.parts = [this.core, ...this.weakParts];
    this.hullP = { owner: this, pos: this.ctr, r: 20, alive: true, hull: true }; this.feet = F.feet.map(() => ({ p: V3() })); this.stepN = 0; this.sync();
  }
  get center() { return this.ctr; }
  get exposed() { return this.state === 'down'; }
  gain() {} stagger() {}
  set(s) { this.state = s; this.st = 0; this.i = 0; this.q = {}; }
  hitTest(p, r) {
    if (!this.alive || hyp(p.x - this.pos.x, p.z - this.pos.z) > 130) return null;
    if (this.exposed && p.distanceTo(this.core.pos) < this.core.r + r) return this.core;
    for (const q of this.weakParts) if (q.alive && p.distanceTo(q.pos) < q.r + r) return q;
    for (const [n, s] of this.F.hull) { n.getWorldPosition(_v4); if (p.distanceTo(_v4) < s + r) return this.hullP; }
    return null;
  }
  damage(d, o = {}) {
    if (!this.alive || this.state === 'intro') return 0; let q = o.part || this.hullP; if (!q.alive) q = this.hullP; const admin = o.pierce && d >= 9000; let k = 0.07;
    if (q === this.core) k = this.exposed ? 1.6 : 0.07; else if (q !== this.hullP) { k = 0.15; q.hp -= d; if (q.hp <= 0) this.breakPart(q); }
    const w = admin ? this.hp : d * k; this.hp -= w; if (o.src && o.src.gain) o.src.gain(d * 0.035);
    if (o.src === game.player) { game.dealt += w; hud.damage(q.pos === this.ctr ? _v4.copy(o.src.center).lerp(this.ctr, 0.6) : q.pos, w, q === this.core && this.exposed); }
    if (this.hp <= 0) { this.hp = 0; this.die(); } else if (this.phase === 1 && this.hp < this.maxHp * 0.5) { this.phase = 2; audio.sfx('roar', this.ctr, 1.4); game.onPhase(this); }
    return w;
  }
  breakPart(q) {
    q.alive = false; q.node.visible = false; fx.boom(q.pos, 3); audio.sfx('bigboom', q.pos); game.shake(1); game.hitstop(0.1); const left = this.weakParts.filter((p) => p.alive).length;
    if (left) hud.note(`${this.D.part}を破壊　残り${left}`); else { this.set('down'); hud.note(this.D.down); audio.sfx('crumble', this.ctr, 1.6); }
  }
  die() { this.alive = false; for (const p of this.parts) p.alive = false; this.set('dead'); game.onKill(this, {}); }
  dispose() { this.group.removeFromParent(); for (const g of this.kit.G) g.dispose(); for (const m of Object.values(this.kit.M)) m.dispose(); this.gone = true; }
  update(dt) {
    this.t += dt; this.st += dt; const S = game.stage, P = game.player, F = this.F, R2 = this.phase === 2, T = P && P.alive ? P : null;
    const dx = T ? T.pos.x - this.pos.x : 0, dz = T ? T.pos.z - this.pos.z : 1, d = hyp(dx, dz) || 1, ty = Math.atan2(dx, dz); let mv = 0, want = 0;
    switch (this.state) {
      case 'intro': mv = 1; if (this.st > 5.5) { this.set('walk'); this.cd = 1.5; } break;
      case 'walk': mv = d > F.keep + 20 ? 1 : d < F.keep - 30 ? -0.6 : 0; this.cd -= dt * LEVEL[save.opt.level].atk * (R2 ? 1.35 : 1); if (this.cd <= 0 && T) { const L = ['guns', 'missile', 'beam']; if (d < 75 && F.feet.length) L.push('quake', 'quake'); const n = pick(L.filter((a) => a !== this.lastA)); this.lastA = n; this.set(n); } break;
      case 'guns': {
        if (this.st > 0.8 + this.i * 0.14) { const live = F.guns.filter((g, i) => F.parts.length !== F.guns.length || this.weakParts[i].alive); if (!live.length || this.i >= (R2 ? 28 : 18)) { this.rest(1.5); break; } live[this.i++ % live.length].getWorldPosition(_v2); _v1.copy(T ? T.center : this.ctr); if (T) _v1.addScaledVector(T.vel, clamp(d / 220, 0, 0.6) * (this.i % 3 ? 0.8 : 0)); _v1.sub(_v2).normalize(); _v1.x += randS(0.04); _v1.y += randS(0.025); _v1.normalize(); shots.add({ p: _v2.clone(), d: _v1.clone(), spd: 190, dmg: 28 * this.dmgMul, st: 16, r: 1.8, src: this, c: this.beamC, w: 2.8, len: 18, life: 3 }); fx.add({ x: _v2.x, y: _v2.y, z: _v2.z, life: 0.09, s0: 16, s1: 5, cell: 4, c: this.beamC, k: 2.4 }); audio.sfx('beam', _v2, 0.9); } break;
      }
      case 'missile': if (this.st > 0.9 + this.i * 0.1) { if (this.i >= (R2 ? 24 : 16)) { this.rest(2); break; } F.pods[this.i++ % F.pods.length].getWorldPosition(_v2); shots.missile(this, _v2, T ? T.part : null, 24 * this.dmgMul, { v1: 95, turn: 1.5, splash: 8, life: 5.5, delay: 0.7 }); const o = shots.list[shots.list.length - 1]; o.d = V3(randS(0.6), 1, randS(0.6)).normalize(); o.spd = 80; } break;
      case 'beam': { // 口（または頭）から太い光線。足もとをなぞる
        F.mouth.getWorldPosition(_v2); if (this.q.y === undefined) { this.q.y = ty; this.q.d = clamp(d, 35, 200); this.q.s = pick([-1, 1]); audio.sfx('charge', this.ctr, 2); hud.warn(this); hud.note('大型砲の反応'); }
        const u = (this.st - 1.7) / (R2 ? 1.8 : 2.3), y = this.q.y + this.q.s * lerp(-0.6, 0.6, clamp01(u)); _v1.set(this.pos.x + Math.sin(y) * this.q.d, 0, this.pos.z + Math.cos(y) * this.q.d); _v1.y = S.h(_v1.x, _v1.z);
        if (u < 0) { fx.quad(_v1.x, _v1.y + 0.6, _v1.z, 22, 22, 3, 3, 0.8, 0.4, 0.8, 1, 2); Boss.prototype.glow.call(this, _v2, 1 + u * 0.7, 20); } else if (u < 1) { Boss.prototype.beam.call(this, _v2, _v1.clone(), 7, 52 * this.dmgMul, dt); if (Math.random() < 0.5) { fx.boom(_v1, 0.8, { nochunk: true }); S.blast(_v1, 14, 120); } if (!this.q.f) { this.q.f = 1; audio.sfx('bigbeam', _v2); } } else this.rest(2.2); break;
      }
      case 'quake': if (this.st > 1 && !this.q.h) { this.q.h = 1; const f = this.feet.reduce((a, b) => (T && b.p.distanceTo(T.pos) < a.p.distanceTo(T.pos) ? b : a)); Boss.prototype.ring.call(this, f.p, 1.15); } else if (this.st < 1 && !this.q.w) { this.q.w = 1; audio.sfx('alert'); hud.warn(this); } else if (this.st > 2.4) this.rest(1.2); break;
      case 'down': want = 1; if (Math.random() < 0.3) fx.arc(this.core.pos, _v0.copy(this.core.pos).add(_v1.set(randS(24), randS(16), randS(24))), this.beamC, 2.6, 4); if (this.st > 13) { for (const q of this.weakParts) { q.alive = true; q.node.visible = true; q.max = q.hp = Math.round(q.max * 0.8); } this.rest(1.5); hud.note(`${this.D.part}が直った`); audio.sfx('charge', this.ctr, 1.4); } break;
      case 'dead': want = 1; if (Math.random() < dt * 14) { _v2.copy(this.ctr).add(_v1.set(randS(30), randS(24), randS(34))); fx.boom(_v2, rand(1, 2.6), { nochunk: true }); audio.sfx('boom', _v2, 1); game.shake(0.4); } if (this.st > 4.5) { Boss.prototype.finaleFx.call(this); this.dispose(); return; } break;
    }
    const busy = this.state === 'down' || this.state === 'dead';
    if (!busy) { this.yaw = turnTo(this.yaw, ty, (this.state === 'beam' ? 0.07 : 0.24) * dt * (R2 ? 1.3 : 1)); const sp = F.speed * mv * (R2 ? 1.3 : 1); this.vel.x = damp(this.vel.x, Math.sin(this.yaw) * sp, 2, dt); this.vel.z = damp(this.vel.z, Math.cos(this.yaw) * sp, 2, dt); } else this.vel.set(0, 0, 0);
    this.pos.addScaledVector(this.vel, dt); const R = hyp(this.pos.x, this.pos.z); if (R > S.R - 70) { this.pos.x *= (S.R - 70) / R; this.pos.z *= (S.R - 70) / R; }
    this.mv = damp(this.mv, busy ? 0 : Math.abs(mv), 3, dt); this.walkT += dt * this.mv * (F.step || 1) * 1.5; this.down = damp(this.down, want, want ? 3 : 2, dt); this.open = damp(this.open, want, want ? 2.5 : 5, dt); this.aim = damp(this.aim, this.state === 'guns' ? 1 : 0, 4, dt); this.look = clamp(angDiff(this.yaw, ty), -0.8, 0.8);
    this.sync();
    // 歩くたびに地面が揺れ、足もとの建物は壊れる
    const sn = Math.floor(this.walkT / (PI / (F.step > 2 ? 2 : 1))); if (sn !== this.stepN) { this.stepN = sn; if (this.feet.length && this.mv > 0.4) { const f = this.feet[sn % this.feet.length]; audio.sfx('land', f.p, 1.4); fx.dust(f.p, 2.4); game.shake(clamp(0.8 - camera.position.distanceTo(f.p) / 300, 0, 0.5)); } }
    for (const f of this.feet) for (const o of S.near(f.p.x, f.p.z, 14, []).slice()) if (hyp(o.x - f.p.x, o.z - f.p.z) < 16) S.damageOb(o, 9999);
    // 足の中にめり込まないように押し出す
    if (T && T.state !== 'ult') for (const f of this.feet) { const l = hyp(T.pos.x - f.p.x, T.pos.z - f.p.z); if (l < 9 && T.pos.y - f.p.y < 14) { T.pos.x += ((T.pos.x - f.p.x) / (l || 1)) * (9 - l); T.pos.z += ((T.pos.z - f.p.z) / (l || 1)) * (9 - l); } }
  }
  rest(t) { this.set('walk'); this.cd = t * (this.phase === 2 ? 0.75 : 1); }
  sync() {
    const g = this.group, F = this.F; g.position.set(this.pos.x, game.stage.h(this.pos.x, this.pos.z), this.pos.z); g.rotation.y = this.yaw; F.pose(this); F.core.open(this.open); this.kit.M.g.emissiveIntensity = 2.4 + this.open * 1.5 + Math.sin(this.t * 5) * 0.3; g.updateMatrixWorld(true);
    F.mid.getWorldPosition(this.ctr); F.core.node.getWorldPosition(this.core.pos); for (const q of this.weakParts) q.node.getWorldPosition(q.pos); F.feet.forEach((n, i) => n.getWorldPosition(this.feet[i].p));
    this.core.lock = this.exposed;
  }
}
// ── 戦い ──
function* giantHunt(g) {
  const id = g.mission.giant, D = GIANTS[id];
  yield 1.4; say(g, 'op', '反応が大きすぎます。いままでの敵とは、まるで違います。'); g.ally(1); yield g.wave([['grunt', 2]]); g.heal(0.5); yield 0.8;
  const B = g.giantIn(id); yield 5.8; hud.tip(`${D.part}をすべて壊すと、弱点が出る。弱点が出ている間に撃ちこめ`, 9); g.goalFn = () => (B.exposed ? `弱点を撃て　あと${Math.max(0, Math.ceil(13 - B.st))}秒` : `${D.part}を壊せ　残り${B.weakParts.filter((p) => p.alive).length}`);
  g.bossHelp = () => { g.wave([['grunt', 2], ['flyer', 1]]); }; yield () => !B.alive; g.goalFn = null; for (const e of g.foes()) if (e !== B) e.damage(9999, { pierce: true }); yield 6; g.score += 3000; say(g, 'op', '目標、完全に停止。信じられない……やりました。');
}
// ビームと光の玉は、移動要塞と同じ描き方を使う
for (const k of ['glow', 'beam']) if (!Giant.prototype[k]) Giant.prototype[k] = Boss.prototype[k];
const GIANT_M = [
  { giant: 'goliath', stage: 'dusk', name: '歩く山', brief: '夕暮れの平原に、建物より高い人型の兵器が現れた。両ひざの駆動部を壊して、胸の炉を撃て。' },
  { giant: 'arachne', stage: 'canyon', name: '谷の主', brief: '峡谷に巣を張った六脚の砲台。背中の砲台を4基すべて壊すと、殻が開く。' },
  { giant: 'leviathan', stage: 'aurora', name: '空をふさぐ艦', brief: '極光の空に敵の大型戦艦が降りてきた。4つの推進機を落として、艦底の炉をたたけ。' },
].map((m) => ({ ...m, goal: `${GIANTS[m.giant].name}を倒す`, song: 'battle', extra: true, par: 320, run: giantHunt }));
