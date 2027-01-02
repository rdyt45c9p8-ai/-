// ───────── クラウド保存：記録と管理者の印を、サーバーにも置く。ログインはない ─────────
// 記録を開く鍵は、16文字の「引きつぎコード」。サーバーの側は site/src/save.ts。
// サーバー付きのページでは自動で始まる。index.html だけを開いたときは、本人が始めるか、コードを入れたときだけ通信する
// 記録を預けるサーバー。遊ぶページ（WEB_PAGE）とは別の場所にある
const CLOUD_HOST = 'https://arkaion.higgsfield.app/';
const CLOUD_KEY = 'arkaion-cloud-v1', CODE_ABC = '0-9A-HJKMNP-TV-Z', PROG = (s) => !!(s.money || s.survival || Object.values(s.cleared || {}).some(Boolean) || Object.values(s.up || {}).some(Boolean));
const cloud = {
  // st：'' 何もしていない、ok 保存した、go 通信中、net つながらない、gone コードが使えなくなった。rev：最後に合わせた記録の番号、h：そのときの中身、t：最後に変えた時刻
  code: '', rev: 0, h: '', t: 0, off: false, st: '', at: 0, offer: '', news: '', fresh: false, run: null, wait: 0, last: 0,
  get home() { return !!RELAY.el; },
  get url() { return this.home ? location.origin + '/save' : net.kind() === 'room' ? '' : CLOUD_HOST + 'save'; },
  get on() { return !!this.url && !this.off && (this.home || !!this.code); },
  get busy() { return ui.ready && (game.state !== 'menu' || net.phase !== 'off'); },
  get show() { return this.code.replace(/(.{4})(?=.)/g, '$1-'); },
  get link() { return (this.home ? location.origin + '/' : location.hostname.endsWith('.github.io') ? location.origin + location.pathname : WEB_PAGE) + '#code=' + this.code; },
  // 貼り付けた文から、コードを取り出す。リンクごとでも、区切りや小文字、0とO、1とIとLのちがいがあってもよい
  parse(t) { t = String(t || '').normalize('NFKC'); const m = /#code=([\w-]+)/.exec(t), c = (m ? m[1] : t).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return new RegExp(`^[${CODE_ABC}]{16}$`).test(c) ? c : ''; },
  keep() { try { const { code, rev, h, t, off } = this; localStorage.setItem(CLOUD_KEY, JSON.stringify({ code, rev, h, t, off })); } catch (e) { /* 保存が使えない環境 */ } },
  body() { try { return { d: JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'), adm: admin.token }; } catch (e) { return { d: null, adm: '' }; } },
  hash() { const b = this.body(); return b.d ? sha256(JSON.stringify([b.d, b.adm])) : ''; },
  get dirty() { const h = this.hash(); return !!h && h !== this.h; },
  async call(method, o = {}) {
    const c = new AbortController(), k = setTimeout(() => c.abort(), 12000), H = {}; if (o.code) H.Authorization = 'Bearer ' + o.code; if (o.body) H['Content-Type'] = 'application/json';
    try { const r = await fetch(this.url, { method, headers: H, body: o.body && JSON.stringify(o.body), signal: c.signal, keepalive: !!o.last, cache: 'no-store', credentials: this.home ? 'same-origin' : 'omit' }); let q = null; try { q = await r.json(); } catch (e) { /* 中身のない返事 */ } return { s: q ? r.status : 0, q: q || {} }; }
    catch (e) { return { s: 0, q: {} }; } finally { clearTimeout(k); }
  },
  // 通信は1つずつ
  line(f) { const p = (this.run || Promise.resolve()).then(f, f); this.run = p.catch(() => {}); return p; },
  mark(s) { this.st = s; if (s === 'ok') this.at = Date.now(); if (ui.cur === 'cloud' || ui.cur === 'settings') ui.cloudLine(); },
  // ページを開いたとき。ゲームの画面を出す前に、少しだけ待つ
  async start() {
    try { const m = JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null'); if (m) { this.code = this.parse(m.code); this.rev = +m.rev || 0; this.h = String(m.h || ''); this.t = +m.t || 0; this.off = m.off === true; } } catch (e) { return; }
    this.fresh = !save.had && !PROG(save); if (!this.t && !this.fresh) this.t = Date.now();
    const H = /^#code=/.test(location.hash) ? this.parse(location.hash) : ''; if (/^#code=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    save.hook = () => this.touch(); addEventListener('online', () => this.soon(500)); addEventListener('pagehide', () => this.leave()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.leave(); else if (Date.now() - this.last > 30000) this.sync(); });
    if (!this.url) return; if (H && H !== this.code) { if (this.fresh && !this.code) await this.first(this.use(H)); else { this.offer = H; await this.first(this.sync()); } return; } if (H) this.offer = '';
    await this.first(this.sync());
  },
  first(p) { return Promise.race([p, new Promise((r) => setTimeout(r, 2500))]); },
  touch() { if (PROG(save)) this.fresh = false; if (!this.dirty) return; this.t = Date.now(); this.keep(); if (this.on && this.st !== 'gone') this.soon(2500); },
  soon(ms) { clearTimeout(this.wait); this.wait = setTimeout(() => this.sync(), ms); },
  // 画面を閉じるとき、まだ送っていない分を送りきる
  leave() { if (!this.on || !this.code || !this.rev || !this.dirty) return; clearTimeout(this.wait); const b = this.body(); this.call('PUT', { code: this.code, body: { base: this.rev, ...b }, last: true }).then((r) => { if (r.s === 200) this.done(r.q, sha256(JSON.stringify([b.d, b.adm]))); }); },
  done(q, h) { this.fresh = false; this.rev = q.rev; this.h = h; if (q.code) this.code = q.code; this.keep(); this.mark('ok'); },
  sync() { return this.line(() => this.step()); },
  async step() {
    if (!this.on || this.st === 'gone') return; clearTimeout(this.wait); this.last = Date.now(); this.mark('go');
    // 戦闘中とオンラインの部屋にいる間は、送るだけにする。届いた記録で、いまの機体や対戦のルールが変わらないように
    if (this.busy) { if (!this.code || !this.rev || !this.dirty) { this.mark('ok'); return this.soon(20000); } const b = this.body(), h = this.hash(), q = await this.call('PUT', { code: this.code, body: { base: this.rev, ...b } }); if (q.s === 200) return this.done(q.q, h); if (q.s !== 409) return this.fail(q); this.mark('ok'); return this.soon(20000); }
    let r = await this.call('GET', { code: this.code }); if (this.busy) { this.mark('ok'); return this.soon(20000); } if (r.s === 200) { if (r.q.code) this.code = r.q.code; if (r.q.rev !== this.rev) this.take(r.q); }
    else if (r.s === 404 && !this.code) { if (!this.dirty) return this.mark(''); const b = this.body(), h = this.hash(); r = await this.call('POST', { body: b }); if (r.s === 200) return this.done(r.q, h); return this.fail(r); }
    else return this.fail(r);
    for (let i = 0; i < 3 && this.dirty; i++) { const b = this.body(), h = this.hash(); r = await this.call('PUT', { code: this.code, body: { base: this.rev, ...b } }); if (r.s === 200) { this.done(r.q, h); return; } if (r.s !== 409) return this.fail(r); if (this.busy) { this.mark('ok'); return this.soon(20000); } this.take(r.q); }
    this.keep(); this.mark('ok');
  },
  // 404：コードが消されたか、作り直された。古いコードで勝手に作り直さない
  fail(r) { if (r.s === 404 || r.s === 400) { this.code = ''; this.rev = 0; this.off = true; this.keep(); this.mark('gone'); return; } this.mark('net'); this.soon(r.s === 429 ? 60000 : 30000); },
  // サーバーの記録のほうが新しい。ここで変えていなければそのまま使い、両方で変えていれば、進んだほうを残して1つにする
  take(q) {
    const d = save.clean(q.d); if (!d) return; if (!d.own && save.own) d.own = [...new Set([...shop.from(d), ...save.own])]; /* 古い版のページが送った記録には、買った物が入っていない */ if (d.alka === null && save.alka !== null) { d.alka = save.alka; d.deco = [...save.deco]; } const mine = this.dirty && !this.fresh, a = mine ? this.body() : null, adm = q.adm || (a && a.adm) || ''; this.put(a && a.d ? this.join(save.clean(a.d), d, this.t > (q.at || 0)) : d, adm); this.rev = q.rev; if (!a) { this.h = this.hash(); this.t = q.at || 0; if (this.fresh) this.news = 'クラウドから、記録を戻した'; } this.fresh = false; this.keep();
  },
  put(d, adm) { const q = save.opt.quality, me = save.id; save.reset(); save.load(d); save.id = save.id || me; save.opt.quality = q; admin.take(adm); const k = save.hook; save.hook = null; save.store(); save.hook = k; if (ui.ready) ui.reload(); },
  join(a, b, mineNew) {
    const N = mineNew ? a : b, O = mineNew ? b : a, top = (x = {}, y = {}) => { const o = { ...y, ...x }; for (const k in y) o[k] = Math.max(+x[k] || 0, +y[k] || 0); return o; }, R = 'CBAS', o = { ...O, ...N };
    for (const k of ['kits', 'paints', 'looks', 'tunes', 'vehs', 'crew']) o[k] = { ...O[k], ...N[k] }; o.cleared = top(a.cleared, b.cleared); o.up = top(a.up, b.up); o.mini = top(a.mini, b.mini); o.prep = { ...N.prep }; o.money = Math.max(a.money, b.money); o.alka = a.alka === null && b.alka === null ? null : Math.max(a.alka || 0, b.alka || 0); o.deco = [...new Set([...(a.deco || []), ...(b.deco || [])])]; o.survival = Math.max(a.survival, b.survival);
    o.best = { ...a.best }; for (const k in b.best) if (!o.best[k] || R.indexOf(b.best[k]) > R.indexOf(o.best[k])) o.best[k] = b.best[k];
    o.train = { ...a.train }; for (const p in b.train) o.train[p] = Array.isArray(o.train[p]) && Array.isArray(b.train[p]) ? b.train[p].map((v, i) => Math.max(v, o.train[p][i] || 0)) : b.train[p];
    o.id = b.id || a.id; o.dv = Math.min(a.dv || 0, b.dv || 0); o.own = [...new Set([...(a.own || shop.from(a)), ...(b.own || shop.from(b))])]; for (const k of ['lord', 'gifts', 'ach', 'giants']) o[k] = [...new Set([...(a[k] || []), ...(b[k] || [])])]; o.sets = Array.from({ length: Math.max(SLOTS, (a.sets || []).length, (b.sets || []).length) }, (_, i) => (N.sets || [])[i] || (O.sets || [])[i] || null); return o;
  },
  // 引きつぎコードを使う。いまの記録は、コードの記録に置きかわる。できないときは理由を返す
  use(t) {
    const c = this.parse(t); if (!c) return Promise.resolve('コードは16文字。もう一度コピーして貼り付ける。');
    return this.line(async () => { const r = await this.call('GET', { code: c }), d = r.s === 200 && save.clean(r.q.d); if (!d) return r.s === 404 || r.s === 400 ? 'このコードの記録はない。作り直す前の、古いコードかもしれない。' : r.s === 429 ? '混み合っている。少し待って、もう一度押す。' : 'つながらない。電波を確かめて、もう一度押す。'; this.code = c; this.off = false; this.put(d, r.q.adm); this.rev = r.q.rev; this.h = this.hash(); this.t = r.q.at || 0; this.fresh = false; this.offer = ''; this.news = 'クラウドから、記録を戻した'; this.keep(); this.mark('ok'); return ''; });
  },
  // いまの記録で、新しいコードを作る。古いコードは使えなくなる
  renew() { return this.line(async () => { const old = this.code, b = this.body(), h = this.hash(); if (!b.d) return false; const r = await this.call('POST', { body: b }); if (r.s !== 200) { this.mark(this.st); return false; } this.code = ''; this.off = false; this.done(r.q, h); if (old) await this.call('DELETE', { code: old }); return true; }); },
  // クラウドの記録を消して、保存をやめる。端末の記録は残る
  stop() { return this.line(async () => { if (this.code) { const r = await this.call('DELETE', { code: this.code }); if (r.s !== 200 && r.s !== 404) return false; } this.code = ''; this.rev = 0; this.h = ''; this.off = true; this.keep(); this.mark(''); return true; }); },
};
