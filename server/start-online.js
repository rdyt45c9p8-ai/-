// サーバーと cloudflared をまとめて起動し、友だちに送るアドレスを表示する
// 使い方：start-online.bat をダブルクリック（または node start-online.js）
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const PORT = Number(process.env.PORT) || 8080, WIN = process.platform === 'win32';
process.chdir(__dirname);

const kids = [];
function stopAll(code) { for (const k of kids) { try { k.kill(); } catch (e) {} } setTimeout(() => process.exit(code || 0), 300); }
process.on('SIGINT', () => { console.log('\n止めています…'); stopAll(0); });

// 1. ゲームサーバー
const srv = spawn(process.execPath, ['server.js'], { stdio: 'inherit', env: { ...process.env, PORT: String(PORT) } });
kids.push(srv);
srv.on('exit', c => { console.log('\nサーバーが止まりました。上のメッセージを確認してください。'); stopAll(c || 1); });

// 2. cloudflared（インストール先が PATH に入っていない場合も探す）
function findCloudflared() {
  if (!WIN) return 'cloudflared';
  for (const p of ['C:\\Program Files (x86)\\cloudflared\\cloudflared.exe', 'C:\\Program Files\\cloudflared\\cloudflared.exe'])
    if (fs.existsSync(p)) return p;
  return 'cloudflared';
}

// cloudflared を起動。止まったら理由を表示して、少し待ってから自動でやり直す（最大5回）
let tries = 0, missing = false;
function startTunnel() {
  tries++;
  let found = false, buf = '';
  const last = [];
  const cf = spawn(findCloudflared(), ['tunnel', '--url', `http://localhost:${PORT}`], { stdio: ['ignore', 'pipe', 'pipe'] });
  kids.push(cf);
  cf.on('error', () => {
    missing = true;
    console.log('');
    console.log('cloudflared が見つかりませんでした。家の外の友だちとは遊べませんが、同じWi-Fiの人とは遊べます。');
    console.log('入れるときは、コマンドプロンプトで次を実行してください：');
    console.log('  winget install --id Cloudflare.cloudflared --source winget');
  });
  const read = d => {
    buf += d.toString();
    const lines = buf.split(/\r?\n/); buf = lines.pop();
    for (const l of lines) {
      if (l.trim()) { last.push(l.replace(/^\S+Z\s+/, '')); if (last.length > 8) last.shift(); }
      if (found && / ERR /.test(l)) console.log('[cloudflared] ' + l.replace(/^\S+\s+ERR\s+/, ''));
      const m = !found && l.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
      if (m) { found = true; show(m[0]); }
    }
  };
  cf.stdout.on('data', read); cf.stderr.on('data', read);
  cf.on('exit', c => {
    if (c === null || missing) return;
    console.log('');
    console.log(`cloudflared が止まりました（コード ${c}）。外からは入れなくなっています。`);
    if (last.length) { console.log('  cloudflared の最後のメッセージ：'); for (const l of last) console.log('    ' + l.slice(0, 160)); }
    if (/429|Too Many Requests/i.test(last.join(' '))) console.log('  → 短い時間に何度も起動したため、Cloudflare に少し待つよう言われています。');
    if (tries < 5) {
      const wait = [10, 20, 40, 60][tries - 1] || 60;
      console.log(`  ${wait}秒後に自動でやり直します（${tries + 1}回目）。同じWi-Fiの人はこのまま遊べます。`);
      setTimeout(startTunnel, wait * 1000);
    } else console.log('  何度やってもつながりませんでした。しばらく時間をおいてから、このウィンドウを閉じて開き直してください。');
  });
}
setTimeout(startTunnel, 1200);

function show(url) {
  const line = '='.repeat(60);
  console.log('');
  console.log(line);
  console.log('  家の外の友だちに送るアドレス：');
  console.log('');
  console.log('    ' + url);
  console.log('');
  console.log('  ・つながるまで数十秒かかることがあります');
  console.log('  ・このアドレスは起動するたびに変わります');
  console.log('  ・知っている人は誰でも入れるので、遊ぶ友だちにだけ送ってください');
  if (WIN) {
    try { const c = spawn('clip'); c.stdin.end(url); console.log('  ・アドレスはコピー済みです（そのまま貼り付けて送れます）'); } catch (e) {}
  }
  console.log('');
  console.log('  やめるとき：このウィンドウで Ctrl + C、または閉じる');
  console.log(line);
  console.log('');
  // このパソコンでもすぐ遊べるようにブラウザを開く
  if (WIN) { try { spawn('cmd', ['/c', 'start', '', `http://localhost:${PORT}`], { stdio: 'ignore', detached: true }).unref(); } catch (e) {} }
}
