'use strict';
// 単一HTMLに埋め込んだロジックが .js と同じか（npm run build のし忘れ検出）
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'badminton_referee.html'), 'utf8');

for (const name of ['scoring', 'results', 'camera', 'rotation', 'timeplan', 'tournament', 'link', 'voicecmd', 'highlights', 'rally', 'stats', 'autoref']) {
  test(`badminton_referee.html に埋め込んだ ${name}.js が最新`, () => {
    const src = fs.readFileSync(path.join(root, name + '.js'), 'utf8');
    const m = html.match(new RegExp('<script id="' + name + '">\\n([\\s\\S]*?)<\\/script>'));
    assert.ok(m, `HTML に <script id="${name}"> がありません`);
    assert.equal(m[1], src, 'npm run build で HTML を更新してください');
  });
}

test('HTML の id が重複していない（埋め込んだ script と画面の id がぶつからない）', () => {
  const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'badminton_referee.html'), 'utf8');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  assert.deepEqual(dup, []);
});
