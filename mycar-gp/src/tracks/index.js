// 6つのコースの線。点は [x, z, 高さ, 曲がり半径, 道幅の半分]（m）
export const TRACKS = [
  {
    id: "shiokaze", name: "しおかぜサーキット", place: "海のそばの専用サーキット", when: "晴れ、昼", laps: 3, no: 1,
    note: "広くて見通しがよい。直線のあとの最初の右カーブが勝負どころ。",
    scale: 1.2, startU: 10.62,
    base: { hw: 7, shoulder: [7, 7], edge: "rail", side: "grass" },
    pts: [[420, -180, 0, 60], [470, 60, 2, 40], [330, 120, 4, 35], [300, 250, 6, 50], [120, 300, 9, 80], [20, 180, 8, 30], [-60, 250, 6, 45], [-260, 240, 4, 70], [-330, 60, 2, 60], [-180, 0, 0, 35], [-220, -180, 0, 70]],
    sections: [
      { from: 10.25, to: 10.94, shoulder: [3.2, 3.6], edge: ["concrete", "pit"], side: "asphalt", curb: false, tag: "pit" },
      { from: 10.95, to: 0.3, shoulder: [15, 6], edge: ["tire", "rail"], side: ["gravel", "grass"] },
      { from: 0.72, to: 1.3, shoulder: [13, 6], edge: ["tire", "rail"], side: ["gravel", "grass"] },
      { from: 1.7, to: 2.25, shoulder: [6, 11], side: ["grass", "gravel"], edge: ["rail", "tire"] },
      { from: 4.7, to: 5.3, shoulder: [6, 12], side: ["grass", "gravel"], edge: ["rail", "tire"] },
      { from: 7.6, to: 8.3, shoulder: [13, 6], side: ["gravel", "grass"], edge: ["tire", "rail"] },
    ],
  },
  {
    id: "momiji", name: "もみじ峠", place: "紅葉の山道", when: "秋の朝", laps: 2, no: 2,
    note: "せまくて曲がりくねる。ヘアピンの手前でしっかり減速。",
    base: { hw: 5, shoulder: [1.8, 1.8], edge: "guard", side: "grass", bank: 1.1 },
    pts: [[210, -60, 4, 42], [235, 60, 9, 38], [30, 84, 18, 21], [26, 136, 22, 21], [240, 160, 32, 20], [238, 212, 36, 20], [70, 226, 46, 50], [-60, 300, 58, 60], [-210, 285, 66, 55], [-285, 180, 63, 50], [-205, 110, 54, 32], [-300, 60, 45, 24], [-296, 8, 40, 24], [-185, 22, 29, 26], [-170, -60, 19, 34]],
    startU: 14.6,
    sections: [
      { from: 14.35, to: 14.92, shoulder: [2, 7], side: ["grass", "asphalt"], edge: ["guard", "guard"], curb: false, tag: "stop" },
      { from: 5.9, to: 8.2, edge: ["guard", "wall"], side: ["grass", "concrete"], shoulder: [2, 0.9] },
      { from: 1.2, to: 1.9, edge: ["guard", "wall"], side: ["grass", "concrete"], shoulder: [1.8, 0.9] },
      { from: 3.15, to: 3.9, edge: ["wall", "guard"], side: ["concrete", "grass"], shoulder: [0.9, 1.8] },
    ],
  },
  {
    id: "wangan", name: "湾岸ナイトライン", place: "夜の海上高速道路", when: "夜", laps: 3, no: 3,
    note: "いちばんスピードが出る。前の車のうしろについて、直線で追いぬこう。",
    base: { hw: 8, shoulder: [1.6, 1.6], edge: "concrete", side: "asphalt", curb: false, elev: true, bank: 1.4 },
    pts: [[520, -260, 12, 150], [640, 20, 13, 180], [520, 260, 14, 130], [250, 240, 16, 160], [60, 330, 14, 150], [-220, 300, 12, 140], [-360, 120, 10, 110], [-560, 60, 10, 120], [-640, -140, 11, 110], [-420, -300, 12, 140]],
    startU: 9.42,
    sections: [
      { from: 9.05, to: 9.95, tag: "bridge" },
      { from: 3.1, to: 4.15, tag: "tunnel", edge: "concrete" },
      { from: 5.55, to: 7.4, elev: true, edge: ["glass", "concrete"], tag: "city" },
    ],
  },
  {
    id: "yukimi", name: "ゆきみ街道", place: "雪の温泉郷", when: "雪の夕方", laps: 2, no: 4,
    note: "すべる雪道。ハンドルもブレーキも、早めに、やさしく。",
    base: { hw: 6, shoulder: [1.4, 1.4], edge: "snow", side: "snow", surf: "snow", curb: false },
    pts: [[180, -150, 2, 50], [260, -40, 5, 45], [170, 60, 10, 35], [250, 170, 16, 35], [120, 250, 20, 40], [-30, 200, 22, 45], [-130, 270, 20, 45], [-270, 210, 14, 45], [-230, 80, 10, 30], [-320, -20, 6, 40], [-250, -150, 2, 50]],
    startU: 10.45,
    sections: [
      { from: 10.15, to: 10.9, tag: "onsen", hw: 6.5 },
      { from: 4.55, to: 5.4, elev: true, edge: "guard", shoulder: [0.8, 0.8], tag: "bridge" },
    ],
  },
  {
    id: "misaki", name: "みさきコースト", place: "夕日の海岸道路", when: "夕方", laps: 2, no: 5,
    note: "海とがけにはさまれた、気持ちのよい中速カーブが続く。",
    base: { hw: 6, shoulder: [2, 2.4], edge: "guard", side: "grass", bank: 1.1 },
    pts: [[380, -200, 8, 70], [470, -60, 12, 60], [400, 60, 20, 45], [480, 180, 30, 50], [380, 290, 34, 45], [220, 240, 30, 70], [60, 300, 24, 70], [-120, 260, 16, 70], [-260, 300, 10, 60], [-380, 200, 8, 55], [-330, 50, 12, 60], [-400, -90, 10, 55], [-300, -210, 6, 60]],
    startU: 12.45,
    sections: [
      { from: 12.15, to: 12.9, edge: ["guard", "guard"], shoulder: [2.4, 6], side: ["concrete", "asphalt"], curb: false, tag: "beach" },
      { from: 1.55, to: 2.1, edge: ["guard", "wall"], shoulder: [2, 0.9], side: ["grass", "concrete"] },
      { from: 5.2, to: 5.8, elev: true, edge: "guard", shoulder: [0.8, 0.8], side: "concrete", tag: "bridge" },
      { from: 9.1, to: 9.8, edge: ["guard", "wall"], shoulder: [2, 0.9], side: ["grass", "concrete"] },
    ],
  },
  {
    id: "inaho", name: "いなほロード", place: "実りの秋の田んぼ道", when: "秋の午後", laps: 2, no: 6,
    note: "長い直線と直角カーブ。止まりきれるかが、すべてを決める。",
    base: { hw: 5.6, shoulder: [2, 2], edge: "open", side: "grass", bank: 0.5 },
    pts: [[300, -220, 1, 24], [300, -40, 1, 22], [150, -40, 1, 20], [150, 110, 2, 22], [330, 140, 4, 30], [340, 280, 8, 45], [120, 300, 12, 60], [-60, 230, 8, 50], [-70, 80, 2, 22], [-260, 90, 1, 24], [-280, -70, 1, 22], [-400, -80, 1, 26], [-400, -220, 1, 26]],
    startU: 12.42,
    sections: [
      { from: 12.1, to: 0.35, shoulder: [5, 5], side: ["grass", "paddy"], edge: "bank" },
      { from: 0.35, to: 4.2, shoulder: [5, 5], side: "paddy", edge: "bank" },
      { from: 4.2, to: 7.6, edge: "guard" },
      { from: 7.6, to: 12.1, shoulder: [5, 5], side: "paddy", edge: "bank" },
      { from: 2.35, to: 2.65, elev: true, edge: "guard", shoulder: [0.8, 0.8], side: "concrete", tag: "bridge" },
    ],
  },
];
export const trackById = (id) => TRACKS.find((t) => t.id === id) ?? TRACKS[0];
