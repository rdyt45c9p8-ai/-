// scoring.js を badminton_referee.html の <script id="scoring"> に埋め込む。
// HTML は1ファイルのまま直接開けて、ロジックは scoring.js でテストできる。
'use strict';
const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, 'badminton_referee.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const logic = fs.readFileSync(path.join(__dirname, 'scoring.js'), 'utf8');
const re = /(<script id="scoring">\n)[\s\S]*?(<\/script>)/;
if (!re.test(html)) throw new Error('<script id="scoring"> が見つかりません');
fs.writeFileSync(htmlPath, html.replace(re, (_, open, close) => open + logic + close));
console.log('badminton_referee.html に scoring.js を埋め込みました');
