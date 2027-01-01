// ───────── 管理者：合言葉の照合と、1人で遊ぶときだけの特別な力 ─────────
// 合言葉そのものは、ここには書かない。変えるときは admin-hash.mjs で新しい文字列を作り、ADMIN_OK に入れる
const ADMIN_KEY = 'arkaion-admin-v1', ADMIN_OK = '1e545d4f8bef7b0d975f247c3e067666510b2dd26c46f6a95d1fc84f0f97ddff';
const sha256 = (() => {
  const K = [], H0 = [], fr = (v) => ((v - Math.floor(v)) * 4294967296) | 0; for (let n = 2; K.length < 64; n++) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (!p) continue; if (H0.length < 8) H0.push(fr(Math.sqrt(n))); K.push(fr(Math.cbrt(n))); }
  return (t) => {
    const s = new TextEncoder().encode(t), L = ((s.length + 8) >> 6) + 1, B = new Uint8Array(L * 64), D = new DataView(B.buffer), H = H0.slice(), W = new Int32Array(64); B.set(s); B[s.length] = 128; D.setUint32(L * 64 - 4, s.length * 8); const r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < B.length; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = D.getInt32(o + i * 4); for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = (W[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + W[i - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10))) | 0; }
      let [a, b, c, d, e, f, g, h] = H; for (let i = 0; i < 64; i++) { const x = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0, y = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + x) | 0; d = c; c = b; b = a; a = (x + y) | 0; }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
  };
})();
// 大文字と小文字、全角と半角、記号、空白のちがいは気にしない
const plainWord = (t) => String(t).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
// 総当たりに時間がかかるように、何度も重ねる
const stretch = (t) => { let h = sha256('arkaion:' + plainWord(t)); for (let i = 0; i < 6000; i++) h = sha256(h + i); return h; };
// 覚えやすいほうのコマンド。これを正しく打つと、ADMIN_KEY2 がほどけて、もとの合言葉と同じ印が出てくる（作り方は admin-hash.mjs）
const ADMIN_KEY2 = '8b9c555a680eed0045ddee65597f9cbb1ecc80f6704d72dc9288c5a1feca7eff', kana = (t) => plainWord(t).replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
const mask = (t) => { let h = sha256('alkalion:' + kana(t)); for (let i = 0; i < 60000; i++) h = sha256(h + i); return h; };
const xorHex = (a, b) => a.match(/../g).map((v, i) => (parseInt(v, 16) ^ parseInt(b.slice(i * 2, i * 2 + 2), 16)).toString(16).padStart(2, '0')).join('');
const admin = {
  on: false, mem: '',
  // 戦闘中の効き目。ページを開き直すと元に戻る
  ch: { god: false, ammo: false, ult: false, power: 1, speed: 1, time: 1 },
  load() { try { const t = localStorage.getItem(ADMIN_KEY); this.on = !!t && sha256('ok:' + t) === ADMIN_OK; this.mem = this.on ? t : ''; } catch (e) { /* 保存が使えない環境では、開くたびに合言葉を入れる */ } },
  unlock(t) { if (!plainWord(t)) return false; const good = (h) => sha256('ok:' + h) === ADMIN_OK; let h = stretch(t); if (!good(h)) { h = xorHex(ADMIN_KEY2, mask(t)); if (!good(h)) return false; } this.take(h); save.store(); return true; },
  // クラウド保存に入れる印。合言葉そのものではない
  get token() { return this.on ? this.mem : ''; },
  // クラウドから届いた印を確かめて、この端末でも覚える
  take(h) { const ok = !!h && sha256('ok:' + h) === ADMIN_OK; if (!ok) { if (this.on) this.quit(true); return; } this.on = true; this.mem = h; try { localStorage.setItem(ADMIN_KEY, h); } catch (e) { /* 同上 */ } },
  quit(still) { this.on = false; this.mem = ''; Object.assign(this.ch, { god: false, ammo: false, ult: false, power: 1, speed: 1, time: 1 }); try { localStorage.removeItem(ADMIN_KEY); } catch (e) { /* 同上 */ } if (!still) save.store(); },
  // 1人のとき、CPUとの対戦、2人対戦、オンラインのどれでも効く。who：2人対戦で、だれに効かせるか（0 は両方）
  who: 1, get live() { return this.on && !!game.player; },
  mine() { return game.duo ? game.seats.filter((s, i) => !this.who || this.who === i + 1).map((s) => s.m) : [game.player]; },
  holds(m) { return this.live && (game.duo ? !!m.seat && (!this.who || game.seats[this.who - 1].m === m) : m === game.player); },
  get far() { return !!(game.vs && game.vs.net); },
  get god() { return this.ch.god && this.live; }, get fast() { return this.live ? this.ch.speed : 1; },
  get busy() { return this.live && (this.ch.god || this.ch.ammo || this.ch.ult || this.ch.power !== 1 || this.ch.speed !== 1 || this.ch.time !== 1 && !this.far); },
  // 戦闘の1コマごとに呼ぶ。時間の進み方を返す
  tick(dt) {
    if (this.far) net.lords(); if (!game.player) return dt; const C = this.ch;
    for (const P of game.duo ? game.seats.map((s) => s.m) : [game.player]) { if (!P) continue; if (P.dm0 === undefined) { if (!this.on) continue; P.dm0 = P.dmgMul; } const v = this.holds(P); P.dmgMul = P.dm0 * (v ? C.power : 1); if (!v || !P.alive) continue; if (C.ammo) { P.en = P.maxEn; P.heat = false; for (const A of P.arms) { A.n = A.W.ammo; A.dry = false; } if (P.pod) { P.podN = P.podX; P.podT = 0; } } if (C.ult && P.awake <= 0) P.gauge = 100; }
    return !this.live || game.cine || this.far ? dt : dt * C.time;
  },
  heal() { if (!this.live) return false; const L = this.mine().filter((P) => P && P.alive); for (const P of L) { P.hp = P.maxHp; P.bar = P.barMax; P.en = P.maxEn; P.heat = false; } return L.length > 0; },
  // 敵を全部倒す。オンラインでは、相手の端末に署名付きで知らせて、そこで倒れてもらう
  kill() {
    const P = this.mine()[0], V = game.vs; if (!this.live || game.over || !P || V && (!V.live || V.end !== null)) return -1; const L = game.ents.filter((e) => e.alive && e.team !== P.team); if (this.far) { if (!seal.can) return -1; const r = V.round; net.herald(true).then(() => { net.emit('X', r); net.smite(P, r); net.pump(true); }); return L.length; }
    for (const e of L) { e.minHp = 0; e.hp = 0; e.die({ src: P }); } return L.length;
  },
  // 作戦を成功で終える。対戦では、相手を全部倒して1本取る
  win() { if (!this.live || game.over || game.mission.train || game.mission.survival) return false; if (game.vs) return this.kill() > 0; this.kill(); game.script = game.until = null; game.over = 'win'; game.overT = 2.2; hud.boss(null); hud.note('作戦成功'); audio.play('win'); setTimeout(() => bark(game.player, 'win'), 700); return true; },
  // 機体を呼び出す。v は機体か 'boss'（巨大要塞）、foe は敵か味方か。できないときは理由を返す
  summon(v, foe) {
    const P = this.live && this.mine()[0]; if (!P) return '戦闘中に使える'; if (this.far) return 'オンラインの対戦では、機体を呼べない'; if (!P.alive || game.over) return 'いまは呼べない'; if (game.ents.filter((e) => e.alive).length > 11) return 'これ以上は呼べない。先に敵を倒す';
    if (game.vs) return this.join(v, foe, P); if (v === 'boss') { if (!foe) return '巨大要塞は、敵としてだけ呼べる'; if (game.ents.some((e) => e.kind === 'boss')) return '巨大要塞は、もういる'; game.bossIn(); return ''; }
    const own = foe ? game.foe : game.side, sd = vehsOf(own, true).includes(v) ? own : own === 'republic' ? 'empire' : 'republic', q = game.free(P.pos.x, P.pos.z, foe ? 70 : 24, foe ? 110 : 42, game.camYaw + (foe ? 0 : 1.6), 0.9), king = v === 'u15'; if (king) { game.king(foe ? 1 : 0, q); return ''; }
    const m = game.spawn('ace', sd, foe ? 1 : 0, q.x, q.z, { veh: v, kit: MODS[v] ? randKit(v) : undefined, hp: foe ? 1100 : 900 }); m.sub = true; m.dmgMul *= foe ? 0.5 : 1.4; if (!foe) m.tag = '味方の' + m.name; return '';
  },
  // 1台の対戦に呼ぶ。敵は、残っているほかの組に入る。次の1本が始まると帰る
  join(v, foe, P) {
    const V = game.vs, T = V.m.filter((m) => m.alive && m.team !== P.team).map((m) => m.team); if (v === 'boss') return '巨大要塞は、対戦では呼べない'; if (!V.live || V.end !== null || foe && !T.length) return 'いまは呼べない'; const sd = vehsOf(P.side, true).includes(v) ? P.side : P.side === 'republic' ? 'empire' : 'republic', q = game.free(P.pos.x, P.pos.z, foe ? 60 : 22, foe ? 95 : 40, game.camYaw + (foe ? 0 : 1.6), 0.9);
    const m = game.spawn('ace', sd, foe ? T[0] : P.team, q.x, q.z, { veh: v, pl: LORDS.includes(v) ? KING : undefined, kit: MODS[v] ? randKit(v) : undefined, hp: 1600 }); m.sub = true; m.dmgMul *= 0.6; m.tag = (foe ? '呼ばれた' : '味方の') + m.name; return '';
  },
  // 記録
  coin(n) { save.money = clamp(Math.round(save.money + n), 0, 9999999); save.store(); return save.money; },
  train() { for (const p in PILOT) if (PILOT[p]) save.train[p] = Array(6).fill(TR_MAX); save.store(); },
  upgrade() { for (const k in save.up) save.up[k] = 5; save.store(); },
  open() { for (const k in save.cleared) save.cleared[k] = CAMP; save.store(); },
  ride(v = 'u15') { save.veh = v; save.crew[save.side + '-' + v] = KING; save.store(); },
};
admin.load();
