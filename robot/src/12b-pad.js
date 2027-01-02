// ───────── Xboxコントローラー：つなぐ・読む・メニューの移動・振動 ─────────
// ボタンの番号（標準の並び）
const PB = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
// 戦闘中の割り当て。変えるときは page.html の操作表も直す
const PAD_PLAY = { [PB.RT]: 'fire', [PB.LT]: 'guard', [PB.A]: 'jump', [PB.B]: 'dash', [PB.L3]: 'dash', [PB.X]: 'melee', [PB.Y]: 'awaken', [PB.LB]: 'pod', [PB.RB]: 'sub', [PB.R3]: 'next', [PB.RIGHT]: 'next', [PB.LEFT]: 'next', [PB.UP]: 'next', [PB.DOWN]: 'next' };
// 画面の下に出す案内
const PAD_KEYS = {
  mini: [['A', '決定'], ['B', '戻る']],
  staff: [['LB', ''], ['RB', '人を替える'], ['A', '近くで見る'], ['B', '戻る']],
  title: [['LB', ''], ['RB', '機体を替える'], ['A', '決定']],
  side: [['A', 'この軍で戦う'], ['B', '戻る']],
  missions: [['LB', ''], ['RB', '章を替える'], ['A', '決定'], ['Y', '格納庫'], ['B', '戻る']],
  alka: [['LB', ''], ['RB', '項目を替える'], ['A', '決定'], ['B', '戻る']],
  hangar: [['LB', ''], ['RB', '項目を替える'], ['A', '選ぶ'], ['X', '試し撃ち'], ['B', '戻る']],
  help: [['B', '閉じる']],
  settings: [['A', '決定'], ['B', '閉じる']],
  pause: [['A', '決定'], ['B', '戦闘に戻る']],
  result: [['A', '決定']],
  versus: [['LB', ''], ['RB', '項目を替える'], ['A', '決定'], ['X', '対戦を始める'], ['B', '戻る']],
  'versus-end': [['A', '決定']],
  cmd: [['A', '決定'], ['B', '閉じる']],
  admin: [['LB', ''], ['RB', '項目を替える'], ['A', '決定'], ['B', '閉じる']],
};
// 一覧の箱（中だけがスクロールする）
const LISTS = '#hList, #mList, #vList, #aList, #stGear, #xList';
const pad = {
  id: -1, was: [], on: [], mv: { x: 0, y: 0 }, lk: { x: 0, y: 0 }, at: null, scr: null, mem: {}, rep: 0, dir: '',
  init() {
    addEventListener('gamepadconnected', (e) => { this.id = e.gamepad.index; this.toast('コントローラーがつながりました'); this.row(e.gamepad); });
    addEventListener('gamepaddisconnected', (e) => { if (e.gamepad.index === this.id) this.lost(); });
    // 音は、画面を1回さわるまで鳴らせない端末がある
    for (const t of ['touchend', 'pointerup']) addEventListener(t, () => audio.start(), { passive: true });
    // 指、マウス、キーを使ったら、その操作の表示へ戻す
    addEventListener('pointerdown', () => this.use(false), true); addEventListener('keydown', () => this.use(false), true);
    addEventListener('mousemove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) this.use(false); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.lock = null; });
  },
  lost() { this.id = -1; this.was = []; this.on = []; this.mv = { x: 0, y: 0 }; this.lk = { x: 0, y: 0 }; if (!input.padOn) return; this.use(false); input.resetAll(); if (game.state === 'play') ui.pause(); this.toast('コントローラーが切れました'); },
  toast(t, s = 3.2) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), s * 1000); },
  // 表示をコントローラー用にする
  use(v) {
    if (input.padOn === v) return; input.padOn = v; input.mode(); hud.caps(); if (!v) { this.mark(null); this.scr = null; if (this.lock && this.lock.release) this.lock.release().catch(() => {}); this.lock = null; return; }
    input.free(); this.row(this.raw()); this.wake(); audio.start(); if (audio.ctx && audio.ctx.state !== 'running') setTimeout(() => { if (input.padOn && audio.ctx.state !== 'running') this.toast('画面を1回タップすると、音が出ます', 5); }, 900);
  },
  // さわらずに遊んでいても画面が消えないようにする
  wake() { if (this.lock || !navigator.wakeLock) return; this.lock = {}; try { navigator.wakeLock.request('screen').then((l) => { if (input.padOn) this.lock = l; else l.release(); }).catch(() => {}); } catch (_) { /* 使えない環境 */ } },
  row(g) { $('rumbleRow').hidden = !(g && g.vibrationActuator && g.vibrationActuator.playEffect); },
  list() { try { return navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected !== false && g.buttons.length > 3) : []; } catch (_) { return []; } },
  raw() { const L = this.list(); return L.find((g) => g.index === this.id) || L[0] || null; },
  // 並びがちがう環境（一部のLinuxなど）も、標準の並びへそろえる
  read(g) {
    const v = (i) => { const b = g.buttons[i]; return b ? (typeof b === 'number' ? b : Math.max(b.value || 0, b.pressed && !b.value ? 1 : 0)) : 0; }, a = (i) => g.axes[i] || 0;
    if (g.mapping !== 'standard' && g.axes.length >= 8) { const t = (x) => (x ? (x + 1) / 2 : 0); return { b: [v(0), v(1), v(2), v(3), v(4), v(5), t(a(2)), t(a(5)), v(6), v(7), v(9), v(10), +(a(7) < -0.5), +(a(7) > 0.5), +(a(6) < -0.5), +(a(6) > 0.5)], a: [a(0), a(1), a(3), a(4)] }; }
    return { b: Array.from({ length: 16 }, (_, i) => v(i)), a: [a(0), a(1), a(2), a(3)] };
  },
  // 中心の遊びを丸く取り、傾けた量をなめらかに返す
  curve(x, y, pow) { const l = hyp(x, y); if (l < 0.17) return { x: 0, y: 0 }; const k = Math.pow(Math.min(1, (l - 0.17) / 0.76), pow) / l; return { x: x * k, y: y * k }; },
  // 前のコマとくらべて、押したばかりのボタンを調べる。o は状態を持つもの（1人のときは pad、2人のときは席ごとの入力）
  scan(o, g) { const R = this.read(g), was = o.on; o.on = R.b.map((v, i) => (was[i] ? v > 0.2 : v > 0.36)); o.mv = this.curve(R.a[0], -R.a[1], 1); o.lk = this.curve(R.a[2], R.a[3], 1.7); return { R, was, hit: (i) => o.on[i] && !was[i] }; },
  // 2人対戦の戦闘中：席ごとに、決めたコントローラーを読む
  duo(L) {
    for (const { inp: I } of game.seats) { if (I.dev !== 'pad') continue; const g = L.find((q) => q.index === I.pad); if (!g) { I.reset(); I.on = []; I.mv = { x: 0, y: 0 }; ui.pause(); this.toast('コントローラーが切れました。つなぎ直してから戻ると、続きから遊べます'); return; } const { was, hit } = this.scan(I, g); this.play(hit, was, I); if (game.state !== 'play') { this.on = I.on; this.id = g.index; this.use(true); return; } }
  },
  poll(dt) {
    for (const s of game.seats) if (s.buzzT > 0) s.buzzT -= dt; const L = this.list(); if (game.duo && game.state === 'play') return this.duo(L); if (!L.length) { if (this.id >= 0) this.lost(); return; }
    // 2台つながっているときは、最後に押した方を使う
    for (const g of L) if (g.index !== this.id && (this.id < 0 || g.buttons.some((b) => b.pressed))) { if (this.id < 0 || !L.some((q) => q.index === this.id && q.buttons.some((b) => b.pressed))) { this.id = g.index; this.row(g); } }
    const { R, was, hit } = this.scan(this, this.raw()), any = this.on.some((v, i) => v && !was[i]);
    if (any || Math.max(...R.a.map(Math.abs)) > 0.55) this.use(true); if (!input.padOn) return; if (any) audio.start();
    if (game.state === 'play' && !net.menu) { this.play(hit, was, input); return; } if (game.state !== 'boot') this.menu(hit, R, dt);
  },
  play(hit, was, I) {
    if (hit(PB.VIEW) && admin.on) { ui.admin(); return; } if (hit(PB.MENU) || hit(PB.VIEW)) { ui.togglePause(); return; }
    for (const i in PAD_PLAY) { const n = PAD_PLAY[i]; if (hit(i)) I.press(n); else if (was[i] && !(I === input ? this : I).on[i]) I.release(n); } if (game.cine) I.tap = {};
  },
  // ── メニュー ──
  items() { const s = $('s-' + ui.cur); return s ? [...s.querySelectorAll('button, input, select')].filter((e) => !e.disabled && !e.matches('[data-tab], [data-xt], [data-vt], [data-leaf], [data-at], [data-ct], [data-st], [type="color"]') && e.offsetParent !== null) : []; },
  mark(e, scroll = true) { if (this.at !== e) { if (this.at) this.at.classList.remove('at'); this.at = e; } if (!e) return; e.classList.add('at'); const p = e.closest(LISTS); this.pos = p ? [p.id, [...p.querySelectorAll('button')].indexOf(e)] : null; this.mem[ui.cur] = e; if (scroll) (e.closest('label') || e).scrollIntoView({ block: 'nearest' }); if (e.closest('#hTop') && e.matches('.pl-f')) $('hList').scrollTop = 0; this.hint(); },
  first() {
    const n = ui.cur, I = this.items().filter((e) => !e.hidden), q = (s) => I.find((e) => e.matches(s)), m = this.mem[n];
    if (n === 'admin') return q('#aList button') || I[0]; if (n === 'cmd') return I[0]; if (n === 'versus') return q('.v-chip.sel') || q('.f-chip.sel') || q('#vList .go') || q('.key') || q('#vList select') || I[0]; if (n === 'staff') return q('#stGear [aria-pressed="true"]') || q('#stGear button'); if (n === 'side') return q('[aria-pressed="true"]'); if (n === 'missions') return q('.m-row.sel') || q('.m-row') || q('[data-go="launch"]'); if (n === 'alka') return q('#xList .sel') || q('#xList button') || q('.back'); if (n === 'hangar') return q('.dots') || q('.pl-f.sel') || q('#hList .sel') || q('#hList button'); if (n === 'pause' && this.from !== 'help' && this.from !== 'settings') return q('.go'); if (n === 'settings') return I[0]; return (n !== 'result' && m && I.includes(m) && m) || q('.go') || I[0];
  },
  // 一覧が作り直されたら、同じ番目を指し直す
  fix() { if (this.scr !== ui.cur) { this.from = this.scr; this.scr = ui.cur; this.mark(this.first() || null, ui.cur !== 'result' && ui.cur !== 'help'); return; } if (this.at && this.at.isConnected && this.at.offsetParent) return; const p = this.pos && $(this.pos[0]), L = p ? [...p.querySelectorAll('button')] : []; const e = L[Math.min(L.length - 1, Math.max(0, this.pos ? this.pos[1] : 0))]; this.mark((e && !e.disabled && e) || this.first() || null); },
  hint() {
    const L = (PAD_KEYS[ui.cur] || []).map((q) => q.slice()), a = this.at; if (admin.on && L.length && !['admin', 'cmd'].includes(ui.cur)) L.push(['VIEW', '管理者']); if (a && L.length) { const f = L.find((q) => q[0] === 'A'); if (f) { if (a.matches('.m-row')) f[1] = a.matches('.sel') ? '出撃' : '選ぶ'; if (a.matches('#hList .h-row')) f[1] = { veh: 'この機体に乗る', m1: 'メインに付ける', m2: 'サブに付ける', s: '肩に付ける', up: '強化する', fin: 'この仕上げにする', set: a.matches('.empty') ? '保存する' : '呼び出す' }[ui.tab] || '付ける'; if (a.matches('.hues button, .p-chip')) f[1] = 'この色にする'; if (a.matches('.w-slot')) f[1] = 'ここを替える'; if (a.matches('.pl-f')) f[1] = 'この人を乗せる'; if (a.matches('.pl-ab')) f[1] = '養成する'; if (a.matches('.c-chip')) f[1] = '選ぶ'; if (a.matches('.dots')) f[1] = '塗る、消す'; } if (a.matches('.v-chip') && f) f[1] = 'この機体にする'; if (a.matches('.f-chip') && f) f[1] = 'この形式にする'; if (a.matches('.s-row') && f) f[1] = 'この席に移る'; if (a.matches('input[type="range"], select')) L.unshift(['LR', '変える']); }
    const s = JSON.stringify(L), K = $('keys'); if (this.hs === s) return; this.hs = s; K.replaceChildren(...L.map(([k, t]) => { const w = el('span', 'key'); w.append(padKey(k)); if (t) w.append(t); return w; }));
  },
  // 押した向きで、いちばん近い項目へ移る
  move(d) {
    const a = this.at; if (!a) return; if (a.move && a.move(d)) return; const v = d === 'up' || d === 'down', s = d === 'down' || d === 'right' ? 1 : -1; if (!v && this.change(a, s)) return;
    const at = (e) => (e.closest('.h-line') || e).getBoundingClientRect(), A = at(a), box = a.closest(LISTS), S = (x0, x1, y0, y1) => Math.max(0, y0 - x1, x0 - y1); let best = null, bc = 1e9, bf = 1e9, far = null, fc = 1e9, fp = null, fd = 1e9;
    for (const e of this.items()) {
      if (e === a) continue; const B = at(e), p = e.closest(LISTS); if (p && p !== box) { const P = p.getBoundingClientRect(), y = (B.top + B.bottom) / 2; if (y < P.top || y > P.bottom) { const q = v ? (s > 0 ? B.top - A.bottom : A.top - B.bottom) : -9; if (q >= 0 && q < fc) { fc = q; far = e; fp = p; fd = s > 0 ? P.top - A.bottom : A.top - P.bottom; } continue; } }
      const f = v ? (s > 0 ? B.top - A.bottom : A.top - B.bottom) : s > 0 ? B.left - A.right : A.left - B.right; if (f < -8) continue; const g = v ? S(A.left, A.right, B.left, B.right) : S(A.top, A.bottom, B.top, B.bottom), m = v ? Math.abs(A.left - B.left) : Math.abs(A.top + A.bottom - B.top - B.bottom) / 2, c = Math.max(0, f) + g * 3 + m * 0.12 + (box && v && p !== box ? 4000 : 0); if (c < bc) { bc = c; bf = f; best = e; }
    }
    // 横に並んだメニューでも、上下で順に送れるようにする
    if (!best && v && a.closest('.menu, .m-btn')) { const I = this.items(); best = I[I.indexOf(a) + s]; }
    // となりの一覧の中身が、まだスクロールの先に隠れているときは、そこへ送る
    if (far && (!best || (fd < bf && !fp.contains(best)))) best = far;
    if (!best) return; this.mark(best); if (best.matches('.pick') || (best.matches('.m-row') && !best.matches('.sel'))) { best.click(); this.fix(); } else audio.sfx('ui', null, 0.45);
  },
  change(a, s, turn) {
    const fire = (n) => a.dispatchEvent(new Event(n, { bubbles: true }));
    if (a.matches('input[type="range"]')) { const v = clamp(+a.value + s, +a.min, +a.max); if (v !== +a.value) { a.value = v; fire('input'); if (a.id !== 'o-se') audio.sfx('ui', null, 0.45); } return true; }
    if (a.matches('select')) { const n = a.options.length, i = turn ? (a.selectedIndex + 1) % n : clamp(a.selectedIndex + s, 0, n - 1); if (i !== a.selectedIndex) { a.selectedIndex = i; fire('change'); audio.sfx('ui'); } return true; }
    if (a.matches('input[type="checkbox"]')) { a.click(); audio.sfx('ui'); if (a.id === 'o-rumble' && a.checked) this.rumble(0.9); return true; } return false;
  },
  menu(hit, R, dt) {
    if (!ui.cur || ui.cur === 'load') return; if (ui.mg) { ui.mgPad(this.on, hit, this.mv); return; } this.fix(); const s = $('s-' + ui.cur), n = ui.cur, go = (q) => { const b = s.querySelector(q); if (b) b.click(); }, sc = (this.at && this.at.closest('.scroll')) || s.querySelector('.scroll');
    // 右スティックで読み進める。操作の説明は、左スティックと十字キーでも動く
    const x = R.a[0], y = R.a[1], o = this.on, up = o[PB.UP] || (y < -0.55 && -y > Math.abs(x)), dn = o[PB.DOWN] || (y > 0.55 && y > Math.abs(x)), lf = o[PB.LEFT] || (x < -0.55 && -x >= Math.abs(y)), rt = o[PB.RIGHT] || (x > 0.55 && x >= Math.abs(y)); if (sc) { const v = this.lk.y + (n === 'help' ? dn - up : 0); if (v) sc.scrollTop += v * 900 * dt; }
    const d = n === 'help' ? '' : up ? 'up' : dn ? 'down' : lf ? 'left' : rt ? 'right' : ''; if (d !== this.dir) { this.dir = d; this.rep = 0.36; if (d) this.move(d); } else if (d && (this.rep -= dt) <= 0) { this.rep = 0.1; this.move(d); }
    if (hit(PB.A)) { const a = this.at; if (n === 'help') go('[data-go="over-back"]'); else if (!a) return; else if (a.matches('.pick')) go('#sideGo'); else if (a.matches('.m-row.sel')) go('[data-go="launch"]'); else if (a.flip) a.flip(); else if (a.matches('input[type="text"]')) a.focus(); else if (!a.matches('input, select') || !this.change(a, 1, true)) a.click(); return; }
    if (hit(PB.B)) { if (n === 'pause') { audio.sfx('ui'); ui.resume(); } else if (n === 'result') go('[data-go="missions"]'); else if (n === 'versus-end') go('[data-go="versus"]'); else go('.back, [data-go$="-back"]'); return; }
    if (hit(PB.MENU)) { if (n === 'pause') { audio.sfx('ui'); ui.resume(); } else if (n === 'title') go('.go'); return; }
    if (admin.on && hit(PB.VIEW)) { ui.admin(); return; } if (n === 'title' && [PB.LB, PB.RB, PB.LT, PB.RT].every((i) => o[i])) { if ((this.quad = (this.quad || 0) + dt) > 0.8) { this.quad = -99; ui.secret(); return; } } else this.quad = 0;
    // ロビーでは、LB か RB を離したときに機体を替える。4つ同時押しの途中では替えない
    if (n === 'title') { const l = o[PB.LB], r = o[PB.RB]; if (l || r) { this.lbT = l && r || o[PB.LT] || o[PB.RT] ? 0 : this.lbT ?? (l ? -1 : 1); } else { const q = this.lbT; this.lbT = null; if (q) { ui.turn(q); this.hint(); } } return; }
    if (n === 'missions' && hit(PB.Y)) { go('[data-go="hangar"]'); return; } if (!['hangar', 'alka', 'versus', 'admin', 'missions', 'staff'].includes(n)) return; if ((n === 'hangar' || n === 'versus') && hit(PB.X)) { go('#hTry, #vGo'); return; }
    const t = hit(PB.RB) ? 1 : hit(PB.LB) ? -1 : 0; if (t && n === 'hangar') { ui.stepTab(t); this.mark(this.first() || null); } else if (t) { const T = [...s.querySelectorAll('[data-tab], [data-xt], [data-vt], [data-at], [data-ct], [data-st]')].filter((b) => !b.hidden), i = T.findIndex((b) => b.getAttribute('aria-selected') === 'true'); T[(i + t + T.length) % T.length].click(); this.mark(this.first() || null); }
  },
  // ── 振動。強さは画面の揺れと同じ数字で受け取る ──
  rumble(k, s = game.seat) {
    if (!save.opt.rumble || k < 0.05) return; k = Math.min(1, k); if (s.buzzT > 0 && k <= s.buzz + 0.05) return; const g = this.of(s), v = g && g.vibrationActuator; if (!v || !v.playEffect) return; const ms = 70 + k * 230; s.buzz = k; s.buzzT = ms / 1000;
    try { const r = v.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: k * k * 0.9, weakMagnitude: Math.min(1, k * 0.9 + 0.08) }); if (r && r.catch) r.catch(() => {}); } catch (_) { /* 振動のない機種 */ }
  },
  // その席の人が使っているコントローラー
  of(s) { return game.duo ? (s.inp.dev === 'pad' && this.list().find((g) => g.index === s.inp.pad)) || null : input.padOn ? this.raw() : null; },
  still() { for (const s of game.seats) { s.buzzT = 0; const g = this.of(s), v = g && g.vibrationActuator; try { if (v && v.reset) { const r = v.reset(); if (r && r.catch) r.catch(() => {}); } } catch (_) { /* 同上 */ } } },
};
// ボタンの絵。戦闘中の案内と、画面下の案内で同じものを使う
function padKey(k) { const e = el('kbd', 'pk pk-' + k.toLowerCase(), k === 'LR' || k === 'VIEW' ? '' : k); if (k === 'LR') e.setAttribute('aria-label', '左右'); if (k === 'VIEW') e.setAttribute('aria-label', '表示ボタン'); return e; }
