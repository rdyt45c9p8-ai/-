// 1) ロジックの .js を badminton_referee.html の <script id="..."> に埋め込む。
//    HTML は1ファイルのまま直接開けて、ロジックは .js 単体でテストできる。
// 2) sw.js の VERSION を、アプリのファイルの中身から作った番号に更新する。
//    中身が変わると番号が変わり、インストール済みのアプリにも新しい版が届く。
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = __dirname;
const MODULES = ['scoring', 'results', 'camera', 'rotation', 'timeplan', 'tournament', 'link', 'voicecmd', 'highlights', 'rally', 'stats', 'autoref'];
// オフライン用に保存するファイル（sw.js の FILES と同じもの。'./' を除く）
const APP_FILES = ['index.html', 'badminton_referee.html', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'vendor/qrcode.min.js', 'vendor/jsQR.min.js'];

function embedModules(html) {
  for (const name of MODULES) {
    const logic = fs.readFileSync(path.join(DIR, name + '.js'), 'utf8');
    const re = new RegExp('(<script id="' + name + '">\\n)[\\s\\S]*?(<\\/script>)');
    if (!re.test(html)) throw new Error('<script id="' + name + '"> が見つかりません');
    html = html.replace(re, (_, open, close) => open + logic + close);
  }
  return html;
}

/** アプリのファイルの中身から版番号を作る */
function computeVersion() {
  const h = crypto.createHash('sha256');
  for (const f of APP_FILES) {
    h.update(f);
    h.update(fs.readFileSync(path.join(DIR, f)));
  }
  return h.digest('hex').slice(0, 12);
}

function stampServiceWorker(sw, version) {
  const re = /var VERSION = '[^']*';/;
  if (!re.test(sw)) throw new Error('sw.js に VERSION がありません');
  return sw.replace(re, "var VERSION = '" + version + "';");
}

function main() {
  const htmlPath = path.join(DIR, 'badminton_referee.html');
  fs.writeFileSync(htmlPath, embedModules(fs.readFileSync(htmlPath, 'utf8')));
  console.log('badminton_referee.html に ' + MODULES.join(', ') + ' を埋め込みました');
  const swPath = path.join(DIR, 'sw.js');
  const version = computeVersion();
  fs.writeFileSync(swPath, stampServiceWorker(fs.readFileSync(swPath, 'utf8'), version));
  console.log('sw.js の版番号を ' + version + ' にしました');
}

if (require.main === module) main();
module.exports = { MODULES, APP_FILES, computeVersion };
