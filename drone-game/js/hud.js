'use strict';
/* 戦闘中の照準・標的マーカー・レーダー・ダメージ数字(2Dキャンバス) */
{
  const V3 = THREE.Vector3, p = new V3(), q = new V3(), F = '"Roboto Condensed","M PLUS 1p","Hiragino Sans",sans-serif';
  AK.Hud = class {
    constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); }
    resize() { const d = Math.min(2, devicePixelRatio || 1), w = this.cv.clientWidth, h = this.cv.clientHeight; this.w = w; this.h = h; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.g.setTransform(d, 0, 0, d, 0, 0); }
    proj(v, cam) { p.copy(v).applyMatrix4(cam.matrixWorldInverse); const b = p.z > -1; p.applyMatrix4(cam.projectionMatrix); return { x: (p.x * .5 + .5) * this.w, y: (-p.y * .5 + .5) * this.h, b }; }
    line(c, w, f) { const g = this.g; g.beginPath(); f(g); g.strokeStyle = 'rgba(10,16,22,.55)'; g.lineWidth = w + 2.2; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    text(t, x, y, s, c, al = 'center', w = 700) { const g = this.g; g.font = `${w} ${s}px ${F}`; g.textAlign = al; g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,16,22,.72)'; g.lineWidth = s > 18 ? 4.5 : 3.2; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); }
    clear() { this.g.clearRect(0, 0, this.w, this.h); }
    draw(B, dt) {
      const g = this.g, { w, h } = this, cam = B.cam, P = B.P, tall = w < h; this.clear(); cam.updateMatrixWorld();
      if (B.hurt > .01) { const r = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .32, w / 2, h / 2, Math.hypot(w, h) * .56); r.addColorStop(0, 'rgba(185,40,40,0)'); r.addColorStop(1, `rgba(200,36,30,${B.hurt * .62})`); g.fillStyle = r; g.fillRect(0, 0, w, h); }
      if (B.P.boostK > .25 && P.alive) { g.strokeStyle = `rgba(255,255,255,${(B.P.boostK - .25) * .3})`; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, r = Math.min(w, h) * (.42 + Math.random() * .3), l = 24 + Math.random() * 60; g.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); g.lineTo(w / 2 + Math.cos(a) * (r + l), h / 2 + Math.sin(a) * (r + l)); } g.stroke(); }
      if (B.state === 'intro') return;
      if (P.alive && B.state === 'play') {
        // 照準
        const c = this.proj(q.copy(P.dir).multiplyScalar(620).add(P.pos), cam), ok = B.aimOk, col = ok ? '#ffd24a' : '#ffffff'; this.rx = c.x; this.ry = c.y;
        this.line(col, 1.6, k => { k.arc(c.x, c.y, 17, 0, 7); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, r = ok ? 12 : 21; k.moveTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); k.lineTo(c.x + Math.cos(a) * (r + 9), c.y + Math.sin(a) * (r + 9)); } }); g.fillStyle = col; g.fillRect(c.x - 1.2, c.y - 1.2, 2.4, 2.4);
        if (B.hm > 0) this.line('#ff6a4a', 2.2, k => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; k.moveTo(c.x + Math.cos(a) * 7, c.y + Math.sin(a) * 7); k.lineTo(c.x + Math.cos(a) * 14, c.y + Math.sin(a) * 14); } });
        if (B.tgt && B.lead && B.tgt.alive) { const l = this.proj(B.lead, cam), t = this.proj(B.aimPt(B.tgt, q), cam); if (!l.b && !t.b) { g.setLineDash([4, 4]); this.line('rgba(255,210,74,.7)', 1, k => { k.moveTo(t.x, t.y); k.lineTo(l.x, l.y); }); g.setLineDash([]); this.line('#ffd24a', 1.8, k => { k.moveTo(l.x, l.y - 7); k.lineTo(l.x + 7, l.y); k.lineTo(l.x, l.y + 7); k.lineTo(l.x - 7, l.y); k.closePath(); }); } }
        // 予備の輪: 次の副武装まで
      }
      // 敵
      const mark = (e, col, label, main) => {
        const s = this.proj(e.pos, cam), d = e.pos.distanceTo(P.pos), m = 34, top = tall ? 150 : 74, bot = tall ? 300 : 40; let x = s.x, y = s.y;
        if (s.b || x < m || x > w - m || y < top || y > h - bot) {
          if (!main && (e.kind === 'tgt' || (e.kind === 'air' && d > 700))) return; let dx = x - w / 2, dy = y - h / 2; if (s.b) { dx = -dx; dy = -dy; if (Math.abs(dx) < 1 && Math.abs(dy) < 1) dy = 1; } const a = Math.atan2(dy, dx), R = Math.min((w / 2 - 30) / Math.abs(Math.cos(a) + 1e-6), (h / 2 - (tall ? 190 : 62)) / Math.abs(Math.sin(a) + 1e-6)); x = w / 2 + Math.cos(a) * R; y = h / 2 + Math.sin(a) * R - (tall ? 40 : 0);
          g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); const z = main ? 13 : 8; g.moveTo(z, 0); g.lineTo(-z * .6, z * .7); g.lineTo(-z * .25, 0); g.lineTo(-z * .6, -z * .7); g.closePath(); g.fillStyle = col; g.strokeStyle = 'rgba(10,16,22,.7)'; g.lineWidth = 2.4; g.stroke(); g.fill(); g.restore(); if (main) this.text(Math.round(d) + 'm', x, y + 27, 12, col); return;
        }
        const pr = h / (2 * Math.tan(cam.fov * Math.PI / 360)) / d, z = AK.clamp(e.size * .55 * pr, main ? 15 : 9, 150);
        if (main) {
          const l = z * .5; if (e.kind !== 'ring') this.line(col, 2, k => { for (const a of [-1, 1]) for (const b of [-1, 1]) { k.moveTo(x + a * z, y + b * (z - l)); k.lineTo(x + a * z, y + b * z); k.lineTo(x + a * (z - l), y + b * z); } });
          if (e === B.tgt && B.lock > 0 && B.lock < 1) this.line('#fff', 1.6, k => k.arc(x, y, z + 10 + (1 - B.lock) * 30, -1.57, -1.57 + B.lock * 6.283)); if (e === B.tgt && B.lock >= 1) { this.line('#ff5a3c', 1.8, k => { k.moveTo(x, y - z - 9); k.lineTo(x + z + 9, y); k.lineTo(x, y + z + 9); k.lineTo(x - z - 9, y); k.closePath(); }); this.text('LOCK', x + z + 13, y + 4, 12, '#ff8a6a', 'left'); }
          this.text(label, x, y - z - (B.lock >= 1 ? 20 : 15), 13, col); this.text(Math.round(d) + 'm', x, y + z + (B.lock >= 1 ? 25 : 17), 12, '#fff');
        } else { g.fillStyle = col; g.strokeStyle = 'rgba(10,16,22,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - z - 3); g.lineTo(x - 5, y - z - 11); g.lineTo(x + 5, y - z - 11); g.closePath(); g.stroke(); g.fill(); }
        if ((main || e.seen > 0 || !e.team) && e.kind !== 'boss' && e.kind !== 'ring') { const bw = AK.clamp(z * 1.7, 34, 84), by = y - z - (main ? 9 : 19) + (main ? 0 : 0); g.fillStyle = 'rgba(10,16,22,.7)'; g.fillRect(x - bw / 2 - 1, by - 1, bw + 2, 6); g.fillStyle = e.team ? '#ff6a45' : '#59d8f0'; g.fillRect(x - bw / 2, by, bw * AK.clamp(e.hp / e.max, 0, 1), 4); }
      };
      for (const e of B.E) { if (!e.alive || e.hide || e === B.tgt) continue; mark(e, e.ace ? '#ffc24a' : '#ff6a45', e.spec.id); }
      const goal = B.range && B.range.goal; if (goal) mark(goal, '#ffd24a', `輪 ${B.range.next + 1}`, true);
      for (const a of B.A) { if (a === P || !a.alive) continue; if (a === B.prot) mark(a, '#59e0b0', a.label, true); else if (B.cap && a === B.cap.C) { const d = a.pos.distanceTo(P.pos); if (d > 160) mark({ pos: a.pos, size: a.size * .4, kind: 'ring', team: 0 }, '#9fe9ff', '空母', true); } else { const s = this.proj(a.pos, cam); if (!s.b) { this.text('僚機' + a.wing, s.x, s.y - 20, 11, '#9fe9ff'); } } }
      if (B.tgt && B.tgt.alive && P.alive) mark(B.tgt, '#ffd24a', (B.tgt.kind === 'tgt' ? B.tgt.spec.name : B.tgt.spec.id) + (B.tgt.ace ? ' エース' : ''), true);
      if (B.boss && B.boss.alive) for (const z of B.boss.parts) { if (z.hp <= 0) continue; const s = this.proj(z.pos, cam); if (s.b) continue; const k = z.hp / z.max; this.line(z.flash > 0 ? '#fff' : '#ffb02e', 2, c => c.arc(s.x, s.y, 9, -1.57, -1.57 + k * 6.283)); }
      // ミサイル接近
      if (B.warn > 0) for (const m of B.mis) if (m.team && m.tgt === P) { const s = this.proj(m.p, cam); let dx = s.x - w / 2, dy = s.y - h / 2; if (s.b) { dx = -dx; dy = -dy; } const a = Math.atan2(dy, dx), R = Math.min(w, h) * .33, x = w / 2 + Math.cos(a) * R, y = h / 2 + Math.sin(a) * R; g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = .55 + .45 * Math.sin(B.time * 22); g.beginPath(); g.moveTo(15, 0); g.lineTo(-7, 10); g.lineTo(-7, -10); g.closePath(); g.fillStyle = '#ff3b2e'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fill(); g.restore(); }
      // ダメージ数字
      for (const n of B.pop) { const s = this.proj(n.p, cam); if (s.b) continue; const k = n.t / .8; g.globalAlpha = k > .6 ? 1 - (k - .6) / .4 : 1; this.text(String(Math.max(1, Math.round(n.v))), s.x + n.dx * (1 + k), s.y - 16 - k * 30, n.big ? 21 : 15, n.big ? '#ffb02e' : '#fff', 'center', 800); } g.globalAlpha = 1;
      // レーダー
      const R = tall ? 40 : 48, cx = 16 + R, cy = tall ? 138 : 128, k = R / 1100; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = 'rgba(238,241,241,.20)'; g.fill(); this.line('rgba(255,255,255,.85)', 1.2, c => { c.arc(cx, cy, R, 0, 7); }); g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.stroke();
      const cs = Math.cos(P.yaw), sn = Math.sin(P.yaw), dot = (u, c, r) => { const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z; let x = (dx * cs - dz * sn) * k, y = (dx * sn + dz * cs) * k; const l = Math.hypot(x, y); if (l > R - 3) { x *= (R - 3) / l; y *= (R - 3) / l; } g.beginPath(); g.arc(cx + x, cy + y, r, 0, 7); g.fillStyle = c; g.fill(); };
      for (const e of B.E) if (!e.hide) dot(e, e === B.tgt ? '#ffd24a' : '#ff6a45', e.kind === 'boss' ? 5 : e.big ? 3.6 : 2.6); if (goal) dot(goal, '#ffd24a', 4); for (const a of B.A) if (a !== P && a.alive) dot(a, a === B.prot ? '#59e0b0' : '#9fe9ff', 2.6); g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + 4, cy + 4); g.lineTo(cx - 4, cy + 4); g.closePath(); g.fillStyle = '#fff'; g.fill();
    }
  };
}
