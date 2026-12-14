'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../link.js');
const S = require('../scoring.js');

// Chrome が作るデータチャネル用の SDP（実測）
const CHROME = [
  'v=0', 'o=- 871369271725607700 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=extmap-allow-mixed',
  'a=msid-semantic: WMS', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  'a=candidate:1348181541 1 udp 2113937151 80b0c9b3-2cd8-4033-9329-073deeb4b51b.local 58316 typ host generation 0 network-cost 999',
  'a=candidate:842163049 1 udp 1677729535 203.0.113.7 61234 typ srflx raddr 0.0.0.0 rport 0 generation 0 network-cost 999',
  'a=candidate:9 1 tcp 1518280447 192.0.2.1 9 typ host tcptype active generation 0',
  'a=ice-ufrag:KDET', 'a=ice-pwd:hNBwj1HqKXWzFtpSP1joy2P1', 'a=ice-options:trickle',
  'a=fingerprint:sha-256 88:DB:60:B9:66:F9:19:4B:07:46:61:5E:5E:E4:35:30:B7:2E:0F:A5:A1:2C:A1:3F:55:D5:D7:3F:8B:EA:56:89',
  'a=setup:actpass', 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''
].join('\r\n');

test('[13.2-4] base64url の往復', () => {
  for (const n of [0, 1, 2, 3, 31, 32, 33, 100]) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 255);
    assert.deepEqual(L.fromB64url(L.toB64url(bytes)), bytes);
  }
  assert.match(L.toB64url(Uint8Array.from([251, 255, 191])), /^[A-Za-z0-9\-_]+$/);
});

test('[13.2-4] SDP を小さくまとめても、接続に必要な情報は残る', () => {
  const c = L.compactSdp(CHROME);
  assert.equal(c.u, 'KDET');
  assert.equal(c.p, 'hNBwj1HqKXWzFtpSP1joy2P1');
  assert.equal(c.s, 'c');
  assert.equal(c.c.length, 2);                          // TCP の候補は捨てる
  assert.equal(c.c[1], '842163049 1 udp 1677729535 203.0.113.7 61234 typ srflx raddr 0.0.0.0 rport 0');
  const sdp = L.expandSdp(c);
  for (const line of ['a=ice-ufrag:KDET', 'a=ice-pwd:hNBwj1HqKXWzFtpSP1joy2P1', 'a=setup:actpass', 'a=mid:0',
    'a=fingerprint:sha-256 88:DB:60:B9:66:F9:19:4B:07:46:61:5E:5E:E4:35:30:B7:2E:0F:A5:A1:2C:A1:3F:55:D5:D7:3F:8B:EA:56:89',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'a=sctp-port:5000',
    'a=candidate:1348181541 1 udp 2113937151 80b0c9b3-2cd8-4033-9329-073deeb4b51b.local 58316 typ host']) {
    assert.ok(sdp.includes(line + '\r\n'), line);
  }
  const answer = L.compactSdp(CHROME.replace('a=setup:actpass', 'a=setup:active'));
  assert.ok(L.expandSdp(answer).includes('a=setup:active'));
  assert.throws(() => L.compactSdp('v=0\r\n'));
});

test('[13.2-4] コードは QR に入る短さで、往復できる。壊れたコードははじく', () => {
  const code = L.encode('o', CHROME);
  assert.match(code, /^1o[A-Za-z0-9\-_]+$/);
  assert.ok(code.length < 500, String(code.length));     // 元の SDP より十分短い
  const back = L.decode(code);
  assert.equal(back.kind, 'o');
  assert.deepEqual(L.compactSdp(back.sdp), L.compactSdp(CHROME));
  assert.equal(L.decode(L.encode('a', CHROME)).kind, 'a');
  assert.throws(() => L.decode('hello'));
  assert.throws(() => L.decode('1oAAAA'));
  assert.throws(() => L.decode('9o' + code.slice(2)));
  assert.throws(() => L.encode('x', CHROME));
});

test('[13.2-4] 相手用リンクの作成と読み取り', () => {
  const code = L.encode('o', CHROME);
  const url = L.joinUrl('https://example.com/app/badminton_referee.html#old', code);
  assert.equal(url, 'https://example.com/app/badminton_referee.html#join=' + code);
  assert.equal(L.joinCode(new URL(url).hash), code);
  assert.equal(L.joinCode('#foo'), null);
  assert.equal(L.joinCode(''), null);
});

test('[13.2-4] メッセージの確認: 閲覧専用では相手からの得点を受け付けない', () => {
  assert.equal(L.checkFromViewer({ type: 'rally', team: 0 }, false), null);
  assert.deepEqual(L.checkFromViewer({ type: 'rally', team: 1 }, true), { type: 'rally', team: 1 });
  assert.deepEqual(L.checkFromViewer({ type: 'undo' }, true), { type: 'undo' });
  assert.equal(L.checkFromViewer({ type: 'rally', team: 2 }, true), null);
  assert.equal(L.checkFromViewer({ type: 'eval', code: 'x' }, true), null);
  assert.equal(L.checkFromViewer(null, true), null);
  assert.deepEqual(L.checkFromViewer({ type: 'hello' }, false), { type: 'hello' });

  const st = S.createMatch({ type: 'doubles' });
  const msg = L.stateMessage(st, { note: 'x'.repeat(500), canUndo: true, allowInput: true, at: 5 });
  assert.equal(msg.note.length, 300);
  assert.equal(L.checkFromHost(L.parse(JSON.stringify(msg))).state.type, 'doubles');
  assert.equal(L.checkFromHost({ type: 'state', state: { score: [1] } }), null);
  assert.equal(L.checkFromHost({ type: 'other' }), null);
  assert.equal(L.parse('{bad'), null);
});
