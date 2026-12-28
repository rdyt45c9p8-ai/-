// ───────── オンラインの通信の経路 ─────────
// どちらの経路も「いちばん新しい1通」だけを、部屋の全員に送る。届かないことがある前提で、大事なことは 14d-net.js が届くまで送り直す。
// 使い方：await L.open(番号, 部屋を作った側か) → L.send(内容)。L.me は自分の番号（0 が部屋を作った人、1〜3 が入った人）。
// 呼ばれるもの：L.get(番号, 内容) 届いたとき、L.join(番号) 人が入ったとき、L.gone(番号, 理由) 人がいなくなったとき（この2つは作った側だけ）、L.end(理由) 部屋が終わったとき、L.cap() 部屋に入れる人数
const NET_ERR = {
  none: 'その番号の部屋が見つからない。番号と、相手が部屋を開いたままかを確かめて。', full: 'その部屋は、もう人数がそろっているか、対戦の途中。', taken: '番号が重なった。もう一度「部屋を作る」を押して。',
  server: '中継サービスにつながらない。通信の状態を確かめて、もう一度試して。', path: '相手の端末まで通信が届かなかった。どちらかが別のWi-Fiや回線に替えると、つながることがある。',
  ver: '相手とゲームのバージョンが違う。全員がページを読み直して。', left: '相手が部屋を出た。', lost: '相手との通信が切れた。', off: 'この画面では、オンラインにつなげられない。',
};
const netErr = (k) => Object.assign(new Error(k), { net: k }), freeNo = (used) => [1, 2, 3].find((i) => !used.includes(i));

