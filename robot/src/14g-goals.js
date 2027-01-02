// ───────── 毎日の任務と実績：出撃の結果を数えて、コインと塗装を渡す ─────────
// [記号, 名前, 数える項目, 目標, コイン]。毎日の任務は、この中から日付で3つ選ぶ
const DAILY = [
  ['d_kill', '敵を10機倒す', 'kill', 10, 300], ['d_win', '作戦に2回成功する', 'win', 2, 400], ['d_dmg', '敵に合わせて4000のダメージを与える', 'dmg', 4000, 300],
  ['d_sortie', '3回出撃する', 'sortie', 3, 200], ['d_srank', '評価Sで作戦に成功する', 's', 1, 500], ['d_vs', '対戦を1回する', 'vs', 1, 300], ['d_mini', '整備のミニゲームを3回遊ぶ', 'mini', 3, 300],
];
const ACH = [
  ['a_first', '初陣', 'win', 1, 500, '作戦に初めて成功する'], ['a_tut', '基本は身についた', 'tut', 1, 300, '練習を最後まで進める'], ['a_kill10', '腕ならし', 'kill', 10, 500, '敵を合わせて10機倒す'],
  ['a_kill100', 'エース', 'kill', 100, 2000, '敵を合わせて100機倒す。塗装「勝利の金」がもらえる'], ['a_kill500', '生ける伝説', 'kill', 500, 8000, '敵を合わせて500機倒す'], ['a_win10', '歴戦', 'win', 10, 2000, '作戦に10回成功する'],
  ['a_win30', '戦場の主', 'win', 30, 6000, '作戦に30回成功する。塗装「彗星の藍」がもらえる'], ['a_s5', '完璧主義', 's', 5, 2500, '評価Sを5回取る'], ['a_vs10', '好敵手', 'vs', 10, 1500, '対戦を10回する'],
  ['a_mini', '整備見習い', 'ms', 3, 1500, '整備のミニゲーム3種で評価Sを取る'], ['a_mini10', '名整備士', 'ms', 10, 6000, '整備のミニゲーム10種すべてで評価Sを取る'], ['a_wave', '最後の防衛線', 'wave', 10, 3000, '無限戦線で10波まで進む'], ['a_giant', '巨人殺し', 'giant', 3, 5000, '巨大ボスを3体とも倒す。塗装「巨星の紅」がもらえる'],
];
const goals = {
  today() { const d = new Date(), key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; if (save.day.d !== key) save.day = { d: key, c: {}, got: [] }; return key; },
  list() { const k = this.today(); let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) % 100003; const L = [...DAILY]; return [0, 1, 2].map(() => { h = (h * 131 + 7) % 100003; return L.splice(h % L.length, 1)[0]; }); },
  // 数を足して、達成したものの知らせを返す。wave と giant は、足すのではなく大きいほうを残す
  add(q) {
    const D = this.list(), T = save.tally, C = save.day.c, out = [];
    for (const [k, v] of Object.entries(q)) { if (!v) continue; if (k === 'wave' || k === 'ms') T[k] = Math.max(T[k] || 0, v); else T[k] = (T[k] || 0) + v; C[k] = (C[k] || 0) + v; }
    for (const [id, name, k, need, coin] of D) if (!save.day.got.includes(id) && (C[k] || 0) >= need) { save.day.got.push(id); save.money += coin; alka.add(AL.day); out.push(`任務「${name}」を達成。${coin}コインと${AL.day}アルカ`); }
    if (!save.day.got.includes('d_all') && D.every(([id]) => save.day.got.includes(id))) { save.day.got.push('d_all'); alka.add(AL.all); out.push(`今日の任務を全部達成。${AL.all}アルカ`); }
    for (const [id, name, k, need, coin] of ACH) if (!save.ach.includes(id) && (k === 'giant' ? save.giants.length : T[k] || 0) >= need) { save.ach.push(id); save.money += coin; alka.add(AL.ach); out.push(`実績「${name}」を達成。${coin}コインと${AL.ach}アルカ`); }
    save.store(); return out;
  },
  render() {
    const row = (name, note, now, need, coin, done, al) => { const d = el('div', 'gl' + (done ? ' done' : '')), bar = el('i'), fill = el('b'); fill.style.width = Math.min(100, (now / need) * 100) + '%'; bar.append(fill); d.append(el('strong', '', name), el('span', '', done ? '達成' : `${Math.min(now, need).toLocaleString('ja-JP')} / ${need.toLocaleString('ja-JP')}　${yen(coin)}コイン、${al}アルカ`), ...(note ? [el('small', '', note)] : []), bar); return d; };
    const D = this.list(), L = $('goalList'); L.replaceChildren(el('h3', '', '今日の任務'), ...D.map(([id, n, k, need, coin]) => row(n, '', save.day.c[k] || 0, need, coin, save.day.got.includes(id), AL.day)), el('p', 'gl-all', save.day.got.includes('d_all') ? `3つとも達成した。おまけの${AL.all}アルカも受け取った` : `3つとも達成すると、おまけで${AL.all}アルカ`), el('h3', '', `実績　${save.ach.length} / ${ACH.length}`), ...ACH.map(([id, n, k, need, coin, note]) => row(n, note, k === 'giant' ? save.giants.length : save.tally[k] || 0, need, coin, save.ach.includes(id), AL.ach)));
  },
};
