// ───────── ロビー：最初の画面。自分の機体とパイロットがいて、ここから全部へ行ける ─────────
const FRESH = ['u19', 'u20', 'u21', 'u22', 'u23', 'u24', 'u25', 'u26', 'u27'];
const newTag = () => el('i', 'new', '新しい');
Object.assign(ui, {
  initLobby() {
    const S = $('s-title'); for (const b of S.querySelectorAll('[data-turn]')) b.addEventListener('click', () => this.turn(+b.dataset.turn));
    for (const b of S.querySelectorAll('[data-army]')) b.addEventListener('click', () => { if (save.side === b.dataset.army) return; save.side = b.dataset.army; audio.sfx('ok'); this.swapIn(); });
    $('lbCrew').addEventListener('click', () => { audio.sfx('ui'); this.go('hangar'); this.openTab('pilot'); });
    $('lbBuy').addEventListener('click', () => { if (!this.take()) return; this.lobby(); voice.stop(); voice.play('p' + riderOf(save.side, save.veh), 'sel', { pri: 9 }); });
    // 何もない所を横になぞると、機体が回る
    let x = 0, id = null; S.addEventListener('pointerdown', (e) => { if (e.target.closest('button, .logo')) return; id = e.pointerId; x = e.clientX; this.tp = [e.clientX, e.clientY]; game.held = true; game.spinV = 0; });
    addEventListener('pointermove', (e) => { if (e.pointerId !== id || !game.held) return; const d = (e.clientX - x) * 0.011; x = e.clientX; game.spin = (game.spin || 0) + d; game.spinV = clamp(d * 45, -5, 5); });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === id) { id = null; game.held = false; if (n === 'pointerup' && hyp(e.clientX - this.tp[0], e.clientY - this.tp[1]) < 8) this.greet(e.clientX, e.clientY); } });
    document.addEventListener('keydown', (e) => { if (this.cur !== 'title' || e.repeat && this.lbBusy || /^(INPUT|SELECT)$/.test(e.target.tagName)) return; const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); this.turn(d); } });
  },
  // 整備士をたたくと、手を振ってひとこと話す
  greet(x, y) {
    let b = null, bd = Math.max(34, gfx.h * 0.05); for (const m of game.stage.men) { if (!m.g.visible) continue; _v3.copy(m.g.position); _v3.y += 1.5; _v3.project(camera); const d = hyp((_v3.x + 1) / 2 * gfx.w - x, (1 - _v3.y) / 2 * gfx.h - y); if (_v3.z < 1 && d < bd) { bd = d; b = m; } } if (!b) return; b.hi = 3.2; this.stN = (this.stN || 0) + 1; audio.sfx('ui'); pad.toast(`${STAFF[b.i].n}「${CREW_SAYS[b.i][this.stN % CREW_SAYS[b.i].length]}」`, 3.4);
  },
  // 機体を1つ送る
  turn(d) { const L = vehsOf(save.side), i = L.indexOf(save.veh); save.veh = L[(i + d + L.length) % L.length]; audio.sfx('swap'); this.swapIn(); },
  // 替えた機体を呼び出す。乗る人も替わるなら、ひとこと話す
  swapIn() { const was = this.lbP; save.store(); this.lobby(); game.spin = game.spinV = 0; game.hoist(); const p = riderOf(save.side, save.veh); if (p !== was) { voice.stop(); voice.play('p' + p, 'sel', { pri: 9 }); } },
  lobby() {
    const S = save.side, V = save.veh, Q = VEH[V], p = (this.lbP = riderOf(S, V)), P = PILOT[p], k = fit(p, Q.cls), c = Math.min(CAMP - 1, save.cleared[S]), done = save.cleared[S] >= CAMP; document.body.dataset.side = S;
    $('lbCoin').textContent = save.money.toLocaleString('ja-JP'); for (const b of document.querySelectorAll('[data-army]')) b.setAttribute('aria-pressed', b.dataset.army === S);
    const N = $('lbName'); N.replaceChildren(vehName(S, V)); N.classList.toggle('long', vehName(S, V).length > 8); if (FRESH.includes(V)) N.append(newTag()); $('lbType').textContent = `${Q.type}、武器${armN(V)}つ、強さ${shop.power(V)}`; { const no = !shop.has(V), b = $('lbBuy'); b.hidden = !no; $('s-title').classList.toggle('see', no); if (no) { b.textContent = `${yen(shop.price(V))}コインで買う`; b.classList.toggle('poor', save.money < shop.price(V)); } }
    faceOn($('lbFace'), p, gfx.h < 480 ? 58 : gfx.portrait ? (gfx.h < 760 ? 54 : 82) : 104, 0.94); $('lbPilot').textContent = P.name; $('lbFit').textContent = k > 0 ? 'この機体は得意' : k < 0 ? 'この機体は苦手' : P.trait[0]; $('lbCrew').setAttribute('aria-label', `パイロット ${P.name}。格納庫で替える`);
    $('lbNext').textContent = done ? '20の作戦を全部クリア' : `作戦${c + 1}「${MISSIONS[S][c].name}」`;
  },
  // ── 整備士の画面 ── 人を選ぶと持ち場へ、道具を選ぶとその道具へ寄る
  staff() {
    game.cut = !(game.stage.tk || this.stW); this.stW = !!game.stage.tk;
    const i = this.st, P = STAFF[i], T = $('stTabs'), L = $('stGear'), same = L.dataset.who === String(i), y = L.scrollTop; if (!T.children.length) STAFF.forEach((q, k) => { const b = el('button', '', q.t); b.type = 'button'; b.dataset.st = k; b.setAttribute('role', 'tab'); b.addEventListener('click', () => { if (this.st === k && !this.stG) return; this.st = k; this.stG = ''; game.stage.trickEnd(); this.stW = false; audio.sfx('ui'); this.staff(); }); T.append(b); });
    for (const b of T.children) b.setAttribute('aria-selected', +b.dataset.st === i); const g = this.stG && GEAR_N[this.stG]; $('stName').textContent = g ? g[0] : P.n; $('stText').textContent = g ? g[1] + '。' : P.d;
    if (!same) { L.dataset.who = i; L.replaceChildren(...P.gear.map((id) => { const b = el('button', 'st-g', GEAR_N[id][0]); b.type = 'button'; b.dataset.gear = id; b.addEventListener('click', () => { game.stage.trickEnd(); this.stW = false; this.stG = this.stG === id ? '' : id; audio.sfx('ui'); this.staff(); }); return b; })); L.scrollTop = 0; } else L.scrollTop = y;
    for (const b of L.children) b.setAttribute('aria-pressed', b.dataset.gear === this.stG);
    const pk = $('stPick'), on = save.mech === i, mk = 'm' + i, no = !shop.has(mk), c = shop.price(mk); $('stPerk').textContent = `担当の効果：${PERK[i]}${no ? `（いまのコイン ${yen(save.money)}）` : ''}`; pk.textContent = on ? 'いまの担当' : no ? `${yen(c)}コインで雇う` : '担当にする'; pk.classList.toggle('poor', no && save.money < c); pk.setAttribute('aria-pressed', on); pk.onclick = () => { if (no) { const q = shop.buy([mk]); if (q) { audio.sfx('no'); pad.toast(`あと${yen(q)}コイン。作戦、任務、整備のミニゲームでもらえる`); return; } save.mech = i; save.store(); audio.sfx('ready'); pad.toast(`${P.n}を雇った。次の出撃から担当になる`); this.staff(); return; } save.mech = i; save.store(); audio.sfx('ui'); this.staff(); };
    const M = MINI[i], pl = $('stPlay'), us = $('stUse'), pr = miniSum(); pl.textContent = `${M[1]}で遊ぶ`; pl.onclick = () => { game.stage.trickEnd(); audio.sfx('ui'); this.mini(i); }; us.hidden = !g; pk.parentNode.hidden = $('stPerk').hidden = !!g; us.textContent = game.stage.tk ? '使っている' : `${g ? g[0] : ''}を使ってみる`; us.disabled = !!game.stage.tk; us.onclick = () => { game.stage.trick(this.stG, i); this.staff(); game.cut = false; }; $('stPrep').textContent = pr.length ? `次の作戦で効く整備：${pr.join('、')}。` : '';
  },
});
