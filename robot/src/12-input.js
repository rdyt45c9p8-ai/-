// ───────── 操作：キーボードとマウス・タッチ（コントローラーは 12b-pad.js） ─────────
const input = {
  keys: {}, mx: 0, mz: 0, lx: 0, ly: 0, hold: {}, tap: {}, touch: isTouch, stick: null, look: null, locked: false, padOn: false,
  press(n) { if (!this.hold[n]) this.tap[n] = true; this.hold[n] = true; },
  release(n) { this.hold[n] = false; },
  reset() { this.keys = {}; this.hold = {}; this.tap = {}; this.lx = this.ly = 0; if (this.stick) { this.stick = null; $('stick').classList.remove('on'); } this.look = null; },
  init() {
    const MAP = { ShiftLeft: 'dash', ShiftRight: 'dash', Space: 'jump', KeyF: 'melee', KeyQ: 'swap', Digit1: 'w0', Digit2: 'w1', Digit3: 'w2', Digit4: 'w3', Digit5: 'w4', KeyE: 'guard', KeyR: 'awaken', KeyC: 'pod', KeyX: 'pod', Tab: 'next', KeyJ: 'fire', KeyK: 'melee' };
    addEventListener('keydown', (e) => { audio.start(); if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) ui.togglePause(); return; } if (game.state !== 'play') return; if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); this.setTouch(false); this.keys[e.code] = true; if (MAP[e.code] && !e.repeat) this.press(MAP[e.code]); });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; if (MAP[e.code]) this.release(MAP[e.code]); });
    addEventListener('blur', () => { this.reset(); if (game.state === 'play') ui.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (game.state === 'play') ui.pause(); if (audio.ctx) audio.ctx.suspend(); } else if (audio.ctx) audio.ctx.resume().catch(() => {}); });
    const P = $('pad');
    // マウス
    P.addEventListener('mousedown', (e) => { if (this.touch) return; audio.start(); if (game.state !== 'play') return; if (!this.locked && P.requestPointerLock) { try { const r = P.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) { /* 使えない環境ではそのまま動かす */ } } if (e.button === 0) this.press('fire'); if (e.button === 2) this.press('melee'); if (e.button === 1) { e.preventDefault(); this.press('next'); } });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.release('fire'); if (e.button === 2) this.release('melee'); if (e.button === 1) this.release('next'); });
    addEventListener('mousemove', (e) => { if (this.touch || game.state !== 'play') return; if (this.locked || e.buttons || !document.pointerLockElement) { this.lx += clamp(e.movementX, -90, 90) * 0.0022; this.ly += clamp(e.movementY, -90, 90) * 0.0018; } });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = !!document.pointerLockElement; if (was && !this.locked && game.state === 'play' && !this.freeing) ui.pause(); this.freeing = false; });
    addEventListener('contextmenu', (e) => e.preventDefault()); P.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > 20 && performance.now() - (this.wh || 0) > 90) { this.wh = performance.now(); const n = e.deltaY > 0 ? 'swap' : 'back'; this.press(n); this.release(n); } }, { passive: true });
    // タッチ：左半分は移動、右半分は視点
    P.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; audio.start(); this.setTouch(true); if (game.state !== 'play') return; e.preventDefault(); if (e.clientX < innerWidth * 0.46 && !this.stick) { const s = $('stick'); this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('on'); this.knob(0, 0); } else if (!this.look) this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    addEventListener('pointermove', (e) => { const S = this.stick, L = this.look; if (S && e.pointerId === S.id) { let x = e.clientX - S.x, y = e.clientY - S.y; const l = hyp(x, y), M = 56; if (l > M) { const over = l - M; S.x += (x / l) * over; S.y += (y / l) * over; x *= M / l; y *= M / l; const s = $('stick'); s.style.left = S.x + 'px'; s.style.top = S.y + 'px'; } this.knob(x, y); const k = Math.max(0, hyp(x, y) - 7) / (M - 7), a = hyp(x, y) || 1; this.sx = (x / a) * k; this.sy = (-y / a) * k; } if (L && e.pointerId === L.id) { this.lx += (e.clientX - L.x) * 0.0062; this.ly += (e.clientY - L.y) * 0.0044; L.x = e.clientX; L.y = e.clientY; } });
    const up = (e) => { if (this.stick && e.pointerId === this.stick.id) { this.stick = null; this.sx = this.sy = 0; $('stick').classList.remove('on'); } if (this.look && e.pointerId === this.look.id) this.look = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    for (const b of document.querySelectorAll('[data-act]')) this.button(b);
    for (const t of ['touchstart', 'touchmove']) $('play').addEventListener(t, (e) => { if (e.cancelable && !e.target.closest('#btnPause')) e.preventDefault(); }, { passive: false }); for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault()); this.setTouch(isTouch);
  },
  button(b) { const n = b.dataset.act; let last = null; b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); audio.start(); this.setTouch(e.pointerType !== 'mouse' || this.touch); this.press(n); b.classList.add('down'); last = [e.pointerId, e.clientX, e.clientY]; try { b.setPointerCapture(e.pointerId); } catch (_) { /* 古い端末 */ } }); b.addEventListener('pointermove', (e) => { if (last && e.pointerId === last[0] && n === 'fire') { this.lx += (e.clientX - last[1]) * 0.0062; this.ly += (e.clientY - last[2]) * 0.0044; last[1] = e.clientX; last[2] = e.clientY; } }); const off = (e) => { if (last && e.pointerId !== last[0]) return; last = null; this.release(n); b.classList.remove('down'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); },
  setTouch(v) { this.touch = v; this.mode(); },
  // 画面に出すボタンの種類を切り替える
  mode() { const c = document.body.classList; c.toggle('touch', this.touch && !this.padOn); c.toggle('pad', this.padOn); if (this.padOn && this.stick) { this.stick = null; $('stick').classList.remove('on'); } },
  // 操作の説明文を、いま使っている操作に合わせて選ぶ
  how(touch, key, padText) { return this.padOn ? padText : this.touch ? touch : key; },
  knob(x, y) { $('knob').style.transform = `translate(${x}px,${y}px)`; },
  free() { if (document.pointerLockElement) { this.freeing = true; document.exitPointerLock(); } },
  // カメラの向きを基準にした入力を機体へ渡す
  apply(m, dt) {
    const k = this.keys, c = m.ctrl, H = this.hold, t = this.tap; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); if (this.stick) { x = this.sx || 0; y = this.sy || 0; } if (this.padOn) { const g = pad.mv, q = pad.lk; if (g.x || g.y) { x = g.x; y = g.y; } this.lx += q.x * 2.9 * dt; this.ly += q.y * 1.9 * dt; }
    const l = hyp(x, y); if (l > 1) { x /= l; y /= l; } const s = Math.sin(game.camYaw), q = Math.cos(game.camYaw); m.resetCtrl(); c.mx = s * y - q * x; c.mz = q * y + s * x; c.fire = !!(H.fire || t.fire); c.melee = !!t.melee; c.dash = !!t.dash; c.boost = !!H.dash; c.jump = !!(H.jump || t.jump); c.guard = !!H.guard; c.awaken = !!t.awaken; c.pod = !!t.pod; if (t.next) game.nextTarget(); const n = m.arms.length; if (t.swap) c.arm = (m.sel + 1) % n; if (t.back) c.arm = (m.sel + n - 1) % n; for (let i = 0; i < n; i++) if (t['w' + i]) c.arm = i; this.tap = {};
  },
};
