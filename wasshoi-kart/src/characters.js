// わっしょいカートのレーサー10人（すべてオリジナル）
// 能力は1〜5。speed=最高速, accel=加速, handling=曲がりやすさ, weight=重さ, turbo=ためダッシュ
export const CHARS = [
  { id: "kohaku", name: "コハク", kind: "きつね", stats: { speed: 3, accel: 3, handling: 3, weight: 3, turbo: 3 }, col: { main: 0xe5352b, sub: 0xffffff, acc: 0xffc61a }, ui: "#ff8a2a", line: "祭りの先頭はいつもこの子。くせのない走りで、だれでも乗りやすい。", voice: 1.1, kart: "hayate" },
  { id: "mike", name: "ミケ", kind: "三毛猫", stats: { speed: 2, accel: 5, handling: 4, weight: 1, turbo: 3 }, col: { main: 0xff7ba5, sub: 0xffffff, acc: 0xffc61a }, ui: "#ff7ba5", line: "気まぐれだけど飛び出しは一番。鈴の音が聞こえたら要注意。", voice: 1.45, kart: "korori" },
  { id: "ginji", name: "ギンジ", kind: "ペンギン", stats: { speed: 3, accel: 3, handling: 5, weight: 2, turbo: 2 }, col: { main: 0x1f6fd1, sub: 0xffffff, acc: 0xffb300 }, ui: "#2f86e8", line: "魚市場の若大将。氷の上で育ったので、すべる道もへっちゃら。", voice: 1.2, kart: "hayate" },
  { id: "gorota", name: "ゴロタ", kind: "たぬき", stats: { speed: 4, accel: 2, handling: 2, weight: 4, turbo: 3 }, col: { main: 0x3f8f4f, sub: 0xf3e2b8, acc: 0xd98a3a }, ui: "#5aa84f", line: "のんびり屋に見えて、直線に入ると目つきが変わる。", voice: 0.85, kart: "raiden" },
  { id: "gen", name: "ゲン", kind: "小鬼", stats: { speed: 5, accel: 2, handling: 2, weight: 3, turbo: 3 }, col: { main: 0xffc61a, sub: 0x2a2140, acc: 0xe5352b }, ui: "#ffb300", line: "曲がるより、まっすぐ。最高速は島でいちばん。", voice: 0.95, kart: "raiden" },
  { id: "kapa", name: "カパ", kind: "かっぱ", stats: { speed: 2, accel: 3, handling: 4, weight: 2, turbo: 4 }, col: { main: 0x19b5b0, sub: 0xeaf7d8, acc: 0xffe14a }, ui: "#2fc46a", line: "お皿の水をこぼさない、なめらかなドリフトの名人。", voice: 1.05, kart: "tsubame" },
  { id: "daigo", name: "ダイゴ", kind: "くま", stats: { speed: 5, accel: 1, handling: 2, weight: 5, turbo: 2 }, col: { main: 0x6a3fb5, sub: 0xffffff, acc: 0xffc61a }, ui: "#8b5fe0", line: "ぶつかり合いなら負けない横綱。動き出すまでがちょっと遅い。", voice: 0.65, kart: "raiden" },
  { id: "bit", name: "ビット", kind: "からくり", stats: { speed: 4, accel: 3, handling: 3, weight: 4, turbo: 1 }, col: { main: 0x8c5a34, sub: 0xf1e3bf, acc: 0x3fe0e8 }, ui: "#c98a4a", line: "ねじ巻きで動く木のロボット。計算どおりの安定した走り。", voice: 0.8, kart: "hayate" },
  { id: "omochi", name: "オモチ", kind: "おもち", stats: { speed: 1, accel: 5, handling: 5, weight: 1, turbo: 3 }, col: { main: 0xffffff, sub: 0xff8a2a, acc: 0x7fc24a }, ui: "#ff9d3a", line: "頭のみかんがじまん。軽くてよく曲がる、小さなひみつ兵器。", voice: 1.6, kart: "korori" },
  { id: "hane", name: "ハネ", kind: "うさぎ", stats: { speed: 3, accel: 4, handling: 3, weight: 1, turbo: 4 }, col: { main: 0x53c7f0, sub: 0xffffff, acc: 0xff7ba5 }, ui: "#4fc3f0", line: "ジャンプが大好き。耳で風を読んで、ためダッシュをつなぐ。", voice: 1.35, kart: "tsubame" },
];
export const KARTS = [
  { id: "hayate", name: "はやて", line: "バランスのとれた基本のカート", mod: {} },
  { id: "korori", name: "ころり", line: "まん丸ボディ。出だしと曲がりが得意", mod: { accel: 1, handling: 1, speed: -1, weight: -1 } },
  { id: "raiden", name: "らいでん", line: "大きなエンジン。重くて速い", mod: { speed: 1, weight: 1, handling: -1, accel: -1 } },
  { id: "tsubame", name: "つばめ", line: "うすい翼。ためダッシュが長もち", mod: { turbo: 2, handling: 1, accel: -1, weight: -1, speed: -1 } },
];
export const STAT_NAMES = [["speed", "最高速"], ["accel", "加速"], ["handling", "曲がり"], ["weight", "重さ"], ["turbo", "ため"]];
export const charById = (id) => CHARS.find((c) => c.id === id) ?? CHARS[0];
export const kartById = (id) => KARTS.find((c) => c.id === id) ?? KARTS[0];
export function totalStats(char, kart) {
  const o = {};
  for (const [k] of STAT_NAMES) o[k] = Math.max(0.5, Math.min(6, char.stats[k] + (kart.mod[k] ?? 0)));
  return o;
}
