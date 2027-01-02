'use strict';
/* 進み具合の保存。端末の中(localStorage)と、使える場合は Claude のアカウント(db)の両方 */
{
  const KEY = 'alkalion-sky-save-1';
  const fresh = () => ({ v: 1, money: 1000, own: { M01: { up: {}, paint: 'base' } }, cur: 'M01', wing: [null, null], clear: {}, best: 0, kills: 0, earned: 0, set: { sfx: .8, mus: .5, sens: 1, invert: false, auto: true, assist: true, easy: false, hi: true }, tips: 0, at: 0 });
  const fix = s => { const f = fresh(); if (!s || typeof s !== 'object' || !s.own) return f; const o = { ...f, ...s, set: { ...f.set, ...(s.set || {}) } }; o.own = {}; for (const id of Object.keys(s.own)) if (AK.byId[id] && AK.byId[id].no) { const c = s.own[id] || {}, up = {}; for (const k of Object.keys(AK.UPG)) up[k] = AK.clamp(Math.floor(+((c.up || {})[k]) || 0), 0, AK.UPMAX); o.own[id] = { up, paint: AK.PAINTS.some(p => p.id === c.paint) ? c.paint : 'base' }; } if (!o.own.M01) o.own.M01 = { up: {}, paint: 'base' }; if (!o.own[o.cur]) o.cur = 'M01'; o.wing = [0, 1].map(i => { const w = (o.wing || [])[i]; return w && o.own[w] && w !== o.cur ? w : null; }); if (o.wing[0] && o.wing[0] === o.wing[1]) o.wing[1] = null; o.money = Math.max(0, Math.round(+o.money || 0)); const cl = {}; for (const m of AK.MISSIONS) { const c = (o.clear || {})[m.no]; if (c) cl[m.no] = { st: [0, 1, 2].map(i => (c.st && c.st[i] ? 1 : 0)), t: +c.t || 0 }; } o.clear = cl; o.best = Math.max(0, Math.floor(+o.best || 0)); return o; };
  const score = s => (s.gen || 0) * 1e9 + Object.keys(s.own).length * 1e6 + Object.keys(s.clear).length * 1e5 + (s.earned || 0) * 1e-3 + (s.at || 0) * 1e-13;
  const S = AK.save = { d: fresh(), doc: null, onload: null, state: 'local' };
  let t = 0, busy = false, dirty = false;
  S.load = () => { try { const j = localStorage.getItem(KEY); if (j) S.d = fix(JSON.parse(j)); } catch (e) { /* 保存領域なし */ } S.cloud(); return S.d; };
  S.put = () => { S.d.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S.d)); } catch (e) { /* 保存領域なし */ } dirty = true; clearTimeout(t); t = setTimeout(push, 1500); };
  async function push() { if (!S.doc || busy || !dirty) return; busy = true; dirty = false; try { await S.doc.set(JSON.parse(JSON.stringify(S.d))); S.state = 'cloud'; } catch (e) { dirty = true; S.state = 'local'; } busy = false; if (dirty) t = setTimeout(push, 8000); }
  S.cloud = async () => {
    try { if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const doc = db.doc('data/users/' + id + '/alkalion'), snap = await doc.get(); if (snap.metadata && snap.metadata.fromCache && !snap.exists) return; S.doc = doc; S.state = 'cloud';
      if (snap.exists) { const c = fix(JSON.parse(JSON.stringify(snap.data()))); if (score(c) > score(S.d)) { S.d = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* なし */ } S.onload && S.onload(); } else if (score(S.d) > score(c)) { dirty = true; push(); } } else { dirty = true; push(); } } catch (e) { S.state = 'local'; }
  };
  S.code = () => { const s = JSON.stringify(S.d), b = btoa(unescape(encodeURIComponent(s))); let h = 7; for (const c of b) h = (h * 31 + c.charCodeAt(0)) % 99991; return 'AK1-' + h + '-' + b; };
  S.fromCode = c => { const m = String(c).replace(/\s+/g, '').match(/^AK1-(\d+)-(.+)$/); if (!m) return false; let h = 7; for (const x of m[2]) h = (h * 31 + x.charCodeAt(0)) % 99991; if (h !== +m[1]) return false; try { const g = (S.d.gen || 0) + 1; S.d = fix(JSON.parse(decodeURIComponent(escape(atob(m[2]))))); S.d.gen = Math.max(g, S.d.gen || 0); S.put(); return true; } catch (e) { return false; } };
  S.reset = () => { const set = S.d.set, g = (S.d.gen || 0) + 1; S.d = fresh(); S.d.set = set; S.d.gen = g; S.put(); };
}