// Claude のページの中：ページに備わっている「部屋」を使う。全員の1通が、全員に届く
class RoomLink {
  constructor(room) { this.room = room; this.rate = 34; this.skip = new Set(); this.T = new Map(); this.me = 0; this.last = {}; }
  async open(code, host) {
    this.host = host; try { this.R = await this.room.join('arkaion-' + code); } catch (e) { throw netErr(e && (e.code === 'not_granted' || e.code === 'not_permitted') ? 'off' : 'server'); }
    this.off = this.R.onPeers((c) => this.scan(c.peers), () => this.fin('lost')); this.R.presence({ r: host ? 'h' : 'g', to: null, x: null, s: null, d: null }).catch(() => {});
    // 1通が届かないこともあるので、作った側に見つけてもらうまで送り直す
    if (host) return; let k = 0; this.call = setInterval(() => { if (this.hp || this.dead) clearInterval(this.call); else this.R.presence({ r: 'g', k: ++k }).catch(() => {}); }, 400); await new Promise((ok, no) => { this.ok = ok; this.fail = no; this.tm = setTimeout(() => no(netErr('none')), 9000); }); clearTimeout(this.tm);
  }
  // presence の中身：r=作った側か入った側か、to=[[入った人, 番号, 組の印], …] と x=満員（作った側だけ）、s=組の印（入った側だけ）、d=いちばん新しい1通
  list() { if (this.host && !this.dead) this.R.presence({ to: [...this.T].map(([p, q]) => [p, q.i, q.sid]), x: (this.x = this.T.size >= this.cap() - 1) ? 1 : null }).catch(() => {}); }
  scan(L) {
    if (this.dead) return; const t = performance.now(), me = L.find((p) => p.sameTab), other = L.filter((p) => !p.sameTab && p.kind !== 'agent' && p.presence), to = (p) => (Array.isArray(p.presence.to) ? p.presence.to.filter((q) => Array.isArray(q)) : []);
    if (this.host) {
      let ch = false; for (const k of this.skip) if (!other.some((p) => p.peer === k && p.presence.r === 'g')) this.skip.delete(k);
      for (const [k, q] of [...this.T]) {
        const p = other.find((o) => o.peer === k); if (!q.met && t - q.at > 7000) { this.skip.add(k); this.T.delete(k); ch = true; continue; }
        // 見えなくなっても、つなぎ直しのことがあるので少し待つ
        if (!p) { if (!q.miss) q.miss = t; else if (t - q.miss > 5000) { this.T.delete(k); ch = true; if (q.met) this.gone(q.i, 'left'); } continue; } q.miss = 0;
        if (p.presence.s === q.sid) { if (!q.met) { q.met = true; this.join(q.i); } const d = p.presence.d; if (d && d !== q.last) { q.last = d; this.get(q.i, d); } } else if (q.met) { this.T.delete(k); ch = true; this.gone(q.i, 'left'); }
      }
      for (const p of other) if (p.presence.r === 'g' && !this.T.has(p.peer) && !this.skip.has(p.peer) && this.T.size < this.cap() - 1) { this.T.set(p.peer, { i: freeNo([...this.T.values()].map((q) => q.i)), sid: Math.random().toString(36).slice(2, 10), at: t, met: false, miss: 0 }); ch = true; }
      if (ch || this.x !== this.T.size >= this.cap() - 1) this.list(); return;
    }
    const H = this.hp ? other.find((p) => p.peer === this.hp) : other.filter((p) => p.presence.r === 'h').sort((a, b) => (a.peer < b.peer ? -1 : 1))[0]; if (!H) { if (this.hp && !this.miss) this.miss = setTimeout(() => this.fin('left'), 5000); return; } if (this.miss) { clearTimeout(this.miss); this.miss = 0; }
    const T = to(H), my = me && T.find((q) => q[0] === me.peer), read = (i, p) => { const d = p.presence.d; if (d && d !== this.last[i]) { this.last[i] = d; this.get(i, d); } };
    if (!this.hp) {
      if (!me) return; if (!my || !(my[1] >= 1 && my[1] <= 3)) { const d = H.presence.d, why = d && d.v !== NET_V ? 'ver' : H.presence.x ? 'full' : ''; if (why && this.fail) { clearTimeout(this.tm); this.fail(netErr(why)); } return; }
      this.hp = H.peer; this.me = my[1] | 0; this.sid = String(my[2]); this.R.presence({ s: this.sid }).catch(() => {}); if (this.ok) this.ok();
    } else if (!my || String(my[2]) !== this.sid) { this.fin('lost'); return; }
    read(0, H); for (const q of T) if (q !== my && [1, 2, 3].includes(q[1])) { const p = other.find((o) => o.peer === q[0] && o.presence.s === String(q[2])); if (p) read(q[1], p); }
  }
  // 見えなくなった人がいるかは、知らせが来ないときも調べる
  look() { if (this.host && this.R && !this.dead) this.scan(this.R.peers()); }
  send(o) { if (!this.dead) this.R.presence({ d: o }).catch(() => {}); }
  kick(i) { for (const [k, q] of this.T) if (q.i === i) { this.T.delete(k); this.skip.add(k); this.list(); } }
  fin(why) { if (this.dead) return; if (this.fail) this.fail(netErr(why)); this.end(why); }
  close() { this.dead = true; clearInterval(this.call); clearTimeout(this.miss); clearTimeout(this.tm); if (this.off) this.off(); if (this.R) this.R.leave().catch(() => {}); }
}

