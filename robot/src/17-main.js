// ───────── 起動 ─────────
(() => {
  try { gfx.init(); } catch (e) { $('s-load').classList.add('on'); $('ldName').textContent = '3Dを表示できません'; $('ldGoal').textContent = 'WebGLが使えるブラウザ（SafariかChromeの新しい版）で開いてください。'; return; }
  fx.init(); hud.init(); input.init(); ui.init(); pad.init(); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); let n = 0; try { n = +sessionStorage.getItem('ark-lost') || 0; sessionStorage.setItem('ark-lost', n + 1); } catch (_) { n = 9; } if (n < 2) { save.opt.quality = 'low'; save.store(); location.reload(); } else { game.state = 'boot'; ui.screen('load'); $('ldName').textContent = '描画が止まりました'; $('ldGoal').textContent = 'ほかのアプリやタブを閉じてから、もう一度開いてください。'; } });
  const boot = () => { ui.go('title'); game.last = performance.now(); requestAnimationFrame((t) => game.frame(t)); }; setTimeout(boot, 30);
  // 動作確認用の入口（#debug を付けて開いたときだけ）
  if (location.hash === '#debug') window.ARK = { admin, KINGM, sha256, stretch, THREE, MechKit, GUN, ARMOD, POD, OPT, BACK, CATW, CAT_PAL, propMat, FIRE, kitW, wId, KITN, fixKit, randKit, gunsOf, GUN0, versus, net, game, ui, hud, input, pad, save, gfx, shots, fx, audio, camera, MISSIONS, SURVIVAL, scene, renderer: () => renderer, Mech, Boss, Brain, V3, VEH, WPN, ARMS, MODS, UNIT, TRAIN, unitCache, unitModel, say, BALANCE, VS_HP, vehsOf, PILOT, ABIL, piloted, abil, riderOf, voice, SAYS, VOICE, bark, TRIG0, PODN, podsOf, okAt, TH, KIT0, vehModel, markSpots, Rig, paintsOf, packLook, openLook, versus, versusHP: BALANCE, net, RTC, RoomLink, RtcLink, WsLink, RELAY, NEV, FORMS, ODDS };
})();
