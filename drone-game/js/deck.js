'use strict';
/* 空母の甲板と艦載機。
   艦載機は体当たりをしない。甲板で待つ → 走って艦首から飛び立つ → 上空を20秒飛んで戦う → もどって着艦 → 置き場所へ。
   甲板の上の動きは、どれも「空母から見た位置」で決めるので、空母が曲がっていても必ず甲板にもどれる */
{
  const V3 = THREE.Vector3, Q4 = THREE.Quaternion, { clamp, rand } = AK, E = new THREE.Euler(0, 0, 0, 'YXZ'), q = new Q4(), a = new V3(), b = new V3(), c = new V3();
  const AIR = AK.AIRTIME = 20, GROUP = 6, HOT = AK.JETK, turn = (x, y) => Math.atan2(Math.sin(x - y), Math.cos(x - y)), face = (j, y, k, dt) => { const d = turn(y, j.yaw) * Math.min(1, dt * k); j.yaw += clamp(d, -4.2 * dt, 4.2 * dt); };   // 甲板の上では、ゆっくり向きを変える
  const strip = z => -5.9 + (z - 20) * -.045;   // 左舷の着艦帯の真ん中
  AK.Deck = class {
    constructor(B) {
      const P = this.C = B.P, sh = P.sh; this.B = B; this.k = sh.k; this.cy = sh.cy; this.cz = sh.cz; this.m = sh.k * P.scale; this.gate = 0; this.wave = 0; this.J = [];
      AK.SPOTS.forEach((s, i) => {
        const u = new AK.Unit(B, { id: 'X02', team: 0, pos: P.pos.clone(), hp: 1, atk: P.atk * .3, spd: Math.max(150, P.baseSpd * 1.9), turn: 1.55 }); u.full = u.scale; u.slotNo = i; u.ud.line.uniforms.uW.value = .9;
        const j = { u, st: 'park', x: s[0], z: s[1], t: 0, yaw: 0, ready: true, sw: 1, lp: new V3(s[0], 0, s[1]) }; u.ground = true; this.J.push(j); this.size(j, HOT); this.place(j, j.lp, 0, 0, 0);
      });
      this.rest = this.J[0].u.sh.dim[1] / 2 * this.J[0].u.full * HOT / this.m + .06; for (const j of this.J) j.lp.y = this.rest;
    }
    size(j, f) { const u = j.u; j.f = f; u.scale = u.full * f; u.g.scale.setScalar(u.scale); }
    /* 空母から見た位置 ⇔ 世界の位置 */
    world(l, out) { return this.C.at(out.set(l.x * this.k, (l.y - this.cy) * this.k, (l.z - this.cz) * this.k), out); }
    local(w, out) { const P = this.C; out.copy(w).sub(P.pos).applyQuaternion(q.copy(P.q).invert()).divideScalar(P.scale * this.k); out.y += this.cy; out.z += this.cz; return out; }
    place(j, l, yaw, pitch, roll) { const u = j.u; j.lp.copy(l); this.world(l, c); u.pos.copy(c); E.set(pitch, yaw, roll); u.q.copy(this.C.q).multiply(q.setFromEuler(E)); u.dir.set(0, 0, -1).applyQuaternion(u.q); u.vel.copy(this.C.vel); }
    go(j, st, pts, dur) { j.st = st; j.t = 0; j.dur = dur; j.path = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2])), false, 'centripetal'); j.len = j.path.getLength(); }
    get ready() { return this.J.filter(j => j.st === 'park' && j.ready).length; }
    get left() { let n = 0; for (const j of this.J) if (j.st === 'fly') n = Math.max(n, AIR - j.t); return n; }
    get out() { return this.J.filter(j => j.st !== 'park').length; }

    /* 発艦: 前の置き場所から順に、左右のカタパルトへ走る */
    launch() {
      const L = this.J.filter(j => j.st === 'park' && j.ready).slice(0, GROUP); if (L.length < GROUP) return false; this.wave++; const r = this.rest;
      L.forEach((j, i) => { j.ready = false; j.grp = this.wave; this.B.later(i * .45, () => { const s = j.x > 3 ? 1 : -1, c = s * 1.55, mid = j.z > 12 ? [[-5.3, r, 13.4], [-5.1, r, 2], [-3.5, r, -4.8]] : s > 0 ? [[5.5, r, -4], [3.2, r, -6.3]] : [[-6.3, r, -1], [-3.7, r, -5]]; this.go(j, 'taxi', [[j.x, r, j.z], ...mid, [c, r, -8.6]], 0); j.dur = .35 + j.len / 20; j.cat = c; }); });
      this.B.o.ui.feed(`艦載機 ${L.length}機 発艦`, 0, 'good'); AK.audio.play('pod'); return true;
    }
    land(j) {
      const u = j.u, l = this.local(u.pos, new V3()), r = this.rest, end = j.z > 12 ? 12.6 : 3.4, pts = [[l.x, l.y, l.z]]; j.end = end;
      if (l.z < 44) pts.push([(l.x < 0 ? -1 : 1) * Math.max(26, Math.abs(l.x)), Math.max(l.y, 13), Math.max(l.z, 12) + 14]); if (l.z < 70) pts.push([strip(20) - .8, 9.5, 52]);
      pts.push([strip(20) - .3, 3.2, 32], [strip(19), r, 19], [strip(13), r, 13]); if (end < 12) pts.push([strip(end), r, end]);
      this.go(j, 'land', pts, 0); j.dur = clamp(j.len / 27, 1.6, 5.5); j.f0 = j.f; j.hook = 0;
      E.setFromQuaternion(q.copy(this.C.q).invert().multiply(u.q)); j.yaw = E.y; j.pitch = E.x; j.roll = E.z;
    }
    update(dt) {
      const B = this.B, P = this.C, intro = B.state === 'intro'; this.gate -= dt;
      for (const j of this.J) {
        const u = j.u; j.t += dt; u.ground = false; u.boostK = 0; let sw = 1;
        if (j.st === 'park') { u.ground = true; face(j, 0, 5, dt); this.place(j, j.lp, j.yaw, 0, 0); if (!j.ready && j.t > 1.2) j.ready = true; }
        else if (j.st === 'taxi' || j.st === 'in') {
          const k = clamp(j.t / j.dur, 0, 1), e = k * k * (3 - 2 * k); j.path.getPointAt(e, a); j.path.getTangentAt(clamp(e, .01, .99), b); let y = Math.atan2(-b.x, -b.z); if (k > .7) y = 0; face(j, y, 9, dt); u.ground = k < .05 || j.st === 'in'; u.boostK = -.4; this.place(j, b.copy(a), j.yaw, 0, 0);
          if (j.st === 'taxi') { sw = 1 - e; if (k >= 1) { this.go(j, 'cat', [[j.cat, this.rest, -8.6], [j.cat, this.rest, -15], [j.cat * 1.02, this.rest + .25, -23.5]], .8); AK.audio.play('msl'); B.fx.smoke(u.pos, 5, .5, .9); } } else if (k >= 1) { j.st = 'park'; j.t = 0; if (!this.J.some(o => o.grp === j.grp && o.st !== 'park')) { B.o.ui.feed('艦載機 全機もどった', 0, 'good'); AK.audio.play('up'); } }
        } else if (j.st === 'cat') {
          const k = clamp(j.t / j.dur, 0, 1), e = k * k; j.path.getPointAt(e, a); face(j, 0, 12, dt); u.boostK = 1; sw = 0; this.place(j, b.copy(a), j.yaw, k > .8 ? (k - .8) * .9 : 0, 0);
          if (k >= 1) { j.st = 'fly'; j.t = 0; j.ms = 2; u.yaw = Math.atan2(-u.dir.x, -u.dir.z); u.pitch = Math.asin(clamp(u.dir.y, -1, 1)) + .1; u.roll = 0; u.rx = u.ry = 0; u.spd = P.spd + 75; u.mode = 'att'; u.tgt = null; u.way = null; u.cd = rand(.6, 1.2); j.side = j.cat > 0 ? 1 : -1; }
        } else if (j.st === 'fly') { sw = this.fly(j, dt); if (j.t >= AIR) { j.st = 'back'; j.t = 0; } }
        else if (j.st === 'back') {
          // 空母の後ろへまわりこむ。通りすぎないよう、まず横に出る
          const l = this.local(u.pos, a); if (l.z < 30 && Math.abs(l.x) < 24 && Math.abs(l.y) < 20) b.set((l.x < 0 ? -1 : 1) * 40, Math.max(l.y, 14), l.z + 30); else if (l.z < 36) b.set((l.x < 0 ? -1 : 1) * Math.max(30, Math.min(Math.abs(l.x), 60)), 16, 62); else b.set(-7, 13, 66); const t = this.world(b.clone(), b), d = t.distanceTo(u.pos); u.steer(t, 3.2); u.spd = AK.damp(u.spd, clamp(P.spd + 50 + d * .6, 170, 430), 3, dt); u.turn = 2.6; u.boostK = .6; B.ground(u); u.fly(dt); u.turn = 1.55; sw = .8;
          if (this.gate <= 0 && ((l.z > 40 && l.z < 130 && Math.abs(l.x) < 46 && l.y > 1 && l.y < 50) || j.t > 9)) { this.gate = .55; this.land(j); }
        } else if (j.st === 'land') {
          const k = clamp(j.t / j.dur, 0, 1), e = 1 - Math.pow(1 - k, 1.75); j.path.getPointAt(e, a); j.path.getTangentAt(clamp(e, 0, .995), b); const s = Math.min(1, dt * (3 + k * 9)), down = a.y <= this.rest + .25; if (a.z < 22) a.y = Math.max(a.y, this.rest); j.yaw += turn(Math.atan2(-b.x, -b.z), j.yaw) * s; j.pitch += ((down ? 0 : Math.asin(clamp(b.y, -1, 1)) * .5 + .1) - j.pitch) * s; j.roll += turn(0, j.roll) * s; this.size(j, AK.lerp(j.f0, HOT, clamp(e * 1.25, 0, 1))); sw = 0; u.boostK = down ? -.5 : .1; this.place(j, b.copy(a), j.yaw, j.pitch, j.roll);
          if (down && !j.hook) { j.hook = 1; AK.audio.play('tap'); B.fx.smoke(this.world(b.set(a.x, 0, a.z + 1), b), 4, .6, .95); B.fx.spark(b, 5, 14, '#ffd27a', 1.2); }
          if (k >= 1) { const r = this.rest, ps = j.z > 12 ? [[-4.7, r, 14.4]] : j.x < 0 ? [[-6.2, r, j.z + .6]] : [[-4.6, r, -2.4], [-2.6, r, -7.2], [2.4, r, -7.6], [5.3, r, -4.6]]; this.go(j, 'in', [[a.x, a.y, a.z], ...ps, [j.x, r, j.z]], 0); j.dur = .6 + j.len / 14; }
        }
        if (j.st === 'fly' || j.st === 'back') { if (j.f < 1) this.size(j, Math.min(1, j.f + dt * .42)); } else if (j.st !== 'land' && j.f !== HOT) this.size(j, HOT);
        j.sw += (sw - j.sw) * Math.min(1, dt * 2.6); AK.sweep(u.ud.spins, j.sw);
        u.g.visible = P.alive ? true : j.st === 'fly' || j.st === 'back'; u.ud.set('uReveal', intro && B.it < 1.5 ? -99 : 99);
      }
    }
    /* 上空での20秒: 敵がいれば撃って戦い、近づきすぎる前に離れる。いなければ空母の上を回る */
    fly(j, dt) {
      const B = this.B, P = B.P, u = j.u, i = u.slotNo;
      if (j.t < .7) { u.ix = j.side * .25; u.iy = -.22; u.spd += 70 * dt; u.boostK = 1; u.fly(dt); return 0; }
      const L = B.state === 'play' && P.alive ? B.E.filter(e => e.alive && !e.hide && e.pos.distanceTo(P.pos) < 1500) : [];
      if (L.length) {
        if (!u.tgt || !u.tgt.alive || !u.tgt.team || u.tgt.hide || j.tt < 0) { L.sort((x, y) => x.pos.distanceToSquared(u.pos) - y.pos.distanceToSquared(u.pos)); u.tgt = L[i % Math.min(L.length, 4)]; j.tt = rand(4, 7); } j.tt -= dt; u.tt = 9; B.airAI(u, dt);
        const d = u.pos.distanceTo(u.tgt.pos); if (j.ms && j.t > 1.6 + (2 - j.ms) * 6 && d < 950 && d > 120 && a.subVectors(u.tgt.pos, u.pos).angleTo(u.dir) < .8) { j.ms--; B.missile(u.pos, a.copy(u.dir).add(b.set(0, -.12, 0)), { tgt: u.tgt, dmg: P.atk * 2.4 * B.st.sec, team: 0, src: u, spd: u.spd + 70, turn: 3.2 }); }
        u.boostK = .25; return .3 + clamp((u.spd - 150) / 200, 0, .3);
      }
      u.tgt = null; if (B.cap && B.cap.on) { const n = i % 6, r = 1 + (n >> 1); a.set((n % 2 ? 1 : -1) * r * 27, -3 - r * 2, 20 + r * 20).applyQuaternion(P.q).add(P.pos); const d = a.distanceTo(u.pos); a.addScaledVector(P.dir, 80); u.steer(a, 2.8); u.spd = AK.damp(u.spd, clamp(P.spd + (d - 12) * .9, 90, 430), 3, dt); u.boostK = P.boostK; B.ground(u); u.fly(dt); return .3 + P.boostK * .6; }   // 隊長機のうしろにならぶ
      const w = B.time * .55 + i * Math.PI * 2 / 6, R = 150 + (i % 3) * 26; a.copy(P.pos).addScaledVector(P.vel, .6).add(b.set(Math.cos(w) * R, 78 + (i % 4) * 16, Math.sin(w) * R)); const d = a.distanceTo(u.pos); u.steer(a, 2.6); u.spd = AK.damp(u.spd, clamp(P.spd + d * .7, 110, 320), 2.5, dt); B.ground(u); u.fly(dt); return .35;
    }
    draw(dt, cam) { for (const j of this.J) if (j.u.g.visible) j.u.draw(dt, cam); }
    dispose() { for (const j of this.J) j.u.remove(); }
  };
}
