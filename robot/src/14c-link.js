// ───────── オンラインの通信の経路 ─────────
// どちらの経路も「いちばん新しい1通」だけを送り合う。届かないことがある前提で、大事なことは 14d-net.js が届くまで送り直す。
// 使い方：await L.open(番号, 部屋を作った側か) → L.send(内容)、L.get(内容) が届くたびに呼ばれる、L.end(理由) が切れたときに呼ばれる
const NET_ERR = {
  none: 'その番号の部屋が見つからない。番号と、相手が部屋を開いたままかを確かめて。', full: 'その部屋は、もう2人そろっている。', taken: '番号が重なった。もう一度「部屋を作る」を押して。',
  server: '中継サービスにつながらない。通信の状態を確かめて、もう一度試して。', path: '相手の端末まで通信が届かなかった。どちらかが別のWi-Fiや回線に替えると、つながることがある。',
  ver: '相手とゲームのバージョンが違う。2人ともページを読み直して。', left: '相手が部屋を出た。', lost: '相手との通信が切れた。', off: 'この画面では、オンラインにつなげられない。',
};
const netErr = (k) => Object.assign(new Error(k), { net: k });

// Claude のページの中：ページに備わっている「部屋」を使う
class RoomLink {
  constructor(room) { this.room = room; this.rate = 34; this.skip = new Set(); }
  async open(code, host) {
    this.host = host; try { this.R = await this.room.join('arkaion-' + code); } catch (e) { throw netErr(e && (e.code === 'not_granted' || e.code === 'not_permitted') ? 'off' : 'server'); }
    this.off = this.R.onPeers((c) => this.scan(c.peers), () => this.fin('lost')); this.R.presence({ r: host ? 'h' : 'g', to: null, s: null, d: null }).catch(() => {});
    // 1通が届かないこともあるので、相手に見つけてもらうまで送り直す
    if (host) return; let k = 0; this.call = setInterval(() => { if (this.pal || this.dead) clearInterval(this.call); else this.R.presence({ r: 'g', k: ++k }).catch(() => {}); }, 400); await new Promise((ok, no) => { this.ok = ok; this.fail = no; this.tm = setTimeout(() => no(netErr('none')), 9000); }); clearTimeout(this.tm);
  }
  // presence の中身：r=作った側か入った側か、to=[選んだ相手, 組の印]（作った側だけ）、s=組の印（入った側だけ）、d=いちばん新しい1通
  scan(L) {
    if (this.dead) return; const t = performance.now(), me = L.find((p) => p.sameTab), other = L.filter((p) => !p.sameTab && p.kind !== 'agent' && p.presence), to = (p) => (Array.isArray(p.presence.to) ? p.presence.to : []); let q = this.pal && other.find((p) => p.peer === this.pal);
    if (this.host) {
      for (const k of this.skip) if (!other.some((p) => p.peer === k && p.presence.r === 'g')) this.skip.delete(k); if (this.pal && !this.met && t - this.at > 7000) { this.skip.add(this.pal); this.pal = null; q = null; this.R.presence({ to: null }).catch(() => {}); }
      if (!this.pal) { q = other.find((p) => p.presence.r === 'g' && !this.skip.has(p.peer)); if (q) { this.pal = q.peer; this.sid = Math.random().toString(36).slice(2, 10); this.at = t; this.met = false; this.R.presence({ to: [q.peer, this.sid], d: null }).catch(() => {}); } }
      if (q && q.presence.s !== this.sid) return; if (q) this.met = true;
    } else if (!this.pal) {
      const H = other.filter((p) => p.presence.r === 'h').sort((a, b) => (a.peer < b.peer ? -1 : 1))[0]; if (!H || !me || !to(H).length) return; if (to(H)[0] !== me.peer) { if (this.fail) { clearTimeout(this.tm); this.fail(netErr('full')); } return; } this.pal = H.peer; this.sid = String(to(H)[1]); q = H; this.R.presence({ s: this.sid }).catch(() => {}); if (this.ok) this.ok();
    } else if (q && to(q)[1] !== this.sid) { this.fin('lost'); return; }
    // 相手が見えなくなっても、つなぎ直しのことがあるので少し待つ
    if (!q) { if (this.pal && !this.miss) this.miss = setTimeout(() => this.fin('left'), 5000); return; } if (this.miss) { clearTimeout(this.miss); this.miss = 0; }
    const d = q.presence.d; if (d && d !== this.last) { this.last = d; this.get(d); }
  }
  send(o) { if (!this.dead) this.R.presence({ d: o }).catch(() => {}); }
  // 部屋を作った側だけ：次の人を入れられるようにする
  next() { this.pal = null; this.last = null; this.met = false; clearTimeout(this.miss); this.miss = 0; this.R.presence({ to: null, d: null }).catch(() => {}); }
  fin(why) { if (this.dead) return; if (this.fail) this.fail(netErr(why)); this.end(why); }
  close() { this.dead = true; clearInterval(this.call); clearTimeout(this.miss); clearTimeout(this.tm); if (this.off) this.off(); if (this.R) this.R.leave().catch(() => {}); }
}

