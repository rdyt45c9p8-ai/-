// ───────── 対戦の準備と結果の画面 ─────────
const VS_RULES = [
  ['lv', 'CPUの強さ', () => LEVEL.map((l, i) => [i, l.name]), (C) => !C.two && !C.net],
  ['stage', '戦場', () => [['', 'おまかせ'], ...VS_STAGES.map((k) => [k, ENV[k].name])]],
  ['need', '勝ちに必要な数', () => [1, 2, 3].map((n) => [n, n + '本'])],
  ['time', '1本の時間', () => [[60, '60秒'], [90, '90秒'], [0, '決着がつくまで']]],
];
Object.assign(ui, {
  vt: 0,
  initVs() {
    addEventListener('keydown', (e) => { if (this.cur !== 'versus' || !save.vs.net || this.vt !== 1 || net.phase !== 'off' || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[0-9]$/.test(e.key)) this.digit(e.key); else if (e.key === 'Backspace') { e.preventDefault(); this.digit(''); } else if (e.key === 'Enter' && this.num.length === 6 && e.target === document.body) net.open(this.num); });
    const R = /^#room=(\d{6})$/.exec(location.hash); if (R) { this.num = R[1]; this.vt = 1; save.vs.net = true; save.vs.two = false; setTimeout(() => this.go('versus'), 0); }
    for (const b of document.querySelectorAll('[data-two]')) b.addEventListener('click', () => { const m = b.dataset.two; if (m !== 'net') net.leave(); else if (!save.vs.net) this.vt = 1; if (m !== 'net' && save.vs.net) this.vt = 0; save.vs.two = m === '1'; save.vs.net = m === 'net'; save.store(); audio.sfx('ui'); this.refit(); });
    for (const b of document.querySelectorAll('[data-vt]')) b.addEventListener('click', () => { this.vt = +b.dataset.vt; audio.sfx('ui'); this.versus(); });
  },
  versus() {
    const C = save.vs, N = C.net, P = net.pal, L = $('vList'), D = versus.devs(), top = L.scrollTop, who = N ? '相手' : C.two ? '2P' : 'CPU', md = N ? 'net' : C.two ? '1' : ''; for (const b of document.querySelectorAll('[data-two]')) b.setAttribute('aria-pressed', b.dataset.two === md); for (const b of document.querySelectorAll('[data-vt]')) b.setAttribute('aria-selected', +b.dataset.vt === this.vt); document.querySelector('[data-vt="0"]').textContent = N ? '自分の機体' : '1Pの機体'; document.querySelector('[data-vt="1"]').textContent = N ? '部屋' : who + 'の機体'; const go = $('vGo'); go.hidden = N && !net.on; go.textContent = !N ? '対戦を始める' : net.ok ? '準備を取り消す' : '準備できた';
    [$('vA'), $('vB')].forEach((e, i) => { if (N && i) { e.dataset.side = P ? P.side : 'republic'; e.classList.remove('sel'); e.children[0].textContent = P ? who : ''; e.children[1].textContent = P ? vehName(P.side, P.veh) : ''; e.children[2].textContent = P ? (net.palOk ? '準備できた' : '準備中') : ''; return; } const v = C.veh[i]; e.dataset.side = C.side[i]; e.classList.toggle('sel', this.vt === i); e.children[0].textContent = i ? who : N ? '自分' : '1P'; e.children[1].textContent = vehName(C.side[i], v); e.children[2].textContent = C.two ? versus.devName(D[i]) : i ? LEVEL[C.lv].name : N && net.on ? (net.ok ? '準備できた' : '準備中') : VEH[v].type; });
    [$('vA'), $('vB')].forEach((e, i) => { const m = i ? N && P && P.mark : save.mark; if (m && m.i) e.children[0].append(markIcon(m, 96)); }); L.replaceChildren(); L.className = 'scroll' + (this.vt === 2 ? ' rule' : ''); if (this.vt === 2) this.rules(C, L, D); else if (N && this.vt === 1) this.room(L); else this.pickVs(C, L, this.vt); L.scrollTop = this.lv === this.vt ? top : 0; this.lv = this.vt;
  },
  // 機体の一覧
  pickVs(C, L, i) {
    const seg = el('div', 'seg'); for (const sd of ['republic', 'empire']) { const b = el('button', '', SIDE[sd].name); b.setAttribute('aria-pressed', C.side[i] === sd); b.addEventListener('click', () => { if (C.side[i] === sd) return; C.side[i] = sd; C.set[i] = ''; if (!vehsOf(sd).includes(C.veh[i])) C.veh[i] = sd === 'republic' ? 'u1' : 'u10'; audio.sfx('ui'); this.refit(); }); seg.append(b); } L.append(seg);
    const mine = save.sets.map((q, k) => [q, String(k)]).filter(([q]) => q && q.side === C.side[i]), on = mine.find(([q, k]) => k === C.set[i] && q.veh === C.veh[i]); if (!on) C.set[i] = '';
    if (mine.length) { const M = el('div', 'v-grid'); this.sep(L, '保存した組み合わせ'); for (const [q, k] of mine) { const b = el('button', 'v-chip' + (C.set[i] === k ? ' sel' : '')), w = el('span', 'h-t'), P = paintsOf(q.side, q.veh); w.append(el('b', '', `${+k + 1}番`), el('small', '', VEH[q.veh].type.split('・')[MODS[q.veh] ? 1 : 0] || '標準機'), this.sw(dyed(P[q.paint] || P[0], q.look))); if (MODS[q.veh]) b.append(this.pic(q.veh, 'f', 0, 40, 52, true)); b.append(w); b.addEventListener('click', () => { C.veh[i] = q.veh; C.set[i] = k; audio.sfx('reload'); this.refit(); }); M.append(b); } L.append(M); this.sep(L, 'すべての機体'); }
    const G = el('div', 'v-grid'); for (const v of vehsOf(C.side[i])) { const [a, t] = VEH[v].type.split('・'), b = el('button', 'v-chip' + (C.veh[i] === v && !on ? ' sel' : '')), w = el('span', 'h-t'); if (MODS[v]) b.append(this.pic(v, 'f', 0, 40, 52, true)); w.append(el('b', '', t || MODS[v] ? a : vehName(C.side[i], v)), el('small', '', t || (MODS[v] ? '万能型' : a))); b.append(w); b.addEventListener('click', () => { C.veh[i] = v; C.set[i] = ''; audio.sfx('reload'); this.refit(); }); G.append(b); } L.append(G);
  },
  refit() { if (net.ok) net.ok = false; save.store(); game.menu('versus'); this.versus(); },
  rules(C, L, D) {
    if (C.net && net.on && !net.host) { const R = net.rule || C; for (const [n, v] of [['戦場', R.stage ? ENV[R.stage].name : 'おまかせ'], ['勝ちに必要な数', R.need + '本'], ['1本の時間', R.time ? R.time + '秒' : '決着がつくまで']]) { const l = el('label', '', n); l.append(el('b', '', v)); L.append(l); } L.append(el('p', 'v-how', 'ルールは、部屋を作った人が決める。')); return; }
    const row = (name, opts, v, f) => { const l = el('label', '', name), s = el('select'); for (const [k, t] of opts) { const o = el('option', '', t); o.value = k; s.append(o); } s.value = String(v); s.addEventListener('change', () => { f(s.value); save.store(); this.names(); }); l.append(s); L.append(l); return s; };
    for (const [k, name, opts, on] of VS_RULES) if (!on || on(C)) row(name, opts(), C[k], (v) => { C[k] = k === 'stage' ? v : +v; net.ok = false; });
    if (C.two) { const K = versus.kinds().map((d) => [d, versus.devName(d)]); [0, 1].forEach((i) => { row(`${i + 1}Pの操作`, K, D[i].startsWith('key') ? 'key' : D[i], (v) => { const o = versus.devs(); C.dev[i] = v; if (v.startsWith('pad') && o[1 - i] === v) C.dev[1 - i] = o[i].startsWith('key') ? 'key' : o[i]; this.versus(); }); }); L.append(el('p', 'v-how', this.howTwo(D))); }
    L.append(el('p', 'v-how', '部品、塗装、調整は、格納庫で決めたものになる。格納庫の「強化」は、対戦では効かない。'));
  },
  names() { const y = this.vt; this.versus(); this.vt = y; },
  howTwo([a, b]) {
    if (a === 'keyL') return '1P：W A S D 移動、F メイン、Q サブ、C 肩、G 格闘、左Shift ダッシュ、スペース 上昇、E シールド、R 解除。2P：矢印キー 移動、K メイン、J サブ、U 肩、L 格闘、右Shift ダッシュ、Enter 上昇、I シールド、O 解除。';
    if (a === 'touch' && b === 'touch') return '横向きに持つと、画面を左右に分ける。縦向きに置くと、上下で向かい合って遊べる。';
    return '画面を2つに分けて戦う。横向きは左が1P、縦向きは上が1P。コントローラーをつなぐと、ここで選べる。';
  },
  vsResult(V, w, pay, msg) {
    const C = save.vs, who = V.net ? ['自分', '相手'] : ['1P', V.two ? '2P' : 'CPU'], foeV = V.net && net.pal || (V.net ? this.lastPal : { side: C.side[1], veh: C.veh[1] }), won = [{ side: C.side[0], veh: C.veh[0] }, foeV]; this.lastPal = foeV; $('wHead').textContent = w === 3 ? '対戦は中断' : w === 2 ? '引き分け' : V.two ? who[w] + 'の勝ち' : w === 0 ? '勝利' : '敗北'; $('wName').textContent = w > 1 ? '' : vehName(won[w].side, won[w].veh); const re = document.querySelector('#s-versus-end [data-go="retry"]'); re.hidden = V.net && !net.on; re.nextElementSibling.textContent = V.net ? '部屋に戻る' : '機体を選び直す';
    const T = $('wTable'), row = (n, f, s) => { const r = el('tr'); const v = [0, 1].map(f); r.append(el('td', v[0] > v[1] ? 'hi' : '', v[0].toLocaleString('ja-JP')), el('th', '', n), el('td', v[1] > v[0] ? 'hi' : '', v[1].toLocaleString('ja-JP'))); if (s) r.className = s; T.append(r); }; T.replaceChildren(); const h = el('tr', 'w-who'); h.append(el('td', '', who[0]), el('th'), el('td', '', who[1])); T.append(h);
    row('取った数', (i) => V.win[i], 'big'); row('与えたダメージ', (i) => Math.round(V.st[i].dmg)); row('当てた回数', (i) => V.st[i].hit); row('必殺技', (i) => V.st[i].ult); row('ジャストガード', (i) => V.st[i].jg);
    $('wNote').textContent = msg ? msg : pay ? `資金 ${pay.toLocaleString('ja-JP')} を手に入れた。格納庫の強化に使える。` : !V.two && !V.net && w === 1 && C.lv ? '難しければ、ルールでCPUの強さを変えられる。' : ''; this.screen('versus-end'); if (w === 3) audio.play('hangar'); else audio.play(V.two || w !== 1 ? 'win' : 'lose');
  },
  // ── オンラインの部屋 ──
  num: '',
  netUp(show) {
    if (this.cur === 'versus' && save.vs.net) { if (show && game.state === 'menu') game.menu('versus'); this.versus(); } else if (this.cur === 'versus-end' && net.msg) { $('wNote').textContent = net.msg; document.querySelector('#s-versus-end [data-go="retry"]').hidden = !net.on; }
  },
  room(L) {
    const btn = (t, c, f) => { const b = el('button', c, t); b.addEventListener('click', () => { audio.sfx('ui'); f(b); }); return b; }, p = (t, c = 'v-how') => el('p', c, t), sp = (c) => c.slice(0, 3) + ' ' + c.slice(3), k = net.kind(); if (net.msg) L.append(p(net.msg, 'r-msg'));
    if (net.phase === 'off') {
      L.append(btn('部屋を作る', 'go', () => net.open()), p('相手の番号を入れて、「入る」を押す。', 'r-or')); const D = el('div', 'r-num'); for (let i = 0; i < 6; i++) D.append(el('span', this.num.length === i ? 'now' : '', this.num[i] || '')); L.append(D);
      const G = el('div', 'r-keys'), go = btn('入る', 'r-in', () => net.open(this.num)), key = (c) => btn(c, 'key', () => this.digit(c)); go.disabled = this.num.length < 6; G.append(...[...'12345'].map(key), btn('消す', 'r-del', () => this.digit('')), ...[...'67890'].map(key), go); L.append(G);
      L.append(p(k === 'room' ? '2人ともClaudeにログインしていて、相手がこのページの「共有」で招待されていると、つながる。リンクを開いただけの人とは、つながらない。' : k === 'rtc' ? '相手も同じページを開く。つなぐときに、中継サービスのPeerJSとGoogle、それに相手の端末へ、接続先の情報（IPアドレスなど）が伝わる。' : NET_ERR.off)); return;
    }
    if (net.phase === 'opening') { L.append(p('つないでいます', 'r-big'), btn('やめる', 'r-in', () => { net.leave(); this.versus(); })); return; }
    L.append(p('部屋の番号', 'r-or'), p(sp(net.code), 'r-code')); if (net.on) L.append(p('相手とつながっている。機体を選んで、2人とも「準備できた」を押すと始まる。')); else L.append(p(net.host ? 'この番号を相手に伝えて、入ってもらう。相手が入るまで、この画面のまま待つ。' : '部屋に入った。相手の返事を待っている。')); const B = el('div', 'r-keys two'); if (net.host && !net.on) B.append(btn(k === 'rtc' && location.protocol.startsWith('http') ? '招待のリンクをコピー' : '番号をコピー', 'r-in', (b) => this.invite(b))); B.append(btn('部屋を出る', 'key', () => { net.leave(); this.refit(); })); L.append(B);
  },
  digit(c) { if (net.msg) { net.msg = ''; if (c) this.num = ''; } this.num = c ? (this.num + c).slice(0, 6) : this.num.slice(0, -1); this.versus(); },
  async invite(b) { const t = net.kind() === 'rtc' && location.protocol.startsWith('http') ? location.href.split('#')[0] + '#room=' + net.code : net.code; try { await navigator.clipboard.writeText(t); b.textContent = 'コピーした'; } catch (_) { pad.toast('コピーできなかった。番号を伝えて。'); } },
});
