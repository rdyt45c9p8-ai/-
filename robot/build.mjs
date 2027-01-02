// src/ と three.js を 1つの index.html にまとめる
//   使い方: npm install && node build.mjs
import { build } from 'esbuild';
import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const lib = await build({ entryPoints: [join(root, 'lib.entry.js')], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'none', target: 'es2020' });
const read = (f) => readFileSync(join(root, 'src', f), 'utf8');
const js = readdirSync(join(root, 'src')).filter((f) => /^\d\d[a-z]?-.*\.js$/.test(f)).sort().map((f) => `// ════════ ${f} ════════\n${read(f)}`).join('\n');
// 設計図から切り出した部品の絵（格納庫の一覧に使う）
const cells = JSON.parse(readFileSync(join(root, 'blueprints', 'cells.json'), 'utf8'));
for (const k in cells) cells[k].i = 'data:image/webp;base64,' + readFileSync(join(root, 'blueprints', k + '.webp')).toString('base64');
// 共通アタッチメントの絵（blueprints/shared.cjs で、ゲームの形から作る）。横に10個、縦に 武器、肩、背中、腕、頭
cells.sha = { W: 1800, H: 520, i: 'data:image/webp;base64,' + readFileSync(join(root, 'blueprints', 'shared.webp')).toString('base64') }; ['w', 's', 'b', 'a', 'o'].forEach((g, y) => { cells.sha[g] = Array.from({ length: 10 }, (_, x) => [x * 180, y * 104, 180, 104]); });
// ドローンと基地の絵（blueprints/drones.cjs で作る）。横に12個。上の2段が基地17種、下の4段がドローン48種
{ const at = (n, y) => Array.from({ length: n }, (_, i) => [(i % 12) * 180, (y + ((i / 12) | 0)) * 104, 180, 104]); cells.dro = { W: 2160, H: 624, i: 'data:image/webp;base64,' + readFileSync(join(root, 'blueprints', 'drones.webp')).toString('base64'), s: at(17, 0), e: at(48, 2) }; }
// 管理者の2機だけの部品の絵（blueprints/lords.cjs で作る）。横に22個（ソブリン、クロノス）、縦に 武器、肩、背中、腕、頭
cells.lor = { W: 3960, H: 520, i: 'data:image/webp;base64,' + readFileSync(join(root, 'blueprints', 'lords.webp')).toString('base64') }; ['w', 's', 'b', 'a', 'o'].forEach((g, y) => { cells.lor[g] = Array.from({ length: 22 }, (_, x) => [x * 180, y * 104, 180, 104]); });
// 新しい8機の専用の部品の絵（blueprints/eight.cjs で作る）。横に20個、2段で40個（u19〜u26 の5種ずつ）。上から 武器、肩、背中、腕、頭
cells.eig = { W: 3600, H: 1040, i: 'data:image/webp;base64,' + readFileSync(join(root, 'blueprints', 'eight.webp')).toString('base64') }; ['w', 's', 'b', 'a', 'o'].forEach((g, y) => { cells.eig[g] = Array.from({ length: 40 }, (_, x) => [(x % 20) * 180, (y * 2 + ((x / 20) | 0)) * 104, 180, 104]); });
// 2足の新しい20機の専用の部品の絵（blueprints/walk.cjs で作る）。横に20機、縦に 武器2段、肩、背中、腕、頭
cells.wal = { W: 3600, H: 624, i: 'data:image/webp;base64,' + readFileSync(join(root, 'blueprints', 'walk.webp')).toString('base64'), w: Array.from({ length: 40 }, (_, x) => [(x >> 1) * 180, (x & 1) * 104, 180, 104]) }; ['s', 'b', 'a', 'o'].forEach((g, y) => { cells.wal[g] = Array.from({ length: 20 }, (_, x) => [x * 180, (y + 2) * 104, 180, 104]); });
// 設計図のない機体の小さな絵（blueprints/thumbs.cjs で、ゲームの形から作る）
const th = JSON.parse(readFileSync(join(root, 'blueprints', 'thumbs.json'), 'utf8')), TH = { k: th, n: th.length, i: 'data:image/webp;base64,' + readFileSync(join(root, 'blueprints', 'thumbs.webp')).toString('base64') };
// パイロットの顔、せりふの文、声（pilots/ の中。声は pilots/voices.py で作る）
const says = Object.fromEntries(Object.entries(JSON.parse(readFileSync(join(root, 'pilots', 'lines.json'), 'utf8'))).map(([k, v]) => [k, Object.fromEntries(Object.entries(v.l).map(([n, q]) => [n, q[0]]))])), face = 'data:image/webp;base64,' + readFileSync(join(root, 'pilots', 'portraits.webp')).toString('base64'), king = 'data:image/webp;base64,' + readFileSync(join(root, 'pilots', 'king.webp')).toString('base64'), vdir = join(root, 'pilots', 'voice'), snd = {};
if (existsSync(vdir)) for (const f of readdirSync(vdir).sort()) { const m = /^(\w+)_(\w+)\.mp3$/.exec(f); if (m) (snd[m[1]] ||= {})[m[2]] = readFileSync(join(vdir, f)).toString('base64'); }
// オンライン対戦で、ブラウザどうしをつなぐときだけ読みこむ
const peer = '/* PeerJS 1.5.4 — Copyright (c) 2015 Michelle Bu and Eric Zhang — MIT License — https://peerjs.com */\n' + readFileSync(join(root, 'node_modules/peerjs/dist/peerjs.min.js'), 'utf8').replace(/\/\/# sourceMappingURL.*/, '');
// 名前のマーク（brand/）。ロビー、読み込み画面、アイコンに使う
const art = (f) => readFileSync(join(root, 'brand', f)).toString('base64'), BRAND = { MARK: art('mark.webp'), WORD: art('word.webp'), ICON64: art('icon64.png'), ICON180: art('icon180.png') };
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
const html = read('page.html')
  .replace(/__(MARK|WORD|ICON64|ICON180)__/g, (_, k) => BRAND[k])
  .replace('/*__CSS__*/', () => read('style.css'))
  .replace('/*__LIB__*/', () => '/* three.js r170 — MIT License — https://threejs.org */\n' + safe(lib.outputFiles[0].text))
  .replace('/*__PEER__*/', () => safe(peer))
  .replace('/*__GAME__*/', () => `(() => {\n'use strict';\nconst BP = ${JSON.stringify(cells)}, TH = ${JSON.stringify(TH)}, FACES = ${JSON.stringify(face)}, KINGART = ${JSON.stringify(king)}, SAYS = ${JSON.stringify(says)}, VOICE = ${JSON.stringify(snd)};\n${safe(js)}\n})();`);
writeFileSync(join(root, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
