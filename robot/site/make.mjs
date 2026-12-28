// ログインなしで遊べるページ（サーバー付き）に置くファイルをそろえる
//   使い方: node build.mjs && node site/make.mjs <置く先の app フォルダ>
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), out = process.argv[2]; if (!out) throw new Error('置く先を書いてください');
// この印があると、ゲームはサーバーの部屋を使う（src/14c-link.js の RELAY）
const html = readFileSync(join(here, '..', 'index.html'), 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="arkaion-relay" content="/ws/">');
if (!html.includes('arkaion-relay" content')) throw new Error('印を入れられない');
mkdirSync(join(out, 'public'), { recursive: true }); writeFileSync(join(out, 'public', 'index.html'), html);
cpSync(join(here, 'src'), join(out, 'src'), { recursive: true });
console.log('そろえた:', out, (html.length / 1024).toFixed(0) + ' KB');
