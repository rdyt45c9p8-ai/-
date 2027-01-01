// ───────── 操作：キーボードとマウス・タッチ（コントローラーは 12b-pad.js） ─────────
// 1台のキーボードを2人で使うときの割り当て。変えるときは 16b-setup.js の説明も直す
const SHARED = {
  keyL: { KeyW: '', KeyA: '', KeyS: '', KeyD: '', KeyF: 'fire', KeyG: 'melee', ShiftLeft: 'dash', Space: 'jump', KeyE: 'guard', KeyR: 'awaken', KeyQ: 'sub', KeyC: 'pod', Tab: 'next' },
  keyR: { ArrowUp: '', ArrowLeft: '', ArrowDown: '', ArrowRight: '', KeyK: 'fire', KeyL: 'melee', ShiftRight: 'dash', Enter: 'jump', KeyI: 'guard', KeyO: 'awaken', KeyJ: 'sub', KeyU: 'pod', Slash: 'next' },
};
// 押したまま指をずらすと、向きも変えられるボタン
const AIMS = ['fire', 'sub', 'pod'];
const input = {
  keys: {}, mx: 0, mz: 0, lx: 0, ly: 0, hold: {}, tap: {}, touch: isTouch, stick: null, look: null, locked: false, padOn: false,
  press(n) { if (!this.hold[n]) this.tap[n] = true; this.hold[n] = true; },
  release(n) { this.hold[n] = false; },
  reset() { this.keys = {}; this.hold = {}; this.tap = {}; this.lx = this.ly = 0; if (this.stick) { this.stick = null; this.get('#stick').classList.remove('on'); } this.look = null; this.sx = this.sy = 0; },
  root: $('play'), flip: false, dev: '', map: null, get(q) { return this.root.querySelector(q); },
  init() {
    const MAP = (this.keyMap = { ShiftLeft: 'dash', ShiftRight: 'dash', Space: 'jump', KeyF: 'melee', KeyQ: 'sub', Digit1: 'fire', Digit2: 'sub', Digit3: 'pod', KeyE: 'guard', KeyR: 'awaken', KeyC: 'pod', KeyX: 'pod', Tab: 'next', KeyJ: 'fire', KeyK: 'melee' });
    addEventListener('keydown', (e) => { audio.start(); if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) ui.togglePause(); return; } if (game.state !== 'play') return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (game.duo) { for (const { inp: I } of game.seats) if (I.map && e.code in I.map) { I.keys[e.code] = true; if (I.map[e.code] && !e.repeat) I.press(I.map[e.code]); } return; } this.setTouch(false); this.keys[e.code] = true; if (MAP[e.code] && !e.repeat) this.press(MAP[e.code]); });
    addEventListener('keyup', (e) => { for (const { inp: I } of game.seats) { const M = game.duo ? I.map : MAP; I.keys[e.code] = false; if (M && M[e.code]) I.release(M[e.code]); } });
    addEventListener('blur', () => { this.resetAll(); if (game.state === 'play' && !net.playing) ui.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (game.state === 'play' && !net.playing) ui.pause(); if (audio.ctx) audio.ctx.suspend(); } else if (audio.ctx) audio.ctx.resume().catch(() => {}); });
    // マウス。2人対戦では、キーボードとマウスを選んだ人が使う
    const who = () => (game.duo ? (game.seats.find((q) => q.inp.dev === 'key') || {}).inp : this.touch ? null : this);
    addEventListener('mouseup', (e) => { const I = who() || this; if (e.button === 0) I.release('fire'); if (e.button === 2) I.release('sub'); if (e.button === 1) I.release('next'); });
    addEventListener('mousemove', (e) => { const I = who(); if (!I || game.state !== 'play') return; if (this.locked || e.buttons || !document.pointerLockElement) { I.lx += clamp(e.movementX, -90, 90) * 0.0022; I.ly += clamp(e.movementY, -90, 90) * 0.0018; } });
    this.mouse = (P) => {
      P.addEventListener('mousedown', (e) => { const I = who(); if (!I) return; audio.start(); if (game.state !== 'play') return; if (!this.locked && P.requestPointerLock) { try { const r = P.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) { /* 使えない環境ではそのまま動かす */ } } if (e.button === 0) I.press('fire'); if (e.button === 2) I.press('sub'); if (e.button === 1) { e.preventDefault(); I.press('next'); } });
    };
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = !!document.pointerLockElement; if (was && !this.locked && game.state === 'play' && !this.freeing) ui.pause(); this.freeing = false; });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('pointermove', (e) => { for (const s of game.seats) s.inp.moved(e); }); const up = (e) => { for (const s of game.seats) s.inp.lifted(e); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    this.bind($('play'), () => game.seats[0].inp); this.setTouch(isTouch);
    for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());
  },
  // 画面の表示1つに、指の操作をつなぐ。who() は、いまその画面を使っている人の入力を返す。左半分は移動、右半分は視点
  bind(root, who) {
    const P = root.querySelector('#pad'); this.mouse(P);
    P.addEventListener('pointerdown', (e) => { const I = who(); if (e.pointerType === 'mouse' || I.dev && I.dev !== 'touch') return; audio.start(); I.setTouch(true); if (game.state !== 'play') return; e.preventDefault(); const q = I.at(e); if ((save.opt.lefty && !I.dev ? q.x > root.clientWidth * 0.54 : q.x < root.clientWidth * 0.46) && !I.stick) { const s = I.get('#stick'); I.stick = { id: e.pointerId, x: q.x, y: q.y }; s.style.left = q.x + 'px'; s.style.top = q.y + 'px'; s.classList.add('on'); I.knob(0, 0); } else if (!I.look) I.look = { id: e.pointerId, x: q.x, y: q.y }; });
    for (const b of root.querySelectorAll('[data-act]')) this.button(b, who); for (const t of ['touchstart', 'touchmove']) root.addEventListener(t, (e) => { if (e.cancelable && !e.target.closest('#btnPause')) e.preventDefault(); }, { passive: false });
  },
  // 画面の中での位置。逆さの画面では上下左右を入れ替える
  at(e) { if (!this.dev) return { x: e.clientX, y: e.clientY }; const r = this.root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return this.flip ? { x: r.width - x, y: r.height - y } : { x, y }; },
  moved(e) {
    const S = this.stick, L = this.look; if (S && e.pointerId === S.id) { const p = this.at(e); let x = p.x - S.x, y = p.y - S.y; const l = hyp(x, y), M = 56; if (l > M) { const over = l - M; S.x += (x / l) * over; S.y += (y / l) * over; x *= M / l; y *= M / l; const s = this.get('#stick'); s.style.left = S.x + 'px'; s.style.top = S.y + 'px'; } this.knob(x, y); const k = Math.max(0, hyp(x, y) - 7) / (M - 7), a = hyp(x, y) || 1; this.sx = (x / a) * k; this.sy = (-y / a) * k; }
    if (L && e.pointerId === L.id) this.turn(L, this.at(e));
  },
  turn(o, p) { this.lx += (p.x - o.x) * 0.0062; this.ly += (p.y - o.y) * 0.0044; o.x = p.x; o.y = p.y; },
  lifted(e) { if (this.stick && e.pointerId === this.stick.id) { this.stick = null; this.sx = this.sy = 0; this.get('#stick').classList.remove('on'); } if (this.look && e.pointerId === this.look.id) this.look = null; },
  button(b, who) {
    const n = b.dataset.act; let last = null; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const I = who(); audio.start(); I.setTouch(e.pointerType !== 'mouse' || I.touch); I.press(n); b.classList.add('down'); last = { id: e.pointerId, ...I.at(e) }; try { b.setPointerCapture(e.pointerId); } catch (_) { /* 古い端末 */ } });
    b.addEventListener('pointermove', (e) => { const I = who(); if (last && e.pointerId === last.id && AIMS.includes(n)) I.turn(last, I.at(e)); }); const off = (e) => { if (last && e.pointerId !== last.id) return; last = null; who().release(n); b.classList.remove('down'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  },
  // 2人対戦で1人が使う入力。dev は touch、key、keyL、keyR、pad0 など
  sub(dev, root) { const I = Object.create(this), M = SHARED[dev]; Object.assign(I, { root, dev: dev.startsWith('pad') ? 'pad' : dev, pad: +dev.slice(3) || 0, keys: {}, hold: {}, tap: {}, on: [], mv: { x: 0, y: 0 }, lk: { x: 0, y: 0 }, lx: 0, ly: 0, sx: 0, sy: 0, stick: null, look: null, touch: dev === 'touch', padOn: false, setTouch() {}, map: M || (dev === 'key' ? { KeyW: '', KeyA: '', KeyS: '', KeyD: '', ArrowUp: '', ArrowDown: '', ArrowLeft: '', ArrowRight: '', ...this.keyMap } : null) }); return I; },
  resetAll() { this.reset(); for (const s of game.seats) s.inp.reset(); },
  setTouch(v) { this.touch = v; this.mode(); },
  // 画面に出すボタンの種類を切り替える
  mode() { const c = document.body.classList, one = !(game.duo && game.state === 'play'); c.toggle('touch', one && this.touch && !this.padOn); c.toggle('pad', one && this.padOn); if (this.padOn && this.stick) { this.stick = null; $('stick').classList.remove('on'); } },
  // 操作の説明文を、いま使っている操作に合わせて選ぶ
  how(touch, key, padText) { return this.padOn ? padText : this.touch ? touch : key; },
  knob(x, y) { this.get('#knob').style.transform = `translate(${x}px,${y}px)`; },
  free() { if (document.pointerLockElement) { this.freeing = true; document.exitPointerLock(); } },
  // カメラの向きを基準にした入力を機体へ渡す
  apply(m, dt) {
    const k = this.keys, c = m.ctrl, H = this.hold, t = this.tap; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); if (this.stick) { x = this.sx || 0; y = this.sy || 0; } const G = this.dev === 'pad' ? this : this.padOn ? pad : null; if (G) { const g = G.mv, q = G.lk; if (g.x || g.y) { x = g.x; y = g.y; } this.lx += q.x * 2.9 * dt; this.ly += q.y * 1.9 * dt; }
    const l = hyp(x, y); if (l > 1) { x /= l; y /= l; } const s = Math.sin(game.camYaw), q = Math.cos(game.camYaw); m.resetCtrl(); c.mx = s * y - q * x; c.mz = q * y + s * x; c.fire = !!(H.fire || t.fire); c.melee = !!t.melee; c.dash = !!t.dash; c.boost = !!H.dash; c.jump = !!(H.jump || t.jump); c.guard = !!H.guard; c.awaken = !!t.awaken; if (save.opt.auto && this.touch && !this.padOn && !this.dev && m.tgt && m.tgt.alive) { const dx = m.tgt.pos.x - m.pos.x, dz = m.tgt.pos.z - m.pos.z; if (hyp(dx, dz) < 240 && Math.abs(angDiff(game.camYaw, Math.atan2(dx, dz))) < 0.4 && game.time % 1.4 < 1.15) c.fire = true; } c.sub = !!(H.sub || t.sub); c.pod = !!t.pod; c.podH = !!(H.pod || t.pod); if (t.next) game.nextTarget(); this.tap = {};
  },
};
