// 1. みなと朝市サーキット
export default {
  id: "harbor",
  name: "みなと朝市サーキット",
  laps: 3,
  base: { hw: 8, shoulder: 5, edge: "rail", side: "grass", surf: "asphalt" },
  // [x, z, 高さ, 半径, 道幅の半分]  スタートは最後の角と角0の間
  pts: [
    [0, 122, 1.8, 30],     // 0
    [-76, 146, 3, 24],     // 1
    [-94, 240, 9, 17],     // 2 灯台
    [-140, 230, 9.5, 17],  // 3
    [-136, 122, 5, 26],    // 4
    [-214, 88, 2, 22],     // 5
    [-210, -34, 2, 24, 7.5],   // 6 桟橋
    [-112, -54, 2, 20, 7.5],   // 7
    [-100, -148, 1.8, 24], // 8 コンテナ
    [4, -154, 1.8, 28],    // 9
  ],
  sections: [
    { from: 5.3, to: 7.25, surf: "wood", side: "wood", shoulder: 0.6, edge: ["fall", "rope"], curb: false, elev: true },
  ],
  branches: [
    { from: 7.55, to: 9.45, d0: 5, d1: 5, hw: 4.2, pts: [[-70, -96, 1.8, 20], [-28, -84, 1.8, 20]], needBoost: true, ease: 0.6, ai: 0.8, base: { surf: "sand", side: "sand", shoulder: 1 } },
  ],
  ramps: [{ u: 6.42, h: 1.9, len: 9 }],
  pads: [{ u: 1.55, d: 0 }, { u: 6.32, d: 0 }],
};
