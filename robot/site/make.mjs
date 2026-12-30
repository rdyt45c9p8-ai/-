// ログインなしで遊べるページ（サーバー付き）に置くファイルをそろえる
//   使い方: node build.mjs && node site/make.mjs <置く先の app フォルダ>
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), out = process.argv[2]; if (!out) throw new Error('置く先を書いてください');
// この印があると、ゲームはサーバーの部屋を使う（src/14c-link.js の RELAY）
let html = readFileSync(join(here, '..', 'index.html'), 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="arkaion-relay" content="/ws/">');
if (!html.includes('arkaion-relay" content')) throw new Error('印を入れられない');
// 声は音声ファイルとして別に置く。ページの本体が小さくなり、置く先の検査でも中のプログラムを見てもらえる
const dir = join(out, 'public', 'voice'); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); let n = 0;
html = html.replace(/, VOICE = (\{[^\n]*\});\n/, (_, j) => { const V = JSON.parse(j); for (const p in V) for (const k in V[p]) { const b = Buffer.from(V[p][k], 'base64'); writeFileSync(join(dir, `${p}_${k}.mp3`), b); V[p][k] = b.length; n++; } return `, VOICE = ${JSON.stringify(V)};\n`; }); if (!n) throw new Error('声を取り出せない');
writeFileSync(join(out, 'public', 'index.html'), html);
// 管理者の印は、ゲームとサーバーで同じでなければならない
const mark = (f, r) => r.exec(readFileSync(f, 'utf8'))?.[1]; if (mark(join(here, '..', 'src', '01b-admin.js'), /ADMIN_OK = '(\w+)'/) !== mark(join(here, 'src', 'save.ts'), /ADMIN_OK = "(\w+)"/)) throw new Error('site/src/save.ts の ADMIN_OK を、src/01b-admin.js に合わせてください');
cpSync(join(here, 'src'), join(out, 'src'), { recursive: true });
console.log('そろえた:', out, (html.length / 1024).toFixed(0) + ' KB', '声', n);
