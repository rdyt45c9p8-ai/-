// ───────── 戦闘中の表示 ─────────
// パイロットの顔。1枚の絵（横7人、縦2段）から、その人の所を出す。top は上から何割を見せるか
const faceOn = (e, p, w, top = 1) => { if (p === KING) { const q = w / 400; e.style.cssText = `width:${w}px;height:${481 * q * top}px;background:url(${KINGART}) ${-205 * q}px ${-135 * q}px / ${864 * q}px ${1152 * q}px no-repeat`; return e; } const k = w / 178, c = (p - 1) % 7, r = p > 7 ? 1 : 0; e.style.cssText = `width:${w}px;height:${214 * k * top}px;background:url(${FACES}) ${-c * w}px ${-r * 214 * k}px / ${1246 * k}px ${428 * k}px no-repeat`; return e; };
// 戦闘中のせりふ：[強さ, 次に言うまでの秒数, 言う割合, 文字も出すか]
const BARKS = { go: [6, 0, 1, 1], awk: [7, 0, 1, 1], ult: [8, 0, 1, 1], low: [6, 12, 1, 1], win: [9, 0, 1, 1], lose: [9, 0, 1, 1], k: [3, 4, 0.8, 0], hurt: [2, 9, 0.7, 0], mel: [1, 7, 0.45, 0] };
const bark = (m, key) => {
  if (!m || !m.pl || game.state !== 'play') return; const [pri, gap, odds, txt] = BARKS[key], B = m.bk || (m.bk = {}), t = performance.now() / 1000, own = !!m.seat; if (t - (B[key] || -99) < gap || Math.random() > odds * (own || pri > 5 ? 1 : 0.5)) return;
  const H = m.seat ? m.seat.hud : hud, p = own ? pri : pri - 0.5; if (!voice.free(p) || H.cur && !H.cur.o.soft && !own) return; B[key] = t; const k = key === 'k' ? (B.n = !B.n) ? 'k1' : 'k2' : key, id = 'p' + m.pl, d = voice.play(id, k, { pri: p, radio: !own, vol: own ? 1 : 0.8 }); if (txt && (own || !game.duo)) H.murmur(m.pl, SAYS[id][k], d);
};
const hud = {
  pops: [], warns: [], hurts: [], comms: [], edge: 0,
  init(root = $('play')) { const get = (n) => (n === 'play' ? root : root.querySelector('#' + n)); this.root = root; this.cv = get('mark'); this.g = this.cv.getContext('2d'); this.el = {}; for (const n of ['hp', 'hpn', 'hpl', 'en', 'gauge', 'goal', 'comm', 'commN', 'commT', 'commP', 'cutP', 'face', 'note', 'cut', 'cutA', 'cutB', 'boss', 'bossN', 'bossB', 'bossL', 'hurt', 'white', 'awk', 'rack', 'play', 'mini', 'combo', 'barH', 'tag', 'padY', 'tip', 'duel', 'crew', 'watch']) this.el[n] = get(n); this.resize(); },
  resize() { if (!this.cv) return; const d = Math.min(2, devicePixelRatio || 1); this.d = d; this.w = this.root.clientWidth || innerWidth; this.h = this.root.clientHeight || innerHeight; this.cv.width = this.w * d; this.cv.height = this.h * d; const cs = getComputedStyle(this.root), n = (v) => parseFloat(cs.getPropertyValue(v)) || 0; this.sat = n('--sat'); this.sar = n('--sar'); },
  reset() { this.pops.length = this.warns.length = this.hurts.length = this.comms.length = 0; this.cur = null; this.el.comm.classList.remove('on'); this.el.note.classList.remove('on'); this.el.cut.classList.remove('on'); this.el.boss.classList.remove('on'); this.el.hurt.style.opacity = 0; this.el.white.style.opacity = 0; this.wh = 0; this.goal(''); this.last = {}; this.hitN = 0; this.nt = 0; this.crew([]); this.see(''); this.el.play.classList.remove('out'); },
  pop(t, p, c = '#fff', k = 1) { this.pops.push({ t, p: p.clone(), c, k, u: 0, life: 0.9, up: 5 }); },
  damage(p, d, crit) { const now = game.time; const q = this.pops.find((o) => o.dmg && o.u < 0.22 && o.p.distanceTo(p) < 9); this.hitT = now; this.hitN = now - (this.lastH || -9) < 1.6 ? this.hitN + 1 : 1; this.lastH = now; if (q) { q.dmg += d; q.t = String(Math.round(q.dmg)); q.crit = q.crit || crit; q.u = 0.05; return; } this.pops.push({ t: String(Math.round(d)), dmg: d, p: p.clone().add(V3(randS(3), 4 + randS(2), randS(3))), c: '#fff', crit, k: 1, u: 0, life: 0.75, up: 7 }); if (this.pops.length > 26) this.pops.shift(); },
  hurt(f, x, z) { this.hurts.push({ a: Math.atan2(x, z), u: 0 }); this.hv = Math.min(1, (this.hv || 0) + 0.35 + f * 3); if (this.hurts.length > 5) this.hurts.shift(); },
  note(t) { const e = this.el.note; e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); this.nt = 2.2; },
  cut(a, b, p) { const e = this.el.cut, P = this.el.cutP; P.hidden = !p; if (p) faceOn(P, p, innerHeight < 480 ? 150 : 200); this.el.cutA.textContent = a; this.el.cutB.textContent = b; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); this.ct = 1.25; },
  white(v) { this.wh = v; },
  // 対戦の表示：自分の組の取った数、残り時間、ほかの組の取った数。3組以上のときは色と数字で出す
  duel(L, need, t) {
    const k = L.join('/') + '/' + need + '/' + t, e = this.el.duel; if (this.dk === k) return; this.dk = k; e.classList.add('on'); const pips = ([n, c]) => { if (!c) return Array.from({ length: need }, (_, i) => el('i', i < n ? 'on' : '')); const u = el('u', '', String(n)); u.style.background = c; return [u]; };
    e.children[0].replaceChildren(...pips(L[0])); e.children[1].textContent = t; e.children[1].classList.toggle('low', t !== '' && t <= 10); e.children[2].replaceChildren(...L.slice(1).flatMap(pips));
  },
  // 3台以上の対戦：ほかの機体の耐久を並べて出す
  crew(L, me) { const E = this.el.crew; this.cw = L.map((m) => { const d = el('div'), w = el('span'), i = el('i'); d.style.setProperty('--c', game.tint(m.team, me)); w.append(i); d.append(el('b', '', m.tag), w); return { m, d, i, v: -1, on: null }; }); E.replaceChildren(...this.cw.map((q) => q.d)); E.classList.toggle('on', !!L.length); },
  // 倒れたあとの「観戦中」の表示
  see(t) { if (this.wt === t) return; this.wt = t; this.el.watch.textContent = t; this.el.watch.classList.toggle('on', !!t); },
  warn(m) { this.warns.push({ m, u: 0 }); if (this.warns.length > 4) this.warns.shift(); audio.sfx('alert'); },
  goal(t) { if (this.el.goal.textContent !== t) this.el.goal.textContent = t; },
  // 通信。o：p 顔の番号、id と key 声、soft ひとりごと（ほかの通信が来たらゆずる）
  say(n, t, o = {}) { if (this.cur && this.cur.o.soft) this.cur.u = 99; this.comms.push([n, t, o]); },
  murmur(p, t, sec) { if (this.cur && !this.cur.o.soft || this.comms.length) return; this.cur = null; this.comms.push([PILOT[p].s, t, { p, soft: true, sec }]); },
  get talking() { return !!this.cur || this.comms.length > 0; },
  boss(b) { this.B = b; if (b) { this.el.bossN.textContent = b.name; this.el.boss.classList.add('on'); } else this.el.boss.classList.remove('on'); },
  // メイン、サブ、肩の枠と、タッチのボタン。同じ引き金の武器は1つの枠にまとめて、いま撃てる数を出す。付けていない場所の枠は消える
  rack(m) {
    const R = this.el.rack, P = m.pod; this.m = m; this.root.querySelector('#stat').classList.toggle('pic', !!m.pl); if (m.pl) faceOn(this.el.face, m.pl, 58); this.sl = PLACE.map((p, i) => {
      const L = m.arms.filter((A) => A.g === i), pod = i === 2 && P, q = L.length ? { s: L[0].W.s + (L.length > 1 ? ` ほか${L.length - 1}` : ''), t: L[0].W.s, n: L.map((A) => A.W.name).join('、') } : pod ? { s: P.s, t: P.s, n: P.n } : null, T = [R.children[i], this.root.querySelector('.b-arm[data-act="' + ['fire', 'sub', 'pod'][i] + '"]')];
      T.forEach((b, z) => { b.hidden = !q; b.classList.remove('dry', 'on'); if (!q) return; b.classList.toggle('multi', L.length > 1); b.querySelector('span').textContent = z ? q.t : q.s; b.setAttribute('aria-label', p + '：' + q.n); }); return q ? { i, L, T, v: null, w: -1, z: null, on: null } : null;
    }).filter(Boolean); this.el.barH.hidden = !m.barMax; this.tag(''); this.caps();
  },
  // 枠に、いま使っている操作のボタンやキーを書く
  caps() {
    if (!this.m) return; const I = (this.m.seat && this.m.seat.inp) || input, d = I.dev, g = d === 'pad' || !d && input.padOn, K = g ? ['RT', 'RB', 'LB'] : d === 'keyL' ? ['F', 'Q', 'C'] : d === 'keyR' ? ['K', 'J', 'U'] : ['左クリック', '右クリック', 'C']; [...this.el.rack.children].forEach((b, i) => { const k = b.querySelector('kbd'); k.textContent = K[i]; k.className = g ? 'pk pk-' + K[i].toLowerCase() : ''; });
  },
  // いま効いている効果の表示。t 秒で消える（0なら出したまま）
  tag(s, t = 0) { this.el.tag.textContent = s; this.el.tag.classList.toggle('on', !!s); this.tgT = s && t ? t : 0; },
  // 1つの武器の [残りの弾の文字, たまり具合, 撃てないか]
  gauge1(m, A) { const W = A.W; if (W.k === 'melee') return ['', 1 - Math.max(0, A.cd) / W.cd, false]; if (W.ammo === 1) { const z = A.n <= 0; return [z ? String(Math.ceil((W.rt - A.rel) / (m.awake > 0 ? 1.7 : 1))) : '', z ? A.rel / W.rt : 1, z]; } return [A.dry ? '装填' : String(A.n), (A.n + (A.n < W.ammo ? Math.min(1, A.rel / W.rt) : 0)) / W.ammo, !!(A.dry || A.n <= 0)]; },
  slots(m, dt) {
    if (this.m !== m) this.rack(m);
    for (const q of this.sl) {
      const n = q.L.length; let v, w, z; if (!n) { const T = m.pod.cd * m.mod.pod; z = m.podN <= 0; v = z ? String(Math.ceil(m.podT)) : m.podX > 1 ? '×' + m.podN : ''; w = m.podT > 0 ? 1 - m.podT / T : 1; } else if (n === 1) [v, w, z] = this.gauge1(m, q.L[0]); else { let k = 0; w = 0; for (const A of q.L) { const g = this.gauge1(m, A); w += g[1] / n; if (!g[2]) k++; } z = !k; v = k + '/' + n; }
      w = Math.round(clamp01(w) * 60) / 60; const on = !!m.ctrl[TRIG[q.i]]; for (const b of q.T) { if (q.v !== v) b.querySelector('em').textContent = v; if (q.w !== w) b.querySelector('i').style.setProperty('--w', w); if (q.z !== z) b.classList.toggle('dry', z); if (q.on !== on) b.classList.toggle('on', on); } q.v = v; q.w = w; q.z = z; q.on = on;
    }
    if (m.barMax) this.bar('barH', m.bar / m.barMax); if (this.tgT > 0 && (this.tgT -= dt) <= 0) this.tag('');
  },
  text(id, v) { if (this.last[id] !== v) { this.last[id] = v; this.el[id].textContent = v; } },
  bar(id, v) { v = Math.round(clamp01(v) * 500) / 500; if (this.last[id] !== v) { this.last[id] = v; this.el[id].style.transform = `scaleX(${v})`; } },
  cls(id, c, on) { const k = id + c; if (this.last[k] !== on) { this.last[k] = on; this.el[id].classList.toggle(c, on); } },
  proj(p, o) { _v4.copy(p).project(camera); o.x = (_v4.x * 0.5 + 0.5) * this.w; o.y = (-_v4.y * 0.5 + 0.5) * this.h; o.b = _v4.z > 1; o.in = !o.b && o.x > 0 && o.x < this.w && o.y > 0 && o.y < this.h; return o; },
  update(dt) {
    const m = game.player; if (!m) return; const L = this.last;
    this.text('hpn', String(Math.ceil(m.hp))); this.bar('hp', m.hp / m.maxHp); this.hl = damp(this.hl ?? 1, m.hp / m.maxHp, 3, dt); this.bar('hpl', this.hl); this.bar('en', m.en / m.maxEn); this.cls('en', 'heat', m.heat); this.cls('hp', 'low', m.hp < m.maxHp * 0.3); const aw = m.awake > 0, g = aw ? m.awake / 14 : m.gauge / 100; this.bar('gauge', g); this.cls('gauge', 'full', aw || g >= 1); this.cls('awk', 'ready', aw || g >= 1); this.cls('padY', 'ready', aw || g >= 1); this.slots(m, dt); void L;
    if (this.B) { const B = this.B; this.bar('bossB', B.hp / B.maxHp); this.bl = damp(this.bl ?? 1, B.hp / B.maxHp, 2.5, dt); this.bar('bossL', this.bl); if (B.gone) this.boss(null); }
    this.hv = damp(this.hv || 0, m.hp < m.maxHp * 0.25 && m.alive ? 0.32 + 0.12 * Math.sin(game.time * 6) : 0, 4, dt); const hv = Math.round(this.hv * 50) / 50; if (L.hv !== hv) { L.hv = hv; this.el.hurt.style.opacity = hv; } if (this.wh > 0 || L.wh) { this.wh = Math.max(0, this.wh - dt * 0.8); this.el.white.style.opacity = this.wh; L.wh = this.wh > 0; }
    if (this.nt > 0 && (this.nt -= dt) <= 0) this.el.note.classList.remove('on'); if (this.ct > 0 && (this.ct -= dt) <= 0) this.el.cut.classList.remove('on');
    // 通信は1文字ずつ
    const c = this.cur; if (c) { c.u += dt; const n = Math.min(c.t.length, Math.floor(c.u * (c.v ? 15 : 26))); if (n !== c.n) { c.n = n; this.el.commT.textContent = c.t.slice(0, n); if (n % 3 === 1 && !c.v) audio.sfx('talk'); } if (c.u > Math.max(c.v + 0.5, c.t.length / 26 + (c.o.soft ? 0.9 : 1.5) + c.t.length * 0.035)) { this.cur = null; if (!this.comms.length) this.el.comm.classList.remove('on'); } }
    else if (this.comms.length) { const [n, t, o] = this.comms.shift(), v = o.sec || (o.id ? voice.play(o.id, o.key, { pri: 10, radio: true }) : 0); this.cur = { t, u: 0, n: 0, o, v }; this.el.commN.textContent = n; this.el.commT.textContent = ''; const P = this.el.commP; this.el.comm.classList.toggle('pic', !!o.p); if (o.p) faceOn(P, o.p, 66); this.el.comm.classList.add('on'); }
    const hn = this.hitN > 2 && game.time - this.lastH < 1.6 ? this.hitN + ' ヒット' : ''; this.text('combo', hn); for (const q of this.cw) { const v = Math.round(clamp01(q.m.hp / q.m.maxHp) * 100) / 100, on = q.m.alive; if (q.v !== v) { q.v = v; q.i.style.transform = `scaleX(${v})`; } if (q.on !== on) { q.on = on; q.d.classList.toggle('dead', !on); } } this.cls('play', 'out', !!game.vs && game.vs.n > 2 && !m.alive); this.draw(dt, game.watch || m);
  },
  draw(dt, m) {
    const g = this.g, W = this.w, H = this.h, s = _o1; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.clearRect(0, 0, W, H); if (game.cine) return; const ink = '#f1ecdf', me = game.player, many = !!game.vs && game.vs.n > 2, hot = me.side === 'republic' ? '#ff5b3c' : '#6cc6ff', C = (e) => (many ? game.tint(e.team) : e.team === me.team ? ALLY_C : hot); g.lineJoin = 'miter'; g.textAlign = 'center';
    const F = (px, w = 700) => `${w} ${px}px "Big Shoulders Stencil","Zen Kaku Gothic New",sans-serif`;
    for (const e of game.ents) { if (e === m || !e.alive || e.state === 'drop' && e.st < 0.3 || game.unseen(e)) continue; const foe = e.team !== me.team, tp = m.tgt && m.tgt.owner === e ? m.tgt : null, c = C(e); const p = tp || e.parts.find((q) => q.alive) || e.parts[0]; this.proj(p.pos, s); if (s.in) { if (tp) continue; const top = _v3.copy(p.pos); top.y += p.r + 7; this.proj(top, s); g.fillStyle = c; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(s.x - 6, s.y - 9); g.lineTo(s.x + 6, s.y - 9); g.lineTo(s.x, s.y); g.fill(); if (many && e.tag) { const y = s.y - 17; g.fillStyle = 'rgba(16,17,18,.62)'; g.fillRect(s.x - 22, y, 44, 4); g.fillStyle = c; g.fillRect(s.x - 22, y, 44 * clamp01(e.hp / e.maxHp), 4); g.font = F(13, 700); g.fillStyle = ink; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 5; g.fillText(e.tag, s.x, y - 5); g.shadowBlur = 0; } g.globalAlpha = 1; } else if (foe || many) this.arrow(g, e, s, c, W, H); }
    // 印をつけた敵
    for (const e of game.ents) if (e.alive && e.team !== me.team && game.time < (e.markU || 0)) { this.proj(e.kind === 'boss' ? e.core.pos : e.center, s); if (!s.in) continue; const r = 13 + Math.sin(game.time * 7) * 2; g.strokeStyle = '#ffd23c'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(s.x, s.y - r); g.lineTo(s.x + r, s.y); g.lineTo(s.x, s.y + r); g.lineTo(s.x - r, s.y); g.closePath(); g.stroke(); }
    // ロック中の相手
    const T = m.tgt; if (T && T.alive) { this.proj(T.pos, s); if (s.in) { const d = T.pos.distanceTo(camera.position), r = clamp((T.r * 1.55 * H) / (d * 2 * Math.tan((camera.fov * PI) / 360)), 20, H * 0.3); this.tr = damp(this.tr || 60, r, 14, dt); const R = this.tr, k = R * 0.36, O = T.owner; g.strokeStyle = ink; g.lineWidth = 2.4; g.beginPath(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(s.x + a * R, s.y + b * (R - k)); g.lineTo(s.x + a * R, s.y + b * R); g.lineTo(s.x + a * (R - k), s.y + b * R); } g.stroke();
      const hv = T.max < 1e8 && T.max ? T.hp / T.max : O.hp / O.maxHp, w = clamp(R * 2, 70, 130), y = s.y - R - 14; g.fillStyle = 'rgba(16,17,18,.62)'; g.fillRect(s.x - w / 2, y, w, 5); g.fillStyle = C(O); g.fillRect(s.x - w / 2, y, w * clamp01(hv), 5); g.font = F(14, 700); g.fillStyle = ink; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 5; g.fillText(T.max ? T.name : many && O.tag ? O.tag + ' ' + O.name : O.name, s.x, y - 6); g.font = F(15, 700); g.fillText(Math.round(T.pos.distanceTo(m.center) * 1.2) + ' m', s.x, s.y + R + 17); g.shadowBlur = 0; } else this.arrow(g, T.owner, s, ink, W, H, true); }
    // 照準
    this.proj(m.aim, s); if (!s.b && m === me && m.alive) { const hit = clamp01(1 - (game.time - (this.hitT ?? -9)) / 0.16), r = 9 + hit * 5; g.strokeStyle = hit > 0 ? '#ffffff' : ink; g.lineWidth = 2; g.globalAlpha = 0.9; g.beginPath(); g.arc(s.x, s.y, 2, 0, TAU); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + (hit > 0 ? PI / 4 : 0); g.moveTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); g.lineTo(s.x + Math.cos(a) * (r + 7), s.y + Math.sin(a) * (r + 7)); } g.stroke(); g.globalAlpha = 1; }
    // 斬りかかってくる敵などの警告
    for (let i = this.warns.length - 1; i >= 0; i--) { const w = this.warns[i]; w.u += dt; if (w.u > 1.1 || !w.m.alive) { this.warns.splice(i, 1); continue; } this.proj(w.m.center, s); if (!s.in) this.arrow(g, w.m, s, '#ffd23c', W, H, true); if (s.in) { const y = s.y - 34; g.globalAlpha = w.u % 0.2 < 0.13 ? 1 : 0.35; g.fillStyle = '#ffd23c'; g.beginPath(); g.moveTo(s.x, y - 26); g.lineTo(s.x + 17, y + 4); g.lineTo(s.x - 17, y + 4); g.fill(); g.fillStyle = '#17181a'; g.font = F(22, 900); g.fillText('!', s.x, y + 1); g.globalAlpha = 1; } }
    // 数字
    for (let i = this.pops.length - 1; i >= 0; i--) { const o = this.pops[i]; o.u += dt; if (o.u > o.life) { this.pops.splice(i, 1); continue; } _v3.copy(o.p); _v3.y += o.up * easeOut(o.u / o.life); this.proj(_v3, s); if (!s.in) continue; const z = (o.dmg ? clamp(17 + Math.sqrt(o.dmg) * 0.75, 19, 44) : 24) * o.k * (1 + 0.7 * Math.pow(1 - clamp01(o.u / 0.12), 2)); g.globalAlpha = clamp01((o.life - o.u) * 4); g.font = F(z, 800); g.lineWidth = 4; g.strokeStyle = 'rgba(14,14,15,.8)'; g.strokeText(o.t, s.x, s.y); g.fillStyle = o.crit ? '#ffd23c' : o.c; g.fillText(o.t, s.x, s.y); } g.globalAlpha = 1;
    // 被弾した向き
    for (let i = this.hurts.length - 1; i >= 0; i--) { const h = this.hurts[i]; h.u += dt; if (h.u > 1) { this.hurts.splice(i, 1); continue; } const a = -angDiff(game.camYaw, h.a) - PI / 2, R = Math.min(W, H) * 0.3; g.strokeStyle = '#ff4a30'; g.globalAlpha = 1 - h.u; g.lineWidth = 9; g.beginPath(); g.arc(W / 2, H * 0.47, R, a - 0.24, a + 0.24); g.stroke(); g.globalAlpha = 1; }
    if (this.edge > 0) { this.edge -= dt; g.font = F(18, 700); g.fillStyle = '#ffd23c'; g.fillText('作戦区域の端', W / 2, H * 0.3); } this.radar(g, m, W, H, C, ink);
  },
  arrow(g, e, s, c, W, H, big) { const a = -angDiff(game.camYaw, Math.atan2(e.pos.x - (game.watch || game.player).pos.x, e.pos.z - (game.watch || game.player).pos.z)) - PI / 2, rx = W * 0.5 - 34, ry = H * (gfx.portrait ? 0.24 : 0.36), x = W / 2 + Math.cos(a) * rx, y = H * (gfx.portrait ? 0.4 : 0.48) + Math.sin(a) * ry, k = big ? 13 : 9; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(k, 0); g.lineTo(-k * 0.7, -k * 0.8); g.lineTo(-k * 0.2, 0); g.lineTo(-k * 0.7, k * 0.8); g.fill(); g.restore(); },
  radar(g, m, W, H, C, ink) { const R = game.duo ? 30 : gfx.portrait ? 38 : Math.min(48, H * 0.12), x = W - R - (game.duo ? 10 : 16) - this.sar - (admin.on && (game.duo ? game.seat.at === 'R' || game.seat.at === 'T' && !game.seat.flip : !gfx.portrait) ? 46 : 0), y = R + (game.duo ? 10 : 14) + this.sat + (gfx.portrait && !game.duo ? 50 : 0), S = R / 190; g.fillStyle = 'rgba(18,19,20,.5)'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.strokeStyle = 'rgba(241,236,223,.35)'; g.lineWidth = 1.5; g.stroke(); g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip(); g.fillStyle = 'rgba(241,236,223,.09)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, R, -PI / 2 - 0.55, -PI / 2 + 0.55); g.fill(); const s = Math.sin(game.camYaw), c = Math.cos(game.camYaw); for (const e of game.ents) { if (e === m || !e.alive || game.unseen(e)) continue; let dx = (e.pos.x - m.pos.x) * S, dz = (e.pos.z - m.pos.z) * S, X = -(dx * c - dz * s), Y = -(dx * s + dz * c); const l = hyp(X, Y); if (l > R - 4) { X *= (R - 4) / l; Y *= (R - 4) / l; } g.fillStyle = C(e); const k = e.kind === 'boss' ? 7 : e.ace ? 4.6 : 3; g.fillRect(x + X - k / 2, y + Y - k / 2, k * 1.4, k * 1.4); } g.restore(); g.fillStyle = ink; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4, y + 4); g.lineTo(x - 4, y + 4); g.fill(); },
};
const _o1 = {};
hud.tip = function (t, s = 5) { const e = this.el.tip; e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), s * 1000); };
