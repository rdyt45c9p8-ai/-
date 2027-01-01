// ───────── 対戦の準備と結果の画面 ─────────
// このゲームをWebに置いたページ。書いておくと、Claudeのページの「オンライン」から、ログインなしで遊べるページへ案内する
const WEB_PAGE = 'https://rdyt45c9p8-ai.github.io/-/robot/';
const VS_RULES = [
  ['pair', '2Pの組', () => [['foe', '1Pの敵'], ['ally', '1Pの味方']], (C) => C.two && !!PAIRS[C.form]],
  ['lv', 'CPUの強さ', () => LEVEL.map((l, i) => [i, l.name]), (C) => versus.teams(C).some((_, i) => versus.seat(i, C) < 0) && (!C.net || C.form !== '1v1')],
  ['ck', 'CPUの部品', () => [[0, '格納庫と同じ'], [1, '強い物をそろえる']], (C) => versus.teams(C).some((_, i) => versus.seat(i, C) < 0) && (!C.net || C.form !== '1v1')],
  ['hc', 'ハンデ', () => [[1, '1機の側を強くする'], [0, 'なし']], (C) => C.form === '2v1' || C.form === '1v2'],
  ['stage', '戦場', () => [['', 'おまかせ'], ...VS_STAGES.map((k) => [k, ENV[k].name])]],
  ['need', '勝ちに必要な数', () => [1, 2, 3].map((n) => [n, n + '本'])],
  ['time', '1本の時間', () => [[60, '60秒'], [90, '90秒'], [0, '決着がつくまで']]],
];
Object.assign(ui, {
  // 開いている項目：r ルール、n 部屋、0〜5 機体
  vt: 'r',
  initVs() {
    addEventListener('keydown', (e) => { if (this.cur !== 'versus' || !save.vs.net || this.vt !== 'n' || net.phase !== 'off' || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[0-9]$/.test(e.key)) this.digit(e.key); else if (e.key === 'Backspace') { e.preventDefault(); this.digit(''); } else if (e.key === 'Enter' && this.num.length === 6 && e.target === document.body) net.open(this.num); });
    // 招待のリンクで開いたとき
    const link = () => { const R = /^#room=(\d{6})$/.exec(location.hash); if (!R || game.state !== 'menu' || net.phase !== 'off') return; this.num = this.guest = R[1]; this.vt = 'n'; save.vs.net = true; save.vs.two = false; this.go('versus'); }; setTimeout(() => { link(); if (net.kind() !== 'ws') return; const d = WsLink.kept(); if (!d || this.guest) return; this.vt = 'n'; save.vs.net = true; save.vs.two = false; this.go('versus'); net.open(d.c, d.k); }, 60); addEventListener('hashchange', link);
    for (const b of document.querySelectorAll('[data-two]')) b.addEventListener('click', () => { const m = b.dataset.two; if (m !== 'net') { net.leave(); if (save.vs.net) this.vt = 'r'; } else if (!save.vs.net || net.phase === 'off') this.vt = 'n'; save.vs.two = m === '1'; save.vs.net = m === 'net'; save.store(); audio.sfx('ui'); this.refit(); });
  },
  // 上に並べる項目
  vtabs(E) {
    const R = ['r', 'ルール']; if (!E.net) return [R, ...versus.tags(E).map((t, i) => [String(i), t])]; const T = versus.teams(E), c = T.length > 2 && (!net.link || net.host) ? T.filter((_, i) => versus.seat(i, E) < 0).length : 0;
    return [['n', '部屋'], ['0', '自分'], ...Array.from({ length: c }, (_, k) => [String(k + 1), 'CPU' + (c > 1 ? k + 1 : '')]), R];
  },
  versus() {
    const C = save.vs, E = versus.cfg(), N = C.net, L = $('vList'), top = L.scrollTop, D = versus.devs(), B = this.vtabs(E), md = N ? 'net' : C.two ? '1' : ''; if (!B.some(([k]) => k === this.vt)) this.vt = N ? 'n' : 'r'; for (const b of document.querySelectorAll('[data-two]')) b.setAttribute('aria-pressed', b.dataset.two === md);
    $('vTabs').replaceChildren(...B.map(([k, t]) => { const b = el('button', '', t); b.dataset.vt = k; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === this.vt); b.addEventListener('click', () => { this.vt = k; audio.sfx('ui'); this.versus(); }); return b; })); $('vTabs').classList.toggle('many', B.length > 4); $('vTabs').classList.toggle('six', B.length > 5);
    const go = $('vGo'); go.hidden = N && !net.on; go.textContent = !N ? '対戦を始める' : net.ok ? '準備を取り消す' : '準備できた'; this.vnames(E, D); L.replaceChildren(); L.className = 'scroll' + (this.vt === 'r' ? ' rule' : '');
    if (this.vt === 'r') this.rules(C, E, L, D); else if (this.vt === 'n') this.room(E, L); else this.pickVs(C, L, +this.vt); L.scrollTop = this.lv === this.vt ? top : 0; this.lv = this.vt;
  },
  // 組の色。3台以上のときは、戦闘中と同じ色で分ける
  teamC(E, t) { const T = versus.teams(E); return T.length > 2 ? game.tint(t, { team: T[versus.me(E)], side: save.vs.side[0] }) : ''; },
  // 左右に出す、機体の名前
  vnames(E, D) {
    const T = versus.teams(E), M = versus.machines(), G = versus.tags(E); versus.cols(E).forEach((L, c) => {
      const box = $(c ? 'vB' : 'vA'); box.classList.toggle('more', T.length > 2); box.classList.toggle('three', T.length > 4); box.replaceChildren(...L.map((i) => {
        const o = M[i], p = versus.seat(i, E), e = el('p', 'v-one'); if (!o) return e; let k = String(i); if (E.net) k = p === net.me ? '0' : p < 0 ? String(T.slice(0, i + 1).filter((_, j) => versus.seat(j, E) < 0).length) : ''; const b = el('b', '', G[i]), m = o.mark, q = p === net.me ? net : net.P[p]; if (this.teamC(E, T[i])) b.style.color = this.teamC(E, T[i]); if (m && m.i) b.append(markIcon(m, 96)); e.dataset.side = o.side; e.classList.toggle('sel', k === this.vt);
        if (o.pl) e.append(faceOn(el('i', 'v-face'), o.pl, T.length > 2 ? 34 : 56)); e.append(b, el('span', '', vehName(o.side, o.veh)), el('small', '', p < 0 ? LEVEL[versus.grade(i, E)].name : E.net ? (net.on ? (q && q.ok ? '準備できた' : '準備中') : VEH[o.veh].type) : E.two ? versus.devName(D[i]) : VEH[o.veh].type)); if (k) e.addEventListener('click', () => { if (!this.vtabs(E).some(([t]) => t === k)) return; this.vt = k; audio.sfx('ui'); this.versus(); }); return e;
      }));
    });
  },
  // 機体の一覧
  pickVs(C, L, i) {
    const own = i === 0 || C.two && i === 1, seg = el('div', 'seg'); for (const sd of ['republic', 'empire']) { const b = el('button', '', SIDE[sd].name); b.setAttribute('aria-pressed', C.side[i] === sd); b.addEventListener('click', () => { if (C.side[i] === sd) return; C.side[i] = sd; C.set[i] = ''; if (!vehsOf(sd).includes(C.veh[i])) C.veh[i] = own ? save.vehs[sd] : (sd === 'republic' ? ['u1', 'u1', 'u2', 'u3', 'u5', 'u4'] : ['u10', 'u10', 'u6', 'u7', 'u9', 'u8'])[i]; audio.sfx('ui'); this.refit(); }); seg.append(b); } L.append(seg);
    const pn = versus.pilot(i), Q = el('div', 'pl-row'); this.sep(L, own ? `パイロット：${PILOT[pn].name}` : `パイロット：${PILOT[pn].name}${crewOk(C.side[i], +C.plt[i]) ? '' : '（おまかせ）'}`); this.faces(Q, C.side[i], pn, (q) => { if (i === 0) { save.crew[C.side[0] + '-' + C.veh[0]] = save.crew[C.side[0]] = q; } else C.plt[i] = +C.plt[i] === q ? '' : String(q); voice.stop(); audio.sfx('reload'); voice.play('p' + q, 'sel', { pri: 9 }); this.refit(); }); L.append(Q, el('p', 'v-how', `${['like', 'hate'].map((k) => [k, CLS[PILOT[pn][k]]]).filter(([, c]) => c).map(([k, c]) => (k === 'like' ? '得意 ' : '苦手 ') + c[0] + '　').join('')}${PILOT[pn].trait[0]}：${PILOT[pn].trait[1]}`)); if (!own && C.ck && MODS[C.veh[i]]) { const v = C.veh[i], K = strongKit(v); L.append(el('p', 'v-how', `付ける強い部品：${[...kitW(v, K).map((w) => WPN[w].name), ...['s', 'a', 'b', 'o'].filter((g) => g !== 's' || podsOf(v)).map((g) => MODS[v][g][K[g]].n)].join('、')}`)); } this.sep(L, '機体');
    const mine = save.sets.map((q, k) => [q, String(k)]).filter(([q]) => q && q.side === C.side[i]), on = mine.find(([q, k]) => k === C.set[i] && q.veh === C.veh[i]); if (!on) C.set[i] = '';
    if (mine.length) { const M = el('div', 'v-grid'); this.sep(L, '保存した組み合わせ'); for (const [q, k] of mine) { const b = el('button', 'v-chip' + (C.set[i] === k ? ' sel' : '')), w = el('span', 'h-t'), P = paintsOf(q.side, q.veh); w.append(el('b', '', `${+k + 1}番`), el('small', '', VEH[q.veh].type.split('・')[MODS[q.veh] ? 1 : 0] || '標準機'), this.sw(dyed(P[q.paint] || P[0], q.look))); b.append(this.pic(q.veh, 'f', 0, 40, 52, true, q.side)); b.append(w); b.addEventListener('click', () => { C.veh[i] = q.veh; C.set[i] = k; audio.sfx('reload'); this.refit(); }); M.append(b); } L.append(M); this.sep(L, 'すべての機体'); }
    const G = el('div', 'v-grid'); for (const v of vehsOf(C.side[i])) { const [a, t] = VEH[v].type.split('・'), b = el('button', 'v-chip' + (C.veh[i] === v && !on ? ' sel' : '')), w = el('span', 'h-t'); b.append(this.pic(v, 'f', 0, 40, 52, true, C.side[i])); w.append(el('b', '', (t || MODS[v]) && !VEH[v].name ? a : vehName(C.side[i], v)), el('small', '', t || (MODS[v] ? '万能型' : a))); const no = own && !shop.has(v); if (no) { b.classList.add('locked'); w.append(el('small', 'h-price', yen(shop.price(v)))); } b.append(w); b.addEventListener('click', () => { if (no) { audio.sfx('no'); pad.toast(`${vehName(C.side[i], v)}は、格納庫で買うと使える（${yen(shop.price(v))}コイン）`); return; } C.veh[i] = v; C.set[i] = ''; audio.sfx('reload'); this.refit(); }); G.append(b); } L.append(G);
  },
  refit() { if (net.ok) net.ok = false; shop.seats(); save.store(); game.menu('versus'); this.versus(); },
  // 形式の絵。組ごとに色を変えた四角を並べる
  sides(E, f) { const T = versus.teams({ ...E, form: f, seat: null }), w = el('span', 'f-pic'); for (let t = 0; t <= Math.max(...T); t++) { const g = el('span'); T.forEach((q) => { if (q !== t) return; const i = el('i'); i.style.background = game.tint(t, { team: T[0], side: save.vs.side[0] }); g.append(i); }); w.append(g); } return w; },
  rules(C, E, L, D) {
    if (C.net && net.link && !net.host) { for (const [n, v] of [['形式', FORMS[E.form].n], ...VS_RULES.filter(([k, , , on]) => k !== 'pair' && (!on || on(E))).map(([k, n, o]) => [n, (o().find(([v]) => v === (k === 'hc' ? +E.hc : E[k])) || ['', ''])[1]])]) { const l = el('label', '', n); l.append(el('b', '', v)); L.append(l); } L.append(el('p', 'v-how', 'ルールは、部屋を作った人が決める。')); return; }
    const G = el('div', 'f-grid'), now = C.net ? net.others().length + 1 : 0; for (const f in FORMS) { const b = el('button', 'f-chip' + (C.form === f ? ' sel' : '')); b.setAttribute('aria-pressed', C.form === f); b.disabled = FORMS[f].t.length < now; b.append(this.sides(C, f), el('b', '', FORMS[f].n)); b.addEventListener('click', () => { if (C.form === f) return; C.form = f; net.reform(); audio.sfx('reload'); this.refit(); }); G.append(b); } L.append(G);
    const row = (name, opts, v, f) => { const l = el('label', '', name), s = el('select'); for (const [k, t] of opts) { const o = el('option', '', t); o.value = k; s.append(o); } s.value = String(v); s.addEventListener('change', () => { f(s.value); save.store(); this.versus(); }); l.append(s); L.append(l); return s; };
    for (const [k, name, opts, on] of VS_RULES) if (!on || on(E)) row(name, opts(), k === 'hc' ? +C.hc : C[k], (v) => { C[k] = k === 'stage' || k === 'pair' ? v : k === 'hc' ? v === '1' : +v; if (k === 'lv' && C.lv > 2) C.ck = 1; net.ok = false; if (k === 'pair') game.menu('versus'); });
    if (C.two) { const K = versus.kinds().map((d) => [d, versus.devName(d)]); [0, 1].forEach((i) => { row(`${i + 1}Pの操作`, K, D[i].startsWith('key') ? 'key' : D[i], (v) => { const o = versus.devs(); C.dev[i] = v; if (v.startsWith('pad') && o[1 - i] === v) C.dev[1 - i] = o[i].startsWith('key') ? 'key' : o[i]; }); }); L.append(el('p', 'v-how', this.howTwo(D))); }
    if (C.net) L.append(el('p', 'v-how', C.form === '1v1' ? '1対1は、2人がそろうと始められる。' : `${FORMS[C.form].t.length}人まで入れる。足りない席は、CPUが入る。`)); L.append(el('p', 'v-how', '部品、塗装、調整は、格納庫で決めたものになる。格納庫の「強化」は、対戦では効かない。'));
  },
  howTwo([a, b]) {
    if (a === 'keyL') return '1P：W A S D 移動、F メイン、Q サブ、C 肩、G 格闘、左Shift ダッシュ、スペース 上昇、E シールド、R 解除。2P：矢印キー 移動、K メイン、J サブ、U 肩、L 格闘、右Shift ダッシュ、Enter 上昇、I シールド、O 解除。';
    if (a === 'touch' && b === 'touch') return '横向きに持つと、画面を左右に分ける。縦向きに置くと、上下で向かい合って遊べる。';
    return '画面を2つに分けて戦う。横向きは左が1P、縦向きは上が1P。コントローラーをつなぐと、ここで選べる。';
  },
  // w：勝った組、-1 引き分け、-2 中断
  vsResult(V, w, pay, msg) {
    const C = save.vs, M = V.m, my = V.T[V.me], split = V.two && V.T[1] !== my, tag = (i) => (V.net || V.tag[i] !== '1P' || V.two ? V.tag[i] : '自分'), W = V.T.map((t, i) => (t === w ? i : -1)).filter((i) => i >= 0); $('wHead').textContent = w === -2 ? '対戦は中断' : w === -1 ? '引き分け' : split ? W.map(tag).join('と') + 'の勝ち' : w === my ? '勝利' : '敗北';
    $('wName').textContent = V.n > 2 && w >= 0 ? (w === my && !split ? W.map((i) => vehName(M[i].side, M[i].veh)).join('、') : W.map((i) => tag(i) + ' ' + vehName(M[i].side, M[i].veh)).join('、')) : w >= 0 ? vehName(M[W[0]].side, M[W[0]].veh) : ''; const re = document.querySelector('#s-versus-end [data-go="retry"]'); re.hidden = V.net && !net.on; re.nextElementSibling.textContent = V.net ? '部屋に戻る' : '機体を選び直す';
    const T = $('wTable'), O = [V.me, ...V.T.map((_, i) => i).filter((i) => i !== V.me).sort((a, b) => (V.T[b] === my) - (V.T[a] === my))], two = V.n === 2; T.replaceChildren(); T.className = two ? '' : V.n > 4 ? 'wide six' : 'wide';
    const row = (n, f, s) => { const r = el('tr', s || ''), v = O.map(f), top = Math.max(...v), c = v.map((q) => el('td', q === top && v.some((z) => z < q) ? 'hi' : '', q.toLocaleString('ja-JP'))); r.append(...(two ? [c[0], el('th', '', n), c[1]] : [el('th', '', n), ...c])); T.append(r); };
    const h = el('tr', 'w-who'), c = O.map((i) => { const e = el('td', '', tag(i)); if (!two) e.style.color = game.tint(V.T[i], M[V.me]); return e; }); h.append(...(two ? [c[0], el('th'), c[1]] : [el('th'), ...c])); T.append(h);
    row('取った数', (i) => V.win[V.T[i]], 'big'); if (!two) row('撃破', (i) => V.st[i].ko); row('与えたダメージ', (i) => Math.round(V.st[i].dmg)); row('当てた回数', (i) => V.st[i].hit); row('必殺技', (i) => V.st[i].ult); row('ジャストガード', (i) => V.st[i].jg);
    $('wNote').textContent = msg ? msg : pay ? `${pay.toLocaleString('ja-JP')} コインを手に入れた。格納庫で、強化と養成に使える。` : !V.two && !V.net && w >= 0 && w !== my && C.lv ? '難しければ、ルールでCPUの強さを変えられる。' : ''; this.screen('versus-end'); if (w === -2) audio.play('hangar'); else audio.play(split || w === my || w === -1 ? 'win' : 'lose');
  },
  // ── オンラインの部屋 ──
  num: '',
  netUp(show) {
    if (net.phase === 'off' && net.msg) this.vt = 'n';
    if (this.cur === 'versus' && save.vs.net) { if (show && game.state === 'menu') game.menu('versus'); this.versus(); } else if (this.cur === 'versus-end' && net.msg) { $('wNote').textContent = net.msg; document.querySelector('#s-versus-end [data-go="retry"]').hidden = !net.on; }
  },
  room(E, L) {
    const btn = (t, c, f) => { const b = el('button', c, t); b.addEventListener('click', () => { audio.sfx('ui'); f(b); }); return b; }, p = (t, c = 'v-how') => el('p', c, t), sp = (c) => c.slice(0, 3) + ' ' + c.slice(3), k = net.kind(), n = versus.teams(E).length; if (net.msg) L.append(p(net.msg, 'r-msg'));
    if (net.phase === 'off' && this.guest && this.guest === this.num) { L.append(p('招待された部屋', 'r-or'), p(sp(this.num), 'r-code'), btn('この部屋に入る', 'go r-make', () => net.open(this.num)), p(net.kind() === 'ws' ? 'ログインはいらない。' : 'ログインはいらない。入ると、中継サービスのPeerJSとGoogle、それに部屋を作った人の端末へ、接続先の情報（IPアドレスなど）が伝わる。'), btn('入らない', 'key r-no', () => { this.guest = this.num = ''; this.versus(); })); return; }
    if (net.phase === 'off') {
      if (k !== 'ws' && WEB_PAGE && !location.hostname.endsWith('.github.io')) { const w = el('a', 'r-web', 'ログインなしで遊べるページを開く'); w.href = WEB_PAGE + '#save=' + save.pack(); w.target = '_blank'; w.rel = 'noopener'; L.append(w, p('機体の見た目やコインも、いまのまま持っていける。遊ぶ人は全員、開いた先のページで部屋を作るか、番号を入れる。'), p('ここで遊ぶ', 'r-or')); }
      L.append(btn(FORMS[E.form].n + 'の部屋を作る', 'go r-make', () => net.open()), p('入るときは、部屋を作った人の番号を入れる。', 'r-or')); const D = el('div', 'r-num'); for (let i = 0; i < 6; i++) D.append(el('span', this.num.length === i ? 'now' : '', this.num[i] || '')); L.append(D);
      const G = el('div', 'r-keys'), go = btn('入る', 'r-in', () => net.open(this.num)), key = (c) => btn(c, 'key', () => this.digit(c)); go.disabled = this.num.length < 6; G.append(...[...'12345'].map(key), btn('消す', 'r-del', () => this.digit('')), ...[...'67890'].map(key), go); L.append(G);
      L.append(p(n > 2 ? `${n}人まで入れる。足りない席は、CPUが入る。形式は「ルール」で変えられる。` : '3人から6人で遊ぶときは、先に「ルール」で形式を変える。'), p(k === 'ws' ? 'ログインはいらない。入る人も、同じページを開くだけでいい。' : k === 'room' ? 'このページで部屋を作る場合は、全員がClaudeにログインしていて、入る人がこのページの「共有」で招待されていると、つながる。リンクを開いただけの人とは、つながらない。' : k === 'rtc' ? 'ログインはいらない。入る人も同じページを開く。つなぐときに、中継サービスのPeerJSとGoogle、それに部屋を作った人の端末へ、接続先の情報（IPアドレスなど）が伝わる。' : NET_ERR.off)); return;
    }
    if (net.phase === 'opening') { L.append(p('つないでいます', 'r-big'), ...(net.held ? [p('部屋を作った人が、別のアプリを開いているようだ。ゲームの画面に戻ると、つながる。')] : []), btn('やめる', 'r-in', () => { net.leave(); this.versus(); })); return; }
    const free = versus.teams(E).some((_, i) => versus.seat(i, E) < 0); L.append(p('部屋の番号', 'r-or'), p(sp(net.code), 'r-code'));
    if (!net.on) L.append(p(net.host ? (this.linkable ? net.kind() === 'ws' ? '招待のリンクを相手に送るか、番号を伝えて、入ってもらう。送るために別のアプリを開いても、部屋は残る。' : '招待のリンクを相手に送るか、番号を伝えて、入ってもらう。' : 'この番号を相手に伝えて、入ってもらう。') + 'だれかが入るまで、この画面のまま待つ。' : '部屋に入った。部屋を作った人の返事を待っている。')); else {
      if (n > 2) this.seats(E, L); L.append(p(n === 2 ? '相手とつながっている。機体を選んで、2人とも「準備できた」を押すと始まる。' : `機体を選んで、全員が「準備できた」を押すと始まる。${free ? '空いた席は、CPUが入る。' : ''}`)); if (n > 2 && (free || net.host)) L.append(p(net.host ? '席を押すと、その席に移る。人がいる席なら入れ替わる。' : 'CPUの席を押すと、そこに移れる。'));
    }
    const B = el('div', 'r-keys two'); if (net.host && (!net.on || free && n > 2)) B.append(btn(this.linkable ? (navigator.share && isTouch ? '招待のリンクを送る' : '招待のリンクをコピー') : '番号をコピー', 'r-in', (b) => this.invite(b))); B.append(btn('部屋を出る', 'key', () => { net.leave(); this.refit(); })); L.append(B);
  },
  // 席の一覧。押すと移れる
  seats(E, L) {
    const T = versus.teams(E), M = versus.machines(), G = versus.tags(E), box = el('div', 's-list'); T.forEach((t, i) => {
      const p = versus.seat(i, E), can = p !== net.me && (p < 0 || net.host), o = M[i], q = p === net.me ? net : net.P[p], b = el('button', 's-row' + (p === net.me ? ' me' : '')); b.disabled = !can; b.style.setProperty('--c', this.teamC(E, t)); b.append(el('b', '', G[i]), el('span', '', o ? vehName(o.side, o.veh) : ''), el('small', '', p < 0 ? 'ここに移る' : q && q.ok ? '準備できた' : '準備中')); if (can) b.addEventListener('click', () => { audio.sfx('reload'); net.ok = false; net.move(i); }); box.append(b); if (T[i + 1] !== undefined && T[i + 1] !== t) box.append(el('i', 's-vs', '対'));
    }); L.append(box);
  },
  digit(c) { if (net.msg) { net.msg = ''; if (c) this.num = ''; } this.num = c ? (this.num + c).slice(0, 6) : this.num.slice(0, -1); this.versus(); },
  // 招待のリンクを使えるのは、Webに置いたページだけ
  get linkable() { return net.kind() !== 'room' && location.protocol.startsWith('http'); },
  async invite(b) {
    const L = this.linkable, t = L ? location.href.split('#')[0] + '#room=' + net.code : net.code; if (L && navigator.share && isTouch) try { await navigator.share({ title: '銀河戦線 ALKALION', text: `対戦の部屋 ${net.code}`, url: t }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(t); b.textContent = 'コピーした'; } catch (_) { pad.toast('コピーできなかった。番号を伝えて。'); }
  },
});
