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

setTimeout(() => {
  let found = false, buf = '';
  const cf = spawn(findCloudflared(), ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], { stdio: ['ignore', 'pipe', 'pipe'] });
  kids.push(cf);
  cf.on('error', () => {
    console.log('');
    console.log('cloudflared が見つかりませんでした。家の外の友だちとは遊べませんが、同じWi-Fiの人とは遊べます。');
    console.log('入れるときは、コマンドプロンプトで次を実行してください：');
    console.log('  winget install --id Cloudflare.cloudflared --source winget');
  });
  const read = d => {
    buf += d.toString();
    const lines = buf.split(/\r?\n/); buf = lines.pop();
    for (const l of lines) {
      if (/ ERR /.test(l)) console.log('[cloudflared] ' + l.replace(/^\S+\s+ERR\s+/, ''));
      const m = !found && l.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
      if (m) { found = true; show(m[0]); }
    }
  };
  cf.stdout.on('data', read); cf.stderr.on('data', read);
  cf.on('exit', c => { if (c !== null) console.log(`\ncloudflared が止まりました（${c}）。外からは入れなくなっています。このウィンドウを閉じて、もう一度開き直してください。`); });
}, 1200);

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
