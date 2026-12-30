// 管理者のコマンドを変えるときに使う。
//   node admin-hash.mjs "<新しいコマンド>"
// 出てきた文字列を src/01b-admin.js の ADMIN_OK に入れて、build.mjs を動かす。コマンドそのものは、どこにも書かない（このリポジトリはだれでも読める）
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'src', '01b-admin.js'), 'utf8'), t = process.argv[2];
const { sha256, stretch, plainWord } = new Function(src.slice(0, src.indexOf('const admin = {')) + 'return { sha256, stretch, plainWord };')();
if (!t || plainWord(t).length < 8) { console.error('記号と空白を除いて、8文字より長いコマンドにする'); process.exit(1); }
console.log(sha256('ok:' + stretch(t)));
