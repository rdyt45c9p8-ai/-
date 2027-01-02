// 2足の新しい20機（28〜47号機）の専用の部品の小さな絵を、ゲームの形から作る。使い方: node build.mjs && node blueprints/walk.cjs <書き出すPNG>（そのあと webp に直して blueprints/walk.webp に置く）
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 300 } });
  p.on('console', (m) => m.type() === 'log' && console.log(m.text())); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto('file://' + path.join(__dirname, '..', 'index.html') + '#debug'); await p.waitForFunction(() => window.ARK && ARK.game.state === 'menu');
  const url = await p.evaluate(() => {
    const A = ARK, T = A.THREE, W = 180, H = 104, Z = 2, C = document.createElement('canvas'), g = C.getContext('2d'); C.width = W * 20; C.height = H * 6; A.game.manual = true; const bad = [];
    const R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), S = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.5, 400), sun = new T.DirectionalLight(0xfff2dc, 4.4); R.setSize(W * Z, H * Z); R.toneMapping = T.ACESFilmicToneMapping; S.add(new T.HemisphereLight(0xe8eef6, 0x77726c, 3.4), sun);
    const look = [[1.5, -0.5, 0.7], [-0.9, 0.5, 1], [-0.7, 0.4, -1], [1, 0.25, 0.8], [-0.7, 0.35, 1]];
    for (const [U, u] of Array.from({ length: 20 }, (_, i) => 'u' + (28 + i)).entries()) for (const [t, G] of [...'wsbao'].entries()) for (const [i, D] of A.MODS[u][G].slice(0, 5).entries()) {
      if (D.src || G === 'o' && D === A.MODS.u0.o[i]) continue; if (i > (t ? 0 : 1)) { bad.push(u + G + i); continue; }
      const [fn, o] = D.m, k = new A.MechKit(); k.tips = {}; k.mz = {}; k.o = {}; k.bone('root', null, 0, 0, 0); for (const n of ['chest', 'hips', 'spine', 'armL', 'armR', 'foreR', 'handL', 'handR', 'tail', 'foreL', 'shield', 'podR', 'podL', 'pack', 'head', 'gun_x']) k.bone(n, 'root', 0, 0, 0); k.bone('binderL', 'root', 1.2, 0, -0.4).bone('binderR', 'root', -1.2, 0, -0.4);
      if (t === 0) A.GUN[fn](k, 'gun_x', o || {}); else if (t === 1) { A.POD[fn](k, o || {}); const L = k.parts.filter((e) => e.bone === 'podL'); if (L.length) k.parts = L; } else if (t === 2) A.BACK[fn](k, o || {}); else if (t === 3) A.ARMOD[fn](k, o || {}); else A.OPT[fn](k);
      for (const e of k.parts) if (k.idx[e.bone] === undefined) k.bone(e.bone, 'root', /L$/.test(e.bone) ? 1.5 : /R$/.test(e.bone) ? -1.5 : 0, 0, 0);
      const m = new T.Mesh(k.build({ ...A.CAT_PAL, ...A.UNIT[u].pals[0], w: '#8fdcff', g: '#8fdcff' }).geo, new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.6 })); if (t === 3) m.rotation.x = 1.2; m.updateMatrixWorld(true); S.add(m);
      const box = new T.Box3().setFromObject(m), c = box.getCenter(new T.Vector3()), r = box.getSize(new T.Vector3()).length() / 2, up = t === 0 && !k.o.mt; cam.up.set(0, up ? 0 : 1, up ? 1 : 0); cam.position.set(...(t === 0 && !up ? [1, 0.5, 0.8] : look[t])).normalize().multiplyScalar(r * 6).add(c); cam.lookAt(c); cam.updateMatrixWorld(); sun.position.copy(cam.position).sub(c).add(new T.Vector3(-r * 3, up ? 0 : r * 4, up ? r * 4 : 0)); sun.target.position.set(0, 0, 0);
      // 頂点から、写す範囲を決める
      const P = m.geometry.attributes.position, v = new T.Vector3(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let j = 0; j < P.count; j++) { v.fromBufferAttribute(P, j).applyMatrix4(m.matrixWorld).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const s = Math.max(x1 - x0, y1 - y0) * 1.05, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; cam.setViewOffset(W, H, ((cx - s / 2 + 1) / 2) * W, ((1 - cy - s / 2) / 2) * H, (s / 2) * W, (s / 2) * H); R.render(S, cam); g.drawImage(R.domElement, U * W, (t ? t + 1 : i) * H, W, H); cam.clearViewOffset(); S.remove(m);
    }
    if (bad.length) console.log('絵の場所がない部品', bad.join()); return C.toDataURL('image/png');
  });
  fs.writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64')); await b.close();
})();
