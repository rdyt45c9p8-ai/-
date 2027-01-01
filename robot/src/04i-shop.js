// ───────── 買い物：機体、武器と部品、整備士をコインで手に入れる ─────────
// 値段は、実際に戦わせて測った強さ（POWER）から決める。強い物ほど高い。
// 記号：機体 u5、整備士 m3、頭 h2、その機体だけの部品 u5a2、どの機体にも付くカタログの部品 ca4
const POWER = { ace: 48, tank: 114, jet: 100, spider: 105, wheel: 74, titan: 161, u0: 62, u1: 103, u2: 83, u3: 167, u4: 43, u5: 98, u6: 175, u7: 62, u8: 122, u9: 172, u10: 91, u11: 238, u12: 35, u13: 690, u14: 100, u16: 85, u17: 139, u18: 109, m0: 15, m1: 19, m2: 12, m3: 24, m4: 15, m5: 19, m6: 22, m7: 16, m8: 15, m9: 19, h1: 24, h2: 17, h3: 12, h4: 16, co0: 20, co1: 27, co2: 18, co3: 16, co4: 16, co5: 24, u1a1: 26, u1a2: 19, u1a3: 27, u1a4: 13, ca0: 15, ca1: 30, ca2: 9, ca3: 27, ca4: 4, ca5: 27, ca6: 29, ca7: 20, ca8: 19, ca9: 12, ca10: 25, ca11: 41, ca12: 20, u1s1: 40, u1s2: 20, u1s3: 6, u1s4: 63, cs0: 19, cs1: 38, cs2: 13, cs3: 4, cs4: 57, cs5: 9, cs6: 19, cs7: 18, cs8: 28, cs9: 8, cs10: 20, cs11: 43, cs12: 48, u1b1: 22, u1b2: 55, u1b3: 17, u1b4: 14, cb0: 16, cb1: 17, cb2: 58, cb3: 19, cb4: 10, cb5: 24, cb6: 16, u1w1: 26, u1w2: 8, u1w4: 21, u2a1: 10, u2a2: 13, u2a3: 13, u2a4: 12, u2s1: 4, u2s2: 4, u2s3: 20, u2s4: 7, u2b1: 16, u2b2: 23, u2b3: 18, u2b4: 5, u2w0: 17, u2w1: 37, u2w2: 27, u2w4: 16, u3a1: 24, u3a2: 4, u3a3: 12, u3a4: 10, u3s1: 9, u3s2: 5, u3s3: 25, u3s4: 36, u3b1: 16, u3b2: 41, u3b3: 23, u3b4: 9, u3w1: 10, u3w4: 14, u4a1: 21, u4a2: 14, u4a3: 7, u4a4: 25, u4s1: 12, u4s2: 4, u4s3: 43, u4s4: 4, u4b1: 23, u4b2: 19, u4b3: 25, u4b4: 13, u4w1: 52, u4w2: 18, u4w4: 20, u5a1: 11, u5a2: 14, u5a3: 22, u5a4: 9, u5s1: 14, u5s2: 4, u5s3: 54, u5s4: 12, u5b1: 20, u5b2: 45, u5b3: 25, u5b4: 20, u5w2: 16, u5w3: 17, u5w4: 22, u6a1: 22, u6a2: 19, u6a3: 21, u6a4: 9, u6s1: 12, u6s2: 10, u6s3: 54, u6s4: 8, u6b1: 22, u6b2: 39, u6b3: 20, u6b4: 12, u6w0: 11, u7a1: 14, u7a2: 15, u7a3: 24, u7a4: 4, u7b1: 24, u7b2: 19, u7b3: 8, u7b4: 18, u7w1: 38, u7w2: 18, u7w3: 23, u8a1: 18, u8a2: 12, u8a3: 13, u8a4: 8, u8s1: 12, u8s2: 10, u8s3: 12, u8s4: 16, u8b1: 11, u8b2: 68, u8b3: 4, u8b4: 4, u8w0: 19, u8w2: 15, u8w4: 9, u9a1: 24, u9a2: 9, u9a3: 15, u9a4: 9, u9s1: 13, u9s2: 17, u9s3: 55, u9s4: 9, u9b1: 15, u9b2: 47, u9b3: 17, u9b4: 12, u9w2: 19, u9w3: 24, u9w4: 31, u10a1: 28, u10a2: 14, u10a3: 38, u10a4: 5, u10s1: 49, u10s2: 18, u10s3: 61, u10s4: 4, u10b1: 4, u10b2: 52, u10b3: 15, u10b4: 8, u10w1: 18, u10w3: 6, u10w4: 13, u0a1: 23, u0a2: 14, u0a3: 23, u0a4: 9, u0s1: 34, u0s2: 13, u0s3: 12, u0s4: 56, u0b1: 19, u0b2: 45, u0b3: 16, u0b4: 11, u0w1: 24, u0w2: 7, u0w4: 41, u9a0: 26, u6b0: 14, u2a0: 26, u8a0: 20, u8b0: 18, u7b0: 17, u9b0: 14, u9w1: 7, u7a0: 17, u7s1: 23, u5b0: 13, u10w2: 33, u16o1: 35, u16o2: 22, u16o3: 7, u16o4: 13, u16a1: 37, u16a2: 16, u16a3: 19, u16a4: 6, u16s1: 44, u16s2: 7, u16s3: 4, u16s4: 4, u16b1: 18, u16b2: 58, u16b3: 18, u16b4: 12, u16w0: 15, u16w2: 43, u16w3: 17, u17o1: 20, u17o2: 15, u17o3: 20, u17o4: 20, u17a1: 37, u17a2: 14, u17a3: 29, u17a4: 8, u17s1: 38, u17s2: 54, u17s3: 8, u17s4: 7, u17b1: 13, u17b2: 62, u17b3: 20, u17b4: 13, u17w1: 8, u17w3: 14, u17w4: 20, u18o1: 15, u18o2: 16, u18o3: 13, u18o4: 26, u18a1: 36, u18a2: 27, u18a3: 21, u18a4: 14, u18s1: 11, u18s2: 25, u18s3: 12, u18s4: 18, u18b1: 17, u18b2: 14, u18b3: 18, u18b4: 21, u18w0: 32, u18w1: 24, u18w4: 16, cw0: 17, cw1: 19, cw2: 9, cw3: 30, cw4: 17, cw5: 26, cw6: 8, cw7: 24, cw8: 4, cw9: 15, cw10: 12, cw11: 13, cw12: 24 };
const START = ['u0', 'm0'], PGS = ['o', 'a', 's', 'b'], yen = (n) => n.toLocaleString('ja-JP');
const shop = {
  // 部品の記号。ほかの機体と同じ部品は、同じ記号になる（1回買えばどちらでも使える）
  key(v, g, i) { if (i >= 5) return 'c' + g + (i - 5); let q = MODS[v][g][i]; if (g === 'o' && q === HEADS[i]) return 'h' + i; while (q && q.src) { [v, g, i] = q.src; q = MODS[v][g][i]; } return v + g + i; },
  // 機体を買うと、はじめから付いてくる物
  stock(v, g, i) { return !MODS[v] || (g === 'w' ? GUN0[v].includes(i) : i === 0) || v === 'u15' && i < 5; },
  has(k) { return k === 'u15' ? lordV() : !!save.own && save.own.includes(k); },
  got(v, g, i) { return this.stock(v, g, i) || this.has(this.key(v, g, i)); },
  // 組み合わせのうち、持っていない物の記号
  lack(v, kit) { if (!MODS[v] || !kit) return []; const L = []; for (const g of PGS) if ((g !== 's' || podsOf(v)) && !this.got(v, g, kit[g] || 0)) L.push(this.key(v, g, kit[g])); for (const i of gunsOf(v, kit)) if (!this.got(v, 'w', i)) L.push(this.key(v, 'w', i)); return [...new Set(L)]; },
  kind(k) { return VEH[k] ? 'veh' : /^m\d$/.test(k) ? 'crew' : /^[ch]/.test(k) ? 'cat' : 'part'; },
  power(k) { return POWER[k] || 0; },
  // 1つの機体だけで使う物は強さ1につき45コイン。どの機体でも使えるカタログの物と整備士は、その2倍
  price(k) { const t = this.kind(k); return Math.max(100, Math.round(this.power(k) * (t === 'veh' || t === 'part' ? 45 : 90) / 50) * 50); },
  sum(L) { return L.reduce((a, k) => a + this.price(k), 0); },
  name(k) { if (VEH[k]) return vehName(vehsOf('republic', true).includes(k) ? 'republic' : 'empire', k); if (this.kind(k) === 'crew') return STAFF[+k[1]].n; const m = /^(c|h|u\d+)([oasbw]?)(\d+)$/.exec(k); if (!m) return k; const [, v, g, i] = m, q = v === 'h' ? HEADS[+i] : v === 'c' ? g === 'w' ? CATW[+i] : MODS.u0[g][+i + 5] : MODS[v][g][+i]; return q ? q.name || q.n : k; },
  // 正しい記号の一覧。贈り物で届いた物を確かめるときにも使う
  all() { if (this.L) return this.L; const S = new Set(Object.keys(VEH).filter((v) => v !== 'u15' && VEH_OK.republic.concat(VEH_OK.empire).includes(v))); STAFF.forEach((_, i) => S.add('m' + i)); for (const v in MODS) { if (v === 'u15') continue; for (const g of [...PGS, 'w']) { const n = g === 'w' ? 5 : MODS[v][g].length; for (let i = 0; i < n; i++) if (!this.stock(v, g, i) && (g !== 's' || podsOf(v))) S.add(this.key(v, g, i)); } } CATW.forEach((_, i) => S.add('cw' + i)); return (this.L = [...S]); },
  give(L) { const A = this.all(); save.own = [...new Set([...(save.own || START), ...L.filter((k) => A.includes(k))])]; },
  // 買う。足りないときは、足りない数を返す
  buy(L) { const c = this.sum(L); if (save.money < c) return c - save.money; save.money -= c; this.give(L); save.store(); return 0; },
  // 買い物ができる前の記録から、使っていた物を拾う。選んでいた機体と、手を加えた機体、付けていた部品、担当の整備士が残る
  from(d) {
    const S = new Set(START), put = (v, kit) => { if (!VEH[v]) return; S.add(v); if (MODS[v] && kit) { const K = fixKit(kit); for (const g of PGS) if (MODS[v][g][K[g]] && !this.stock(v, g, K[g])) S.add(this.key(v, g, K[g])); for (const i of gunsOf(v, K)) if (!this.stock(v, 'w', i)) S.add(this.key(v, 'w', i)); } }, o = (x) => x || {}, kits = o(d.kits), plain = (k) => !k || !PGS.some((g) => k[g]) && !k.w;
    for (const [s, v0] of [['republic', 'u1'], ['empire', 'u10']]) { const v = o(d.vehs)[s]; if (v && (d.side === s && v !== 'u0' || o(d.cleared)[s] > 0 || v !== v0)) put(v, kits[v]); }
    for (const v in kits) if (!plain(kits[v])) put(v, kits[v]); for (const v in o(d.paints)) if (d.paints[v]) put(v, kits[v]); for (const v in o(d.looks)) if (lookTag(fixLook(d.looks[v]))) put(v, kits[v]); for (const v in o(d.tunes)) if (fixTune(d.tunes[v]).some(Boolean)) put(v, kits[v]); for (const k in o(d.crew)) if (k.includes('-')) { const v = k.split('-')[1]; put(v, kits[v]); }
    for (const q of d.sets || []) if (q) put(q.veh, q.kit); const V = o(d.vs); if (V.veh) { if (V.veh[0] && V.veh[0] !== 'u1') put(V.veh[0], kits[V.veh[0]]); if (V.two && V.veh[1] && V.veh[1] !== 'u10') put(V.veh[1], kits[V.veh[1]]); } if (d.mech) S.add('m' + d.mech); return [...S].filter((k) => START.includes(k) || this.all().includes(k));
  },
  // 記録を読んだあとに呼ぶ。持っていない物を使っている所を直す
  tidy() {
    { const A = this.all(); save.own = save.own ? [...new Set([...START, ...save.own.filter((k) => A.includes(k))])] : this.from(save); } save.see = save.fit = null; for (const s of ['republic', 'empire']) if (!vehsOf(s).includes(save.vehs[s]) || !this.has(save.vehs[s])) save.vehs[s] = 'u0'; if (!this.has('m' + save.mech)) save.mech = 0;
    for (const v in save.kits) { const K = save.kits[v]; if (!MODS[v]) continue; for (const g of PGS) if (K[g] && !this.got(v, g, K[g])) K[g] = 0; if (K.w && gunsOf(v, K).some((i) => !this.got(v, 'w', i))) K.w = null; } this.seats();
  },
  // 対戦で人が動かす席は、持っている機体だけ
  seats() { const C = save.vs; for (const i of C.two ? [0, 1] : [0]) if (!this.has(C.veh[i]) || !vehsOf(C.side[i]).includes(C.veh[i])) { const v = save.vehs[C.side[i]]; C.veh[i] = this.has(v) ? v : 'u0'; C.set[i] = ''; } },
  // ── 仮に付けて見る ── save.see は見ているだけの機体、save.fit は仮に付けた部品
  edit(f) { const v = save.veh, K = { ...save.kit, w: save.kit.w && [...save.kit.w] }; f(K); save.fit = { v, kit: K }; this.settle(); },
  settle() { const F = save.fit; if (F && !this.lack(F.v, F.kit).length) { save.kits[F.v] = F.kit; save.fit = null; } },
  // いま見ている物のうち、まだ買っていない物
  cart() { return [...(save.see && save.veh === save.see.v && !this.has(save.see.v) ? [save.see.v] : []), ...this.lack(save.veh, save.kit)]; },
  drop() { save.see = save.fit = null; },
};
