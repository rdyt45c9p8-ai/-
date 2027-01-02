// ───────── オンライン対戦：部屋、席、戦いのそろえ方 ─────────
// 自分の機体は自分の端末で動かし、ほかの人の機体は届いた位置と「撃った」「斬った」などの合図で動かす。CPU の機体は、部屋を作った人の端末が動かす。
// 当たったかどうかは、受ける機体を動かしている端末で決める（自分の画面でよけた弾には当たらない）。勝ち負けと時間は、部屋を作った人が決める。
const NET_V = 19, NOHUD = new Proxy({}, { get: () => () => {} });
const NST = ['move', 'dash', 'lunge', 'slash', 'cannon', 'stagger', 'fly', 'down', 'rise', 'awaken', 'ult', 'drop', 'dead'];
const NF = { boost: 1, ground: 2, guard: 4, tgt: 8, decoy: 16, rel: 32, hidden: 64, jump: 128 };
const num = (v, a, b, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d), r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
// 空いた席に入れる順番。2人なら、まず敵どうしになるようにする
const SEAT_AT = { '2v1': [0, 2, 1], '2v2': [0, 2, 1, 3], '3v3': [0, 3, 1, 4, 2, 5] };
const packOwn = (o) => [o.side, o.veh, o.paint, [o.kit.o, o.kit.a, o.kit.s, o.kit.b, o.kit.e | 0, ...gunsOf(o.veh, o.kit)], packLook(o.look, o.mark, o.tune), o.pl, isHive(o.veh, o.kit.s) ? hiveQ(o.kit) : 0];
const net = {
  // P：ほかの人（番号ごと）、seat：席ごとの人の番号（-1 は CPU）、gen：番号ごとの入った回数（同じ番号に別の人が入ったと分かるように）
  phase: 'off', link: null, host: false, code: '', ok: false, msg: '', rule: null, live: false, menu: false, P: Array(SEATS).fill(null), seat: [0], gen: Array.from({ length: SEATS }, (_, i) => (i ? 0 : 1)), out: [], eid: 0, n: 0, sent: 0, f: 0,
  // 自分の番号は、つながった時に経路の側で決まる
  get me() { return this.link ? this.link.me : 0; },
  get on() { return this.phase === 'room'; },
  get playing() { return !!(game.vs && game.vs.net); },
  others() { return this.P.map((q, i) => (q ? i : -1)).filter((i) => i >= 0); },
  // 使える経路を調べる。'ws'：サーバーのあるページ、'room'：Claude のページの中、'rtc'：それ以外
  kind() { return RELAY.el ? 'ws' : window.claude && typeof window.claude.use === 'function' ? 'room' : typeof RTCPeerConnection === 'function' && typeof WebSocket === 'function' ? 'rtc' : ''; },
  async make(key) { const k = this.kind(); if (k === 'ws') return new WsLink(key); if (k === 'rtc') return new RtcLink(); if (!k) throw netErr('off'); const r = await Promise.race([window.claude.use('room'), new Promise((q) => setTimeout(q, 20000, null))]); if (!r) throw netErr('off'); return new RoomLink(r); },
  // ── 部屋を作る、入る、出る ──
  async open(code, key) {
    this.leave(); const host = !code || !!key, my = (this.job = {}); this.host = host; this.code = code || String(100000 + Math.floor(Math.random() * 900000)); this.phase = 'opening'; this.msg = ''; this.held = false; ui.netUp();
    try {
      await this.gone; const L = await this.make(key); if (this.job !== my) return; this.fresh(); L.get = (i, o) => this.take(i, o); L.join = (i) => this.come(i); L.gone = (i, w) => this.drop(i, w); L.end = (w) => this.lost(w); L.cap = () => (this.live ? 0 : FORMS[save.vs.form].t.length); L.held = () => { this.held = true; ui.netUp(); }; this.link = L; if (!host) this.P[0] = this.person();
      await L.open(this.code, host); if (this.job !== my) { L.close(); return; } if (this.phase === 'opening') this.phase = 'wait'; this.wait = performance.now(); ui.netUp(); this.beat();
    } catch (e) { if (this.job !== my) return; if (!e.net) console.error(e); this.shut(); this.msg = NET_ERR[e.net || 'server']; ui.netUp(); }
  },
  person() { const t = performance.now(); return { n: 0, f: -1, seen: false, rxT: t, liveT: t, got: 0, ack: 0, pal: null, ok: false, round: 0, rdy: false }; },
  fresh() { this.out = []; this.eid = this.n = this.sent = 0; this.P = Array(SEATS).fill(null); this.gen = Array.from({ length: SEATS }, (_, i) => (i ? 0 : 1)); this.seat = []; this.rule = null; this.live = false; this.ok = false; this.key = ''; if (this.host) this.reseat(); },
  shut() { if (this.link) this.link.close(); this.link = null; this.phase = 'off'; this.P = Array(SEATS).fill(null); this.ok = this.live = false; clearInterval(this.iv); this.menu = false; },
  // 「出た」が相手に届くように、少し待ってから切る
  leave() { const L = this.link; if (L && this.on) { this.emit('x'); this.pump(true); this.link = null; L.get = L.end = L.join = L.gone = () => {}; this.gone = new Promise((r) => setTimeout(() => { L.close(); r(); }, 300)); } this.job = null; this.shut(); this.msg = ''; },
  // 部屋が終わった（入った側から見て、作った人がいなくなったとき）
  lost(why) { const was = this.playing, msg = NET_ERR[why] || NET_ERR.lost; this.shut(); this.msg = msg; if (was && !(game.over && game.state === 'result')) versus.abort(game, msg); else ui.netUp(true); },
  // ── 人の出入り（作った側） ──
  come(i) { this.P[i] = this.person(); this.gen[i]++; this.reseat(); this.pump(true); ui.netUp(true); },
  // だれかがいなくなった。対戦の途中なら CPU が引き継ぎ、ほかに人がいなければ対戦を終える。部屋は開いたまま次の人を待つ
  drop(i, why) {
    if (!this.P[i] || !this.link) return; const was = this.P[i].pal, msg = NET_ERR[why] || NET_ERR.lost, on = this.playing && game.state !== 'result', V = game.vs, k = this.seat.indexOf(i); this.P[i] = null; this.link.kick(i); this.seat = this.seat.map((p) => (p === i ? -1 : p)); this.out = this.out.filter((e) => this.unread(e));
    if (!this.others().length) { this.phase = 'wait'; this.ok = this.live = this.menu = false; if (was) this.msg = msg; if (on) versus.abort(game, msg); else ui.netUp(true); return; }
    if (on) { const s = V.own.indexOf(i), t = V.tag[s]; if (s >= 0) { this.adopt(s); this.emit('O', s); hud.note(t + 'が抜けた。CPUが引き継ぐ'); } } else { if (was && k >= 0) this.msg = why === 'ver' ? msg : `${i + 1}Pが部屋を出た。`; ui.netUp(true); }
  },
  // 抜けた人の機体を、作った人の端末が CPU として動かす
  adopt(s) {
    const V = game.vs, m = V.m[s]; V.own[s] = 0; V.hum[s] = false; if (this.rule) this.rule.seat[s] = -1; versus.tags().forEach((t, i) => { V.tag[i] = t; if (V.m[i]) V.m[i].tag = t; }); const seat = game.seats[0]; if (seat.m) seat.hud.crew((seat.hud.cw || []).map((q) => q.m), seat.m); if (!m || m.gone) return; m.player = false; if (m.dm0 !== undefined) m.dmgMul = m.dm0; if (!this.host || !m.net) return;
    m.net = false; m.wire = true; m.brain = new Brain(m); m.stun = 0.3; if (['lunge', 'slash', 'cannon'].includes(m.state)) m.set('move');
  },
  // 席を決め直す。もう座っている人はそのまま、いない人の席は CPU にする
  reseat() { const f = save.vs.form, n = FORMS[f].t.length, S = Array(n).fill(-1), L = [0, ...this.others()]; for (const p of L) { const k = this.seat.indexOf(p); if (k >= 0 && k < n) S[k] = p; } for (const p of L) if (!S.includes(p)) { const k = (SEAT_AT[f] || [0, 1, 2, 3, 4, 5]).find((q) => S[q] === -1); if (k !== undefined) S[k] = p; } this.seat = S; },
  // 席を移る。空いた席（CPU）へはだれでも、人のいる席へは部屋を作った人だけが移れる（入れ替わる）
  move(k) { if (this.host) this.sit(0, k); else this.emit('s', k); this.pump(true); },
  sit(p, k) { const a = this.seat.indexOf(p), b = this.seat[k]; if (a < 0 || b === undefined || a === k || b !== -1 && p) return; this.seat[k] = p; this.seat[a] = b; ui.netUp(true); },
  // 形式を変えた（作った側）
  reform() { if (!this.host || !this.link) return; this.seat = []; this.reseat(); this.link.list(); },
  // 作った側は、人がいない間も一覧を見直す。画面が止まっているとき（裏に回ったとき）も、ときどき送る
  beat() { clearInterval(this.iv); this.iv = setInterval(() => { this.pump(); this.watch(); }, 250); },
  watch() {
    if (!this.link) return; const t = performance.now(), hold = this.playing && this.live ? 12000 : this.link.hold || 12000; this.link.look(); if (this.phase === 'wait' && !this.host) { if (t - this.wait > hold) this.lost('lost'); return; }
    for (const i of this.host ? this.others() : [0]) { const q = this.P[i]; if (!q) continue; const w = t - q.rxT; if (w > hold || this.playing && this.live && t - q.liveT > 15000) { if (this.host) this.drop(i, 'lost'); else { this.lost('lost'); return; } continue; } if (this.playing && game.state === 'play' && !game.over && Math.max(w, t - q.liveT) > 2500 && t - (this.warn || 0) > 2600) { const s = game.vs.own.indexOf(i); this.warn = t; hud.note((game.vs.n > 2 && s >= 0 ? game.vs.tag[s] : '相手') + 'の応答を待っています'); } }
  },
  // ── 送る ──
  emit(...a) { if (this.link) this.out.push({ id: ++this.eid, t: performance.now(), a, z: JSON.stringify(a).length + 8 }); },
  unread(e) { return this.P.some((q) => q && q.ack < e.id); },
  // 部屋の決まり。CPU の機体は、作った人が選んだもの
  rules() { const C = save.vs, n = this.seat.length > 2 ? this.seat.filter((p) => p < 0).length : 0; return [C.stage, C.need, C.time, C.form, C.lv, C.hc ? 1 : 0, this.seat, Array.from({ length: n }, (_, k) => packOwn(versus.own(k + 1))), C.ck ? 1 : 0]; },
  pump(now) {
    const t = performance.now(); if (!this.link || this.phase === 'opening' || !now && t - this.sent < this.link.rate) return; this.sent = t; const V = game.vs, o = { v: NET_V, n: ++this.n, a: this.P.map((q) => (q ? q.got : 0)), f: this.f, k: this.ok ? 1 : 0 }; if (this.host) o.g = this.gen.map((g, i) => (!i || this.P[i] ? g : 0));
    if (!this.playing) { o.i = save.id; o.l = packOwn(versus.own(0)); if (this.host) o.r = this.rules(); } this.out = this.out.filter((e) => !('fcu'.includes(e.a[0]) ? t - e.t > 800 : e.a[0] === 'h' && t - e.t > 4000)); let len = 0; o.e = []; for (const e of this.out) { len += e.z; if (o.e.length && len > 1900) break; o.e.push([e.id, ...e.a]); }
    if (this.playing && V.m.length) { o.w = [V.round, V.ready ? 1 : 0, r2(V.t)]; o.m = V.m.filter((m) => m.wire && !m.gone).map((m) => [m.no, ...this.pack(m)]); } this.link.send(o);
  },
  // 自分が動かす機体の今。最後の2つは、狙っている席と、斬りかかっている席
  pack(m) {
    const T = m.tgt && m.tgt.alive ? m.tgt : null, B = (m.state === 'slash' || m.state === 'lunge') && m.mt && !m.mt.owner.decoy ? m.mt.owner : null, A = m.aim, on = T && !T.owner.decoy, c = m.ctrl, F = (m.boosting ? NF.boost : 0) | (m.ground ? NF.ground : 0) | (m.guard ? NF.guard : 0) | (on ? NF.tgt : 0) | (T && !on ? NF.decoy : 0) | (B ? NF.rel : 0) | (m.hidden ? NF.hidden : 0) | (c.jump ? NF.jump : 0), b = B ? B.pos : null, k = on ? T.owner.center : null;
    return [r1(m.pos.x - (b ? b.x : 0)), r1(m.pos.y - (b ? b.y : 0)), r1(m.pos.z - (b ? b.z : 0)), r1(m.vel.x), r1(m.vel.y), r1(m.vel.z), r2(m.yaw % TAU), r1(A.x - (k ? k.x : 0)), r1(A.y - (k ? k.y : 0)), r1(A.z - (k ? k.z : 0)), F, NST.indexOf(m.state), m.sel, Math.ceil(m.hp), Math.round(m.bar), r1(m.awake), Math.round(m.gauge), r2(m.chg), T ? T.owner.no : -1, B ? B.no : -1];
  },
  // ── 受け取る。i は送った人。届く値は信用せず、形と範囲を確かめてから使う ──
  take(i, o) {
    const q = this.P[i], t = performance.now(); if (!this.link || !o || typeof o !== 'object' || !Number.isFinite(o.n)) return; if (o.v !== NET_V) { if (this.host) { this.drop(i, 'ver'); this.msg = NET_ERR.ver; ui.netUp(true); } else if (!i) this.lost('ver'); return; }
    if (!q || q.seen && o.n <= q.n) return; if (!q.seen || o.f !== q.f) q.liveT = t; q.seen = true; q.n = o.n; q.f = o.f; q.rxT = t; q.ack = Array.isArray(o.a) ? num(o.a[this.me], 0, 1e9) : 0; this.out = this.out.filter((e) => this.unread(e)); const L = this.look(o.l); if (L) q.pal = L; if (idOf(o.i)) q.id = idOf(o.i); q.ok = o.k === 1; const boss = !i && !this.host;
    if (boss) { if (Array.isArray(o.g)) for (let j = 1; j < SEATS; j++) if (j !== this.me) { const g = num(o.g[j], 0, 1e6) | 0; if (g !== this.gen[j]) { this.gen[j] = g; this.P[j] = g ? this.person() : null; } } if (!this.live) this.openRule(o.r); }
    if (!this.on && (this.host ? q.pal : this.P[0].pal && this.rule)) { this.phase = 'room'; this.msg = ''; audio.sfx('ready'); }
    if (!this.playing && !this.live) { const key = JSON.stringify([this.P.map((p) => p && [p.pal, p.ok]), this.rule]); if (key !== this.key) { this.key = key; if (this.on) { ui.netUp(true); this.check(); } } }
    const V = game.vs; if (this.playing && Array.isArray(o.w) && V.m.length) { q.round = num(o.w[0], 0, 99) | 0; q.rdy = o.w[1] === 1; if (q.round === V.round) { if (boss && V.live && V.end === null) V.t = num(o.w[2], 0, 999); if (Array.isArray(o.m)) for (const a of o.m.slice(0, SEATS)) { const m = Array.isArray(a) && V.m[num(a[0], 0, SEATS - 1, -1) | 0]; if (m && m.net && V.own[m.no] === i) this.sync(m, a.slice(1)); } } }
    if (Array.isArray(o.e)) for (const e of o.e.slice(0, 80)) { if (!Array.isArray(e) || !Number.isFinite(e[0]) || e[0] <= q.got || !this.link || this.P[i] !== q) continue; q.got = e[0]; if (typeof e[1] === 'string' && Object.hasOwn(NEV, e[1])) NEV[e[1]](i, e.slice(2)); }
  },
  // 部屋を作った人が決めた、形式、ルール、席
  openRule(r) {
    if (!Array.isArray(r) || typeof r[3] !== 'string' || !Object.hasOwn(FORMS, r[3])) return; const n = FORMS[r[3]].t.length, S = Array.isArray(r[6]) ? r[6].slice(0, n).map((p) => num(p, -1, SEATS - 1, -1) | 0) : []; while (S.length < n) S.push(-1);
    this.rule = { stage: VS_STAGES.includes(r[0]) ? r[0] : '', need: num(r[1], 1, 3, 2) | 0, time: [0, 60, 90].includes(r[2]) ? r[2] : 90, form: r[3], lv: num(r[4], 0, 4, 1) | 0, ck: r[8] === 1 ? 1 : 0, hc: r[5] === 1, seat: S, cpu: Array.isArray(r[7]) ? r[7].slice(0, SEATS).map((l) => this.look(l)) : [] };
  },
  look(l) { if (!Array.isArray(l)) return null; const [side, veh, paint, k, x, pl, hq] = l; if (side !== 'republic' && side !== 'empire' || !vehsOf(side, true).includes(veh) || !Array.isArray(k)) return null; return { side, veh, paint: num(paint, 0, paintsOf(side, veh).length - 1) | 0, kit: fixKit({ o: k[0], a: k[1], s: k[2], b: k[3], e: k[4], w: k.slice(5, 5 + GUNMAX), q: hq }, veh), ...openLook(x), pl: crewOk(side, pl) ? pl : crewOf(side)[0] }; },
  // 届いた位置などを相手の機体に入れる
  sync(m, a) {
    const v = (i, k, d) => num(a[i], -k, k, d), N = m.N, F = num(a[10], 0, 1023) | 0; N.t = performance.now(); N.rel = !!(F & NF.rel); N.p.set(v(0, 900), v(1, 900), v(2, 900)); N.v.set(v(3, 400), v(4, 400), v(5, 400)); N.yaw = v(6, 7); N.a.set(v(7, 900), v(8, 900), v(9, 900)); N.F = F; N.on = true; N.k = num(a[18], -1, SEATS - 1, -1) | 0; N.b = num(a[19], -1, SEATS - 1, -1) | 0; const s = NST[num(a[11], 0, 12) | 0], sel = num(a[12], 0, m.arms.length - 1) | 0;
    if (!['cannon', 'ult'].includes(m.state)) m.wield(sel); if (m.alive) { m.hp = num(a[13], 0, m.maxHp, m.hp); m.bar = num(a[14], 0, Math.max(m.barMax, m.maxHp * 0.3)); } if (!['awaken', 'ult'].includes(m.state)) m.awake = num(a[15], 0, 14); m.gauge = num(a[16], 0, 100); N.chg = num(a[17], 0, 1);
    // 斬る、撃つなどは合図で始まるので、ここでは動けない状態と、それが終わったことだけを合わせる
    if (m.state !== s && m.state !== 'drop' && m.alive && (['stagger', 'fly', 'down', 'rise'].includes(s) || s === 'move' && ['stagger', 'fly', 'down', 'rise', 'lunge'].includes(m.state))) { m.set(s); if (s === 'stagger') m.poise = 0; }
  },
  // ── 戦闘中、毎フレーム。全員の用意ができたら、作った人が始める ──
  tick(g) { this.f++; const V = g.vs, c = g.cine; V.ready = !c || c.t >= c.len; if (!V.go && this.host && V.ready && this.others().every((i) => this.P[i].round === V.round && this.P[i].rdy)) { this.emit('G', V.round); V.go = true; } this.pump(); },
};
// ── 合図 ── i は送った人。戦う合図は、その人が動かしている機体のものだけを受け付ける（降りている間は受け付けない）
const mech = (i, k) => { const V = game.vs, m = net.playing && V.m[num(k, 0, SEATS - 1, -1) | 0]; return m && m.net && V.own[m.no] === i ? m : null; }, act = (f) => (i, [k, ...a]) => { const m = mech(i, k); if (m && m.alive && m.state !== 'drop') { net.steer(m); f(m, a); } };
const mineAt = (k) => { const m = net.playing && game.vs.m[num(k, -1, SEATS - 1, -1) | 0]; return m && m.wire ? m : null; };
const NEV = {
  f: act((m, [i]) => { i = num(i, 0, m.arms.length - 1) | 0; const A = m.arms[i], W = A.W; if (W.k === 'melee' || W.k === 'charge' || !FIRE[W.k]) return; m.wield(i); A.cd = W.cd; m.aimHold = A.hold = 0.9; if (!W.quiet) m.lastShot = m.t; FIRE[W.k](m, W, A); }),
  c: act((m, [i, u]) => { i = num(i, 0, m.arms.length - 1) | 0; const A = m.arms[i]; if (A.W.k !== 'charge') return; A.chg = num(u, 0, 1); m.wield(i); m.aimHold = A.hold = 0.9; m.chargeShot(i); }),
  u: act((m) => { const U = m.under; if (U) FIRE[U.k](m, U, { id: 'under', sub: 1 }); }),
  p: act((m, [s]) => { if (!m.pod) return; m.sideD = s === 1 ? 1 : -1; m.podN = Math.max(1, m.podN); m.usePod(); }),
  W: act((m) => { if (m.mod.winch && m.tgt) FIRE.anchor(m, WINCH, { id: 'under', sub: 1 }); }),
  D: act((m, [x, z]) => { m.ctrl.mx = num(x, -1, 1); m.ctrl.mz = num(z, -1, 1); m.dash(); }),
  L: act((m) => { m.guard = false; m.mt = m.tgt; audio.sfx('draw', m.center); m.set('lunge'); }),
  S: act((m, [i, w, sn]) => { const A = m.arms[num(w, -1, GUNMAX - 1, -1) | 0]; m.swordOf(A && A.W.k === 'melee' ? A : null); if (m.mwA) m.wield(m.arms.indexOf(A)); m.sneak = sn === 1; m.mt = m.tgt; m.guard = false; const n = (m.man ? (m.mw ? MOVES[m.mw.set] : PUNCH) : SLASH).length; if (m.slashy) m.beginSlash(num(i, 0, n - 1) | 0); }),
  R: act((m) => { m.mt = m.tgt; if (!m.slashy) m.ramHit(); }),
  A: act((m) => { bark(m, 'awk'); m.set('awaken'); m.shot = false; m.guard = false; audio.sfx('awaken', m.center); }),
  U: act((m) => m.startUlt()),
  // 倒れた。by は倒した席
  K(i, [k, r, by]) { const m = mech(i, k); if (m && m.alive && game.vs.round === r) { m.hp = 0; m.die({ src: game.vs.m[num(by, -1, SEATS - 1, -1) | 0] }); } },
  // k の機体に、by の機体の攻撃が当たった
  h(i, [k, d, c, by]) { const e = mech(i, k), s = e && game.vs.st[num(by, -1, SEATS - 1, -1) | 0]; if (!s) return; d = num(d, 0, 9999); s.dmg += d; s.hit++; const m = mineAt(by); if (!m) return; m.gain(d * 0.045); if (m.mod.leech && m.alive) m.hp = Math.min(m.maxHp, m.hp + d * m.mod.leech); if (m.player) m.hud.damage(e.center, d, c === 1); },
  // k の機体が、by の機体の攻撃をジャストガードした
  J(i, [k, melee, by]) { const e = mech(i, k); if (!e) return; game.vs.st[e.no].jg++; game.pop('ジャストガード', e.center, '#ffffff', 1.2); const m = mineAt(by); if (m && melee === 1 && m.alive) m.stagger(1.5, e.pos, 30); },
  // 建物がこわれた
  B(_, [k]) { const o = net.playing && game.stage.obs[num(k, 0, 1e5) | 0]; if (o && o.alive && o.hp < 1e8) { net.deaf = true; game.stage.damageOb(o, 1e9); net.deaf = false; } },
  // ここから下は、部屋を作った人からだけ受け付ける
  G(i, [r]) { if (!i && net.playing) { game.vs.goR = num(r, 0, 99); if (game.vs.round <= game.vs.goR) game.vs.go = true; } },
  E(i, [r, W, time, win]) { const V = game.vs; if (i || !net.playing || V.round !== r || V.end !== null || !Array.isArray(W) || !Array.isArray(win)) return; W = W.filter((t) => Number.isInteger(t) && t >= 0 && t < V.nt); if (W.length) versus.settle(game, W, time === 1, V.win.map((_, t) => num(win[t], 0, 9) | 0)); },
  // 抜けた人の機体を CPU が引き継いだ
  O(i, [k]) { const V = game.vs; if (i || !net.playing || !V.own[k = num(k, 0, V.n - 1) | 0] || V.own[k] === net.me) return; hud.note(V.tag[k] + 'が抜けた。CPUが引き継ぐ'); net.adopt(k); },
  go(i, [seed, r, L]) { if (i || net.host || !net.on || net.live || net.playing || !Array.isArray(L)) return; net.openRule(r); const R = net.rule; if (!R || !R.seat.includes(net.me)) return; R.seed = num(seed, 0, 1e9); R.stage = R.stage || 'city'; R.looks = R.seat.map((_, k) => net.look(L[k])); if (R.looks.some((l) => !l)) { net.lost('ver'); return; } net.begin(); },
  // 席を移りたい（作った人だけが受け付ける）
  s(i, [k]) { if (net.host && !net.live) net.sit(i, num(k, 0, SEATS - 1) | 0); },
  // 管理者の能力。署名を確かめるまでは、何も起こさない
  V(i, [seed, sig, pow, on]) { const q = net.P[i]; if (q) q.lord = { seed: num(seed, 0, 1e9), sig, pow: num(pow, 1, 50, 1), on: on === 1, ok: q.lord && q.lord.seed === seed && q.lord.sig === sig && q.lord.ok }; },
  X(i, [r]) { const q = net.P[i]; if (q) q.smite = num(r, 0, 99); },
  // 贈り物が届いた、相手が受け取った
  T(i, [to, c]) { if (to !== net.me || typeof c !== 'string') return; gift.read(c).then(({ g, err }) => { const e = err || gift.apply(g); net.emit('t', i, e ? 0 : 1); net.pump(true); pad.toast(e || `管理者からの贈り物：${gift.list(g).join('、')}`, 6); if (!e) audio.sfx('ready'); }); },
  t(i, [to, ok]) { if (to === net.me && admin.on) { pad.toast(ok === 1 ? `${i + 1}Pが受け取った` : `${i + 1}Pは受け取れなかった`, 4); audio.sfx(ok === 1 ? 'ok' : 'no'); } },
  x(i) { if (net.host) net.drop(i, 'left'); else if (!i) net.lost('left'); },
};
Object.assign(net, {
  // 自分の能力を、署名を付けてみんなに知らせる（変わったときだけ）
  async herald(f) { if (!this.playing || !admin.on) return; const R = this.rule, C = admin.ch, on = admin.busy || f, k = [R.seed, C.power, on].join(); if (k === this.told) return this.saidP; if (!on && !this.told) return; this.told = k; return (this.saidP = (async () => { if (this.sigS !== R.seed) { this.sig = await seal.sign(`adm:${this.code}:${this.me}:${R.seed}`); this.sigS = R.seed; } if (this.sig) this.emit('V', R.seed, this.sig, C.power, on ? 1 : 0); })()); },
  // 毎コマ：ほかの人の能力を、署名を確かめてから効かせる
  lords() {
    const V = game.vs; this.herald(); for (const i of this.others()) { const q = this.P[i], L = q.lord, ok = !!L && L.seed === this.rule.seed && L.ok; if (L && !L.go && !L.ok && L.seed === this.rule.seed) { L.go = true; seal.ok(`adm:${this.code}:${i}:${L.seed}`, L.sig).then((v) => { if (q.lord && q.lord.sig === L.sig) q.lord.ok = v; }); } const k = V.own.findIndex((p, j) => p === i && V.hum[j]), m = V.m[k]; if (ok && L.on && !q.seen2) { q.seen2 = true; pad.toast(`${V.tag[k] || '相手'}が管理者の能力を使っている`, 5); } if (!m) continue; if (ok || m.dm0 !== undefined) { if (m.dm0 === undefined) m.dm0 = m.dmgMul; m.dmgMul = m.dm0 * (ok ? L.pow : 1); } if (q.smite && ok) { if (q.smite === V.round && V.live) this.smite(m, V.round); q.smite = 0; } }
  },
  // この端末が動かしている、src の敵を倒す
  smite(src, r) { const V = game.vs; if (!V || V.round !== r || !V.live || V.end !== null) return; for (const m of V.m) if (m.wire && m.alive && m.team !== src.team && !(admin.god && admin.holds(m))) { m.minHp = 0; m.hp = 0; m.die({ src }); } },
  // 全員が準備できたら、部屋を作った人が始める
  ready(v) { this.ok = v; this.pump(true); ui.netUp(); this.check(); },
  check() {
    const L = this.others(); if (!this.host || !this.on || !this.ok || this.live || this.playing || !L.length || !L.every((i) => this.P[i].pal && this.P[i].ok)) return; const seed = Math.floor(Math.random() * 1e9), r = this.rules(); r[0] = r[0] || pick(VS_STAGES); r[7] = []; const K = versus.machines().map(packOwn);
    this.openRule(r); this.rule.seed = seed; this.rule.looks = K.map((l) => this.look(l)); this.emit('go', seed, r, K); this.pump(true); this.begin();
  },
  begin() { this.told = ''; for (const q of this.P) if (q) { q.smite = 0; q.seen2 = false; } this.ok = false; this.live = true; this.menu = false; for (const q of this.P) if (q) { q.ok = false; q.liveT = performance.now() + 15000; } if (this.host) this.link.list(); ui.launch(versus.mission(), 9); },
  // 同じ種なら、どの端末でも同じ場所に降りる
  same(f) { const R = Math.random, r = seeded(this.rule.seed + game.vs.round * 977); Math.random = () => r(); try { return f(); } finally { Math.random = R; } },
  // 狙いと標的を、届いた値に合わせる
  steer(m) { const N = m.N, F = N.F, e = game.vs.m[N.k]; m.tgt = F & NF.decoy ? (game.decoys.find((d) => d.no === N.k && d.team !== m.team && d.alive) || { parts: [null] }).parts[0] : F & NF.tgt && e && e.alive && e.team !== m.team ? e.part : null; if (F & NF.tgt && e) m.aim.copy(e.center).add(N.a); else m.aim.copy(N.a); m.faceAim = true; },
});

