// 本物と同じサーバーの仕組み（workerd）を手元で動かす
import { Miniflare } from 'miniflare'; import { build } from 'esbuild'; import { readFileSync } from 'node:fs';
const port = +process.argv[2] || 8799, r = await build({ entryPoints: ['app/src/worker.ts'], bundle: true, format: 'esm', external: ['cloudflare:workers'], write: false, target: 'es2022' });
const html = readFileSync('app/public/index.html', 'utf8');
const mf = new Miniflare({ port, host: '127.0.0.1', modules: true, script: r.outputFiles[0].text, compatibilityDate: '2025-05-01', compatibilityFlags: ['nodejs_compat'], durableObjects: { ROOMS: { className: 'Room', useSQLite: true } }, serviceBindings: { ASSETS: () => new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } }) } });
await mf.ready; console.log('ready', port); process.on('SIGTERM', async () => { await mf.dispose(); process.exit(0); });
