// ───────── 管理者の画面：隠した入り口、コマンドの入力、右上のボタン、パネル ─────────
// 命令の一覧：[英語の名前, ほかの呼び方, 書き方, 説明]
const CMDS = [
  ['god', '無敵', '/god', '無敵にする、やめる'], ['ammo', '弾', '/ammo', '弾とエネルギーを減らさない'], ['ult', '必殺', '/ult', '必殺技をいつでも使える'],
  ['power', '攻撃', '/power 5', '攻撃力を5倍にする（1〜50）'], ['speed', '速さ', '/speed 2', '速さを2倍にする（0.5〜3）'], ['time', '時間', '/time 0.3', '時間の流れを変える（0.1〜1.5）'],
  ['heal', '回復', '/heal', '耐久力を全部戻す'], ['kill', '全滅', '/kill', '敵を全部倒す'], ['win', '勝利', '/win', '作戦を成功で終える'],
  ['enemy', '敵', '/enemy ソブリン', '名前の機体を敵として呼ぶ'], ['ally', '味方', '/ally 5号機', '名前の機体を味方として呼ぶ'],
  ['ride', '乗る', '/ride', 'ソブリンに乗りかえる'], ['duel', '決闘', '/duel', 'ソブリンと戦う'],
  ['coin', 'コイン', '/coin 50000', 'コインを増やす（-で減らす）'], ['train', '養成', '/train', '全員の養成を最大にする'], ['upgrade', '強化', '/upgrade', '機体の強化を最大にする'], ['open', '解放', '/open', '作戦を全部選べるようにする'],
  ['reset', '普通', '/reset', '戦闘の設定を全部元に戻す'], ['quit', '終了', '/quit', '管理者をやめる'],
];
Object.assign(ui, {
  atab: 'go', adFrom: 'title', callV: 'u15', sure: false,
  initAdmin() {
    let n = 0, last = 0; document.querySelector('#s-title .logo').addEventListener('click', () => { const t = performance.now(); n = t - last < 700 ? n + 1 : 1; last = t; if (n >= 7) { n = 0; this.secret(); } });
    $('btnAdmin').addEventListener('click', () => { audio.start(); this.admin(); });
    $('cmdF').addEventListener('submit', (e) => { e.preventDefault(); this.tryCmd(); }); $('cmdT').addEventListener('input', () => { $('cmdR').textContent = ''; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.tagName === 'INPUT' && (this.cur === 'cmd' || this.cur === 'admin')) { e.preventDefault(); e.target.blur(); if (this.cur === 'cmd') this.go('title'); else this.adminBack(); } else if (e.code === 'KeyM' && !e.repeat && admin.on && !game.duo && !/^(INPUT|SELECT)$/.test(e.target.tagName)) this.admin(); });
    for (const b of document.querySelectorAll('[data-at]')) b.addEventListener('click', () => { this.atab = b.dataset.at; this.sure = false; audio.sfx('ui'); this.panel(true); }); this.crown();
  },
  crown() { $('btnAdmin').hidden = !admin.on; $('btnAdmin').classList.toggle('busy', admin.busy); document.body.classList.toggle('adm', admin.on); },
  // 隠した入り口。すでに管理者なら、パネルを開く
  secret() { if (this.cur !== 'title') return; if (admin.on) return this.admin(); audio.sfx('lock'); $('cmdT').value = ''; $('cmdR').textContent = ''; this.screen('cmd'); $('cmdT').focus(); },
  tryCmd() {
    const T = $('cmdT'), t = T.value.trim(); if (!t) return; if (!admin.unlock(t)) { audio.sfx('no'); $('cmdR').textContent = `「${t.slice(0, 24)}」というコマンドはない`; T.select(); return; }
    T.value = ''; T.blur(); audio.sfx('ok'); this.crown(); this.adFrom = 'title'; this.atab = 'go'; this.screen('admin'); this.panel(true); voice.stop(); voice.play('p' + KING, 'sel', { pri: 9 }); pad.toast('管理者になった。右上の王冠で、いつでもこのパネルを開ける', 5);
  },
  // 右上のボタン。開いているときは閉じる
  admin() {
    if (!admin.on || this.cur === 'load' || this.cur === 'cmd') return; if (this.cur === 'admin') return this.adminBack(); let f = this.cur; if (!f) { this.pause(); if (this.cur !== 'pause') return pad.toast('戦闘が終わってから開ける'); f = 'play'; }
    audio.sfx('ui'); this.adFrom = f; this.sure = false; this.atab = f === 'play' || f === 'pause' ? 'war' : this.atab; this.screen('admin'); this.panel(true);
  },
  adminBack() {
    const f = this.adFrom; this.crown(); if (f === 'play') return this.resume(); if (this.adNew && ['title', 'side', 'missions', 'hangar', 'versus'].includes(f)) { game.menu(game.view); game.cut = true; } this.adNew = false; if (f === 'title') this.lobby();
    if (f === 'hangar') this.hangar(); if (f === 'missions') this.missions(); if (f === 'versus') this.versus(); if (f === 'side') this.side(); this.screen(f);
  },
  // パネルを描く。top：一覧の先頭へ戻す
  panel(top) {
    const L = $('aList'), y = L.scrollTop; for (const b of document.querySelectorAll('[data-at]')) b.setAttribute('aria-selected', b.dataset.at === this.atab); faceOn($('aFace'), KING, 52, 0.86); L.replaceChildren(); this['a_' + this.atab](L); L.scrollTop = top ? 0 : y; this.crown();
  },
  fighting() { return (game.state === 'pause' || game.state === 'play') && !game.over && !!game.player && (this.adFrom === 'play' || this.adFrom === 'pause'); },
  aHead(L, t) { L.append(el('h3', 'a-h', t)); },
  aBtn(P, t, f, o = {}) { const b = el('button', 'h-act' + (o.c ? ' ' + o.c : ''), t); b.type = 'button'; b.disabled = !!o.off; if (o.on !== undefined) b.setAttribute('aria-pressed', o.on); b.addEventListener('click', f); P.append(b); return b; },
  aRow(L, ...K) { const r = el('div', 'a-row'); for (const [t, f, o] of K) this.aBtn(r, t, f, o); L.append(r); return r; },
  // 命令を実行して、結果を下に出す
  aDo(t, stay) { const r = this.runCmd(t); if (!r) return; pad.toast(r, 3.6); if (this.cur === 'admin' && !stay) this.panel(); },
  // ── 出撃：専用機と、好きな戦い ──
  a_go(L) {
    const on = save.veh === 'u15', C = el('div', 'a-king'), w = el('div', 'a-kt'); w.append(el('b', '', 'ソブリン'), el('p', '', `${PILOT[KING].name}が乗る、管理者だけの機体。武器、腕、肩、背中、頭のアタッチメントを5種ずつ付け替えられる。`)); C.append(this.pic('u15', 'f', 0, 92, 118, true), w); L.append(C);
    this.aRow(L, [on ? '乗っている' : 'ソブリンに乗る', () => this.aDo('ride'), { c: 'gold', off: on }], ['格納庫で部品を替える', () => { if (save.veh !== 'u15') { admin.ride(); } this.adOut(); game.view = ''; this.go('hangar'); }]);
    this.aHead(L, 'すぐに出撃する'); const seg = el('div', 'seg'); for (const sd of ['republic', 'empire']) { const b = el('button', '', SIDE[sd].name); b.type = 'button'; b.setAttribute('aria-pressed', save.side === sd); b.addEventListener('click', () => { if (save.side === sd) return; const k = save.veh === 'u15'; save.side = sd; if (k) admin.ride(); else save.store(); this.adNew = true; document.body.dataset.side = sd; audio.sfx('ui'); this.panel(); }); seg.append(b); } L.append(seg);
    const G = el('div', 'a-grid'); MISSIONS[save.side].forEach((m, i) => this.aBtn(G, `${i + 1}　${m.name}`, () => this.adGo(m, i))); this.aBtn(G, SURVIVAL.name, () => this.adGo(SURVIVAL, CAMP)); this.aBtn(G, KINGM.name, () => this.adGo(KINGM, 0), { c: 'gold' }); this.aBtn(G, '試し撃ち', () => this.adGo(TRAIN, 0)); L.append(G);
  },
  // いまの戦いや部屋を片づけてから、次へ進む
  adOut() { net.menu = false; net.leave(); this.adNew = false; if (game.state !== 'menu') input.free(); },
  adGo(m, i) { audio.sfx('ok'); this.adOut(); if (m.survival || !m.extra && !m.train) this.pickM(i); this.launch(m, i); },
  // ── 戦闘：1人で遊ぶときだけの力 ──
  a_war(L) {
    const C = admin.ch, F = this.fighting(), no = game.duo ? '2人対戦では、ここの力は効かない。' : game.vs && game.vs.net && F ? 'オンラインの対戦では、ここの力は効かない。' : '', act = F && admin.live, sum = act && !game.vs;
    L.append(el('p', 'a-note' + (no ? ' warn' : ''), no || (F ? 'パネルを閉じると、戦闘の続きから始まる。' : '先に決めておくと、次の戦闘から効く。対戦では、CPUとの対戦だけで効く。')));
    for (const [k, t] of [['god', '無敵'], ['ammo', '弾とエネルギーが減らない'], ['ult', '必殺技をいつでも使える']]) { const l = el('label', '', t), i = el('input'); i.type = 'checkbox'; i.checked = C[k]; i.addEventListener('change', () => { C[k] = i.checked; this.crown(); }); l.append(i); L.append(l); }
    for (const [k, t, V] of [['power', '攻撃力', [[1, '普通'], [2, '2倍'], [5, '5倍'], [20, '20倍']]], ['speed', '速さ', [[1, '普通'], [1.5, '1.5倍'], [2, '2倍'], [3, '3倍']]], ['time', '時間', [[0.3, 'ゆっくり'], [1, '普通'], [1.5, '速い']]]]) { const r = el('div', 'a-seg'), s = el('div', 'seg'); r.append(el('b', '', t), s); for (const [v, n] of V) { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', C[k] === v); b.addEventListener('click', () => { C[k] = v; audio.sfx('ui'); this.panel(); }); s.append(b); } L.append(r); }
    this.aHead(L, 'いまの戦闘'); this.aRow(L, ['全回復', () => this.aDo('heal'), { off: !act }], ['敵を全部倒す', () => this.aDo('kill'), { off: !act }], [game.vs ? '1本取る' : '作戦を成功にする', () => this.aDo('win'), { off: !act || !game.vs && (game.mission.train || game.mission.survival) }]);
    this.aHead(L, '機体を呼び出す'); const s = el('select', 'a-sel'); s.setAttribute('aria-label', '呼び出す機体'); for (const [v, n] of [...this.callList(), ['boss', '巨大要塞（敵だけ）']]) { const o = el('option', '', n); o.value = v; s.append(o); } s.value = this.callV; s.addEventListener('change', () => { this.callV = s.value; }); s.disabled = !sum; L.append(s);
    this.aRow(L, ['敵として呼ぶ', () => this.call(this.callV, true), { off: !sum }], ['味方として呼ぶ', () => this.call(this.callV, false), { off: !sum }]); if (!sum) L.append(el('p', 'a-note', F ? '機体を呼べるのは、作戦、無限戦線、試し撃ちのとき。' : '作戦、無限戦線、試し撃ちの途中でパネルを開くと使える。'));
  },
  callList() { return [...new Set([...vehsOf(save.side, true), ...vehsOf(save.side === 'empire' ? 'republic' : 'empire', true)])].map((v) => [v, vehName(vehsOf(save.side, true).includes(v) ? save.side : save.side === 'empire' ? 'republic' : 'empire', v)]); },
  call(v, foe) { const r = admin.summon(v, foe); audio.sfx(r ? 'no' : 'ok'); pad.toast(r || `${v === 'boss' ? '巨大要塞' : this.callList().find((q) => q[0] === v)[1]}を${foe ? '敵' : '味方'}として呼んだ`); if (!r && v === 'boss' && this.cur === 'admin') this.adminBack(); return r; },
  // ── 記録 ──
  a_rec(L) {
    const p = el('p', 'a-coin'); p.append('コイン ', el('b', '', save.money.toLocaleString('ja-JP'))); L.append(p); this.aRow(L, ['+10,000', () => this.aDo('coin 10000')], ['+100,000', () => this.aDo('coin 100000')], ['+1,000,000', () => this.aDo('coin 1000000')]);
    const tr = Object.keys(PILOT).filter((q) => PILOT[q]).every((q) => (save.train[q] || []).filter((v) => v >= 5).length === 6), up = Object.values(save.up).every((v) => v >= 5), op = Object.values(save.cleared).every((v) => v >= CAMP); this.aHead(L, 'まとめて進める'); L.append(el('p', 'a-note', 'ここで進めた分は、あとから戻せない。'));
    const G = el('div', 'a-grid'); this.aBtn(G, tr ? '全員の養成は最大' : '全員の養成を最大にする', () => this.aDo('train'), { off: tr }); this.aBtn(G, up ? '機体の強化は最大' : '機体の強化を最大にする', () => this.aDo('upgrade'), { off: up }); this.aBtn(G, op ? '作戦は全部選べる' : '作戦を全部選べるようにする', () => this.aDo('open'), { off: op }); L.append(G);
    this.aHead(L, '管理者をやめる'); L.append(el('p', 'a-note', '右上の王冠とソブリンが消える。コインや養成はそのまま残る。同じコマンドを打てば、また戻れる。')); this.aRow(L, [this.sure ? 'もう一度押すと、やめる' : '管理者をやめる', () => { if (!this.sure) { this.sure = true; audio.sfx('ui'); this.panel(); return; } this.aDo('quit'); }, { c: this.sure ? 'sure' : '' }]);
  },
  // ── コマンド ──
  a_cmd(L) {
    const f = el('form', 'a-cmd'), i = el('input', 'cmd'), b = el('button', 'go', '実行'); f.autocomplete = 'off'; Object.assign(i, { type: 'text', maxLength: 60, spellcheck: false, placeholder: '/coin 50000' }); for (const [k, v] of [['autocapitalize', 'off'], ['autocorrect', 'off'], ['aria-label', 'コマンド']]) i.setAttribute(k, v); f.append(i, b); f.addEventListener('submit', (e) => { e.preventDefault(); const t = i.value.trim(); if (!t) return; this.aDo(t, true); if (i.isConnected) i.select(); }); L.append(f);
    L.append(el('p', 'a-note', '日本語の名前でも打てる（例：無敵、コイン 50000、敵 ソブリン）。')); const D = el('dl', 'a-list'); for (const [, jp, w, t] of CMDS) { const d = el('div'); d.append(el('dt', '', w), el('dd', '', t), el('dd', 'jp', jp)); D.append(d); } L.append(D);
  },
  runCmd(t) {
    const W = String(t).normalize('NFKC').trim().replace(/^\/+/, '').split(/\s+/), k = W[0].toLowerCase(), q = CMDS.find((c) => c[0] === k || c[1] === W[0]), C = admin.ch, num = (a, b, d) => { const v = parseFloat(String(W[1] || '').replace(/,/g, '')); return Number.isFinite(v) ? clamp(v, a, b) : d; }, bad = (m) => { audio.sfx('no'); return m; }; if (!q) return bad(`「${W[0].slice(0, 20)}」というコマンドはない`);
    const flip = (n, a) => { C[n] = !C[n]; this.crown(); audio.sfx('ok'); return a + (C[n] ? 'を入れた' : 'を切った'); }, set = (n, a, b, j) => { C[n] = Math.round(num(a, b, 1) * 100) / 100; this.crown(); audio.sfx('ok'); return `${j}を${C[n]}倍にした`; }, F = this.fighting() && admin.live;
    switch (q[0]) {
      case 'god': return flip('god', '無敵'); case 'ammo': return flip('ammo', '弾とエネルギーが減らない設定'); case 'ult': return flip('ult', '必殺技をいつでも使える設定');
      case 'power': return set('power', 1, 50, '攻撃力'); case 'speed': return set('speed', 0.5, 3, '速さ'); case 'time': return set('time', 0.1, 1.5, '時間の流れ');
      case 'heal': if (!F || !admin.heal()) return bad('1人で戦っている間だけ使える'); audio.sfx('ready'); return '耐久力を全部戻した';
      case 'kill': { const n = F ? admin.kill() : -1; if (n < 0) return bad('1人で戦っている間だけ使える'); if (!n) return bad('倒す敵がいない'); this.adminBack(); return `${n}機を倒した`; }
      case 'win': if (!F || !admin.win()) return bad('作戦か、CPUとの対戦の間だけ使える'); this.adminBack(); return '';
      case 'enemy': case 'ally': { const n = plainWord(W.slice(1).join('')), v = !n ? 'u15' : '巨大要塞'.includes(n) || n === 'boss' ? 'boss' : (this.callList().find(([a, b]) => a === n || plainWord(b).includes(n) || plainWord(VEH[a].en || '').includes(n) || plainWord(VEH[a].type).startsWith(n)) || [])[0]; if (!v) return bad(`「${W.slice(1).join(' ').slice(0, 20)}」という機体はない`); if (!F) return bad('作戦か試し撃ちの戦闘中に使える'); this.callV = v; this.call(v, q[0] === 'enemy'); return ''; }
      case 'ride': admin.ride(); this.adNew = true; audio.sfx('reload'); voice.stop(); voice.play('p' + KING, 'sel', { pri: 9 }); return this.fighting() ? '次の出撃から、ソブリンに乗る' : 'ソブリンに乗った';
      case 'duel': this.adGo(KINGM, 0); return '';
      case 'coin': { const n = num(-9999999, 9999999, null); if (n === null) return bad('増やす数を後ろに書く（例：/coin 50000）'); audio.sfx('ok'); return `コインが ${admin.coin(n).toLocaleString('ja-JP')} になった`; }
      case 'train': admin.train(); audio.sfx('ok'); return '全員の養成を最大にした'; case 'upgrade': admin.upgrade(); audio.sfx('ok'); return '機体の強化を最大にした'; case 'open': admin.open(); audio.sfx('ok'); return '作戦を全部選べるようにした';
      case 'reset': Object.assign(C, { god: false, ammo: false, ult: false, power: 1, speed: 1, time: 1 }); audio.sfx('ok'); return '戦闘の設定を元に戻した';
      case 'quit': { admin.quit(); for (const s of ['republic', 'empire']) if (save.vehs[s] === 'u15') save.vehs[s] = s === 'republic' ? 'u1' : 'u10'; save.vs.veh = save.vs.veh.map((v, i) => (v === 'u15' ? (save.vs.side[i] === 'republic' ? 'u1' : 'u10') : v)); save.store(); this.sure = false; this.adNew = true; audio.sfx('ui'); this.adminBack(); return '管理者をやめた'; }
    }
    return '';
  },
});
