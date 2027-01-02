'use strict';
/* 起動・画面の切りかえ・毎フレームの処理 */
{
  const $ = id => document.getElementById(id), app = $('app'), gl = $('gl'), S = AK.save, U = AK.ui, Q = new URLSearchParams(location.search);
  THREE.ColorManagement.enabled = false;
  let r; try { r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { $('title').innerHTML = '<p class="lead" style="right:28px">この端末では3Dの表示(WebGL)が使えないため、ゲームを始められません。ブラウザを新しくするか、別の端末で開いてください。</p>'; throw e; }
  r.outputColorSpace = THREE.LinearSRGBColorSpace; const stage = AK.stage = new AK.Stage(r), hud = new AK.Hud($('hud'));
  let W = 1, H = 1, pr = 1, B = null, mis = null, paused = false, mode = 'title', slow = 0, cnt = 0, acc = 0;
  const ratio = () => Math.min(devicePixelRatio || 1, S.d.set.hi ? 2 : 1.25) * (mode === 'fight' ? [1, .8, .64, .5][slow] : 1);
  function size() { W = app.clientWidth || 1; H = app.clientHeight || 1; pr = ratio(); r.setPixelRatio(pr); r.setSize(W, H, false); hud.resize(); hud.inset = parseFloat(getComputedStyle($('fight')).paddingTop) || 0; if (B) B.resize(); if (mode === 'title') titleRect(); U.layout(); }
  const titleRect = () => { const wide = W > H; stage.label = null; stage.setRect(wide ? W * .34 : 8, wide ? 10 : H * .25, wide ? W * .64 : W - 16, wide ? H * .86 : H * .5, [W, H]); };
  addEventListener('resize', size); new ResizeObserver(size).observe(app);
  AK.applySet = () => { const s = S.d.set; AK.audio.vol.sfx = s.sfx; AK.audio.vol.mus = s.mus; AK.audio.apply(); AK.input.sens = s.sens; AK.input.invert = s.invert; if (B) { B.o.auto = s.auto; B.o.assist = s.assist; B.o.easy = s.easy; document.querySelector('.b-fire').hidden = s.auto; } if (Math.abs(ratio() - pr) > .01) size(); };

  /* 画面の切りかえ */
  const show = m => { mode = m; $('title').hidden = m !== 'title'; $('menu').hidden = m !== 'menu'; $('fight').hidden = m !== 'fight'; $('result').hidden = m !== 'result'; app.classList.toggle('fight', m === 'fight' || m === 'result'); app.classList.toggle('touch', AK.input.touch); AK.input.on = m === 'fight'; if (m !== 'menu') app.classList.remove('flat'); };
  AK.toMenu = (v, silent) => { if (B) { B.dispose(); B = null; r.renderLists.dispose(); } hud.clear(); AK.studioLight(); stage.key = ''; show('menu'); size(); U.cash(); U.go(v); if (!silent) AK.audio.music('hangar'); };
  $('start').addEventListener('click', () => { AK.audio.start(); AK.audio.play('open'); show('menu'); U.sel = S.cur(); U.cash(true); U.go('hangar'); AK.audio.music('hangar'); });

  /* 出撃 */
  const RTIP = { tgt: '的はこわしても、すぐにまた出てくる', ring: '光っている輪へ向かって飛ぼう', duel: '撃墜されても、そのまま続けられる' }; let told = false;
  const TIPS = () => AK.input.touch ? ['画面の左側をなぞって機体を動かす', S.d.set.auto ? '黄色いひし形に照準を合わせると自動で撃つ' : '黄色いひし形に照準を合わせて「射撃」', '赤い LOCK が出たら「ミサイル」', '赤い三角は敵のミサイル。「回避」でかわす'] : ['マウスか W A S D で機体を動かす', '黄色いひし形に照準を合わせると撃つ(Space でも撃てる)', '赤い LOCK が出たら E か右クリックでミサイル', '赤い三角は敵のミサイル。C で回避'];
  AK.sortie = m => {
    const d = S.d, id = S.cur(), o = d.own[id]; $('load').hidden = false; AK.audio.start(); AK.audio.music(null);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (B) B.dispose(); stage.clear(); stage.key = ''; mis = m; paused = false; cnt = acc = 0; show('fight'); let best = 0; for (const k in d.clear) best = Math.max(best, +k);
      const ui = { ...U.hooks, ready() { const say = a => a.forEach((t, i) => setTimeout(() => { if (B && mis === m && mode === 'fight') U.hooks.hint(t, 4200); }, 600 + i * 4800)); if (m.range) { const k = m.range.mode; say(k === 'tgt' && !told ? [RTIP[k], ...TIPS()] : [RTIP[k]]); if (k === 'tgt') told = true; } else if (m.no === 1 && (d.tips || 0) < 2) { d.tips = (d.tips || 0) + 1; S.put(); say(TIPS()); } } };
      B = AK.cur = new AK.Battle({ mission: m, spec: AK.byId[id], up: o.up, paint: o.paint, wing: m.range ? [] : d.wing.filter(w => w && w !== id).map(w => ({ spec: AK.byId[w], up: d.own[w].up, paint: d.own[w].paint })), hi: d.set.hi, renderer: r, auto: d.set.auto, assist: d.set.assist, easy: d.set.easy, best, help: m.no ? Math.min(3, U.fails[m.no] || 0) * .15 : 0, bot: AK.bot || null, ui, onEnd: finish });
      U.fight(B, m); size(); try { r.compile(B.scene, B.cam); } catch (e) { /* 先読みできなくても動く */ } $('load').hidden = true;
    }));
  };
  function finish(R) {
    S.settle(true);   // 戦っている間にクラウドの続きが届いていたら、先に入れかえてから賞金を足す
    if (mis.range) { const g = B.range.report(), rg = S.d.rg = S.d.rg || {}, k = mis.range.map, rec = g.done && !(rg[k] <= g.time); if (rec) { rg[k] = g.time; S.put(); } show('result'); AK.input.reset(); AK.audio.music('hangar'); U.rangeEnd(mis, g, rec, rg[k]); return; }   // 練習: お金も撃破数も動かさない
    const d = S.d, m = mis, rows = [['撃破でかせいだ', R.money]]; let total = R.money, st = [0, 0, 0], isNew = false; d.kills += R.kills;
    if (R.won && m.no) { const c = d.clear[m.no], p = U.clearPay(m); rows.push([c ? 'クリア報酬(2回目から半分)' : 'クリア報酬', p]); total += p; st = [1, R.hpk >= .5 ? 1 : 0, R.time <= m.t ? 1 : 0]; const o = c ? c.st : [0, 0, 0], fresh = st.filter((v, i) => v && !o[i]).length, b = Math.round(m.pay * .05 * fresh / 10) * 10; if (b) { rows.push([`新しい星 ${fresh}つ`, b]); total += b; } d.clear[m.no] = { st: st.map((v, i) => (v || o[i] ? 1 : 0)), t: c && c.t ? Math.min(c.t, Math.round(R.time)) : Math.round(R.time) }; U.fails[m.no] = 0; } else if (m.no) U.fails[m.no] = (U.fails[m.no] || 0) + 1;
    if (m.endless && R.wave > d.best) { d.best = R.wave; isNew = true; } d.money += total; d.earned = (d.earned || 0) + total; S.put(); show('result'); AK.input.reset(); AK.audio.music('hangar'); U.result(m, R, rows, total, st, isNew);
  }
  const quit = () => { const R = { won: false, why: '作戦を中止した', kills: B.kills, money: B.money, time: B.mt || 0, hpk: 0, wave: Math.max(1, B.wave + 1) }; B.state = 'end'; B.fin = true; AK.audio.engine(false); finish(R); if (mis.no) U.fails[mis.no] = Math.max(0, U.fails[mis.no] - 1); };
  const pause = () => { if (mode !== 'fight' || paused || !B || B.state === 'end') return; paused = true; AK.input.reset(); AK.input.on = false; AK.audio.engine(false); U.pause(() => { paused = false; quit(); }, () => { paused = false; AK.input.reset(); AK.input.on = true; last = performance.now(); }, B); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); if (mode === 'fight') pause(); }); gl.addEventListener('webglcontextrestored', () => { stage.key = ''; if (mode === 'menu') U.go(U.view); });
  AK.input.stickEl = $('stick'); AK.input.knobEl = $('stick').firstElementChild; AK.input.bind($('pad'), [...document.querySelectorAll('#fight [data-act]')]);
  addEventListener('pointerdown', e => { const t = e.pointerType !== 'mouse'; if (t !== AK.input.touch) { AK.input.touch = t; app.classList.toggle('touch', t); } }, true); for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });

  /* 毎フレーム */
  let last = performance.now();
  function frame(t) {
    requestAnimationFrame(frame); const raw = (t - last) / 1000, dt = AK.clamp(raw, 0, .05); last = t;
    if (B && (mode === 'fight' || mode === 'result')) {
      if (AK.input.take('pause')) pause(); if (!paused && mode === 'fight') { B.update(dt); if (!B) return; U.tick(B); } B.render(); if (mode === 'fight') hud.draw(B, dt); else hud.clear();
      // 重いときは解像度を自動で下げる
      if (!paused && mode === 'fight' && raw < .3 && B.state !== 'intro') { acc += raw; if (++cnt >= 80) { const a = acc / cnt; cnt = acc = 0; if (a > .026 && slow < 3 && !AK.fixed) { slow++; size(); } } }
    } else if (mode === 'title' || (mode === 'menu' && U.view === 'hangar')) { stage.update(dt); r.setViewport(0, 0, W, H); r.setClearColor(0, 0); r.clear(); stage.render(W, H); }
  }
  r.autoClear = true;

  S.hold = () => mode === 'fight' || mode === 'result' || !!U.busy; S.onstate = () => U.saved(); S.onpick = U.pick;
  S.onload = quiet => { AK.applySet(); if (mode === 'menu' && !quiet) { U.cash(); U.sel = S.cur(); U.go(U.view); U.toast('クラウドの続きを読みこんだ'); } titlecell(); };
  S.load(); AK.applySet();
  function titlecell() { const n = S.count(S.d), c = Object.keys(S.d.clear).length; $('titlecell').innerHTML = `<div><span>機体</span><b>${n} / 80</b></div><div><span>作戦</span><b>${c} / 20</b></div><div><span>所持金</span><b>${AK.yen(S.d.money)}</b></div><p class="cst"></p>`; U.saved(); if (n > 1 || c) $('start').textContent = 'つづきから'; }
  titlecell(); show('title'); size(); stage.show(AK.byId.D16, { owned: true, paint: 'base' }); requestAnimationFrame(frame);
  if (Q.has('debug')) AK.dbg = { get B() { return B; }, stage, r };
}
