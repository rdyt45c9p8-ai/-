'use strict';
/* 操作: タッチ / キーボード / マウス */
{
  const I = AK.input = { x: 0, y: 0, fire: false, boost: false, tap: {}, touch: matchMedia('(pointer: coarse)').matches, on: false, sens: 1, invert: false, stickEl: null, knobEl: null };
  const keys = {}, btn = {}; let stick = null, mouse = null, mfire = false;
  const game = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, Tab: 1 };
  const map = { KeyE: 'sec', KeyQ: 'spc', KeyC: 'evade', KeyR: 'next', KeyF: 'alt', Tab: 'next', Escape: 'pause', KeyP: 'pause' };
  addEventListener('keydown', e => { if (!I.on) return; if (game[e.code] || map[e.code]) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1; mouse = e.code.startsWith('Arrow') || 'WASD'.includes(e.code.slice(3)) ? null : mouse; if (map[e.code]) I.tap[map[e.code]] = 1; });
  addEventListener('keyup', e => { keys[e.code] = 0; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0; mfire = false; stick = null; for (const k in btn) btn[k] = 0; });
  I.reset = () => { for (const k in keys) keys[k] = 0; for (const k in btn) btn[k] = 0; I.tap = {}; stick = null; mouse = null; mfire = false; I.x = I.y = 0; knob(0, 0, false); };
  const R = 58;
  function knob(x, y, live, px, py) { const s = I.stickEl, k = I.knobEl; if (!s) return; if (live && px !== undefined) { s.style.left = px + 'px'; s.style.top = py + 'px'; s.style.bottom = 'auto'; } if (!live) { s.style.left = s.style.top = s.style.bottom = ''; } s.classList.toggle('live', live); k.style.transform = `translate(${x}px,${y}px)`; }
  I.bind = (pad, buttons) => {
    pad.addEventListener('pointerdown', e => { if (!I.on) return; AK.audio.start(); if (e.pointerType === 'mouse') { if (e.button === 0) mfire = true; if (e.button === 2) I.tap.sec = 1; return; } I.touch = true; if (stick) return; e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { /* なくてもよい */ } stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; knob(0, 0, true, e.clientX, e.clientY); });
    pad.addEventListener('pointermove', e => { if (!I.on) return; if (e.pointerType === 'mouse') { const r = pad.getBoundingClientRect(), m = Math.min(r.width, r.height) * .42; mouse = { x: (e.clientX - r.left - r.width / 2) / m, y: (e.clientY - r.top - r.height / 2) / m }; return; } if (!stick || stick.id !== e.pointerId) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy); if (l > R) { const q = (l - R) / l; stick.x += dx * q; stick.y += dy * q; dx *= R / l; dy *= R / l; knob(dx, dy, true, stick.x, stick.y); } else knob(dx, dy, true); stick.dx = dx / R; stick.dy = dy / R; });
    const end = e => { if (e.pointerType === 'mouse') { mfire = false; return; } if (stick && stick.id === e.pointerId) { stick = null; knob(0, 0, false); } };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); pad.addEventListener('contextmenu', e => e.preventDefault());
    for (const b of buttons) { const k = b.dataset.act; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AK.audio.start(); btn[k] = 1; I.tap[k] = 1; b.classList.add('on'); }); const u = () => { btn[k] = 0; b.classList.remove('on'); }; for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, u); b.addEventListener('contextmenu', e => e.preventDefault()); }
  };
  I.poll = () => {
    let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (stick) { const c = v => Math.sign(v) * Math.pow(Math.abs(v), 1.35); x = c(stick.dx); y = c(stick.dy); } else if (!x && !y && mouse) { const c = v => { const a = Math.max(0, Math.min(1, Math.abs(v)) - .07) / .93; return Math.sign(v) * Math.pow(a, 1.3); }; x = c(mouse.x); y = c(mouse.y); }
    I.x = AK.clamp(x * I.sens, -1, 1); I.y = AK.clamp(y * I.sens * (I.invert ? -1 : 1), -1, 1);
    I.fire = !!(keys.Space || btn.fire || mfire); I.boost = !!(keys.ShiftLeft || keys.ShiftRight || btn.boost);
  };
  I.take = k => { const v = I.tap[k]; I.tap[k] = 0; return !!v; };
}
