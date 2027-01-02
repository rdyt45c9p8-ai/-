// ───────── クラウド保存の画面 ─────────
Object.assign(ui, {
  initCloud() {
    const C = (id, f) => $(id).addEventListener('click', f), T = $('ccT');
    C('ccCopy', async () => { audio.sfx('ui'); this.said($('ccCopy'), (await this.copyText(cloud.show)) ? 'コピーした' : '', 'コピーできなかった。コードを長押しして選ぶ。'); });
    C('ccLink', async () => { audio.sfx('ui'); if (navigator.share && isTouch) try { await navigator.share({ title: '銀河戦線 ALKALION', url: cloud.link }); return; } catch (e) { if (e.name === 'AbortError') return; } this.said($('ccLink'), (await this.copyText(cloud.link)) ? 'リンクをコピーした' : '', 'コピーできなかった。'); });
    C('ccPaste', async () => { audio.sfx('ui'); let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { $('ccMsg').textContent = '自動で貼り付けられなかった。入力欄を長押しして「ペースト」を選ぶ。'; T.focus(); return; } T.value = t.slice(0, 200); const c = cloud.parse(t); if (!c) { $('ccMsg').textContent = 'コピーしてある文に、コードが入っていない。'; return; } T.value = c.replace(/(.{4})(?=.)/g, '$1-'); this.useCode(); });
    $('ccF').addEventListener('submit', (e) => { e.preventDefault(); this.useCode(); }); T.addEventListener('input', () => { $('ccMsg').textContent = ''; this.sureUse(false); });
    T.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); T.blur(); } });
    for (const [id, label, sure, f] of [['ccNew', 'コードを作り直す', 'もう一度押すと、古いコードは使えなくなる', async () => ((await cloud.renew()) ? '新しいコードにした' : '')], ['ccStop', 'クラウドの記録を消す', 'もう一度押すと、クラウドの記録を消す', async () => ((await cloud.stop()) ? 'クラウドの記録を消した。この端末の記録は残っている' : '')]]) {
      const b = $(id); b.textContent = label; C(id, async () => { audio.sfx('ui'); if (!b.dataset.s) { b.dataset.s = 1; b.textContent = sure; setTimeout(() => { b.dataset.s = ''; b.textContent = label; }, 5000); return; } b.dataset.s = ''; b.textContent = label; b.disabled = true; const r = await f(); b.disabled = false; audio.sfx(r ? 'ok' : 'no'); pad.toast(r || 'つながらない。もう一度押す。'); this.cloud(); });
    }
    C('ccOn', async () => { audio.sfx('ui'); $('ccOn').disabled = true; save.store(); const r = await cloud.renew(); $('ccOn').disabled = false; if (!r) $('ccState').textContent = 'つながらない。電波を確かめて、もう一度押す。'; else this.cloud(); });
  },
  async copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { const a = el('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0;user-select:text;-webkit-user-select:text'; document.body.append(a); a.select(); let r = false; try { r = document.execCommand('copy'); } catch (_) { /* 使えない */ } a.remove(); return r; } },
  said(b, ok, no) { audio.sfx(ok ? 'ok' : 'no'); if (!ok) return pad.toast(no); const t = b.dataset.t || (b.dataset.t = b.textContent); b.textContent = ok; clearTimeout(b.tt); b.tt = setTimeout(() => { b.textContent = t; }, 1800); },
  sureUse(v) { this.csure = v; $('ccUse').textContent = v ? 'この記録に替える' : '使う'; },
  // すでに遊んだ記録があるときは、替えてよいか1回たずねる
  async useCode() {
    const T = $('ccT'), M = $('ccMsg'), c = cloud.parse(T.value); if (!c) { audio.sfx('no'); M.textContent = 'コードは16文字。もう一度コピーして貼り付ける。'; return; } if (c === cloud.code) { M.textContent = 'いま使っているコードと同じ。'; return; }
    if (game.state !== 'menu') { M.textContent = '戦闘を終えてから使う。'; return; } if (!this.csure && PROG(save)) { this.sureUse(true); M.textContent = '「この記録に替える」を押すと、この端末のいまの記録は、コードの記録に置きかわる。残したいときは、先に上のコードをコピーしておく。'; $('ccUse').focus({ preventScroll: true }); M.scrollIntoView({ block: 'end' }); return; }
    this.sureUse(false); M.textContent = '読みこんでいる'; $('ccUse').disabled = $('ccPaste').disabled = true; const r = await cloud.use(c); $('ccUse').disabled = $('ccPaste').disabled = false; M.textContent = r; if (r) M.scrollIntoView({ block: 'nearest' }); audio.sfx(r ? 'no' : 'ok'); if (!r) { T.value = ''; T.blur(); this.cloud(); this.cloudNews(); }
  },
  cloudNews() { if (!cloud.news) return; pad.toast(cloud.news + (admin.on ? '。管理者も戻った' : ''), 4); cloud.news = ''; },
  cloudLine() {
    const S = cloud.st, at = cloud.at ? new Date(cloud.at).toLocaleTimeString('ja-JP', { hour: 'numeric', minute: '2-digit' }) : ''; $('ccMini').textContent = !cloud.url ? 'このページでは使えない' : S === 'gone' ? 'コードが使えなくなった' : S === 'net' ? 'つながらない' : cloud.code ? '自動で保存中' : 'まだ保存していない';
    $('ccState').textContent = !cloud.url ? 'このページは、外と通信できないので、クラウドに保存できない。下のページなら、ログインなしで自動で保存される。いまの記録も持っていける。' : S === 'gone' ? 'このコードは、ほかの端末で作り直されたか、消された。新しいコードを下に貼り付けるか、いまの記録で始め直す。' : S === 'net' ? 'いまはつながらない。記録はこの端末に残っていて、つながったら自動で送る。' : cloud.code ? `遊ぶたびに自動で保存する。${at ? `最後に確かめたのは ${at}。` : ''}同じブラウザなら、コードがなくても自動で戻る。` : cloud.home && !cloud.off ? '遊び始めると、自動で保存する。' : '始めると、記録と設定をサーバーに預ける。名前やメールアドレスはいらない。';
    const has = !!cloud.code; $('ccHave').hidden = !has; $('ccCode').textContent = cloud.show; $('ccF').hidden = !cloud.url; $('ccMore').hidden = !has; $('ccOn').hidden = has || !cloud.url || (cloud.home && !cloud.off); $('ccOut').hidden = !!cloud.url; $('ccAdm').textContent = admin.on ? 'このコードには、管理者の権限も入っている。人に見せないこと。' : 'コードを知っている人は、この記録を使える。人に見せないこと。';
  },
  cloud() { this.cloudLine(); this.sureUse(false); $('ccMsg').textContent = ''; if (!cloud.url) $('ccOut').href = WEB_PAGE + '#save=' + save.pack(); if (cloud.offer) { $('ccT').value = cloud.offer.replace(/(.{4})(?=.)/g, '$1-'); $('ccMsg').textContent = 'リンクのコードを入れた。「使う」を押すと、その記録に替わる。'; cloud.offer = ''; } },
  // ほかの端末の記録が届いたとき、いまの画面に映す
  reload() { this.tidy(); this.crown(); if (game.state !== 'menu') return; audio.volumes(); const n = this.cur; if (n === 'title' || n === 'side') { game.menu(game.view); game.cut = true; } if (n === 'title') this.lobby(); if (n === 'side') this.side(); else if (n === 'hangar') this.hangar(); else if (n === 'alka') this.alka(); else if (n === 'missions') this.missions(); document.body.dataset.side = save.side; },
});