// ほかの場所で開いたとき：ブラウザどうしを直接つなぐ（WebRTC）。入った人はみな部屋を作った人とつながり、作った人がほかの人の1通を回す。
// 相手を見つけるところは、公開の中継サービス PeerJS とそのライブラリに任せる
const RTC = { opt: {}, lib() { if (!window.Peer) { const s = document.createElement('script'); s.textContent = $('peerlib').textContent; document.head.append(s); } return window.Peer; } };
class RtcLink {
  constructor() { this.rate = 34; this.me = 0; this.C = new Map(); }
  open(code, host) {
    const Peer = RTC.lib(), rid = () => Math.random().toString(36).slice(2, 12), room = 'arkaion-room-' + code; if (!Peer) throw netErr('off'); this.host = host;
    return new Promise((ok, no) => {
      this.ok = ok; this.no = no; this.tm = setTimeout(() => this.stop(this.C.size ? 'path' : 'server'), 25000); const P = (this.P = new Peer(host ? room : 'arkaion-' + rid() + rid(), { debug: 0, ...RTC.opt }));
      P.on('open', () => { if (this.dead) return; if (host) { this.waiting = true; clearTimeout(this.tm); ok(); } else if (!this.C.size) this.chan(P.connect(room, { reliable: false, serialization: 'raw', label: 'arkaion' }), 0); });
      P.on('error', (e) => { const t = e && e.type; if (t === 'unavailable-id') this.stop('taken'); else if (t === 'peer-unavailable') this.stop('none'); else if (t === 'browser-incompatible') this.stop('off'); else if (t === 'webrtc') this.stop('path'); else if (!this.up) this.stop('server'); });
      // 待っている間に中継サービスとの線が切れたら、つなぎ直す
      P.on('disconnected', () => { if (!this.dead && !P.destroyed) this.re = setTimeout(() => { if (!this.dead && !P.destroyed && P.disconnected) try { P.reconnect(); } catch (_) { /* もう閉じている */ } }, 2000); });
      if (host) P.on('connection', (c) => { if (this.C.size >= this.cap() - 1) { c.on('open', () => { c.send('full'); setTimeout(() => c.close(), 800); }); return; } this.chan(c, freeNo([...this.C.keys()])); });
    });
  }
  // 1人ぶんの線。作った側は、だれの1通かと、あなたは何番かを付けて送る
  chan(c, i) {
    const q = { c, i, up: false }, on = () => this.C.get(i) === q && !this.dead, cut = () => { clearTimeout(q.tm); this.C.delete(i); c.close(); }; this.C.set(i, q); if (this.host) q.tm = setTimeout(() => { if (on() && !q.up) cut(); }, 20000);
    c.on('open', () => { if (!on()) return; q.up = true; clearTimeout(q.tm); if (this.host) this.join(i); else this.up = true; });
    c.on('data', (d) => {
      if (!on() || typeof d !== 'string' || d.length > 9000) return; if (d === 'full') { if (!this.host) this.no(netErr('full')); return; } let o; try { o = JSON.parse(d); } catch (_) { return; } if (!o || typeof o !== 'object') return;
      if (this.host) { this.get(i, o); for (const r of this.C.values()) if (r !== q) this.tx(r, `{"u":${r.i},"i":${i},"o":${d}}`); return; }
      if (!this.me) { if (o.v) { this.no(netErr('ver')); return; } if (![1, 2, 3].includes(o.u)) return; this.me = o.u; clearTimeout(this.tm); this.ok(); } if ([0, 1, 2, 3].includes(o.i) && o.i !== this.me) this.get(o.i, o.o);
    });
    c.on('close', () => { if (!on() || !q.up) return; if (this.host) { this.C.delete(i); this.gone(i, 'left'); } else this.fin('left'); }); c.on('error', () => { if (!on()) return; if (this.host) { cut(); if (q.up) this.gone(i, 'lost'); } else if (this.me) this.fin('lost'); else this.stop('path'); });
  }
  tx(q, s) { const c = q.c, d = c.dataChannel; if (q.up && c.open && d && d.bufferedAmount < 32768) try { c.send(s); } catch (_) { /* 切れる途中 */ } }
  send(o) { const s = JSON.stringify(o); for (const q of this.C.values()) this.tx(q, this.host ? `{"u":${q.i},"i":0,"o":${s}}` : s); }
  list() {} look() {}
  kick(i) { const q = this.C.get(i); if (!q) return; this.C.delete(i); q.c.close(); }
  stop(why) { if (this.dead || this.waiting || this.me) return; clearTimeout(this.tm); this.no(netErr(why)); }
  fin(why) { if (this.dead) return; if (!this.me && !this.host) this.no(netErr(why)); else this.end(why); }
  close() { this.dead = true; clearTimeout(this.tm); clearTimeout(this.re); for (const q of this.C.values()) { clearTimeout(q.tm); q.c.close(); } this.C.clear(); if (this.P) this.P.destroy(); }
}
