// ───────── 見た目と調整の設定：形を決め、保存や通信で届いた値を確かめる ─────────
// 色を決められる部分（文字は機体の色の名前と同じ）
const TINTS = [['a', '主な装甲'], ['s', '第2の装甲'], ['b', '差し色'], ['c', '飾り'], ['f', '関節'], ['g', '目と光'], ['w', '武器の光']];
const HUES = ['#e4e2da', '#b9b6ab', '#8f9399', '#5c6066', '#2b2d31', '#101114', '#b39a72', '#6b4a2e', '#7d1719', '#c23a2a', '#d3681f', '#d99a2b', '#e0cb3c', '#59664a', '#2f5a38', '#5aa35c', '#2f8f8c', '#7fc4c8', '#3f86cc', '#2f5272', '#1f2f5c', '#5b4a8c', '#96386f', '#dd86a4'];
const LIGHTS = ['#ffffff', '#ffd8a0', '#ffe04a', '#ffa52e', '#ff6a2a', '#ff2a1e', '#ff5a8a', '#ff5ae0', '#b06aff', '#6a6aff', '#3a9aff', '#4fe0ff', '#3affd0', '#4aff7a', '#b8ff4a', '#c8d2dc'];
const PATTERNS = ['なし', '迷彩', 'デジタル迷彩', '横じま', 'ななめじま', '左右で分ける', '下からぼかす', '六角もよう', 'いなずま', '回路', '星空', 'うろこ', '大波'];
// 仕上げ：[名前, 説明, 汚れと傷, ざらつき, 金属感, 角度で変わる色]
const FINISH = [['標準', '使いこまれた金属', 1, 0, 0, 0], ['新品', '汚れも傷もない', 0.06, -0.06, 0, 0], ['歴戦', '傷と汚れだらけ', 2.6, 0.1, 0, 0], ['つや消し', '光を返さない、軍用の塗装', 0.7, 0.42, -0.35, 0], ['みがいた金属', '鏡のように光る', 0.2, -0.34, 0.75, 0], ['玉虫色', '見る角度で色が変わる', 0.15, -0.22, 0.35, 1], ['オーロラ', '緑と紫の光が、ゆっくり流れる', 0.1, -0.2, 0.3, 2], ['溶岩', '黒くこげた装甲の割れ目が、赤く光る', 1, 0.2, -0.2, 3], ['氷晶', '厚い氷をまとい、ふちが白く光る', 0.05, -0.3, -0.1, 4], ['星屑', 'みがいた金属の中で、細かい粒がまたたく', 0.05, -0.24, 0.5, 5]];
// 調整：[左, 右, 左の効果, 右の効果]。0 がもとのまま
const TUNES = [['軽い', '重い', '足が速く、もろい', '硬く、足が遅い'], ['格闘', '射撃', '格闘が強く、射撃が弱い', '射撃が強く、格闘が弱い'], ['回復', '持久', 'エネルギーがすぐ戻る', 'エネルギーの量が多い']];
const LOOK0 = { c: {}, p: 0, pc: '', ps: 1, f: 0 }, MARK0 = { i: 0, d: '', c: '#e4e2da', k: 0, kc: '#2b2d31', n: -1, at: 0 }, TUNE0 = [0, 0, 0], SLOTS = 8;
const MARKS = ['星', 'いなずま', '牙', '翼', '王冠', '炎', '歯車', '剣', '目', 'ねこ', '狼', '雪', '月', '標的', 'ハート', 'どくろ', '矢じり', '花', '結晶', '惑星', 'ロケット', '原子', '錨', '交わる剣'], OWN = 99, BACKS = ['なし', '丸', '四角', '盾', '六角', 'ひし形'], DOT = 12;
const isHex = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/.test(s), whole = (v, a, b, d = a) => (Number.isFinite(v) ? Math.min(b, Math.max(a, Math.trunc(v))) : d);
const fixLook = (q) => { const o = { ...LOOK0, c: {} }; if (!q || typeof q !== 'object') return o; if (q.c && typeof q.c === 'object') for (const [k] of TINTS) if (isHex(q.c[k])) o.c[k] = q.c[k]; o.p = whole(q.p, 0, PATTERNS.length - 1); o.pc = isHex(q.pc) ? q.pc : ''; o.ps = whole(q.ps, 0, 2, 1); o.f = whole(q.f, 0, FINISH.length - 1); return o; };
const fixMark = (q) => { const o = { ...MARK0 }; if (!q || typeof q !== 'object') return o; o.d = typeof q.d === 'string' && /^[0-9a-f]{36}$/.test(q.d) && /[1-9a-f]/.test(q.d) ? q.d : ''; o.i = q.i === OWN && o.d ? OWN : q.i === OWN ? 0 : whole(q.i, 0, MARKS.length); if (isHex(q.c)) o.c = q.c; if (isHex(q.kc)) o.kc = q.kc; o.k = whole(q.k, 0, BACKS.length - 1); o.n = whole(q.n, -1, 99, -1); o.at = whole(q.at, 0, 2); return o; };
const fixTune = (q) => [0, 1, 2].map((i) => whole(Array.isArray(q) ? q[i] : 0, -2, 2, 0));
// 部品の数（その機体の5種＋カタログ）。w は、付けている武器の番号を並べたもの（数は機体ごとに違う）。null はもとの組み合わせ。q は、基地 M01 の4つの部屋に入れたドローン
// CATN はどの機体にも並ぶ部品の数。その後ろに、管理者の2機だけが自分の部品を足す（KITN はいちばん多い機体の数）
const CATN = { o: 21, a: 28, s: 44, b: 22, w: 28 }, KITN = { o: 26, a: 33, s: 50, b: 28, w: 33, e: 49 }, GUNMAX = 6;
const ownAt = (g, i) => i < 5 || i >= CATN[g], kitN = (v, g) => (!MODS[v] ? 5 : g === 'w' ? CATN.w + MODS[v].w.length - 5 : MODS[v][g].length);
const fixKit = (q, v) => {
  const o = {}; for (const g of 'oasbe') o[g] = q && q[g] >= 0 && q[g] < (MODS[v] && g !== 'e' ? kitN(v, g) : KITN[g]) ? q[g] | 0 : 0; const w = q && Array.isArray(q.w) && q.w.length > 0 && q.w.length <= GUNMAX && q.w.every((i) => i >= 0 && i < (MODS[v] ? kitN(v, 'w') : KITN.w)) ? q.w.map((i) => i | 0) : null; o.w = w && new Set(w).size === w.length ? w : null; o.q = q && Array.isArray(q.q) && q.q.length === 4 && q.q.every((i) => i > 0 && i < KITN.e) && new Set(q.q.map((i) => i | 0)).size === 4 ? q.q.map((i) => i | 0) : null; return o;
};
// 自分で決めた色だけを並べた文字。何も決めていなければ空
const lookTag = (l) => (l && l.c ? TINTS.map(([k]) => (l.c[k] ? k + l.c[k] : '')).join('') : '');
// オンラインで送る短い形と、その逆
const packLook = (l, m, t) => { l = l || LOOK0; m = m || MARK0; return [TINTS.map(([k]) => l.c[k] || 0), l.p, l.pc || 0, l.ps, l.f, m.i, m.i === OWN ? m.d : 0, m.c, m.k, m.kc, m.n, m.at, ...(t || TUNE0)]; };
const openLook = (a) => { if (!Array.isArray(a)) a = []; const c = {}; if (Array.isArray(a[0])) TINTS.forEach(([k], i) => { c[k] = a[0][i]; }); return { look: fixLook({ c, p: a[1], pc: a[2], ps: a[3], f: a[4] }), mark: fixMark({ i: a[5], d: a[6], c: a[7], k: a[8], kc: a[9], n: a[10], at: a[11] }), tune: fixTune(a.slice(12, 15)) }; };
