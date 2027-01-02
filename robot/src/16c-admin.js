// ───────── 管理者の画面：隠した入り口、コマンドの入力、右上のボタン、パネル ─────────
// 命令の一覧：[英語の名前, ほかの呼び方, 書き方, 説明]
const CMDS = [
  ['god', '無敵', '/god', '無敵にする、やめる'], ['ammo', '弾', '/ammo', '弾とエネルギーを減らさない'], ['ult', '必殺', '/ult', '必殺技をいつでも使える'],
  ['power', '攻撃', '/power 5', '攻撃力を5倍にする（1〜50）'], ['speed', '速さ', '/speed 2', '速さを2倍にする（0.5〜3）'], ['time', '時間', '/time 0.3', '時間の流れを変える（0.1〜1.5）'],
  ['heal', '回復', '/heal', '耐久力を全部戻す'], ['kill', '全滅', '/kill', '敵を全部倒す'], ['win', '勝利', '/win', '作戦を成功で終える'],
  ['enemy', '敵', '/enemy ソブリン', '名前の機体を敵として呼ぶ'], ['ally', '味方', '/ally 5号機', '名前の機体を味方として呼ぶ'],
  ['ride', '乗る', '/ride', 'ソブリンに乗りかえる（/ride クロノス で、クロノス・パラディン）'], ['duel', '決闘', '/duel', 'ソブリンと戦う'],
  ['coin', 'コイン', '/coin 50000', 'コインを増やす（-で減らす）'], ['alka', 'アルカ', '/alka 100', 'アルカを増やす（-で減らす）'], ['train', '養成', '/train', '全員の養成を最大にする'], ['upgrade', '強化', '/upgrade', '機体の強化を最大にする'], ['open', '解放', '/open', '作戦を全部選べるようにする'],
  ['own', '全部', '/own', '機体、部品、整備士を全部持つ'], ['give', '配る', '/give 50000', 'コインを渡すリンクを作る'], ['reset', '普通', '/reset', '戦闘の設定を全部元に戻す'], ['quit', '終了', '/quit', '管理者をやめる'],
];
Object.assign(ui, {
  atab: 'go', adFrom: 'title', callV: 'u15', sure: false,
  initAdmin() {
    let n = 0, last = 0; document.querySelector('#s-title .logo').addEventListener('click', () => { const t = performance.now(); n = t - last < 700 ? n + 1 : 1; last = t; if (n >= 7) { n = 0; this.secret(); } });
    $('btnAdmin').addEventListener('click', () => { audio.start(); this.admin(); });
    $('cmdF').addEventListener('submit', (e) => { e.preventDefault(); this.tryCmd(); }); $('cmdT').addEventListener('input', () => { $('cmdR').textContent = ''; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.tagName === 'INPUT' && (this.cur === 'cmd' || this.cur === 'admin')) { e.preventDefault(); e.target.blur(); if (this.cur === 'cmd') this.go('title'); else this.adminBack(); } else if (e.code === 'KeyM' && !e.repeat && admin.on && !/^(INPUT|SELECT)$/.test(e.target.tagName)) this.admin(); });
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
    for (const [v, t] of [['u15', `${PILOT[KING].name}が乗る、管理者だけの機体。専用のアタッチメント50種を付け替えられる。`], ['u27', '時計と歯車の騎士。専用のアタッチメントは51種。肩の装備を2つ続けて使い、前からの傷を盾で受け止める。これも管理者だけの機体。'], ...LORDS.slice(2).map((v) => [v, VEH[v].note + '。'])]) {
      const on = save.veh === v, n = vehName(save.side, v), C = el('div', 'a-king'), w = el('div', 'a-kt'); w.append(el('b', '', n), el('p', '', t)); C.append(this.pic(v, 'f', 0, 92, 118, true), w); L.append(C);
      this.aRow(L, [on ? '乗っている' : `${n}に乗る`, () => this.aDo(v === 'u15' ? 'ride' : 'ride ' + n), { c: 'gold', off: on }], [MODS[v] ? '格納庫で部品を替える' : '格納庫で武器を替える', () => { if (save.veh !== v) admin.ride(v); this.adOut(); game.view = ''; this.go('hangar'); }]);
    }
    this.aHead(L, 'すぐに出撃する'); const seg = el('div', 'seg'); for (const sd of ['republic', 'empire']) { const b = el('button', '', SIDE[sd].name); b.type = 'button'; b.setAttribute('aria-pressed', save.side === sd); b.addEventListener('click', () => { if (save.side === sd) return; const k = LORDS.includes(save.veh) && save.veh; save.side = sd; if (k) admin.ride(k); else save.store(); this.adNew = true; document.body.dataset.side = sd; audio.sfx('ui'); this.panel(); }); seg.append(b); } L.append(seg);
    const G = el('div', 'a-grid'); MISSIONS[save.side].forEach((m, i) => this.aBtn(G, `${i + 1}　${m.name}`, () => this.adGo(m, i))); this.aBtn(G, SURVIVAL.name, () => this.adGo(SURVIVAL, CAMP)); this.aBtn(G, KINGM.name, () => this.adGo(KINGM, 0), { c: 'gold' }); this.aBtn(G, '試し撃ち', () => this.adGo(TRAIN, 0)); L.append(G);
  },
  // いまの戦いや部屋を片づけてから、次へ進む
  adOut() { net.menu = false; net.leave(); this.adNew = false; if (game.state !== 'menu') input.free(); },
  adGo(m, i) { audio.sfx('ok'); this.adOut(); if (m.survival || !m.extra && !m.train) this.pickM(i); this.launch(m, i); },
  // ── 戦闘：1人で遊ぶときだけの力 ──
  a_war(L) {
    const C = admin.ch, F = this.fighting(), far = F && admin.far, act = F && admin.live, sum = act && !far;
    L.append(el('p', 'a-note' + (far ? ' warn' : ''), far ? 'オンラインでは、能力を使うと相手の画面にも知らせが出る。パネルを開いている間も、戦いは続く。' : F ? 'パネルを閉じると、戦闘の続きから始まる。' : '先に決めておくと、次の戦闘から効く。CPUとの対戦、2人対戦、オンラインでも効く。'));
    if (F && game.duo) { const r = el('div', 'a-seg'), s = el('div', 'seg'); r.append(el('b', '', '効く人'), s); for (const [v, n] of [[1, '1P'], [2, '2P'], [0, '両方']]) { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', admin.who === v); b.addEventListener('click', () => { admin.who = v; audio.sfx('ui'); this.panel(); }); s.append(b); } L.append(r); }
    for (const [k, t] of [['god', '無敵'], ['ammo', '弾とエネルギーが減らない'], ['ult', '必殺技をいつでも使える']]) { const l = el('label', '', t), i = el('input'); i.type = 'checkbox'; i.checked = C[k]; i.addEventListener('change', () => { C[k] = i.checked; this.crown(); }); l.append(i); L.append(l); }
    for (const [k, t, V] of [['power', '攻撃力', [[1, '普通'], [2, '2倍'], [5, '5倍'], [20, '20倍']]], ['speed', '速さ', [[1, '普通'], [1.5, '1.5倍'], [2, '2倍'], [3, '3倍']]], ...(far ? [] : [['time', '時間', [[0.3, 'ゆっくり'], [1, '普通'], [1.5, '速い']]]])]) { const r = el('div', 'a-seg'), s = el('div', 'seg'); r.append(el('b', '', t), s); for (const [v, n] of V) { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', C[k] === v); b.addEventListener('click', () => { C[k] = v; audio.sfx('ui'); this.panel(); }); s.append(b); } L.append(r); }
    this.aHead(L, 'いまの戦闘'); this.aRow(L, ['全回復', () => this.aDo('heal'), { off: !act }], ['敵を全部倒す', () => this.aDo('kill'), { off: !act }], [game.vs ? '1本取る' : '作戦を成功にする', () => this.aDo('win'), { off: !act || !game.vs && (game.mission.train || game.mission.survival) }]);
    this.aHead(L, '機体を呼び出す'); const s = el('select', 'a-sel'); s.setAttribute('aria-label', '呼び出す機体'); for (const [v, n] of [...this.callList(), ['boss', '巨大要塞（敵だけ）']]) { const o = el('option', '', n); o.value = v; s.append(o); } s.value = this.callV; s.addEventListener('change', () => { this.callV = s.value; }); s.disabled = !sum; L.append(s);
    this.aRow(L, ['敵として呼ぶ', () => this.call(this.callV, true), { off: !sum }], ['味方として呼ぶ', () => this.call(this.callV, false), { off: !sum }]); if (!sum) L.append(el('p', 'a-note', F ? 'オンラインの対戦では、機体を呼べない。' : '戦闘の途中でパネルを開くと使える。'));
  },
  callList() { return [...new Set([...vehsOf(save.side, true), ...vehsOf(save.side === 'empire' ? 'republic' : 'empire', true)])].map((v) => [v, vehName(vehsOf(save.side, true).includes(v) ? save.side : save.side === 'empire' ? 'republic' : 'empire', v)]); },
  call(v, foe) { const r = admin.summon(v, foe); audio.sfx(r ? 'no' : 'ok'); pad.toast(r || `${v === 'boss' ? '巨大要塞' : this.callList().find((q) => q[0] === v)[1]}を${foe ? '敵' : '味方'}として呼んだ`); if (!r && v === 'boss' && this.cur === 'admin') this.adminBack(); return r; },
  // ── 記録 ──
  a_rec(L) {
    const p = el('p', 'a-coin'); p.append('コイン ', el('b', '', save.money.toLocaleString('ja-JP'))); L.append(p); this.aRow(L, ['+10,000', () => this.aDo('coin 10000')], ['+100,000', () => this.aDo('coin 100000')], ['+1,000,000', () => this.aDo('coin 1000000')]); { const q = el('p', 'a-coin'); q.append('アルカ ', el('b', '', yen(save.alka || 0))); L.append(q); this.aRow(L, ['+50', () => this.aDo('alka 50')], ['+500', () => this.aDo('alka 500')]); }
    const tr = Object.keys(PILOT).filter((q) => PILOT[q]).every((q) => (save.train[q] || []).filter((v) => v >= 5).length === 6), up = Object.values(save.up).every((v) => v >= 5), op = Object.values(save.cleared).every((v) => v >= CAMP); this.aHead(L, 'まとめて進める'); L.append(el('p', 'a-note', 'ここで進めた分は、あとから戻せない。'));
    const G = el('div', 'a-grid'); this.aBtn(G, tr ? '全員の養成は最大' : '全員の養成を最大にする', () => this.aDo('train'), { off: tr }); this.aBtn(G, up ? '機体の強化は最大' : '機体の強化を最大にする', () => this.aDo('upgrade'), { off: up }); this.aBtn(G, op ? '作戦は全部選べる' : '作戦を全部選べるようにする', () => this.aDo('open'), { off: op }); { const q = shop.all().every((k) => shop.has(k)); this.aBtn(G, q ? '機体と部品は全部ある' : '機体、部品、整備士を全部持つ', () => this.aDo('own'), { off: q }); } L.append(G);
    this.aHead(L, '管理者をやめる'); L.append(el('p', 'a-note', '右上の王冠とソブリンが消える。コインや養成はそのまま残る。同じコマンドを打てば、また戻れる。')); this.aRow(L, [this.sure ? 'もう一度押すと、やめる' : '管理者をやめる', () => { if (!this.sure) { this.sure = true; audio.sfx('ui'); this.panel(); return; } this.aDo('quit'); }, { c: this.sure ? 'sure' : '' }]);
  },
  // ── 配る：相手を1人選んで、コインや機体を渡す ──
  gv: { a: 0, c: 10000, m: '', b: 0, id: '' }, gl: '',
  giveSet() { shop.drop(); const v = save.veh; return packOwn({ side: save.side, veh: v, paint: save.paint, kit: save.kit, look: save.look, tune: save.tune, mark: save.mark, pl: riderOf(save.side, v) }); },
  async giveMake(id) { const G = this.gv, g = { c: G.c, a: G.a, b: G.b | lordBit(G.m), set: G.m === 'now' ? this.giveSet() : null, own: [G.m, G.p].filter((k) => k && k !== 'now' && !LORDS.includes(k)) }; if (!g.c && !g.a && !g.b && !g.set && !g.own.length) { audio.sfx('no'); pad.toast('渡す物を選ぶ'); return ''; } const c = await gift.make(id, g); if (!c) { audio.sfx('no'); pad.toast('このページでは作れない。アドレスが https で始まるページで開く'); } return c; },
  // リンクを作って、そのまま共有の画面を出す。one：IDの人だけに渡す
  async giveLink(one) {
    const G = this.gv, id = one ? idOf(G.id) : ANY, lord = G.b & 2 || lordBit(G.m === 'now' ? save.veh : G.m);
    if (one && !id) { audio.sfx('no'); pad.toast('相手のIDを入れる（8文字）'); return; } if (!one && lord) { audio.sfx('no'); this.gvOne = true; this.panel(); pad.toast('専用機と専用パイロットは、だれでも受け取れるリンクにはできない。下で相手のIDを入れる', 5); const e = $('gvOne'); if (e) e.scrollIntoView({ block: 'nearest' }); return; }
    const c = await this.giveMake(id); if (!c) return; this.gl = { id, t: gift.link(c) }; audio.sfx('ok'); if (one) this.recent(id); if (this.cur === 'admin') { this.panel(); const e = $('gvOut'); if (e) e.scrollIntoView({ block: 'nearest' }); } if (isTouch) this.giveShare();
  },
  async giveShare() { if (!navigator.share || !this.gl) return; try { await navigator.share({ title: '銀河戦線 ALKALION', text: '銀河戦線 ALKALION の贈り物。開いて「受け取る」を押してね', url: this.gl.t }); } catch (e) { /* やめたときは、画面のリンクが残る */ } },
  // 最近渡した人。この端末だけに残す
  recent(id) { let L = []; try { L = JSON.parse(localStorage.getItem('arkaion-gave-v1') || '[]').map(idOf).filter(Boolean); if (id) { L = [id, ...L.filter((q) => q !== id)].slice(0, 6); localStorage.setItem('arkaion-gave-v1', JSON.stringify(L)); } } catch (e) { /* 覚えられない環境 */ } return L; },
  // 折りたたみ。開いているかは、k に覚える
  aFold(L, id, k, t, hot) { const d = el('details', 'a-fold'); d.id = id; d.open = !!this[k] || !!hot; d.append(el('summary', '', t)); d.addEventListener('toggle', () => { this[k] = d.open; }); L.append(d); return d; },
  a_give(L) {
    const G = this.gv, redo = () => { this.gl = ''; this.panel(); }, tap = (f) => () => { f(); audio.sfx('ui'); redo(); };
    this.aHead(L, '1　渡す物を押して選ぶ'); const T = el('div', 'a-grid a-pick'); for (const [v, n] of [[10000, 'コイン 1万'], [50000, 'コイン 5万'], [100000, 'コイン 10万'], [1000000, 'コイン 100万']]) this.aBtn(T, n, tap(() => { G.c = G.c === v ? 0 : v; }), { on: G.c === v });
    this.aBtn(T, 'アルカ 100', tap(() => { G.a = G.a ? 0 : 100; }), { on: G.a === 100 });
    this.aBtn(T, `いまの自分の${vehName(save.side, save.veh)}`, tap(() => { G.m = G.m === 'now' ? '' : 'now'; }), { on: G.m === 'now' }); this.aBtn(T, '機体、部品、整備士を全部', tap(() => { G.b ^= 32; }), { on: !!(G.b & 32) }); L.append(T);
    { const M = this.aFold(L, 'gvMore', 'gvMore', 'ほかの物も選ぶ');
      { const i = el('input', 'cmd a-num'); Object.assign(i, { type: 'text', inputMode: 'numeric', maxLength: 9, value: G.c ? G.c.toLocaleString('ja-JP') : '', placeholder: '好きな数を入れる' }); i.setAttribute('aria-label', '渡すコインの数'); i.addEventListener('change', () => { G.c = clamp(Math.round(+i.value.normalize('NFKC').replace(/[^\d]/g, '')) || 0, 0, 9999999); redo(); }); M.append(el('p', 'a-note', 'コインの数を自分で決める'), i); }
      { const i = el('input', 'cmd a-num'); Object.assign(i, { type: 'text', inputMode: 'numeric', maxLength: 5, value: G.a ? yen(G.a) : '', placeholder: '好きな数を入れる' }); i.setAttribute('aria-label', '渡すアルカの数'); i.addEventListener('change', () => { G.a = clamp(Math.round(+i.value.normalize('NFKC').replace(/[^\d]/g, '')) || 0, 0, 9999); redo(); }); M.append(el('p', 'a-note', 'アルカの数を自分で決める（9,999まで）'), i); }
      { const r = el('label', '', '機体'), s = el('select'); for (const [v, n] of [['', 'なし'], ['now', `いまの自分の${vehName(save.side, save.veh)}（部品と色ごと）`], ...LORDS.map((v) => [v, vehName('republic', v) + '（専用機）']), ...this.callList().filter(([v]) => !LORDS.includes(v))]) { const o = el('option', '', n); o.value = v; s.append(o); } s.value = G.m; s.addEventListener('change', () => { G.m = s.value; redo(); }); r.append(s); M.append(r); }
      { const r = el('label', '', '整備士'), s = el('select'); for (const [v, n] of [['', 'なし'], ...STAFF.map((q, i) => ['m' + i, q.n])]) { const o = el('option', '', n); o.value = v; s.append(o); } s.value = G.p || ''; s.addEventListener('change', () => { G.p = s.value; redo(); }); r.append(s); M.append(r); }
      for (const [k, t] of [[2, `${PILOT[KING].name}を使えるようにする`], [4, 'パイロット全員の養成を最大にする'], [8, '機体の強化を最大にする'], [16, '作戦を全部選べるようにする']]) { const l = el('label', '', t), i = el('input'); i.type = 'checkbox'; i.checked = !!(G.b & k); i.addEventListener('change', () => { G.b = i.checked ? G.b | k : G.b & ~k; redo(); }); l.append(i); M.append(l); } }
    const pick = gift.list({ c: G.c, a: G.a, b: G.b | lordBit(G.m), set: G.m === 'now' ? { side: save.side, veh: save.veh } : null, own: [G.m, G.p].filter((k) => k && k !== 'now' && !LORDS.includes(k)) }); L.append(el('p', 'a-sum', pick.length ? '渡す物：' + pick.join('、') : 'まだ何も選んでいない'));
    this.aHead(L, '2　送る'); const off = !pick.length;
    if (net.on) { const B = el('div', 'a-grid'); for (const p of net.others()) { const q = net.P[p]; this.aBtn(B, `部屋の${p + 1}Pにすぐ渡す`, async () => { const c = await this.giveMake(q.id); if (!c) return; net.emit('T', p, c); net.pump(true); pad.toast(`${p + 1}Pに送った`); }, { off: off || !q.id, c: 'gold' }); } L.append(B); }
    const out = (P) => { const o = el('div', 'a-out'); o.id = 'gvOut'; o.append(el('b', '', this.gl.id === ANY ? 'リンクができた。LINEなどで送る' : `${idShow(this.gl.id)} だけが使えるリンクができた`), el('p', 'a-link', this.gl.t)); P.append(o); const r = this.aRow(o, ['リンクをコピー', async () => { this.said(r.firstChild, (await this.copyText(this.gl.t)) ? 'コピーした' : '', 'コピーできなかった。上のリンクを長押しして選ぶ。'); }, { c: 'gold' }], ...(navigator.share ? [['もう一度送る', () => this.giveShare()]] : [])); };
    this.aRow(L, ['リンクで送る', () => this.giveLink(), { c: 'gold', off }]); L.append(el('p', 'a-note', `リンクを開いた人が受け取れる。1人1回、${GDAYS}日のあいだ使える。リンクを知っている人はみんな受け取れるので、渡したい人だけに送る。`)); if (this.gl && this.gl.id === ANY) out(L);
    const O = this.aFold(L, 'gvOne', 'gvOne', '1人だけが受け取れるようにする'); O.append(el('p', 'a-note', '相手に「設定」の「贈り物」を開いてもらい、そこに出るIDを聞いて入れる。'));
    const f = el('form', 'a-cmd'), i = el('input', 'cmd'), b = el('button', 'go', '送る'); f.autocomplete = 'off'; Object.assign(i, { type: 'text', maxLength: 20, spellcheck: false, placeholder: 'ABCD-2345', value: G.id }); i.setAttribute('aria-label', '相手のID'); i.setAttribute('autocapitalize', 'characters'); i.addEventListener('input', () => { G.id = i.value; }); f.append(i, b); f.addEventListener('submit', (e) => { e.preventDefault(); this.giveLink(true); }); O.append(f);
    const R = this.recent(); if (R.length) { const B = el('div', 'a-ids'); B.append(el('span', '', '最近渡した人')); for (const id of R) this.aBtn(B, idShow(id), () => { G.id = idShow(id); audio.sfx('ui'); redo(); }); O.append(B); } if (this.gl && this.gl.id !== ANY) out(O);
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
      case 'heal': if (!F || !admin.heal()) return bad('戦っている間だけ使える'); audio.sfx('ready'); return '耐久力を全部戻した';
      case 'kill': { const n = F ? admin.kill() : -1; if (n < 0) return bad('戦いが始まってから使える'); if (!n) return bad('倒す敵がいない'); this.adminBack(); return `${n}機を倒した`; }
      case 'win': if (!F || !admin.win()) return bad('作戦か対戦の間だけ使える'); this.adminBack(); return '';
      case 'enemy': case 'ally': { const n = plainWord(W.slice(1).join('')), v = !n ? 'u15' : '巨大要塞'.includes(n) || n === 'boss' ? 'boss' : (this.callList().find(([a, b]) => a === n || plainWord(b).includes(n) || plainWord(VEH[a].en || '').includes(n) || plainWord(VEH[a].type).startsWith(n)) || [])[0]; if (!v) return bad(`「${W.slice(1).join(' ').slice(0, 20)}」という機体はない`); if (!F) return bad('戦闘中に使える'); this.callV = v; this.call(v, q[0] === 'enemy'); return ''; }
      case 'own': shop.give(shop.all()); shop.settle(); save.store(); this.adNew = true; audio.sfx('ready'); return '機体、部品、整備士を全部持った';
      case 'ride': { const n = plainWord(W.slice(1).join('')), v = n && LORDS.find((q) => q === n || plainWord(vehName('republic', q)).includes(n)); if (n && !v) return bad(`乗りかえられるのは、${LORDS.map((q) => vehName('republic', q)).join('、')}`); admin.ride(v || 'u15'); } this.adNew = true; audio.sfx('reload'); voice.stop(); voice.play('p' + KING, 'sel', { pri: 9 }); return this.fighting() ? `次の出撃から、${vehName(save.side, save.veh)}に乗る` : `${vehName(save.side, save.veh)}に乗った`;
      case 'duel': this.adGo(KINGM, 0); return '';
      case 'alka': { const n = num(-99999, 99999, null); if (n === null) return bad('増やす数を後ろに書く（例：/alka 100）'); alka.add(Math.round(n)); save.store(); audio.sfx('ok'); return `アルカが ${yen(save.alka)} になった`; }
      case 'coin': { const n = num(-9999999, 9999999, null); if (n === null) return bad('増やす数を後ろに書く（例：/coin 50000）'); audio.sfx('ok'); return `コインが ${admin.coin(n).toLocaleString('ja-JP')} になった`; }
      case 'train': admin.train(); audio.sfx('ok'); return '全員の養成を最大にした'; case 'upgrade': admin.upgrade(); audio.sfx('ok'); return '機体の強化を最大にした'; case 'open': admin.open(); audio.sfx('ok'); return '作戦を全部選べるようにした';
      case 'give': { const only = clamp(Math.round(+String(W[1] || '').replace(/,/g, '')) || 0, 0, 9999999); if (only && !W[2]) { this.gv = { c: only, m: '', b: 0, id: '' }; this.atab = 'give'; this.giveLink(); return ''; } const id = idOf(W[1]), n = clamp(Math.round(+String(W[2] || '').replace(/,/g, '')) || 0, 0, 9999999); if (!id) return bad('コインの数だけを書く（例：/give 50000）。1人だけに渡すときは、前に8文字のIDを書く'); if (!n) return bad('渡すコインの数を後ろに書く（例：/give ABCD-2345 50000）'); this.gv = { c: n, m: '', b: 0, id }; this.atab = 'give'; this.gvOne = true; this.giveLink(true); return ''; }
      case 'reset': Object.assign(C, { god: false, ammo: false, ult: false, power: 1, speed: 1, time: 1 }); audio.sfx('ok'); return '戦闘の設定を元に戻した';
      case 'quit': { admin.quit(); for (const s of ['republic', 'empire']) if (LORDS.includes(save.vehs[s]) && !lordV(save.vehs[s])) save.vehs[s] = 'u0'; save.vs.veh = save.vs.veh.map((v, i) => (LORDS.includes(v) && !lordV(v) ? (save.vs.side[i] === 'republic' ? 'u1' : 'u10') : v)); shop.tidy(); save.store(); this.sure = false; this.adNew = true; audio.sfx('ui'); this.adminBack(); return '管理者をやめた'; }
    }
    return '';
  },
});
