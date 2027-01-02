'use strict';
/* 隊長機 X03。空母で「艦載機」を押すと、操縦が空母から隊長機へ移る。
   甲板の黄色い丸から垂直に離陸 → 自分で操縦して戦う → 「帰艦」で空母へもどって垂直に着艦 → 空母の操縦へ。
   その間、空母は自動で飛んで砲塔で撃つ。隊長機が落ちても負けにはならず、空母の操縦にもどる */
{
  const V3 = THREE.Vector3, { clamp, rand, damp } = AK, E = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), a = new V3(), b = new V3(), turn = (x, y) => Math.atan2(Math.sin(x - y), Math.cos(x - y)), ez = k => k * k * (3 - 2 * k);
  const KEEP = ['P', 'st', 'sec', 'secMax', 'secT', 'secCd', 'secItem', 'spc', 'spcOn', 'boost', 'bl', 'ev', 'evCd', 'fcd', 'turT', 'heal', 'calm'], HOT = AK.JETK, TOP = 8, REBUILD = 20;
  AK.Captain = class {
    constructor(B) {
      const C = this.C = B.P, s = AK.byId.X03, st = AK.statsOf(s, B.o.up), S = AK.SEC[s.sec]; this.B = B; this.D = B.deck;
      const u = this.u = new AK.Unit(B, { id: 'X03', team: 0, player: true, pos: C.pos.clone(), hp: st.hp, atk: st.atk, spd: st.spd, turn: st.turn }); u.full = u.scale; u.vt = 0; this.size(HOT);
      this.rest = u.sh.dim[1] / 2 * u.full * HOT / this.D.m + .06; this.lp = new V3(AK.CAPSPOT[0], this.rest, AK.CAPSPOT[1]); this.on = false; this.busy = false; this.mode = 'deck'; this.t = 0; this.wait = 0; this.tur = 0; this.told = 0;
      this.box = { P: u, st, sec: 2, secMax: 2, secT: 0, secCd: S.cd * st.secCd, secItem: S.dmg * (1.2 + .42 * Math.pow(s.secN, .8)) / s.secN * st.sec, spc: .6, spcOn: 0, boost: 1, bl: false, ev: 0, evCd: 0, fcd: 0, turT: 0, heal: 0, calm: 9, spec: s }; this.to('deck'); this.place(0, 0, 0);
    }
    size(f) { this.f = f; const u = this.u; u.scale = u.full * f; u.g.scale.setScalar(u.scale); }
    place(y, p, r) { this.D.place(this, a.copy(this.lp), y, p, r); }
    to(m) { this.mode = m; this.t = 0; this.busy = m === 'up' || m === 'home' || m === 'down'; }
    get ok() { return this.mode === 'deck' && this.wait <= 0; }

    /* 操縦の入れかえ。武器・必殺・加速などは、機体ごとに別々に覚えておく */
    swap(on) {
      const B = this.B, old = B.P, k = { spec: B.o.spec }; for (const n of KEEP) k[n] = B[n]; if (k.spcOn > 0) k.spcOn = 0; old.evr = 0; old.ali = 1; B.sb = null; B.shield.visible = false; const n = this.box; this.box = k; for (const i of KEEP) B[i] = n[i]; B.o.spec = n.spec; this.on = on;
      B.tgt = null; B.lock = 0; B.lead = null; B.aimOk = false; B.warn = 0; B.A = B.A.filter(x => x !== this.u); if (on) B.A.push(this.u); else for (const e of B.E) if (e.tgt === this.u) e.tgt = this.C; if (B.range) B.range.prev.copy(B.P.pos); AK.input.tap = {};
    }
    /* 発艦 */
    go() {
      const B = this.B; if (!this.ok) return false; this.u.hp = this.u.max; this.u.ground = false; this.swap(true); this.to('up'); this.cut = false; AK.audio.play('pod'); B.o.ui.say('隊長機 発艦', 'good'); B.later(1.5, () => { if (this.D.ready >= 6) this.D.launch(); }); return true;
    }
    /* 帰艦。もう一度押すと、やめて操縦にもどる */
    home() { if (this.mode === 'fly') { this.to('home'); this.B.o.ui.hint('もう一度押すと、帰艦をやめる'); AK.audio.play('tap'); } }
    free() { const u = this.u; u.turn = this.B.st.turn; u.ix = u.iy = 0; this.to('fly'); this.B.calm = 9; AK.input.tap = {}; }
    lost() {
      const B = this.B, u = this.u; B.fx.boom(u.pos, 16, { ring: 1 }); AK.audio.play('big'); this.swap(false); this.to('deck'); this.wait = REBUILD; u.g.visible = false; if (u.rib) for (const r of u.rib) B.fx.feed(r[1], u.pos, 0, .1); u.vt = 0; this.size(HOT); this.lp.set(AK.CAPSPOT[0], this.rest, AK.CAPSPOT[1]);
      B.o.ui.say('隊長機が落とされた', 'warn'); B.o.ui.hint(`隊長機は${REBUILD}秒で直る`);
    }
    /* 床をはう煙 */
    wash(n) { const B = this.B; if (Math.random() > n) return; const w = Math.random() * 6.283, l = b.set(AK.CAPSPOT[0] + Math.cos(w) * 1.5, .22, AK.CAPSPOT[1] + .7 + Math.sin(w) * 1.5), p = this.D.world(l, b); B.fx.add(p.x, p.y, p.z, this.C.vel.x + Math.cos(w) * 34, 2, this.C.vel.z + Math.sin(w) * 34, .8, 1.2, 5.5, .9, .9, .89, .34, 0, .6); }

    update(dt) {
      const B = this.B, u = this.u, D = this.D; this.t += dt; if (this.wait > 0 && (this.wait -= dt) <= 0) { u.hp = u.max; B.o.ui.feed('隊長機 準備よし', 0, 'good'); AK.audio.play('up'); }
      if (this.mode === 'deck') { u.vt = Math.max(0, u.vt - dt * 1.4); u.ground = u.vt < .05; u.boostK = 0; this.place(0, 0, 0); u.g.visible = this.wait <= 0 && this.C.alive; u.ud.set('uReveal', B.state === 'intro' && B.it < 1.5 ? -99 : 99); }
      else if (this.mode === 'up') {
        // 0.8秒でふたが開く → まっすぐ上へ → 前へ
        const t = this.t; u.vt = clamp(t / .8, 0, 1); u.boostK = clamp((t - .3) * .8, 0, .8); const k = clamp((t - .75) / 1.65, 0, 1); this.lp.y = this.rest + Math.pow(k, 1.9) * TOP; this.size(HOT + k * .2); this.place(0, k * .05, Math.sin(t * 7) * .02 * k); if (k < .55) this.wash(.9); if (k > .02 && !this.lift) { this.lift = 1; AK.audio.play('big'); B.shake += .25; B.fx.spark(D.world(b.set(this.lp.x, .2, this.lp.z + 1.4), b), 16, 26, '#ffb45a', 1.6); }
        if (k >= 1) { this.lift = 0; u.yaw = Math.atan2(-u.dir.x, -u.dir.z); u.pitch = Math.asin(clamp(u.dir.y, -1, 1)); u.roll = 0; u.rx = u.ry = 0; u.spd = this.C.spd; this.free(); if (!this.told) { this.told = 1; B.o.ui.hint('「帰艦」で空母へもどる', 4200); } }
      } else if (this.mode === 'fly') { u.vt = Math.max(0, u.vt - dt * 1.25); if (this.f < 1) this.size(Math.min(1, this.f + dt * .4)); }
      else if (this.mode === 'home') {
        if (AK.input.take('alt')) { this.free(); return; } AK.input.tap = {}; u.vt = Math.max(0, u.vt - dt * 2);
        const l = D.local(u.pos, a), x = AK.CAPSPOT[0], s = l.x < 0 ? -1 : 1; if (l.z < 32 && Math.abs(l.x) < 24 && Math.abs(l.y) < 22) b.set(s * 40, Math.max(l.y, 14), l.z + 30); else if (l.z < 38) b.set(s * Math.max(30, Math.min(Math.abs(l.x), 60)), 16, 64); else b.set(x, 13, 44);
        const near = l.z > 36 && l.z < 120 && Math.abs(l.x - x) < 40 && l.y > 2 && l.y < 50, p = D.world(b, b), d = p.distanceTo(u.pos); u.steer(p, 3.2); u.turn = 2.6; u.spd = damp(u.spd, clamp(this.C.spd + 50 + d * .6, 170, 430), 3, dt); u.boostK = damp(u.boostK, .6, 4, dt); B.ground(u); u.fly(dt); if (near || this.t > 12) this.land();
      } else if (this.mode === 'down') {
        const k = clamp(this.t / this.dur, 0, 1), e = 1 - Math.pow(1 - k, 2), d = clamp((this.t - this.dur) / 1.5, 0, 1), s = Math.min(1, dt * (2.5 + k * 8)); AK.input.tap = {};
        if (d <= 0) { this.path.getPointAt(e, a); this.path.getTangentAt(clamp(e, 0, .99), b); this.yaw += turn(k > .55 ? 0 : Math.atan2(-b.x, -b.z), this.yaw) * s; this.pitch += ((k > .5 ? .1 : Math.asin(clamp(b.y, -1, 1)) * .4) - this.pitch) * s; this.roll += turn(0, this.roll) * s; } else { a.set(AK.CAPSPOT[0], this.rest + TOP * (1 - ez(d)), AK.CAPSPOT[1]); this.yaw += turn(0, this.yaw) * s; this.pitch += -this.pitch * s; this.roll += -this.roll * s; }
        this.lp.copy(a); this.size(AK.lerp(this.f0, HOT, clamp(e * .6 + d * .4, 0, 1))); u.vt = clamp((k - .35) / .45, 0, 1); u.boostK = .3; this.place(this.yaw, this.pitch, this.roll); if (d > .4) this.wash(.9);
        if (d >= 1) { B.fx.spark(D.world(b.set(this.lp.x, .2, this.lp.z), b), 8, 18, '#ffd27a', 1.4); AK.audio.play('tap'); u.hp = u.max; this.swap(false); this.to('deck'); B.o.ui.feed('隊長機 着艦', 0, 'good'); B.o.ui.hint('空母の操縦にもどった'); }
      }
      AK.vtol(u.ud, u.vt, dt);
      // 隊長機が出ている間は、艦載機が交代でついてくる
      if (this.on && this.mode === 'fly' && B.state === 'play' && D.ready >= 6 && D.left < 2.5 && this.t > 1) D.launch();
    }
    land() {
      const u = this.u, D = this.D, l = D.local(u.pos, new V3()), [x, z] = AK.CAPSPOT; this.path = new THREE.CatmullRomCurve3([l, new V3(x + (l.x - x) * .35, Math.max(TOP + 4, l.y * .6), z + 17), new V3(x, this.rest + TOP + .8, z + 5), new V3(x, this.rest + TOP, z)], false, 'centripetal'); this.dur = clamp(this.path.getLength() / 30, 1.5, 4); this.f0 = this.f; u.turn = this.B.st.turn;
      E.setFromQuaternion(q.copy(this.C.q).invert().multiply(u.q)); this.yaw = E.y; this.pitch = E.x; this.roll = E.z; this.to('down');
    }
    /* 空母の自動操縦: 戦場の真ん中のまわりをゆっくり回り、砲塔で近い敵を撃つ */
    sail(dt) {
      const B = this.B, C = this.C, st = this.box.st; C.boostK = damp(C.boostK, 0, 2, dt); C.spd = damp(C.spd, st.spd * .85, 1.5, dt);
      if (this.busy && this.mode !== 'home') { C.ix = 0; C.iy = clamp(C.pitch * 1.5, -.4, .4); } else { const w = Math.atan2(C.pos.z, C.pos.x) + .5, h = Math.max(B.world.height(C.pos.x, C.pos.z), B.world.floor); C.steer(a.set(Math.cos(w) * 620, clamp(C.pos.y, h + 170, h + 420), Math.sin(w) * 620), 1); C.ix = clamp(C.ix, -.6, .6); C.iy = clamp(C.iy, -.4, .4); } B.ground(C, 70); C.fly(dt);
      if (B.state !== 'play') return; this.tur -= dt; if (this.tur > 0) return; this.tur = .5 / C.spec.tur; const L = B.E.filter(e => e.alive && !e.hide && e.pos.distanceTo(C.pos) < 760).sort((x, y) => x.pos.distanceToSquared(C.pos) - y.pos.distanceToSquared(C.pos)); if (!L.length) return;
      const t = L[Math.floor(Math.random() * Math.min(3, L.length))], gs = C.sh.guns, p = C.at(gs[Math.floor(Math.random() * gs.length)], new V3()), d = b.copy(t.vel).multiplyScalar(p.distanceTo(t.pos) / 560).add(t.pos).sub(p).normalize(); d.x += rand(-.02, .02); d.y += rand(-.02, .02); B.shoot(p, d, { spd: 560, dmg: C.atk * .5, team: 0, src: C, len: 9, w: .7, hex: '#bfe9ff', r: 3.2 });
    }
    /* 離陸のはじめは、甲板の左前から見る */
    camera(c, asp) { if (this.mode !== 'up' || this.t > 1.75) return false; const k = this.t / 1.75; c.position.copy(this.D.world(b.set(3.1 - k * .1, 2.1 + k * .7, 7.1 - k * .5), b)); c.up.set(0, 1, 0); c.lookAt(this.D.world(b.set(this.lp.x, this.lp.y * .85 + .5, this.lp.z + .3), b)); this.B.setFov(asp < 1 ? 72 : 52); this.cut = true; return true; }
    draw(dt, cam) { if (!this.on && this.u.g.visible) this.u.draw(dt, cam); }
    dispose() { if (!this.on) this.u.remove(); }
  };
}
