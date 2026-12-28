// ───────── オンライン対戦：部屋、2台の戦いのそろえ方 ─────────
// 自分の機体は自分の端末で動かし、相手の機体は届いた位置と「撃った」「斬った」などの合図で動かす。
// 当たったかどうかは、受ける側の端末で決める（自分の画面でよけた弾には当たらない）。勝ち負けと時間は、部屋を作った側が決める。
const NET_V = 4, NOHUD = new Proxy({}, { get: () => () => {} });
const NST = ['move', 'dash', 'lunge', 'slash', 'cannon', 'stagger', 'fly', 'down', 'rise', 'awaken', 'ult', 'drop', 'dead'];
const NF = { boost: 1, ground: 2, guard: 4, tgt: 8, decoy: 16, rel: 32, hidden: 64, jump: 128 };
const num = (v, a, b, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d), r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const net = {
  phase: 'off', link: null, host: false, code: '', ok: false, pal: null, msg: '', rule: null, menu: false, out: [], eid: 0, got: 0, n: 0, sent: 0, rx: null, rxT: 0, f: 0,
  get on() { return this.phase === 'room'; },
  get playing() { return !!(game.vs && game.vs.net); },
  // 使える経路を調べる。'room'：Claude のページの中、'rtc'：それ以外
  kind() { return window.claude && typeof window.claude.use === 'function' ? 'room' : typeof RTCPeerConnection === 'function' && typeof WebSocket === 'function' ? 'rtc' : ''; },
  async make() { const k = this.kind(); if (k === 'rtc') return new RtcLink(); if (!k) throw netErr('off'); const r = await Promise.race([window.claude.use('room'), new Promise((q) => setTimeout(q, 20000, null))]); if (!r) throw netErr('off'); return new RoomLink(r); },
  // ── 部屋を作る、入る、出る ──
  async open(code) {
    this.leave(); const host = !code, my = (this.job = {}); this.host = host; this.code = code || String(100000 + Math.floor(Math.random() * 900000)); this.phase = 'opening'; this.msg = ''; ui.netUp();
    try { await this.gone; const L = await this.make(); if (this.job !== my) return; this.fresh(); L.get = (o) => this.take(o); L.end = (w) => this.lost(w); this.link = L; await L.open(this.code, host); if (this.job !== my) { L.close(); return; } if (this.phase === 'opening') this.phase = 'wait'; this.wait = performance.now(); ui.netUp(); this.beat(); }
    catch (e) { if (this.job !== my) return; if (!e.net) console.error(e); this.shut(); this.msg = NET_ERR[e.net || 'server']; ui.netUp(); }
  },
  fresh() { this.out = []; this.eid = this.got = this.n = this.sent = 0; this.rx = null; this.pal = null; this.ok = false; this.rxT = performance.now(); },
  shut() { if (this.link) this.link.close(); this.link = null; this.phase = 'off'; this.pal = null; this.ok = false; clearInterval(this.iv); this.menu = false; },
  // 「出た」が相手に届くように、少し待ってから切る
  leave() { const L = this.link; if (L && this.on) { this.emit('x'); this.pump(true); this.link = null; L.get = L.end = () => {}; this.gone = new Promise((r) => setTimeout(() => { L.close(); r(); }, 300)); } this.job = null; this.shut(); this.msg = ''; },
  // 相手がいなくなった。部屋を作った側は、部屋を開いたまま次の人を待つ
  lost(why) {
    const was = this.playing, msg = NET_ERR[why] || NET_ERR.lost; if (this.host && this.link && !this.link.dead) { this.link.next(); this.fresh(); this.phase = 'wait'; this.menu = false; } else this.shut(); this.msg = msg; if (was && !(game.over && game.state === 'result')) versus.abort(game, msg); else ui.netUp(true);
  },
  // 作った側は、相手がいない間も一覧を見直す。画面が止まっているとき（裏に回ったとき）も、ときどき送る
  beat() { clearInterval(this.iv); this.iv = setInterval(() => { this.pump(); this.watch(); }, 250); },
  watch() {
    const t = performance.now(), q = t - this.rxT; if (this.phase === 'wait') { if (this.host && this.link.R) this.link.scan(this.link.R.peers()); if (!this.host && t - this.wait > 12000) this.lost('lost'); return; } if (!this.on) return; if (q > 12000 || this.playing && t - this.liveT > 15000) return this.lost('lost');
    if (this.playing && game.state === 'play' && !game.over && Math.max(q, t - this.liveT) > 2500 && t - (this.warn || 0) > 2600) { this.warn = t; hud.note('相手の応答を待っています'); }
  },
  // ── 送る ──
  emit(...a) { if (this.link) this.out.push({ id: ++this.eid, t: performance.now(), a }); },
  mine() { const o = versus.machine(0); return [o.side, o.veh, o.paint, [o.kit.o, o.kit.a, o.kit.s, o.kit.b, ...gunsOf(o.veh, o.kit)], packLook(o.look, o.mark, o.tune)]; },
  pump(now) {
    const t = performance.now(); if (!this.link || this.phase === 'opening' || !now && t - this.sent < this.link.rate) return; this.sent = t; const V = game.vs, C = save.vs, o = { v: NET_V, n: ++this.n, a: this.got, f: this.f, k: this.ok ? 1 : 0 };
    if (!this.playing) o.l = this.mine(); if (this.host) o.r = [C.stage, C.need, C.time]; this.out = this.out.filter((e) => !'fcu'.includes(e.a[0]) || t - e.t < 800); let len = 0; o.e = []; for (const e of this.out) { const q = [e.id, ...e.a]; len += q.length * 5 + 8; if (len > 2400) break; o.e.push(q); }
    if (this.playing && V.m[0]) { o.w = [V.round, V.ready ? 1 : 0, r2(V.t)]; o.m = this.pack(V.m[0], V.m[1]); } this.link.send(o);
  },
  // 自分の機体の今
  pack(m, e) {
    const T = m.tgt && m.tgt.alive ? m.tgt : null, rel = m.state === 'slash' || m.state === 'lunge', A = m.aim, on = T && !T.owner.decoy, c = m.ctrl, F = (m.boosting ? NF.boost : 0) | (m.ground ? NF.ground : 0) | (m.guard ? NF.guard : 0) | (on ? NF.tgt : 0) | (T && !on ? NF.decoy : 0) | (rel ? NF.rel : 0) | (m.hidden ? NF.hidden : 0) | (c.jump ? NF.jump : 0), b = rel ? e.pos : null, k = on ? e.center : null;
    return [r1(m.pos.x - (b ? b.x : 0)), r1(m.pos.y - (b ? b.y : 0)), r1(m.pos.z - (b ? b.z : 0)), r1(m.vel.x), r1(m.vel.y), r1(m.vel.z), r2(m.yaw % TAU), r1(A.x - (k ? k.x : 0)), r1(A.y - (k ? k.y : 0)), r1(A.z - (k ? k.z : 0)), F, NST.indexOf(m.state), m.sel, Math.ceil(m.hp), Math.round(m.bar), r1(m.awake), Math.round(m.gauge), r2(m.chg)];
  },
  // ── 受け取る。相手から届く値は信用せず、形と範囲を確かめてから使う ──
  take(o) {
    if (!this.link || !o || typeof o !== 'object' || !Number.isFinite(o.n)) return; if (o.v !== NET_V) { this.lost('ver'); this.shut(); this.msg = NET_ERR.ver; ui.netUp(true); return; } if (this.rx && o.n <= this.rx.n) return; const t = performance.now(), first = !this.on; if (!this.rx || o.f !== this.rx.f) this.liveT = t; this.rxT = t; this.rx = o;
    const a = num(o.a, 0, 1e9); this.out = this.out.filter((e) => e.id > a); const P = this.look(o.l); if (P) this.pal = P; const key = JSON.stringify([this.pal, o.k, o.r]); this.palOk = o.k === 1; if (!this.host && Array.isArray(o.r)) this.rule = { stage: VS_STAGES.includes(o.r[0]) ? o.r[0] : '', need: num(o.r[1], 1, 3, 2) | 0, time: [0, 60, 90].includes(o.r[2]) ? o.r[2] : 90 };
    if (first && this.pal) { this.phase = 'room'; this.msg = ''; audio.sfx('ready'); } if (first || key !== this.key) { this.key = key; if (this.on) { ui.netUp(true); this.check(); } }
    const V = game.vs, live = this.playing && V.m[1]; if (live && Array.isArray(o.w)) { V.palRound = num(o.w[0], 0, 99) | 0; V.palReady = o.w[1] === 1; if (V.palRound === V.round) { if (!this.host && V.live && V.end === null) V.t = num(o.w[2], 0, 999); if (Array.isArray(o.m)) this.sync(V.m[1], o.m); } }
    if (Array.isArray(o.e)) for (const e of o.e.slice(0, 80)) { if (!Array.isArray(e) || !Number.isFinite(e[0]) || e[0] <= this.got || !this.link) continue; this.got = e[0]; const f = NEV[e[1]]; if (typeof e[1] === 'string' && Object.hasOwn(NEV, e[1])) f.call(this, e.slice(2)); }
  },
  look(l) { if (!Array.isArray(l)) return null; const [side, veh, paint, k, x] = l; if (side !== 'republic' && side !== 'empire' || !vehsOf(side).includes(veh) || !Array.isArray(k)) return null; return { side, veh, paint: num(paint, 0, paintsOf(side, veh).length - 1) | 0, kit: fixKit({ o: k[0], a: k[1], s: k[2], b: k[3], w: k.slice(4, 7) }), ...openLook(x) }; },
  // 届いた位置などを相手の機体に入れる
  sync(m, a) {
    const v = (i, k, d) => num(a[i], -k, k, d), N = m.N, F = num(a[10], 0, 1023) | 0; N.t = performance.now(); N.rel = !!(F & NF.rel); N.p.set(v(0, 900), v(1, 900), v(2, 900)); N.v.set(v(3, 400), v(4, 400), v(5, 400)); N.yaw = v(6, 7); N.a.set(v(7, 900), v(8, 900), v(9, 900)); N.F = F; N.on = true; const s = NST[num(a[11], 0, 12) | 0], sel = num(a[12], 0, m.arms.length - 1) | 0;
    if (!['cannon', 'ult'].includes(m.state)) m.wield(sel); if (m.alive) { m.hp = num(a[13], 0, m.maxHp, m.hp); m.bar = num(a[14], 0, Math.max(m.barMax, m.maxHp * 0.3)); } if (!['awaken', 'ult'].includes(m.state)) m.awake = num(a[15], 0, 14); m.gauge = num(a[16], 0, 100); N.chg = num(a[17], 0, 1);
    // 斬る、撃つなどは合図で始まるので、ここでは動けない状態と、それが終わったことだけを合わせる
    if (m.state !== s && m.state !== 'drop' && m.alive && (['stagger', 'fly', 'down', 'rise'].includes(s) || s === 'move' && ['stagger', 'fly', 'down', 'rise', 'lunge'].includes(m.state))) { m.set(s); if (s === 'stagger') m.poise = 0; }
  },
  // ── 戦闘中、毎フレーム ──
  tick(g) {
    this.f++; const V = g.vs, c = g.cine; V.ready = !c || c.t >= c.len; if (!V.go && this.host && V.ready && V.palRound === V.round && V.palReady) { this.emit('G', V.round); V.go = true; }
    // 相打ちを引き分けにするため、少し待ってから勝ち負けを決める
    if (this.host && V.live && V.end === null) { const d = V.m.map((m) => !m.alive); if (d[0] || d[1]) { V.ko = V.ko || performance.now(); if (d[0] && d[1] || performance.now() - V.ko > 260) versus.settle(g, d[0] && d[1] ? 2 : d[0] ? 1 : 0); } } this.pump();
  },
};
// ── 合図 ── （this は net。戦う合図は、相手が降りている間は受け付けない）
const foe = () => { const V = game.vs, m = net.playing && V.m[1]; return m && m.alive && m.state !== 'drop' ? m : null; }, act = (f) => (a) => { const m = foe(); if (m) { net.steer(m); f(m, a); } };
const NEV = {
  f: act((m, [i]) => { i = num(i, 0, m.arms.length - 1) | 0; const A = m.arms[i], W = A.W; if (W.k === 'melee' || W.k === 'charge' || !FIRE[W.k]) return; m.wield(i); A.cd = W.cd; m.aimHold = A.hold = 0.9; if (!W.quiet) m.lastShot = m.t; FIRE[W.k](m, W, A); }),
  c: act((m, [i, u]) => { i = num(i, 0, m.arms.length - 1) | 0; const A = m.arms[i]; if (A.W.k !== 'charge') return; A.chg = num(u, 0, 1); m.wield(i); m.aimHold = A.hold = 0.9; m.chargeShot(i); }),
  u: act((m) => { const U = m.under; if (U) FIRE[U.k](m, U, { id: 'under', sub: 1 }); }),
  p: act((m, [s]) => { if (!m.pod) return; m.sideD = s === 1 ? 1 : -1; m.podT = 0; m.usePod(); }),
  W: act((m) => { if (m.mod.winch && m.tgt) FIRE.anchor(m, WINCH, { id: 'under', sub: 1 }); }),
  D: act((m, [x, z]) => { m.ctrl.mx = num(x, -1, 1); m.ctrl.mz = num(z, -1, 1); m.dash(); }),
  L: act((m) => { m.guard = false; m.mt = m.tgt; audio.sfx('draw', m.center); m.set('lunge'); }),
  S: act((m, [i, w, sn]) => { const A = m.arms[num(w, -1, 2, -1) | 0]; m.swordOf(A && A.W.k === 'melee' ? A : null); if (m.mwA) m.wield(m.arms.indexOf(A)); m.sneak = sn === 1; m.mt = m.tgt; m.guard = false; const n = (m.man ? (m.mw ? MOVES[m.mw.set] : PUNCH) : SLASH).length; if (m.slashy) m.beginSlash(num(i, 0, n - 1) | 0); }),
  R: act((m) => { m.mt = m.tgt; if (!m.slashy) m.ramHit(); }),
  A: act((m) => { m.set('awaken'); m.shot = false; m.guard = false; audio.sfx('awaken', m.center); }),
  U: act((m) => m.startUlt()),
  K([r]) { const m = net.playing && game.vs.round === r && game.vs.m[1]; if (m && m.alive) { m.hp = 0; m.die(); } },
  // 相手に当たった
  h([d, c]) { const V = game.vs, P = net.playing && V.m[0], e = net.playing && V.m[1]; if (!P || !e) return; d = num(d, 0, 9999); V.st[0].dmg += d; V.st[0].hit++; P.gain(d * 0.045); hud.damage(e.center, d, c === 1); },
  // 相手がジャストガードした
  J([melee]) { const V = game.vs, P = net.playing && V.m[0]; if (!P) return; V.st[1].jg++; hud.pop('ジャストガード', V.m[1].center, '#ffffff', 1.2); if (melee === 1 && P.alive) P.stagger(1.5, V.m[1].pos, 30); },
  // 建物がこわれた
  B([i]) { const o = net.playing && game.stage.obs[num(i, 0, 1e5) | 0]; if (o && o.alive && o.hp < 1e8) { net.deaf = true; game.stage.damageOb(o, 1e9); net.deaf = false; } },
  G([r]) { if (net.playing) { game.vs.goR = num(r, 0, 99); if (game.vs.round <= game.vs.goR) game.vs.go = true; } },
  E([r, w, time, a, b]) { const V = game.vs; if (!net.playing || net.host || V.round !== r || V.end !== null) return; w = num(w, 0, 2, 2) | 0; versus.settle(game, w === 2 ? 2 : 1 - w, time === 1, [num(b, 0, 9) | 0, num(a, 0, 9) | 0]); },
  go([seed, stage, need, time]) { if (net.host || !net.on || net.playing) return; net.rule = { seed: num(seed, 0, 1e9), stage: VS_STAGES.includes(stage) ? stage : 'city', need: num(need, 1, 3, 2) | 0, time: [0, 60, 90].includes(time) ? time : 90 }; net.begin(); },
  x() { net.lost('left'); },
};
Object.assign(net, {
  // 2人とも準備できたら、部屋を作った側が始める
  ready(v) { this.ok = v; this.pump(true); ui.netUp(); this.check(); },
  check() { if (!this.host || !this.on || !this.ok || !this.palOk || this.playing) return; const C = save.vs; this.rule = { seed: Math.floor(Math.random() * 1e9), stage: C.stage || pick(VS_STAGES), need: C.need, time: C.time }; const R = this.rule; this.emit('go', R.seed, R.stage, R.need, R.time); this.pump(true); this.begin(); },
  begin() { this.ok = this.palOk = false; this.menu = false; this.liveT = performance.now() + 15000; ui.launch(versus.mission(), 9); },
  // 同じ種なら、2台とも同じ場所に降りる
  same(f) { const R = Math.random, r = seeded(this.rule.seed + game.vs.round * 977); Math.random = () => r(); try { return f(); } finally { Math.random = R; } },
  // 狙いと標的を、届いた値に合わせる
  steer(m) { const N = m.N, P = game.vs.m[0], F = N.F; m.tgt = F & NF.decoy ? (game.decoys.find((d) => d.team === P.team && d.alive) || { parts: [null] }).parts[0] : F & NF.tgt && P.alive ? P.part : null; if (F & NF.tgt) m.aim.copy(P.center).add(N.a); else m.aim.copy(N.a); m.faceAim = true; },
});

