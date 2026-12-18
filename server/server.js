// ハーバーシティ 3D のゲームサーバー
// 使い方：このファイルと city3d.html を同じフォルダに置いて「node server.js」
// 追加のインストールは不要です（Node.js 18 以上）。
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');

const PORT = Number(process.env.PORT) || 8080;
const MAX_PLAYERS = 24;          // 同時に遊べる人数
const MAX_MSG = 65535;           // 1回に受け取るデータの上限（バイト。街の様子は大きめ）
const MAX_SMALL = 4096;          // 街の様子以外の上限
const SEND_EVERY = 100;          // ほかの人の位置を配る間隔（ミリ秒）

function findGame() {
  for (const f of [path.join(__dirname, 'city3d.html'), path.join(__dirname, '..', 'city3d.html')]) if (fs.existsSync(f)) return f;
  return null;
}
const gameFile = findGame();
if (!gameFile) {
  console.error('city3d.html が見つかりません。server.js と同じフォルダに置いてください。');
  process.exit(1);
}
function page() {
  // 「自分のサーバーで動いている」ことをゲームに知らせる
  return fs.readFileSync(gameFile, 'utf8').replace('<head>', '<head><script>window.HC_SERVER=1</script>');
}

/* ---------- ページを配る ---------- */
const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if ((req.method === 'GET' || req.method === 'HEAD') && (url === '/' || url === '/index.html')) {
    let body;
    try { body = page(); } catch (e) { res.writeHead(500); res.end('read error'); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('not found');
});

/* ---------- WebSocket（最小限の自作） ---------- */
const clients = new Map();
let nextId = 1;

function frame(text) {
  const data = Buffer.from(text, 'utf8'), n = data.length;
  let head;
  if (n < 126) head = Buffer.from([0x81, n]);
  else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([head, data]);
}
function ctrl(op, payload = Buffer.alloc(0)) { return Buffer.concat([Buffer.from([0x80 | op, payload.length]), payload]); }

// 受け取った情報は決まった項目・型・長さだけ残す
const STR = { n: 24, m: 2, t: 12, c: 7, i: 12, cm: 60, w: 8 }, NUMS = ['x', 'y', 'a', 'h', 's', 'e', 'et', 'rd', 'ct', 'pz', 'vc'];
function clean(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const o = {};
  for (const k in STR) if (typeof p[k] === 'string') o[k] = p[k].slice(0, STR[k]);
  for (const k of NUMS) if (typeof p[k] === 'number' && Number.isFinite(p[k])) o[k] = p[k];
  return o;
}

// 街の様子（ホストだけが送る）：数字と短い文字の表だけ通す
function cleanW(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  const rows = (a, maxN, maxL) => Array.isArray(a) ? a.slice(0, maxN).filter(e => Array.isArray(e) && e.length <= maxL &&
    e.every(v => (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 8))) : [];
  const o = { c: rows(w.c, 120, 12), p: rows(w.p, 140, 10), a: rows(w.a, 40, 10) };
  if (typeof w.k === 'number' && Number.isFinite(w.k)) o.k = w.k;
  if (typeof w.r === 'number' && Number.isFinite(w.r)) o.r = w.r;
  return o;
}
// 出来事（撃った・当てた・車を借りた など）：決まった種類と項目だけ通す
const EV_KINDS = new Set(['shot', 'hit', 'take', 'drop', 'ped', 'cdmg', 'bump', 'airtake', 'airdrop']);
const EV_NUMS = ['to', 'u', 'i', 'n', 'x', 'y', 'a', 'vx', 'vy'], EV_STR = { t: 8, c: 7, w: 8 };
function cleanEv(e) {
  if (!e || typeof e !== 'object' || !EV_KINDS.has(e.k)) return null;
  const o = { k: e.k };
  for (const k of EV_NUMS) if (typeof e[k] === 'number' && Number.isFinite(e[k])) o[k] = e[k];
  for (const k in EV_STR) if (typeof e[k] === 'string') o[k] = e[k].slice(0, EV_STR[k]);
  return o;
}
// 街を動かす係（ホスト）：ゲーム中で一時停止していない人のうち、番号がいちばん若い人
function hostId() {
  let best = 0, any = 0;
  for (const c of clients.values()) {
    if (!c.p) continue;
    if (!any || c.id < any) any = c.id;
    if (!c.p.pz && (!best || c.id < best)) best = c.id;
  }
  return best || any;
}
let lastW = null, lastWFrom = 0;

