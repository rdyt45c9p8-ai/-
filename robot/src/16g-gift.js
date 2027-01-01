// ───────── 贈り物を受け取る画面と、自分のID ─────────
Object.assign(ui, {
  gfNow: null,
  initGift() {
    $('gfMini').textContent = idShow(save.id); const T = $('gfT'); $('gfCopy').addEventListener('click', async () => { save.store(); this.said($('gfCopy'), (await this.copyText(idShow(save.id))) ? 'コピーした' : '', 'コピーできなかった。IDを長押しして選ぶ。'); });
    $('gfPaste').addEventListener('click', async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { $('gfMsg').textContent = '自動で貼り付けられなかった。入力欄を長押しして「ペースト」を選ぶ。'; T.focus(); return; } T.value = t.slice(0, 2400); this.openGift(t); });
    $('gfF').addEventListener('submit', (e) => { e.preventDefault(); this.openGift(T.value); }); T.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); T.blur(); } });
    $('gfTake').addEventListener('click', () => { const g = this.gfNow; if (!g) return; const e = gift.apply(g); if (e) { audio.sfx('no'); $('gfMsg').textContent = e; return; } this.gfNow = null; audio.sfx('ready'); T.value = ''; $('gfBox').hidden = true; $('gfDone').hidden = false; $('gfSee').hidden = !(g.set || g.own.length || g.b & 33); ($('gfSee').hidden ? $('gfLobby') : $('gfSee')).focus({ preventScroll: true }); $('gfMsg').textContent = `受け取った：${gift.list(g).join('、')}。${g.set ? '機体は、格納庫の「保存」に入っている。' : g.b & 1 ? 'ソブリンは、格納庫の一番上にある。' : ''}`; });
    $('gfSee').addEventListener('click', () => this.go('hangar')); $('gfLobby').addEventListener('click', () => this.go('title'));
    addEventListener('hashchange', () => { if (!/^#gift=/.test(location.hash)) return; gift.offer = location.hash; history.replaceState(null, '', location.pathname + noExt(location.search)); if (game.state === 'menu' && net.phase === 'off') { if (this.cur === 'mini') this.mgClear(); this.go('settings'); this.go('gift'); } else pad.toast('贈り物が届いた。戦いのあと「設定」の「贈り物」で開ける', 5); });
  },
  gift() { save.store(); this.gfNow = null; $('gfBox').hidden = $('gfDone').hidden = true; $('gfRest').hidden = false; $('gfMsg').textContent = ''; $('gfId').textContent = idShow(save.id); const o = gift.offer; gift.offer = ''; if (o) this.openGift(o); },
  async openGift(t) { const M = $('gfMsg'); M.textContent = '確かめている'; $('gfBox').hidden = $('gfDone').hidden = true; $('gfRest').hidden = false; this.gfNow = null; const { g, err } = await gift.read(t); M.textContent = err || ''; audio.sfx(err ? 'no' : 'lock'); if (err) return; this.gfNow = g; $('gfList').replaceChildren(...gift.list(g).map((q) => el('li', '', q))); $('gfBox').hidden = false; $('gfRest').hidden = true; $('gfTake').focus({ preventScroll: true }); $('gfBox').scrollIntoView({ block: 'nearest' }); },
});
