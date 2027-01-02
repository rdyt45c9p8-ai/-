// ───────── 管理者の基地「M01」の決まり。どの機体の部品表でも、いちばん後ろに入る ─────────
// 4つの部屋に1種ずつドローンを入れると、4種がいっしょに、いつも飛ぶ。肩のボタンは12連ミサイルと総攻撃
SK.hv = { cd: 15, s: '総攻撃', t: '4つの部屋から、4種のドローンを出していつも飛ばす。肩のボタンで12発のミサイルを撃ち、10秒のあいだドローンの攻撃が2倍の速さになる', k: 'hive', dmg: 62, ai: 1 };
for (const v in MODS) MODS[v].s.push({ ...pt(SK, 'hv', '4連ドローン管制基地', 'hive'), no: 'M01' });
const isHive = (v, i) => !!(MODS[v] && podsOf(v) && MODS[v].s[i] && MODS[v].s[i].k === 'hive'), hiveAt = (v) => MODS[v].s.length - 1;
// 部屋の中身。はじめは 要塞、指揮機、母艦、攻城機
const HIVE0 = [40, 41, 44, 47], hiveQ = (kit) => (kit && kit.q) || HIVE0;
// この組み合わせで、いつも飛んでいる管理者の機
const fleetOf = (v, kit) => (isHive(v, kit.s) ? hiveQ(kit) : kit.e >= DR_ADM ? [kit.e] : []);
