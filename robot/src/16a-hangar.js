// ───────── 格納庫：乗る機体、武器、部品、性能、塗装、印、保存 ─────────
// 上の項目 → 中の小さな項目
const HTABS = [['機体', ['veh']], ['パイロット', ['pilot']], ['武器', ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 's']], ['部品', ['o', 'a', 'b']], ['ドローン', ['db', 'e']], ['性能', ['up', 'tune']], ['塗装', ['paint', 'dye', 'pat', 'fin']], ['印', ['mark', 'draw']], ['保存', ['set']]];
const HSUB = { o: '頭', a: '腕', s: '肩', b: '背中', db: '基地', e: 'ドローン', up: '強化', tune: '調整', paint: 'おすすめ', dye: '部分の色', pat: '模様', fin: '仕上げ', mark: '印と番号', draw: '自分で描く' };
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n) + '%';
Object.assign(ui, {
  part: 'a', mcol: 'c', sym: true, cur2: 0, leaf: {},
  initHangar() {
    const T = $('hTabs'); HTABS.forEach(([n, L], i) => { const b = el('button', '', n); b.dataset.tab = i; b.setAttribute('role', 'tab'); b.addEventListener('click', () => { audio.sfx('ui'); this.openTab(this.leaves(i).includes(this.leaf[i]) ? this.leaf[i] : this.leaves(i)[0]); }); T.append(b); void L; });
    $('hBuyGo').addEventListener('click', () => { if (this.take()) this.refitH(); }); $('hBuyNo').addEventListener('click', () => { shop.drop(); this.look = ''; audio.sfx('ui'); this.refitH(); });
  },
  // いまの機体で開ける小さな項目（特殊車両には、頭、腕、背中の部品がない）
  leaves(i) { const v = save.veh; return HTABS[i][1].filter((k) => (k === 's' || k === 'db' ? podsOf(v) > 0 && !!MODS[v] : k === 'e' ? !!MODS[v] && (podsOf(v) > 0 || admin.on) : this.place(k) >= 0 ? this.place(k) < TRIG0[v].length : k.length > 1 || MODS[v])); },
  // 武器を付ける場所の番号。武器の項目でなければ -1
  place(k) { return /^m\d$/.test(k) ? +k[1] - 1 : -1; },
  // 場所の名前。同じ引き金の武器がいくつもあるときは、番号を付ける
  spot(v, i) { const T = TRIG0[v], n = T.filter((g) => g === T[i]).length; return PLACE[T[i]] + (n > 1 ? T.slice(0, i + 1).filter((g) => g === T[i]).length : ''); },
  openTab(k) { this.tab = k; this.armed = -1; const i = this.place(k); this.show(i >= 0 ? armsOf(save.side, save.veh, save.kit)[i] : ''); this.hangar(); },
  // コントローラーの LB と RB：小さな項目も順に送る
  stepTab(d) { const A = HTABS.flatMap((_, i) => this.leaves(i)), i = A.indexOf(this.tab); audio.sfx('ui'); this.openTab(A[(i + d + A.length) % A.length]); },
  // 機体を作り直して、一覧も書き直す。light のときは、色えらびの窓が閉じないように一覧はそのままにする
  refitH(light) { shop.settle(); save.store(); game.menu('hangar'); if (light) this.head(); else this.hangar(); },
  head() { const N = $('hName'); N.textContent = vehName(save.side, save.veh); if (save.mark.i) N.prepend(markIcon(save.mark, 64)); },
  hangar() {
    const V = save.veh, S = save.side, g0 = HTABS.findIndex((q) => q[1].includes(this.tab)), g = this.leaves(g0).length ? g0 : 0; if (g !== g0) this.tab = 'veh'; this.leaf[g] = this.tab;
    $('money').textContent = save.money.toLocaleString('ja-JP'); $('s-hangar').dataset.leaf = this.tab; this.head();
    for (const b of $('hTabs').children) { b.setAttribute('aria-selected', +b.dataset.tab === g); b.hidden = !this.leaves(+b.dataset.tab).length; }
    const U = $('hSub'), K = this.leaves(g), arms = K[0] === 'm1', no = K.length < 2 || arms; U.hidden = no; U.replaceChildren(...(no ? [] : K.map((k) => { const b = el('button', '', HSUB[k]); b.dataset.leaf = k; b.setAttribute('aria-pressed', k === this.tab); b.addEventListener('click', () => { audio.sfx('ui'); this.openTab(k); }); return b; })));
    const L = $('hList'), top = L.scrollTop; L.replaceChildren(); $('hTop').hidden = !arms && this.tab !== 'pilot'; $('hTop').replaceChildren(); $('hTop').classList.toggle('crew', this.tab === 'pilot'); if (arms) this.places(V, S); if (this.place(this.tab) >= 0) this.guns(L, V, S, this.place(this.tab)); else if (this.tab.length < 2 && this.tab !== 'e') this.hPart(L, V); else this['h_' + this.tab](L, V, S);
    this.cart(); L.scrollTop = this.lt === this.tab ? top : 0; if (this.lt !== this.tab) { const q = L.querySelector('.h-row.sel'); if (q && q.offsetTop + q.offsetHeight > L.offsetTop + L.clientHeight) L.scrollTop = q.offsetTop - L.offsetTop - 6; } this.lt = this.tab;
  },
  // ── 買う ── まだ持っていない物の値段の札と、いま仮に付けている物をまとめて買う帯
  tagOf(v, g, i) { const k = shop.key(v, g, i), n = shop.power(k), x = el('span', 'h-tag'); if (!n) return null; x.append(el('small', '', `強さ${n}`)); if (!shop.got(v, g, i)) x.append(el('em', 'h-price', yen(shop.price(k)))); return x; },
  cart() {
    const L = shop.cart(), c = shop.sum(L), B = $('hBuy'), b = $('hBuyGo'), less = c - save.money; B.hidden = !L.length; $('s-hangar').classList.toggle('buying', !!L.length); if (!L.length) return; const w = el('span'); w.append(el('b', '', `${yen(c)}で買う`), el('small', '', `${shop.name(L[0])}${L.length > 1 ? `と、ほか${L.length - 1}つ` : ''}${less > 0 ? `。あと${yen(less)}足りない` : ''}`)); b.replaceChildren(w); b.classList.toggle('poor', less > 0);
  },
  // いま見ている物を買って、そのまま付ける
  take() {
    const L = shop.cart(), less = L.length ? shop.buy(L) : -1; if (less) { if (less > 0) { audio.sfx('no'); pad.toast(`あと${yen(less)}コイン。作戦、任務、整備のミニゲームでもらえる`); } return false; } if (save.see) { const v = save.see.v, F = save.fit; save.veh = v; save.fit = F; } shop.settle(); save.store(); audio.sfx('ready'); pad.toast(L.length > 1 ? `${L.length}つ買った` : `${shop.name(L[0])}を買った`); return true;
  },
  // ── 部品：1行の項目、色の見本、選ぶボタンの並び ──
  opt(L, on, name, note, f, extra, pre) { const b = el('button', 'h-row' + (on ? ' sel' : '') + (pre && pre.nodeType ? ' pic' : '')); if (pre) b.append(pre.nodeType ? pre : el('span', 'h-no', pre)); const w = el('span', 'h-t'); w.append(el('b', '', name), el('small', '', note)); b.append(w); if (extra) b.append(extra); b.addEventListener('click', f); L.append(b); return b; },
  sep(L, t) { L.append(el('p', 'h-sep', t)); },
  sw(p, keys = 'abc') { const s = el('span', 'sw'); for (const c of keys) { const q = el('i'); q.style.background = p[c]; s.append(q); } return s; },
  seg(L, opts, v, f) { const s = el('div', 'seg'); for (const [k, t] of opts) { const b = el('button', '', t); b.setAttribute('aria-pressed', k === v); b.addEventListener('click', () => { audio.sfx('ui'); f(k); }); s.append(b); } L.append(s); return s; },
  // 色の見本と「自由に選ぶ」。set(色) で1色を決める
  hues(L, list, now, set, reset) {
    const G = el('div', 'hues'); for (const h of list) { const b = el('button', h === now ? 'sel' : ''); b.style.setProperty('--c', h); b.setAttribute('aria-label', '色 ' + h); b.addEventListener('click', () => { set(h); audio.sfx('reload'); this.refitH(); }); G.append(b); } L.append(G);
    const R = el('div', 'h-acts'), l = el('label', 'h-act', '自由に選ぶ'), c = el('input'); c.type = 'color'; c.value = now || '#888888'; let t = 0; c.addEventListener('input', () => { set(c.value.toLowerCase()); clearTimeout(t); t = setTimeout(() => { this.refitH(true); this.tint(); }, 90); }); l.append(c); R.append(l); if (reset) R.append(this.act('もとに戻す', reset)); L.append(R); return R;
  },
  act(t, f) { const b = el('button', 'h-act', t); b.addEventListener('click', () => f(b)); return b; },
  tint() { for (const b of document.querySelectorAll('#hList [data-hue]')) b.style.setProperty('--c', this.hueOf(b.dataset.hue)); },
  pal() { const L = paintsOf(save.side, save.veh), p = L[save.paint] || L[0]; return dyed({ w: UNIT[save.veh] ? UNIT[save.veh].pal.w : VEH[save.veh].w || SIDE[save.side].beam, ...p }, save.look); },
  hueOf(k) { return k === 'mk' ? save.mark.c : k === 'mkc' ? save.mark.kc : this.pal()[k]; },
  // ── 機体・武器・部品・強化 ──
  h_veh(L, V, S) { let cls = ''; vehsOf(S).forEach((k) => { const Q = VEH[k], c = Q.K.king ? 'X' : Q.cls; if (c !== cls) { cls = c; this.sep(L, CLS[cls].join('。')); } const x = el('span', 'h-bar'); ['装甲', '速さ', '火力'].forEach((n, j) => { const r = el('span', '', n), p = el('span', 'pips'); for (let q = 0; q < 5; q++) p.append(el('i', q < Q.bar[j] ? 'on' : '')); r.append(p); x.append(r); }); { const r = el('span', '', '強さ'); r.append(el('b', 'h-num', String(shop.power(k)))); x.append(r); } if (!shop.has(k)) x.append(el('em', 'h-price', yen(shop.price(k)))); this.opt(L, V === k, vehName(S, k), Q.note, () => { save.veh = k; this.look = ''; audio.sfx('reload'); this.refitH(); }, x, ((q) => { if (FRESH.includes(k)) q.append(newTag()); return q; })(this.pic(k, 'f', 0, 54, 72, true, S))).querySelector('b').append(el('i', 'h-type', Q.type)); }); },
  // ── パイロット：上に7人の顔、下に選んだ人の能力と養成 ──
  faces(box, S, now, f) { for (const p of crewMine(S)) { const b = el('button', 'pl-f' + (p === now ? ' sel' : '')); b.setAttribute('aria-pressed', p === now); b.setAttribute('aria-label', PILOT[p].name); b.append(faceOn(el('i'), p, 48, 0.94), el('b', PILOT[p].s.length > 4 ? 'long' : '', PILOT[p].s)); b.addEventListener('click', () => f(p)); box.append(b); } },
  h_pilot(L, V, S) {
    const p = riderOf(S, V), P = PILOT[p], T = save.train[p] || TR0, cls = VEH[V].cls, k = fit(p, cls), N = (c) => CLS[c][0]; $('hTop').style.setProperty('--n', crewMine(S).length); this.faces($('hTop'), S, p, (q) => { save.crew[S + '-' + V] = save.crew[S] = q; save.store(); audio.sfx('reload'); voice.stop(); voice.play('p' + q, 'sel', { pri: 9 }); this.hangar(); });
    const C = el('div', 'pl-card'), w = el('div'), f = el('p', 'pl-fit'); w.append(el('b', '', P.name), el('p', '', P.note)); f.append(el('span', '', `得意 ${N(P.like)}`), el('span', '', `苦手 ${P.hate ? N(P.hate) : 'なし'}`)); w.append(f); C.append(faceOn(el('i'), p, 96), w); L.append(C); { const t = el('p', 'pl-trait'); t.append(el('b', '', P.trait[0]), P.trait[1]); L.append(t); }
    L.append(el('p', 'v-how' + (k ? k > 0 ? ' up' : ' dn' : ''), `${vehName(S, V)}は${N(cls)}。` + (k > 0 ? '得意なので、攻撃が8%、速さが4%上がる。' : k < 0 ? '苦手なので、攻撃が8%、速さが4%下がる。' : '得意でも苦手でもない。')));
    this.sep(L, 'コインを払うと、能力を養成できる。得意な能力ほど、大きく伸びる');
    ABIL.forEach(([n, t], i) => {
      const l = T[i] || 0, v = abil(p, i, T), top = P.ab[i] * 10 + TR_MAX * growth(p, i), cost = trCost(l), full = l >= TR_MAX, poor = !full && save.money < cost, b = el('button', 'pl-ab' + (poor ? ' poor' : '') + (full ? ' full' : '')), g = el('em', '', grade(v)), bar = el('span', 'pl-bar'), a = el('i'), c = el('i', 'cap'), e = Math.round((abk(p, i, T) - 1) * 100); g.dataset.g = grade(v); a.style.width = v / 0.75 + '%'; c.style.width = top / 0.75 + '%'; bar.append(c, a);
      const q = el('span', 'pl-t'); q.append(el('b', '', n), el('small', '', `${t} ${signed(e)}`), bar); b.append(g, q, el('span', 'pl-cost', full ? '最大' : cost.toLocaleString('ja-JP'))); b.setAttribute('aria-label', `${n} ${grade(v)}。${full ? '最大まで養成した' : `${cost}コインで養成する`}`);
      b.addEventListener('click', () => { if (full || save.money < cost) { audio.sfx('no'); return; } save.money -= cost; const A = (save.train[p] = [...(save.train[p] || TR0)]); A[i]++; save.store(); audio.sfx('ok'); if (this.trT !== p || voice.free(8)) voice.play('p' + p, 'train', { pri: 8 }); this.trT = p; this.hangar(); }); L.append(b);
    });
    L.append(el('p', 'v-how', '養成の効果は、作戦と無限戦線で使える。対戦では、もとの能力と特技だけが効く。'));
  },
  art(V, i, w, h) { return this.pic(V, 'w', i, w, h); },
  // いま付けているメイン、サブ、肩。押すと、その場所に付けるものの一覧になる
  places(V, S) {
    const K = save.kit, w = gunsOf(V, K), A = armsOf(S, V, K), M = MODS[V], T = TRIG0[V], at = [0, 1, 2].flatMap((g) => T.map((q, i) => (q === g ? i : -1)).filter((i) => i >= 0)); if (podsOf(V)) at.push(-1); $('hTop').style.setProperty('--n', at.length > 4 ? Math.ceil(at.length / 2) : at.length); $('hTop').classList.toggle('many', at.length > 4);
    for (const i of at) {
      const k = i < 0 ? 's' : 'm' + (i + 1), P = i < 0 ? M.s[K.s] : WPN[A[i]], n = i < 0 ? '肩' + (podsOf(V) > 1 ? ` ×${podsOf(V)}` : '') : this.spot(V, i), b = el('button', 'w-slot' + (this.tab === k ? ' sel' : '')); b.setAttribute('aria-pressed', this.tab === k); b.setAttribute('aria-label', `${n}：${P.name || P.n}`); b.append(el('span', 'w-at', n)); if (M) b.append(i >= 0 ? this.art(V, w[i], 104, 42) : this.pic(V, 's', K.s, 104, 42)); b.append(el('b', '', P.s)); b.addEventListener('click', () => { audio.sfx('ui'); this.openTab(k); }); $('hTop').append(b);
    }
  },
  // 並べる順：その機体の物、新しい共通アタッチメント、前からのカタログ
  order(n, at, all = n) { const L = Array.from({ length: all }, (_, i) => i); return n > at ? [...L.slice(0, 5), ...L.slice(n), ...L.slice(at, n), ...L.slice(5, at)] : L; },
  partSep(L, i, at, t) { if (i === at) { this.sep(L, `どの機体にも付く共通の${t}`); L.lastChild.append(newTag()); } else if (i === 5) this.sep(L, `カタログの${t}。どの機体にも付く`); },
  // 1か所に付ける武器を選ぶ。ほかの場所に付いているものを選ぶと、2つが入れ替わる
  guns(L, V, S, at) {
    const K = save.kit, w = gunsOf(V, K), M = MODS[V], put = (i) => { const n = [...w], j = n.indexOf(i); if (j >= 0) { if (!okAt(V, j, n[at])) { audio.sfx('no'); return; } n[j] = n[at]; } n[at] = i; shop.edit((q) => { q.w = n.every((y, x) => y === GUN0[V][x]) ? null : n; }); this.look = armsOf(S, V, save.kit)[at]; audio.sfx('reload'); this.refitH(); };
    for (const i of (M ? this.order(CATN.w, 18, kitN(V, 'w')) : [0, 1, 2, 3, 4])) { if (M) this.partSep(L, i, 18, '武器'); if (!okAt(V, at, i)) continue; const W = WPN[M ? wId(V, i) : (ARMS[V] || ARMS[S])[i]], j = w.indexOf(i), b = this.opt(L, j === at, W.name, W.note, () => put(i), j >= 0 && j !== at ? el('em', 'w-in', this.spot(V, j)) : this.tagOf(V, 'w', i), M ? this.art(V, i, 90, 50) : null); if (W.no) b.querySelector('b').append(el('i', 'h-type', W.no)); if (W.both) b.querySelector('b').append(el('i', 'h-type', '両手')); }
    if (K.w) { const R = el('div', 'h-acts'); R.append(this.act('もとの武器に戻す', () => { shop.edit((q) => { q.w = null; }); this.look = armsOf(S, V, save.kit)[at]; audio.sfx('reload'); this.refitH(); })); L.append(R); }
  },
  // ── ドローン：まず基地を買って肩に付け、次に飛ばす機を買う ──
  dockOpt(L, V, i) { const q = MODS[V].s[i], b = this.opt(L, save.kit.s === i, q.n, q.t, () => { shop.edit((K) => { K.s = i; }); audio.sfx('reload'); this.refitH(); }, this.tagOf(V, 's', i), this.pic(V, 's', i, 90, 50)); if (q.no) b.querySelector('b').append(el('i', 'h-type', q.no)); return b; },
  lordDock(L, V) { this.sep(L, '管理者だけの基地'); L.lastChild.append(newTag()); this.dockOpt(L, V, hiveAt(V)); },
  h_db(L, V) {
    const K = save.kit, on = isDock(V, K.s), e = droneOf(V, K); if (admin.on && podsOf(V)) this.lordDock(L, V); L.append(el('p', 'v-how', isHive(V, K.s) ? '肩に「M01」を付けている。次に、4つの部屋へ入れるドローンを選ぶ。' : on ? `肩に「${MODS[V].s[K.s].n}」を付けている。${e ? `飛ばすのは「${DRN[e].n}」。戦闘中に肩のボタンで出せる。` : '次に、飛ばすドローンを買う。'}` : '基地を買って肩に付け、次に飛ばすドローンを買う。'));
    const S = MODS[V].s.map((_, i) => i).filter((i) => isDock(V, i)), own = S.filter((i) => ownAt('s', i)), old = S.filter((i) => i >= 5 && i < DK0); if (own.length) { this.sep(L, 'この機体だけの基地'); for (const i of own) this.dockOpt(L, V, i); } this.sep(L, 'どの機体にも付く基地'); L.lastChild.append(newTag()); for (const i of S.filter((i) => i >= DK0 && i < CATN.s)) this.dockOpt(L, V, i); if (old.length) { this.sep(L, '前からある基地。どの機体にも付く'); for (const i of old) this.dockOpt(L, V, i); }
  },
  // M01 の4つの部屋。部屋を選んでから、入れるドローンを選ぶ
  bays(L, V) {
    const Q = hiveQ(save.kit), B = el('div', 'h-bays'); this.bay = this.bay || 0; L.append(el('p', 'v-how', '部屋を選び、下からドローンを1種ずつ入れる。'));
    Q.forEach((e, i) => { const b = el('button', 'w-slot' + (this.bay === i ? ' sel' : '')); b.setAttribute('aria-pressed', this.bay === i); b.setAttribute('aria-label', `部屋${i + 1}：${DRN[e].n}`); b.append(el('span', 'w-at', `部屋${i + 1}`), this.pic(V, 'e', e, 104, 42), el('b', '', DRN[e].n)); b.addEventListener('click', () => { audio.sfx('ui'); this.bay = i; this.refitH(); }); B.append(b); }); L.append(B);
  },
  h_e(L, V) {
    const hive = isHive(V, save.kit.s); if (hive) this.bays(L, V); const Q = hive ? hiveQ(save.kit) : null, K = save.kit, on = isDock(V, K.s), now = hive ? Q[this.bay] : droneOf(V, K), def = droneDef(V), put = (i) => { if (hive) { const n = [...Q], j = n.indexOf(i); if (j >= 0) n[j] = n[this.bay]; n[this.bay] = i; shop.edit((q) => { q.q = n; }); audio.sfx('reload'); this.refitH(); $('hList').scrollTop = 0; return; } shop.edit((q) => { q.e = i; }); audio.sfx('reload'); this.refitH(); };
    if (podsOf(V) && !hive) { L.append(el('p', 'v-how', on ? `「${MODS[V].s[K.s].n}」から飛ばす機を選ぶ。` : 'まだ肩に基地がない。ドローンを飛ばすには、先に基地を買って付ける。')); }
    const row = (i, nw) => { const D = DRN[i], b = this.opt(L, now === i, D.n, D.t, () => { if (i < DR_ADM && !on && !hive) { audio.sfx('no'); pad.toast('先に基地を買って、肩に付ける'); this.openTab('db'); return; } put(!hive && (i === K.e || i === def && i < DR_ADM) ? 0 : i); }, hive && i !== now && Q.includes(i) ? el('em', 'w-in', `部屋${Q.indexOf(i) + 1}`) : this.tagOf(V, 'e', i), this.pic(V, 'e', i, 90, 50)); b.querySelector('b').append(el('i', 'h-type', D.no)); if (nw) b.querySelector('b').append(newTag()); if (i < DR_ADM && !on && !hive) b.classList.add('off'); };
    if (admin.on) { this.sep(L, hive ? `部屋${this.bay + 1}に入れる管理者のドローン` : '管理者だけのドローン。基地はいらず、いつも飛んでいる'); for (let i = DR_NEW; i < DRN.length; i++) row(i, 1); for (let i = DR_ADM; i < DR_NEW; i++) row(i); } if (podsOf(V)) { this.sep(L, hive ? 'ふつうのドローンも入れられる' : 'どの基地からでも飛ばせる'); for (let i = 1; i < DR_ADM; i++) row(i); }
  },
  hPart(L, V) { const g = this.tab; const n = CATN[g] - (g === 's' ? 16 : 0), at = n - 10, O = this.order(n, at, g === 's' ? n : kitN(V, g)), x = kitN(V, g) - CATN[g] - (g === 's' ? 1 : 0); if (g === 's' && admin.on) { this.lordDock(L, V); this.sep(L, 'この機体の装備'); } if (g === 's') O.splice(5, 0, ...Array.from({ length: x }, (_, i) => CATN.s + i), ...Array.from({ length: 16 }, (_, i) => DK0 + i)); O.forEach((i) => { const q = MODS[V][g][i]; if (g === 's' && i >= DK0 && i < CATN.s) { if (i === DK0) { this.sep(L, 'ドローンの基地。どの機体にも付く'); L.lastChild.append(newTag()); } } else this.partSep(L, i, at, '部品'); const b = this.opt(L, (save.kit[g] || 0) === i, q.n, q.t, () => { shop.edit((K) => { K[g] = i; }); audio.sfx('reload'); this.refitH(); }, this.tagOf(V, g, i), this.pic(V, g, i, 90, 50)); if (g === 's' && q.k === 'drone' && !droneOf(V, { ...save.kit, s: i })) b.querySelector('.h-t small').append('。飛ばすドローンは別に買う'); if (q.no) b.querySelector('b').append(el('i', 'h-type', q.no)); }); },
  h_up(L) { for (const k in UPS) { const l = save.up[k], cost = upCost(l), x = el('span', 'h-up'), p = el('span', 'pips'); for (let i = 0; i < 5; i++) p.append(el('i', i < l ? 'on' : '')); x.append(p, el('em', '', l >= 5 ? '最大' : cost.toLocaleString('ja-JP'))); const b = this.opt(L, false, UPS[k][0], UPS[k][1], () => { if (l >= 5 || save.money < cost) { audio.sfx('no'); return; } save.money -= cost; save.up[k]++; audio.sfx('ok'); save.store(); this.hangar(); }, x); b.classList.toggle('poor', l < 5 && save.money < cost); } },
  // ── 調整：どちらかを上げると、もう一方が下がる ──
  h_tune(L) {
    const t = save.tune, what = [(v) => `装甲 ${signed(v * 7)}　速さ ${signed(v * -6)}`, (v) => `射撃 ${signed(v * 6)}　格闘 ${signed(v * -10)}`, (v) => `量 ${signed(v * 12)}　戻る速さ ${signed(v * -13)}`];
    TUNES.forEach(([a, b, x, y], i) => { const v = t[i], r = el('div', 't-row'), h = el('p'), s = el('div', 't-seg'); h.append(el('b', '', a), el('small', '', v ? what[i](v) : 'もとのまま'), el('b', '', b)); for (let k = -2; k <= 2; k++) { const q = el('button', k === v ? 'sel' : ''); q.append(el('i')); q.setAttribute('aria-label', k ? `${k < 0 ? a : b}に${Math.abs(k)}。${k < 0 ? x : y}` : 'もとのまま'); q.addEventListener('click', () => { t[i] = k; audio.sfx('ui'); save.store(); this.hangar(); }); s.append(q); } r.append(h, s); L.append(r); });
    L.append(el('p', 'v-how', 'お金はかからない。機体ごとに覚えていて、対戦でも効く。'));
  },
  // ── 塗装 ──
  h_paint(L, V, S) {
    const own = lookTag(save.look), G = el('div', 'p-grid'); paintsOf(S, V).forEach((p, i) => { const locked = p.lock && !save.ach.includes(p.lock), b = el('button', 'p-chip' + (save.paint === i && !own ? ' sel' : '') + (locked ? ' locked' : '')); b.append(this.sw(p), el('b', '', p.name), ...(locked ? [el('small', '', '実績で入手')] : [])); b.addEventListener('click', () => { if (locked) { audio.sfx('no'); pad.toast('任務の画面の実績を達成すると使える'); return; } save.paint = i; save.look.c = {}; audio.sfx('reload'); this.refitH(); }); G.append(b); }); L.append(G);
    const R = el('div', 'h-acts'); R.append(this.act('おまかせで塗る', () => { this.dice(); audio.sfx('reload'); this.refitH(); })); L.append(R, el('p', 'v-how', own ? '今は、自分で決めた色になっている。上の色を選ぶと、そちらに塗り直す。' : '選んだ色をもとに、「部分の色」で細かく変えられる。'));
  },
  // 装甲の4色は、その機体で広く塗られている順に名前を付ける
  h_dye(L) {
    const P = this.pal(), T = el('div', 'c-grid'), A = game.show[0].model.area, O = [...'asbc'].sort((x, y) => A[y] - A[x]); if (!TINTS.some(([k]) => k === this.part)) this.part = 'a';
    TINTS.forEach(([q, n], i) => { const k = O[i] || q, b = el('button', 'c-chip' + (this.part === k ? ' sel' : '')), d = el('i', save.look.c[k] ? 'own' : ''); d.dataset.hue = k; d.style.setProperty('--c', P[k]); b.append(d, el('b', '', n)); b.addEventListener('click', () => { this.part = k; audio.sfx('ui'); this.hangar(); }); T.append(b); }); const r = el('button', 'c-chip'); r.append(el('b', '', 'おまかせ')); r.addEventListener('click', () => { this.dice(); audio.sfx('reload'); this.refitH(); }); T.append(r); L.append(T);
    const k = this.part; this.hues(L, 'gw'.includes(k) ? LIGHTS : HUES, P[k], (h) => { save.look.c[k] = h; }, () => { delete save.look.c[k]; audio.sfx('ui'); this.refitH(); });
  },
  // まとまって見える組み合わせを、くじ引きで作る
  dice() { const c = save.look.c, D = HUES.slice(0, 6), N = HUES.slice(6), dark = () => pick(['#2b2d31', '#101114', '#5c6066', '#1f2f5c']), l = pick(LIGHTS); if (Math.random() < 0.6) { c.a = pick(D); c.b = pick(N); c.s = pick(D.filter((h) => h !== c.a)); } else { c.a = pick(N); c.b = pick(D); c.s = dark(); } c.c = pick(N.filter((h) => h !== c.a && h !== c.b)); c.f = dark(); c.g = l; c.w = Math.random() < 0.7 ? l : pick(LIGHTS); },
  h_pat(L) {
    const l = save.look, P = this.pal(), m = game.show[0].model.main, C = l.pc || P[m === 'b' ? 'a' : 'b'], G = el('div', 'g-grid'); PATTERNS.forEach((n, i) => { const b = el('button', 'g-chip' + (l.p === i ? ' sel' : '')); b.append(makeCanvas(96, 56, (g) => patIcon(g, i, P[m], C)), el('b', '', n)); const no = !alka.has('p' + i); if (no) b.append(alka.tag('p' + i)); b.addEventListener('click', () => { if (no) { this.alkaAt('p' + i); return; } l.p = i; audio.sfx('reload'); this.refitH(); }); G.append(b); }); L.append(G); if (!l.p) return;
    this.sep(L, '模様の色'); this.hues(L, HUES, C, (h) => { l.pc = h; }, () => { l.pc = ''; audio.sfx('ui'); this.refitH(); }); if (l.p < 5 || l.p > 6) { this.sep(L, '模様の大きさ'); this.seg(L, [[0, '細かい'], [1, 'ふつう'], [2, '大きい']], l.ps, (v) => { l.ps = v; this.refitH(); }); }
  },
  h_fin(L) { FINISH.forEach(([n, t], i) => this.opt(L, save.look.f === i, n, t, () => { if (!alka.has('f' + i)) { this.alkaAt('f' + i); return; } save.look.f = i; audio.sfx('reload'); this.refitH(); }, alka.has('f' + i) ? null : alka.tag('f' + i))); },
  // ── 印と番号 ──
  h_mark(L) {
    const m = save.mark, G = el('div', 'm-grid'), put = (o) => { Object.assign(m, o); audio.sfx('reload'); this.refitH(); }, cell = (i, name, ic) => { const b = el('button', 'm-chip' + (m.i === i ? ' sel' : '')); b.setAttribute('aria-label', name); b.append(ic); if (i && i !== OWN && !alka.has('k' + i)) b.classList.add('lock'); b.addEventListener('click', () => (i === OWN && !m.d ? this.openTab('draw') : i && i !== OWN && !alka.has('k' + i) ? this.alkaAt('k' + i) : put({ i }))); G.append(b); }; cell(0, '印なし', el('b', '', 'なし'));
    MARKS.forEach((n, i) => cell(i + 1, n, markIcon({ ...MARK0, i: i + 1, c: m.i === i + 1 ? '#1b1c1e' : '#ebe6d9' }, 64, false))); cell(OWN, '自分で描いた印', m.d ? markIcon({ ...MARK0, i: OWN, d: m.d, c: m.i === OWN ? '#1b1c1e' : '#ebe6d9' }, 64, false) : el('b', '', '描く')); L.append(G);
    const R = el('label', 'h-line', '番号'), s = el('select'); for (let n = -1; n < 100; n++) { const o = el('option', '', n < 0 ? 'なし' : String(n)); o.value = n; s.append(o); } s.value = m.n; s.addEventListener('change', () => { m.n = +s.value; this.refitH(true); }); R.append(s); L.append(R);
    this.sep(L, '印の後ろの形'); this.seg(L, BACKS.map((n, i) => [i, n]), m.k, (k) => put({ k })).classList.add('small'); if (m.k) this.seg(L, [['c', '印の色'], ['kc', '後ろの色']], this.mcol, (k) => { this.mcol = k; this.hangar(); }); else { this.mcol = 'c'; this.sep(L, '印と番号の色'); }
    this.hues(L, HUES, m[this.mcol], (h) => { m[this.mcol] = h; }); this.sep(L, '付ける所'); this.seg(L, [[0, '肩と背中と胸'], [1, '肩だけ'], [2, '背中だけ']], m.at, (at) => put({ at }));
  },
  // ── 自分で描く：12×12 のます目を指やマウスで塗る ──
  h_draw(L) {
    const m = save.mark, D = m.d ? dots(m.d) : Array(DOT * DOT).fill(0), W = el('div', 'd-wrap'), B = el('button', 'dots'), C = makeCanvas(DOT * 24, DOT * 24, () => {}), g = C.getContext('2d'); B.setAttribute('aria-label', '印を描くます目'); B.append(C); this.dotD = D;
    const paint = () => { g.fillStyle = '#26272a'; g.fillRect(0, 0, C.width, C.height); D.forEach((v, i) => { const x = i % DOT, y = Math.floor(i / DOT); g.fillStyle = v ? m.c : (x + y) % 2 ? '#303236' : '#393b40'; g.fillRect(x * 24 + 1, y * 24 + 1, 22, 22); }); g.fillStyle = 'rgba(232,145,58,.5)'; g.fillRect(C.width / 2 - 1, 0, 2, C.height); g.fillRect(0, C.height / 2 - 1, C.width, 2); if (input.padOn) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect((this.cur2 % DOT) * 24 + 2, Math.floor(this.cur2 / DOT) * 24 + 2, 20, 20); } };
    const put = (i, v) => { const x = i % DOT, y = i - x; D[i] = v; if (this.sym) D[y + DOT - 1 - x] = v; }, done = () => { const s = undots(D); m.d = /[1-9a-f]/.test(s) ? s : ''; m.i = m.d ? OWN : 0; this.refitH(true); }; let on = -1, last = -1;
    const at = (e) => { const r = C.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * DOT), y = Math.floor(((e.clientY - r.top) / r.height) * DOT); return x < 0 || y < 0 || x >= DOT || y >= DOT ? -1 : y * DOT + x; };
    B.addEventListener('pointerdown', (e) => { const i = at(e); if (i < 0) return; e.preventDefault(); B.setPointerCapture(e.pointerId); on = D[i] ? 0 : 1; last = i; put(i, on); paint(); }); B.addEventListener('pointermove', (e) => { if (on < 0) return; const i = at(e); if (i < 0 || i === last) return; const [x0, y0, x1, y1] = [last % DOT, Math.floor(last / DOT), i % DOT, Math.floor(i / DOT)], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 1; k <= n; k++) put(Math.round(y0 + ((y1 - y0) * k) / n) * DOT + Math.round(x0 + ((x1 - x0) * k) / n), on); last = i; paint(); }); for (const t of ['pointerup', 'pointercancel']) B.addEventListener(t, () => { if (on < 0) return; on = -1; done(); });
    // 勢いよく描いた直後のタップを、ブラウザが無視しないようにする
    B.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    // コントローラー：十字キーで動かし、Aで塗る
    B.move = (d) => { let x = this.cur2 % DOT, y = Math.floor(this.cur2 / DOT); if (d === 'left') x--; if (d === 'right') x++; if (d === 'up') y--; if (d === 'down') y++; if (x < 0 || y < 0 || x >= DOT || y >= DOT) return false; this.cur2 = y * DOT + x; paint(); return true; }; B.flip = () => { put(this.cur2, D[this.cur2] ? 0 : 1); audio.sfx('ui'); paint(); done(); };
    const A = el('div', 'd-acts'), s = this.act('左右対称', () => { this.sym = !this.sym; audio.sfx('ui'); this.hangar(); }); s.setAttribute('aria-pressed', this.sym); A.append(s, this.act('裏返す', () => { D.forEach((v, i) => { D[i] = v ? 0 : 1; }); audio.sfx('ui'); paint(); done(); }), this.act('全部消す', () => { D.fill(0); audio.sfx('ui'); paint(); done(); }));
    if (m.i && m.i !== OWN) A.append(this.act('印をもとに描く', () => { const q = makeCanvas(DOT * 4, DOT * 4, (h) => drawMark(h, { ...m, c: '#ffffff' }, DOT * 4, false)).getContext('2d').getImageData(0, 0, DOT * 4, DOT * 4).data; for (let i = 0; i < DOT * DOT; i++) { let a = 0; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) a += q[((Math.floor(i / DOT) * 4 + y) * DOT * 4 + (i % DOT) * 4 + x) * 4 + 3]; D[i] = a > 2040 ? 1 : 0; } audio.sfx('reload'); done(); this.hangar(); }));
    W.append(B, A); L.append(W); paint(); this.dotPaint = paint;
  },
  // ── 保存：機体、部品、塗装、調整をまとめて8つまで ──
  h_set(L) {
    save.sets.forEach((q, i) => {
      const r = el('div', 's-row'), now = { side: save.side, veh: save.veh, paint: save.paint, kit: { ...save.kit }, look: fixLook(save.look), tune: [...save.tune] }, keep = () => { if (shop.cart().length) { audio.sfx('no'); pad.toast('まだ買っていない物が付いている。買ってから保存する'); return; } save.sets[i] = now; this.armed = -1; audio.sfx('ok'); save.store(); this.hangar(); pad.toast(`${i + 1}番に保存した`); };
      if (!q) { this.opt(r, false, '空き', '今の機体をここに保存する', keep, null, String(i + 1)).classList.add('empty'); L.append(r); return; }
      const P = paintsOf(q.side, q.veh), p = P[q.paint] || P[0], t = q.tune.some(Boolean); this.opt(r, JSON.stringify(q) === JSON.stringify(now), vehName(q.side, q.veh), `${SIDE[q.side].short}　${lookTag(q.look) ? '自分の色' : p.name}${t ? '　調整あり' : ''}`, () => { if (!vehsOf(q.side).includes(q.veh)) { audio.sfx('no'); pad.toast('ソブリンは、管理者だけが乗れる'); return; } save.side = q.side; save.veh = q.veh; save.paint = q.paint; shop.edit((K) => { Object.assign(K, q.kit); }); save.looks[q.veh] = fixLook(q.look); save.tunes[q.veh] = [...q.tune]; document.body.dataset.side = q.side; this.look = ''; this.armed = -1; audio.sfx('reload'); this.refitH(); }, this.sw(dyed(p, q.look)), String(i + 1));
      const a = this.armed === i, b = el('button', 's-over' + (a ? ' sure' : ''), a ? 'もう一度で上書き' : '上書き'); b.addEventListener('click', () => { if (a) keep(); else { this.armed = i; audio.sfx('ui'); this.hangar(); } }); r.append(b); L.append(r);
    });
    L.append(el('p', 'v-how', '保存した組み合わせは、対戦の機体えらびにも出てくる。印は全部の機体で同じものを使う。'));
  },
});
// 模様の見本
function patIcon(g, t, a, b) {
  const W = 96, H = 56, r = seeded(5); g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b;
  if (t === 1) for (let i = 0; i < 11; i++) { g.beginPath(); g.ellipse(r(W), r(H), r(8, 19), r(5, 11), r(PI), 0, TAU); g.fill(); } if (t === 2) for (let y = 0; y < 7; y++) for (let x = 0; x < 12; x++) if (noise2(x * 0.45 + 3, y * 0.6) > 0.52) g.fillRect(x * 8, y * 8, 8, 8);
  if (t === 3) for (let y = 4; y < H; y += 19) g.fillRect(0, y, W, 8); if (t === 4) for (let x = -H; x < W; x += 28) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 14, H); g.lineTo(x + 14 + H, 0); g.lineTo(x + H, 0); g.fill(); }
  if (t === 5) g.fillRect(W / 2, 0, W / 2, H); if (t === 6) { const q = g.createLinearGradient(0, H, 0, 0); q.addColorStop(0.1, b); q.addColorStop(0.9, a); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  if (t === 7) { g.strokeStyle = b; g.lineWidth = 2.5; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { g.beginPath(); for (let i = 0; i < 7; i++) { const [u, v] = pol((i * TAU) / 6, 12, x * 21 + (y % 2) * 10.5, y * 18); g.lineTo(u, v); } g.stroke(); } }
  g.strokeStyle = b; g.lineWidth = 7; if (t === 8 || t === 12) for (let y = -14; y < H + 20; y += 20) { g.beginPath(); for (let x = -4; x <= W + 4; x += t === 8 ? 12 : 3) g.lineTo(x, y + (t === 8 ? ((x + 4) / 12) % 2 * 11 : Math.sin(x * 0.13) * 6)); g.stroke(); }
  if (t === 9) { g.lineWidth = 2.5; for (const [x, y, X, Y] of [[0, 12, 34, 30], [0, 44, 52, 20], [96, 10, 62, 40], [96, 46, 74, 26], [20, 56, 44, 42], [48, 0, 72, 12]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(X, y); g.lineTo(X, Y); g.stroke(); g.beginPath(); g.arc(X, Y, 4, 0, TAU); g.fill(); } }
  if (t === 10) for (let i = 0; i < 34; i++) { const x = r(W), y = r(H), q = r(0.7, 2.2); g.beginPath(); if (i % 6) g.arc(x, y, q, 0, TAU); else for (let k = 0; k < 8; k++) { const [u, v] = pol((k * TAU) / 8, k % 2 ? 1.6 : 6, x, y); g.lineTo(u, v); } g.fill(); }
  if (t === 11) { g.lineWidth = 2.5; for (let y = 0; y < 7; y++) for (let x = -1; x < 6; x++) { g.beginPath(); g.arc(x * 20 + (y % 2) * 10, y * 10 - 5, 10, 0, PI); g.stroke(); } }
}
