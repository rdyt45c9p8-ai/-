// ───────── 音：効果音もBGMもすべてその場で合成 ─────────
const audio = {
  ctx: null, ready: false, ears: [[0, 0, 0]], last: {},

  start() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    c.resume && c.resume().catch(() => {});
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
    comp.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(comp);
    this.se = c.createGain(); this.se.connect(this.master);
    this.bgm = c.createGain(); this.dk = c.createGain(); this.bgm.connect(this.dk); this.dk.connect(this.master);
    // 声。無線の声は、低い音と高い音を削って、少しだけ割れさせる
    this.vo = c.createGain(); this.vo.connect(this.master); this.vr = c.createBiquadFilter(); this.vr.type = 'highpass'; this.vr.frequency.value = 330; { const l = c.createBiquadFilter(), w = c.createWaveShaper(), k = new Float32Array(257); l.type = 'lowpass'; l.frequency.value = 3900; for (let i = 0; i < 257; i++) k[i] = Math.tanh((i / 128 - 1) * 2.1) / Math.tanh(2.1); w.curve = k; this.vr.connect(l); l.connect(w); const g = c.createGain(); g.gain.value = 0.8; w.connect(g); g.connect(this.vo); }
    // 残響（短い合成インパルス）
    const len = c.sampleRate * 1.6, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    const rg = c.createGain(); rg.gain.value = 0.32; this.rev.connect(rg); rg.connect(this.master);
    // ノイズ
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = n.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noise = n;
    // スラスター（鳴りっぱなしで音量だけ動かす）
    const t = c.createBufferSource(); t.buffer = n; t.loop = true;
    this.thF = c.createBiquadFilter(); this.thF.type = 'bandpass'; this.thF.frequency.value = 400; this.thF.Q.value = 0.6;
    this.thG = c.createGain(); this.thG.gain.value = 0;
    t.connect(this.thF); this.thF.connect(this.thG); this.thG.connect(this.se); t.start();
    this.ready = true;
    this.volumes();
    if (this.want) { const w = this.want; this.want = null; this.play(w); }
  },
  volumes() {
    if (!this.ready) return;
    this.se.gain.value = save.opt.se / 10;
    this.bgm.gain.value = (save.opt.bgm / 10) * 0.5; this.vo.gain.value = (save.opt.voice / 10) * 1.6;
  },
  // 声が出ている間、音楽を小さくする
  duck(sec) { const g = this.dk.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.45, t, 0.08); g.setTargetAtTime(1, t + sec, 0.35); },
  thruster(v, pitch = 1) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.thG.gain.setTargetAtTime(v * 0.22, t, 0.05);
    this.thF.frequency.setTargetAtTime(260 + 900 * v * pitch, t, 0.08);
  },
  // 位置から音量と左右を決める
  out(pos, vol, far = 420) {
    const c = this.ctx, g = c.createGain();
    let v = vol, pan = 0;
    if (pos) {
      let dx = 0, dz = 0, d = 1e9, y = 0; for (const e of this.ears) { const x = pos.x - e[0], z = pos.z - e[1], l = hyp(x, z); if (l < d) { d = l; dx = x; dz = z; y = e[2]; } }
      v *= clamp01(1 - d / far) ** 1.6;
      if (v < 0.004) return null;
      const a = Math.atan2(dx, dz) - y;
      if (this.ears.length < 2) pan = clamp(-Math.sin(a) * Math.min(1, d / 40), -0.85, 0.85);
    }
    g.gain.value = v;
    if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.se); p.connect(this.rev); }
    else { g.connect(this.se); g.connect(this.rev); }
    return g;
  },
  tone(dst, type, f0, f1, t0, dur, vol, curve = 'exp') {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(12, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.004);
    if (curve === 'exp') g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur); else g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(g); g.connect(dst); o.start(t0); o.stop(t0 + dur + 0.02);
  },
  hiss(dst, type, f0, f1, q, t0, dur, vol, att = 0.003) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + att); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dst); s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
  },
  // 効果音
  sfx(name, pos, k = 1) {
    if (!this.ready || this.ctx.state !== 'running' || this.hush && !pos) return;
    const t = this.ctx.currentTime;
    const gap = { gat: 0.045, spark: 0.05, crumble: 0.12, step: 0.06, boom: 0.05, pew: 0.05, flame: 0.11, laser: 0.09, zap: 0.08 }[name] || 0.02;
    if (this.last[name] && t - this.last[name] < gap) return;
    this.last[name] = t;
    const S = SFX[name]; if (!S) return;
    const d = this.out(pos, S.v * k, S.far); if (!d) return;
    S.f(this, d, t, k);
  },
};

