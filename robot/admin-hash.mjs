// 管理者のコマンドを変えるときに使う。
//   node admin-hash.mjs "<新しいコマンド>"
//   node admin-hash.mjs "<いまのコマンド>" "<覚えやすいコマンド>"   覚えやすいほうだけを替える。出てきた ADMIN_KEY2 を src/01b-admin.js に入れる
// 1つだけ渡したときは、出てきた2つを src/01b-admin.js の ADMIN_OK と src/01d-gift.js の SIGN_PUB に入れて、build.mjs を動かす。コマンドそのものは、どこにも書かない（このリポジトリはだれでも読める）
import { readFileSync } from 'node:fs';
import { createECDH } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'src', '01b-admin.js'), 'utf8'), t = process.argv[2], t2 = process.argv[3];
const { sha256, stretch, plainWord, mask, xorHex, ADMIN_OK } = new Function(src.slice(0, src.indexOf('const admin = {')) + 'return { sha256, stretch, plainWord, mask, xorHex, ADMIN_OK };')();
if (!t || plainWord(t).length < 8) { console.error('記号と空白を除いて、8文字より長いコマンドにする'); process.exit(1); }
const h = stretch(t);
if (t2) { if (sha256('ok:' + h) !== ADMIN_OK) { console.error('いまのコマンドがちがう'); process.exit(1); } console.log('ADMIN_KEY2（src/01b-admin.js）:', xorHex(h, mask(t2))); process.exit(0); }
const E = createECDH('prime256v1'); E.setPrivateKey(Buffer.from(sha256('sign:' + h), 'hex')); const P = E.getPublicKey();
console.log('ADMIN_OK（src/01b-admin.js）:', sha256('ok:' + h)); console.log('SIGN_PUB（src/01d-gift.js）:', JSON.stringify({ x: P.subarray(1, 33).toString('base64url'), y: P.subarray(33).toString('base64url') }));