// ほかの場所で開いたとき：ブラウザどうしを直接つなぐ（WebRTC）。相手を見つけるところは、公開の中継サービス PeerJS とそのライブラリに任せる
const RTC = { opt: {}, lib() { if (!window.Peer) { const s = document.createElement('script'); s.textContent = $('peerlib').textContent; document.head.append(s); } return window.Peer; } };
class RtcLink {
  constructor() { this.rate = 34; }
  open(code, host) {
    const Peer = RTC.lib(), rid = () => Math.random().toString(36).slice(2, 12), room = 'arkaion-room-' + code; if (!Peer) throw netErr('off'); this.host = host;
    return new Promise((ok, no) => {
      this.ok = ok; this.no = no; this.tm = setTimeout(() => this.stop(this.c ? 'path' : 'server'), 25000); const P = (this.P = new Peer(host ? room : 'arkaion-' + rid() + rid(), { debug: 0, ...RTC.opt }));
      P.on('open', () => { if (this.dead) return; if (host) { this.waiting = true; clearTimeout(this.tm); ok(); } else if (!this.c) this.chan(P.connect(room, { reliable: false, serialization: 'raw', label: 'arkaion' })); });
      P.on('error', (e) => { const t = e && e.type; if (t === 'unavailable-id') this.stop('taken'); else if (t === 'peer-unavailable') this.stop('none'); else if (t === 'browser-incompatible') this.stop('off'); else if (t === 'webrtc') this.stop('path'); else if (!this.up) this.stop('server'); });
      // 待っている間に中継サービスとの線が切れたら、つなぎ直す
      P.on('disconnected', () => { if (!this.dead && !P.destroyed) this.re = setTimeout(() => { if (!this.dead && !P.destroyed && P.disconnected) try { P.reconnect(); } catch (_) { /* もう閉じている */ } }, 2000); });
      if (host) P.on('connection', (c) => { if (this.c && (this.up || performance.now() - this.at < 20000)) { c.on('open', () => { c.send('full'); setTimeout(() => c.close(), 800); }); return; } this.drop(); this.at = performance.now(); this.chan(c); });
    });
  }
  chan(c) {
    this.c = c; const mine = () => c === this.c && !this.dead; c.on('open', () => { if (!mine()) return; this.up = true; clearTimeout(this.tm); if (!this.host) this.ok(); });
    c.on('data', (d) => { if (!mine() || typeof d !== 'string' || d.length > 9000) return; if (d === 'full') { if (!this.host) this.fin('full'); return; } let o; try { o = JSON.parse(d); } catch (_) { return; } this.get(o); });
    c.on('close', () => { if (mine() && this.up) this.fin('left'); }); c.on('error', () => { if (!mine()) return; if (this.up) this.fin('lost'); else if (this.host) this.next(); else this.stop('path'); });
  }
  send(o) { const c = this.c, d = c && c.dataChannel; if (this.up && c.open && d && d.bufferedAmount < 32768) try { c.send(JSON.stringify(o)); } catch (_) { /* 切れる途中 */ } }
  drop() { const c = this.c; this.c = null; this.up = false; if (c) c.close(); }
  next() { this.drop(); }
  stop(why) { if (this.dead || this.waiting || this.up) return; clearTimeout(this.tm); this.no(netErr(why)); }
  fin(why) { if (!this.dead) this.end(why); }
  close() { this.dead = true; clearTimeout(this.tm); clearTimeout(this.re); this.drop(); if (this.P) this.P.destroy(); }
}
