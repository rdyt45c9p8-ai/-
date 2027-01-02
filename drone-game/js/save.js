'use strict';
/* 進み具合の保存。いつも端末の中(localStorage)に書き、Claude のページで開いたときはクラウド(db)にも送る。
   データの中の at が「どの保存か」の目印。sync は、クラウドと同じだと分かっている保存の at */
{
  const KEY = 'alkalion-sky-save-1', SYNC = 'alkalion-sky-sync-1', BAK = 'alkalion-sky-backup-1';
  const fresh = () => ({ v: 1, money: 1000, own: { M01: { up: {}, paint: 'base' } }, cur: 'M01', wing: [null, null], clear: {}, best: 0, kills: 0, earned: 0, set: { sfx: .8, mus: .5, sens: 1, invert: false, auto: true, assist: true, easy: false, hi: true }, tips: 0, at: 0 });
  const fix = s => { const f = fresh(); if (!s || typeof s !== 'object' || !s.own) return f; const o = { ...f, ...s, set: { ...f.set, ...(s.set || {}) } }; o.own = {}; for (const id of Object.keys(s.own)) if (AK.byId[id] && AK.byId[id].no) { const c = s.own[id] || {}, up = {}; for (const k of Object.keys(AK.UPG)) up[k] = AK.clamp(Math.floor(+((c.up || {})[k]) || 0), 0, AK.UPMAX); o.own[id] = { up, paint: AK.PAINTS.some(p => p.id === c.paint) ? c.paint : 'base' }; } if (!o.own.M01) o.own.M01 = { up: {}, paint: 'base' }; if (!o.own[o.cur]) o.cur = 'M01'; o.wing = [0, 1].map(i => { const w = (o.wing || [])[i]; return w && o.own[w] && !AK.byId[w].adm && w !== o.cur ? w : null; }); if (o.wing[0] && o.wing[0] === o.wing[1]) o.wing[1] = null; o.money = Math.max(0, Math.round(+o.money || 0)); const cl = {}; for (const m of AK.MISSIONS) { const c = (o.clear || {})[m.no]; if (c) cl[m.no] = { st: [0, 1, 2].map(i => (c.st && c.st[i] ? 1 : 0)), t: +c.t || 0 }; } o.clear = cl; o.best = Math.max(0, Math.floor(+o.best || 0)); o.earned = Math.max(0, +o.earned || 0); o.at = Math.max(0, +o.at || 0); return o; };
  const count = s => Object.keys(s.own || {}).filter(id => !AK.byId[id] || !AK.byId[id].adm).length;
  const copy = s => JSON.parse(JSON.stringify(s)), gen = s => s.gen || 0;
  const isNew = s => !s.earned && Object.keys(s.own).length === 1 && !Object.keys(s.clear).length;
  const score = s => gen(s) * 1e9 + Object.keys(s.own).length * 1e6 + Object.keys(s.clear).length * 1e5 + s.earned * 1e-3;
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };

  /* state: local=端末だけ wait=確認中 save=送っている ok=クラウドに保存ずみ retry=つながらない pick=どちらを使うか聞いている deny=書けない full=いっぱい */
  const S = AK.save = { d: fresh(), state: 'local', last: 0, disk: true, onload: null, onstate: null, onpick: null, hold: () => false };
  let doc = null, ready = false, remote = null, sync = null, busy = false, t = 0, slow = 0, tries = 0; const sent = new Set();
  const state = s => { if (S.state !== s || s === 'ok') { S.state = s; S.onstate && S.onstate(); } };
  const mark = at => { sync = at; write(SYNC, String(at)); };
  const keep = () => { S.disk = write(KEY, JSON.stringify(S.d)); };
  const clean = () => S.d.at === sync;

  S.load = () => { try { const j = read(KEY); if (j) S.d = fix(JSON.parse(j)); } catch (e) { /* こわれていたら最初から */ } const y = read(SYNC); sync = y === null ? (S.d.at ? null : 0) : +y; S.disk = write(KEY + '-t', '1'); try { localStorage.removeItem(KEY + '-t'); } catch (e) { /* なし */ } connect(); return S.d; };
  S.put = () => { S.d.at = Math.max(Date.now(), S.d.at + 1); keep(); if (doc) { if (ready && S.state === 'ok') state('save'); clearTimeout(t); t = setTimeout(push, 700); } else S.onstate && S.onstate(); };
  S.flush = () => { clearTimeout(t); tries = 0; return push(); };

  /* クラウドへ送る。1回に1つずつ */
  async function push() {
    clearTimeout(t); if (!doc || !ready || busy || S.state === 'deny' || S.state === 'full') return;
    if (remote && remote.at !== sync && remote.at !== S.d.at) return S.settle();
    if (!S.d.at || clean()) return state('ok');
    busy = true; const body = copy(S.d); const was = remote; sent.add(body.at); state('save'); slow = setTimeout(() => state('retry'), 10000); let wait = 0;
    try { await doc.set(body); mark(body.at); if (remote === was) remote = body; S.last = Date.now(); tries = 0; }
    catch (e) { const c = e && e.code; if (c === 'invalid_argument' || c === 'transform_error') wait = 'deny'; else if (c === 'quota_exceeded') wait = 'full'; else if (c === 'revoked' || c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed') wait = 'local'; else wait = Math.min(60, 4 * 2 ** tries++) * (800 + Math.random() * 400); }
    clearTimeout(slow); busy = false;
    if (typeof wait === 'string') { if (wait === 'local') doc = null; state(wait); } else if (wait) { state('retry'); t = setTimeout(push, wait); } else push();
  }

  /* クラウドの中身と、この端末の中身をくらべて、どちらを使うか決める */
  S.settle = quiet => {
    if (!ready || busy || !remote) return; const c = remote;
    if (c.at === S.d.at) { mark(c.at); S.last = S.last || c.at; return state('ok'); }
    if (sync === null) { if (S.d.at > c.at && score(S.d) >= score(c)) mark(c.at); else if (S.d.at < c.at && score(c) >= score(S.d)) mark(S.d.at); }   // 1.0 のデータ
    if (c.at === sync) return push();
    if (!quiet && S.hold()) { clearTimeout(t); t = setTimeout(push, 1500); return; }   // 戦闘中は入れかえない。終わってから
    if (clean() || (isNew(S.d) && gen(S.d) <= gen(c))) return adopt(c, quiet);
    if (isNew(c) && gen(c) <= gen(S.d)) { mark(c.at); return push(); }
    if (quiet) return; state('pick'); S.onpick && S.onpick(S.d, c);
  };
  const adopt = (c, quiet) => { S.d = copy(c); keep(); mark(c.at); S.last = c.at; state('ok'); if (S.onload) S.onload(quiet); };
  S.pick = cloud => { const c = remote; if (!c) return; write(BAK, JSON.stringify(cloud ? S.d : c)); S.state = 'save'; if (cloud) adopt(c); else { mark(c.at); push(); } };
  S.backup = () => { try { const j = read(BAK); return j ? fix(JSON.parse(j)) : null; } catch (e) { return null; } };
  S.swap = () => { const b = S.backup(); if (!b) return false; write(BAK, JSON.stringify(S.d)); b.at = S.d.at; b.gen = Math.max(gen(b), gen(S.d)); S.d = b; S.put(); return true; };

  async function connect() {
    if (!window.claude || !window.claude.use) return; state('wait'); let w = setTimeout(() => { if (!ready) state('retry'); }, 12000);
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), id = db && user ? await user.id() : null; if (!id) { clearTimeout(w); return state('local'); }
      doc = db.doc('data/users/' + id + '/alkalion'); let n = 0;
      const listen = () => doc && doc.onSnapshot(s => {
        const m = s.metadata || {}; if (m.fromCache || m.hasPendingWrites) return; clearTimeout(w); n = 0; const first = !ready; ready = true;
        if (!s.exists) { remote = null; if (!busy) { mark(0); push(); } return; }
        const c = fix(copy(s.data())); if (sent.has(c.at)) { if (c.at < sync) return; if (!busy && c.at > sync) mark(c.at); } remote = c; if (!busy) { if (first && S.state !== 'ok') state('save'); S.settle(); }
      }, e => { const c = e && e.code; if (c === 'unavailable' || c === 'resource_exhausted') { state('retry'); setTimeout(listen, Math.min(60, 4 * 2 ** n++) * 1000); } else { clearTimeout(w); doc = null; state('local'); } });
      listen();
    } catch (e) { clearTimeout(w); doc = null; state('local'); }
  }
  document.addEventListener('visibilitychange', () => { if (doc) S.flush(); }); addEventListener('pagehide', () => { if (doc) S.flush(); }); addEventListener('online', () => { if (doc) S.flush(); });

  /* 今の乗機。管理者用の機体は、持ち主だと分かっているときだけ。それ以外は前に乗っていた機体 */
  S.cur = () => { const d = S.d, c = AK.byId[d.cur]; if (!c || !c.adm || (AK.admin && AK.admin.on)) return d.cur; return d.home && d.own[d.home] && !AK.byId[d.home].adm ? d.home : Object.keys(d.own).filter(id => !AK.byId[id].adm).pop() || 'M01'; };
  S.count = count;
  S.code = () => { const s = JSON.stringify(S.d), b = btoa(unescape(encodeURIComponent(s))); let h = 7; for (const c of b) h = (h * 31 + c.charCodeAt(0)) % 99991; return 'AK1-' + h + '-' + b; };
  S.fromCode = c => { const m = String(c).replace(/\s+/g, '').match(/^AK1-(\d+)-(.+)$/); if (!m) return false; let h = 7; for (const x of m[2]) h = (h * 31 + x.charCodeAt(0)) % 99991; if (h !== +m[1]) return false; try { const g = gen(S.d) + 1, at = S.d.at; S.d = fix(JSON.parse(decodeURIComponent(escape(atob(m[2]))))); S.d.gen = Math.max(g, gen(S.d)); S.d.at = at; S.put(); return true; } catch (e) { return false; } };
  /* 進み具合だけを入れかえる(設定はそのまま)。今のデータは「1つ前のデータ」に残す */
  S.replace = p => { const d = S.d; write(BAK, JSON.stringify(d)); S.d = fix({ ...copy(p), set: d.set, tips: d.tips, at: d.at }); S.d.gen = gen(d) + 1; S.put(); return true; };
  S.reset = () => { const set = S.d.set, g = gen(S.d) + 1, at = S.d.at; S.d = fresh(); S.d.set = set; S.d.gen = g; S.d.at = at; S.put(); };
}