// ── 相手の機体の動き ──
Object.assign(Mech.prototype, {
  tell(k, ...a) { if (this.wire) net.emit(k, this.no, ...a); },
  // 動く前に：届いた値から操作を作る
  netPre() {
    const N = this.N, c = this.ctrl, F = N.F; this.resetCtrl(); this.en = this.maxEn; this.heat = false; this.poise = 0; this.stun = 99; if (!N.on) return; net.steer(this); const v = hyp(N.v.x, N.v.z); if (v > 3) { c.mx = N.v.x / v; c.mz = N.v.z / v; } c.boost = !!(F & NF.boost); c.jump = !!(F & NF.jump); c.guard = !!(F & NF.guard);
  },
  // 動いた後に：位置を届いた値へ寄せる。斬りかかっている間は、自分の機体からの距離で合わせる
  netMove(dt) {
    const N = this.N; if (!N.on || this.state === 'ult') return; const P = game.vs.m[N.b], age = Math.min(0.22, (performance.now() - N.t) / 1000), o = _v4.copy(N.p); if (this.state === 'drop') { if (!N.rel) { this.pos.x = o.x; this.pos.z = o.z; } return; } if (N.rel && P) o.add(P.pos); else o.addScaledVector(N.v, age);
    if (this.state !== 'dash') this.vel.lerp(N.v, 1 - Math.exp(-20 * dt)); this.pos.addScaledVector(this.vel, dt); const d = this.pos.distanceTo(o); if (d > 45) this.pos.copy(o); else this.pos.lerp(o, 1 - Math.exp(-(N.rel ? 14 : 10) * dt)); const h = game.stage.h(this.pos.x, this.pos.z); if (this.pos.y < h) this.pos.y = h;
    const g = !!(N.F & NF.ground); if (g && !this.ground && this.state !== 'fly') { this.landV = 0.7; audio.sfx('land', this.pos, 0.7); fx.dust(this.pos, 1.2); } this.ground = g; this.yaw = dampAng(this.yaw, N.yaw, 16, dt); this.hidden = !!(N.F & NF.hidden); if (N.chg > 0.05 && this.arm.W.k === 'charge') { this.arm.hold = 0.4; this.aimHold = 0.4; this.chargeFx(this.arm, N.chg); }
  },
  // 自分の攻撃が相手に当たって見えたとき。火花だけを出し、耐久は相手の端末が決める
  netHit(d, o) {
    if (!this.alive || this.state === 'drop' || this.state === 'ult' || this.inv > 0) return 0; const src = o.src, front = o.from && Math.abs(angDiff(this.yaw, Math.atan2(o.from.x - this.pos.x, o.from.z - this.pos.z))) < 1.35; if (this.guard && front && !o.pierce) { this.shieldV = 1; audio.sfx('guard', this.center); if (this.gT < Math.max(0.24, this.mod.jg)) return -1; }
    this.flashV = Math.min(1, this.flashV + 0.4); this.jolt = Math.min(1, this.jolt + 0.35); this.lastHit = this.t; if (this.bar > 0) this.barV = 1; if (this.mod.thorn && o.type === 'melee' && src && src.alive && !o.thorn) game.later(0.02, () => src.alive && src.damage(this.mod.thorn, { src: this, from: this.pos, st: 60, type: 'melee', thorn: 1 })); return Math.max(1, d);
  },
});
// ページを閉じるときは、待たずに部屋を出る
addEventListener('pagehide', () => { const L = net.link; net.leave(); if (L instanceof WsLink) L.close(); });
// 別のアプリから戻ったとき。画面が止まっていた間の時間は、相手が静かだった時間に数えない
document.addEventListener('visibilitychange', () => { if (document.hidden) return; const t = performance.now(); net.wait = t; for (const q of net.P) if (q) q.rxT = q.liveT = t; });
