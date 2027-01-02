'use strict';
AK.adm = AK.adm || (() => false);   // 管理者の効果。admin.js が決める
/* 空中戦の本体 */
{
  const K = 6, V3 = THREE.Vector3, Q4 = THREE.Quaternion, { clamp, damp, rand, pick } = AK;
  const FWD = new V3(0, 0, -1), UP = new V3(0, 1, 0), RIGHT = new V3(1, 0, 0), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), q1 = new Q4(), q2 = new Q4(), eul = new THREE.Euler(0, 0, 0, 'YXZ');
  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
  AK.Unit = null;
  const WT = { M: 1, D: 1.5, H: 3.2, L: 3.8, G: 1.2 };

  /* ---- 飛ぶもの・立っているもの全部 ---- */
  class Unit {
    constructor(B, o) {
      const s = this.spec = AK.byId[o.id]; this.B = B; this.team = o.team; this.kind = o.kind || 'air'; this.o = o; this.scale = K * (o.scale || 1);
      this.pal = o.pal || (o.team ? 'enemy' : 'own');
      this.g = AK.makeCraft(o.id, { side: this.pal, paint: o.paint, edges: true, panK: this.kind === 'boss' ? .9 : .5 }); this.g.scale.setScalar(this.scale); this.ud = this.g.userData; this.sh = this.ud.sh;
      this.ud.edge.material.uniforms.uFar.value = 60 + s.size * this.scale * 9; this.ud.edge.material.uniforms.uLz.value = .00002;
      const d = this.sh.dim; this.h = new V3(d[0] / 2, Math.max(d[1] / 2, .35), d[2] / 2).multiplyScalar(this.scale); this.rad = this.h.length() * .8; this.size = s.size * this.scale;
      this.pos = this.g.position; this.pos.copy(o.pos); this.yaw = o.yaw || 0; this.pitch = 0; this.roll = 0; this.q = this.g.quaternion; this.dir = new V3(); this.vel = new V3();
      this.hp = this.max = o.hp; this.atk = o.atk; this.baseSpd = o.spd; this.spd = o.spd; this.turn = o.turn; this.alive = true; this.ix = this.iy = 0; this.cd = rand(.5, 2); this.mcd = rand(5, 11); this.burst = 0; this.bt = 0; this.stun = 0; this.flash = 0; this.mode = 'att'; this.mt = 0; this.tgt = null; this.tt = 0; this.seed = Math.random() * 9; this.boostK = 0; this.ali = 1; this.gun = 0; this.smk = 0; this.cloak = !!o.cloak; this.pay = o.pay || 0;
      this.orient(); B.scene.add(this.g);
      if (this.kind === 'air' && this.sh.tips.length) this.rib = this.sh.tips.slice(0, o.player ? 2 : 1).map(t => [t, B.fx.ribbon(this.team ? '#ffb09a' : '#ffffff', o.player ? .13 : .34, o.player ? .5 : .55)]);
    }
    orient() { eul.set(this.pitch, this.yaw, this.roll); this.q.setFromEuler(eul); this.dir.copy(FWD).applyQuaternion(this.q); }
    at(p, out) { return out.copy(p).multiplyScalar(this.scale).applyQuaternion(this.q).add(this.pos); }
    /* 点が機体の中か(だ円体で判定) */
    hit(p, pad) { v4.subVectors(p, this.pos); if (v4.lengthSq() > (this.rad + pad + 4) ** 2 * 1.8) return false; v4.applyQuaternion(q2.copy(this.q).invert()); return (v4.x / (this.h.x * .92 + pad)) ** 2 + (v4.y / (this.h.y + pad)) ** 2 + (v4.z / (this.h.z * .96 + pad)) ** 2 < 1; }
    fly(dt) {
      const t = this.turn * (this.stun > 0 ? .15 : 1);
      this.rx = damp(this.rx || 0, this.ix, 7, dt); this.ry = damp(this.ry || 0, this.iy, 7, dt);
      this.yaw -= this.rx * t * dt; this.pitch = clamp(this.pitch - this.ry * t * .82 * dt, -1.25, 1.25);
      const big = clamp(this.size / 34, 0, 1); this.roll = damp(this.roll, -this.rx * (this.spec.ship ? .26 : 1.15 - big * .6) + (this.evr || 0), 9, dt); this.orient();
      this.vel.copy(this.dir).multiplyScalar(this.spd); this.pos.addScaledVector(this.vel, dt);
    }
    steer(p, k = 2.6) { v1.subVectors(p, this.pos); const y = Math.atan2(-v1.x, -v1.z), pt = Math.atan2(v1.y, Math.hypot(v1.x, v1.z)); const dy = angDiff(y, this.yaw); this.ix = clamp(-dy * k, -1, 1); this.iy = clamp(-(pt - this.pitch) * k, -1, 1); return Math.hypot(dy * Math.cos(this.pitch), pt - this.pitch); }
    draw(dt, cam) {
      const B = this.B, u = this.ud; u.spin(dt); this.flash = Math.max(0, this.flash - dt * 7); u.set('uFlash', Math.min(.75, this.flash));
      const far = this.pos.distanceTo(cam); u.line.uniforms.uW.value = clamp((this.o.player ? 1.35 : 2.2) * 130 / Math.max(far, 1) * (this.size / 20), .5, this.o.player ? 1.5 : 2.2); u.edge.visible = far < 60 + this.size * 8;
      if (this.ali < .99 || u.a) { u.a = this.ali < .99; u.set('uAlpha', this.ali); if (u.glow) u.glow.visible = this.ali > .5; u.edge.visible = u.edge.visible && this.ali > .9; }
      if (this.stun > 0 && Math.random() < .3) B.fx.spark(v1.copy(this.pos).add(v2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(this.size * .3)), 2, 14, '#8fe8ff', 1.4);
      if (far < 1500 && this.ali > .4 && !this.ground) { const n = far < 600 ? 99 : 2; let i = 0; for (const e of this.sh.eng) { if (i++ >= n) break; this.at(e.p, v1); q1.copy(this.q).multiply(e.q); const f = (e.main ? 1 + this.boostK * 1.7 : .55) * (1 + Math.sin(B.time * 50 + i * 2) * .1) * (this.stun > 0 ? .3 : 1); if (this.vt > .02) { const k = this.vt * this.vt * (3 - 2 * this.vt) * Math.PI / 2, sh = this.sh; v2.set(0, 0, 1.6 * sh.k).applyAxisAngle(RIGHT, k); v2.y += -sh.cy * sh.k; v2.z += (6.75 - sh.cz) * sh.k; this.at(v2, v1); q1.copy(this.q).multiply(q2.setFromAxisAngle(RIGHT, k)).multiply(e.q); B.fx.flame(v1, q1, e.r * this.scale * 1.15, e.r * this.scale * 3.6 * f, '#ff7a1e'); B.fx.flame(v1, q1, e.r * this.scale * .75, e.r * this.scale * 5 * f, '#8a6dff'); } else B.fx.flame(v1, q1, e.r * this.scale * (.72 + this.boostK * .2), e.r * this.scale * (e.main ? 5.2 : 2.6) * f, this.team ? (this.pal === 'ace' ? '#ffb02e' : '#ff6a30') : '#4fb9ff'); } }
      if (this.rib) { const k = this.o.player ? clamp(Math.abs(this.rx) * 1.1 + Math.abs(this.ry) * .8 - .35 + this.boostK * .7, 0, 1) : this.ground !== undefined ? clamp(this.scale / this.full * 2 - 1.2, 0, .5) : .7; for (const [t, r] of this.rib) B.fx.feed(r, this.at(t, v1), this.ali > .5 ? k : 0, dt); }
      const hpk = this.hp / this.max; if (hpk < .45 && this.ali > .5) { this.smk -= dt; if (this.smk < 0) { this.smk = .05 + hpk * .16; B.fx.smoke(v1.copy(this.pos).addScaledVector(this.dir, -this.size * .2), this.size * (.09 + (.45 - hpk) * .2), .9, .2); if (hpk < .22) B.fx.spark(v1, 1, 8, '#ff9c3a', this.size * .07); } }
    }
    remove() { this.B.scene.remove(this.g); this.ud.body.dispose(); this.ud.line.dispose(); this.ud.edge.material.dispose(); if (this.rib) for (const r of this.rib) this.B.fx.free(r[1]); this.alive = false; }
  }

  AK.Unit = Unit;
  AK.Battle = class {
    constructor(o) {
      Object.assign(this, { o, m: o.mission, hi: o.hi, renderer: o.renderer, time: 0, state: 'intro', it: 0, slow: 1, kills: 0, money: 0, combo: 0, ct: 0, best: 0, hurt: 0, shake: 0, wave: -1, stats: {}, log: [] });
      const S = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, 1.2, 9000);
      this.world = AK.makeWorld(this.m.map, o.hi); S.add(this.world.group); this.world.thunder = () => AK.audio.play('thunder'); this.fx = new AK.FX(S, o.hi);
      this.E = []; this.A = []; this.bul = []; this.mis = []; this.bombs = []; this.pop = []; this.coins = []; this.tele = [];
      const n = this.m.no || Math.max(1, o.best || 1); this.lv = AK.enemyLv(n); this.ea = AK.enemyAtk(n); this.n = n;
      // 報酬: 作戦の予算を敵の重さで割りふる
      const w = (this.m.waves || []).flat().reduce((s, [id, c, f = '']) => s + this.weight(id, f) * c, 0) + (this.m.boss ? 14 : 0); this.unitPay = AK.budget(n) * .58 / Math.max(w, 6); if (this.m.endless) this.unitPay = AK.budget(n) * .02;
      // 自機
      const st = this.st = AK.statsOf(o.spec, o.up), y0 = Math.max(this.world.height(0, 900), this.world.floor) + 230; this.start = new V3(0, y0, 900);
      const P = this.P = new Unit(this, { id: o.spec.id, team: 0, player: true, paint: o.paint, pos: this.start, hp: st.hp * (1 + (o.help || 0)), atk: st.atk, spd: st.spd, turn: st.turn }); this.A.push(P);
      const SEC = AK.SEC[o.spec.sec], sn = o.spec.secN; this.secMax = 2; this.sec = 2; this.secT = 0; this.secCd = SEC.cd * st.secCd; this.secItem = SEC.dmg * (o.spec.sec === 'emp' ? 1 : (1.2 + .42 * Math.pow(sn, .8)) / sn) * st.sec;
      this.spc = .35; this.spcOn = 0; this.boost = 1; this.ev = 0; this.evCd = 0; this.fcd = 0; this.lock = 0; this.tgt = null; this.calm = 9; this.turT = 0; this.warn = 0; this.heal = 0;
      this.mGeo = AK.mergeGeo([AK.paintGeo(new THREE.CylinderGeometry(.34, .34, 3, 6).rotateX(Math.PI / 2), '#e6e8ea'), AK.paintGeo(new THREE.ConeGeometry(.34, .9, 6).rotateX(-Math.PI / 2).translate(0, 0, -1.95), '#c8453c'), AK.paintGeo(new THREE.BoxGeometry(1.9, .1, .7).translate(0, 0, 1.3), '#59636c'), AK.paintGeo(new THREE.BoxGeometry(.1, 1.9, .7).translate(0, 0, 1.3), '#59636c')]);
      this.mm = new THREE.InstancedMesh(this.mGeo, AK.worldMat(), 130); this.mm.frustumCulled = false; this.mm.count = 0; S.add(this.mm);
      this.dGeo = AK.mergeGeo([AK.paintGeo(new THREE.BoxGeometry(.9, .6, 3), '#dfe4e7'), AK.paintGeo(new THREE.BoxGeometry(4.2, .12, .9).translate(0, .2, .2), '#8f9aa3'), AK.paintGeo(new THREE.BoxGeometry(1.6, .5, .5).translate(0, .3, 1.4), '#4fb9ff')]);
      this.dm = new THREE.InstancedMesh(this.dGeo, AK.worldMat(), 60); this.dm.frustumCulled = false; this.dm.count = 0; S.add(this.dm);
      this.shield = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: AK.U.uTime, uK: { value: 0 } }, vertexShader: 'varying vec3 vN,vV,vP; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vV=normalize(-m.xyz); vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*m; }', fragmentShader: 'precision mediump float; varying vec3 vN,vV,vP; uniform float uT,uK; void main(){ float r=pow(1.-abs(dot(vN,vV)),2.); float b=smoothstep(.9,1.,sin(vP.y*14.-uT*7.)); gl_FragColor=vec4(vec3(.35,.85,1.)*(r*.9+b*.25)*uK,1.); }' })); this.shield.visible = false; S.add(this.shield);
      // 僚機
      (o.wing || []).forEach((w, i) => { const s = AK.statsOf(w.spec, w.up), u = new Unit(this, { id: w.spec.id, team: 0, paint: w.paint, pos: v1.copy(this.start).add(v2.set(i ? 46 : -46, 8, 44)).clone(), hp: s.hp * 1.2, atk: s.atk * .42, spd: Math.max(s.spd * 1.12, st.spd * 1.04), turn: s.turn * 1.15 }); u.wing = i + 1; u.slot = new V3(i ? 1 : -1, .1, .9); this.A.push(u); });
      // 守る相手
      if (this.m.protect) { const p = this.m.protect, mv = p.move, g = this.world.groundH(0, 0), u = this.prot = new Unit(this, { id: p.id, team: 0, kind: 'prot', scale: mv ? 1.7 : 2.6, pos: mv ? new V3(0, Math.max(this.world.height(0, 300), this.world.floor) + 250, 350) : new V3(0, 0, 0), hp: 620 * this.lv, atk: 1, spd: mv ? 42 : 0, turn: .3 }); if (!mv) u.pos.y = g + u.h.y; u.label = p.name; this.A.push(u); }
      if (o.spec.sec === 'jet') { this.deck = new AK.Deck(this); this.cap = new AK.Captain(this); }
      if (this.m.range) this.range = new AK.Range(this);
      // 出撃演出のポッド
      this.pod = AK.makePod(o.spec, { side: 'own', paint: o.paint }); this.pod.scale.setScalar(P.size * .9); S.add(this.pod); P.g.visible = !!o.spec.ship; for (const a of this.A) if (a.wing) a.g.visible = false;
      AK.input.reset(); AK.audio.play('pod'); this.resize();
    }
    weight(id, f) { const s = AK.byId[id]; return (WT[s.cls] || 1) * (f.includes('e') ? 2.2 : 1) * (f.includes('s') ? 1.5 : 1) * (f.includes('n') ? .75 : 1); }

    /* ---- 敵を出す ---- */
    spawn(id, f = '', i = 0, n = 1, lv = this.lv, ea = this.ea) {
      const s = AK.byId[id], P = this.P, big = f.includes('s'), cls = s.cls; let kind = 'air', hp = { M: 112, D: 142, H: 460, L: 520, G: 125 }[cls] * lv * (.85 + .15 * (s.k ? s.k[0] : 1)), scale = 1, atk = ea, spd = clamp(s.spd * .8, 58, 112), turn = clamp(s.turn * .62, .42, .95), pos = new V3(), yaw = 0;
      if (f.includes('e')) { hp *= 2.6; atk *= 1.35; spd *= 1.18; turn *= 1.3; } if (big) { hp *= 1.9; spd *= .62; turn *= .6; scale = 1.25; } if (f.includes('b')) { spd = big ? 46 : 54; hp *= 1.25; }
      if (f.includes('g') || f.includes('n')) {
        kind = f.includes('n') ? 'naval' : 'ground'; spd = 0; turn = 1; scale = kind === 'naval' ? 1.5 : 1.6; hp *= kind === 'naval' ? 1.5 : 1.25;
        for (let k = 0; k < 60; k++) { const a = Math.random() * 6.283, d = rand(260, 1150); pos.set(Math.cos(a) * d, 0, Math.sin(a) * d); const h = this.world.groundH(pos.x, pos.z), sl = Math.abs(this.world.groundH(pos.x + 18, pos.z) - h) + Math.abs(this.world.groundH(pos.x, pos.z + 18) - h); if (kind === 'naval' ? h < -14 : (sl < 12 && (!this.world.map.sea || h > 6))) { if (this.E.every(e => e.pos.distanceTo(pos) > 90)) break; } }
        yaw = Math.random() * 6.283;
      } else {
        const a = Math.atan2(-P.dir.x, -P.dir.z) + (f.includes('b') ? rand(-.9, .9) : rand(-.55, .55)) + (i - (n - 1) / 2) * .16, d = f.includes('b') ? 1500 : rand(820, 1080), c = this.prot && f.includes('b') ? this.prot.pos : P.pos;
        pos.set(c.x - Math.sin(a) * d, 0, c.z - Math.cos(a) * d); const r = Math.hypot(pos.x, pos.z); if (r > AK.MAPR * .95) pos.multiplyScalar(AK.MAPR * .9 / r); pos.y = Math.max(this.world.height(pos.x, pos.z) + 110, clamp(P.pos.y + rand(-70, 120), 120, 700)); yaw = Math.atan2(-(c.x - pos.x), -(c.z - pos.z));
      }
      const u = new Unit(this, { id, team: 1, kind, scale, pos, yaw, hp, atk, spd, turn, pal: f.includes('e') ? 'ace' : kind === 'ground' ? 'ground' : big ? 'boss' : 'enemy', cloak: f.includes('c'), pay: this.unitPay * this.weight(id, f) * (lv / this.lv) });
      if (kind === 'ground') { u.pos.y = this.world.groundH(pos.x, pos.z) + u.h.y * .92; u.gyro = true; } if (kind === 'naval') u.pos.y = u.h.y * .28;
      u.big = big; u.bomber = f.includes('b'); u.ace = f.includes('e'); u.msl = ['msl', 'vls'].includes(s.sec) || u.ace || id === 'G03'; if (u.bomber) u.mode = 'bomb'; this.E.push(u); return u;
    }
    spawnBoss() {
      const b = this.m.boss, s = AK.byId[b.id], P = this.P, a = Math.atan2(-P.dir.x, -P.dir.z), pos = new V3(P.pos.x - Math.sin(a) * 1250, 0, P.pos.z - Math.cos(a) * 1250), r = Math.hypot(pos.x, pos.z); if (r > 1500) pos.multiplyScalar(1500 / r); pos.y = Math.max(this.world.height(pos.x, pos.z) + 260, 330);
      const u = this.boss = new Unit(this, { id: b.id, team: 1, kind: 'boss', scale: b.k, pos, yaw: a + Math.PI / 2, hp: 118 * b.hp * this.lv, atk: this.ea, spd: 34, turn: .22, pal: 'boss', pay: this.unitPay * 8 });
      u.pat = b.pat; u.bt2 = 4; u.parts = []; const src = this.sh_parts(u.sh); const n = Math.min(8, src.length); for (const p of src.slice(0, n)) { const hp = u.max * .055; u.parts.push({ p, hp, max: hp, cd: rand(1, 3), flash: 0, pos: new V3() }); }
      this.E.push(u); this.o.ui.boss(s.name, 1); this.o.ui.say('大型機が接近', 'warn'); AK.audio.play('alert'); AK.audio.music('boss');
    }
    sh_parts(sh) { const out = []; const far = (p, d) => out.every(q => q.distanceTo(p) > d); for (const d of [sh.size * .17, sh.size * .09]) { for (const g of sh.guns) { if (out.length < 8 && far(g, d)) out.push(g.clone().multiplyScalar(.94)); } } for (const e of sh.eng) if (out.length < 5 && far(e.p, sh.size * .12)) out.push(e.p.clone()); return out; }
    nextWave() {
      this.wave++; const ui = this.o.ui;
      if (this.m.endless) {
        const k = this.wave + 1, lv = this.lv * (1 + (k - 1) * .13), ea = this.ea * (1 + (k - 1) * .09), pool = [['M01', 'M04', 'M11', 'M02', 'M26', 'M08', 'M19'], ['D13', 'D16', 'D17', 'D19', 'D21', 'M28'], ['D18', 'D14', 'D20', 'M30', 'D22'], ['D24', 'D31', 'D30', 'L26', 'L18', 'L12', 'L25', 'D32']];
        const cnt = Math.min(8, 3 + Math.floor(k * .6)); this.waveMul = 1 + (k - 1) * .16; for (let i = 0; i < cnt; i++) this.spawn(pick(pool[Math.min(2, Math.floor(Math.random() * (1 + k * .34)))]), k > 4 && Math.random() < .12 ? 'e' : '', i, cnt, lv, ea); if (k % 3 === 0) this.spawn(pick(pool[3]), 's', 0, 1, lv, ea); this.E.forEach(e => { if (!e.mul) { e.mul = this.waveMul; e.pay *= this.waveMul * .9; } });
        ui.say(`第${k}波`, 'wave'); AK.audio.play('alert'); return;
      }
      if (this.wave < this.m.waves.length) { const w = this.m.waves[this.wave]; for (const [id, n, f] of w) for (let i = 0; i < n; i++) this.spawn(id, f, i, n); ui.say(`第${this.wave + 1}波`, 'wave'); if (this.wave) AK.audio.play('alert'); }
      else if (this.m.boss && !this.boss) this.spawnBoss(); else this.win();
    }

    /* ---- ダメージ ---- */
    damage(u, d, src, p, o = {}) {
      if (!u.alive || this.state === 'end' && u === this.P) return; if (u === this.P) {
        if (this.ev > 0 || (this.spcOn > 0 && this.o.spec.spc === 'shd') || this.state !== 'play' || AK.adm('god') || (this.range && this.range.safe > 0) || (this.cap && this.cap.busy)) return; d *= (this.o.easy ? .6 : 1) * ({ H: .58, L: .5, X: .4 }[u.spec.cls] || 1); this.hurt = Math.min(1, this.hurt + .25 + d / u.max * 2); this.shake = Math.min(1.4, this.shake + .25 + d / u.max * 3); this.calm = 0; AK.audio.play('hurt'); this.took = (this.took || 0) + d;
        if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(18); } catch (e) { /* 非対応 */ }
      } else if (!u.team) { const c = this.cap && u === this.cap.C; if (AK.adm('god') || (c && this.range)) return; d *= u.kind === 'prot' ? .5 : c ? .2 : .55; }
      if (u.team && src === this.P) { if (this.spcOn > 0 && this.o.spec.spc === 'ste') d *= 2; if (this.spcOn > 0 && this.o.spec.spc === 'rad') d *= 1.6; this.spc = Math.min(1, this.spc + d / (this.P.atk * 300)); }
      if (u.kind === 'boss') { d *= u.parts.some(q => q.hp > 0) ? .6 : 1.5; }
      if (u.team && src === this.P && AK.adm('one')) d = Math.max(d, u.hp + 1);
      u.hp -= d; u.flash = Math.min(1, u.flash + (o.big ? .8 : .3)); u.seen = 3;
      if (u.team && src === this.P) { this.num(p || u.pos, d, o.big); this.hm = .14; AK.audio.play('hit'); if (!u.tgt || Math.random() < .2) u.tgt = this.P; }
      if (u.hp <= 0) { if (this.range && u === this.P) this.range.save(); else this.kill(u, src); }
    }
    num(p, d, big) { const l = this.pop[this.pop.length - 1]; if (l && !l.big && !big && l.t < .12 && l.p.distanceTo(p) < 30) { l.v += d; return; } this.pop.push({ p: p.clone(), v: d, t: 0, big, dx: rand(-14, 14) }); if (this.pop.length > 24) this.pop.shift(); }
    hitPart(b, q, d, p) { if (AK.adm('one')) d = Math.max(d, q.hp); q.hp -= d * 1.15; q.flash = .5; this.num(p, d, false); this.hm = .14; AK.audio.play('hit'); this.spc = Math.min(1, this.spc + d / (this.P.atk * 300)); b.hp = Math.max(1, b.hp - d * .3); if (q.hp <= 0) { this.fx.boom(q.pos, 13, { ring: 1 }); AK.audio.play('boom', 1.5); this.shake += .35; this.gain(this.unitPay * .55, q.pos); this.o.ui.feed('砲塔を破壊', this.unitPay * .55); if (b.parts.every(z => z.hp <= 0)) { b.stun = 5; this.o.ui.say('装甲が開いた! 今だ', 'good'); } } }
    gain(n, p) { if (this.range) return 0; n = Math.round(n * (1 + Math.min(this.combo, 10) * .05)); this.money += n; this.o.ui.money(this.money); const k = clamp(Math.round(2 + Math.log2(1 + n / 60)), 3, 10); for (let i = 0; i < k; i++) this.coins.push({ p: p.clone(), v: new V3(rand(-1, 1), rand(-.2, 1), rand(-1, 1)).multiplyScalar(rand(20, 52)), t: 0 }); return n; }
    kill(u, src) {
      if (!u.alive) return; if (this.cap && u === this.cap.u) return this.cap.lost(); u.hp = 0; const s = u.size;
      if (u === this.P) { u.alive = false; u.g.visible = false; if (u.rib) u.rib.forEach(r => this.fx.free(r[1])); this.fx.boom(u.pos, 16, { ring: 1 }); AK.audio.play('big'); this.lose('撃墜された'); return; }
      if (u.kind === 'boss') { u.dying = 2.6; u.alive = false; this.bossDie = u; this.slow = .35; AK.audio.play('big'); this.tele.length = 0; this.bul = this.bul.filter(b => !b.team); this.mis = this.mis.filter(b => !b.team); }
      else { this.fx.boom(u.pos, clamp(s * .42, 7, 30), { ring: s > 26 }); AK.audio.play(s > 40 ? 'big' : 'boom', s / 20); if (s > 30) this.shake += .5; u.remove(); }
      if (!u.team) { if (u === this.prot) { this.lose(u.label + 'が落とされた'); } else if (this.cap && u === this.cap.C) { this.lose('空母が落とされた'); } else { this.o.ui.feed(`僚機${u.wing} 離脱`, 0, 'bad'); } return; }
      this.E = this.E.filter(e => e !== u); if (this.tgt === u) { this.tgt = null; this.lock = 0; } this.kills++; this.stats[u.spec.id] = (this.stats[u.spec.id] || 0) + 1; this.ct = 6; this.combo++; this.best = Math.max(this.best, this.combo); const g = this.gain(u.pay, u.pos); this.o.ui.feed(u.kind === 'tgt' ? `${u.spec.name}に命中` : `${u.spec.id} 撃破`, g); if (this.combo > 1) this.o.ui.combo(this.combo); this.spc = Math.min(1, this.spc + .07);
      if (Math.random() < .2 && u.kind !== 'boss' && !this.range) this.coins.push({ p: u.pos.clone(), v: new V3(0, 20, 0), t: 0, heal: 1 });
    }

    /* ---- 武器 ---- */
    shoot(p, d, o) { if (this.bul.length > 420) return; this.bul.push({ p: p.clone(), v: d.clone().multiplyScalar(o.spd), d: d.clone(), t: o.life || 1.6, dmg: o.dmg, team: o.team, src: o.src, len: o.len || 12, w: o.w || .8, hex: o.hex, sp: o.splash || 0, r: o.r || 2.5, pri: o.pri }); }
    missile(p, d, o) { if (this.mis.length > 120) return null; const m = { p: p.clone(), d: d.clone().normalize(), spd: o.spd || 170, top: o.top || 340, turn: o.turn || 2.6, tgt: o.tgt, dmg: o.dmg, team: o.team, src: o.src, t: o.t || 5.5, arm: o.arm || 0, sp: o.splash || 14, kind: o.kind || 'm', s: 0, sz: o.sz || 1, prox: o.prox || 0, grav: o.grav || 0 }; this.mis.push(m); return m; }
    splash(p, r, d, src, team, skip) { for (const u of team ? this.A : this.E.slice()) { if (u === skip || !u.alive) continue; const q = u.pos.distanceTo(p) - u.rad * .7; if (q < r) { this.damage(u, d * (1 - clamp(q / r, 0, 1) * .5), src, p, { big: 1 }); if (u.parts) for (const z of u.parts) if (z.hp > 0 && z.pos.distanceTo(p) < r + 8) this.hitPart(u, z, d * .6, z.pos); } } }
    aimAt(p, maxA) { // 照準補正: 狙いの先読み点がせまい角度に入っていれば、そちらへ向ける
      const P = this.P, t = this.tgt, W = AK.PRI[this.o.spec.pri]; this.aimOk = false; v3.copy(P.dir); if (!t || !t.alive) return v3;
      const a = this.aimPt(t, v2), dist = a.distanceTo(P.pos), tt = W.beam ? 0 : dist / W.spd; v1.copy(t.vel).multiplyScalar(tt).add(a); v1.sub(p); const ang = v1.angleTo(P.dir); this.lead = (this.lead || new V3()).copy(v1).add(p); if (ang < maxA && dist < 1150) { v3.copy(v1).normalize(); this.aimOk = dist < (W.beam ? 1150 : 860); } return v3;
    }
    aimPt(t, out) { if (t.parts && t.kind === 'boss') { let b = null, bd = 9; for (const q of t.parts) if (q.hp > 0) { const a = v4.subVectors(q.pos, this.P.pos).angleTo(this.P.dir); if (a < bd) { bd = a; b = q; } } if (b) return out.copy(b.pos); } return out.copy(t.pos); }
    firePri(dt) {
      const P = this.P, W = AK.PRI[this.o.spec.pri], over = this.spcOn > 0 && this.o.spec.spc === 'over' ? 1.8 : 1; this.fcd -= dt; this.muz = Math.max(0, (this.muz || 0) - dt * 9);
      const dir = this.aimAt(P.pos, this.o.assist ? .15 : .07).clone(), want = AK.input.fire || (this.o.auto && this.aimOk); if (!want || this.fcd > 0) return;
      this.fcd = 1 / (W.rate * over); const gs = P.sh.guns, n = Math.max(1, this.o.spec.bow || gs.length), two = gs.length > 1 && (W.beam || W.splash), dmg = W.dmg * P.atk;
      const muz = k => { if (!gs.length) return v1.copy(P.pos).addScaledVector(P.dir, P.h.z); return P.at(gs[k % n], v1); };
      for (let i = 0; i < (two ? 2 : 1); i++) {
        const m = muz(P.gun++).clone(), dd = dmg / (two ? 2 : 1); let d = dir; if (this.aimOk && this.lead) d = v2.subVectors(this.lead, m).normalize(); else d = v2.copy(P.dir).multiplyScalar(700).add(P.pos).sub(m).normalize(); d = d.clone(); d.x += rand(-1, 1) * W.spread; d.y += rand(-1, 1) * W.spread; d.z += rand(-1, 1) * W.spread; d.normalize();
        if (W.beam) { const e = m.clone().addScaledVector(d, 1300); const hit = this.ray(m, d, 1300, 5, dd, 1); if (this.range) { this.range.shots++; if (hit) this.range.bh++; } this.fx.beam(m, e, 1.5, '#57e6ff', .24); this.fx.ring(m, 26, '#9ff2ff', .22); this.shake += .05; }
        else this.shoot(m, d, { spd: W.spd + P.spd * .6, dmg: dd, team: 0, src: P, len: W.laser ? 20 : W.splash ? 9 : 13, w: (W.laser ? .8 : W.splash ? 1.7 : .75) * (1 + P.size / 120), hex: W.laser ? '#63f0c8' : W.splash ? '#ffc04a' : '#ffe08a', splash: W.splash || 0, r: 3.4, life: W.laser ? 1.1 : 1.5, pri: 1 });
        this.fx.add(m.x, m.y, m.z, P.vel.x, P.vel.y, P.vel.z, .06, 7, 3, 1, .86, .5, .9, 1, 0);
      }
      this.muz = 1; AK.audio.play(this.o.spec.pri);
    }
    ray(p, d, L, pad, dmg, one) { let any = false; for (const u of this.E.slice()) { v1.subVectors(u.pos, p); const t = clamp(v1.dot(d), 0, L); v2.copy(p).addScaledVector(d, t); if (u.parts) { let h = false; for (const q of u.parts) if (q.hp > 0) { v3.subVectors(q.pos, p); const tt = clamp(v3.dot(d), 0, L); v3.copy(p).addScaledVector(d, tt); if (v3.distanceTo(q.pos) < 10 + pad) { this.hitPart(u, q, dmg, q.pos); h = true; break; } } if (h) continue; } let ok = false; for (let k = -2; k <= 2 && !ok; k++) ok = u.hit(v3.copy(p).addScaledVector(d, clamp(t + k * u.rad * .22, 0, L)), pad); if (ok) { any = true; this.damage(u, dmg, this.P, v2.copy(p).addScaledVector(d, t), { big: one }); this.fx.spark(v2, one ? 12 : 3, 50, '#9ff2ff', 1.8); } } return any; }
    targets() { const P = this.P; return this.E.filter(e => e.alive && (!e.hide || (this.spcOn > 0 && this.o.spec.spc === 'rad'))).map(e => { const d = e.pos.distanceTo(P.pos); v1.subVectors(e.pos, P.pos); return { e, d, a: v1.angleTo(P.dir) }; }).filter(q => q.d < 1500).sort((a, b) => a.a * 700 + a.d - (b.a * 700 + b.d)); }
    fireSec() {
      const P = this.P, s = this.o.spec, kind = s.sec, n = s.secN; if (this.sec < 1 && kind !== 'jet') { AK.audio.play('no'); return; } if (kind === 'jet') { if (!this.cap.go()) { AK.audio.play('no'); this.o.ui.hint(`隊長機はあと${Math.ceil(this.cap.wait)}秒で直る`); } return; } const L = this.targets(), dmg = this.secItem * P.atk; if (kind !== 'emp' && kind !== 'rkt' && !L.length) { AK.audio.play('no'); this.o.ui.hint('ねらえる敵がいません'); return; }
      this.sec--; const T = L.filter(q => q.a < 1.1); const t0 = this.tgt || (L[0] && L[0].e); AK.audio.play(kind === 'bmb' ? 'bomb' : kind === 'emp' ? 'emp' : 'msl');
      const side = i => { const k = (i % 2 ? 1 : -1) * (.35 + .25 * Math.floor(i / 2) % 1); return v1.set(k * P.h.x * 1.1, -P.h.y * .6, 0).applyQuaternion(P.q).add(P.pos).clone(); };
      if (kind === 'msl') for (let i = 0; i < n; i++) this.later(i * .07, () => this.missile(side(i), v2.copy(P.dir).add(v3.set(rand(-.14, .14), -.12, rand(-.14, .14))), { tgt: this.lock >= 1 || !T.length ? (i < 2 || !T[i >> 1] ? t0 : T[i % Math.min(T.length, 4)].e) : (T[i % T.length].e), dmg, team: 0, src: P, spd: P.spd + 90, turn: 3.1 }));
      if (kind === 'vls') for (let i = 0; i < n; i++) this.later(i * .05, () => this.missile(v1.set(rand(-.4, .4) * P.h.x, P.h.y, rand(-.5, .5) * P.h.z).applyQuaternion(P.q).add(P.pos), v2.set(rand(-.4, .4), 1, rand(-.4, .4)).addScaledVector(P.dir, .9), { tgt: (T.length ? T[i % T.length] : L[i % L.length]).e, dmg, team: 0, src: P, spd: P.spd + 40, turn: 3.4, arm: .35, t: 7 }));
      if (kind === 'rkt') { const d = this.aimAt(P.pos, .24).clone(); for (let i = 0; i < n; i++) this.later(i * .05, () => this.missile(side(i), v2.copy(this.state === 'play' && this.tgt ? this.aimAt(P.pos, .24) : d).add(v3.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(.022)), { dmg, team: 0, src: P, spd: P.spd + 240, top: 520, turn: 0, t: 2.6, splash: 24, kind: 'r', sz: .8 })); }
      if (kind === 'bmb') for (let i = 0; i < n; i++) this.later(i * .1, () => this.missile(v1.set(rand(-.3, .3) * P.h.x, -P.h.y, 0).applyQuaternion(P.q).add(P.pos), v2.copy(P.dir).add(v3.set(rand(-.06, .06), -.3, rand(-.06, .06))), { tgt: T.length ? T[i % Math.min(T.length, 3)].e : t0, dmg, team: 0, src: P, spd: P.spd + 30, top: 250, turn: 2.1, t: 8, splash: 60, kind: 'b', sz: 1.5, prox: 18 }));
      if (kind === 'swm') for (let i = 0; i < n; i++) this.later(i * .12, () => { const m = this.missile(side(i), v2.copy(P.dir).add(v3.set(rand(-.5, .5), rand(0, .4), 0)), { tgt: L[i % L.length].e, dmg, team: 0, src: P, spd: P.spd + 40, top: 215, turn: 2.8, t: 10.5, kind: 's' }); if (m) { m.cd = rand(.4, .9); m.off = new V3(rand(-1, 1), rand(-.3, 1), rand(-1, 1)).normalize().multiplyScalar(60); } });
      if (kind === 'emp') this.emp(P.pos, 460, dmg, 3.2);
    }
    emp(p, r, d, st) { this.fx.ring(p, r * .9, '#7fe6ff', .9); this.fx.ring(p, r * .6, '#ffffff', .6); for (const u of this.E.slice()) if (u.pos.distanceTo(p) < r + u.rad) { u.stun = Math.max(u.stun, u.kind === 'boss' ? st * .6 : st); if (u.ali < 1) { u.ali = 1; u.hide = false; u.ct = -6; } this.damage(u, d, this.P, u.pos, { big: 1 }); } for (const m of this.mis) if (m.team && m.p.distanceTo(p) < r) { m.t = 0; this.fx.spark(m.p, 6, 20, '#8fe8ff'); } this.bul = this.bul.filter(b => !b.team || b.p.distanceTo(p) > r); }
    fireSpc() {
      if (this.spc < 1 || this.spcOn > 0) { AK.audio.play('no'); return; } const s = this.o.spec.spc, S = AK.SPC[s], P = this.P; this.spc = 0; this.spcOn = S.t; AK.audio.play('spc'); this.o.ui.say(S.name, 'spc'); this.fx.ring(P.pos, 90, '#ffffff', .5);
      if (s === 'bar') { const N = 26; for (let i = 0; i < N; i++) this.later(.05 + i * .085, () => { const T = this.targets(); this.missile(v1.set((i % 2 ? 1 : -1) * P.h.x * .7, 0, 0).applyQuaternion(P.q).add(P.pos), v2.copy(P.dir).add(v3.set(rand(-.7, .7), rand(-.1, .8), rand(-.7, .7))), { tgt: T.length ? T[i % T.length].e : null, dmg: P.atk * 3, team: 0, src: P, spd: P.spd + 80, turn: 3.6, splash: 20 }); AK.audio.play('msl'); }); }
      if (s === 'emp') { this.emp(P.pos, 2600, P.atk * 14, 4.5); AK.audio.play('emp'); } if (s === 'rep') this.heal = 4; if (s === 'rad') { for (const u of this.E) { u.ali = 1; u.hide = false; u.ct = -9; } }
      if (s === 'beam') { this.sb = this.fx.beam(P.pos, P.pos.clone().addScaledVector(P.dir, 1400), 15, '#62e4ff', S.t); this.sb.hold = true; this.sbT = 0; AK.audio.play('big'); }
    }
    later(t, f) { (this.q = this.q || []).push([this.time + t, f]); }

    /* ---- 敵の考え ---- */
    seek(u) { // 狙う相手を決める
      const P = this.P, hidden = this.spcOn > 0 && this.o.spec.spc === 'ste'; if (u.bomber && this.prot && this.prot.alive) return this.prot; const L = this.A.filter(a => a.alive && !(a === P && hidden)); if (!L.length) return null; let b = null, bd = 1e9; for (const a of L) { const d = a.pos.distanceTo(u.pos) * (a === P ? .8 : a === this.prot ? 1.15 : 1.25) * (1 + rand(0, .3)); if (d < bd) { bd = d; b = a; } } return b;
    }
    ground(u, m = 46) { const a = Math.max(this.world.height(u.pos.x, u.pos.z), this.world.height(u.pos.x + u.dir.x * 130, u.pos.z + u.dir.z * 130), this.world.floor); if (u.pos.y < a + m + u.h.y) { u.iy = -1; if (u.pos.y < a + 8 + u.h.y) u.pos.y = a + 8 + u.h.y; } }
    eshot(u, p, t, sprd, spd = 250, o = {}) { const d = t.pos.distanceTo(p), lead = v1.copy(t.vel).multiplyScalar(d / spd * (o.lead ?? .7)).add(t.pos); lead.x += rand(-1, 1) * sprd * d; lead.y += rand(-1, 1) * sprd * d; lead.z += rand(-1, 1) * sprd * d; v2.subVectors(lead, p).normalize(); this.shoot(p, v2, { spd, dmg: (o.dmg || 3.6) * u.atk, team: 1, src: u, len: 8, w: o.w || 2, hex: '#ff6b3d', life: 4, r: 1.6 }); }
    airAI(u, dt) {
      u.tt -= dt; if (u.tt < 0 || !u.tgt || !u.tgt.alive) { u.tt = rand(2, 4); u.tgt = this.seek(u); } const t = u.tgt, r = Math.hypot(u.pos.x, u.pos.z);
      if (u.cloak) { u.ct = (u.ct ?? rand(-3, 0)) + dt; const c = u.ct > 0 && u.ct < 5; if (u.ct > 9) u.ct = 0; u.ali = damp(u.ali, c ? .16 : 1, 3, dt); u.hide = c && u.ali < .4; }
      if (u.stun > 0) { u.stun -= dt; u.ix = Math.sin(this.time * 3 + u.seed) * .5; u.iy = .15; u.spd = damp(u.spd, u.baseSpd * .6, 2, dt); this.ground(u); u.fly(dt); return; }
      u.mt -= dt; u.spd = damp(u.spd, u.baseSpd * (u.mode === 'ext' ? 1.16 : 1), 1.4, dt);
      if (!t) { u.ix = Math.sin(this.time * .5 + u.seed) * .5; u.iy = 0; }
      else if (u.bomber) { const d = u.pos.distanceTo(t.pos); v3.copy(t.pos); v3.y += 90 + u.h.y; if (d > 260) u.mode = u.mode === 'out' && d < 620 ? 'out' : 'bomb'; else if (d < 120) { u.mode = 'out'; } if (u.mode === 'out') { u.ix = .25; u.iy = 0; } else u.steer(v3, 2); u.cd -= dt; if (d < 330 && u.cd < 0) { u.cd = .55; this.missile(v1.copy(u.pos).add(v2.set(0, -u.h.y - 2, 0)), v2.subVectors(t.pos, u.pos).normalize(), { tgt: t, dmg: 9 * u.atk * (u.big ? 1.6 : 1), team: 1, src: u, spd: 90, top: 190, turn: 1.6, kind: 'b', sz: 1.3, splash: 20, t: 6 }); } }
      else {
        const d = u.pos.distanceTo(t.pos); let a = 9;
        if (u.mode === 'ext') { u.steer(u.way, 2); if (u.mt < 0) u.mode = 'att'; }
        else { v3.copy(t.vel).multiplyScalar(d / 420).add(t.pos); a = u.steer(v3, 2.4); if (d < 95 + u.size + t.size * .6) { u.mode = 'ext'; u.mt = rand(1.7, 3.2); u.way = u.pos.clone().addScaledVector(u.dir, 420).add(v1.set(rand(-260, 260), rand(-40, 190), rand(-260, 260))); } }
        // 追われているときは左右にゆれる
        if (t === this.P && this.tgt === u && v1.subVectors(u.pos, this.P.pos).angleTo(this.P.dir) < .3 && d < 420) { u.ix = clamp(u.ix + Math.sin(this.time * 1.7 + u.seed * 3) * (u.ace ? 1.1 : .7), -1, 1); u.iy = clamp(u.iy + Math.sin(this.time * 1.1 + u.seed) * .5, -1, 1); }
        this.gunAI(u, t, d, a, dt);
      }
      if (r > AK.MAPR) u.steer(v3.set(0, u.pos.y, 0), 2); if (u.pos.y > 1100) u.iy = .5; this.ground(u, u.team ? 46 : 36); u.fly(dt);
    }
    gunAI(u, t, d, a, dt) {
      u.cd -= dt; const foe = u.team === 1;
      if (u.burst > 0) { u.bt -= dt; if (u.bt < 0) { u.bt = .11; u.burst--; const gs = u.sh.guns, p = gs.length ? u.at(gs[u.gun++ % gs.length], new V3()) : u.pos.clone(); if (foe) this.eshot(u, p, t, .022, 270); else { v1.copy(t.vel).multiplyScalar(d / 620).add(t.pos).sub(p).normalize(); v1.x += rand(-.02, .02); v1.y += rand(-.02, .02); this.shoot(p, v1, { spd: 620, dmg: u.atk * 1.5, team: 0, src: u, len: 11, w: .8, hex: '#a8e6ff', r: 3.4 }); } } }
      else if (a < .24 && d < 640 && u.cd < 0) { const busy = foe && t === this.P && this.E.filter(e => e.burst > 0 && e.tgt === this.P).length >= 2 + Math.floor(this.n / 6); if (!busy) { u.burst = foe ? (u.ace ? 6 : 4) : 6; u.cd = foe ? rand(1.5, 2.9) * (u.ace ? .6 : 1) : rand(.7, 1.2); } }
      if (foe && u.msl && this.n > 1) { u.mcd -= dt; if (u.mcd < 0 && d > 240 && d < 900 && a < .7) { u.mcd = rand(10, 17) * (u.ace ? .6 : 1); if (this.mis.filter(m => m.team && m.tgt === this.P).length < 2 + this.n / 7) this.missile(u.pos, u.dir, { tgt: t, dmg: 13 * u.atk, team: 1, src: u, spd: 120, top: 215 + this.n * 2, turn: 1.25, t: 6.5 }); } }
      if (u.big) this.turretAI(u, dt, 1 + Math.floor(this.n / 9));
    }
    turretAI(u, dt, n) { u.tcd = (u.tcd ?? 1) - dt; if (u.tcd > 0) return; u.tcd = rand(.9, 1.5); const L = this.A.filter(a => a.alive && a.pos.distanceTo(u.pos) < 620 && !(a === this.P && this.spcOn > 0 && this.o.spec.spc === 'ste')); if (!L.length) return; for (let i = 0; i < n; i++) { const gs = u.sh.guns, p = gs.length ? u.at(pick(gs), new V3()) : u.pos.clone(); this.eshot(u, p, pick(L), .042, 230); } }
    groundAI(u, dt) {
      if (u.kind === 'naval') u.pos.y = u.h.y * .28 + Math.sin(this.time * .8 + u.seed) * 1.2;
      if (u.stun > 0) { u.stun -= dt; return; } if (u.spec.id === 'G02') { u.yaw += dt * .6; u.orient(); return; } u.tt -= dt; if (u.tt < 0 || !u.tgt || !u.tgt.alive) { u.tt = 2; u.tgt = this.seek(u); } const t = u.tgt; if (!t) return; const d = t.pos.distanceTo(u.pos);
      v1.subVectors(t.pos, u.pos); const y = Math.atan2(-v1.x, -v1.z); if (u.kind === 'ground') { u.yaw += clamp(angDiff(y, u.yaw), -dt, dt); u.orient(); }
      u.cd -= dt; if (u.burst > 0) { u.bt -= dt; if (u.bt < 0) { u.bt = .13; u.burst--; const gs = u.sh.guns, p = gs.length ? u.at(gs[u.gun++ % gs.length], new V3()) : v1.copy(u.pos).add(v2.set(0, u.h.y, 0)).clone(); this.eshot(u, p, t, .025, 240); } } else if (u.cd < 0 && d < 760) { u.cd = rand(2, 3.4); if (u.spec.id === 'G03' || (u.spec.id === 'M14' && Math.random() < .4)) { u.cd = rand(6, 9); this.missile(v1.copy(u.pos).add(v2.set(0, u.h.y + 3, 0)), v2.set(0, 1, 0).add(v3.subVectors(t.pos, u.pos).normalize()), { tgt: t, dmg: 12 * u.atk, team: 1, src: u, spd: 90, top: 205, turn: 1.35, t: 7 }); } else u.burst = u.kind === 'naval' ? 5 : 4; }
    }
    bossAI(u, dt) {
      const P = this.P; u.stun = Math.max(0, u.stun - dt); for (const q of u.parts) { u.at(q.p, q.pos); q.flash = Math.max(0, q.flash - dt * 4); if (q.hp <= 0 && Math.random() < dt * 5) this.fx.smoke(q.pos, 7, 1.3, .15); }
      const a = Math.atan2(u.pos.z, u.pos.x) + .32, R = 620, g = Math.max(this.world.height(u.pos.x, u.pos.z), this.world.floor); v3.set(Math.cos(a) * R, Math.max(g + 200, 330) + Math.sin(this.time * .2) * 40, Math.sin(a) * R); u.steer(v3, 1.2); u.spd = damp(u.spd, u.stun > 0 ? 6 : u.baseSpd, 1, dt); u.fly(dt);
      const hid = this.spcOn > 0 && this.o.spec.spc === 'ste'; if (u.stun > 0 || this.state !== 'play') return; const L = this.A.filter(x => x.alive && !(x === P && hid)); if (!L.length) return; const rage = u.hp < u.max * .45;
      for (const q of u.parts) { if (q.hp <= 0) continue; q.cd -= dt; if (q.cd < 0) { const t = Math.random() < .75 && !hid ? P : pick(L); if (t.pos.distanceTo(q.pos) < 950) { q.cd = rand(1.9, 3.1) * (rage ? .7 : 1); for (let i = 0; i < 3; i++) this.later(i * .13, () => u.alive && q.hp > 0 && this.eshot(u, q.pos, t, .016, 255)); } else q.cd = .5; } }
      u.bt2 -= dt; if (u.bt2 < 0) { const c = u.pat.filter(x => x !== 'aim'), k = c.length ? c[(u.pi = (u.pi || 0) + 1) % c.length] : 'aim'; u.bt2 = rage ? 5.5 : 8; const t = hid ? pick(L) : P;
        if (k === 'msl') { const n = 3 + Math.floor(this.n / 5); for (let i = 0; i < n; i++) this.later(i * .18, () => u.alive && this.missile(v1.set(rand(-.5, .5) * u.h.x, u.h.y, rand(-.5, .5) * u.h.z).applyQuaternion(u.q).add(u.pos), v2.set(rand(-.6, .6), 1, rand(-.6, .6)), { tgt: t, dmg: 11 * u.atk, team: 1, src: u, spd: 90, top: 215, turn: 1.25, arm: .5, t: 7.5 })); this.o.ui.hint('ミサイルが来る。回避でふりきれ'); }
        if (k === 'ring') { const N = this.hi ? 34 : 24; for (let w = 0; w < (rage ? 3 : 2); w++) this.later(w * .7, () => { if (!u.alive) return; v3.subVectors(t.pos, u.pos).normalize(); const bx = new V3().crossVectors(v3, UP).normalize(), by = new V3().crossVectors(bx, v3); const f = v3.clone(); for (let i = 0; i < N; i++) { const g = i / N * 6.283, s = .10 + .16 * (i % 3) + w * .05; v2.copy(f).addScaledVector(bx, Math.cos(g) * s).addScaledVector(by, Math.sin(g) * s).normalize(); this.shoot(v1.copy(u.pos).addScaledVector(v2, u.rad * .5), v2, { spd: 165, dmg: 4 * u.atk, team: 1, src: u, len: 7, w: 4.2, hex: '#ff4f7a', life: 6.5, r: 2.4 }); } }); }
        if (k === 'spawn' && this.E.length < 7) { const ids = this.n < 8 ? ['M29', 'M11'] : this.n < 17 ? ['M28', 'M08', 'D19'] : ['D17', 'D16']; for (let i = 0; i < 2 + (this.n > 10); i++) { const e = this.spawn(pick(ids)); e.pos.copy(u.pos).add(v1.set((i - 1) * 30, 40, 0)); e.pay *= .35; e.hp = e.max *= .6; } this.o.ui.hint('子機が発進した'); }
        if (k === 'beam') { this.tele.push({ u, t: 0, d: v1.subVectors(t.pos, u.pos).normalize().clone(), tgt: t }); this.o.ui.say('ビーム注意', 'warn'); AK.audio.play('alert'); } }
    }
    beams(dt) { // ボスのビーム: 1.6秒の予告線 → 発射
      for (let i = this.tele.length - 1; i >= 0; i--) { const b = this.tele[i], u = b.u; if (!u.alive || u.stun > 0) { if (b.fx) b.fx.life = .05; this.tele.splice(i, 1); continue; } b.t += dt; const s = v1.copy(u.dir).multiplyScalar(u.h.z * .55).add(u.pos).clone(); if (b.t < 1.35 || b.t > 1.7) { v2.subVectors(b.tgt.pos, s).normalize(); b.d.lerp(v2, 1 - Math.exp(-dt * (b.t < 1.35 ? 6 : .42))).normalize(); } const e = s.clone().addScaledVector(b.d, 1500);
        if (!b.fx) { b.fx = this.fx.beam(s, e, .9, '#ff3b2e', 1.7); b.fx.hold = true; } if (b.t > 1.7 && !b.on) { b.on = true; b.fx.life = .01; b.fx = this.fx.beam(s, e, 13, '#ff6a3c', 2.1); b.fx.hold = true; AK.audio.play('big'); this.shake += .5; } b.fx.set(s, e); if (!b.on) b.fx.life = Math.max(b.fx.life, .9);
        if (b.on) for (const a of this.A) { if (!a.alive) continue; v1.subVectors(a.pos, s); const t = v1.dot(b.d); if (t > 0 && v1.addScaledVector(b.d, -t).length() < 12 + a.h.y + a.h.x * .25) { b.h = (b.h || 0) - dt; if (b.h < 0) { b.h = .12; this.damage(a, 5.5 * u.atk, u, a.pos); } } } if (b.t > 3.7) { b.fx.life = .12; this.tele.splice(i, 1); } } }

    /* ---- 弾とミサイル ---- */
    projectiles(dt) {
      for (let i = this.bul.length - 1; i >= 0; i--) { const b = this.bul[i]; if (!b) continue; b.t -= dt; b.p.addScaledVector(b.v, dt); let dead = b.t <= 0; if (!dead) { const L = b.team ? this.A : this.E; for (const u of L) { if (!u.alive) continue; if (u.parts) { let h = false; for (const q of u.parts) if (q.hp > 0 && q.pos.distanceToSquared(b.p) < (11 + b.r) ** 2) { if (b.src === this.P) this.hitPart(u, q, b.dmg, b.p); else { q.hp -= b.dmg; } this.fx.spark(b.p, 3, 26, '#ffd27a'); h = true; break; } if (h) { dead = true; break; } } if (u.hit(b.p, b.r * (b.team ? 1 : 1.5))) { dead = true; if (b.pri && this.range) this.range.bh++; this.damage(u, b.dmg, b.src, b.p); this.fx.spark(b.p, b.sp ? 7 : 3, 30, b.team ? '#ff9a6a' : '#ffe09a', 1.5); if (b.sp) { this.fx.add(b.p.x, b.p.y, b.p.z, 0, 0, 0, .3, 9, 22, 1, .7, .3, .9, 1, 0); this.splash(b.p, b.sp, b.dmg * .5, b.src, b.team, u); } break; } } if (!dead && b.p.y < 420 && b.p.y < this.world.height(b.p.x, b.p.z)) { dead = true; if (Math.random() < .5) this.fx.add(b.p.x, b.p.y, b.p.z, 0, 9, 0, .5, 3, 10, .8, .76, .68, .6, 0, 1); } } if (dead && b.pri && this.range) this.range.shots++; if (dead && this.bul[i] === b) { this.bul[i] = this.bul[this.bul.length - 1]; this.bul.pop(); } else if (!dead) this.fx.bullet(b.p, b.d, b.len, b.w, b.hex); }
      const M4 = this.M4 || (this.M4 = new THREE.Matrix4()), sc = v4; let n = 0, k = 0, w = 0;
      for (let i = this.mis.length - 1; i >= 0; i--) { const m = this.mis[i]; if (!m) continue; m.t -= dt; m.arm -= dt; let boom = m.t <= 0;
        if (m.tgt && !m.tgt.alive) { if (!m.team) { const T = this.E; let b = null, bd = 700; for (const e of T) { const d = e.pos.distanceTo(m.p); if (d < bd && !e.hide) { bd = d; b = e; } } m.tgt = b; } else m.tgt = null; }
        const t = m.tgt; if (t && m.arm <= 0) { v1.copy(t.kind === 'boss' ? this.aimBoss(t, m, v2) : t.pos); if (m.kind === 's' && m.t > 2.2) v1.add(m.off); v1.addScaledVector(t.vel, Math.min(1, m.p.distanceTo(t.pos) / m.spd) * .8).sub(m.p).normalize(); const a = m.d.angleTo(v1); if (a > 1e-3) m.d.lerp(v1, Math.min(1, m.turn * dt / a)).normalize(); }
        m.spd = Math.min(m.top, m.spd + (m.kind === 'b' ? 90 : 190) * dt); m.p.addScaledVector(m.d, m.spd * dt); if (m.kind === 'b' && !t) m.d.y -= dt * .7;
        if (m.kind === 's' && t) { m.cd -= dt; if (m.cd < 0 && m.p.distanceTo(t.pos) < 330) { m.cd = .55; v1.copy(t.vel).multiplyScalar(.25).add(t.pos).sub(m.p).normalize(); this.shoot(m.p, v1, { spd: 640, dmg: m.dmg * .05, team: 0, src: m.src, len: 9, w: .6, hex: '#9fe9ff', r: 3 }); } }
        const L = m.team ? this.A : this.E; if (!boom) for (const u of L) if (u.alive && u.hit(m.p, 3.5 + m.prox)) { if (u === this.P && this.ev > 0) continue; boom = true; this.damage(u, m.dmg * (m.kind === 's' ? .35 : m.kind === 'r' && u.kind !== 'air' ? 1.5 : 1), m.src, m.p, { big: 1 }); if (u.parts) for (const q of u.parts) if (q.hp > 0 && q.pos.distanceTo(m.p) < 16 + m.sp) { this.hitPart(u, q, m.dmg * .8, q.pos); break; } this.splash(m.p, m.sp, m.dmg * .6, m.src, m.team, u); break; }
        if (!boom && m.p.y < 480 && m.p.y < this.world.height(m.p.x, m.p.z)) { boom = true; this.splash(m.p, m.sp + 8, m.dmg * .8, m.src, m.team); }
        if (boom) { this.fx.boom(m.p, m.kind === 's' ? 3 : m.kind === 'b' ? 11 : 6); AK.audio.play('boom', .4); if (this.mis[i] === m) { this.mis[i] = this.mis[this.mis.length - 1]; this.mis.pop(); } continue; }
        m.s -= dt; if (m.s < 0 && m.kind !== 's') { m.s = m.kind === 'r' ? .05 : .034; this.fx.add(m.p.x, m.p.y, m.p.z, 0, 0, 0, m.kind === 'r' ? .35 : .8, 1.7 * m.sz, 4.8 * m.sz, m.team ? .96 : .96, m.team ? .74 : .96, m.team ? .66 : .97, .6, 0, 1); }
        if (m.kind !== 'b') this.fx.add(m.p.x - m.d.x * 2, m.p.y - m.d.y * 2, m.p.z - m.d.z * 2, 0, 0, 0, .05, 5 * m.sz, 4, 1, .7, .3, .8, 1, 0);
        q1.setFromUnitVectors(FWD, m.d); const g = m.kind === 's' ? 1.5 : 1.25 * m.sz; M4.compose(m.p, q1, sc.set(g, g, g)); if (m.kind === 's') { if (k < 60) this.dm.setMatrixAt(k++, M4); } else if (n < 130) this.mm.setMatrixAt(n++, M4); if (m.team && t === this.P) { w = Math.max(w, 1 - m.p.distanceTo(this.P.pos) / 900); } }
      this.mm.count = n; this.dm.count = k; this.mm.instanceMatrix.needsUpdate = true; this.dm.instanceMatrix.needsUpdate = true; this.warn = w; if (w > .05) AK.audio.play('warn');
    }
    aimBoss(t, m, out) { const L = t.parts.filter(q => q.hp > 0); if (!L.length) return out.copy(t.pos); m.pi = m.pi ?? Math.floor(Math.random() * 99); return out.copy(L[m.pi % L.length].pos); }

    /* ---- 自機 ---- */
    player(dt) {
      const P = this.P, I = AK.input, st = this.st, s = this.o.spec; I.poll(); if (this.o.bot) this.o.bot(this, I, dt);
      const over = this.spcOn > 0 && s.spc === 'over'; let ix = I.x, iy = I.y;
      // 旋回アシスト: スティックを大きく倒していないとき、狙いの方へゆるく寄せる
      if (this.o.assist && this.tgt && this.tgt.alive && this.lead) { const k = 1 - clamp(Math.hypot(ix, iy) * 1.5, 0, 1); v1.subVectors(this.lead, P.pos); const a = v1.angleTo(P.dir); if (a < .42 && k > 0) { const y = Math.atan2(-v1.x, -v1.z), p = Math.atan2(v1.y, Math.hypot(v1.x, v1.z)); ix += clamp(-angDiff(y, P.yaw) * 2.6, -.55, .55) * k; iy += clamp(-(p - P.pitch) * 2.6, -.55, .55) * k; } }
      const wb = I.boost && this.boost > .02 && !this.bl; if (I.boost && this.boost <= .02) this.bl = true; if (!I.boost || this.boost > .35) this.bl = false; this.boost = clamp(this.boost + (wb ? -dt / 4.5 : dt / 6), 0, 1); P.boostK = damp(P.boostK, wb ? 1 : over ? .5 : 0, 5, dt); P.spd = st.spd * (1 + P.boostK * .95) * (over ? 1.15 : 1);
      if (I.take('evade') && this.evCd <= 0) { this.ev = .75; this.evCd = 2.4; this.evd = ix < -.12 ? -1 : ix > .12 ? 1 : (Math.random() < .5 ? -1 : 1); AK.audio.play('evade'); for (const m of this.mis) if (m.team && m.tgt === P && m.p.distanceTo(P.pos) < 420) { m.tgt = null; m.t = Math.min(m.t, 1.2); } }
      if (this.ev > 0) { this.ev -= dt; const t = 1 - Math.max(0, this.ev) / .75; P.evr = this.o.spec.ship ? -this.evd * .3 * Math.sin(t * Math.PI) : -this.evd * Math.PI * 2 * (1 - (1 - t) * (1 - t)); v1.set(1, 0, 0).applyAxisAngle(UP, P.yaw); P.pos.addScaledVector(v1, this.evd * 92 * (1 - t) * dt * 1.6); if (this.ev <= 0) { P.evr = 0; P.roll -= 0; P.rollFix = 1; } } this.evCd -= dt;
      P.ix = clamp(ix, -1, 1); P.iy = clamp(iy, -1, 1);
      const r = Math.hypot(P.pos.x, P.pos.z); if (r > AK.MAPR) { const o = (r - AK.MAPR) / 500; P.steer(v3.set(0, P.pos.y, 0), 1.6); if (o > .02) this.o.ui.hint('作戦区域の外です。自動で戻ります'); } if (P.pos.y > 1150) P.iy = Math.max(P.iy, .4);
      if (this.ev > 0) { const keep = P.roll; P.fly(dt); P.roll = P.evr - P.rx; void keep; P.orient(); } else { if (P.rollFix) { P.roll = ((P.roll + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; P.rollFix = 0; } P.fly(dt); }
      // 地面
      const h = Math.max(this.world.height(P.pos.x, P.pos.z), this.world.floor), m = P.h.y + 5, la = s.ship ? 130 : 90, ahead = Math.max(this.world.height(P.pos.x + P.dir.x * la, P.pos.z + P.dir.z * la), this.world.floor), lift = P.pos.y < ahead + m + 16 && P.pitch < .5 && this.world.id !== 'city' ? 1.5 : 0; P.lift = s.ship ? damp(P.lift || 0, lift, 5, dt) : lift; P.pitch += P.lift * dt;   // 空母はゆっくり機首を上げる
      if (P.pos.y < h + m) { const wall = h + m - P.pos.y > 24; P.pos.y = wall ? P.pos.y : h + m; if (wall) { P.pos.addScaledVector(P.dir, -P.spd * dt * 1.5); P.pos.y += 90 * dt; P.pitch = Math.min(1.1, P.pitch + dt * 4); } else P.pitch = Math.max(P.pitch, .12); this.gcd = (this.gcd || 0) - dt; if (this.gcd <= 0) { this.gcd = .6; this.damage(P, P.max * (wall ? .05 : .03), null, P.pos); this.fx.spark(v1.copy(P.pos).add(v2.set(0, -P.h.y, 0)), 14, 40, '#ffd27a', 2); } }
      // 敵との接触
      for (const e of this.E) if (e.alive && e.hit(P.pos, P.h.y + 3)) { if (e.kind === 'boss' || e.big || e.kind !== 'air') { v1.subVectors(P.pos, e.pos).normalize(); P.pos.addScaledVector(v1, 120 * dt); } this.ccd = (this.ccd || 0) - dt; if (this.ccd <= 0) { this.ccd = .7; if (e.kind !== 'tgt') this.damage(P, P.max * .07, e, P.pos); if (e.kind !== 'boss') this.damage(e, P.atk * 6, P, e.pos, { big: 1 }); } }
      // 標的とロック
      const L = this.targets(); this.tl = (this.tl || 0) - dt; if (I.take('next') && L.length > 1) { const i = L.findIndex(q => q.e === this.tgt), c = L.filter(q => q.a < 1.5); this.tgt = (c[(c.findIndex(q => q.e === this.tgt) + 1) % Math.max(1, c.length)] || L[(i + 1) % L.length]).e; this.tl = 4; this.lock = 0; AK.audio.play('tap'); }
      if (!this.tgt || !this.tgt.alive || this.tgt.hide) { this.tgt = L[0] ? L[0].e : null; this.lock = 0; } else if (this.tl <= 0 && L[0] && L[0].e !== this.tgt) { const c = L.find(q => q.e === this.tgt); if (!c || (L[0].a < .35 && c.a > L[0].a + .3)) { this.tgt = L[0].e; this.lock = 0; this.tl = .6; } }
      if (this.tgt) { const c = L.find(q => q.e === this.tgt), ok = c && c.a < .5 && c.d < 1050, p = this.lock; this.lock = clamp(this.lock + (ok ? dt / .7 : -dt / .4), 0, 1); if (p < 1 && this.lock >= 1) AK.audio.play('lock'); } else this.lead = null;
      // 武器
      if (this.range || AK.adm('ammo')) { this.sec = this.secMax; this.boost = 1; if (this.spcOn <= 0) this.spc = 1; }
      this.firePri(dt); if (this.sec < this.secMax) { this.secT += dt * (over ? 1.6 : 1); if (this.secT >= this.secCd) { this.secT = 0; this.sec++; } } if (this.deck) { const D = this.deck, K = this.cap; if (!K.on) { this.sec = K.ok ? 1 : 0; this.secT = this.secCd * (1 - Math.max(0, K.wait) / 20); } if (I.take('alt')) { if (K.on) return K.home(); if (!D.launch()) { AK.audio.play('no'); this.o.ui.hint('艦載機がもどるまで待とう'); } } } if (I.take('sec')) this.fireSec(); this.spc = this.spcOn > 0 ? 0 : Math.min(1, this.spc + dt / (AK.SPC[s.spc].cd * 1.5)); if (I.take('spc')) this.fireSpc();
      if (s.tur && this.E.length) { this.turT -= dt; if (this.turT <= 0) { this.turT = .5 / s.tur; const T = L.filter(q => q.d < 720); if (T.length) { const t = pick(T.slice(0, 3)).e, gs = P.sh.guns, p = gs.length ? P.at(pick(gs), new V3()) : P.pos.clone(); v1.copy(t.vel).multiplyScalar(p.distanceTo(t.pos) / 560).add(t.pos).sub(p).normalize(); v1.x += rand(-.02, .02); v1.y += rand(-.02, .02); this.shoot(p, v1, { spd: 560, dmg: P.atk * .62, team: 0, src: P, len: 9, w: .7, hex: '#bfe9ff', r: 3.2 }); } } }
      if (this.spcOn > 0) { this.spcOn -= dt; if (s.spc === 'ste') P.ali = damp(P.ali, .34, 6, dt); if (s.spc === 'beam' && this.sb) { const a = P.sh.guns.length ? v1.copy(P.dir).multiplyScalar(P.h.z * .9).add(P.pos).clone() : P.pos.clone(); this.sb.set(a, a.clone().addScaledVector(P.dir, 1400)); this.shake = Math.max(this.shake, .22); this.sbT -= dt; if (this.sbT <= 0) { this.sbT = .1; this.ray(a, P.dir.clone(), 1400, 16, P.atk * 5.2); } } if (this.spcOn <= 0) { this.sb = null; } } else P.ali = damp(P.ali, 1, 6, dt);
      if (this.heal > 0) { this.heal -= dt; for (const a of this.A) if (a.alive) a.hp = Math.min(a.max, a.hp + a.max * .1125 * dt); if (Math.random() < .5) this.fx.add(P.pos.x + rand(-9, 9), P.pos.y, P.pos.z + rand(-9, 9), 0, 22, 0, .7, 2.4, 1, .4, 1, .6, .9, 1, 0); }
      this.calm += dt; if (this.calm > 5 && P.hp < P.max * .6) P.hp = Math.min(P.max * .6, P.hp + P.max * .025 * dt);
      const sh = this.spcOn > 0 && s.spc === 'shd'; this.shield.visible = sh; if (sh) { this.shield.position.copy(P.pos); this.shield.quaternion.copy(P.q); this.shield.scale.set(P.h.x * 1.35, Math.max(P.h.y * 2.4, P.h.x * .7), P.h.z * 1.3); this.shield.material.uniforms.uK.value = Math.min(1, this.spcOn * 2); }
      AK.audio.engine(true, P.boostK, clamp(P.size / 50, 0, 1));
    }
    wingAI(u, dt) { const P = this.P; if (!this.E.length || this.state !== 'play') { v3.copy(u.slot).multiplyScalar(26 + P.size * .8 + u.size * .5).applyQuaternion(P.q).add(P.pos); const d = v3.distanceTo(u.pos); v3.addScaledVector(P.dir, 90); u.steer(v3, 2.4); u.spd = P.spd * clamp(.8 + d / 160, .7, 1.7); this.ground(u); u.fly(dt); return; } if (!u.tgt || !u.tgt.alive || !u.tgt.team || u.tgt.hide) { const L = this.E.filter(e => e.alive && !e.hide); u.tgt = L.length ? L.sort((a, b) => a.pos.distanceTo(u.pos) - b.pos.distanceTo(u.pos))[Math.min(L.length - 1, u.wing - 1)] : null; u.tt = 5; } this.airAI(u, dt); }
    coinsUp(dt) { const P = this.P; for (let i = this.coins.length - 1; i >= 0; i--) { const c = this.coins[i]; c.t += dt; if (c.t < .45) { c.v.multiplyScalar(Math.exp(-dt * 2)); c.p.addScaledVector(c.v, dt); } else { v1.subVectors(P.pos, c.p); const d = v1.length(); c.p.addScaledVector(v1.normalize(), Math.min(d, (220 + c.t * 420) * dt)); if (d < 14 + P.h.x * .4 || !P.alive) { if (c.heal && P.alive) { P.hp = Math.min(P.max, P.hp + P.max * .15); this.o.ui.feed('修理キット', 0, 'good'); AK.audio.play('up'); } else AK.audio.play('coin'); this.coins.splice(i, 1); continue; } } if (c.heal) this.fx.add(c.p.x, c.p.y, c.p.z, 0, 0, 0, .05, 9, 9, .35, 1, .55, 1, 1, 0); else this.fx.add(c.p.x, c.p.y, c.p.z, 0, 0, 0, .04, 4.6, 4.6, 1, 1, 1, 1, 3, 0); } }

    /* ---- 進行 ---- */
    win() { if (this.state !== 'play') return; this.state = 'end'; this.won = true; this.et = 0; this.slow = .5; AK.audio.play('win'); AK.audio.music(null); this.o.ui.say(this.range ? 'ゴール' : '作戦成功', 'win'); this.bul = this.bul.filter(b => !b.team); this.mis = this.mis.filter(b => !b.team); }
    lose(why) { if (this.state === 'end') return; this.state = 'end'; this.won = false; this.why = why; this.et = 0; this.slow = .45; AK.audio.play('lose'); AK.audio.music(null); AK.audio.engine(false); this.o.ui.say(why, 'warn'); }
    finish() { if (this.fin) return; this.fin = true; const me = this.cap ? this.cap.C : this.P; AK.audio.engine(false); this.o.onEnd({ won: !!this.won, why: this.why, kills: this.kills, money: this.money, best: this.best, time: this.mt || 0, hpk: Math.max(0, me.hp / me.max), wave: this.wave + 1, stats: this.stats }); }
    update(rdt) {
      const dt = rdt * this.slow; this.slow = Math.min(1, this.slow + rdt * (this.state === 'end' ? .25 : .5)); this.time += dt; AK.U.uTime.value = this.time; this.fx.begin(); const P = this.P;
      if (this.q) { const r = this.q.filter(q => q[0] <= this.time); this.q = this.q.filter(q => q[0] > this.time); if (P.alive) for (const q of r) q[1](); }
      if (this.state === 'intro') { this.intro(dt); if (this.deck) { this.deck.update(dt); this.cap.update(dt); } }
      else {
        if (this.state === 'play') { this.mt = (this.mt || 0) + dt; this.ct -= dt; if (this.ct <= 0) this.combo = 0; }
        if (P.alive && !(this.cap && this.cap.busy)) { if (this.state === 'play') this.player(dt); else { P.ix = P.iy = 0; P.pitch = damp(P.pitch, .18, 1, dt); P.boostK = damp(P.boostK, 1, 2, dt); P.spd = this.st.spd * (1 + P.boostK); this.ground(P, 30); P.fly(dt); P.ali = damp(P.ali, 1, 6, dt); this.shield.visible = false; } }
        for (const u of this.A.slice()) { if (u === this.P || !u.alive || (this.cap && u === this.cap.u)) continue; if (this.cap && u === this.cap.C) this.cap.sail(dt); else if (u === this.prot) { if (u.spd) { const a = Math.atan2(u.pos.z, u.pos.x) + .4; u.steer(v3.set(Math.cos(a) * 520, Math.max(this.world.height(u.pos.x, u.pos.z), this.world.floor) + 220, Math.sin(a) * 520), 1); this.ground(u, 80); u.fly(dt); } } else this.wingAI(u, dt); }
        for (const u of this.E.slice()) { if (!u.alive) continue; if (u.kind === 'boss') this.bossAI(u, dt); else if (u.kind === 'air') this.airAI(u, dt); else if (u.kind === 'tgt') this.range.target(u, dt); else this.groundAI(u, dt); u.seen = (u.seen || 0) - dt; }
        if (this.deck) { this.deck.update(dt); this.cap.update(dt); } this.beams(dt); this.projectiles(dt); this.coinsUp(dt);
        if (this.bossDie) { const b = this.bossDie; b.dying -= dt; b.pos.y -= dt * 22; b.roll += dt * .12; b.pitch -= dt * .06; b.orient(); if (Math.random() < dt * 9) { this.fx.boom(v1.set(rand(-1, 1) * b.h.x, rand(-1, 1) * b.h.y, rand(-1, 1) * b.h.z).applyQuaternion(b.q).add(b.pos), rand(10, 22)); AK.audio.play('boom', 1.5); } if (b.dying <= 0) { this.fx.boom(b.pos, 60, { ring: 1 }); this.fx.boom(v1.copy(b.pos).addScaledVector(b.dir, b.h.z * .6), 40); this.fx.boom(v1.copy(b.pos).addScaledVector(b.dir, -b.h.z * .6), 40, { ring: 1 }); AK.audio.play('big'); this.shake = 1.4; b.remove(); this.bossDie = null; this.boss = null; this.bossDone = true; this.o.ui.boss(null); for (const e of this.E.slice()) this.kill(e, P); } }
        if (this.range) this.range.update(dt); else if (this.state === 'play' && !this.bossDie) { if (!this.E.length) { this.gap = (this.gap ?? .6) - dt; if (this.gap <= 0) { this.gap = 1.8; if (this.bossDone) this.win(); else this.nextWave(); } } }
        if (this.state === 'end') { this.et += rdt; if (this.et > (this.won ? 2.6 : 2.4)) this.finish(); }
      }
      const me = this.P; if (me.alive && me.g.visible) me.draw(dt, this.cam.position); if (this.deck) { this.deck.draw(dt, this.cam.position); this.cap.draw(dt, this.cam.position); } for (const u of this.A) if (u !== me && u.alive && u.g.visible) u.draw(dt, this.cam.position); for (const u of this.E) if (u.alive) u.draw(dt, this.cam.position); if (this.bossDie) this.bossDie.draw(dt, this.cam.position);
      this.camera(rdt, dt); this.world.update(dt, this.cam.position); this.fx.update(dt, this.cam.position, this.renderer.domElement.height);
      this.hurt = Math.max(0, this.hurt - rdt * 1.4); this.shake = Math.max(0, this.shake - rdt * 2.4); this.hm = Math.max(0, (this.hm || 0) - rdt); for (let i = this.pop.length - 1; i >= 0; i--) if ((this.pop[i].t += rdt) > .8) this.pop.splice(i, 1);
    }
    /* ポッドが割れて機体が出てくる */
    intro(dt) {
      const P = this.P, t = this.it += dt, open = 1.25, end = 2.9; P.spd = this.st.spd * .55; P.ix = P.iy = 0; P.fly(dt);
      if (this.o.spec.ship) { // 空母: 設計図の線から、艦首の方へ色がついていく
        if (!this.ship0) { this.ship0 = 1; this.pod.visible = false; AK.audio.play('open'); this.fx.ring(P.pos, P.size * 2.4, '#62eaf8', 1); } P.ud.set('uReveal', t < 1.9 ? AK.lerp(-P.sh.dim[2] * .55, P.sh.dim[2] * .55, clamp((t - .35) / 1.4, 0, 1)) : 99); P.boostK = clamp((t - 1.7) * 1.2, 0, 1); for (const a of this.A) if (a.wing) a.g.visible = t > 1.5;
      } else if (t < open) { const k = t / open; this.pod.position.copy(P.pos).add(v1.set(0, (1 - k) * (1 - k) * 120, 0)); this.pod.rotation.set(-.2 + k * .2, P.yaw, (1 - k) * 2.2); q1.copy(this.pod.quaternion); this.fx.flame(v1.set(0, 0, .5).multiplyScalar(this.pod.scale.x).applyQuaternion(q1).add(this.pod.position), q1, P.size * .16, P.size * 1.1, '#ffb45a'); if (Math.random() < .6) this.fx.smoke(v1, P.size * .16, .8, .88); }
      else { if (this.pod.visible) { this.pod.visible = false; AK.audio.play('open'); this.fx.ring(P.pos, P.size * 5, '#ffffff', .6); this.fx.ring(P.pos, P.size * 3, '#62eaf8', .8); this.fx.spark(P.pos, 30, 60, '#ffffff', 2); for (let i = 0; i < 10; i++) this.fx.smoke(v1.copy(P.pos).add(v2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(P.size * .4)), P.size * .2, 1, .92); P.g.visible = true; for (const a of this.A) if (a.wing) a.g.visible = true; } const k = clamp((t - open) / .5, 0, 1), s = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); P.g.scale.setScalar(P.scale * Math.max(.05, s)); P.ud.set('uReveal', k < 1 || t < open + 1 ? AK.lerp(-P.sh.dim[2] * .6, P.sh.dim[2] * .6, clamp((t - open - .1) / .8, 0, 1)) : 99); P.boostK = clamp((t - open - .7) * 1.4, 0, 1); }
      for (const a of this.A) if (a.wing) { v3.copy(a.slot).multiplyScalar(26 + P.size * .8 + a.size * .5).applyQuaternion(P.q).add(P.pos); a.pos.copy(v3); a.yaw = P.yaw; a.orient(); a.spd = P.spd; }
      if (this.prot && this.prot.spd) this.prot.fly(dt * .5);
      if (t > end) { P.g.scale.setScalar(P.scale); P.ud.set('uReveal', 99); this.state = 'play'; this.gap = .3; this.o.ui.ready(); this.scene.remove(this.pod); AK.audio.music('battle'); }
    }
    camera(rdt) {
      const P = this.P, c = this.cam, tall = this.asp < 1, s = P.size; this.cp = this.cp || new V3(); this.cl = this.cl || new V3();
      if (this.state === 'intro') { const t = this.it, a = P.yaw + 2.5 - clamp(t / 2.9, 0, 1) ** 2 * 2.5, d = s * (tall ? 3 : 2.3) + 10; v1.set(Math.sin(a) * d, s * .5 + 5 - t, Math.cos(a) * d).add(P.pos); const k = clamp((t - 2.1) / .8, 0, 1); this.follow(v2, v3); v1.lerp(v2, k * k * (3 - 2 * k)); this.cp.copy(v1); this.cl.copy(P.pos).lerp(v3, k * k * k); c.position.copy(this.cp); c.up.copy(UP); c.lookAt(this.cl); this.setFov(tall ? 72 : 52); return; }
      if (this.cap && this.cap.camera(c, this.asp)) return; if (this.cap && this.cap.cut) { this.cap.cut = false; this.follow(v2, v3); this.cp.copy(v2); this.cl.copy(v3); }
      if (P.alive) { if (this.won && this.state === 'end') { const a = P.yaw + .6 + this.et * .45, d = s * 2.2 + 12; v2.set(Math.sin(a) * d, s * .35 + 4, Math.cos(a) * d).add(P.pos); v3.copy(P.pos); this.cp.lerp(v2, 1 - Math.exp(-rdt * 3)); this.cl.lerp(v3, 1 - Math.exp(-rdt * 5)); } else { this.follow(v2, v3); this.cp.lerp(v2, 1 - Math.exp(-rdt * 11)); const e = this.cp.distanceTo(v2); if (e > 60) this.cp.copy(v2); this.cl.copy(v3); } } else this.cp.y += rdt * 8;
      c.position.copy(this.cp); if (this.shake > 0) { const k = this.shake * s * .035; c.position.x += rand(-k, k); c.position.y += rand(-k, k); } const g = Math.max(this.world.height(c.position.x, c.position.z), this.world.floor) + 4; if (c.position.y < g) c.position.y = g; v1.set(1, 0, 0).applyQuaternion(P.q); c.up.set(0, 1, 0).addScaledVector(v1.setY(0), this.ev > 0 ? 0 : Math.sin(P.roll) * -.16).normalize(); c.lookAt(this.cl); this.setFov((tall ? 74 : 60) + P.boostK * 11);
    }
    follow(p, l) { const P = this.P, tall = this.asp < 1, s = P.size, d = s * (tall ? 1.62 : 1.18) + 10, h = s * .46 + 5; p.copy(P.dir).multiplyScalar(-d).add(P.pos); p.y += h * Math.cos(P.pitch); l.copy(P.dir).multiplyScalar(560).add(P.pos); l.y += tall ? -78 : -56; }
    setFov(f) { if (Math.abs(this.cam.fov - f) > .05) { this.cam.fov = damp(this.cam.fov, f, 6, .016); this.cam.updateProjectionMatrix(); } }
    resize() { const e = this.renderer.domElement, w = e.clientWidth || 1, h = e.clientHeight || 1; this.asp = w / h; this.cam.aspect = this.asp; this.cam.updateProjectionMatrix(); AK.U.uPx.value.set(2 / w, 2 / h); }
    render() { const u = AK.U, c = this.cam; u.uKey.value.set(0, 0, 1).applyQuaternion(c.quaternion).multiplyScalar(.55).addScaledVector(u.uSun.value, .35); u.uKey.value.y += .75; u.uKey.value.normalize(); this.renderer.render(this.scene, this.cam); }
    dispose() { AK.audio.engine(false); if (this.range) this.range.dispose(); if (this.deck) { this.deck.dispose(); this.cap.dispose(); } for (const u of [...this.E, ...this.A]) if (u.alive) u.remove(); this.world.dispose(); this.fx.g.dispose(); this.fx.rg.dispose(); this.fx.bm.dispose(); this.fx.fm.dispose(); this.mm.dispose(); this.dm.dispose(); this.mGeo.dispose(); this.dGeo.dispose(); this.pod.userData.body.dispose(); }
  };
}
