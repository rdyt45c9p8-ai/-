/*
 * スマホ審判（バドミントン） 2台連動（13.2-4）の通信まわり。画面に依存しない。
 *
 * 仕組み
 *  - サーバーを使わず、2台のスマホを WebRTC のデータチャネルで直接つなぐ（P2P）。
 *  - 接続に必要な情報（SDP）は小さくまとめて QRコード / リンクでやりとりする。
 *      審判のスマホ: QR（リンク）を表示 → 相手のスマホがカメラで読む（ブラウザで開く）
 *      相手のスマホ: 返事のQRを表示 → 審判のスマホのアプリで読む
 *  - つながったら、審判のスマホが点数が変わるたびに状態を送る。相手は表示するだけ（閲覧専用）。
 *    「相手からも得点できる」設定のときだけ、相手の「+1」「取り消し」を受け付ける。
 *  - 試合ごとの使い捨ての接続。名前と点数以外の個人情報は送らない。
 *
 * ブラウザでは window.BadmintonLink、Node では require() で使う。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BadmintonLink = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = 1;
  var MAX_CANDIDATES = 4;

  // ---------- base64url ----------
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function toB64url(bytes) {
    var out = '', i;
    for (i = 0; i + 2 < bytes.length; i += 3) {
      var n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      out += B64[n >> 18 & 63] + B64[n >> 12 & 63] + B64[n >> 6 & 63] + B64[n & 63];
    }
    var rest = bytes.length - i;
    if (rest === 1) { var a = bytes[i] << 16; out += B64[a >> 18 & 63] + B64[a >> 12 & 63]; }
    if (rest === 2) { var b = (bytes[i] << 16) | (bytes[i + 1] << 8); out += B64[b >> 18 & 63] + B64[b >> 12 & 63] + B64[b >> 6 & 63]; }
    return out;
  }
  function fromB64url(str) {
    var clean = String(str).replace(/[^A-Za-z0-9\-_]/g, ''), bytes = [], buf = 0, bits = 0;
    for (var i = 0; i < clean.length; i++) {
      buf = (buf << 6) | B64.indexOf(clean[i]); bits += 6;
      if (bits >= 8) { bits -= 8; bytes.push((buf >> bits) & 255); }
    }
    return new Uint8Array(bytes);
  }
  function hexToB64url(hex) {
    var h = String(hex).replace(/:/g, ''), bytes = [];
    for (var i = 0; i + 1 < h.length; i += 2) bytes.push(parseInt(h.substr(i, 2), 16));
    return toB64url(bytes);
  }
  function b64urlToHex(s) {
    return Array.prototype.map.call(fromB64url(s), function (x) { return (x < 16 ? '0' : '') + x.toString(16).toUpperCase(); }).join(':');
  }

  // ---------- SDP を小さくする / 戻す ----------
  /**
   * データチャネル用の SDP から、接続に必要な部分だけを取り出す。
   * 戻り値: { u: ufrag, p: pwd, f: 指紋(base64url), h: ハッシュ名, s: setup(a|p|c), m: mid, c: [候補...] }
   */
  function compactSdp(sdp) {
    var lines = String(sdp).split(/\r?\n/);
    var get = function (key) {
      for (var i = 0; i < lines.length; i++) if (lines[i].indexOf('a=' + key + ':') === 0) return lines[i].slice(key.length + 3).trim();
      return null;
    };
    var fp = (get('fingerprint') || '').split(' ');
    var setup = get('setup') || 'actpass';
    var cands = lines.filter(function (l) { return l.indexOf('a=candidate:') === 0; }).map(function (l) {
      // "foundation comp proto prio addr port typ type [raddr x rport y]" だけ残す
      var p = l.slice(12).trim().split(/\s+/);
      var keep = p.slice(0, 8);
      var ri = p.indexOf('raddr'), pi = p.indexOf('rport');
      if (ri > 0 && pi > 0) keep.push('raddr', p[ri + 1], 'rport', p[pi + 1]);
      return keep.join(' ');
    }).filter(function (c) { return / udp /i.test(' ' + c + ' '); }).slice(0, MAX_CANDIDATES);
    var out = {
      u: get('ice-ufrag'), p: get('ice-pwd'), h: fp[0] || 'sha-256', f: hexToB64url(fp[1] || ''),
      s: setup === 'active' ? 'a' : setup === 'passive' ? 'p' : 'c', m: get('mid') || '0', c: cands
    };
    var port = get('sctp-port');
    if (port && port !== '5000') out.t = port;
    if (!out.u || !out.p || !fp[1]) throw new Error('接続情報が足りません');
    return out;
  }

  /** compactSdp の結果から SDP を組み立てる */
  function expandSdp(c) {
    if (!c || !c.u || !c.p || !c.f) throw new Error('接続情報が壊れています');
    var setup = c.s === 'a' ? 'active' : c.s === 'p' ? 'passive' : 'actpass';
    var mid = c.m || '0';
    var out = [
      'v=0',
      'o=- ' + Math.floor(Math.random() * 1e15) + ' 2 IN IP4 127.0.0.1',
      's=-',
      't=0 0',
      'a=group:BUNDLE ' + mid,
      'a=msid-semantic: WMS',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
      'c=IN IP4 0.0.0.0'
    ];
    (c.c || []).forEach(function (x) { out.push('a=candidate:' + x); });
    out.push('a=ice-ufrag:' + c.u, 'a=ice-pwd:' + c.p,
             'a=fingerprint:' + (c.h || 'sha-256') + ' ' + b64urlToHex(c.f),
             'a=setup:' + setup, 'a=mid:' + mid, 'a=sctp-port:' + (c.t || '5000'), 'a=max-message-size:262144');
    return out.join('\r\n') + '\r\n';
  }

  // ---------- コード（QR・リンクに入れる文字列） ----------
  function utf8(s) { return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s) : Buffer.from(s, 'utf8'); }
  function fromUtf8(b) { return typeof TextDecoder !== 'undefined' ? new TextDecoder().decode(b) : Buffer.from(b).toString('utf8'); }

  /**
   * 接続情報を文字列にする。kind: 'o'（審判のスマホから）| 'a'（相手から）
   * 形式: "1" + kind + base64url(JSON)
   */
  function encode(kind, sdp) {
    if (kind !== 'o' && kind !== 'a') throw new Error('kind は o か a です');
    return VERSION + kind + toB64url(utf8(JSON.stringify(compactSdp(sdp))));
  }
  /** encode の逆。{ kind, sdp }。読めなければ例外 */
  function decode(code) {
    var s = String(code || '').trim();
    var m = /^(\d)([oa])([A-Za-z0-9\-_]+)$/.exec(s);
    if (!m || Number(m[1]) !== VERSION) throw new Error('コードが読めません');
    var obj;
    try { obj = JSON.parse(fromUtf8(fromB64url(m[3]))); } catch (e) { throw new Error('コードが読めません'); }
    return { kind: m[2], sdp: expandSdp(obj) };
  }

  /** 相手が開くリンク（アプリの URL + #join=コード） */
  function joinUrl(base, code) { return String(base).split('#')[0] + '#join=' + code; }
  /** URL の # 部分から相手用のコードを取り出す（なければ null） */
  function joinCode(hash) {
    var m = /[#&]join=([0-9][oa][A-Za-z0-9\-_]+)/.exec(String(hash || ''));
    return m ? m[1] : null;
  }

  // ---------- メッセージ ----------
  /** 審判 → 相手: 表示用の状態 */
  function stateMessage(state, extra) {
    extra = extra || {};
    return {
      type: 'state', v: VERSION, state: state,
      note: String(extra.note || '').slice(0, 300),
      banner: String(extra.banner || '').slice(0, 200),
      canUndo: !!extra.canUndo,
      allowInput: !!extra.allowInput,
      at: extra.at || Date.now()
    };
  }

  /** 相手 → 審判 のメッセージを確かめる。受け付けるものだけ返す（それ以外は null） */
  function checkFromViewer(msg, allowInput) {
    if (!msg || typeof msg !== 'object') return null;
    if (msg.type === 'hello') return { type: 'hello' };
    if (!allowInput) return null;
    if (msg.type === 'rally' && (msg.team === 0 || msg.team === 1)) return { type: 'rally', team: msg.team };
    if (msg.type === 'undo') return { type: 'undo' };
    return null;
  }

  /** 審判 → 相手 のメッセージを確かめる */
  function checkFromHost(msg) {
    if (!msg || msg.type !== 'state' || !msg.state) return null;
    var s = msg.state;
    if (!Array.isArray(s.score) || s.score.length !== 2 || !Array.isArray(s.teams) || s.teams.length !== 2 ||
        !s.server || !Array.isArray(s.games) || !s.rules || !Array.isArray(s.courts)) return null;
    return msg;
  }

  function parse(data) {
    try { return JSON.parse(data); } catch (e) { return null; }
  }

  return {
    VERSION: VERSION,
    toB64url: toB64url,
    fromB64url: fromB64url,
    compactSdp: compactSdp,
    expandSdp: expandSdp,
    encode: encode,
    decode: decode,
    joinUrl: joinUrl,
    joinCode: joinCode,
    stateMessage: stateMessage,
    checkFromViewer: checkFromViewer,
    checkFromHost: checkFromHost,
    parse: parse
  };
});
