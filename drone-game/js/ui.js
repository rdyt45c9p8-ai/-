'use strict';
/* 画面: 格納庫・ショップ・作戦・結果・設定 */
{
  const $ = id => document.getElementById(id), U = AK.ui = { view: 'hangar', tab: 'perf', filter: 'all', sel: 'M01', fails: {} }, yen = AK.yen, S = AK.save;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const snd = k => AK.audio.play(k), tap = (e, f) => e.addEventListener('click', ev => { AK.audio.start(); f(ev); });
  const own = id => S.d.own[id], spec = id => AK.byId[id];
  // ふだんは80機。持ち主がログインしているときだけ、管理者用の空母も並ぶ
  const roster = () => (AK.admin.on ? [...AK.EXTRA.filter(s => s.no), ...AK.LIST] : AK.LIST);
  const MAX = { hp: 0, spd: 0, turn: 0, atk: 0 }; for (const s of AK.LIST) for (const k in MAX) MAX[k] = Math.max(MAX[k], s[k]);
  const STAR = '<svg viewBox="0 0 24 24" class="$"><path d="M12 3l2.7 6 6.3.7-4.7 4.3 1.3 6.3L12 17.2l-5.6 3.1L7.7 14 3 9.7 9.3 9z"/></svg>', stars = a => `<span class="stars" aria-label="星${a.reduce((x, y) => x + y, 0)}つ">${a.map(v => STAR.replace('$', v ? 'on' : '')).join('')}</span>`;
  const power = id => AK.power(spec(id), own(id) ? own(id).up : {});
  U.power = power;

  /* ---- 小さな機体の絵 ---- */
  const q = []; let qt = 0;
  const paint = (cv, id, o) => { const k = spec(id).ship ? 2.4 : 1, w = 300 * k, h = 200 * k; cv.width = w; cv.height = h; cv.getContext('2d').drawImage(AK.thumb(id, { w, h, ...o }), 0, 0); };
  const step = () => { qt = 0; const t = performance.now(); while (q.length && performance.now() - t < 9) { const [cv, id, o] = q.shift(); if (cv.isConnected) paint(cv, id, o); } if (q.length) qt = requestAnimationFrame(step); };
  const art = (cv, id, o = {}) => { q.push([cv, id, o]); if (!qt) qt = requestAnimationFrame(step); };
  const look = id => (own(id) ? { paint: own(id).paint } : { blueprint: true });

  /* ---- 共通 ---- */
  let shown = 0, cashT = 0;
  U.cash = (jump) => { const to = S.d.money; $('cash').parentNode.classList.toggle('big', to >= 1e7); cancelAnimationFrame(cashT); if (jump) { shown = to; $('cash').textContent = yen(to); return; } $('cash').parentNode.classList.toggle('big', to >= 1e7); const from = shown, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 500); shown = Math.round(from + (to - from) * (1 - (1 - k) ** 3)); $('cash').textContent = yen(shown); if (k < 1) cashT = requestAnimationFrame(f); }; cashT = requestAnimationFrame(f); };
  let tt = 0; U.toast = s => { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2200); };
  let back = null, openAt = 0;
  U.modal = (build, wide) => { const m = $('modal'), b = $('mbox'); b.className = 'paper' + (wide ? ' wide' : ''); b.replaceChildren(); build(b); if (m.hidden) { back = document.activeElement; openAt = performance.now(); } m.hidden = false; b.scrollTop = 0; const f = b.querySelector('[data-focus]') || b.querySelector('button'); f && f.focus({ preventScroll: true }); };
  U.close = () => { $('modal').hidden = true; const c = U.onclose; U.onclose = null; if (back && back.isConnected) back.focus({ preventScroll: true }); c && c(); };
  // 開いた瞬間の指の「離す」で、そのまま閉じたり押したりしないようにする
  $('modal').addEventListener('click', e => { if (performance.now() - openAt < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  $('modal').addEventListener('click', e => { if (performance.now() - openAt >= 350 && e.target === $('modal') && !U.lockModal) U.close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('modal').hidden && !U.lockModal) { e.preventDefault(); e.stopImmediatePropagation(); U.close(); } }, true);
  const btn = (html, cls, f) => { const b = el('button', 'btn ' + (cls || ''), html); tap(b, f); return b; };

  U.go = v => { U.view = v; for (const k of ['hangar', 'shop', 'sortie']) $(k).hidden = k !== v; for (const b of $('nav').children) b.toggleAttribute('aria-current', false), b.dataset.go === v && b.setAttribute('aria-current', 'page'); $('app').classList.toggle('flat', v !== 'hangar'); if (v === 'shop') shop(); if (v === 'sortie') sortie(); if (v === 'hangar') hangar(); };
  for (const b of $('nav').children) tap(b, () => { snd('tap'); if (b.dataset.go === 'hangar') U.sel = S.cur(); U.go(b.dataset.go); });

  /* ---- 格納庫 / 機体の詳細 ---- */
  const TABS = [['perf', '性能'], ['up', '強化'], ['paint', '塗装'], ['wing', '僚機']];
  function hangar() {
    const id = U.sel, s = spec(id), o = own(id), cur = id === S.cur();
    $('block').innerHTML = `<div><span>番号</span><b>${s.no}</b></div><div><span>${esc(AK.CLS[s.cls])} ${esc(s.role)}</span><b class="nm">${esc(s.name)}</b></div><div><span>型式</span><b>${s.id}</b></div>`;
    AK.stage.show(s, { owned: !!o, paint: o ? o.paint : 'base' }); $('dim').textContent = `約${s.size.toFixed(1)} STUDS`; $('pw').innerHTML = `戦力 <b>${power(id)}</b>`; $('stamp').className = '';
    const tabs = $('tabs'); tabs.replaceChildren(); const L = o ? TABS : TABS.slice(0, 1); if (!L.some(t => t[0] === U.tab)) U.tab = 'perf'; tabs.hidden = !o;
    for (const [k, n] of L) { const b = el('button', '', n); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === U.tab); tap(b, () => { U.tab = k; snd('tap'); hangar(); }); tabs.append(b); }
    const B = $('body'); B.replaceChildren(); ({ perf, up, paint: paintTab, wing })[U.tab](B, s, o); act(s, o, cur); requestAnimationFrame(U.layout);
  }
  U.hangar = hangar;
  function perf(B, s, o) {
    const a = AK.statsOf(s, o ? o.up : {}), c = spec(S.cur()), cs = AK.statsOf(c, own(S.cur()).up), cmp = s.id !== S.cur(), f = { hp: v => Math.round(v), atk: v => Math.round(v * 10), spd: v => Math.round(v * 9), turn: v => Math.round(v * 80) };
    for (const [k, n] of [['hp', '耐久'], ['atk', '攻撃'], ['spd', '速さ'], ['turn', '旋回']]) { const m = MAX[k] * (k === 'hp' || k === 'atk' ? 1.1 : 1.05), w = v => Math.min(100, Math.pow(v / m, k === 'hp' || k === 'atk' ? .6 : 1) * 100), d = f[k](a[k]) - f[k](cs[k]); B.append(el('div', 'stat', `<span>${n}</span><i><em style="width:${w(a[k])}%"></em>${cmp ? `<u style="left:${w(cs[k])}%"></u>` : ''}</i><b>${f[k](a[k])}${cmp && d ? ` <small class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d}</small>` : ''}</b>`)); }
    const P = AK.PRI[s.pri], C = AK.SEC[s.sec], X = AK.SPC[s.spc]; B.append(el('div', 'arms', `<div><span>主武装</span><strong>${P.name}${s.tur ? `<small>自動砲塔 ${s.tur}基つき</small>` : ''}</strong></div><div><span>副武装</span><strong>${C.name}${s.sec === 'emp' ? '' : s.sec === 'jet' ? ' 12機' : ` ${s.secN}発`}<small>${C.note}</small></strong></div><div><span>必殺</span><strong>${X.name}<small>${X.note}</small></strong></div>`)); B.append(el('p', 'desc', esc(s.desc))); if (cmp) B.append(el('p', 'note', `赤い線は今の乗機 ${c.id} の性能`));
  }
  function up(B, s, o) {
    for (const k of Object.keys(AK.UPG)) { const lv = o.up[k] || 0, c = AK.upCost(s, lv), full = lv >= AK.UPMAX, r = el('div', 'upg', `<div><p>${AK.UPG[k].name}<small>Lv ${lv}</small></p><div class="pips">${Array.from({ length: AK.UPMAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>`); const b = btn(full ? '最大' : yen(c), '', () => { if (S.d.money < c) return snd('no'); S.d.money -= c; o.up[k] = lv + 1; S.put(); snd('up'); U.cash(); hangar(); U.toast(`${AK.UPG[k].name}を Lv ${lv + 1} に強化`); }); b.style.fontFamily = full ? '' : 'var(--num)'; b.setAttribute('aria-label', `${AK.UPG[k].name}を強化 ${full ? '最大' : yen(c)}`); b.disabled = full || S.d.money < c; r.append(b); B.append(r); }
  }
  function paintTab(B, s, o) { const g = el('div', 'sw'); for (const p of AK.PAINTS) { const b = el('button', '', `<i style="background:${p.c ? p.c.main : '#8b959c'}"></i>${esc(p.name)}`); b.setAttribute('aria-pressed', p.id === o.paint); tap(b, () => { o.paint = p.id; S.put(); snd('tap'); hangar(); }); g.append(b); } B.append(g, el('p', 'note', '塗装は何度でも無料')); }
  function wing(B) {
    const g = el('div', 'wing'), n = Object.keys(S.d.own).length; S.d.wing.forEach((w, i) => { const b = el('button', 'slot' + (w ? ' fill' : ''), w ? `<canvas></canvas><b>${w}</b><span>${esc(spec(w).name)}</span>` : `<span>僚機${i + 1}<br>${n > 1 ? 'えらぶ' : 'なし'}</span>`); if (w) art(b.querySelector('canvas'), w, look(w)); tap(b, () => { snd('tap'); pickWing(i); }); g.append(b); }); B.append(g, el('p', 'note', n > 1 ? 'いっしょに飛んで戦う味方。自分の機体から2機まで連れていける。' : '2機目を買うと、乗っていない機体を連れて出撃できる。'));
  }
  function pickWing(i) { const L = Object.keys(S.d.own).filter(id => id !== S.cur() && !spec(id).adm && S.d.wing[1 - i] !== id).sort((a, b) => power(b) - power(a)); if (!L.length) return U.toast('連れていける機体がまだない'); U.modal(b => { b.append(el('h2', '', `僚機${i + 1}をえらぶ`)); const c = el('div', 'cards'); c.style.cssText = 'margin:12px 0;border:1.5px solid var(--line);max-height:50vh'; for (const id of L) { const k = el('button', 'card', `<div class="no"><b>${id}</b><span>戦力 ${power(id)}</span></div><canvas></canvas><p>${esc(spec(id).name)}</p>`); art(k.querySelector('canvas'), id, look(id)); tap(k, () => { S.d.wing[i] = id; S.put(); snd('up'); U.close(); hangar(); }); c.append(k); } b.append(c); const r = el('div', 'two'); if (S.d.wing[i]) r.append(btn('はずす', '', () => { S.d.wing[i] = null; S.put(); U.close(); hangar(); })); r.append(btn('やめる', '', U.close)); b.append(r); }); }
  function act(s, o, cur) {
    const A = $('act'); A.replaceChildren();
    if (!o && s.adm) { A.append(btn('空母をもらう', 'primary', () => buy(s, true))); return; }
    if (!o) { const lack = s.price - S.d.money; if (lack > 0) { A.append(el('div', 'got', `<div><p>あと <b style="color:var(--gold);font-size:18px">${yen(lack)}</b></p><div class="sv"><i style="width:${S.d.money / s.price * 100}%"></i></div></div><b style="font-size:20px">${yen(s.price)}</b>`)); A.firstChild.style.cssText = 'margin:0'; A.append(btn('作戦でかせぐ', '', () => { snd('tap'); U.go('sortie'); })); } else { const b = btn(`買う <b>${yen(s.price)}</b>`, 'primary', () => buy(s)); A.append(b); } if (AK.admin.on) A.append(btn('管理者: 無料でもらう', 'adm', () => buy(s, true))); return; }
    if (!cur) A.append(btn('この機体に乗りかえる', 'primary', () => { ride(s.id); })); else A.append(btn('出撃する作戦をえらぶ', 'primary', () => { snd('tap'); U.go('sortie'); }));
  }
  function ride(id) { const old = S.cur(); if (!spec(old).adm) S.d.home = old; S.d.cur = id; S.d.wing = S.d.wing.map(w => (w === id ? null : w)); if (!S.d.wing[0] && !S.d.wing[1] && old !== id && !spec(old).adm) S.d.wing[0] = old; S.put(); snd('up'); U.toast(`${id} に乗りかえた`); hangar(); }
  function buy(s, free) {
    if (own(s.id) || (!free && S.d.money < s.price)) return snd('no'); if (free) { if (!AK.admin.give(s.id)) return snd('no'); } else { S.d.money -= s.price; S.d.own[s.id] = { up: {}, paint: 'base' }; S.put(); } U.cash(); snd('buy'); const A = $('act'); A.replaceChildren(btn('塗装中', '', () => {})); A.firstChild.disabled = true; U.busy = true;
    AK.stage.reveal(() => { U.busy = false; if (U.view !== 'hangar' || U.sel !== s.id) return; hangar(); const st = $('stamp'); st.className = 'on'; snd('open'); setTimeout(() => { st.className = 'off'; }, 1700); });
  }
  const shift = d => { if (U.busy) return; const ids = roster().map(s => s.id), L = own(U.sel) && U.from !== 'shop' ? ids.filter(own) : ids, i = L.indexOf(U.sel); U.sel = L[(i + d + L.length) % L.length]; snd('tap'); hangar(); };
  tap($('prev'), () => shift(-1)); tap($('next'), () => shift(1));
  U.layout = () => { if (U.view !== 'hangar' || $('menu').hidden) return; const a = $('app').getBoundingClientRect(), r = $('stage').getBoundingClientRect(); AK.stage.label = $('dim'); AK.stage.setRect(r.left - a.left, r.top - a.top, r.width, r.height); $('dim').style.display = ''; $('prev').hidden = $('next').hidden = roster().filter(s => own(s.id)).length < 2 && !!own(U.sel) && U.from !== 'shop'; };
  { const st = $('stage'); let p = null; st.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; p = [e.clientX, e.clientY]; st.setPointerCapture(e.pointerId); }); st.addEventListener('pointermove', e => { if (!p) return; AK.stage.spinBy(e.clientX - p[0], e.clientY - p[1]); p = [e.clientX, e.clientY]; }); for (const k of ['pointerup', 'pointercancel']) st.addEventListener(k, () => { p = null; }); }

  /* ---- ショップ ---- */
  const F = [['all', 'すべて', () => 1], ['buy', '買える', s => !s.adm && !own(s.id) && s.price <= S.d.money], ['M', '中型機', s => s.cls === 'M'], ['D', '戦闘機', s => s.cls === 'D'], ['H', '重戦略機', s => s.cls === 'H'], ['L', '大型機', s => s.cls === 'L'], ['own', '持っている', s => own(s.id)]];
  let io = null;
  function shop() {
    const c = $('chips'); c.replaceChildren(); for (const [k, n] of F) { const b = el('button', '', n); b.setAttribute('aria-pressed', k === U.filter); tap(b, () => { U.filter = k; snd('tap'); shop(); $('cards').scrollTop = 0; }); c.append(b); }
    const L = roster().filter(F.find(f => f[0] === U.filter)[2]), G = $('cards'), top = G.scrollTop; $('count').innerHTML = `持っている機体 <b>${S.count(S.d)}</b> / 80`; G.replaceChildren(); if (io) io.disconnect(); io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); art(e.target, e.target.dataset.id, look(e.target.dataset.id)); } }, { root: G, rootMargin: '240px' });
    if (!L.length) { const p = el('p', '', U.filter === 'buy' ? '今のお金で買える機体はない。作戦でかせごう。' : 'まだない'); p.style.cssText = 'grid-column:1/-1;padding:28px 18px;background:var(--paper)'; G.append(p); }
    for (const s of L) { const o = own(s.id), can = !o && S.d.money >= s.price, k = el('button', 'card' + (s.adm ? ' admc' : ''), `<div class="no"><b>${s.no}</b><span>${s.id}</span></div><canvas data-id="${s.id}"></canvas><p>${esc(s.name)}</p><div class="pr ${o ? 'own' : can ? 'can' : ''}">${o ? (s.id === S.cur() ? '乗機' : '配備済') : s.adm ? '管理者用' : yen(s.price)}</div>${o || s.adm ? '' : `<div class="sv"><i style="width:${Math.min(100, S.d.money / s.price * 100)}%"></i></div>`}`); tap(k, () => { snd('tap'); U.sel = s.id; U.from = 'shop'; U.tab = 'perf'; U.go('hangar'); }); G.append(k); io.observe(k.querySelector('canvas')); }
    G.scrollTop = top;
  }

  /* ---- 作戦 ---- */
  const open = n => n === 1 || AK.adm('open') || !!S.d.clear[n - 1], last = () => { let n = 1; while (n < 20 && S.d.clear[n]) n++; return n; };
  U.last = last;
  function sortie() {
    const G = $('list'); G.replaceChildren(); const now = last();
    for (const m of AK.MISSIONS) { const c = S.d.clear[m.no], ok = open(m.no), r = el('button', 'row' + (m.no === now && !c ? ' now' : ''), `<b>${m.no}</b><div><strong>${ok ? esc(m.name) : '作戦' + (m.no - 1) + 'を成功させると開く'}</strong>${ok ? `<small><span class="tag">${m.kind}</span>${AK.MAPS[m.map].name}</small>` : ''}</div><div class="rt">${ok ? stars(c ? c.st : [0, 0, 0]) + `<br>戦力 ${m.rec}` : ''}</div>`); r.disabled = !ok; tap(r, () => { snd('tap'); brief(m); }); G.append(r); }
    const e = AK.ENDLESS, ok = !!S.d.clear[3] || AK.adm('open'), r = el('button', 'row', `<b>∞</b><div><strong>${ok ? e.name : '作戦3を成功させると開く'}</strong>${ok ? `<small><span class="tag">${e.kind}</span>最高 第${S.d.best}波</small>` : ''}</div><div class="rt"></div>`); r.disabled = !ok; r.style.gridColumn = '1/-1'; tap(r, () => { snd('tap'); brief(e); }); if (ok) G.prepend(r); else G.append(r);
    const t = el('button', 'row rng', `<b>${BULL}</b><div><strong>練習場</strong><small>的あて 輪くぐり 模擬戦</small></div><div class="rt"></div>`); tap(t, () => { snd('tap'); U.range(); }); G.prepend(t);
    const n = G.querySelector('.now'); if (n) n.scrollIntoView({ block: 'center' });
  }
  function brief(m) {
    U.modal(b => {
      const me = power(S.cur()), w = S.d.wing.filter(Boolean), c = S.d.clear[m.no], st = c ? c.st : [0, 0, 0], f = Math.min(3, U.fails[m.no] || 0); b.append(el('h2', '', `${m.no ? `<b>${m.no}</b>` : ''}${esc(m.name)}`), el('p', 'brief', esc(m.brief))); const sp = el('div', 'split'), A = el('div'), B = el('div'); sp.append(A, B); b.append(sp);
      if (m.no) { const ids = [...new Set([...(m.boss ? [m.boss.id] : []), ...m.waves.flat().map(x => x[0])])], fo = el('div', 'foes'); for (const id of ids) { const g = el('figure', '', `<canvas></canvas>${id}`); art(g.firstChild, id, { side: m.boss && id === m.boss.id ? 'boss' : id[0] === 'G' ? 'ground' : 'enemy' }); fo.append(g); } A.append(el('p', 'lab', '出てくる敵'), fo); }
      const d = el('dl', 'kv'); d.innerHTML = (m.no ? `<dt>推奨戦力</dt><dd><b>${m.rec}</b></dd><dt>自分の戦力</dt><dd><b class="${me >= m.rec * .92 ? 'up' : 'dn'}">${me}</b></dd><dt>クリア報酬</dt><dd><b>${yen(clearPay(m))}</b></dd>` : `<dt>自分の戦力</dt><dd><b>${me}</b></dd><dt>最高記録</dt><dd>第<b>${S.d.best}</b>波</dd>`) + `<dt>乗機</dt><dd>${spec(S.cur()).adm ? '空母 ' : ''}${S.cur()}${w.length ? ' と僚機 ' + w.join(' ') : ''}</dd>` + (f ? `<dt>整備班の応援</dt><dd class="up">耐久 +${f * 15}%</dd>` : ''); A.append(d);
      if (m.no) { const g = el('ul', 'goal'); [['作戦を成功させる', 0], ['耐久を50%以上残す', 1], [`${m.t}秒以内に終わらせる`, 2]].forEach(([t, i]) => g.append(el('li', '', `<span class="stars">${STAR.replace('$', st[i] ? 'on' : '')}</span>${t}`))); B.append(g); }
      const r = el('div', 'two'); r.append(btn('もどる', '', U.close)); const go = btn('出撃', 'primary', () => { U.close(); AK.sortie(m); }); go.dataset.focus = 1; r.append(go); B.append(r);
    }, true);
  }
  U.brief = brief;

  /* ---- 練習場 ---- */
  const BULL = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle class="in" cx="12" cy="12" r="2.4"/></svg>', rg = { mode: 'tgt', map: 'isles', lv: 1, n: 1 };
  const choose = (name, list, k, redo) => { const g = el('div', 'seg'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name); for (const [v, t] of list) { const b = el('button', '', t); b.setAttribute('aria-pressed', rg[k] === v); tap(b, () => { snd('tap'); rg[k] = v; redo(); }); g.append(b); } return g; };
  U.range = () => U.modal(b => {
    const draw = () => {
      b.replaceChildren(el('h2', '', '練習場'), el('p', 'brief', '<span>撃墜されず、弾もすぐにもどる。</span><span>お金はふえない。</span>')); const sp = el('div', 'split'), A = el('div'), B = el('div'), R = AK.RMODE[rg.mode]; sp.append(A, B); b.append(sp);
      A.append(choose('練習の種類', Object.entries(AK.RMODE).map(([k, v]) => [k, v.name]), 'mode', draw), el('p', 'brief', R.text));
      if (rg.mode === 'tgt') { const fo = el('div', 'foes'); for (const id of ['T01', 'T02', 'T03']) { const g = el('figure', '', `<canvas></canvas>${AK.byId[id].name}`); art(g.firstChild, id, { side: 'range' }); fo.append(g); } A.append(fo); }
      if (rg.mode === 'duel') A.append(el('p', 'lab', '敵の強さ'), choose('敵の強さ', AK.RLV.map((v, i) => [i, v[0]]), 'lv', draw), el('p', 'lab', '敵の数'), choose('敵の数', [1, 3, 6].map(n => [n, n + '機']), 'n', draw));
      B.append(el('p', 'lab', '戦場'), choose('戦場', Object.entries(AK.MAPS).map(([k, v]) => [k, v.name]), 'map', draw)); B.lastChild.classList.add('maps');
      const d = el('dl', 'kv'), t = (S.d.rg || {})[rg.map]; d.innerHTML = `<dt>乗機</dt><dd>${S.cur()} ${esc(spec(S.cur()).name)}</dd>` + (rg.mode === 'ring' ? `<dt>この戦場の自己最高</dt><dd>${t ? `<b>${t.toFixed(1)}</b>秒` : 'まだない'}</dd>` : ''); B.append(d);
      const r = el('div', 'two'); r.append(btn('もどる', '', U.close)); const go = btn('練習をはじめる', 'primary', () => { U.close(); AK.sortie(AK.rangeMission({ ...rg })); }); go.dataset.focus = 1; r.append(go); B.append(r);
    }; draw();
  }, true);
  U.rangeEnd = (m, g, rec, best) => {
    const b = $('rbox'), R = AK.RMODE[g.mode]; b.className = 'paper'; b.replaceChildren(el('h2', '', g.done ? 'ゴール' : `${R.name}の結果`));
    const mm = Math.floor(g.took / 60), took = `${mm ? `<b>${mm}</b>分` : ''}<b>${Math.round(g.took % 60)}</b>秒`, L = g.mode === 'ring' ? [...(g.done ? [['タイム', `<b>${g.time.toFixed(1)}</b>秒`]] : []), ['くぐった輪', `<b>${g.rings}</b> / 12`], ['はずれ', `<b>${g.late}</b>回${g.late ? `(+${g.late * 3}秒)` : ''}`], ['この戦場の自己最高', best ? `<b>${best.toFixed(1)}</b>秒` : 'まだない']] : [[g.mode === 'tgt' ? '当てた的' : '撃破', `<b>${g.kills}</b>`], ['命中率', `<b>${g.rate}</b>`], ['最高の連続', `<b>${g.best}</b>`], ...(g.mode === 'duel' ? [['撃墜判定', `<b>${g.downs}</b>回`]] : []), ['練習した時間', took]];
    if (rec) b.append(el('p', 'brief up', '自己最高記録!')); const d = el('dl', 'kv'); d.innerHTML = L.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join(''); b.append(d);
    const c = el('div', 'col'); c.append(btn('もう一度', 'primary', () => { AK.toMenu('sortie', true); AK.sortie(m); }), btn('練習をえらぶ', '', () => { AK.toMenu('sortie'); U.range(); }), btn('練習場を出る', '', () => AK.toMenu('sortie'))); b.append(c); $('result').hidden = false; b.scrollTop = 0;
  };
  const clearPay = U.clearPay = m => Math.round(m.pay * (S.d.clear[m.no] ? .21 : .42) / 10) * 10;

  /* ---- 結果 ---- */
  U.result = (m, r, rows, total, st, isNew) => {
    const b = $('rbox'); b.className = 'paper wide'; b.replaceChildren(); b.append(el('h2', '', r.won ? '作戦成功' : m.endless ? `第${r.wave}波まで戦った` : esc(r.why || '作戦失敗'))); const sp = el('div', 'split'), A = el('div'), B = el('div'); sp.append(A, B); b.append(sp);
    A.append(el('p', 'brief', r.won ? `${m.no}「${esc(m.name)}」 ${Math.round(r.time)}秒 撃破${r.kills}` : m.endless ? `${isNew ? '自己最高記録! ' : ''}撃破${r.kills} ${Math.round(r.time)}秒` : r.money ? 'かせいだお金は持ち帰れた。機体を強化してもう一度。' : '機体を強化してもう一度いどもう。')); if (r.won) A.append(el('p', '', stars(st)));
    const s = el('div', 'sum'), ns = []; for (const [n, v, c] of [...rows, ['合計', total, 'tot']]) { const d = el('div', c || '', `<span>${n}</span><b>¥0</b>`); s.append(d); ns.push([d.lastChild, v]); } A.append(s); const t0 = performance.now(); let li = -1; const run = t => { let done = true; ns.forEach(([e, v], i) => { const k = AK.clamp((t - t0 - 250 - i * 260) / 420, 0, 1); if (k > 0 && i > li) { li = i; snd('coin'); } if (k < 1) done = false; e.textContent = yen(v * (1 - (1 - k) ** 3)); }); if (!done && !$('result').hidden) requestAnimationFrame(run); }; requestAnimationFrame(run);
    // つぎにねらう機体
    const pw = power(S.cur()), N = AK.LIST.filter(x => !own(x.id)), t = N.filter(x => x.price <= S.d.money && power(x.id) > pw).pop() || N.find(x => power(x.id) > pw * 1.05 && x.price > S.d.money) || N[0]; if (t) { const can = t.price <= S.d.money, g = el('button', 'got', `<canvas></canvas><div><p>${can ? '今すぐ買える' : 'つぎの機体まで あと <b>' + yen(t.price - S.d.money) + '</b>'}<strong>${t.id} ${esc(t.name)}</strong></p><div class="sv"><i style="width:${Math.min(100, S.d.money / t.price * 100)}%"></i></div></div>`); art(g.firstChild, t.id, { blueprint: true }); tap(g, () => { U.sel = t.id; U.from = 'shop'; U.tab = 'perf'; AK.toMenu('hangar'); }); B.append(g); }
    const c = el('div', 'col'); if (r.won && m.no && m.no < 20) { c.append(btn(`つぎの作戦 <b>${m.no + 1}</b>`, 'primary', () => { AK.toMenu('sortie'); brief(AK.MISSIONS[m.no]); })); } else c.append(btn(r.won ? 'もう一度' : 'もう一度いどむ', 'primary', () => { AK.toMenu('sortie', true); AK.sortie(m); })); const two = el('div', 'two'); two.style.cssText = 'margin:0;grid-template-columns:1fr 1fr'; two.append(btn('ショップ', '', () => AK.toMenu('shop')), btn('格納庫', '', () => { U.sel = S.cur(); AK.toMenu('hangar'); })); c.append(two); B.append(c); $('result').hidden = false; b.scrollTop = 0;
  };

  /* ---- 設定・一時停止 ---- */
  const row = (n, note, c) => { const r = el('div', 'set', `<div>${n}${note ? `<small>${note}</small>` : ''}</div>`); r.append(c); c.setAttribute('aria-label', n); return r; };
  const sw = (get, put) => { const b = el('button', 'tg'); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', !!get()); tap(b, () => { put(!get()); b.setAttribute('aria-checked', !!get()); snd('tap'); }); return b; };
  const tog = k => sw(() => S.d.set[k], v => { S.d.set[k] = v; S.put(); AK.applySet(); });
  const rng = (k, a, z, st) => { const i = el('input'); i.type = 'range'; i.min = a; i.max = z; i.step = st; i.value = S.d.set[k]; i.addEventListener('input', () => { S.d.set[k] = +i.value; AK.applySet(); }); i.addEventListener('change', () => { S.put(); snd('coin'); }); return i; };
  const settings = (b) => { b.append(row('自動射撃', '照準が合うと自動で撃つ', tog('auto')), row('照準アシスト', 'ねらいをゆるく助ける', tog('assist')), row('やさしい', '受けるダメージを減らす', tog('easy')), row('上下を反転', 'スティック下で機首を上げる', tog('invert')), row('操作の感度', '', rng('sens', .6, 1.6, .05)), row('効果音', '', rng('sfx', 0, 1, .05)), row('音楽', '', rng('mus', 0, 1, .05)), row('きれいな画質', '重いときは切る', tog('hi'))); };
  U.settings = () => U.modal(b => { b.append(el('h2', '', '設定')); if (AK.admin.on) { const a = btn('管理者メニュー', 'adm', U.admin); b.append(a); } settings(b); const c = el('div', 'col'); c.append(btn('セーブデータ', '', () => U.data()), btn('とじる', 'primary', U.close)); b.append(c); });
  /* 管理者メニュー: 持ち主にだけ出る */
  const ADM = [['god', '無敵', '自分と味方がダメージを受けない'], ['ammo', '弾切れなし', 'ミサイル・必殺・加速がすぐもどる'], ['one', '一撃', '敵もボスも1発で倒す']];
  const admRows = (b, open) => { for (const [k, n, t] of open ? [...ADM, ['open', '全作戦を開く', 'クリアしていない作戦にも出撃できる']] : ADM) b.append(row(n, t, sw(() => AK.adm(k), v => AK.admin.set(k, v)))); };
  const redraw = () => { U.cash(); if (!U.busy && !$('menu').hidden) U.go(U.view); };
  U.admin = () => { if (AK.admin.on) U.modal(b => {
    const A = AK.admin, done = (t, k) => { snd(k || 'up'); redraw(); U.toast(t); U.admin(); }, c = el('div', 'col'), g = el('div', 'three');
    b.append(el('h2', '', '管理者メニュー'), el('p', 'brief', 'このメニューは、ページの持ち主だけに出る。')); admRows(b, true);
    { const X = 'X01', on = S.cur() === X, k = el('button', 'carr', `<canvas></canvas><span><b>旗艦ギガキャリア</b>${on ? '今の乗機' : '空母に乗る'}</span>`); art(k.querySelector('canvas'), X, { paint: own(X) ? own(X).paint : 'base' }); tap(k, () => { A.carrier(); snd('open'); U.sel = X; U.from = ''; U.tab = 'perf'; U.close(); U.go('hangar'); U.toast('空母に乗った'); }); b.append(el('h3', '', '管理者用の空母'), k); }
    for (const n of [10, 100, 1000]) g.append(btn(`+${n}万`, '', () => { A.money(n * 1e4); done(`${yen(n * 1e4)} を足した`, 'coin'); })); b.append(el('h3', '', 'お金を足す'), g, el('h3', '', '機体'));
    const n = AK.LIST.length - S.count(S.d), full = Object.values(S.d.own).every(o => Object.keys(AK.UPG).every(k => (o.up[k] || 0) >= AK.UPMAX)), a = btn(n ? `残りの${n}機を全部もらう` : '80機そろっている', '', () => { A.all(); done('80機そろった', 'buy'); }), m = btn(full ? '強化は全部最大' : '持っている機体の強化を最大にする', '', () => { A.max(); done('強化を最大にした'); }); a.disabled = !n; m.disabled = full; c.append(a, m);
    const p = A.before(); if (p) c.append(btn('管理者を使う前のデータにもどす', '', () => U.modal(b => { b.append(el('h2', '', '管理者を使う前にもどす?'), el('div', '', sum(p)), el('p', 'brief', '管理者の効果も全部切れる。今のデータは「セーブデータ」の「1つ前のデータ」に残る。')); const c = el('div', 'col'); c.append(btn('もどす', 'primary', () => { AK.admin.undo(); U.sel = S.cur(); U.close(); AK.applySet(); redraw(); U.toast('管理者を使う前にもどした'); }), btn('やめる', '', U.admin)); b.append(c); })));
    c.append(btn('とじる', 'primary', U.close)); b.append(c);
  }); };
  AK.admin.onchange = () => { U.saved(); if (U.view && !$('menu').hidden && !U.busy) { if (spec(S.d.cur).adm && U.sel === S.d.home) U.sel = S.cur(); U.go(U.view); } };
  /* セーブデータ: クラウドに保存できているか */
  const SI = { cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 11 3.5 3.5 0 0 0 7 18z"/>', dev: '<rect x="7" y="3" width="10" height="18" rx="1.5"/><path d="M11 18h2"/>' };
  const when = t => { const d = new Date(t), n = new Date(), h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === n.toDateString() ? h : `${d.getMonth() + 1}月${d.getDate()}日 ${h}`; };
  const SV = {
    ok: ['保存ずみ', 'cloud', '<path d="M9.5 13.6l2 2 3.4-3.8"/>', () => (S.last ? `クラウドに保存ずみ(${when(S.last)})。ほかの端末でも、同じアカウントでこのページを開けば続きから遊べる。` : 'クラウドにつながっている。作戦や買い物をすると自動で保存する。')],
    save: ['保存中', 'cloud', '<path d="M12 16v-4.6M10 13.2l2-2 2 2"/>', () => 'クラウドに送っているところ。'],
    wait: ['確認中', 'cloud', '<path d="M9.2 14h.1M12 14h.1M14.8 14h.1"/>', () => 'クラウドに続きがあるか確かめているところ。'],
    retry: ['送信待ち', 'cloud', '<path d="M12 11.2v2.6M12 15.9v.1"/>', () => 'クラウドにつながらない。この端末には保存してあり、つながったら自動で送る。'],
    pick: ['選んで', 'cloud', '<path d="M12 11.2v2.6M12 15.9v.1"/>', () => 'この端末とクラウドのデータがちがう。どちらで続けるか選ぶ。'],
    deny: ['端末に保存', 'dev', '', () => 'この開き方ではクラウドに書きこめない。この端末には保存している。'],
    full: ['端末に保存', 'dev', '', () => 'クラウドの保存場所がいっぱい。この端末には保存している。'],
    local: ['端末に保存', 'dev', '', () => (window.claude ? 'この端末だけに保存している。Claudeにログインして開くと、クラウドにも保存する。' : 'この端末だけに保存している。Claudeのページで開くと、クラウドにも保存する。')]
  };
  const sv = () => { const v = SV[S.state] || SV.local; return S.disk || v[1] === 'cloud' ? v : ['保存できない', 'dev', '<path d="M4 4l16 16"/>', () => 'この開き方では保存できない。引きつぎコードをコピーしておくと、あとで続きから遊べる。']; };
  const svi = v => `<svg viewBox="0 0 24 24" aria-hidden="true">${SI[v[1]]}${v[2]}</svg>`;
  U.saved = () => { const v = sv(), c = $('cloud'); c.dataset.s = S.state; c.innerHTML = svi(v) + `<span>${v[0]}</span>`; c.setAttribute('aria-label', `セーブデータ: ${v[0]}`); for (const e of document.querySelectorAll('.cst')) { e.dataset.s = S.state; e.innerHTML = svi(v) + `<span>${e.dataset.long ? v[3]() : v[1] === 'cloud' ? 'クラウド ' + v[0] : 'この' + v[0]}</span>` + (AK.admin.on && !e.dataset.long ? '<b class="adt">管理者</b>' : ''); } };
  const sum = d => `<dl class="kv"><dt>機体</dt><dd>${S.count(d)} / 80${d.own.X01 && AK.admin.on ? ' と空母' : ''}</dd><dt>作戦</dt><dd>${Object.keys(d.clear).length} / 20</dd><dt>所持金</dt><dd>${yen(d.money)}</dd>${d.at ? `<dt>最後の保存</dt><dd>${when(d.at)}</dd>` : ''}</dl>`;
  U.data = () => U.modal(b => {
    b.append(el('h2', '', 'セーブデータ')); const p = el('p', 'cst long'); p.dataset.long = 1; b.append(p, el('div', '', sum(S.d))); U.saved(); const c = el('div', 'col');
    if (['ok', 'save', 'retry'].includes(S.state)) c.append(btn('今すぐ保存する', '', async () => { await S.flush(); U.toast(S.state === 'ok' ? 'クラウドに保存した' : S.state === 'save' ? '送っているところ' : 'まだ送れない。端末には保存してある'); }));
    c.append(btn('引きつぎコード', '', transfer)); if (S.backup()) c.append(btn('1つ前のデータに入れかえる', '', () => { const o = S.backup(); U.modal(b => { b.append(el('h2', '', 'このデータに入れかえる?'), el('div', '', sum(o)), el('p', 'brief', '今のデータは消えず、もう一度入れかえるともどせる。')); const c = el('div', 'col'); c.append(btn('入れかえる', 'primary', () => { S.swap(); U.sel = S.cur(); U.close(); U.cash(); AK.applySet(); U.go('hangar'); U.toast('データを入れかえた'); }), btn('やめる', '', U.data)); b.append(c); }); }));
    c.append(btn('とじる', 'primary', U.close)); b.append(c);
  });
  U.pick = (a, c) => { U.lockModal = true; U.modal(b => { b.append(el('h2', '', 'どちらのデータで続ける?'), el('p', 'brief', 'この端末とクラウドで、別々に進んだデータがある。選ばなかったほうは「セーブデータ」から入れかえられる。')); const two = el('div', 'two pick'); for (const [n, d, cloud] of [['この端末', a, false], ['クラウド', c, true]]) { const x = el('div', '', `<h3>${n}</h3>${sum(d)}`); x.append(btn(`${n}で続ける`, 'primary', () => { U.lockModal = false; U.close(); S.pick(cloud); })); two.append(x); } b.append(two); }); };
  tap($('cloud'), () => { snd('tap'); U.data(); });
  function transfer() { U.modal(b => { b.append(el('h2', '', '引きつぎコード'), el('p', 'brief', 'この文字をコピーしておくと、クラウドが使えない端末でも続きから遊べる。')); const t = el('textarea'); t.value = S.code(); t.setAttribute('aria-label', '引きつぎコード'); t.spellcheck = false; b.append(t); const c = el('div', 'col'); c.append(btn('コピーする', '', async () => { t.focus(); t.select(); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (x) { /* 手でコピー */ } } U.toast(ok ? 'コピーした' : '文字を長押しでコピーして'); }), btn('貼りつけたコードで始める', '', () => { if (S.fromCode(t.value)) { U.sel = S.cur(); U.close(); U.cash(); AK.applySet(); U.go('hangar'); U.toast('データを読みこんだ'); } else U.toast('コードが正しくない。全部コピーできているか確かめて'); })); let armed = false; const z = btn('最初からやり直す', '', () => { if (!armed) { armed = true; z.textContent = '本当に全部消す(もう一度押す)'; z.style.color = 'var(--red)'; return; } S.reset(); U.sel = 'M01'; U.fails = {}; U.close(); U.cash(true); U.go('hangar'); U.toast('最初の状態にもどした'); }); c.append(z, btn('とじる', 'primary', U.close)); b.append(c); }); }
  U.pause = (quit, resume, B) => { U.onclose = resume; U.modal(b => { b.append(el('h2', '', '一時停止')); const r = el('div', 'two'); r.append(btn(B && B.range ? '練習をやめる' : '作戦をやめる', '', () => { U.onclose = null; U.close(); quit(); })); const g = btn('つづける', 'primary', U.close); g.dataset.focus = 1; r.append(g); b.append(r); const w = el('div'); w.style.marginTop = '14px'; settings(w); if (AK.admin.on) { const a = el('div', 'admb'); a.append(el('h3', '', '管理者')); admRows(a); if (B && !B.m.endless && !B.range) { const w = btn('この作戦をクリアにする', '', () => { U.close(); B.win(); }); w.disabled = B.state !== 'play'; a.append(w); } b.append(a); } b.append(w); }); };
  tap($('gear'), () => { snd('tap'); U.settings(); });

  /* ---- 戦闘中の表示 ---- */
  const H = U.h = {}; for (const k of ['hpn', 'hpb', 'bsb', 'pm', 'pmn', 'pmb', 'obj', 'boss', 'bossn', 'bossb', 'fcash', 'feed', 'combo', 'say', 'hint', 'secn', 'secl']) H[k] = $(k);
  const B1 = { spc: document.querySelector('.b-spc'), sec: document.querySelector('.b-sec'), ev: document.querySelector('.b-evade'), bo: document.querySelector('.b-boost') }; let ht = 0, old = {};
  const set = (k, v, f) => { if (old[k] !== v) { old[k] = v; f(v); } };
  let fm = 0, fs = 0;
  U.fight = (B, m) => { old = {}; fm = fs = 0; H.fcash.textContent = '¥0'; H.feed.replaceChildren(); H.combo.className = ''; H.say.className = ''; H.hint.className = ''; H.boss.hidden = true; H.pm.hidden = !m.protect; H.fcash.hidden = !!m.range; if (m.protect) H.pmn.textContent = m.protect.name; H.obj.textContent = ''; H.secl.textContent = { msl: 'ミサイル', rkt: 'ロケット', bmb: '爆弾', swm: '子機', emp: 'EMP', vls: 'ミサイル', jet: '艦載機' }[B.o.spec.sec]; document.querySelector('.b-fire').hidden = S.d.set.auto; document.querySelector('.b-alt').hidden = !B.cap; $('fight').classList.toggle('cap', !!B.cap); const K = [['W A S D', '動かす'], ['Space', '撃つ'], ['E', H.secl.textContent], ['Q', '必殺'], ['C', '回避'], ['Shift', '加速'], ...(B.cap ? [['F', '帰艦']] : [])]; $('keys').innerHTML = K.map(k => `<div><b>${k[0]}</b>${k[1]}</div>`).join(''); };
  U.hooks = { boss(n) { H.boss.hidden = !n; if (n) H.bossn.textContent = n; }, say(t, k) { const e = H.say; e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'on ' + (k || ''); }, hint(t, ms = 2600) { H.hint.textContent = t; H.hint.className = 'on'; clearTimeout(ht); ht = setTimeout(() => { H.hint.className = ''; }, ms); }, money(n) { fm = n; }, feed(t, a, c) { const d = el('div', c || '', esc(t) + (a ? `<b>+${yen(a)}</b>` : '')); H.feed.prepend(d); while (H.feed.children.length > 4) H.feed.lastChild.remove(); setTimeout(() => d.remove(), 2600); }, combo(n) { H.combo.innerHTML = `<b>${n}</b> 連続撃破`; H.combo.className = 'on'; }, ready() { } };
  U.tick = (B) => {
    const P = B.P, hp = Math.max(0, P.hp / P.max), ring = (e, v) => e.style.setProperty('--k', v); set('hp', Math.ceil(P.hp), v => { H.hpn.textContent = v; H.hpb.style.transform = `scaleX(${hp})`; H.hpb.closest('.hp').classList.toggle('low', hp < .3); }); set('bo', Math.round(B.boost * 50) / 50, v => { H.bsb.style.transform = `scaleX(${v})`; }); if (fs < fm) { fs = Math.min(fm, fs + Math.max(1, (fm - fs) * .16)); set('fm', Math.round(fs), v => { H.fcash.textContent = yen(v); }); }
    set('sec', B.sec, v => { H.secn.textContent = v; B1.sec.classList.toggle('wait', v < 1); }); set('sk', B.sec >= B.secMax ? 1 : Math.round(B.secT / B.secCd * 40) / 40, v => ring(B1.sec, v)); set('lk', B.lock >= 1 && B.sec > 0, v => B1.sec.classList.toggle('lock', v)); const sp = B.spcOn > 0 ? B.spcOn / AK.SPC[B.o.spec.spc].t : B.spc; set('sp', Math.round(sp * 50) / 50, v => ring(B1.spc, v)); set('sf', B.spc >= 1 || B.spcOn > 0, v => { B1.spc.classList.toggle('full', v); B1.spc.classList.toggle('wait', !v); }); set('ev', Math.round((1 - AK.clamp(B.evCd / 2.4, 0, 1)) * 30) / 30, v => { ring(B1.ev, v); B1.ev.classList.toggle('wait', v < 1); }); set('cb', B.combo > 1, v => { if (!v) H.combo.className = ''; });
    if (B.cap) { const K = B.cap, D = B.deck; set('dk', K.on ? 'ミサイル' : K.wait > 0 ? `あと${Math.ceil(K.wait)}秒` : '艦載機', v => { H.secl.textContent = v; }); set('al', K.on ? (K.mode === 'home' ? 'やめる' : '帰艦') : D.left > 0 ? `${Math.ceil(D.left)}秒` : D.full ? '無人機' : D.J.some(j => j.wait || j.st === 'taxi' || j.st === 'cat') ? '発艦中' : '着艦中', v => { $('altl').textContent = v; }); set('ao', K.on, v => $('altp').setAttribute('d', v ? 'M12 3v8M8.5 7.5L12 11l3.5-3.5' : 'M12 11V3M8.5 6.5L12 3l3.5 3.5')); set('aw', K.on ? K.mode === 'up' || K.mode === 'down' : !D.full, v => document.querySelector('.b-alt').classList.toggle('wait', v)); }
    const n = B.E.length, m = B.m; set('ob', B.state === 'intro' ? '' : B.range ? B.range.label() : `${m.endless ? `第${B.wave + 1}波` : B.boss || B.bossDie ? 'ボス' : `第${Math.min(B.wave + 1, m.waves.length)}波 / ${m.waves.length}${m.boss ? '+ボス' : ''}`} 残り<b> ${n}</b>`, v => { H.obj.innerHTML = v; }); if (B.boss) set('bs', Math.round(B.boss.hp / B.boss.max * 200), v => { H.bossb.style.transform = `scaleX(${v / 200})`; }); if (B.prot) set('pr', Math.round(B.prot.hp / B.prot.max * 100), v => { H.pmb.style.transform = `scaleX(${Math.max(0, v / 100)})`; });
  };
}
