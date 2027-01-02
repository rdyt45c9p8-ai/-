// ───────── 交換所：アルカを、見た目、整備、コインに替える ─────────
const XTABS = [['f', '仕上げ'], ['p', '模様'], ['k', '印'], ['x', '交換'], ['w', 'もらい方']];
Object.assign(ui, {
  xt: 'f', alBack: 'title', tab0: '',
  initAlka() {
    XTABS.forEach(([k, n]) => { const b = el('button', '', n); b.type = 'button'; b.dataset.xt = k; b.setAttribute('role', 'tab'); b.addEventListener('click', () => { if (this.xt === k) return; this.xt = k; audio.sfx('ui'); this.alkaSee(''); $('xList').scrollTop = 0; }); $('xTabs').append(b); });
    $('xGo').addEventListener('click', () => this.alkaGo()); if (alka.past > 0) { save.store(); setTimeout(() => pad.toast(`新しい通貨「アルカ」ができた。これまでの分の${alka.past}アルカを受け取った`, 6), 2500); alka.past = 0; }
  },
  // 格納庫の鍵のかかった物から、その物を選んだ状態で開く
  alkaAt(k) { this.tab0 = this.tab; this.xt = k[0]; audio.sfx('ui'); this.go('alka'); this.alkaSee(k); },
  alkaSee(k) { const was = alka.see; alka.see = k; if (k !== was) { this.tab = k[0] === 'k' ? 'mark' : 'veh'; game.menu('hangar'); } this.alka(); const e = $('xList').querySelector('.sel'); if (e) e.scrollIntoView({ block: 'nearest' }); },
  alka() {
    const t = this.xt, L = $('xList'), y = L.scrollTop, see = alka.see; $('xHave').textContent = yen(save.alka || 0); for (const b of $('xTabs').children) b.setAttribute('aria-selected', b.dataset.xt === t); L.replaceChildren();
    if (t === 'x') for (const [k, n, d, c] of AL_PACK) { const full = k === 'prep' && Object.keys(PREPS).every((q) => save.prep[q] >= 3); this.opt(L, false, n, full ? 'いまは全部の整備が効いている' : d, () => this.alkaTrade(k, n, full), full ? el('span', 'x-own', '効果中') : alka.num(c)); }
    else if (t === 'w') {
      for (const [n, c] of [['作戦を初めてクリアする', AL.clear], ['作戦で初めて評価Sを取る', AL.s], ['実績を1つ達成する', AL.ach], ['今日の任務を1つ達成する', AL.day], ['今日の任務を3つとも達成する', AL.all], ['巨大ボスを初めて倒す（1体ごと）', AL.giant], ['対戦でCPU「めっちゃ強い」に勝つ', AL.cpu[0]], ['対戦でCPU「最強」に勝つ', AL.cpu[1]], ['オンライン対戦に勝つ', AL.net]]) { const d = el('div', 'x-way'); d.append(el('span', '', n), alka.num(c)); L.append(d); }
      goals.today(); L.append(el('p', 'v-how', `対戦でもらえるのは、1日${AL.wins}回まで。今日はあと${Math.max(0, AL.wins - (save.day.c.av || 0))}回。アルカは遊んでもらう物で、本物のお金では買えない。`));
    } else for (const k of Object.keys(DECO).filter((q) => q[0] === t)) {
      const i = +k.slice(1), pic = el('span', 'x-pic' + (t === 'k' ? ' mkp' : '')); if (t === 'p') { const P = this.pal(), m = game.show[0].model.main; pic.append(makeCanvas(96, 56, (g) => patIcon(g, i, P[m], save.look.pc || P[m === 'b' ? 'a' : 'b']))); } if (t === 'k') pic.append(markIcon({ ...MARK0, i }, 84, false));
      this.opt(L, see === k, alka.name(k), t === 'f' ? FINISH[i][1] : t === 'p' ? '色と大きさは格納庫で変えられる' : '色は格納庫で変えられる', () => { audio.sfx('reload'); this.alkaSee(k); }, alka.has(k) ? el('span', 'x-own', alka.on(k) ? '使用中' : '持っている') : alka.tag(k), t === 'f' ? undefined : pic);
    }
    const G = $('xGo'); G.hidden = !see; if (see) { const c = DECO[see], own = alka.has(see), less = c - (save.alka || 0); G.textContent = own ? (alka.on(see) ? 'この機体から外す' : 'この機体に付ける') : less > 0 ? `あと${less}アルカ足りない` : `${c}アルカで交換して付ける`; G.classList.toggle('poor', !own && less > 0); } L.scrollTop = y;
  },
  alkaGo() {
    const k = alka.see; if (!k) return; if (alka.has(k)) { const off = alka.on(k); alka.wear(k, off); audio.sfx('reload'); if (off) this.alkaSee(''); else this.alka(); return; } const less = alka.trade(k); if (less) { audio.sfx('no'); pad.toast(`あと${less}アルカ。「もらい方」で集め方を見られる`); return; } alka.wear(k); audio.sfx('ready'); pad.toast(`「${alka.name(k)}」を手に入れた`); this.alka();
  },
  alkaTrade(k, n, full) { if (full) { audio.sfx('no'); return; } const less = alka.trade(k); if (less) { audio.sfx('no'); pad.toast(`あと${less}アルカ。「もらい方」で集め方を見られる`); return; } audio.sfx('ready'); pad.toast(`${n}に替えた`); this.alka(); },
});
