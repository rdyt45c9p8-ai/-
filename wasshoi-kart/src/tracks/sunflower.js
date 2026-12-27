// 2. ひまわりふみきり街道
export default {
  id: "sunflower",
  name: "ひまわりふみきり街道",
  laps: 3,
  base: { hw: 7.8, shoulder: 5, edge: "wood", side: "grass", surf: "farm" },
  pts: [
    [0, 122, 1.2, 30],     // 0
    [96, 130, 1.2, 24],    // 1
    [110, 206, 1.4, 19],   // 2
    [178, 210, 2, 19],     // 3
    [192, 108, 4, 26],     // 4
    [138, 54, 5.5, 20],    // 5
    [198, -12, 7, 20],     // 6
    [142, -72, 5.5, 20],   // 7
    [172, -158, 3, 24],    // 8
    [84, -184, 1.6, 30],   // 9
    [0, -166, 1.2, 30],    // 10
  ],
  sections: [{ from: 3.4, to: 7.4, surf: "dirt" }],
  branches: [
    { from: 4.15, to: 7.0, d0: 4, d1: -4, hw: 4, pts: [[178, 60, 5, 20], [160, -20, 6, 30]], needBoost: true, ease: 0.88, ai: 0.8, base: { surf: "grass", side: "grass", shoulder: 0.6 } },
  ],
  ramps: [{ u: 7.55, h: 1.9, len: 9 }],
  pads: [{ u: 7.44, d: 0 }, { u: 2.5, d: 3 }],
};
