// ───────── 対戦：CPUとの1対1と、1台の画面を分ける2人対戦 ─────────
// 機体ごとの強さの調整。AIどうしの総当たりの結果から決めた。平方根を、耐久と攻撃力の両方にかける
const BALANCE = { ace: 1.72, tank: 1.67, jet: 1.56, spider: 0.9, wheel: 1.93, titan: 0.56, u0: 1.02, u1: 0.88, u2: 1.27, u3: 0.66, u4: 1.25, u5: 0.75, u6: 0.62, u7: 1.14, u8: 0.88, u9: 0.49, u10: 0.82 };
// CPUの攻撃の強さ（難しさごと）と、勝ったときの資金
const CPU_DMG = [0.4, 0.62, 0.9], CPU_PAY = [300, 600, 1200], NET_PAY = 900, VS_HP = 2.8;
const VS_STAGES = ['city', 'night', 'desert', 'ice', 'moon'];
const versus = {
  mission() { return { versus: true, stage: save.vs.stage, name: '対戦', goal: `${(save.vs.net && net.rule || save.vs).need}本先取`, song: 'battle', run: match }; },
  // i=0 は1P、1 は2P（CPU）の機体。部品と塗装は、保存した組み合わせか、格納庫で付けたもの。印は1Pだけに付く
  machine(i) {
    const C = save.vs; if (i && C.net) return net.pal && this.differ({ ...net.pal }); const side = C.side[i], veh = C.veh[i], s = C.set[i] === '' ? null : save.sets[C.set[i]], q = s && s.side === side && s.veh === veh ? s : { paint: save.paints[veh] || 0, kit: save.kits[veh], look: save.looks[veh], tune: save.tunes[veh] };
    const o = { side, veh, paint: q.paint < paintsOf(side, veh).length ? q.paint : 0, kit: q.kit || KIT0, look: q.look || LOOK0, tune: q.tune || TUNE0, mark: i ? null : save.mark }; return i ? this.differ(o) : o;
  },
  // 1Pと同じ機体で同じ色のときは、色を変える
  differ(o) { const a = this.machine(0); if (o.veh !== a.veh || o.side !== a.side || o.paint !== a.paint || lookTag(o.look) !== lookTag(a.look)) return o; o.paint = (a.paint + 1) % paintsOf(o.side, o.veh).length; o.look = { ...o.look, c: {} }; return o; },
  // 2人の操作。選んでいない、または外れたときは、つながっている物から決める
  kinds() { const L = pad.list().map((g) => 'pad' + g.index); if (isTouch) L.push('touch'); if (!isTouch || matchMedia('(any-pointer: fine)').matches) L.push('key'); return L; },
  devs() {
    const K = this.kinds(), P = K.filter((k) => k.startsWith('pad')), base = isTouch ? 'touch' : 'key'; let [a, b] = save.vs.dev.map((d) => (K.includes(d) ? d : ''));
    if (!a) a = P.find((d) => d !== b) || base; if (!b) b = P.find((d) => d !== a) || base; if (a === b && a.startsWith('pad')) b = P.find((d) => d !== a) || base; return a === 'key' && b === 'key' ? ['keyL', 'keyR'] : [a, b];
  },
  // コントローラーが外れたまま続けるとき：つながっている別のものか、タッチ、キーボードに替える
  fixDevs(g) {
    const L = pad.list().map((q) => q.index), S = g.seats, put = (i, d) => { S[i].inp = input.sub(d, S[i].inp.root); }; let n = 0;
    S.forEach((s, i) => { const I = s.inp, o = S[1 - i].inp; if (I.dev !== 'pad' || L.includes(I.pad)) return; n++; const f = L.find((q) => !(o.dev === 'pad' && o.pad === q)); if (f !== undefined) put(i, 'pad' + f); else if (isTouch) put(i, 'touch'); else if (o.dev.startsWith('key')) { put(0, 'keyL'); put(1, 'keyR'); } else put(i, 'key'); });
    if (!n) return; g.arrange(); S.forEach((s) => { s.hud.rack(s.m); }); input.mode(); pad.toast(S.map((s, i) => `${i + 1}P：${this.devName(s.inp.dev === 'pad' ? 'pad' + s.inp.pad : s.inp.dev)}`).join('　'));
  },
  devName(d) { if (!d.startsWith('pad')) return { touch: 'タッチ', key: 'キーボードとマウス', keyL: 'キーボードの左側', keyR: 'キーボードの右側' }[d]; const P = pad.list().map((g) => 'pad' + g.index); return 'コントローラー' + (P.length > 1 ? P.indexOf(d) + 1 : ''); },
  // ── 対戦の開始 ──
  start(g, M, idx) {
    const C = save.vs.net ? { ...net.rule, two: false, net: true, lv: 1, side: [save.vs.side[0], net.pal.side] } : save.vs; g.load(C.stage || pick(VS_STAGES)); g.mission = M; g.idx = idx; g.side = C.side[0]; g.foe = C.side[1]; g.time = g.dealt = g.taken = g.score = g.kills = g.slow = g.stop = g.waveNo = g.dist0 = 0; g.goal = ''; g.goalFn = g.bossHelp = g.over = null;
    const st = () => ({ dmg: 0, hit: 0, ult: 0, jg: 0 }); g.vs = { two: C.two, net: !!C.net, go: !C.net, goR: 0, time: C.time, need: C.need, lv: C.two ? 1 : C.lv, win: [0, 0], m: [null, null], st: [st(), st()], round: 0, live: false, end: null, t: C.time };
    if (C.two) g.split(this.devs()); document.body.dataset.side = g.side; g.script = M.run(g); g.wait = 0; this.round(g); audio.play(M.song); g.state = 'play'; input.resetAll(); input.mode();
  },
  // 向かい合わせに降ろして、次の1本を始める
  round(g) {
    const V = g.vs, D = 66; g.wipe(); V.round++; V.t = V.time; V.live = false; V.end = null; V.ko = 0; V.ready = false; if (V.net) V.go = V.goR >= V.round; g.slow = g.stop = 0; g.player = null;
    const at = () => { const a = rand(TAU); return [-1, 1].map((k) => g.free(Math.sin(a) * D * k, Math.cos(a) * D * k, 0, 24, 0, PI, 12)); }, Q = V.net ? net.same(at) : at(); if (V.net && !net.host) Q.reverse();
    V.m = [0, 1].map((i) => { const q = Q[i], o = this.machine(i), hum = !i || V.two || V.net, k = Math.sqrt(BALANCE[o.veh] || 1); const m = g.spawn('ace', o.side, i, q.x, q.z, { ...o, player: hum, dropT: 1.3, here: false, net: !!i && V.net, wire: !i && V.net, vs: { hp: VS_HP * k, dmg: (hum ? 1 : CPU_DMG[V.lv]) * k } }); m.no = i; m.stat = V.st[i]; return m; });
    trimUnits(new Set(V.m.map((m) => m.model))); V.m.forEach((m, i) => { const e = V.m[1 - i]; m.yaw = Math.atan2(e.pos.x - m.pos.x, e.pos.z - m.pos.z); });
    g.seats.forEach((s, i) => { const m = V.m[i], o = s === g.seat ? g : s; s.m = m; m.seat = s; o.player = m; Object.assign(o, { camYaw: m.yaw, camPitch: -0.12, look: 9, shk: 0, fovKick: 0, seenT: [] }); o.anchor.copy(m.pos); s.hud.reset(); s.hud.dk = ''; s.hud.hl = 1; s.hud.rack(m); if (!V.two) s.hud.boss(V.m[1]); s.hud.el.play.dataset.side = m.side; s.inp.reset(); });
    // 1人のときは相手、自分の順に映す。2人のときは自分の機体を映す
    const len = V.round > 1 ? 1.9 : V.two ? 2.6 : 3.4; g.cineOn(len, (t) => { const P = g.player, foe = !V.two && V.round === 1 && t < len * 0.52, m = foe ? V.m[1] : P, h = g.stage.h(m.pos.x, m.pos.z), y = m.yaw + (foe ? -0.5 : 0.55) + t * 0.08, R = 20 + m.K.h * 0.55; camera.position.set(m.pos.x + Math.sin(y) * R, h + 4.5, m.pos.z + Math.cos(y) * R); g.clearCam(_v1.set(m.pos.x, h + 10, m.pos.z)); camera.lookAt(m.pos.x, Math.min(m.pos.y + m.K.h * 0.6, h + 70), m.pos.z); });
    this.tell(g, () => (V.win[0] === V.need - 1 && V.win[1] === V.need - 1 ? '最終戦' : `第 ${V.round} 戦`)); audio.sfx('lock');
  },
  tell(g, f) { g.seats.forEach((s, i) => { const t = f(i); if (t) s.hud.note(t); }); },
  tick(g, dt) {
    const V = g.vs; if (V.live && V.end === null && V.time) { const was = Math.ceil(V.t); V.t = Math.max(0, V.t - dt); const n = Math.ceil(V.t); if (n !== was && n <= 5 && n) audio.sfx('lock', null, 0.7); if (!V.t && (!V.net || net.host)) { const r = V.m.map((m) => m.hp / m.maxHp); this.settle(g, Math.abs(r[0] - r[1]) < 0.004 ? 2 : r[0] > r[1] ? 0 : 1, true); } }
    const t = V.time ? Math.ceil(V.t) : ''; g.seats.forEach((s, i) => s.hud.duel(V.win[i], V.win[1 - i], V.need, t));
  },
  kill(g, m) { if (g.vs.end === null && !g.vs.net) this.settle(g, 1 - m.no); },
  // 1本の決着。w：勝った番号、2 は引き分け（両方に1本）
  settle(g, w, time, win) {
    const V = g.vs; V.end = w; V.live = false; for (const i of [0, 1]) if (w === i || w === 2) { V.win[i]++; V.m[i].inv = 99; } if (win) V.win = win; if (V.net && net.host) net.emit('E', V.round, w, time ? 1 : 0, ...V.win); if (time) for (const m of V.m) m.inv = 99; g.slow = time ? 0 : 1.2; g.focus = null; if (Math.max(...V.win) >= V.need) audio.stop(1.6);
    this.tell(g, (i) => (time ? '時間切れ　' : '') + (w === 2 ? '引き分け' : w === i ? '勝ち' : '負け'));
  },
  finish(g) {
    const V = g.vs, [a, b] = V.win, w = a === b ? 2 : a > b ? 0 : 1, pay = !V.two && w === 0 ? (V.net ? NET_PAY : CPU_PAY[V.lv]) : 0; if (pay) { save.money += pay; save.store(); } g.state = 'result'; net.menu = false; input.resetAll(); input.free(); input.mode(); ui.vsResult(V, w, pay);
  },
  // オンラインの相手がいなくなった
  abort(g, msg) { const V = g.vs, D = document.pointerLockElement; net.menu = false; g.state = 'result'; g.over = 'vs'; audio.thruster(0); input.resetAll(); if (D) input.free(); input.mode(); ui.vsResult(V, 3, 0, msg); },
};
// 何本か先に取るまで繰り返す（1本目は start で始めている）
function* match(g) {
  const V = g.vs; for (;;) { yield 0.02; versus.tell(g, () => '戦闘開始'); V.live = true; audio.sfx('alert'); yield () => V.end !== null; yield 2.7; if (Math.max(...V.win) >= V.need) return; versus.round(g); }
}