const SFX = {
  beam: { v: 0.5, f(a, d, t) { a.tone(d, 'sawtooth', 2100, 170, t, 0.24, 0.42); a.tone(d, 'square', 900, 90, t, 0.18, 0.2); a.hiss(d, 'bandpass', 5200, 700, 1.2, t, 0.3, 0.7); a.tone(d, 'sine', 150, 42, t, 0.2, 0.8); } },
  charge: { v: 0.3, f(a, d, t) { a.tone(d, 'sawtooth', 160, 900, t, 0.7, 0.16, 'lin'); a.tone(d, 'sine', 320, 1800, t, 0.7, 0.3, 'lin'); } },
  bigbeam: { v: 0.85, far: 700, f(a, d, t) { a.tone(d, 'sawtooth', 1500, 60, t, 0.9, 0.4); a.tone(d, 'sawtooth', 1530, 64, t, 0.9, 0.35); a.hiss(d, 'bandpass', 3600, 260, 0.8, t, 1.1, 0.9); a.tone(d, 'sine', 120, 28, t, 0.8, 1); } },
  gat: { v: 0.34, f(a, d, t) { a.hiss(d, 'bandpass', 2600, 500, 0.9, t, 0.08, 1); a.tone(d, 'square', 240, 60, t, 0.07, 0.5); a.tone(d, 'sine', 130, 48, t, 0.08, 0.8); } },
  bazooka: { v: 0.75, f(a, d, t) { a.hiss(d, 'lowpass', 3000, 160, 0.8, t, 0.4, 1); a.tone(d, 'sine', 170, 32, t, 0.38, 1.1); a.hiss(d, 'highpass', 1800, 4200, 0.6, t + 0.05, 0.55, 0.2); } },
  pew: { v: 0.34, f(a, d, t) { a.tone(d, 'sawtooth', 2600, 420, t, 0.11, 0.4); a.tone(d, 'square', 1300, 210, t, 0.09, 0.2); a.hiss(d, 'bandpass', 5600, 1800, 1.4, t, 0.09, 0.5); } },
  scatter: { v: 0.72, f(a, d, t) { a.hiss(d, 'bandpass', 3800, 300, 0.7, t, 0.26, 1.3); a.tone(d, 'sawtooth', 1500, 110, t, 0.2, 0.5); a.tone(d, 'sine', 180, 36, t, 0.26, 1.2); } },
  thump: { v: 0.62, f(a, d, t) { a.tone(d, 'sine', 210, 44, t, 0.24, 1.3); a.hiss(d, 'lowpass', 1400, 160, 0.8, t, 0.2, 0.9); } },
  rail: { v: 0.95, far: 800, f(a, d, t) { a.hiss(d, 'highpass', 6500, 1200, 0.6, t, 0.5, 1.1); a.tone(d, 'square', 3400, 70, t, 0.32, 0.4); a.tone(d, 'sine', 150, 26, t, 0.55, 1.4); a.tone(d, 'sine', 2400, 2100, t + 0.04, 0.7, 0.12); } },
  flame: { v: 0.4, f(a, d, t) { a.hiss(d, 'bandpass', 700, 420, 0.5, t, 0.28, 1.2, 0.05); a.hiss(d, 'lowpass', 260, 140, 0.7, t, 0.28, 0.8, 0.05); } },
  laser: { v: 0.3, f(a, d, t) { a.tone(d, 'sawtooth', 236, 230, t, 0.15, 0.4, 'lin'); a.tone(d, 'sawtooth', 355, 350, t, 0.15, 0.3, 'lin'); a.hiss(d, 'bandpass', 3400, 3000, 2, t, 0.14, 0.5, 0.02); } },
  zap: { v: 0.4, f(a, d, t) { for (let i = 0; i < 3; i++) a.tone(d, 'square', rand(900, 2600), rand(90, 400), t + i * 0.03, 0.06, 0.3); a.hiss(d, 'highpass', 3000, 6500, 0.8, t, 0.13, 0.9); } },
  wave: { v: 0.85, far: 600, f(a, d, t) { a.tone(d, 'sine', 320, 28, t, 0.75, 1.4); a.tone(d, 'triangle', 480, 60, t, 0.5, 0.5); a.hiss(d, 'bandpass', 1300, 180, 0.6, t, 0.6, 0.9, 0.02); } },
  emp: { v: 0.95, far: 900, f(a, d, t) { a.tone(d, 'sine', 60, 1900, t, 0.22, 0.6, 'lin'); a.tone(d, 'sine', 170, 20, t + 0.2, 1.1, 1.4); a.hiss(d, 'highpass', 1600, 7500, 0.7, t + 0.18, 0.8, 0.8); a.tone(d, 'square', 900, 60, t + 0.2, 0.7, 0.2); } },
  disc: { v: 0.5, f(a, d, t) { a.tone(d, 'sawtooth', 700, 1500, t, 0.3, 0.3); a.tone(d, 'sawtooth', 714, 1530, t, 0.3, 0.25); a.hiss(d, 'bandpass', 2600, 5200, 2.4, t, 0.34, 0.7, 0.03); } },
  hook: { v: 0.6, f(a, d, t) { a.hiss(d, 'bandpass', 1800, 4200, 1.2, t, 0.3, 0.9, 0.01); a.tone(d, 'square', 260, 90, t, 0.1, 0.5); a.tone(d, 'triangle', 1500, 2300, t, 0.24, 0.2); } },
  gravity: { v: 0.8, far: 700, f(a, d, t) { a.tone(d, 'sine', 40, 130, t, 0.9, 1.1, 'lin'); a.tone(d, 'sawtooth', 62, 31, t, 1.1, 0.4); a.hiss(d, 'bandpass', 240, 1200, 1.8, t, 0.9, 0.7, 0.3); } },
  orbit: { v: 1, far: 1200, f(a, d, t) { a.hiss(d, 'lowpass', 5200, 300, 0.5, t, 2.9, 1.2, 0.03); a.tone(d, 'sawtooth', 110, 74, t, 2.8, 0.5, 'lin'); a.tone(d, 'sawtooth', 165, 112, t, 2.8, 0.35, 'lin'); a.tone(d, 'sine', 70, 24, t, 1.2, 1.4); } },
  swap: { v: 0.26, f(a, d, t) { a.tone(d, 'square', 520, 340, t, 0.04, 0.5); a.hiss(d, 'bandpass', 2400, 1400, 1.4, t + 0.03, 0.06, 0.9); a.tone(d, 'triangle', 980, 980, t + 0.06, 0.05, 0.5); } },
  missile: { v: 0.42, f(a, d, t) { a.hiss(d, 'bandpass', 700, 3000, 1.1, t, 0.55, 0.9, 0.05); a.tone(d, 'sine', 110, 50, t, 0.16, 0.7); } },
  boom: { v: 0.7, far: 600, f(a, d, t, k) { const L = 0.7 + 0.5 * k; a.hiss(d, 'lowpass', 1900, 60, 0.5, t, L, 1.2); a.tone(d, 'sine', 105, 24, t, L * 0.75, 1.2); a.hiss(d, 'bandpass', 900, 200, 0.7, t + 0.05, L * 0.6, 0.45); } },
  bigboom: { v: 1, far: 1200, f(a, d, t) { a.hiss(d, 'lowpass', 2600, 40, 0.5, t, 2.4, 1.4); a.tone(d, 'sine', 90, 18, t, 1.8, 1.4); a.hiss(d, 'lowpass', 1200, 60, 0.5, t + 0.22, 2, 0.9); a.tone(d, 'triangle', 60, 20, t + 0.2, 1.4, 0.8); } },
  step: { v: 0.52, far: 260, f(a, d, t) { a.tone(d, 'sine', 82, 30, t, 0.2, 1.1); a.hiss(d, 'lowpass', 700, 90, 0.7, t, 0.16, 0.6); a.tone(d, 'square', 190, 120, t + 0.01, 0.05, 0.08); } },
  land: { v: 0.8, far: 300, f(a, d, t) { a.tone(d, 'sine', 100, 24, t, 0.42, 1.3); a.hiss(d, 'lowpass', 1100, 70, 0.6, t, 0.45, 0.9); a.tone(d, 'square', 320, 110, t, 0.1, 0.12); } },
  dash: { v: 0.5, f(a, d, t) { a.hiss(d, 'bandpass', 420, 2100, 0.7, t, 0.42, 1.1, 0.02); a.tone(d, 'sine', 90, 45, t, 0.28, 0.7); } },
  draw: { v: 0.42, f(a, d, t) { a.hiss(d, 'bandpass', 900, 5200, 2.4, t, 0.24, 0.8, 0.02); a.tone(d, 'sawtooth', 95, 210, t, 0.32, 0.4); a.tone(d, 'sine', 700, 1450, t, 0.2, 0.18); } },
  swing: { v: 0.62, f(a, d, t) { a.hiss(d, 'bandpass', 600, 2600, 1.6, t, 0.26, 1.1, 0.05); a.tone(d, 'sawtooth', 210, 74, t, 0.3, 0.4); a.tone(d, 'sawtooth', 214, 76, t, 0.3, 0.32); } },
  slash: { v: 0.85, f(a, d, t) { a.hiss(d, 'highpass', 3400, 1100, 0.8, t, 0.35, 0.9); a.tone(d, 'sawtooth', 640, 52, t, 0.34, 0.7); a.tone(d, 'sine', 130, 30, t, 0.32, 1.2); for (const f of [523, 811, 1307]) a.tone(d, 'square', f, f * 0.82, t, 0.16, 0.12); } },
  clash: { v: 0.9, f(a, d, t) { for (const f of [410, 663, 1190, 1873, 2650]) a.tone(d, 'square', f, f * 0.96, t, 0.55, 0.12); a.hiss(d, 'highpass', 2600, 5200, 0.8, t, 0.4, 0.8); a.tone(d, 'sine', 140, 40, t, 0.3, 1); } },
  hit: { v: 0.5, f(a, d, t) { for (const f of [233, 387, 612]) a.tone(d, 'square', f, f * 0.7, t, 0.13, 0.2); a.hiss(d, 'bandpass', 2300, 500, 0.8, t, 0.16, 0.9); a.tone(d, 'sine', 120, 40, t, 0.16, 0.9); } },
  guard: { v: 0.6, f(a, d, t) { for (const f of [530, 847, 1410]) a.tone(d, 'triangle', f, f * 0.98, t, 0.32, 0.26); a.hiss(d, 'bandpass', 3600, 1600, 1.2, t, 0.15, 0.7); } },
  parry: { v: 0.8, f(a, d, t) { for (const f of [1320, 1980, 2640, 3960]) a.tone(d, 'sine', f, f, t, 0.9, 0.2); a.hiss(d, 'highpass', 5000, 7000, 0.7, t, 0.25, 0.6); a.tone(d, 'sine', 170, 60, t, 0.2, 0.8); } },
  spark: { v: 0.18, f(a, d, t) { a.hiss(d, 'highpass', 4200, 6400, 0.9, t, 0.07, 1); } },
  lock: { v: 0.2, f(a, d, t) { a.tone(d, 'square', 1480, 1480, t, 0.045, 0.4); a.tone(d, 'square', 1980, 1980, t + 0.06, 0.07, 0.4); } },
  alert: { v: 0.2, f(a, d, t) { a.tone(d, 'square', 990, 990, t, 0.06, 0.4); a.tone(d, 'square', 990, 990, t + 0.1, 0.06, 0.4); } },
  empty: { v: 0.25, f(a, d, t) { a.tone(d, 'square', 330, 180, t, 0.08, 0.5); } },
  ready: { v: 0.3, f(a, d, t) { a.tone(d, 'triangle', 620, 620, t, 0.05, 0.6); a.tone(d, 'triangle', 930, 930, t + 0.07, 0.05, 0.6); a.tone(d, 'triangle', 1240, 1240, t + 0.14, 0.12, 0.6); } },
  reload: { v: 0.24, f(a, d, t) { a.tone(d, 'square', 700, 700, t, 0.04, 0.4); a.tone(d, 'square', 1050, 1050, t + 0.05, 0.08, 0.4); } },
  overheat: { v: 0.4, f(a, d, t) { a.tone(d, 'sawtooth', 420, 90, t, 0.6, 0.4); a.hiss(d, 'highpass', 2500, 6000, 0.6, t, 0.8, 0.5); } },
  awaken: { v: 0.9, f(a, d, t) { for (const f of [110, 220, 277, 330, 440, 660]) a.tone(d, 'sawtooth', f * 0.5, f * 2, t, 1.0, 0.13, 'lin'); a.hiss(d, 'bandpass', 500, 6800, 0.8, t, 1.1, 0.8, 0.5); a.tone(d, 'sine', 70, 26, t + 0.85, 1.1, 1.4); a.hiss(d, 'lowpass', 4200, 90, 0.5, t + 0.85, 1.2, 1); } },
  thunder: { v: 1, far: 900, f(a, d, t) { a.hiss(d, 'highpass', 5200, 900, 0.5, t, 0.24, 1.2); a.hiss(d, 'lowpass', 3400, 50, 0.4, t + 0.04, 2.1, 1.3); a.tone(d, 'sine', 85, 20, t + 0.04, 1.5, 1.2); } },
  crumble: { v: 0.6, far: 420, f(a, d, t) { a.hiss(d, 'lowpass', 1300, 90, 0.5, t, 1.4, 1, 0.08); a.tone(d, 'sine', 62, 24, t, 1, 0.9); a.hiss(d, 'bandpass', 2400, 800, 1, t + 0.15, 0.7, 0.25, 0.06); } },
  ui: { v: 0.16, f(a, d, t) { a.tone(d, 'triangle', 1250, 1250, t, 0.05, 0.7); } },
  ok: { v: 0.26, f(a, d, t) { a.tone(d, 'triangle', 880, 880, t, 0.08, 0.6); a.tone(d, 'triangle', 1320, 1320, t + 0.07, 0.16, 0.6); a.hiss(d, 'highpass', 4000, 6000, 0.7, t, 0.06, 0.25); } },
  no: { v: 0.26, f(a, d, t) { a.tone(d, 'triangle', 440, 330, t, 0.14, 0.7); } },
  talk: { v: 0.05, f(a, d, t) { a.tone(d, 'square', rand(520, 640), 500, t, 0.03, 0.6); } },
  roar: { v: 1, far: 1500, f(a, d, t) { a.tone(d, 'sawtooth', 62, 38, t, 2.1, 0.7, 'lin'); a.tone(d, 'sawtooth', 93.5, 55, t, 2.1, 0.5, 'lin'); a.tone(d, 'square', 47, 31, t, 2.1, 0.4, 'lin'); a.hiss(d, 'bandpass', 380, 900, 1.6, t, 2, 0.8, 0.5); } },
};

