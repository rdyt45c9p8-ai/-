// 設計図のない機体の、小さな絵を作る。使い方: node build.mjs && node blueprints/thumbs.cjs <書き出すPNG>（そのあと webp に直して blueprints/thumbs.webp に置く）
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const K = JSON.parse(fs.readFileSync(path.join(__dirname, 'thumbs.json'))), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 300 } });
  p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto('file://' + path.join(__dirname, '..', 'index.html') + '#debug'); await p.waitForFunction(() => window.ARK && ARK.game.state === 'menu');
  const url = await p.evaluate((K) => {
    const { THREE: T, VEH, Rig, vehModel, KIT0 } = ARK, W = 144, H = 192, C = document.createElement('canvas'), g = C.getContext('2d'); C.width = W * K.length; C.height = H; ARK.game.manual = true; const R = ARK.renderer(), S = new T.Scene(), cam = new T.PerspectiveCamera(24, W / H, 1, 400), hemi = new T.HemisphereLight(0xdfe8f2, 0x5a5650, 2.6), sun = new T.DirectionalLight(0xfff2dc, 4.2); sun.position.set(-30, 50, 45); S.add(hemi, sun); S.background = new T.Color('#2c2e32'); R.setPixelRatio(1); R.setSize(W * 2, H * 2, false); R.setRenderTarget(null);
    K.forEach((id, i) => {
      const [v, side] = id.split('-'), Q = VEH[v].K, r = new Rig(vehModel(side || 'republic', v, 0, KIT0), Q.scale, { blade: null }); S.add(r.group); for (let k = 0; k < 40; k++) r.animate(0.05, { st: 'move', sel: '', speed: 0, dirX: 0, dirZ: 1, ground: !Q.fly, vy: 0, pose: null, aiming: false, aimYaw: 0, aimPitch: 0, jolt: 0 }); r.group.rotation.y = 0.6; r.group.updateMatrixWorld(true);
      // 頂点から、写す範囲を決める
      const m = r.mesh, P = m.geometry.attributes.position, q = new T.Vector3(); cam.position.set(0, 18, 90); cam.lookAt(0, 8, 0); cam.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; m.skeleton.update(); for (let k = 0; k < P.count; k += 7) { q.fromBufferAttribute(P, k); m.applyBoneTransform(k, q); q.applyMatrix4(m.matrixWorld).project(cam); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      const s = Math.max(x1 - x0, y1 - y0) * 1.08, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; cam.setViewOffset(W, H, ((cx - s / 2 + 1) / 2) * W, ((1 - cy - s / 2) / 2) * H, (s / 2) * W, (s / 2) * H); cam.updateProjectionMatrix(); R.render(S, cam); g.drawImage(R.domElement, i * W, 0, W, H); cam.clearViewOffset(); S.remove(r.group);
    });
    return C.toDataURL('image/png');
  }, K);
  fs.writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64')); await b.close();
})();
