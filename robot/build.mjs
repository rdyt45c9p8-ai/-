// src/ と three.js を 1つの index.html にまとめる
//   使い方: npm install && node build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const lib = await build({ entryPoints: [join(root, 'lib.entry.js')], bundle: true, minify: true, format: 'iife', globalName: 'THREE', write: false, legalComments: 'none', target: 'es2020' });
const read = (f) => readFileSync(join(root, 'src', f), 'utf8');
const js = readdirSync(join(root, 'src')).filter((f) => /^\d\d[a-z]?-.*\.js$/.test(f)).sort().map((f) => `// ════════ ${f} ════════\n${read(f)}`).join('\n');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
const html = read('page.html')
  .replace('/*__CSS__*/', () => read('style.css'))
  .replace('/*__LIB__*/', () => '/* three.js r170 — MIT License — https://threejs.org */\n' + safe(lib.outputFiles[0].text))
  .replace('/*__GAME__*/', () => `(() => {\n'use strict';\n${safe(js)}\n})();`);
writeFileSync(join(root, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
