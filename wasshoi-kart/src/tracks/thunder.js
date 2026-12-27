// 8. かみなり雲海ハイウェイ
export default {
  id: "thunder",
  name: "かみなり雲海ハイウェイ",
  laps: 3,
  base: { hw: 8, shoulder: 1, edge: "fall", side: "cloud", surf: "cloud", curb: false },
  pts: [
    [0, 136, 12, 24],      // 0
    [86, 54, 14, 20],      // 1
    [114, 190, 17, 22],    // 2
    [218, 104, 21, 34],    // 3
    [206, -20, 24, 60],    // 4 大ジャンプ
    [190, -140, 12, 32],   // 5
    [108, -148, 10, 22],   // 6
    [98, -224, 10, 24],    // 7
    [0, -212, 11, 34],     // 8
  ],
  sections: [{ from: 3.75, to: 4.45, gap: true }],
  ramps: [{ u: 3.68, h: 3, len: 12, glide: true }],
  pads: [{ u: 3.5, d: 0 }, { u: 1.5, d: 3 }],
};
