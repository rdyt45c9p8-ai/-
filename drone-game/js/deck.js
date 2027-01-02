'use strict';
/* 空母の甲板と艦載機。
   艦載機は体当たりをしない。甲板で待つ → 走って艦首から飛び立つ → 上空を20秒飛んで戦う → もどって着艦 → 置き場所へ。
   甲板の上の動きは、どれも「空母から見た位置」で決めるので、空母が曲がっていても必ず甲板にもどれる */
{
  const V3 = THREE.Vector3, Q4 = THREE.Quaternion, { clamp, rand } = AK, E = new THREE.Euler(0, 0, 0, 'YXZ'), q = new Q4(), q2 = new Q4(), a = new V3(), b = new V3(), c = new V3();
  const AIR = AK.AIRTIME = 20, BERTH = [8, 10, 4, 6, 0, 2, 1, 5, 11, 9, 7, 3], FINAL = 27, GAP = .75, AFT = 2.1, ROLL = 11, TAXI = 1.5, IP = 60, TD = 19, HOT = AK.JETK, turn = (x, y) => Math.atan2(Math.sin(x - y), Math.cos(x - y)), face = (j, y, k, dt) => { const d = turn(y, j.yaw) * Math.min(1, dt * k); j.yaw += clamp(d, -4.2 * dt, 4.2 * dt); };   // 甲板の上では、ゆっくり向きを変える
  const strip = z => -5.9 + (z - 20) * -.045;   // 左舷の着艦帯の真ん中
  AK.Deck = class {
    constructor(B) {
      const P = this.C = B.P, sh = P.sh; this.B = B; this.k = sh.k; this.cy = sh.cy; this.cz = sh.cz; this.m = sh.k * P.scale; this.clock = 0; this.td = 0; this.sq = P.q.clone(); this.J = [];
      AK.SPOTS.forEach((s, i) => {
        const u = new AK.Unit(B, { id: 'X02', team: 0, pos: P.pos.clone(), hp: 1, atk: P.atk * .3, spd: Math.max(150, P.baseSpd * 1.9), turn: 1.55 }); u.full = u.scale; u.slotNo = i; u.ud.line.uniforms.uW.value = .9;
        const j = { u, slot: i, st: 'park', x: s[0], z: s[1], t: 0, yaw: 0, ready: true, sw: 1, lp: new V3(s[0], 0, s[1]) }; u.ground = true; this.J.push(j); this.size(j, HOT); this.place(j, j.lp, 0, 0, 0);
      });
      this.rest = this.J[0].u.sh.dim[1] / 2 * this.J[0].u.full * HOT / this.m + .06; for (const j of this.J) j.lp.y = this.rest;
    }
    size(j, f) { const u = j.u; j.f = f; u.scale = u.full * f; u.g.scale.setScalar(u.scale); }
    /* 空母から見た位置 ⇔ 世界の位置 */
    world(l, out) { return this.C.at(out.set(l.x * this.k, (l.y - this.cy) * this.k, (l.z - this.cz) * this.k), out); }
    /* 着艦の線: 空母が急に傾いても、遠い所ほどゆっくりついていく。甲板のそばでは空母とぴったり同じ */
    glide(l, out) { const P = this.C, k = clamp((l.z - TD - 4) / 50, 0, 1); q2.copy(P.q).slerp(this.sq, k * k * (3 - 2 * k)); return out.set(l.x * this.k, (l.y - this.cy) * this.k, (l.z - this.cz) * this.k).multiplyScalar(P.scale).applyQuaternion(q2).add(P.pos); }
    local(w, out) { const P = this.C; out.copy(w).sub(P.pos).applyQuaternion(q.copy(P.q).invert()).divideScalar(P.scale * this.k); out.y += this.cy; out.z += this.cz; return out; }
    place(j, l, yaw, pitch, roll) { const u = j.u; j.lp.copy(l); this.world(l, c); u.pos.copy(c); E.set(pitch, yaw, roll); u.q.copy(this.C.q).multiply(q.setFromEuler(E)); u.dir.set(0, 0, -1).applyQuaternion(u.q); u.vel.copy(this.C.vel); }
    go(j, st, pts, dur) { j.st = st; j.t = 0; j.dur = dur; j.path = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2])), false, 'centripetal'); j.len = j.path.getLength(); }
    get full() { return this.J.every(j => j.st === 'park' && j.ready && !j.wait); }   // 全機が甲板にそろっている
    get left() { let n = 0; for (const j of this.J) if (j.st === 'fly') n = Math.max(n, AIR - j.t); return n; }
    get out() { return this.J.filter(j => j.st !== 'park').length; }

    /* 発艦: 12機が一度に出る。右舷の機体は右のカタパルト、左舷は左のカタパルト、艦尾は左の滑走路から、間をあけずに続けて飛び立つ */
    launch() {
      if (!this.full) return false; const r = this.rest, lane = [[], [], []];
      for (const j of this.J) { const n = j.x > 3 ? 0 : j.x < -3 ? 1 : 2; j.lane = n; j.cat = [1.55, -1.55, strip(13)][n]; j.way = [[j.x, r, j.z], ...(n === 0 ? [[5.5, r, -4], [3.2, r, -6.3], [1.55, r, -8.6]] : n === 1 ? [[-6.3, r, -1], [-3.7, r, -5], [-1.55, r, -8.6]] : [[-4.5, r, j.z - .9], [strip(13), r, 13]])]; j.run = .35 + new THREE.CatmullRomCurve3(j.way.map(p => new V3(...p)), false, 'centripetal').getLength() / 20; lane[n].push(j); }
      for (const L of lane) { let t = .9; L.sort((x, y) => x.run - y.run); for (const j of L) { t = Math.max(t, j.run); j.wait = true; this.B.later(t - j.run, () => { j.wait = j.ready = false; this.go(j, 'taxi', j.way, j.run); }); t += .5; } }
      this.B.o.ui.feed(`艦載機 全${this.J.length}機 発艦`, 0, 'good'); AK.audio.play('pod'); this.B.later(.9, () => AK.audio.play('big')); return true;
    }
    /* 着艦する機体に、奥の置き場所から順にわたす。先にもどった機体が道をふさがない */
    berth(j) { const used = this.J.filter(o => o !== j && (o.st === 'land' || o.st === 'in' || o.st === 'park')).map(o => o.slot), n = BERTH.find(i => !used.includes(i)); j.slot = n; [j.x, j.z] = AK.SPOTS[n]; return n; }
    /* 着艦の道すじ。はじめは空の上をまっすぐ飛んでいた続きで、dA 秒かけて「空母の後ろからまっすぐ降りる線」へ
       なめらかに乗りうつる。線に乗ったら、接地(TD) → 甲板でブレーキ。空母が曲がっても、振り回されない */
    land(j, dA) {
      const u = j.u, r = this.rest, end = j.z > 12 ? 12.6 : j.x < 0 ? j.z + 1.3 : 3.4, tF = (IP - TD) / FINAL, h = 8.5, d = TD - end; j.vr = j.z > 12 ? 0 : j.x < 0 ? 7 : ROLL; const tD = 2 * d / (FINAL + j.vr); j.st = 'land'; j.t = 0; j.hook = 0; j.f0 = j.f;
      j.p0 = u.pos.clone(); j.v0 = u.vel.clone(); j.wp = null; j.wv = u.vel.clone(); j.tA = dA; j.tT = dA + tF; j.dur = j.tT + tD;
      j.at = (t, o) => {
        if (t < j.tT) { const x = (j.tT - t) * FINAL, L = IP - TD, y = x < L ? h * Math.pow(x / L, 1.5) : h + h * 1.5 / L * 45 * (1 - Math.exp((L - x) / 45)); return o.set(strip(TD + Math.min(x, L + 30)), r + y, TD + x); }
        const x = Math.min(t - j.tT, tD), z = TD - FINAL * x + (FINAL - j.vr) / tD / 2 * x * x; return o.set(strip(z), r, z);
      };
      E.setFromQuaternion(q.copy(this.C.q).invert().multiply(u.q)); j.yaw = E.y; j.pitch = E.x; j.roll = E.z;
    }
    /* もどる途中: 空母の後ろの、自分の待ち場所へ。順番が来たら着艦に入る */
    back(j, dt) {
      const B = this.B, P = this.C, u = j.u, i = u.slotNo, l = this.local(u.pos, new V3());
      b.set([-34, 12, 30][i % 3], 15 + (i % 4) * 6, IP + 34 + (i / 3 | 0) * 20); const behind = l.z > 40;
      if (!behind && Math.abs(l.x) < 34 && Math.abs(l.y) < 30) b.set((l.x < 0 ? -1 : 1) * 55, Math.max(l.y, 18), l.z + 40); else if (!behind) b.set((l.x < 0 ? -1 : 1) * Math.max(40, Math.min(Math.abs(l.x), 70)), 20, IP + 30);
      const w = this.world(b.clone(), b), d = w.distanceTo(u.pos), nose = u.dir.dot(P.dir);
      if (behind && d < 260 && nose > .2) { const e = a.subVectors(w, u.pos).dot(P.dir); w.addScaledVector(P.dir, 110); u.spd = AK.damp(u.spd, clamp(P.spd + e * .8, 62, 400), 3, dt); } else u.spd = AK.damp(u.spd, clamp(P.spd + 60 + d * .5, 170, 400), 2.5, dt);
      u.steer(w, 2.8); u.turn = 2.2; u.boostK = .5; B.ground(u); u.fly(dt); u.turn = 1.55;
      for (const o of this.J) if (o !== j && !o.u.ground) { const g = c.subVectors(u.pos, o.u.pos).length(), m = u.size * 2.2; if (g < m) u.pos.addScaledVector(g > .1 ? c.divideScalar(g) : c.set(0, 1, 0), (1 - g / m) * 45 * dt); }   // ぶつかりそうなら離れる
      // 後ろにいて、空母と同じ方を向いていれば着艦できる
      const late = j.t > 13, p = a.set(strip(IP), this.rest + 8.5, IP), D = l.distanceTo(p); if (!(l.z > IP + 6 && Math.abs(l.x) < (late ? 120 : 60) && l.y > -14 && l.y < 80 && nose > (late ? .3 : .75) && D < (late ? 260 : 130)) && j.t < 20) return;
      const cl = Math.max(FINAL * .8, (u.vel.dot(P.dir) - P.spd) / this.m), dA = clamp((l.z - IP) / ((cl + FINAL) / 2), 1.6, 6), t = this.clock + dA + (IP - TD) / FINAL; if (t < this.td) return; this.berth(j); this.td = t + (j.z > 12 ? AFT : GAP);   // 艦尾の置き場所は下がるのに時間がかかるので、次の機体との間をあける
      this.land(j, dA);
    }
    update(dt) {
      const B = this.B, P = this.C, intro = B.state === 'intro'; this.clock += dt; this.sq.slerp(P.q, 1 - Math.exp(-dt * 2));
      for (const j of this.J) {
        const u = j.u; j.t += dt; u.ground = false; u.boostK = 0; let sw = 1;
        if (j.st === 'park') { u.ground = true; face(j, 0, 5, dt); this.place(j, j.lp, j.yaw, 0, 0); if (!j.ready && j.t > 1.2) j.ready = true; }
        else if (j.st === 'taxi' || j.st === 'in') {
          const k = clamp(j.t / j.dur, 0, 1), e = j.st === 'in' && j.vr ? 1 - Math.pow(1 - k, TAXI) : k * k * (3 - 2 * k); j.path.getPointAt(e, a); j.path.getTangentAt(clamp(e, .01, .99), b); let y = Math.atan2(-b.x, -b.z); if (k > .7) y = 0; else if (j.st === 'in' && !j.vr) y = clamp(Math.atan2(b.x, Math.max(b.z, .01)), -.6, .6);   // 艦尾の置き場所へは、機首を前に向けたままうしろ向きに下がる
          face(j, y, 9, dt); u.ground = k < .05 || j.st === 'in'; u.boostK = -.4; this.place(j, b.copy(a), j.yaw, 0, 0);
          if (j.st === 'taxi') { sw = 1 - e; if (k >= 1) { const r = this.rest; if (j.lane === 2) this.go(j, 'cat', [[j.cat, r, 13], [strip(4), r, 4], [strip(-2), r + .15, -2], [strip(-9) - .5, r + 1.3, -9]], .95); else this.go(j, 'cat', [[j.cat, r, -8.6], [j.cat, r, -15], [j.cat * 1.02, r + .25, -23.5]], .8); AK.audio.play('msl'); B.fx.smoke(u.pos, 5, .5, .9); } } else if (k >= 1) { j.st = 'park'; j.t = 0; if (this.J.every(o => o.st === 'park')) { B.o.ui.feed('艦載機 全機もどった', 0, 'good'); AK.audio.play('up'); } }
        } else if (j.st === 'cat') {
          const k = clamp(j.t / j.dur, 0, 1), e = k * k; j.path.getPointAt(e, a); face(j, 0, 12, dt); u.boostK = 1; sw = 0; this.place(j, b.copy(a), j.yaw, k > .8 ? (k - .8) * .9 : 0, 0);
          if (k >= 1) { j.st = 'fly'; j.t = 0; j.ms = 2; u.yaw = Math.atan2(-u.dir.x, -u.dir.z); u.pitch = Math.asin(clamp(u.dir.y, -1, 1)) + .1; u.roll = 0; u.rx = u.ry = 0; u.spd = P.spd + 75; u.mode = 'att'; u.tgt = null; u.way = null; u.cd = rand(.6, 1.2); j.side = j.lane ? -1 : 1; }
        } else if (j.st === 'fly') { sw = this.fly(j, dt); if (j.t >= AIR) { j.st = 'back'; j.t = 0; } }
        else if (j.st === 'back') {
          this.back(j, dt); sw = .5;
        } else if (j.st === 'land') {
          const t = Math.min(j.t, j.dur), down = t >= j.tT, k = clamp(t / j.tA, 0, 1), w = k * k * k * (k * (k * 6 - 15) + 10), near = clamp((t - j.tA) / (j.tT - j.tA), 0, 1); j.at(t, a);
          if (w < 1) { b.copy(j.p0).addScaledVector(j.v0, t).lerp(this.glide(a, c), w); } else this.glide(a, b); this.local(b, a);
          if (j.wp && dt > 0) j.wv.lerp(c.subVectors(b, j.wp).divideScalar(dt), Math.min(1, dt * 12)); j.wp = (j.wp || new V3()).copy(b); b.copy(j.wv).applyQuaternion(q.copy(P.q).invert());   // 機首は、空から見て本当に進んでいる方へ
          const y = down ? 0 : Math.atan2(-b.x, -b.z), pt = down ? 0 : Math.atan2(b.y, Math.hypot(b.x, b.z)) + .1 * near, s = Math.min(1, dt * 9), dy = clamp(turn(y, j.yaw) * s, -2 * dt, 2 * dt);
          j.yaw += dy; j.pitch += clamp((pt - j.pitch) * s, -1.6 * dt, 1.6 * dt); j.roll += clamp(turn(down ? 0 : clamp(dy / Math.max(dt, .001) * .9, -.9, .9) * (1 - near), j.roll) * Math.min(1, dt * 4), -2.4 * dt, 2.4 * dt);
          this.size(j, AK.lerp(j.f0, HOT, clamp(t / j.tT, 0, 1))); sw = down ? 1 : 0; u.boostK = down ? -.5 : .15; this.place(j, b.copy(a), j.yaw, j.pitch, j.roll);
          if (down && !j.hook) { j.hook = 1; AK.audio.play('tap'); B.fx.smoke(this.world(b.set(a.x, 0, a.z + 1), b), 4, .6, .95); B.fx.spark(b, 5, 14, '#ffd27a', 1.2); }
          if (j.t >= j.dur) { const r = this.rest, ps = j.z > 12 ? [[-4.7, r, 14.4]] : j.x < 0 ? [[-6.2, r, j.z + .6]] : [[-4.6, r, -2.4], [-2.6, r, -7.2], [2.4, r, -7.6], [5.3, r, -4.6]]; this.go(j, 'in', [[a.x, a.y, a.z], ...ps, [j.x, r, j.z]], 0); j.dur = j.vr ? TAXI * j.len / j.vr : .4 + j.len / 8; }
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
        if (!u.tgt || !u.tgt.alive || !u.tgt.team || u.tgt.hide || j.tt < 0) { L.sort((x, y) => x.pos.distanceToSquared(u.pos) - y.pos.distanceToSquared(u.pos)); u.tgt = L[i % Math.min(L.length, 6)]; j.tt = rand(4, 7); } j.tt -= dt; u.tt = 9; B.airAI(u, dt);
        const d = u.pos.distanceTo(u.tgt.pos); if (j.ms && j.t > 1.6 + (2 - j.ms) * 6 && d < 950 && d > 120 && a.subVectors(u.tgt.pos, u.pos).angleTo(u.dir) < .8) { j.ms--; B.missile(u.pos, a.copy(u.dir).add(b.set(0, -.12, 0)), { tgt: u.tgt, dmg: P.atk * 2.4 * B.st.sec, team: 0, src: u, spd: u.spd + 70, turn: 3.2 }); }
        u.boostK = .25; return .3 + clamp((u.spd - 150) / 200, 0, .3);
      }
      u.tgt = null; if (B.cap && B.cap.on) { const n = i % 6, r = 1 + (n >> 1), w = i / 6 | 0; a.set((n % 2 ? 1 : -1) * (r * 27 - w * 13), -3 - r * 2 - w * 15, 20 + r * 20 + w * 46).applyQuaternion(P.q).add(P.pos); const d = a.distanceTo(u.pos); a.addScaledVector(P.dir, 80); u.steer(a, 2.8); u.spd = AK.damp(u.spd, clamp(P.spd + (d - 12) * .9, 90, 430), 3, dt); u.boostK = P.boostK; B.ground(u); u.fly(dt); return .3 + P.boostK * .6; }   // 隊長機のうしろに、6機ずつ2列でならぶ
      const w = B.time * .55 + i * Math.PI * 2 / 12, R = 150 + (i % 3) * 26; a.copy(P.pos).addScaledVector(P.vel, .6).add(b.set(Math.cos(w) * R, 78 + (i % 4) * 16, Math.sin(w) * R)); const d = a.distanceTo(u.pos); u.steer(a, 2.6); u.spd = AK.damp(u.spd, clamp(P.spd + d * .7, 110, 320), 2.5, dt); B.ground(u); u.fly(dt); return .35;
    }
    draw(dt, cam) { for (const j of this.J) if (j.u.g.visible) j.u.draw(dt, cam); }
    dispose() { for (const j of this.J) j.u.remove(); }
  };
}
