// ───────── ロビー：最初の画面。自分の機体とパイロットがいて、ここから全部へ行ける ─────────
const FRESH = ['u16', 'u17', 'u18'];
const newTag = () => el('i', 'new', '新しい');
Object.assign(ui, {
  initLobby() {
    const S = $('s-title'); for (const b of S.querySelectorAll('[data-turn]')) b.addEventListener('click', () => this.turn(+b.dataset.turn));
    for (const b of S.querySelectorAll('[data-army]')) b.addEventListener('click', () => { if (save.side === b.dataset.army) return; save.side = b.dataset.army; audio.sfx('ok'); this.swapIn(); });
    $('lbCrew').addEventListener('click', () => { audio.sfx('ui'); this.go('hangar'); this.openTab('pilot'); });
    // 何もない所を横になぞると、機体が回る
    let x = 0, id = null; S.addEventListener('pointerdown', (e) => { if (e.target.closest('button, .logo')) return; id = e.pointerId; x = e.clientX; game.held = true; game.spinV = 0; });
    addEventListener('pointermove', (e) => { if (e.pointerId !== id || !game.held) return; const d = (e.clientX - x) * 0.011; x = e.clientX; game.spin = (game.spin || 0) + d; game.spinV = clamp(d * 45, -5, 5); });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === id) { id = null; game.held = false; } });
    document.addEventListener('keydown', (e) => { if (this.cur !== 'title' || e.repeat && this.lbBusy || /^(INPUT|SELECT)$/.test(e.target.tagName)) return; const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); this.turn(d); } });
  },
  // 機体を1つ送る
  turn(d) { const L = vehsOf(save.side), i = L.indexOf(save.veh); save.veh = L[(i + d + L.length) % L.length]; audio.sfx('swap'); this.swapIn(); },
  // 替えた機体を呼び出す。乗る人も替わるなら、ひとこと話す
  swapIn() { const was = this.lbP; save.store(); this.lobby(); game.spin = game.spinV = 0; game.hoist(); const p = riderOf(save.side, save.veh); if (p !== was) { voice.stop(); voice.play('p' + p, 'sel', { pri: 9 }); } },
  lobby() {
    const S = save.side, V = save.veh, Q = VEH[V], p = (this.lbP = riderOf(S, V)), P = PILOT[p], k = fit(p, Q.cls), c = Math.min(CAMP - 1, save.cleared[S]), done = save.cleared[S] >= CAMP; document.body.dataset.side = S;
    $('lbCoin').textContent = save.money.toLocaleString('ja-JP'); for (const b of document.querySelectorAll('[data-army]')) b.setAttribute('aria-pressed', b.dataset.army === S);
    const N = $('lbName'); N.replaceChildren(vehName(S, V)); N.classList.toggle('long', vehName(S, V).length > 8); if (FRESH.includes(V)) N.append(newTag()); $('lbType').textContent = `${Q.type}、武器${armN(V)}つ`;
    faceOn($('lbFace'), p, gfx.h < 480 ? 58 : gfx.portrait ? (gfx.h < 760 ? 54 : 82) : 104, 0.94); $('lbPilot').textContent = P.name; $('lbFit').textContent = k > 0 ? 'この機体は得意' : k < 0 ? 'この機体は苦手' : P.trait[0]; $('lbCrew').setAttribute('aria-label', `パイロット ${P.name}。格納庫で替える`);
    $('lbNext').textContent = done ? '20の作戦を全部クリア' : `作戦${c + 1}「${MISSIONS[S][c].name}」`;
  },
  // ── 整備士の画面 ── 人を選ぶと持ち場へ、道具を選ぶとその道具へ寄る
  staff() {
    game.cut = true;
    const i = this.st, P = STAFF[i], T = $('stTabs'), L = $('stGear'), same = L.dataset.who === String(i), y = L.scrollTop; if (!T.children.length) STAFF.forEach((q, k) => { const b = el('button', '', q.n); b.type = 'button'; b.dataset.st = k; b.setAttribute('role', 'tab'); b.addEventListener('click', () => { if (this.st === k && !this.stG) return; this.st = k; this.stG = ''; audio.sfx('ui'); this.staff(); }); T.append(b); });
    for (const b of T.children) b.setAttribute('aria-selected', +b.dataset.st === i); const g = this.stG && GEAR_N[this.stG]; $('stName').textContent = g ? g[0] : P.n; $('stText').textContent = g ? g[1] + '。' : P.d;
    if (!same) { L.dataset.who = i; L.replaceChildren(...P.gear.map((id) => { const b = el('button', 'st-g', GEAR_N[id][0]); b.type = 'button'; b.dataset.gear = id; b.addEventListener('click', () => { this.stG = this.stG === id ? '' : id; audio.sfx('ui'); this.staff(); }); return b; })); L.scrollTop = 0; } else L.scrollTop = y;
    for (const b of L.children) b.setAttribute('aria-pressed', b.dataset.gear === this.stG);
    const pk = $('stPick'), on = save.mech === i; $('stPerk').textContent = '担当にすると、' + PERK[i] + '。対戦では効かない。'; pk.textContent = on ? 'いまの担当' : 'この人を担当にする'; pk.setAttribute('aria-pressed', on); pk.onclick = () => { save.mech = i; save.store(); audio.sfx('ui'); this.staff(); };
  },
});
