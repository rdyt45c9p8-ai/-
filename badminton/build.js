// ロジックの .js を badminton_referee.html の <script id="..."> に埋め込む。
// HTML は1ファイルのまま直接開けて、ロジックは .js 単体でテストできる。
'use strict';
const fs = require('fs');
const path = require('path');

const MODULES = ['scoring', 'results', 'camera'];

const htmlPath = path.join(__dirname, 'badminton_referee.html');
let html = fs.readFileSync(htmlPath, 'utf8');
for (const name of MODULES) {
  const logic = fs.readFileSync(path.join(__dirname, name + '.js'), 'utf8');
  const re = new RegExp('(<script id="' + name + '">\\n)[\\s\\S]*?(<\\/script>)');
  if (!re.test(html)) throw new Error('<script id="' + name + '"> が見つかりません');
  html = html.replace(re, (_, open, close) => open + logic + close);
}
fs.writeFileSync(htmlPath, html);
console.log('badminton_referee.html に ' + MODULES.join(', ') + ' を埋め込みました');

