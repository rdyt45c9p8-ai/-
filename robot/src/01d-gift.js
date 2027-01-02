// ───────── 贈り物：管理者が、相手を1人選んで、コインや機体を渡す ─────────
// 贈り物は「だれあてか、番号、中身」に管理者の署名を付けた文字列。署名は合言葉から作る鍵でしか付けられず、確かめる鍵だけをここに置く。
// あて先のIDが合う人だけが、1回だけ受け取れる。合言葉を変えるときは、admin-hash.mjs が両方の値を出す
const SIGN_PUB = { x: 'gw4ZB9PPDcZSJDkPeRAtnRnTtdXL9-UFGHaC5PNy2fE', y: 'el6sjGQf27v-IgxESx8FoIFPTbzooeaY5lCEKIykU4w' };
const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), ub64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const seal = {
  alg: { name: 'ECDSA', namedCurve: 'P-256' }, how: { name: 'ECDSA', hash: 'SHA-256' },
  get can() { return !!(window.crypto && crypto.subtle); },
  async sign(t) { if (!admin.on || !this.can) return ''; try { const d = b64u(sha256('sign:' + admin.mem).match(/../g).map((h) => parseInt(h, 16))), k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', ...SIGN_PUB, d }, this.alg, false, ['sign']); return b64u(await crypto.subtle.sign(this.how, k, new TextEncoder().encode(t))); } catch (e) { return ''; } },
  async ok(t, s) { if (!this.can || typeof s !== 'string' || !/^[\w-]{86}$/.test(s)) return false; try { const k = this.pub || (this.pub = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', ...SIGN_PUB }, this.alg, false, ['verify'])); return await crypto.subtle.verify(this.how, k, ub64(s), new TextEncoder().encode(t)); } catch (e) { return false; } },
};
const ID_ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', newId = (n) => { const b = new Uint8Array(n); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b); else for (let i = 0; i < n; i++) b[i] = Math.random() * 256; return [...b].map((v) => ID_ABC[v & 31]).join(''); };
const idShow = (t) => t.replace(/^(.{4})(?=.)/, '$1-'), idOf = (t) => { const c = String(t || '').normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g, ''); return /^[2-9A-HJ-NP-Z]{8}$/.test(c) ? c : ''; };
const SETMAX = 16, ANY = '*', GDAYS = 3;
// ソブリンと専用パイロットを使えるか。管理者か、もらった人
const lordV = (v = 'u15') => admin.on || save.lord.includes(v), lordP = () => admin.on || save.lord.includes('p15');
const noExt = (q) => q.replace(/[?&]openExternalBrowser=1/, '').replace(/^&/, '?');
// 管理者の専用機と、中身の印。古いリンクが使えなくなるので、前からの番号は変えない
const LORD_BIT = { u15: 1, u27: 64, u38: 128, u43: 256, x01: 512, x02: 1024, x03: 2048 }, lordBit = (v) => LORD_BIT[v] || 0;
const gift = {
  offer: '',
  // 中身：c コイン、b 1 ソブリン、2 レグルス、4 養成、8 強化、16 作戦、32 全部、64・128・256 ほかの専用機（LORD_BIT）、set 組み立てた機体
  // to が ANY のときは、だれでも1人1回、GDAYS 日のあいだ受け取れる
  async make(to, g) { const any = to === ANY, body = b64u(new TextEncoder().encode(JSON.stringify([1, to, newId(10), g.c || 0, g.b || 0, ...(any ? [g.set || 0, g.own || [], Math.floor(Date.now() / 1000) + GDAYS * 86400, ...(g.a ? [g.a] : [])] : g.a ? [g.set || 0, g.own || [], 0, g.a] : [...(g.set || g.own && g.own.length ? [g.set || 0] : []), ...(g.own && g.own.length ? [g.own] : [])])]))), s = await seal.sign('gift:' + body); return s ? body + '.' + s : ''; },
  // openExternalBrowser は、LINEの中ではなく、いつものブラウザで開かせる印。中で開くと、記録が別になる
  link(c) { return (cloud.home ? location.origin + '/' : location.hostname.endsWith('.github.io') ? location.origin + location.pathname : WEB_PAGE) + '?openExternalBrowser=1#gift=' + c; },
  parse(t) { const m = /([\w-]{20,2000}\.[\w-]{86})/.exec(String(t || '').replace(/\s+/g, '').replace(/^.*#gift=/, '')); return m ? m[1] : ''; },
  // コードを調べる。受け取れないときは err に理由を入れる
  async read(t) {
    const c = this.parse(t); if (!c) return { err: '贈り物のコードではない。リンクかコードを、もう一度コピーして貼り付ける。' }; if (!seal.can) return { err: 'このページでは確かめられない。アドレスが https で始まるページで開く。' }; const [body, s] = c.split('.'); if (!(await seal.ok('gift:' + body, s))) return { err: 'このコードは正しくない。途中で切れているか、書き換えられている。' };
    let d; try { d = JSON.parse(new TextDecoder().decode(ub64(body))); } catch (e) { return { err: 'このコードは読めない。' }; } if (!Array.isArray(d) || d[0] !== 1) return { err: 'このコードは、新しい版のもの。ページを開き直す。' }; const [, to, no, coin, bits, set, more, end, al] = d; if (to === ANY) { if (!(end * 1000 > Date.now())) return { err: `この贈り物は、${GDAYS}日の期限が切れた。送った人に、もう一度送ってもらう。` }; } else if (to !== save.id) return { err: `これは、ID ${idShow(String(to))} の人への贈り物。あなたのIDは ${idShow(save.id)}。` }; if (save.gifts.includes(no)) return { err: 'この贈り物は、もう受け取った。' };
    const g = { no, c: clamp(Math.round(+coin) || 0, 0, 9999999), a: clamp(Math.round(+al) || 0, 0, 9999), b: bits & 4095, set: set ? net.look(set) : null, own: Array.isArray(more) ? more.filter((k) => shop.all().includes(k)).slice(0, 20) : [] }; if (set && !g.set) return { err: 'この機体は、新しい版のもの。ページを開き直す。' }; if (g.set) g.b |= lordBit(g.set.veh); return { g };
  },
  list(g) { return [g.c && `${g.c.toLocaleString('ja-JP')}コイン`, g.a && `${g.a.toLocaleString('ja-JP')}アルカ`, g.set && `${vehName(g.set.side, g.set.veh)}（部品と色をそろえた機体）`, ...LORDS.map((v) => !(g.set && g.set.veh === v) && g.b & lordBit(v) && `${vehName('republic', v)}（管理者の専用機）`), g.b & 2 && `${PILOT[KING].name}（専用パイロット）`, g.b & 4 && 'パイロット全員の養成が最大', g.b & 8 && '機体の強化が最大', g.b & 16 && '作戦が全部選べる', g.b & 32 && '機体、部品、整備士を全部', ...g.own.map((k) => shop.name(k) + (shop.kind(k) === 'crew' ? '（整備士）' : ''))].filter(Boolean); },
  apply(g) {
    if (g.set && !save.sets.includes(null) && save.sets.length >= SETMAX) return '機体を入れる所がいっぱい。格納庫の「保存」で1つ消してから、もう一度受け取る。'; save.gifts = [...save.gifts, g.no].slice(-300); save.money = Math.min(9999999, save.money + g.c); alka.add(g.a || 0); if (g.set) alka.grant(g.set.look); const own = (k) => { if (!save.lord.includes(k)) save.lord.push(k); }; for (const v of LORDS) if (g.b & lordBit(v)) own(v); if (g.b & 2) own('p15'); if (g.b & 4) admin.train(); if (g.b & 8) admin.upgrade(); if (g.b & 16) admin.open(); if (g.b & 32) shop.give(shop.all()); shop.give(g.own); if (g.set) shop.give([g.set.veh, ...shop.lack(g.set.veh, g.set.kit)]);
    if (g.set) { const { side, veh, paint, kit, look, tune } = g.set, q = { side, veh, paint, kit: fixKit(kit, veh), look: fixLook(look), tune: fixTune(tune) }, i = save.sets.indexOf(null); if (i < 0) save.sets.push(q); else save.sets[i] = q; } save.store(); return '';
  },
};
if (!save.id) save.id = newId(8);
if (/^#gift=/.test(location.hash)) { gift.offer = location.hash; history.replaceState(null, '', location.pathname + noExt(location.search)); }
