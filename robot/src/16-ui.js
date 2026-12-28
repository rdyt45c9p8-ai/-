// ───────── メニュー画面 ─────────
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const UPS = { armor: ['装甲', '耐久力が12%ずつ増える'], gen: ['動力炉', 'エネルギーの量が12%ずつ増える'], fire: ['火器', '射撃の威力が10%ずつ増える'], blade: ['格闘', '光の剣と体当たりの威力が12%ずつ増える'] };
const upCost = (l) => [600, 1200, 2200, 3600, 5500][l];
const ui = {
  cur: null, tab: 'veh', sel: 0, look: '',
  init() {
    for (const sd of ['republic', 'empire']) if (!vehsOf(sd).includes(save.vehs[sd])) save.vehs[sd] = sd === 'republic' ? 'u1' : 'u10';
    { const C = save.vs; C.side.forEach((sd, i) => { if (!SIDE[sd]) C.side[i] = sd = i ? 'empire' : 'republic'; if (!vehsOf(sd).includes(C.veh[i])) C.veh[i] = sd === 'republic' ? 'u1' : 'u10'; }); if (C.stage && !VS_STAGES.includes(C.stage)) C.stage = ''; if (![1, 2, 3].includes(C.need)) C.need = 2; if (![0, 60, 90].includes(C.time)) C.time = 90; if (!LEVEL[C.lv]) C.lv = 1; }
    document.addEventListener('click', (e) => { audio.start(); const b = e.target.closest('[data-go]'); if (b && !b.disabled) { audio.sfx('ui'); this.go(b.dataset.go); } });
    for (const b of document.querySelectorAll('[data-side-pick]')) b.addEventListener('click', () => { save.side = b.dataset.sidePick; save.store(); this.side(); });
    for (const b of document.querySelectorAll('[data-tab]')) b.addEventListener('click', () => { this.tab = b.dataset.tab; audio.sfx('ui'); this.show(this.tab === 'arm' ? armsOf(save.side, save.veh)[0] : ''); this.hangar(); });
    const O = save.opt; for (const n of ['bgm', 'se', 'sens']) { const i = $('o-' + n), v = $('v-' + n); i.value = O[n]; v.textContent = O[n]; i.addEventListener('input', () => { O[n] = +i.value; v.textContent = i.value; audio.volumes(); save.store(); if (n === 'se') audio.sfx('ui'); }); }
    for (const n of ['quality', 'level']) { const i = $('o-' + n); i.value = String(O[n]); i.addEventListener('change', () => { O[n] = n === 'level' ? +i.value : i.value; save.store(); if (n === 'quality') { gfx.level = { high: 3, mid: 2, low: 0 }[i.value] ?? (isTouch ? 2 : 3); gfx.apply(); } }); }
    for (const n of ['invertY', 'shake', 'rumble']) { const i = $('o-' + n); i.checked = O[n]; i.addEventListener('change', () => { O[n] = i.checked; save.store(); }); }
    $('btnPause').addEventListener('click', () => this.pause()); this.initVs();
  },
  screen(n) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === 's-' + n); this.cur = n; document.body.dataset.screen = n || 'play'; document.body.dataset.side = game.vs ? game.side : save.side; const s = n && $('s-' + n); if (s) { const f = s.querySelector('.scroll'); if (f) f.scrollTop = 0; } },
  go(n) {
    switch (n) {
      case 'title': net.leave(); this.fresh('title'); this.screen('title'); audio.play('title'); break;
      case 'sortie': this.fresh('side'); this.side(); this.screen('side'); audio.play('title'); break;
      case 'missions': this.fresh('side'); this.sel = Math.min(4, save.cleared[save.side]); this.missions(); this.screen('missions'); break;
      case 'hangar': this.back = this.cur === 'pause' ? this.back : this.cur; this.tab = 'veh'; this.look = ''; this.fresh('hangar'); this.hangar(); this.screen('hangar'); audio.play('hangar'); break;
      case 'hangar-back': this.go(this.back === 'missions' || this.back === 'result' ? 'missions' : 'title'); break;
      case 'versus': this.fresh('versus'); this.versus(); this.screen('versus'); audio.play('hangar'); break;
      case 'vs-start': if (save.vs.net) { if (net.on) net.ready(!net.ok); break; } this.launch(versus.mission(), 9); break;
      case 'help': case 'settings': this.over = this.cur; this.screen(n); break;
      case 'over-back': this.screen(this.over || 'title'); break;
      case 'launch': this.launch(this.sel < 5 ? MISSIONS[save.side][this.sel] : SURVIVAL, this.sel); break;
      case 'resume': this.resume(); break;
      case 'retry': if (game.mission.versus && save.vs.net) { this.go('versus'); net.ready(true); break; } this.launch(game.mission, game.idx); break;
      case 'next': this.sel = Math.min(4, game.idx + 1); this.go('missions'); this.sel = Math.min(4, game.idx + 1); this.missions(); break;
      case 'quit': input.free(); net.leave(); if (game.mission.versus) this.go('versus'); else if (game.mission.train) this.go('hangar'); else { this.go('missions'); audio.play('title'); } break;
      case 'try': this.launch(TRAIN, 0); break;
    }
  },
  fresh(v) { if (game.state !== 'menu') { game.menu(v); game.cut = true; } else if (game.view !== v && [v, game.view].some((q) => q === 'hangar' || q === 'versus')) { game.menu(v); game.cut = true; } game.view = v; },
  side() { document.body.dataset.side = save.side; for (const b of document.querySelectorAll('[data-side-pick]')) b.setAttribute('aria-pressed', b.dataset.sidePick === save.side); $('sideGo').textContent = SIDE[save.side].name + 'で戦う'; },
  missions() {
    const L = $('mList'), c = save.cleared[save.side], M = MISSIONS[save.side]; L.replaceChildren(); $('mSide').textContent = SIDE[save.side].name; const row = (i, name, sub, lock, best) => { const b = el('button', 'm-row' + (this.sel === i ? ' sel' : '')); b.disabled = lock; b.append(el('span', 'm-no', i < 5 ? String(i + 1) : '∞')); const w = el('span', 'm-name'); w.append(el('b', '', name), el('small', '', sub)); b.append(w); if (best) b.append(el('span', 'm-rank', best)); b.addEventListener('click', () => { this.sel = i; audio.sfx('ui'); this.missions(); }); L.append(b); };
    M.forEach((m, i) => row(i, m.name, i > c ? '前の作戦を終えると選べる' : ENV[m.stage].name, i > c, save.best[save.side + i])); row(5, SURVIVAL.name, save.survival ? `最高 ${save.survival} 波` : '戦場は毎回変わる', false);
    const m = this.sel < 5 ? M[this.sel] : SURVIVAL; $('mTitle').textContent = m.name; $('mPlace').textContent = this.sel < 5 ? ENV[m.stage].name : 'どこかの戦場'; $('mBrief').textContent = m.brief; $('mGoal').textContent = m.goal || 'できるだけ長く戦い続ける'; $('mLevel').textContent = LEVEL[save.opt.level].name;
  },
  show(id) { this.look = id; const r = game.show && game.show[0]; if (r) { r.sel = id; r.hold(id || armsOf(save.side, save.veh)[0]); } },
  // 設計図から切り出した絵
  pic(v, g, i, w, h, tall) { const B = BP[v], q = g === 'f' ? B.f : B[g][i], k = Math.min(w / q[2], h / q[3]), box = el('span', 'h-pic' + (tall ? ' tall' : '')), p = el('i', 'bp'); p.style.cssText = `width:${q[2] * k}px;height:${q[3] * k}px;background-size:${B.W * k}px ${B.H * k}px;background-position:${-q[0] * k}px ${-q[1] * k}px;background-image:url(${B.i})`; box.append(p); return box; },
  hangar() {
    const V = save.veh, S = save.side, M = MODS[V]; if (!M && 'oasb'.includes(this.tab)) this.tab = 'veh'; $('money').textContent = save.money.toLocaleString('ja-JP'); $('hName').textContent = vehName(S, V); for (const b of document.querySelectorAll('[data-tab]')) { b.setAttribute('aria-selected', b.dataset.tab === this.tab); b.hidden = !M && b.dataset.tab.length === 1; } const L = $('hList'), top = L.scrollTop; L.replaceChildren(); const refit = () => { save.store(); game.menu('hangar'); this.hangar(); };
    const opt = (on, name, note, f, extra, pre) => { const b = el('button', 'h-row' + (on ? ' sel' : '') + (pre && pre.nodeType ? ' pic' : '')); if (pre) b.append(pre.nodeType ? pre : el('span', 'h-no', pre)); const w = el('span', 'h-t'); w.append(el('b', '', name), el('small', '', note)); b.append(w); if (extra) b.append(extra); b.addEventListener('click', f); L.append(b); return b; };
    if (this.tab === 'veh') vehsOf(S).forEach((k, i) => { if (k === 'u' + (S === 'republic' ? 1 : 6)) L.append(el('p', 'h-sep', '設計図の機体。部品を付け替えられる')); if (k === 'ace') L.append(el('p', 'h-sep', '特殊車両')); const Q = VEH[k], x = el('span', 'h-bar'); ['装甲', '速さ', '火力'].forEach((n, j) => { const r = el('span', '', n), p = el('span', 'pips'); for (let q = 0; q < 5; q++) p.append(el('i', q < Q.bar[j] ? 'on' : '')); r.append(p); x.append(r); }); const b = opt(V === k, vehName(S, k), Q.note, () => { save.veh = k; this.look = ''; audio.sfx('reload'); refit(); }, x, MODS[k] ? this.pic(k, 'f', 0, 54, 72, true) : null); b.querySelector('b').append(el('i', 'h-type', Q.type)); void i; });
    else if (this.tab === 'arm') armsOf(S, V).forEach((k, i) => opt(this.look === k, WPN[k].name, WPN[k].note, () => { this.show(k); audio.sfx('swap'); this.hangar(); }, null, M ? this.pic(V, 'w', i, 90, 50) : String(i + 1)));
    else if ('oasb'.includes(this.tab)) M[this.tab].forEach((q, i) => opt((save.kit[this.tab] || 0) === i, q.n, q.t, () => { save.kit[this.tab] = i; audio.sfx('reload'); refit(); }, null, this.pic(V, this.tab, i, 90, 50)));
    else if (this.tab === 'up') for (const k in UPS) { const l = save.up[k], cost = upCost(l), x = el('span', 'h-up'), p = el('span', 'pips'); for (let i = 0; i < 5; i++) p.append(el('i', i < l ? 'on' : '')); x.append(p, el('em', '', l >= 5 ? '最大' : cost.toLocaleString('ja-JP'))); const b = opt(false, UPS[k][0], UPS[k][1], () => { if (l >= 5 || save.money < cost) { audio.sfx('no'); return; } save.money -= cost; save.up[k]++; audio.sfx('ok'); save.store(); this.hangar(); }, x); b.classList.toggle('poor', l < 5 && save.money < cost); }
    else paintsOf(S, V).forEach((p, i) => { const s = el('span', 'sw'); for (const c of ['a', 'b', 'c']) { const q = el('i'); q.style.background = p[c]; s.append(q); } opt(save.paint === i, p.name, '', () => { save.paint = i; audio.sfx('reload'); refit(); }, s); }); L.scrollTop = this.lt === this.tab ? top : 0; if (this.lt !== this.tab) { const q = L.querySelector('.sel'); if (q && q.offsetTop + q.offsetHeight > L.offsetTop + L.clientHeight) L.scrollTop = q.offsetTop - L.offsetTop - 6; } this.lt = this.tab;
  },
  launch(M, i) { this.screen('load'); $('ldName').textContent = M.name; $('ldGoal').textContent = M.goal || 'できるだけ長く戦い続ける'; audio.stop(); game.state = 'boot'; input.free(); setTimeout(() => { try { game.start(M, i); this.screen(null); } catch (e) { console.error(e); this.go(M.versus ? 'versus' : 'missions'); } }, 60); },
  // オンラインでは、メニューを開いても対戦は止まらない
  pause() { if (game.state !== 'play' || game.over) return; const on = net.playing; $('pHead').textContent = on ? 'メニュー' : '一時停止'; $('pNote').hidden = !on; const q = (n) => document.querySelector(`#s-pause [data-go="${n}"]`); q('retry').hidden = on; q('quit').textContent = game.vs ? '対戦をやめる' : '作戦をやめる'; if (on) { net.menu = true; pad.still(); input.resetAll(); input.free(); this.screen('pause'); return; } game.state = 'pause'; pad.still(); input.resetAll(); input.mode(); input.free(); audio.thruster(0); this.screen('pause'); },
  resume() { net.menu = false; if (game.duo && game.vs) versus.fixDevs(game); this.screen(null); input.resetAll(); game.last = performance.now(); game.state = 'play'; input.mode(); },
  togglePause() { if (this.cur === 'pause') this.resume(); else if (game.state === 'play' && !net.menu) this.pause(); },
  result(r) {
    const S = MISSIONS[save.side], sv = game.mission.survival; $('rHead').textContent = sv ? '戦線、崩壊' : r.win ? '作戦成功' : '作戦失敗'; $('rRank').textContent = sv ? String(r.wave) : r.win ? r.rank : '—'; $('rRankL').textContent = sv ? '到達した波' : '評価'; const T = $('rTable'); T.replaceChildren(); for (const [a, b] of [['時間', `${Math.floor(r.t / 60)}分${String(Math.floor(r.t % 60)).padStart(2, '0')}秒`], ['撃破', r.kills + ' 機'], ['与えたダメージ', r.dealt.toLocaleString('ja-JP')], ['受けたダメージ', r.taken.toLocaleString('ja-JP')], ['獲得した資金', r.pay.toLocaleString('ja-JP')]]) { const d = el('div'); d.append(el('dt', '', a), el('dd', '', b)); T.append(d); }
    const last = game.idx >= 4, n = $('rNext'); n.hidden = sv || !r.win || last; $('rNote').textContent = r.win && r.first && last ? `${SIDE[save.side].name}の戦いは終わった。もう一方の陣営から見ると、戦争は違って見える。` : r.win && r.first ? `次の作戦「${S[game.idx + 1].name}」に出撃できる。` : r.win ? '' : r.pay ? '資金は手に入った。格納庫で強化してから再挑戦できる。' : '難しければ、設定で難しさを変えられる。'; $('rRetry').classList.toggle('go', n.hidden); $('s-result').classList.toggle('lost', !r.win && !sv); this.screen('result'); audio.play(r.win ? 'win' : 'lose');
  },
};
