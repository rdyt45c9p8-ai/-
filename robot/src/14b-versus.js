// ───────── 対戦のルール：1対1から3対3、1対1対1対1まで ─────────
// 機体ごとの強さの調整。AIどうしの総当たりの結果から決めた。硬い機体は硬いまま、もろい機体はもろいままにするため、耐久には少しだけ、攻撃力には多めにかける
const BALANCE = { ace: 2.1, tank: 0.88, jet: 1.0, spider: 0.95, wheel: 1.35, titan: 0.62, u0: 1.6, u1: 0.97, u2: 1.2, u3: 0.6, u4: 2.35, u5: 1.02, u6: 0.57, u7: 1.62, u8: 0.82, u9: 0.58, u10: 1.1, u11: 0.42, u12: 2.85, u13: 0.145, u14: 1.0, u15: 0.18, u16: 1.18, u17: 0.72, u18: 0.92, u19: 1.12, u20: 0.73, u21: 0.73, u22: 0.66, u23: 1.38, u24: 0.49, u25: 0.73, u26: 0.88, u27: 0.21, u28: 0.52, u29: 1.65, u30: 0.97, u31: 1.16, u32: 0.57, u33: 1.43, u34: 1.54, u35: 1.6, u36: 1.82, u37: 0.89, u38: 0.12, u39: 1.18, u40: 1.59, u41: 0.81, u42: 0.61, u43: 0.15, u44: 1.74, u45: 0.56, u46: 1.6, u47: 0.82, x01: 0.103, x02: 0.55, x03: 0.25 };
const evenHp = (v) => (BALANCE[v] || 1) ** 0.3, evenAtk = (v) => (BALANCE[v] || 1) ** 0.7;
// CPUの攻撃の強さ（難しさごと）と、勝ったときのコイン
const CPU_DMG = [0.4, 0.62, 0.9, 1.15, 1.45], CPU_HP = [1, 1, 1, 1.25, 1.6], CPU_PAY = [300, 600, 1200, 2400, 4000], NET_PAY = 900, VS_HP = 2.8;
const VS_STAGES = ['city', 'night', 'desert', 'ice', 'moon'];
// 形式。t は、席ごとの組の番号
const SEATS = 6; // 1つの対戦に出られる機体の数の上限
const FORMS = {
  '1v1': { n: '1対1', t: [0, 1] }, '1v1v1': { n: '1対1対1', t: [0, 1, 2] }, '1v1v1v1': { n: '1対1対1対1', t: [0, 1, 2, 3] },
  '2v1': { n: '2対1', t: [0, 0, 1] }, '1v2': { n: '1対2', t: [0, 1, 1] }, '2v2': { n: '2対2', t: [0, 0, 1, 1] }, '3v3': { n: '3対3', t: [0, 0, 0, 1, 1, 1] },
};
// 1台で2人のとき、2Pを敵の組に入れる形
const PAIRS = { '2v1': [0, 1, 0], '2v2': [0, 1, 0, 1], '3v3': [0, 1, 0, 0, 1, 1] };
// 人数の少ない側に足す強さ（ハンデ）
const ODDS = { hp: 2.1, dmg: 1.75 };
// 強いCPUに付ける部品。測った強さ（POWER）がいちばん高い物を選ぶ。機体に合わない物は付けない
const strongKits = {}, strongKit = (v) => {
  if (!MODS[v] || LORDS.includes(v)) return KIT0; if (strongKits[v]) return strongKits[v]; const P = (g, i) => (shop.stock(v, g, i) ? 0 : shop.power(shop.key(v, g, i))), top = (g) => { let b = 0; MODS[v][g].forEach((_, i) => { if (P(g, i) > P(g, b)) b = i; }); return b; }, w = [];
  if (!VEH[v].cut) GUN0[v].forEach((_, at) => { let b = -1; for (let i = 0; i < kitN(v, 'w'); i++) { if (w.includes(i) || !okAt(v, at, i)) continue; const W = WPN[wId(v, i)]; if (!at && (W.k === 'melee' || W.rng[1] < 100)) continue; if (b < 0 || P('w', i) > P('w', b)) b = i; } w.push(b); });
  return (strongKits[v] = { o: top('o'), a: top('a'), s: podsOf(v) ? top('s') : 0, b: top('b'), e: Array.from({ length: 14 }, (_, i) => i + 1).reduce((a, i) => (shop.power('dr' + i) > shop.power('dr' + a) ? i : a), 1), w: w.length ? w : null });
};
const versus = {
  // いま効いている設定。部屋に入った側は、作った側が決めた値を使う
  cfg() { const C = save.vs, R = C.net && net.rule && (net.live || net.on && !net.host) ? net.rule : null; return R ? { ...C, ...R, two: false } : C.net ? { ...C, two: false } : C; },
  teams(C = this.cfg()) { return C.two && C.pair === 'foe' && PAIRS[C.form] || FORMS[C.form].t; },
  // 席 i に座っている人。0 が自分（1P）、-1 は CPU
  seat(i, C = this.cfg()) { return C.net ? (C.seat || (net.link && net.host ? net.seat : [0]))[i] ?? -1 : i === 0 || C.two && i === 1 ? i : -1; },
  // 席 i のCPUの強さ。人の味方になるCPUは、強くなりすぎないようにする
  grade(i, C = this.cfg()) { const T = this.teams(C), hum = (t) => T.some((q, j) => q === t && this.seat(j, C) >= 0); return hum(T[i]) && T.some((t) => !hum(t)) ? Math.min(C.lv, 2) : C.lv; },
  // 席 i のCPUに、強い部品をそろえるか
  hard(i, C = this.cfg()) { const T = this.teams(C), hum = (t) => T.some((q, j) => q === t && this.seat(j, C) >= 0); return !!C.ck && this.seat(i, C) < 0 && !(hum(T[i]) && T.some((t) => !hum(t))); },
  // 自分の席
  me(C = this.cfg()) { return C.net ? Math.max(0, this.teams(C).findIndex((_, i) => this.seat(i, C) === net.me)) : 0; },
  // 準備の画面と結果で、左と右のどちらに置くか。左が自分の組。全員が敵のときは、半分ずつに分ける
  cols(C = this.cfg()) { const T = this.teams(C), my = this.me(C), L = [my, ...T.map((_, i) => i).filter((i) => i !== my)], ffa = T.length > 2 && new Set(T).size === T.length; return ffa ? [L.slice(0, T.length >> 1), L.slice(T.length >> 1)] : [L.filter((i) => T[i] === T[my]), L.filter((i) => T[i] !== T[my])]; },
  tags(C = this.cfg()) {
    const S = this.teams(C).map((_, i) => this.seat(i, C)), many = S.filter((p) => p < 0).length > 1; let c = 0;
    return S.map((p) => (p < 0 ? 'CPU' + (many ? ++c : '') : !C.net ? p + 1 + 'P' : p === net.me ? '自分' : S.length === 2 ? '相手' : p + 1 + 'P'));
  },
  mission() { const C = this.cfg(); return { versus: true, stage: C.stage, name: FORMS[C.form].n + 'の対戦', goal: `${C.need}本先取`, song: 'battle', run: match }; },
  // 準備の画面で選んだ k 番目の機体（0 は自分）。部品と塗装は、保存した組み合わせか、格納庫で付けたもの。印は自分だけに付く
  own(k) {
    const C = save.vs, side = C.side[k], veh = (!k || C.two && k === 1) && !shop.has(C.veh[k]) ? 'u0' : C.veh[k], s = C.set[k] === '' ? null : save.sets[C.set[k]], q = s && s.side === side && s.veh === veh ? s : { paint: save.paints[veh] || 0, kit: save.kits[veh], look: save.looks[veh], tune: save.tunes[veh] };
    return { side, veh, paint: q.paint < paintsOf(side, veh).length ? q.paint : 0, kit: q.kit || KIT0, look: q.look || LOOK0, tune: q.tune || TUNE0, mark: k ? null : save.mark, pl: this.pilot(k) };
  },
  // k 番目の機体に乗る人。決めていないCPUには、機体が得意な人が乗る
  pilot(k) { const C = save.vs, side = C.side[k], veh = C.veh[k], p = +C.plt[k]; if (k && crewOk(side, p)) return p; if (!k || C.two && k === 1) return riderOf(side, veh); const A = crewOf(side), L = A.filter((q) => fit(q, VEH[veh].cls) > 0); return L[k % L.length] || A[k]; },
  // すべての席の機体。まだ決まっていない席は null
  machines() {
    const C = this.cfg(), T = this.teams(C), L = []; let c = 0;
    T.forEach((_, i) => {
      const p = this.seat(i, C); let o; if (!C.net) o = this.own(i); else if (net.live) o = { ...C.looks[i] }; else if (p === net.me) o = this.own(0); else if (p >= 0) o = net.P[p] && net.P[p].pal ? { ...net.P[p].pal } : null; else { c++; o = C.cpu ? C.cpu[c - 1] && { ...C.cpu[c - 1] } || null : T.length > 2 ? this.own(c) : null; }
      if (o && !net.live && this.hard(i, C)) o.kit = strongKit(o.veh);
      // 前の席と同じ機体で同じ色のときは、色を変える
      if (o) { const n = paintsOf(o.side, o.veh).length, same = () => L.some((a) => a && o.veh === a.veh && o.side === a.side && o.paint === a.paint && lookTag(o.look) === lookTag(a.look)); for (let k = 0; k < n && same(); k++) { o.paint = (o.paint + 1) % n; o.look = { ...o.look, c: {} }; } } L.push(o);
    }); return L;
  },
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
    const C = this.cfg(), N = !!C.net, T = this.teams(C), n = T.length, me = this.me(C), S = T.map((_, i) => this.seat(i, C)), big = Math.max(...T.map((t) => T.filter((q) => q === t).length)); g.load(C.stage || pick(VS_STAGES)); g.mission = M; g.idx = idx;
    g.time = g.dealt = g.taken = g.score = g.kills = g.slow = g.stop = g.waveNo = g.dist0 = 0; g.goal = ''; g.goalFn = g.bossHelp = g.over = null; const nt = Math.max(...T) + 1, cpu = S.some((p) => p < 0);
    // T：席ごとの組、win：組ごとの取った数、own：席の機体を動かす端末、edge：ハンデを足す席
    g.vs = { two: C.two, net: N, go: !N, goR: 0, time: C.time, need: C.need, lv: cpu ? C.lv : 1, n, T, nt, me, sit: C.two ? [0, 1] : [me], win: Array(nt).fill(0), m: [], st: T.map(() => ({ dmg: 0, hit: 0, ult: 0, jg: 0, ko: 0 })), tag: this.tags(C), hum: S.map((p) => p >= 0), own: S.map((p) => Math.max(0, p)), edge: T.map((t) => C.hc && T.filter((q) => q === t).length < big), kit: N ? this.machines() : null, round: 0, live: false, end: null, t: C.time };
    g.vs.lvl = T.map((_, i) => (cpu && S[i] < 0 ? this.grade(i, C) : 1));
    if (C.two) g.split(this.devs()); g.script = M.run(g); g.wait = 0; this.round(g); g.side = g.vs.m[me].side; document.body.dataset.side = g.side; audio.play(M.song); g.state = 'play'; input.resetAll(); input.mode();
    // 読みこんでいる間に抜けた人の機体は、CPU が動かす
    if (N && net.host) g.vs.own.forEach((p, i) => { if (p && !net.P[p]) { net.adopt(i); net.emit('O', i); } });
  },
  // 組ごとに離して降ろし、次の1本を始める
  round(g) {
    const V = g.vs, T = V.T, D = V.n > 4 ? 84 : V.n > 2 ? 74 : 66; g.wipe(); V.round++; V.t = V.time; V.live = false; V.end = V.ko = null; V.fall = []; V.fast = 0; V.ready = false; if (V.net) V.go = V.goR >= V.round; g.slow = g.stop = 0; g.player = null;
    const at = () => { const a = rand(TAU); return T.map((t, i) => { const L = T.map((q, j) => (q === t ? j : -1)).filter((j) => j >= 0), k = (L.indexOf(i) - (L.length - 1) / 2) * 34, b = a + (t * TAU) / V.nt, x = Math.sin(b), z = Math.cos(b); return g.free(x * D + z * k, z * D - x * k, 0, V.n > 2 ? 9 : 24, 0, PI, 12); }); }, Q = V.net ? net.same(at) : at(), K = V.net ? V.kit : this.machines();
    V.m = T.map((t, i) => {
      const o = K[i], q = Q[i], hum = V.hum[i], far = V.net && V.own[i] !== net.me, E = V.edge[i] ? ODDS : { hp: 1, dmg: 1 }; const m = g.spawn('ace', o.side, t, q.x, q.z, { ...o, player: hum, dropT: 1.3, here: false, net: far, wire: V.net && !far, vs: { hp: VS_HP * evenHp(o.veh) * E.hp * (hum ? 1 : CPU_HP[V.lvl[i]]), dmg: (hum ? 1 : CPU_DMG[V.lvl[i]]) * evenAtk(o.veh) * E.dmg } }); if (hum || far) m.brain = null; m.no = i; m.lv = V.lvl[i]; m.stat = V.st[i]; m.tag = V.tag[i]; return m;
    });
    trimUnits(new Set(V.m.map((m) => m.model))); if (V.round === 1) for (const m of V.m) if (m.pl) voice.warm('p' + m.pl); V.m.forEach((m) => { const e = V.m.filter((q) => q.team !== m.team).sort((a, b) => a.pos.distanceTo(m.pos) - b.pos.distanceTo(m.pos))[0]; m.yaw = Math.atan2(e.pos.x - m.pos.x, e.pos.z - m.pos.z); });
    g.seats.forEach((s, i) => { const m = V.m[V.sit[i]], o = s === g.seat ? g : s, L = V.m.filter((e) => e !== m); s.m = m; m.seat = s; Object.assign(o, { player: m, camYaw: m.yaw, camPitch: -0.12, look: 9, shk: 0, fovKick: 0, seenT: [], watch: null, deadT: 0 }); o.anchor.copy(m.pos); s.hud.reset(); s.hud.dk = ''; s.hud.hl = 1; s.hud.rack(m); if (V.n > 2) s.hud.crew(L.sort((a, b) => (b.team === m.team) - (a.team === m.team)), m); else if (!V.two) s.hud.boss(L[0]); s.hud.el.play.dataset.side = m.side; s.inp.reset(); });
    // 1人のときは、ほかの機体を順に映してから自分を映す。2人のときは自分の機体を映す
    const show = !V.two && V.round === 1, O = V.m.filter((m) => m !== V.m[V.me]), each = V.n > 4 ? 0.95 : V.n > 2 ? 1.25 : 1.77, len = show ? O.length * each + 1.65 : V.round > 1 ? 1.9 : 2.6;
    g.cineOn(len, (t) => { const j = show ? Math.floor(t / each) : 99, foe = j < O.length, m = foe ? O[j] : g.player, h = g.stage.h(m.pos.x, m.pos.z), y = m.yaw + (foe ? -0.5 : 0.55) + t * 0.08, big = m.K.fly ? m.K.alt || 24 : 0, R = 20 + m.K.h * 0.55 + (m.K.alt || 0); camera.position.set(m.pos.x + Math.sin(y) * R, h + 4.5 + big * 1.25, m.pos.z + Math.cos(y) * R); g.clearCam(_v1.set(m.pos.x, h + 10 + big, m.pos.z)); camera.lookAt(m.pos.x, Math.min(m.pos.y + m.K.h * 0.6, h + 5 + big + m.K.h * 0.6), m.pos.z); });
    this.tell(g, () => (V.win.every((w) => w === V.need - 1) ? '最終戦' : `第 ${V.round} 戦`)); audio.sfx('lock');
  },
  tell(g, f) { g.seats.forEach((s) => { const t = f(s.m.team, s); if (t) s.hud.note(t); }); },
  tick(g, dt) {
    const V = g.vs, boss = !V.net || net.host; if (V.live && V.end === null && V.time) { const was = Math.ceil(V.t); V.t = Math.max(0, V.t - dt); const n = Math.ceil(V.t); if (n !== was && n <= 5 && n) audio.sfx('lock', null, 0.7); if (!V.t && boss) { const r = V.win.map((_, t) => { const L = V.m.filter((m) => m.team === t); return L.reduce((a, m) => a + Math.max(0, m.hp) / m.maxHp, 0) / L.length; }), top = Math.max(...r); this.settle(g, r.map((v, t) => (top - v < 0.004 ? t : -1)).filter((t) => t >= 0), true); } }
    if (V.live && V.end === null && boss) this.judge(g);
    // 人がみんな倒れて CPU だけになったら、早送りする
    V.fast = !V.net && V.live && V.end === null && !V.m.some((m, i) => V.hum[i] && m.alive) ? V.fast + dt : 0;
    const t = V.time ? Math.ceil(V.t) : ''; g.seats.forEach((s) => { const a = s.m.team; s.hud.duel(V.win.map((w, i) => ({ w, i })).sort((p, q) => (q.i === a) - (p.i === a)).map(({ w, i }) => [w, V.nt > 2 ? g.tint(i, s.m) : '']), V.need, t); });
  },
  // 残っている組が1つになったら決着。同時に倒れたときは引き分けにするため、少しだけ待つ
  judge(g) {
    const V = g.vs, now = V.net ? performance.now() / 1000 : g.time, L = V.win.map((_, t) => V.m.some((m) => m.team === t && m.alive)), n = L.filter(Boolean).length; L.forEach((v, t) => { if (!v && V.fall[t] === undefined) V.fall[t] = now; }); if (n > 1) return; if (V.ko === null) V.ko = now;
    if (n && now - V.ko < (V.net ? 0.26 : 0.1)) return; const last = Math.max(...V.fall.filter((v) => v !== undefined)); this.settle(g, L.map((v, t) => (n ? v : V.fall[t] > last - 0.6) ? t : -1).filter((t) => t >= 0));
  },
  // 機体が1台倒れた
  kill(g, m, o = {}) { const V = g.vs, k = o.src && o.src.owner || o.src; if (k && k.team !== m.team && V.n > 2) bark(k, 'k'); if (k && k.stat && k.team !== m.team) k.stat.ko++; if (V.end === null && V.n > 2) this.tell(g, (t, s) => (s.m === m ? '機体大破' : (V.tag[m.no] || m.tag || m.name) + ' 撃破')); },
  // 1本の決着。W：勝った組。2つ以上なら引き分けで、どれにも1本入る
  settle(g, W, time, win) {
    const V = g.vs; V.end = W.length === 1 ? W[0] : -1; V.live = false; if (win) V.win = win; else for (const t of W) V.win[t]++; for (const m of V.m) if (time || W.includes(m.team)) m.inv = 99; if (V.net && net.host) net.emit('E', V.round, W, time ? 1 : 0, V.win); g.slow = time ? 0 : 1.2; g.focus = null; if (Math.max(...V.win) >= V.need) audio.stop(1.6);
    this.tell(g, (t) => (time ? '時間切れ　' : '') + (!W.includes(t) ? '負け' : W.length > 1 ? '引き分け' : '勝ち'));
  },
  // 全部の結果。w：いちばん多く取った組、-1 は引き分け
  finish(g) {
    const V = g.vs, top = Math.max(...V.win), L = V.win.map((v, t) => (v === top ? t : -1)).filter((t) => t >= 0), w = L.length === 1 ? L[0] : -1, my = V.T[V.me], foes = V.T.filter((t) => t !== my).length, one = V.net || !V.T.some((t, i) => V.hum[i] && t !== my), pay = one && w === my ? (V.net ? NET_PAY : Math.round(CPU_PAY[V.lv] * clamp(foes / (V.n - foes), 0.5, 2))) : 0;
    const al0 = save.alka || 0; if (pay) { save.money += pay; alka.won(V); save.store(); } goals.add({ vs: 1, sortie: 1 }); { const m = w === my || !one && w >= 0 ? V.m[V.T.findIndex((t, i) => t === w && (V.hum[i] || one && i === V.me))] : V.m[V.me]; voice.stop(); setTimeout(() => m && voice.play('p' + m.pl, w === -1 ? 'sel' : m.team === w ? 'win' : 'lose', { pri: 9 }), 500); } g.state = 'result'; net.menu = net.live = false; input.resetAll(); input.free(); input.mode(); ui.vsResult(V, w, pay); if (save.alka > al0) $('wNote').textContent += ($('wNote').textContent ? ' ' : '') + `${save.alka - al0}アルカを手に入れた。`;
  },
  // オンラインの相手がいなくなった
  abort(g, msg) { const V = g.vs, D = document.pointerLockElement; net.menu = net.live = false; g.state = 'result'; g.over = 'vs'; audio.thruster(0); input.resetAll(); if (D) input.free(); input.mode(); ui.vsResult(V, -2, 0, msg); },
};
// 何本か先に取るまで繰り返す（1本目は start で始めている）
function* match(g) {
  const V = g.vs; for (;;) { yield 0.02; versus.tell(g, () => '戦闘開始'); if (V.round === 1) bark(V.m[V.me], 'go'); V.live = true; audio.sfx('alert'); yield () => V.end !== null; yield 2.7; if (Math.max(...V.win) >= V.need) return; versus.round(g); }
}
