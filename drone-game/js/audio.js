'use strict';
/* 音はすべてその場で合成する(音声ファイルなし) */
{
  let ac = null, out, sfx, mus, nb, eng = null, song = null, timer = 0;
  const A = AK.audio = { vol: { sfx: .8, mus: .5 } };
  A.start = () => {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
    try {
      ac = new K(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.connect(ac.destination);
      sfx = ac.createGain(); mus = ac.createGain(); sfx.connect(out); mus.connect(out); A.apply();
      nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  };
  A.apply = () => { if (!ac) return; sfx.gain.value = A.vol.sfx * .9; mus.gain.value = A.vol.mus * .34; };
  const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const tone = (type, f0, f1, dur, v, dest = sfx, t = ac.currentTime, at = .004) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); env(g, t, at, dur, v); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05); };
  const hiss = (dur, v, f0, f1, q = .8, type = 'lowpass', dest = sfx, t = ac.currentTime) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); env(g, t, .004, dur, v); s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * .7); s.stop(t + dur + .05); };
  const last = {}, gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
  const S = {
    vul: () => gate('g', 55) && (hiss(.06, .22, 3200, 700), tone('square', 210, 90, .05, .07)),
    gat: () => gate('g', 48) && (hiss(.055, .25, 2400, 500), tone('sawtooth', 140, 70, .05, .09)),
    can: () => gate('g', 90) && (hiss(.16, .34, 1500, 160), tone('triangle', 190, 45, .16, .3)),
    las: () => gate('g', 70) && tone('sawtooth', 1700, 320, .11, .1),
    rail: () => gate('g', 120) && (tone('sawtooth', 2600, 110, .3, .17), hiss(.28, .24, 6000, 400, 1.5, 'bandpass'), tone('sine', 120, 38, .34, .34)),
    msl: () => gate('m', 60) && hiss(.55, .26, 700, 3600, 1.1, 'bandpass'),
    bomb: () => gate('m', 80) && tone('sine', 900, 240, .5, .1),
    hit: () => gate('h', 50) && (tone('square', 1250, 900, .03, .05)),
    boom: (k = 1) => gate('b', 60) && (hiss(.5 + k * .35, .5 * Math.min(1.3, .6 + k * .3), 1400, 60), tone('sine', 130, 28, .45 + k * .2, .5)),
    big: () => { hiss(2.4, .8, 1600, 40); tone('sine', 90, 20, 2, .8); setTimeout(() => ac && hiss(1.6, .5, 900, 40), 260); },
    hurt: () => gate('u', 90) && (hiss(.16, .36, 900, 200), tone('sawtooth', 160, 60, .16, .2)),
    warn: () => gate('w', 420) && (tone('square', 980, 980, .09, .1), tone('square', 980, 980, .09, .1, sfx, ac.currentTime + .15)),
    lock: () => gate('l', 120) && tone('sine', 1500, 1500, .07, .12),
    coin: () => gate('c', 45) && (tone('square', 988, 988, .05, .05), tone('square', 1319, 1319, .14, .05, sfx, ac.currentTime + .05)),
    spc: () => { tone('sawtooth', 120, 900, .7, .16); hiss(.8, .22, 400, 5200, 1, 'bandpass'); },
    evade: () => gate('e', 200) && hiss(.35, .3, 500, 2600, .9, 'bandpass'),
    emp: () => { tone('sine', 1400, 60, .9, .3); hiss(.7, .25, 5000, 200, 2, 'bandpass'); },
    tap: () => gate('t', 40) && tone('triangle', 620, 520, .05, .12),
    no: () => tone('square', 190, 150, .16, .08),
    buy: () => { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, .22, .16, sfx, ac.currentTime + i * .09)); hiss(1.1, .12, 500, 6000, 1, 'bandpass'); },
    up: () => { [440, 660, 880].forEach((f, i) => tone('triangle', f, f, .16, .14, sfx, ac.currentTime + i * .07)); },
    pod: () => { hiss(1, .34, 300, 2400, .8, 'bandpass'); tone('sine', 70, 160, .9, .2); },
    open: () => { hiss(.5, .5, 2600, 120); tone('sawtooth', 300, 1100, .4, .12); },
    win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('triangle', f, f, .5, .16, sfx, ac.currentTime + i * .13); tone('sine', f / 2, f / 2, .5, .12, sfx, ac.currentTime + i * .13); }); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * .98, .5, .16, sfx, ac.currentTime + i * .22)); },
    alert: () => { for (let i = 0; i < 3; i++) tone('sawtooth', 330, 660, .32, .12, sfx, ac.currentTime + i * .42); },
    thunder: () => hiss(2.2, .36, 300, 50),
  };
  A.play = (k, a) => { if (!ac || ac.state !== 'running' || A.vol.sfx <= 0) return; try { S[k] && S[k](a); } catch (e) { /* 音が出なくても続ける */ } };
  /* エンジン音 */
  A.engine = (on, k = 0, big = 0) => {
    if (!ac) return;
    if (!on) { if (eng) { eng.g.gain.setTargetAtTime(0, ac.currentTime, .15); const e = eng; eng = null; setTimeout(() => { try { e.n.stop(); e.o.stop(); } catch (x) { /* 済 */ } }, 900); } return; }
    if (!eng) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(); n.buffer = nb; n.loop = true; f.type = 'bandpass'; f.Q.value = .7; o.type = 'sawtooth'; og.gain.value = .05; g.gain.value = 0; n.connect(f).connect(g); o.connect(og).connect(g); g.connect(sfx); n.start(); o.start(); eng = { n, f, g, o }; }
    const t = ac.currentTime; eng.g.gain.setTargetAtTime(.10 + k * .09, t, .1); eng.f.frequency.setTargetAtTime((320 + k * 700) * (1 - big * .4), t, .12); eng.o.frequency.setTargetAtTime((62 + k * 46) * (1 - big * .4), t, .12);
  };
  /* BGM: 8小節のくり返しを自動演奏 */
  const N = s => 440 * Math.pow(2, (s - 69) / 12);
  const SONGS = {
    hangar: { bpm: 92, ch: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 66]], arp: [0, 2, 1, 3, 2, 1, 3, 2], lead: [76, 0, 0, 79, 0, 0, 74, 0, 72, 0, 0, 76, 0, 0, 0, 0, 79, 0, 0, 83, 0, 0, 81, 0, 79, 0, 74, 0, 0, 0, 0, 0], dr: 0, bass: 1 },
    battle: { bpm: 148, ch: [[57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [52, 56, 59, 64]], arp: [0, 1, 2, 3, 2, 1, 2, 3], lead: [81, 0, 84, 0, 83, 0, 79, 0, 81, 0, 0, 76, 0, 0, 79, 0, 77, 0, 81, 0, 79, 0, 74, 0, 76, 0, 0, 80, 0, 0, 83, 0], dr: 1, bass: 2 },
    boss: { bpm: 160, ch: [[50, 53, 57, 62], [51, 55, 58, 63], [50, 53, 57, 62], [49, 52, 57, 61]], arp: [0, 3, 1, 3, 2, 3, 1, 3], lead: [74, 0, 0, 77, 76, 0, 74, 0, 75, 0, 0, 79, 0, 0, 82, 0, 81, 0, 0, 77, 0, 74, 0, 0, 73, 0, 76, 0, 79, 0, 81, 0], dr: 2, bass: 2 },
  };
  A.music = name => { if (song && song.name === name) return; song = name ? { name, s: SONGS[name], i: 0, t: 0 } : null; if (!timer) timer = setInterval(step, 60); };
  const mt = (type, f, t, d, v, at = .01) => { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = type === 'sine' ? 4000 : 2300; o.type = type; o.frequency.value = f; env(g, t, at, d, v); o.connect(l).connect(g).connect(mus); o.start(t); o.stop(t + d + .1); };
  function step() {
    if (!ac || ac.state !== 'running' || !song || A.vol.mus <= 0 || document.hidden) { if (song) song.t = 0; return; }
    const s = song.s, d = 60 / s.bpm / 4; if (!song.t || song.t < ac.currentTime - .2) song.t = ac.currentTime + .06;
    while (song.t < ac.currentTime + .22) {
      const i = song.i++, t = song.t, c = s.ch[Math.floor(i / 16) % 4], q = i % 16, sec = Math.floor(i / 64) % 4; song.t += d;
      if (q % 2 === 0) mt('triangle', N(c[s.arp[(i / 2) % 8]] + 12), t, d * 1.8, .09);
      if (s.bass === 1 ? q === 0 || q === 10 : q % 4 === 0 || q % 8 === 6) mt('sawtooth', N(c[0] - 24), t, s.bass === 1 ? d * 5 : d * 1.6, .2);
      if (q === 0) for (const n of c.slice(1)) mt('sawtooth', N(n), t, d * 14, .035, .12);
      if (sec > 0 || s.dr === 2) { const l = s.lead[i % 32]; if (l) mt(s.dr ? 'square' : 'sine', N(l), t, d * 2.6, s.dr ? .055 : .1, .015); }
      if (s.dr) { if (q % 4 === 0) { tone('sine', 150, 42, .16, .42, mus, t); } if (q % 8 === 4) hiss(.13, .24, 5200, 1400, .8, 'highpass', mus, t); if (q % 2 === 0 || s.dr === 2) hiss(.03, .08, 9000, 8000, .7, 'highpass', mus, t); }
    }
  }
}
