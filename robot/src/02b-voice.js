// ───────── 声：パイロットのせりふ。音は index.html の中にあり、使うときにほどく ─────────
// サーバー付きのページ（site/）では、音は /voice/ の mp3 で、VOICE には大きさ（バイト）だけが入っている
const V_RATE = 40000; // 声のファイルの1秒あたりの大きさ（ビット）
const voice = {
  bank: new Map(), now: null,
  has(id, key) { return !!(VOICE[id] && VOICE[id][key]); },
  // だいたいの長さ（秒）
  len(id, key) { const v = VOICE[id] && VOICE[id][key]; return v ? ((v.length ? v.length * 0.75 : v) * 8) / V_RATE : 0; },
  // いま、この強さのせりふを言えるか。強い（大事な）せりふは、弱いせりふを止めて言う
  free(pri) { return !this.now || performance.now() > this.now.end || this.now.pri < pri; },
  buf(id, key) {
    const k = id + '_' + key, B = this.bank; let p = B.get(k); if (p) { B.delete(k); B.set(k, p); return p; }
    const v = VOICE[id][key], raw = v.length ? Promise.resolve().then(() => { const s = atob(v), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }) : fetch(`/voice/${id}_${key}.mp3`).then((r) => { if (!r.ok) throw new Error('voice ' + r.status); return r.arrayBuffer(); });
    p = raw.then((u) => new Promise((ok, no) => audio.ctx.decodeAudioData(u, ok, no))); p.catch(() => B.delete(k)); B.set(k, p); if (B.size > 40) B.delete(B.keys().next().value); return p;
  },
  // 出番の前に用意しておく（別のファイルから読むときに、出おくれないように）
  warm(id) { if (audio.ctx && VOICE[id]) for (const k of ['go', 'sel', 'k1', 'k2', 'mel', 'hurt', 'low', 'awk', 'ult']) if (this.has(id, k)) this.buf(id, k); },
  // radio：無線を通した声。戻り値は長さ（鳴らせないときは 0）
  play(id, key, { pri = 5, radio = false, vol = 1 } = {}) {
    const a = audio; if (!a.ready || !a.vo || a.ctx.state !== 'running' || !(save.opt.voice > 0) || !this.has(id, key) || !this.free(pri)) return 0;
    this.stop(); const d = this.len(id, key), me = (this.now = { pri, end: performance.now() + d * 1000 + 250, src: null, g: null });
    this.buf(id, key).then((b) => { if (this.now !== me || a.ctx.state !== 'running') return; const s = a.ctx.createBufferSource(), g = a.ctx.createGain(), t = a.ctx.currentTime; s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(radio ? a.vr : a.vo); s.start(t); me.src = s; me.g = g; me.end = performance.now() + b.duration * 1000 + 120; a.duck(b.duration); }, () => { if (this.now === me) this.now = null; }); return d;
  },
  stop() { const n = this.now; this.now = null; if (n && n.src) { const t = audio.ctx.currentTime; n.g.gain.setTargetAtTime(0, t, 0.02); try { n.src.stop(t + 0.1); } catch (e) { /* もう終わっている */ } } },
};
