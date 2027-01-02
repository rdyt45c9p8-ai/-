// ───────── アルカ：がんばった印でもらえる、2つ目の通貨 ─────────
// 本物のお金では買えない。強さの変わる物は売らず、見た目、次の作戦だけの整備、コインに替えられる
// もらえる数：作戦の初クリア、初めての評価S、実績、毎日の任務（1つと、3つ全部）、巨大ボス、強いCPU（めっちゃ強い、最強）、オンラインの勝ち
const AL = { clear: 5, s: 5, ach: 10, day: 2, all: 4, giant: 15, cpu: [3, 5], net: 3, wins: 5 };
// 記号：模様 p8、仕上げ f6、印 k19（番号は PATTERNS、FINISH、MARKS の並び）
const DECO = { p8: 25, p9: 30, p10: 40, p11: 30, p12: 25, f6: 80, f7: 80, f8: 60, f9: 60, k19: 15, k20: 15, k21: 15, k22: 15, k23: 15, k24: 15 };
const AL_PACK = [['coin1', 'コイン 2,000', '機体や武器を買うコインに替える', 10], ['coin5', 'コイン 12,000', 'まとめて替えると、少し得', 50], ['prep', '整備一式', 'ミニゲーム10種を全部評価Sにしたのと同じ。次に作戦を成功させるまで効く', 12]];
const alka = {
  // 見ているだけの物
  see: '',
  has(k) { return !DECO[k] || admin.on || save.deco.includes(k); },
  add(n) { save.alka = clamp((save.alka || 0) + n, 0, 99999); },
  // 見た目に使われている物を、まとめて渡す（管理者が組み立てた機体を贈ったとき）
  grant(l) { const L = l ? ['p' + l.p, 'f' + l.f].filter((k) => DECO[k]) : []; save.deco = [...new Set([...save.deco, ...L])]; },
  // 対戦に勝ったとき。1日に AL.wins 回まで
  won(V) { const n = V.net ? AL.net : AL.cpu[V.lv - 3] || 0; if (!n) return; goals.today(); const C = save.day.c; if ((C.av || 0) >= AL.wins) return; C.av = (C.av || 0) + 1; this.add(n); },
  // 記録を読んだあとに呼ぶ。アルカができる前からの記録には、これまでの分を渡す
  tidy() {
    if (save.alka === null) { const s = Object.values(save.cleared).reduce((a, v) => a + v, 0) * AL.clear + Object.values(save.best).filter((v) => v === 'S').length * AL.s + save.ach.length * AL.ach + save.giants.length * AL.giant; save.alka = Math.min(s, 99999); this.past = s; }
    save.deco = save.deco.filter((k) => DECO[k]); const fix = (l) => { if (!l) return; if (!this.has('p' + l.p)) l.p = 0; if (!this.has('f' + l.f)) l.f = 0; }; for (const v in save.looks) fix(save.looks[v]); for (const q of save.sets) if (q) fix(q.look); if (save.mark.i !== OWN && !this.has('k' + save.mark.i)) save.mark.i = 0;
  },
  // 交換する。足りないときは、足りない数を返す
  trade(k) {
    const P = AL_PACK.find((q) => q[0] === k), c = P ? P[3] : DECO[k]; if ((save.alka || 0) < c) return c - (save.alka || 0); save.alka -= c;
    if (k === 'coin1' || k === 'coin5') save.money = Math.min(9999999, save.money + (k === 'coin1' ? 2000 : 12000)); else if (k === 'prep') for (const q in PREPS) save.prep[q] = 3; else save.deco.push(k); save.store(); return 0;
  },
  name(k) { const i = +k.slice(1); return k[0] === 'p' ? PATTERNS[i] : k[0] === 'f' ? FINISH[i][0] : MARKS[i - 1]; },
  // いまの機体で使っているか、使う
  on(k) { const i = +k.slice(1); return k[0] === 'p' ? save.look.p === i : k[0] === 'f' ? save.look.f === i : save.mark.i === i; },
  wear(k, off) { const i = off ? 0 : +k.slice(1); if (k[0] === 'p') save.look.p = i; else if (k[0] === 'f') save.look.f = i; else save.mark.i = i; save.store(); },
  // 見ているだけの物を、ロビーの機体に仮に付ける
  look(l) { const k = this.see, i = +k.slice(1); return k[0] === 'p' ? { ...l, p: i } : k[0] === 'f' ? { ...l, f: i } : l; },
  mark(m) { return this.see[0] === 'k' ? { ...m, i: +this.see.slice(1) } : m; },
  icon() { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'alk'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#alk'); s.append(u); return s; },
  num(n) { const e = el('span', 'x-tag'); e.append(this.icon(), String(n)); e.setAttribute('aria-label', n + 'アルカ'); return e; },
  tag(k) { return this.num(DECO[k]); },
};
