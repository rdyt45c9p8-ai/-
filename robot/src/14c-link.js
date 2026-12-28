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
  constructor(room) { this.room = room; this.rate = 34; }
  async open(code, host) {
    this.host = host; try { this.R = await this.room.join('arkaion-' + code); } catch (e) { throw netErr(e && (e.code === 'not_granted' || e.code === 'not_permitted') ? 'off' : 'server'); }
    this.t0 = performance.now(); this.off = this.R.onPeers((c) => this.scan(c.peers), () => this.fin('lost')); this.R.presence({ r: host ? 'h' : 'g', to: null, d: null }).catch(() => {});
    if (host) return; await new Promise((ok, no) => { this.met = ok; this.fail = no; this.tm = setTimeout(() => no(netErr('none')), 9000); }); clearTimeout(this.tm);
  }
  scan(L) {
    if (this.dead) return; const me = L.find((p) => p.sameTab), other = L.filter((p) => !p.sameTab && p.kind !== 'agent' && p.presence); let q = this.pal && other.find((p) => p.peer === this.pal);
    if (this.host) { if (!q && !this.pal) { q = other.find((p) => p.presence.r === 'g'); if (q) { this.pal = q.peer; this.R.presence({ to: q.peer }).catch(() => {}); } } }
    else if (!q && !this.pal) { const H = other.filter((p) => p.presence.r === 'h').sort((a, b) => (a.peer < b.peer ? -1 : 1))[0]; if (!H || !me || !H.presence.to) return; if (H.presence.to !== me.peer) { if (this.fail) { clearTimeout(this.tm); this.fail(netErr('full')); } return; } this.pal = H.peer; q = H; if (this.met) this.met(); }
    // 相手が見えなくなっても、つなぎ直しのことがあるので少し待つ
    if (!q) { if (this.pal && !this.miss) this.miss = setTimeout(() => this.fin('left'), 5000); return; } if (this.miss) { clearTimeout(this.miss); this.miss = 0; }
    const d = q.presence.d; if (d && d !== this.last) { this.last = d; this.get(d); }
  }
  send(o) { if (!this.dead) this.R.presence({ d: o }).catch(() => {}); }
  // 部屋を作った側だけ：次の人を入れられるようにする
  next() { this.pal = null; this.last = null; clearTimeout(this.miss); this.miss = 0; this.R.presence({ to: null, d: null }).catch(() => {}); }
  fin(why) { if (this.dead) return; if (this.fail) this.fail(netErr(why)); this.end(why); }
  close() { this.dead = true; clearTimeout(this.miss); clearTimeout(this.tm); if (this.off) this.off(); if (this.R) this.R.leave().catch(() => {}); }
}

// ほかの場所で開いたとき：ブラウザどうしを直接つなぐ（WebRTC）。最初に相手を見つけるところだけ、公開の中継サービス PeerJS を使う
const RTC = { ws: 'wss://0.peerjs.com/peerjs?key=peerjs', ice: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };
class RtcLink {
  constructor() { this.rate = 34; }
  open(code, host) {
    const rid = () => Math.random().toString(36).slice(2, 12), room = 'arkaion-room-' + code; this.host = host; this.id = host ? room : 'arkaion-' + rid() + rid(); this.dst = host ? null : room; this.tok = rid(); this.ice = [];
    return new Promise((ok, no) => {
      this.ok = ok; this.no = no; this.tm = setTimeout(() => this.stop(this.pc ? 'path' : 'server'), 25000); let ws; try { ws = this.ws = new WebSocket(`${RTC.ws}&id=${this.id}&token=${this.tok}&version=1.5.4`); } catch (_) { this.stop('server'); return; }
      ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } this.signal(m).catch(() => this.stop('path')); }; ws.onerror = () => { if (!this.up) this.stop('server'); }; ws.onclose = () => { clearInterval(this.hb); if (!this.up && !this.waiting) this.stop('server'); };
      this.hb = setInterval(() => { if (ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000);
    });
  }
  say(type, payload, dst = this.dst) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ type, dst, payload })); }
  async signal(m) {
    if (this.dead) return; if (m.type === 'OPEN') { if (this.host) { this.waiting = true; clearTimeout(this.tm); this.ok(); } else { this.peer(); this.chan(this.pc.createDataChannel('arkaion', { ordered: false, maxRetransmits: 0 })); await this.pc.setLocalDescription(await this.pc.createOffer()); this.say('OFFER', { sdp: this.pc.localDescription.sdp }); } return; }
    if (m.type === 'ID-TAKEN') return this.stop('taken'); if (m.type === 'EXPIRE' && !this.host && !this.up) return this.stop('none'); if (m.type === 'ERROR' || m.type === 'INVALID-KEY') return this.stop('server');
    if (m.type === 'OFFER' && this.host && m.src) { if (this.dst && this.dst !== m.src && (this.up || performance.now() - this.at < 20000)) { this.say('LEAVE', 'full', m.src); return; } this.drop(); this.at = performance.now(); this.dst = m.src; this.peer(); this.pc.ondatachannel = (e) => this.chan(e.channel); await this.pc.setRemoteDescription({ type: 'offer', sdp: String(m.payload.sdp) }); await this.pc.setLocalDescription(await this.pc.createAnswer()); this.say('ANSWER', { sdp: this.pc.localDescription.sdp }); return this.flush(); }
    if (m.src !== this.dst || !this.pc) return; if (m.type === 'ANSWER') { await this.pc.setRemoteDescription({ type: 'answer', sdp: String(m.payload.sdp) }); return this.flush(); }
    if (m.type === 'CANDIDATE') { this.ice.push(m.payload); return this.flush(); } if (m.type === 'LEAVE' && !this.up && !this.host) this.stop(m.payload === 'full' ? 'full' : 'none');
  }
  async flush() { if (!this.pc || !this.pc.remoteDescription) return; for (const c of this.ice.splice(0)) await this.pc.addIceCandidate(c).catch(() => {}); }
  peer() { const pc = (this.pc = new RTCPeerConnection({ iceServers: RTC.ice })); pc.onicecandidate = (e) => { if (e.candidate) this.say('CANDIDATE', e.candidate.toJSON()); }; pc.onconnectionstatechange = () => { if (pc !== this.pc || this.dead) return; if (pc.connectionState === 'failed') { if (this.up) this.fin('lost'); else if (this.host) { this.drop(); this.dst = null; } else this.stop('path'); } }; }
  chan(dc) { this.dc = dc; dc.onopen = () => { if (this.dead) return; this.up = true; clearTimeout(this.tm); if (!this.host) this.ok(); }; dc.onmessage = (e) => { if (typeof e.data !== 'string' || e.data.length > 9000) return; let o; try { o = JSON.parse(e.data); } catch (_) { return; } this.get(o); }; dc.onclose = () => { if (dc === this.dc && this.up) this.fin('left'); }; }
  send(o) { const d = this.dc; if (d && d.readyState === 'open' && d.bufferedAmount < 32768) try { d.send(JSON.stringify(o)); } catch (_) { /* 切れる途中 */ } }
  drop() { const pc = this.pc, dc = this.dc; this.pc = this.dc = null; this.up = false; this.ice = []; if (dc) dc.close(); if (pc) pc.close(); }
  next() { this.drop(); this.dst = null; }
  stop(why) { if (this.dead) return; clearTimeout(this.tm); if (this.waiting) return; this.no(netErr(why)); }
  fin(why) { if (!this.dead) this.end(why); }
  close() { this.dead = true; clearTimeout(this.tm); clearInterval(this.hb); this.drop(); if (this.ws) this.ws.close(); }
}
