'use strict';
/* 練習場。的あて・輪くぐり・模擬戦の3つ。
   お金は動かない。耐久が0になっても落ちずに満タンへもどる。弾と加速と必殺はすぐもどる。 */
{
  const V3 = THREE.Vector3, M = AK.BUILD, clamp = AK.clamp, rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], a1 = new V3(), a2 = new V3(), a3 = new V3(), m4 = new THREE.Matrix4();

  /* ---- 的の形 ---- */
  const board = (b, r, z = 0) => { [[1, 'accent'], [.78, 'light'], [.56, 'accent'], [.34, 'light'], [.14, 'accent']].forEach(([k, c], i) => b.cyl(r * k, r * k, .5 + i * .16, 0, 0, z, c, i < 3 ? 24 : 16)); };
  // 浮く的: 両わきの回転翼で浮いている
  M.T01 = b => { board(b, 3); b.sym(() => { b.box(1.7, .3, .4, 3.5, .5, 0, 'metal', .1); b.duct(5, .6, 0, 1.1, .7); }); b.box(.5, .9, .5, 0, 3.2, 0, 'metal', .15); b.lamp(0, 3.75, 0, .3, .2, .3); };
  // 動く的: まっすぐな小型機
  M.T02 = b => { b.loft([[-5, .2, .2, 0], [-3.4, 1.1, 1, 0], [1, 1.5, 1.4, 0], [4, 1, 1, 0]], 'main', { prof: 'oct' }); b.sym(() => { b.wing([[.6, 0, -1.2, 2.6, .28], [4.6, .1, .6, 1.4, .14]], 'accent'); b.wing([[.3, .3, 2.3, 1.6, .2], [1.7, 2, 3.5, .8, .1]], 'accent'); b.tip(4.6, .1, 1.4); }); b.at(0, .95, -.6, () => { b.cyl(1, 1, .2, 0, 0, 0, 'light', 16); b.cyl(.62, .62, .26, 0, 0, 0, 'accent', 16); b.cyl(.26, .26, .32, 0, 0, 0, 'light', 12); }, Math.PI / 2); b.nozzle(0, 0, 4.1, .5); };
  // 地上の的: 脚のついた板
  M.T03 = b => { b.at(0, 1.2, 0, () => board(b, 3)); b.sym(() => { b.box(.4, 5.4, .4, 2, -1.3, .9, 'metal', .08); b.box(1.6, .35, 3.4, 2, -4, .6, 'sub', .1); }); b.box(4.4, .35, .35, 0, -2.6, .9, 'metal', .08); };
  for (const [id, name, size] of [['T01', '浮く的', 11], ['T02', '動く的', 10], ['T03', '地上の的', 9]]) AK.byId[id] = { id, name, size, pal: 'pale', cls: 'G', pri: 'can', sec: 'msl', secN: 1, k: [1, 1, 1, 1], spd: 0, turn: 1, tur: 0, hp: 100, atk: 1, lv: 1 };

  AK.RMODE = {
    tgt: { name: '的あて', text: '浮く的・動く的・地上の的がいつも出ている。時間の決まりはなく、好きなだけ撃てる。' },
    ring: { name: '輪くぐり', text: '光っている輪を順番に12こくぐる。はずすと3秒たされて、つぎの輪へ進む。' },
    duel: { name: '模擬戦', text: '動いて撃ち返してくる敵と戦う。落としても、すぐにつぎの敵が来る。' },
  };
  AK.RLV = [['弱い', .5, .35], ['ふつう', 1, 1], ['強い', 1.7, 1.5]];
  AK.rangeMission = o => ({ no: 0, name: '練習場', map: o.map, kind: '練習', brief: '', waves: [], range: o });

  const N = 12, LATE = 3;
  AK.Range = class {
    constructor(B) {
      const o = B.m.range; Object.assign(this, { B, o, mode: o.mode, t: 0, shots: 0, bh: 0, hits: 0, downs: 0, late: 0, next: 0, safe: 0, done: false, gap: 0 }); B.unitPay = 0; this.prev = B.P.pos.clone();
      if (this.mode === 'ring') this.course();
    }
    top(x, z) { const w = this.B.world; return Math.max(w.height(x, z), w.floor); }

    /* ---- 輪 ---- */
    course() {
      const B = this.B, P = B.P, s = B.start, path = [[0, 560], [-130, 240], [-360, -30], [-660, -200], [-880, -500], [-760, -830], [-420, -1000], [-20, -900], [270, -650], [440, -330], [720, -90], [780, 260]], up = [150, 110, 170, 120, 210, 140, 100, 190, 120, 160, 230, 130];
      this.R = Math.max(30, P.size * .62 + 16); const c = this.R + 14, pts = path.map(([x, z], i) => { let h = this.top(x, z); const [px, pz] = path[i - 1] || [s.x, s.z], [nx, nz] = path[i + 1] || [x, z]; for (const k of [.17, .33, .5]) h = Math.max(h, this.top(x + (px - x) * k, z + (pz - z) * k), this.top(x + (nx - x) * k, z + (nz - z) * k)); for (let k = 0; k < 24; k++) h = Math.max(h, this.top(x + Math.cos(k * .785) * c * (1 + (k >> 3)) / 3, z + Math.sin(k * .785) * c * (1 + (k >> 3)) / 3)); return new V3(x, h + Math.max(c, up[i]), z); });
      // となりとの高さの差が急なときは、低いほうを上げる
      for (let n = 0; n < 4; n++) for (let i = 0; i < N; i++) for (const j of [i - 1, i + 1]) { const q = pts[j]; if (q) pts[i].y = Math.max(pts[i].y, q.y - Math.hypot(q.x - pts[i].x, q.z - pts[i].z) * .4); }
      s.y = P.pos.y = clamp(s.y, pts[0].y - 90, pts[0].y + 90); P.orient(); this.prev.copy(P.pos);
      this.rings = pts.map((p, i) => { const a = pts[i - 1] || s, b = pts[i + 1] || p, n = new V3().subVectors(b, a).normalize(); return { pos: p, n, q: new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, -1), n), size: this.R * 2, kind: 'ring', hp: 1, max: 1, on: true }; });
      const g = []; for (let i = 0; i < 16; i++) g.push(AK.paintGeo(new THREE.TorusGeometry(this.R, 2.1, 8, 4, Math.PI / 8).rotateZ(i * Math.PI / 8), i % 2 ? '#f4f1ea' : '#d8452f')); this.geo = AK.mergeGeo(g); this.mesh = new THREE.InstancedMesh(this.geo, AK.worldMat(), N); this.mesh.frustumCulled = false;
      this.hotG = new THREE.TorusGeometry(this.R, 3, 8, 48); this.hotM = new THREE.MeshBasicMaterial({ color: '#ffd24a', fog: false }); this.hot = new THREE.Mesh(this.hotG, this.hotM); B.scene.add(this.mesh, this.hot); this.place();
    }
    place() { this.rings.forEach((r, i) => { m4.compose(r.pos, r.q, a1.setScalar(r.on && i !== this.next ? 1 : 0)); this.mesh.setMatrixAt(i, m4); }); this.mesh.instanceMatrix.needsUpdate = true; const r = this.rings[this.next]; this.hot.visible = !!r; if (r) { this.hot.position.copy(r.pos); this.hot.quaternion.copy(r.q); } }
    get goal() { return this.mode === 'ring' && this.B.state === 'play' ? this.rings[this.next] : null; }
    ring() {
      const B = this.B, r = this.rings[this.next]; if (!r) return; const a = a1.subVectors(this.prev, r.pos).dot(r.n), b = a2.subVectors(B.P.pos, r.pos).dot(r.n); if (a === b || a * b > 0) return;
      const d = a3.copy(this.prev).lerp(B.P.pos, a / (a - b)).distanceTo(r.pos), ok = d < this.R; if (!ok && (a > 0 || d > this.R * 7)) return;   // はるか遠くを通っただけなら数えない
      r.on = false; this.next++; if (ok) { B.fx.ring(r.pos, this.R * 2.6, '#ffd24a', .7); B.fx.spark(B.P.pos, 14, 60, '#ffe09a', 2); AK.audio.play('coin'); this.hits++; } else { this.late++; AK.audio.play('no'); B.o.ui.feed(`はずれ +${LATE}秒`, 0, 'bad'); }
      this.place(); if (this.next >= N) { this.done = true; B.win(); }
    }
    get time() { return this.t + this.late * LATE; }

    /* ---- 的と敵 ---- */
    put(id) {
      const B = this.B, P = B.P, base = Math.atan2(-P.dir.x, -P.dir.z), pos = new V3(), ground = id === 'T03'; let ok = false;
      for (let k = 0; k < 50 && !ok; k++) {
        const a = base + rand(-1, 1) * (k < 25 ? 1.1 : 3.1), d = rand(330, 900); pos.set(P.pos.x - Math.sin(a) * d, 0, P.pos.z - Math.cos(a) * d); if (Math.hypot(pos.x, pos.z) > AK.MAPR * .85) continue;
        if (ground) { const h = B.world.groundH(pos.x, pos.z), sl = Math.abs(B.world.groundH(pos.x + 14, pos.z) - h) + Math.abs(B.world.groundH(pos.x, pos.z + 14) - h); if (sl > 10 || h < B.world.floor + 5 || B.world.height(pos.x, pos.z) > h + 4) continue; pos.y = h; } else pos.y = Math.max(this.top(pos.x, pos.z) + 50, clamp(P.pos.y + rand(-90, 90), 90, 620));
        ok = B.E.every(e => e.pos.distanceTo(pos) > 110);
      }
      if (!ok) { if (ground) return this.put('T01'); pos.set(P.pos.x - Math.sin(base) * 600, 0, P.pos.z - Math.cos(base) * 600); if (Math.hypot(pos.x, pos.z) > AK.MAPR * .85) pos.multiplyScalar(.5); pos.y = this.top(pos.x, pos.z) + 120; }
      const u = new AK.Unit(B, { id, team: 1, kind: 'tgt', pal: 'range', scale: id === 'T02' ? 1.1 : 1.4, pos, yaw: id === 'T02' ? Math.random() * 6.283 : Math.atan2(-(P.pos.x - pos.x), -(P.pos.z - pos.z)), hp: P.atk * { T01: 34, T02: 46, T03: 60 }[id], atk: 0, spd: id === 'T02' ? 48 : 0, turn: .5 });
      if (ground) u.pos.y += u.h.y * .9; u.y0 = u.pos.y; u.bend = rand(.25, .6) * (Math.random() < .5 ? -1 : 1); u.vel.set(0, 0, 0); B.E.push(u); B.fx.ring(u.pos, u.size * 1.6, '#ffffff', .5); return u;
    }
    /* 的の動き(戦闘の側から毎フレームよばれる) */
    target(u, dt) {
      const B = this.B, P = B.P, id = u.spec.id, far = u.pos.distanceTo(P.pos);
      if (id === 'T02') { u.ix = u.bend; u.iy = 0; u.pitch = AK.damp(u.pitch, clamp((Math.max(u.y0, this.top(u.pos.x + u.dir.x * 90, u.pos.z + u.dir.z * 90) + 45) - u.pos.y) * .01, -.3, .5), 3, dt); u.fly(dt); }
      else { const y = Math.atan2(-(P.pos.x - u.pos.x), -(P.pos.z - u.pos.z)), d = Math.atan2(Math.sin(y - u.yaw), Math.cos(y - u.yaw)); u.yaw += clamp(d, -dt, dt); if (id === 'T01') u.pos.y = u.y0 + Math.sin(B.time * 1.1 + u.seed) * 5; u.orient(); }
      if (far > 1500) { B.E = B.E.filter(e => e !== u); if (B.tgt === u) { B.tgt = null; B.lock = 0; } u.remove(); }   // 遠くへ離れたら、近くに出し直す
    }
    fill(dt) {
      const B = this.B; this.gap -= dt; if (this.gap > 0) return;
      if (this.mode === 'tgt') { const has = id => B.E.reduce((s, e) => s + (e.want === id), 0); for (const [id, n] of [['T01', 5], ['T02', 3], ['T03', 3]]) if (has(id) < n) { const u = this.put(id); u.want = id; this.gap = this.t < 1 ? 0 : .5; return; } }
      else if (this.mode === 'duel' && B.E.length < this.o.n) { const n = B.n, [, h, a] = AK.RLV[this.o.lv], pool = n < 5 ? ['M01', 'M04', 'M11', 'M02', 'M26', 'M08', 'M19'] : n < 12 ? ['M28', 'M30', 'D13', 'D16', 'D17', 'D19'] : ['D16', 'D18', 'D19', 'D21', 'D14', 'D20', 'D22']; B.spawn(pick(pool), '', B.E.length, this.o.n, B.lv * h, B.ea * a); this.gap = this.t < 1 ? 0 : 1.4; }
    }

    /* 耐久が0になるとき: 落ちずに、満タンにもどして続ける */
    save() { const B = this.B; B.P.hp = B.P.max; this.downs++; this.safe = 2.5; B.fx.ring(B.P.pos, B.P.size * 4, '#62eaf8', .8); AK.audio.play('spc'); B.o.ui.say(`撃墜判定 ${this.downs}回`, 'warn'); B.o.ui.hint('耐久を満タンにもどした。そのまま続けられる'); }
    update(dt) {
      const B = this.B; if (B.state !== 'play') return; this.t += dt; this.safe -= dt; if (this.mode === 'ring') { this.ring(); this.hot.scale.setScalar(1 + Math.sin(B.time * 6) * .025); } else this.fill(dt); this.prev.copy(B.P.pos);
    }
    get rate() { return this.shots ? Math.min(100, Math.round(this.bh / this.shots * 100)) : 0; }
    label() { return this.mode === 'ring' ? `輪 <b>${Math.min(this.next + 1, N)}</b> / ${N}　<b>${this.time.toFixed(1)}</b>秒` : `${this.mode === 'tgt' ? '当てた的' : '撃破'} <b>${this.B.kills}</b>　命中率 <b>${this.shots ? this.rate + '%' : '--'}</b>`; }
    report() { return { mode: this.mode, done: this.done, time: Math.round(this.time * 10) / 10, late: this.late, rings: this.hits, kills: this.B.kills, rate: this.shots ? this.rate + '%' : '--', best: this.B.best, downs: this.downs, took: this.t }; }
    dispose() { if (this.mesh) { this.mesh.dispose(); this.geo.dispose(); this.hotG.dispose(); this.hotM.dispose(); } }
  };
}