// ── 相手の機体の動き ──
Object.assign(Mech.prototype, {
  tell(...a) { if (this.wire) net.emit(...a); },
  // 動く前に：届いた値から操作を作る
  netPre() {
    const N = this.N, c = this.ctrl, F = N.F; this.resetCtrl(); this.en = this.maxEn; this.heat = false; this.poise = 0; this.stun = 99; if (!N.on) return; net.steer(this); const v = hyp(N.v.x, N.v.z); if (v > 3) { c.mx = N.v.x / v; c.mz = N.v.z / v; } c.boost = !!(F & NF.boost); c.jump = !!(F & NF.jump); c.guard = !!(F & NF.guard);
  },
  // 動いた後に：位置を届いた値へ寄せる。斬りかかっている間は、自分の機体からの距離で合わせる
  netMove(dt) {
    const N = this.N; if (!N.on || this.state === 'ult') return; const P = game.vs.m[0], age = Math.min(0.22, (performance.now() - N.t) / 1000), o = _v4.copy(N.p); if (this.state === 'drop') { if (!N.rel) { this.pos.x = o.x; this.pos.z = o.z; } return; } if (N.rel) o.add(P.pos); else o.addScaledVector(N.v, age);
    if (this.state !== 'dash') this.vel.lerp(N.v, 1 - Math.exp(-20 * dt)); this.pos.addScaledVector(this.vel, dt); const d = this.pos.distanceTo(o); if (d > 45) this.pos.copy(o); else this.pos.lerp(o, 1 - Math.exp(-(N.rel ? 14 : 10) * dt)); const h = game.stage.h(this.pos.x, this.pos.z); if (this.pos.y < h) this.pos.y = h;
    const g = !!(N.F & NF.ground); if (g && !this.ground && this.state !== 'fly') { this.landV = 0.7; audio.sfx('land', this.pos, 0.7); fx.dust(this.pos, 1.2); } this.ground = g; this.yaw = dampAng(this.yaw, N.yaw, 16, dt); this.hidden = !!(N.F & NF.hidden); if (N.chg > 0.05 && this.arm.W.k === 'charge') { this.arm.hold = 0.4; this.aimHold = 0.4; this.chargeFx(this.arm, N.chg); }
  },
  // 自分の攻撃が相手に当たって見えたとき。火花だけを出し、耐久は相手の端末が決める
  netHit(d, o) {
    if (!this.alive || this.state === 'drop' || this.state === 'ult' || this.inv > 0) return 0; const src = o.src, front = o.from && Math.abs(angDiff(this.yaw, Math.atan2(o.from.x - this.pos.x, o.from.z - this.pos.z))) < 1.35; if (this.guard && front && !o.pierce) { this.shieldV = 1; audio.sfx('guard', this.center); if (this.gT < Math.max(0.24, this.mod.jg)) return -1; }
    this.flashV = Math.min(1, this.flashV + 0.4); this.jolt = Math.min(1, this.jolt + 0.35); this.lastHit = this.t; if (this.bar > 0) this.barV = 1; if (this.mod.thorn && o.type === 'melee' && src && src.alive && !o.thorn) game.later(0.02, () => src.alive && src.damage(this.mod.thorn, { src: this, from: this.pos, st: 60, type: 'melee', thorn: 1 })); return Math.max(1, d);
  },
});
addEventListener('pagehide', () => net.leave());
