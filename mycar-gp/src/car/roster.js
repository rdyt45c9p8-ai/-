// 車の一覧と性能。p = [最高速, 加速, コーナー, ブレーキ]（1〜10）
//   drive: FF 前輪駆動、FR 後輪駆動、MR 中央エンジンの後輪駆動、4WD
//   eng: 音の種類、gears: 変速の段数、red: エンジンの回転の上限
// 新しい車を足すときは、assets/cars に車の画像データを入れて、ここに1行足す
export const CARS = [
  { id: "kagaribi", name: "カガリビ", kind: "スポーツカー", note: "座席のうしろにエンジン。曲がるのも止まるのも、いちばん得意。", p: [10, 9, 10, 9], kg: 1550, drive: "MR", eng: "v8", gears: 7, red: 7800 },
  { id: "akatsuki", name: "アカツキ", kind: "スポーツクーペ", note: "赤いボディに黒いライン。どのコースでも速い万能選手。", p: [8, 8, 7, 7], kg: 1700, drive: "FR", eng: "v8", gears: 6, red: 7200 },
  { id: "shikon", name: "シコン", kind: "マッスルクーペ", note: "長い直線で追いぬく力持ち。カーブは早めにブレーキ。", p: [9, 9, 6, 6], kg: 1950, drive: "FR", eng: "v8", gears: 6, red: 6800 },
  { id: "shizuku", name: "シズク", kind: "電気スポーツセダン", note: "音もなく飛び出す。立ち上がりの速さはいちばん。", p: [7, 10, 7, 7], kg: 2150, drive: "4WD", eng: "ev", gears: 1, red: 16000 },
  { id: "mameshiba", name: "マメシバ", kind: "ホットハッチ", note: "小さくて軽い。せまい道とヘアピンが大好き。", p: [6, 6, 8, 8], kg: 1400, drive: "FF", eng: "i4", gears: 6, red: 7200 },
  { id: "ruribi", name: "ルリビ", kind: "コンパクト", note: "いちばん素直に曲がる。はじめての人にもおすすめ。", p: [5, 4, 8, 7], kg: 1350, drive: "FF", eng: "i4", gears: 6, red: 6800 },
  { id: "enji", name: "エンジ", kind: "高級セダン", note: "静かで安定。長いコースでもくずれない。", p: [7, 6, 7, 7], kg: 1750, drive: "FR", eng: "v6", gears: 8, red: 6800 },
  { id: "haitaka", name: "ハイタカ", kind: "大型セダン", note: "重さを力で運ぶ。直線が長いほど強い。", p: [8, 7, 6, 7], kg: 1950, drive: "FR", eng: "v8", gears: 8, red: 6600 },
  { id: "sazanami", name: "サザナミ", kind: "セダン", note: "くせがなく、思ったとおりに走る。", p: [6, 5, 7, 7], kg: 1550, drive: "FF", eng: "i4", gears: 8, red: 6800 },
  { id: "yamiyo", name: "ヤミヨ", kind: "クラシッククーペ", note: "加速はするどい。止まるのと曲がるのは、うで次第。", p: [7, 8, 4, 4], kg: 1800, drive: "FR", eng: "v8old", gears: 4, red: 6000 },
  { id: "kawasemi", name: "カワセミ", kind: "クラシッククーペ", note: "長い鼻先でゆったり流す、水色の古い車。", p: [5, 6, 4, 4], kg: 1700, drive: "FR", eng: "v8old", gears: 4, red: 5600 },
  { id: "onibi", name: "オニビ", kind: "ホットロッド", note: "むき出しのエンジンに炎の絵。軽くて、とび出す。", p: [6, 10, 5, 4], kg: 1100, drive: "FR", eng: "v8old", gears: 4, red: 6400 },
  { id: "hiyoko", name: "ヒヨコ", kind: "タクシー", note: "町の道なら何でも知っている、黄色い働き者。", p: [5, 5, 5, 6], kg: 1850, drive: "FR", eng: "v8", gears: 4, red: 5600 },
  { id: "mokume", name: "モクメ", kind: "ワゴン", note: "木目の横顔がじまん。のんびり見えて、ねばり強い。", p: [4, 4, 4, 5], kg: 1950, drive: "FR", eng: "v8old", gears: 4, red: 5200 },
  { id: "kuroshio", name: "クロシオ", kind: "SUV", note: "紺色の力持ち。雪道でもあわてない。", p: [6, 6, 5, 6], kg: 2350, drive: "4WD", eng: "v8", gears: 8, red: 6200 },
  { id: "kokuyo", name: "コクヨウ", kind: "高級SUV", note: "大きくて重い。ぶつかり合いなら負けない。", p: [6, 6, 4, 6], kg: 2650, drive: "4WD", eng: "v8", gears: 8, red: 6000 },
  { id: "ginrei", name: "ギンレイ", kind: "SUV", note: "銀色の大きな車。どんな路面でも落ち着いて進む。", p: [5, 5, 5, 6], kg: 2500, drive: "4WD", eng: "v8", gears: 8, red: 6000 },
  { id: "iwao", name: "イワオ", kind: "ピックアップ", note: "荷台つきの力持ち。加速は見た目より速い。", p: [5, 6, 5, 5], kg: 2250, drive: "4WD", eng: "v6", gears: 8, red: 6000 },
  { id: "aotaka", name: "アオタカ", kind: "ピックアップ", note: "青いピックアップ。登り坂でもスピードが落ちにくい。", p: [5, 6, 5, 5], kg: 2250, drive: "4WD", eng: "v6", gears: 8, red: 6000 },
  { id: "miyama", name: "ミヤマ", kind: "ピックアップ", note: "緑の小がらなピックアップ。山道とデコボコが得意。", p: [4, 5, 6, 5], kg: 2050, drive: "4WD", eng: "i4", gears: 8, red: 6200 },
  { id: "shirokuma", name: "シロクマ", kind: "大型ピックアップ", note: "後ろのタイヤは4本。いちばん重くて、いちばん動じない。", p: [4, 6, 3, 4], kg: 3300, drive: "FR", eng: "diesel", gears: 6, red: 4200 },
  { id: "danran", name: "ダンラン", kind: "ミニバン", note: "家族の車も本気を出す。安定した走り。", p: [5, 5, 5, 6], kg: 2000, drive: "FF", eng: "v6", gears: 8, red: 6400 },
  { id: "hakobune", name: "ハコブネ", kind: "配送バン", note: "背が高くて風に弱い。それでも荷物は時間どおり。", p: [3, 4, 4, 5], kg: 2400, drive: "FR", eng: "v6", gears: 6, red: 5600 },
];
export const byId = (id) => CARS.find((c) => c.id === id) ?? CARS[0];

const G = 9.81;
// 表の数字から、計算に使う値を作る。車どうしの差は、どれでも勝負になる広さにおさめる
export function tune(c) {
  const [t, a, h, b] = c.p;
  return {
    vmax: (178 + 10.6 * t) / 3.6,
    pw: 6.4 + a * 1.55, // 車の重さ1kgあたりの力（m²/s³ を10で割った目安）
    push: 4.2 + a * 0.5, // 発進のときの加速の上限（m/s²）
    mu: 1.02 + 0.033 * h,
    brk: (0.96 + 0.034 * b) * G,
    kg: c.kg, drive: c.drive, gears: c.gears, red: c.red, idle: c.eng === "ev" ? 0 : c.eng === "diesel" ? 650 : 850, eng: c.eng,
    share: c.drive === "FF" ? 1 : c.drive === "4WD" ? 0.42 : 0, // 前輪にかかる駆動力の割合
    ab: c.drive === "FF" ? 0.44 : c.drive === "MR" ? 0.56 : 0.48, // 重心の位置（前の車軸からの割合）
    lateral: 1,
  };
}
export { G };
