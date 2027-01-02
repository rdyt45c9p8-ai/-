// ───────── メニュー画面 ─────────
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const UPS = { armor: ['装甲', '耐久力が12%ずつ増える'], gen: ['動力炉', 'エネルギーの量が12%ずつ増える'], fire: ['火器', '射撃の威力が10%ずつ増える'], blade: ['格闘', '光の剣と体当たりの威力が12%ずつ増える'] };
const upCost = (l) => [600, 1200, 2200, 3600, 5500][l];
// 2足の新しい20機（28〜47号機）
const BIPED = Array.from({ length: 20 }, (_, i) => 'u' + (28 + i));
const ui = {
  cur: null, tab: 'veh', sel: 0, chap: 0, look: '',
  init() {
    this.tidy();
    document.addEventListener('click', (e) => { audio.start(); const b = e.target.closest('[data-go]'); if (b && !b.disabled) { audio.sfx('ui'); this.go(b.dataset.go); } });
    for (const b of document.querySelectorAll('[data-side-pick]')) b.addEventListener('click', () => { save.side = b.dataset.sidePick; save.store(); this.side(); });
    this.initHangar(); this.initLobby(); this.initMini();
    for (const n of ['bgm', 'se', 'voice', 'sens', 'bsize', 'bup']) { const i = $('o-' + n), v = $('v-' + n); i.addEventListener('input', () => { save.opt[n] = +i.value; v.textContent = i.value; audio.volumes(); this.buttons(); save.store(); if (n === 'se') audio.sfx('ui'); }); if (n === 'voice') i.addEventListener('change', () => { voice.stop(); voice.play('p' + riderOf(save.side, save.veh), 'k2', { pri: 9 }); }); }
    for (const n of ['quality', 'level']) { const i = $('o-' + n); i.addEventListener('change', () => { save.opt[n] = n === 'level' ? +i.value : i.value; save.store(); if (n === 'quality') { gfx.level = { high: 3, mid: 2, low: 0 }[i.value] ?? (isTouch ? 2 : 3); gfx.apply(); } }); }
    for (const n of ['invertY', 'shake', 'rumble', 'aim', 'auto', 'lefty']) { const i = $('o-' + n); i.addEventListener('change', () => { save.opt[n] = i.checked; this.buttons(); save.store(); }); }
    $('btnPause').addEventListener('click', () => this.pause()); this.initVs(); this.initAdmin(); this.initCloud(); this.initGift(); this.initAlka(); this.ready = true;
  },
  // 指で押すボタンの大きさ、高さ、左右
  buttons() { const O = save.opt, s = document.body.style; s.setProperty('--bs', O.bsize / 10); s.setProperty('--bup', O.bup * 12 + 'px'); document.body.classList.toggle('lefty', !!O.lefty); },
  // 記録の中の、もう使えない値を直し、設定の画面に映す
  tidy() {
    { const C = save.vs; C.side.forEach((sd, i) => { if (!Object.hasOwn(VEH_OK, sd)) C.side[i] = sd = i % 3 ? 'empire' : 'republic'; if (!vehsOf(sd).includes(C.veh[i])) C.veh[i] = sd === 'republic' ? 'u1' : 'u10'; }); if (C.stage && !VS_STAGES.includes(C.stage)) C.stage = ''; if (![1, 2, 3].includes(C.need)) C.need = 2; if (![0, 60, 90].includes(C.time)) C.time = 90; if (!LEVEL[C.lv]) C.lv = 1; if (!Object.hasOwn(FORMS, C.form)) C.form = '1v1'; if (C.pair !== 'ally') C.pair = 'foe'; }
    shop.tidy(); alka.tidy(); save.sets = save.sets.map((q) => (q && Object.hasOwn(VEH_OK, q.side) && vehsOf(q.side, true).includes(q.veh) ? q : null));
    const O = save.opt; for (const n of ['bgm', 'se', 'voice', 'sens', 'bsize', 'bup']) { $('o-' + n).value = O[n]; $('v-' + n).textContent = O[n]; } for (const n of ['quality', 'level']) $('o-' + n).value = String(O[n]); for (const n of ['invertY', 'shake', 'rumble', 'aim', 'auto', 'lefty']) $('o-' + n).checked = O[n]; this.buttons();
  },
  screen(n) { if (n !== 'staff' && game.stage && game.stage.tk) game.stage.trickEnd(); for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === 's-' + n); this.cur = n; document.body.dataset.screen = n || 'play'; document.body.dataset.side = game.vs ? game.side : save.side; const s = n && $('s-' + n); if (s) { const f = s.querySelector('.scroll'); if (f) f.scrollTop = 0; } },
  go(n) {
    if (save.see && n === 'play') { audio.sfx('no'); pad.toast(`${vehName(save.side, save.veh)}は、まだ持っていない。買うか、持っている機体を選ぶ`); return; } if ((save.see || save.fit) && ['title', 'sortie', 'missions', 'versus', 'staff', 'tutor', 'launch'].includes(n)) { shop.drop(); if (game.view === 'title') game.view = ''; }
    if (alka.see && n !== 'alka') { alka.see = ''; game.view = ''; }
    switch (n) {
      case 'alka': if (this.cur !== 'alka') this.alBack = this.cur === 'hangar' ? 'hangar' : 'title'; this.fresh('hangar'); this.alka(); this.screen('alka'); break;
      case 'alka-back': if (this.alBack === 'hangar') { const t = this.tab0, b = this.back; this.go('hangar'); this.back = b; if (t) this.openTab(t); } else this.go('title'); break;
      case 'title': net.leave(); this.fresh('title'); this.lobby(); this.screen('title'); audio.play('title'); break;
      case 'goals': goals.render(); this.screen('goals'); break;
      case 'staff': if (game.stage.trickEnd) game.stage.trickEnd(); this.stW = false; this.stG = ''; this.st = this.st || 0; this.fresh('staff'); this.staff(); this.screen('staff'); break;
      case 'gift': this.screen('gift'); this.gift(); break;
      case 'mini-back': this.mgClear(); this.stW = false; this.staff(); this.screen('staff'); break;
      case 'play': return this.go(save.cleared.republic || save.cleared.empire ? 'missions' : 'sortie');
      case 'sortie': this.fresh('side'); this.side(); this.screen('side'); audio.play('title'); break;
      case 'missions': this.fresh('side'); this.pickM(Math.min(CAMP - 1, save.cleared[save.side])); this.missions(); this.screen('missions'); break;
      case 'hangar': this.back = this.cur === 'pause' ? this.back : this.cur; this.tab = 'veh'; this.look = ''; this.fresh('hangar'); this.hangar(); this.screen('hangar'); audio.play('hangar'); break;
      case 'hangar-back': this.go(this.back === 'missions' || this.back === 'result' ? 'missions' : 'title'); break;
      case 'versus': shop.seats(); this.fresh('versus'); if (save.vs.net && net.phase === 'off') this.vt = 'n'; this.versus(); this.screen('versus'); audio.play('hangar'); break;
      case 'vs-start': if (save.vs.net) { if (net.on) net.ready(!net.ok); break; } this.launch(versus.mission(), 9); break;
      case 'help': case 'settings': this.over = this.cur; this.cloudLine(); this.screen(n); break;
      case 'cloud': this.cloud(); this.screen('cloud'); break;
      case 'cloud-back': this.screen('settings'); break;
      case 'over-back': if (this.over === 'title') this.lobby(); this.screen(this.over || 'title'); break;
      case 'cmd-back': this.screen('title'); break;
      case 'admin-back': this.adminBack(); break;
      case 'launch': this.launch(this.sel < CAMP ? MISSIONS[save.side][this.sel] : this.sel === CAMP ? SURVIVAL : GIANT_M[this.sel - CAMP - 1], this.sel); break;
      case 'resume': this.resume(); break;
      case 'retry': if (game.mission.versus && save.vs.net) { this.go('versus'); net.ready(true); break; } this.launch(game.mission, game.idx); break;
      case 'next': { const n = Math.min(CAMP - 1, game.idx + 1); this.go('missions'); this.pickM(n); this.missions(); break; }
      case 'quit': input.free(); net.leave(); if (game.mission.versus) this.go('versus'); else if (game.mission.train) this.go('hangar'); else { this.go('missions'); audio.play('title'); } break;
      case 'try': this.launch(TRAIN, 0); break;
      case 'tutor': this.launch(TUTOR, 0); break;
    }
  },
  fresh(v) { if (game.state !== 'menu') { game.menu(v); game.cut = true; } else if (game.view !== v) { game.menu(v); game.cut = true; } game.view = v; },
  side() { document.body.dataset.side = save.side; for (const b of document.querySelectorAll('[data-side-pick]')) b.setAttribute('aria-pressed', b.dataset.sidePick === save.side); $('sideGo').textContent = SIDE[save.side].name + 'で戦う'; },
  // 作戦を選び、その章を開く
  pickM(i) { this.sel = i; if (i < CAMP) this.chap = Math.floor(i / 5); if (this.chap === undefined || i < CAMP && this.chap > 3) this.chap = Math.floor(Math.min(i, CAMP - 1) / 5); },
  missions() {
    const T = $('mTabs'); T.replaceChildren(); [...CHAPTERS[save.side], '巨大兵器'].forEach((n, k) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.ct = k; b.setAttribute('aria-selected', this.chap === k); b.addEventListener('click', () => { if (this.chap === k) return; const c = save.cleared[save.side]; this.chap = k; if (k === 4) this.sel = CAMP + 1; else if (this.sel !== CAMP) this.sel = clamp(c, k * 5, k * 5 + 4); audio.sfx('ui'); this.missions(); $('mList').scrollTop = 0; }); T.append(b); });
    const L = $('mList'), c = save.cleared[save.side], M = MISSIONS[save.side]; L.replaceChildren(); $('mSide').textContent = SIDE[save.side].name; const row = (i, name, sub, lock, best) => { const b = el('button', 'm-row' + (this.sel === i ? ' sel' : '')); b.disabled = lock; b.append(el('span', 'm-no', i < CAMP ? String(i + 1) : i === CAMP ? '∞' : '大')); const w = el('span', 'm-name'); w.append(el('b', '', name), el('small', '', sub)); b.append(w); if (best) b.append(el('span', 'm-rank', best)); b.addEventListener('click', () => { this.sel = i; audio.sfx('ui'); this.missions(); }); L.append(b); };
    if (this.chap === 4) GIANT_M.forEach((g, k) => row(CAMP + 1 + k, g.name, GIANTS[g.giant].name, false, save.giants.includes(g.giant) ? '撃破' : '')); else for (let i = this.chap * 5; i < this.chap * 5 + 5; i++) row(i, M[i].name, i > c ? '前の作戦を終えると選べる' : ENV[M[i].stage].name, i > c, save.best[save.side + i]); row(CAMP, SURVIVAL.name, save.survival ? `最高 ${save.survival} 波` : '戦場は毎回変わる', false);
    const m = this.sel < CAMP ? M[this.sel] : this.sel === CAMP ? SURVIVAL : GIANT_M[this.sel - CAMP - 1], far = this.sel < CAMP && this.sel > c; document.querySelector('#s-missions [data-go="launch"]').disabled = far; $('mTitle').textContent = m.name; $('mPlace').textContent = this.sel !== CAMP ? ENV[m.stage].name : 'どこかの戦場'; $('mBrief').textContent = far ? `次に選べるのは、作戦${c + 1}「${M[c].name}」。順に進めると、この章が開く。` : m.brief; $('mGoal').textContent = m.goal || 'できるだけ長く戦い続ける'; $('mLevel').textContent = LEVEL[save.opt.level].name;
  },
  show(id) { this.look = id; const r = game.show && game.show[0]; if (r) { r.sel = id; r.hold(id || armsOf(save.side, save.veh, save.kit)[0]); } },
  // 設計図から切り出した絵
  pic(v, g, i, w, h, tall, side) {
    if (g === 'f' && !BP[v]) { const b = el('span', 'h-pic th' + (tall ? ' tall' : '')), m = el('i', 'bp'), k = h / 96; m.style.cssText = `width:${72 * k}px;height:${h}px;background-size:${72 * k * TH.n}px ${h}px;background-position:${-72 * k * Math.max(TH.k.indexOf(v + '-' + side), TH.k.indexOf(v))}px 0;background-image:url(${TH.i})`; b.append(m); return b; }
    // 共通アタッチメント（カタログの後ろに並ぶ物）
    if ((v === 'u15' || v === 'u27') && g !== 'f' && g !== 'e' && ownAt(g, i)) return this.pic('lor', g, (v === 'u27' ? 11 : 0) + (i < 5 ? i : i - CATN[g] + 5), w, h, tall);
    if (EIGHT.includes(v) && 'wsbao'.includes(g) && i < 5) return this.pic('eig', g, EIGHT.indexOf(v) * 5 + i, w, h, tall);
    if (g === 's' && isHive(v, i)) return this.pic('dro', 's', 16, w, h, tall); if (g === 'e' && v !== 'dro') return this.pic('dro', 'e', i - 1, w, h, tall); if (v === 'sha' && g === 's' && i >= 10) return this.pic('dro', 's', i - 10, w, h, tall); if (g !== 'f' && v !== 'dro' && v !== 'cat' && v !== 'sha' && v !== 'lor' && v !== 'eig' && v !== 'wal' && i >= 5) return this.pic('cat', g, i - 5, w, h, tall); if (v === 'cat' && i >= BP.cat[g].length) return this.pic('sha', g, i - BP.cat[g].length, w, h, tall);
    if (BIPED.includes(v) && 'wsbao'.includes(g) && i < 5 && !MODS[v][g][i].src && MODS[v][g][i] !== HEADS[i]) return this.pic('wal', g, BIPED.indexOf(v) * (g === 'w' ? 2 : 1) + i, w, h, tall);
    if (!BP[v]) { const q = MODS[v][g][i].src || ['u0', 'o', i]; return this.pic(...q, w, h, tall); } const B = BP[v], q = g === 'f' ? B.f : B[g][i], k = Math.min(w / q[2], h / q[3]), box = el('span', 'h-pic' + (tall ? ' tall' : '')), p = el('i', 'bp'); p.style.cssText = `width:${q[2] * k}px;height:${q[3] * k}px;background-size:${B.W * k}px ${B.H * k}px;background-position:${-q[0] * k}px ${-q[1] * k}px;background-image:url(${B.i})`; box.append(p); return box; },
  launch(M, i) { const gone = () => M.versus && save.vs.net && !net.live; this.screen('load'); $('ldName').textContent = M.name; $('ldGoal').textContent = M.goal || 'できるだけ長く戦い続ける'; audio.stop(); game.state = 'boot'; input.free(); setTimeout(() => { if (gone()) return this.go('versus'); try { game.start(M, i); this.screen(null); } catch (e) { console.error(e); this.go(M.versus ? 'versus' : 'missions'); } }, 60); },
  // オンラインでは、メニューを開いても対戦は止まらない
  pause() { if (game.state !== 'play' || game.over) return; const on = net.playing; $('pHead').textContent = on ? 'メニュー' : '一時停止'; $('pNote').hidden = !on; const q = (n) => document.querySelector(`#s-pause [data-go="${n}"]`); q('retry').hidden = on; q('quit').textContent = game.vs ? '対戦をやめる' : '作戦をやめる'; if (on) { net.menu = true; pad.still(); input.resetAll(); input.free(); this.screen('pause'); return; } game.state = 'pause'; pad.still(); input.resetAll(); input.mode(); input.free(); audio.thruster(0); this.screen('pause'); },
  resume() { net.menu = false; if (game.duo && game.vs) versus.fixDevs(game); this.screen(null); input.resetAll(); game.last = performance.now(); game.state = 'play'; input.mode(); },
  togglePause() { if (this.cur === 'admin') this.adminBack(); else if (this.cur === 'cmd') this.screen('title'); else if (this.cur === 'pause') this.resume(); else if (game.state === 'play' && !net.menu) this.pause(); },
  result(r) {
    const S = MISSIONS[save.side], sv = game.mission.survival; $('rHead').textContent = sv ? '戦線、崩壊' : r.win ? '作戦成功' : '作戦失敗'; $('rRank').textContent = sv ? String(r.wave) : r.win ? r.rank : '—'; $('rRankL').textContent = sv ? '到達した波' : '評価'; const T = $('rTable'); T.replaceChildren(); for (const [a, b] of [['時間', `${Math.floor(r.t / 60)}分${String(Math.floor(r.t % 60)).padStart(2, '0')}秒`], ['撃破', r.kills + ' 機'], ['与えたダメージ', r.dealt.toLocaleString('ja-JP')], ['受けたダメージ', r.taken.toLocaleString('ja-JP')], ['獲得したコイン', r.pay.toLocaleString('ja-JP')], ...(r.al > 0 ? [['獲得したアルカ', yen(r.al)]] : [])]) { const d = el('div'); d.append(el('dt', '', a), el('dd', '', b)); T.append(d); }
    const real = !sv && !game.mission.extra && !game.mission.train, last = !real || game.idx >= CAMP - 1, n = $('rNext'); n.hidden = sv || !r.win || last; $('rNote').textContent = r.why ? `${r.why}。${r.pay ? 'コインは手に入った。' : ''}格納庫で機体を強化するか、設定で難しさを変えて再挑戦できる。` : r.win && r.first && last ? `長い戦いが終わった。${SIDE[save.side].name}の20の作戦を、すべてやりとげた。もう一方の陣営から見ると、戦争は違って見える。` : r.win && r.first && game.idx === 4 ? `戦争は終わったはずだった。次の作戦「${S[5].name}」から、新しい物語が始まる。` : r.win && r.first ? `次の作戦「${S[game.idx + 1].name}」に出撃できる。` : r.win ? '' : r.pay ? 'コインは手に入った。格納庫で機体を強化するか、パイロットを養成してから再挑戦できる。' : '難しければ、設定で難しさを変えられる。'; $('rRetry').classList.toggle('go', n.hidden); $('s-result').classList.toggle('lost', !r.win && !sv); if (r.got && r.got.length) $('rNote').textContent += (($('rNote').textContent ? ' ' : '') + r.got.join('。') + '。'); this.screen('result'); audio.play(r.win ? 'win' : 'lose');
  },
};