// ───────── BGM ─────────
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => { // 例 'A4' 'F#3' 'Bb4'
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  return 440 * Math.pow(2, (NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] - 4) * 12 - 9) / 12);
};
const CH = {
  F: ['F3', 'A3', 'C4'], G: ['G3', 'B3', 'D4'], Em: ['E3', 'G3', 'B3'], Am: ['A3', 'C4', 'E4'], C: ['C3', 'E3', 'G3'], Dm: ['D3', 'F3', 'A3'],
  E: ['E3', 'G#3', 'B3'], Bb: ['Bb3', 'D4', 'F4'], Gm: ['G3', 'Bb3', 'D4'], A: ['A3', 'C#4', 'E4'], Eb: ['Eb3', 'G3', 'Bb3'], Cm: ['C3', 'Eb3', 'G3'],
  Ab: ['Ab3', 'C4', 'Eb4'], D: ['D3', 'F#3', 'A3'], Bm: ['B3', 'D4', 'F#4'], Fm: ['F3', 'Ab3', 'C4'],
};
// メロディは「音名:長さ(16分音符)」、休みは「-」
const SONGS = {
  title: {
    bpm: 92, chords: 'F G Em Am F G C C', drums: 'slow', lead: 'horn', arp: true,
    mel: ['C5:6 D5:2 E5:8', 'D5:6 B4:2 G4:8', 'G4:4 B4:4 E5:6 D5:2', 'C5:12 B4:2 C5:2', 'A4:4 C5:4 F5:6 E5:2', 'D5:6 E5:2 G5:8', 'E5:16', '-:8 G4:4 B4:4'],
  },
  hangar: { bpm: 104, chords: 'Am F C G Am F Dm E', drums: 'light', lead: null, arp: true, mel: [] },
  battle: {
    bpm: 152, chords: 'F G Em Am F G Am Am F G Em Am Dm E Am Am', drums: 'rock', lead: 'saw', arp: true,
    mel: ['A4:3 C5:3 D5:2 E5:6 D5:2', 'D5:3 B4:3 G4:2 G5:6 F5:2', 'E5:4 D5:2 E5:4 G5:4 E5:2', 'C5:3 D5:3 E5:2 A4:8', 'A4:3 C5:3 F5:2 E5:4 D5:2 C5:2', 'D5:3 G5:3 B5:2 A5:6 G5:2', 'A5:12 G5:2 E5:2', 'A5:8 -:8',
      'F5:6 E5:2 D5:4 C5:4', 'D5:6 E5:2 G5:4 D5:4', 'E5:3 G5:3 B5:2 A5:4 G5:4', 'E5:12 C5:2 D5:2', 'F5:4 E5:2 D5:2 A5:6 F5:2', 'G#5:4 F5:2 E5:2 B5:6 G#5:2', 'A5:16', '-:16'],
  },
  rival: {
    bpm: 168, chords: 'Dm Dm Bb C Dm Dm Gm A Bb C Dm Dm Gm A Dm Dm', drums: 'fast', lead: 'sq', arp: true,
    mel: ['D5:2 -:1 D5:1 F5:2 E5:2 D5:2 A4:4 C5:2', 'D5:6 E5:2 F5:4 A5:4', 'Bb5:4 A5:2 F5:4 D5:4 F5:2', 'G5:4 E5:2 C5:4 E5:4 G5:2', 'A5:2 -:1 A5:1 F5:2 E5:2 D5:2 A4:4 D5:2', 'F5:6 G5:2 A5:8', 'Bb5:3 A5:3 G5:2 D5:4 G5:4', 'A5:4 E5:4 C#5:4 E5:4',
      'F5:6 D5:2 Bb4:4 F5:4', 'E5:6 C5:2 G4:4 E5:4', 'D5:3 E5:3 F5:2 A5:6 G5:2', 'F5:8 E5:4 D5:4', 'G5:4 F5:2 E5:2 D5:4 Bb4:4', 'C#5:4 E5:4 A5:4 G5:4', 'D5:16', '-:16'],
  },
  boss: {
    bpm: 138, chords: 'Em Em C D Em Em F E Am Am Em Em C D Em E'.replace(/ D /g, ' D '), drums: 'heavy', lead: 'horn', arp: true,
    mel: ['E4:6 G4:2 B4:8', 'A4:2 G4:2 F#4:4 E4:8', 'G4:6 C5:2 E5:8', 'D5:4 A4:4 F#4:8', 'B4:6 E5:2 G5:8', 'F#5:2 E5:2 D5:4 B4:8', 'C5:6 F5:2 A5:8', 'G#5:8 E5:8',
      'A5:6 G5:2 E5:4 C5:4', 'A4:4 C5:4 E5:8', 'G5:6 F#5:2 E5:4 B4:4', 'G4:4 B4:4 E5:8', 'C5:4 E5:4 G5:4 E5:4', 'D5:4 F#5:4 A5:4 D5:4', 'B5:12 A5:2 G5:2', 'G#5:16'],
  },
  win: { bpm: 126, once: true, chords: 'F G C C', drums: 'light', lead: 'horn', arp: true, mel: ['A4:3 C5:3 F5:2 E5:4 D5:4', 'D5:3 G5:3 B5:2 A5:4 G5:4', 'C6:16', '-:16'] },
  lose: { bpm: 72, once: true, chords: 'Am F Dm E', drums: null, lead: 'horn', mel: ['E5:8 C5:8', 'A4:8 F4:8', 'D4:8 F4:8', 'E4:16'] },
};
const DRUMS = { // k=キック s=スネア h=ハイハット c=クラッシュ
  slow: { k: 'x.......x.x.....', s: '....x.......x...', h: '..x...x...x...x.' },
  light: { k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  rock: { k: 'x..x..x.x..x..x.', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' },
  fast: { k: 'x.x.x.x.x.x.x.x.', s: '....x..x.x..x...', h: 'xxxxxxxxxxxxxxxx' },
  heavy: { k: 'x.xx....x.xx..x.', s: '....x.......x...', h: 'x...x...x...x...' },
};

audio.play = function (name) {
  if (!this.ready) { this.want = name; return; }
  if (this.cur === name) return;
  this.stop();
  const s = SONGS[name]; if (!s) return;
  this.cur = name;
  const c = this.ctx, bus = c.createGain(); bus.gain.value = 1; bus.connect(this.bgm);
  const dly = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
  const spb = 60 / s.bpm / 4; // 16分音符1つの秒数
  dly.delayTime.value = spb * 3; fb.gain.value = 0.32; wet.gain.value = 0.28;
  dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(bus);
  const mel = (s.mel || []).map((bar) => { const o = {}; let p = 0; for (const tk of bar.split(' ')) { const [n, l] = tk.split(':'); if (n !== '-') o[p] = [hz(n), +l]; p += +l; } return o; });
  const chords = s.chords.split(' ');
  const song = { bus, dly, step: 0, t: c.currentTime + 0.08, spb };
  this.song = song;
  const tick = () => {
    if (this.song !== song) return;
    if (c.state === 'running') {
      if (song.t < c.currentTime - 0.3) song.t = c.currentTime + 0.05;
      while (song.t < c.currentTime + 0.22) {
        if (s.once && song.step >= chords.length * 16) { this.cur = null; this.song = null; return; }
        this.step16(s, song, chords, mel); song.t += spb; song.step++;
      }
    }
    song.timer = setTimeout(tick, 60);
  };
  tick();
};
audio.stop = function (fade = 0.35) {
  const s = this.song; this.cur = null; this.want = null; this.song = null;
  if (!s) return;
  clearTimeout(s.timer);
  const t = this.ctx.currentTime; s.bus.gain.setTargetAtTime(0, t, fade / 3);
  setTimeout(() => { try { s.bus.disconnect(); s.dly.disconnect(); } catch (e) { /* 切断済み */ } }, fade * 1000 + 900);
};
audio.step16 = function (s, song, chords, mel) {
  const c = this.ctx, t = song.t, st = song.step % 16, bar = Math.floor(song.step / 16) % chords.length, ch = CH[chords[bar]], d = song.bus, spb = song.spb;
  const dr = s.drums && DRUMS[s.drums];
  if (dr) {
    const fill = bar % 8 === 7 && st >= 8 && s.drums !== 'slow' && s.drums !== 'light';
    if (dr.k[st] === 'x') this.tone(d, 'sine', 155, 38, t, 0.17, 0.85);
    if (dr.s[st] === 'x' || (fill && st % 2 === 0)) { this.hiss(d, 'bandpass', 1900, 1200, 0.6, t, 0.15, 0.55); this.tone(d, 'triangle', 230, 130, t, 0.1, 0.4); }
    if (dr.h[st] === 'x') this.hiss(d, 'highpass', 7800, 8600, 0.8, t, st % 4 === 2 ? 0.09 : 0.035, 0.16);
    if (st === 0 && bar % 8 === 0) this.hiss(d, 'highpass', 4800, 7400, 0.4, t, 1.3, 0.34);
  }
  // ベース
  const root = hz(ch[0]) / 2, driving = s.drums === 'rock' || s.drums === 'fast' || s.drums === 'heavy';
  if (driving ? (s.drums === 'heavy' ? 'x.xx..x.x.xx..x.'[st] === 'x' : st % 2 === 0) : st % 8 === 0) {
    const f = root * (root > 100 ? 0.5 : 1) * (driving && st % 8 === 6 ? 2 : 1), o = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), L = driving ? spb * 1.8 : spb * 7;
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = f; o2.frequency.value = f * 1.005;
    lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(driving ? 900 : 420, t); lp.frequency.exponentialRampToValueAtTime(160, t + L);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.36, t + 0.006); g.gain.setValueAtTime(0.3, t + L * 0.7); g.gain.linearRampToValueAtTime(0, t + L);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(d); o.start(t); o2.start(t); o.stop(t + L + 0.02); o2.stop(t + L + 0.02);
  }
  // 和音（戦闘では刻みギター風、それ以外は伸ばす）
  if (driving ? 'x..x..x...x..x..'[st] === 'x' : st === 0) {
    const L = driving ? spb * 2.2 : spb * 16;
    for (const n of ch) for (const det of [-6, 7]) {
      const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = det; lp.type = 'lowpass'; lp.frequency.value = driving ? 2300 : 900;
      g.gain.setValueAtTime(0.0001, t);
      if (driving) { g.gain.linearRampToValueAtTime(0.055, t + 0.006); g.gain.exponentialRampToValueAtTime(0.002, t + L); } else { g.gain.linearRampToValueAtTime(0.045, t + L * 0.25); g.gain.linearRampToValueAtTime(0, t + L * 1.05); }
      o.connect(lp); lp.connect(g); g.connect(d); o.start(t); o.stop(t + L * 1.06 + 0.02);
    }
  }
  // アルペジオ
  if (s.arp && (driving || st % 2 === 0)) {
    const i = driving ? [0, 1, 2, 1][st % 4] : [0, 1, 2, 1, 0, 2, 1, 2][st / 2], f = hz(ch[i]) * (st % 8 > 3 ? 4 : 2);
    const g = c.createGain(), o = c.createOscillator(); o.type = driving ? 'square' : 'triangle'; o.frequency.value = f;
    const v = driving ? 0.026 : 0.075, L = driving ? spb * 1.2 : spb * 3;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + L); o.connect(g); g.connect(d); g.connect(song.dly); o.start(t); o.stop(t + L);
  }
  // メロディ
  const m = mel[bar] && mel[bar][st];
  if (m && s.lead) {
    const [f, len] = m, L = len * spb * 0.96, horn = s.lead === 'horn', g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 1.4; lp.frequency.setValueAtTime(horn ? 700 : 2600, t); lp.frequency.linearRampToValueAtTime(horn ? 2300 : 3600, t + 0.07);
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 5.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(len > 4 ? 9 : 0, t + Math.min(0.4, L)); vib.connect(vg);
    for (const [ty, mul, det, v] of horn ? [['sawtooth', 1, -5, 0.1], ['sawtooth', 1, 6, 0.1], ['square', 0.5, 0, 0.06]] : s.lead === 'sq' ? [['square', 1, 0, 0.085], ['sawtooth', 1, 9, 0.06]] : [['sawtooth', 1, -7, 0.085], ['sawtooth', 1, 8, 0.085], ['square', 0.5, 0, 0.035]]) {
      const o = c.createOscillator(), og = c.createGain(); o.type = ty; o.frequency.value = f * mul; o.detune.value = det; vg.connect(o.detune); og.gain.value = v; o.connect(og); og.connect(lp); o.start(t); o.stop(t + L + 0.08);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + (horn ? 0.045 : 0.012)); g.gain.setValueAtTime(0.85, t + L * 0.8); g.gain.linearRampToValueAtTime(0, t + L + 0.05);
    lp.connect(g); g.connect(d); g.connect(song.dly); vib.start(t); vib.stop(t + L + 0.1);
  }
};
