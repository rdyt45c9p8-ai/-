// 1つのHTMLファイルにまとめる: node tools/build.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet" href="style\.css">/, () => '<style>\n' + fs.readFileSync(path.join(root, 'style.css'), 'utf8') + '</style>');
html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, f) => '<script>\n' + fs.readFileSync(path.join(root, f), 'utf8').replace(/<\/script/gi, '<\\/script') + '\n</script>');
if (/src="js\/|href="style\.css"/.test(html)) throw new Error('まとめ残しがある');
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'alkalion-sky.html'); fs.writeFileSync(out, html); console.log(out, (html.length / 1024).toFixed(0) + 'KB');
