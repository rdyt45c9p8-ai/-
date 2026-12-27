// 4. 夜まつり大通り
export default {
  id: "festival",
  name: "夜まつり大通り",
  laps: 3,
  base: { hw: 7.6, shoulder: 3, edge: "boards", side: "stone", surf: "asphalt" },
  pts: [
    [0, 132, 1.5, 22],     // 0
    [84, 132, 1.5, 20],    // 1
    [84, 206, 1.5, 20],    // 2
    [178, 206, 1.5, 22],   // 3
    [178, 100, 1.5, 19],   // 4
    [124, 92, 1.5, 19],    // 5
    [124, 8, 5, 20],       // 6
    [204, 0, 7, 22],       // 7
    [204, -100, 7, 22],    // 8
    [92, -96, 3, 20],      // 9
    [88, -176, 1.5, 20],   // 10
    [0, -176, 1.5, 26],    // 11
  ],
  sections: [{ from: 5.4, to: 8.4, surf: "stone" }],
  branches: [
    { from: 0.5, to: 3.5, d0: 4, d1: -4, hw: 4, pts: [[128, 150, 1.5, 16]], ai: 0, base: { surf: "sand", side: "stone", shoulder: 0.6 }, needBoost: true, ease: 0.72 },
  ],
  ramps: [{ u: 8.5, h: 1.8, len: 9 }],
  pads: [{ u: 2.5, d: -3 }, { u: 8.42, d: 0 }],
};