function onText(c, text) {
  const now = Date.now();
  if (now - c.win > 1000) { c.win = now; c.cnt = 0; }
  if (++c.cnt > 100) return;                     // 送りすぎは無視
  let d;
  try { d = JSON.parse(text); } catch (e) { return; }
  if (!d || typeof d !== 'object') return;
  if (d.w) {
    if (c.id !== hostId()) return;               // ホスト以外の「街の様子」は使わない
    const w = cleanW(d.w);
    if (w) { lastW = JSON.stringify(w); lastWFrom = c.id; }
    return;
  }
  // ボイスチャットのつなぎ方（声そのものは届かない。相手どうしが直接つながるための情報だけ中継する）
  if (d.rtc) {
    const r = d.rtc;
    if (text.length > 16000 || !r || typeof r !== 'object' || !Number.isInteger(r.to) || !['offer', 'answer', 'ice', 'bye'].includes(r.t)) return;
    const o = clients.get(r.to);
    if (!o || o === c) return;
    const m = { from: c.id, t: r.t };
    if (typeof r.sdp === 'string' && r.sdp.length < 14000) m.sdp = r.sdp;
    if (r.c && typeof r.c === 'object') m.c = { candidate: String(r.c.candidate || '').slice(0, 600), sdpMid: r.c.sdpMid == null ? null : String(r.c.sdpMid).slice(0, 20), sdpMLineIndex: Number.isInteger(r.c.sdpMLineIndex) ? r.c.sdpMLineIndex : null };
    send(o, frame(JSON.stringify({ rtc: m })));
    return;
  }
  if (text.length > MAX_SMALL) return;
  const p = clean(d.p);
  if (p) c.p = p;
  const ev = cleanEv(d.ev);
  if (ev) {
    ev.from = c.id;
    const msg = frame(JSON.stringify({ ev }));
    if (ev.k === 'shot') { for (const o of clients.values()) if (o !== c && o.p) send(o, msg); }
    else {
      const to = ev.to !== undefined ? ev.to : hostId();
      const o = clients.get(to);
      if (o && o !== c) send(o, msg);
    }
  }
}

function onData(c, chunk) {
  c.buf = Buffer.concat([c.buf, chunk]);
  while (c.buf.length >= 2) {
    const b0 = c.buf[0], b1 = c.buf[1], op = b0 & 15, masked = b1 & 128;
    let len = b1 & 127, off = 2;
    if (!masked) return kick(c);                   // ブラウザからは必ずマスクつき
    if (len === 126) { if (c.buf.length < 4) return; len = c.buf.readUInt16BE(2); off = 4; }
    else if (len === 127) return kick(c);
    if (len > MAX_MSG) return kick(c);
    if (c.buf.length < off + 4 + len) return;
    const mask = c.buf.subarray(off, off + 4), data = Buffer.from(c.buf.subarray(off + 4, off + 4 + len));
    for (let i = 0; i < len; i++) data[i] ^= mask[i & 3];
    c.buf = c.buf.subarray(off + 4 + len);
    if (!(b0 & 128) || op === 0) return kick(c);   // 分割されたデータは使わない
    if (op === 1) onText(c, data.toString('utf8'));
    else if (op === 8) return kick(c);
    else if (op === 9) send(c, ctrl(10, data.subarray(0, 125)));
  }
}
function send(c, buf) { if (!c.sock.destroyed) c.sock.write(buf); }
function kick(c) {
  if (!clients.has(c.id)) return;
  clients.delete(c.id);
  try { c.sock.end(ctrl(8)); } catch (e) {}
  setTimeout(() => c.sock.destroy(), 500);
  console.log(`[${time()}] 退出（${c.id}）　今の人数：${clients.size}`);
}

server.on('upgrade', (req, sock) => {
  const fail = code => { sock.end(`HTTP/1.1 ${code}\r\nConnection: close\r\n\r\n`); };
  if ((req.url || '').split('?')[0] !== '/ws') return fail('404 Not Found');
  const key = req.headers['sec-websocket-key'];
  if (!key || String(req.headers.upgrade).toLowerCase() !== 'websocket') return fail('400 Bad Request');
  // ほかのサイトのページからはつながせない
  const origin = req.headers.origin;
  if (origin) { let h = ''; try { h = new URL(origin).host; } catch (e) {} if (h !== req.headers.host) return fail('403 Forbidden'); }
  if (clients.size >= MAX_PLAYERS) return fail('503 Service Unavailable');
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  sock.setNoDelay(true);
  const c = { id: nextId++, sock, buf: Buffer.alloc(0), p: null, win: 0, cnt: 0 };
  clients.set(c.id, c);
  send(c, frame(JSON.stringify({ you: c.id })));
  console.log(`[${time()}] 参加（${c.id}）　今の人数：${clients.size}`);
  sock.setTimeout(60000, () => kick(c));         // 1分なにも届かなければ切る
  sock.on('data', d => onData(c, d));
  sock.on('close', () => kick(c));
  sock.on('error', () => kick(c));
});

// ほかの人の情報を配る
setInterval(() => {
  const list = [...clients.values()].filter(c => c.p).map(c => ({ id: c.id, p: c.p }));
  const host = hostId();
  if (lastWFrom !== host) lastW = null;           // ホストが変わったら古い街の様子は捨てる
  for (const c of clients.values()) {
    let body = '{"you":' + c.id + ',"host":' + host + ',"peers":' + JSON.stringify(list.filter(q => q.id !== c.id));
    if (lastW && c.p && c.id !== host) body += ',"w":' + lastW;   // ホスト以外のゲーム中の人に街の様子を配る
    send(c, frame(body + '}'));
  }
}, SEND_EVERY);
// 生きているか確認（ブラウザが自動で返事をする）
setInterval(() => { for (const c of clients.values()) send(c, ctrl(9)); }, 15000);

function time() { return new Date().toLocaleTimeString('ja-JP'); }

server.listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('ハーバーシティ 3D のサーバーが動きました（止めるときは Ctrl + C）');
  console.log('');
  console.log(`  このパソコンで遊ぶ：　　 http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || [])
    if (a.family === 'IPv4' && !a.internal) console.log(`  同じWi-Fiの人が遊ぶ：　 http://${a.address}:${PORT}`);
  console.log('');
});
server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`ポート ${PORT} はほかのソフトが使っています。サーバーがもう動いていないか確認してください。`);
  else console.error(e);
  process.exit(1);
});
