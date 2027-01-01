// ───────── 0〜14号機に、それぞれの体を割り当てる ─────────
for (const [id, body] of Object.entries({ u0: body0, u1: body1, u2: body2, u3: body3, u4: body4, u5: body5, u6: body6, u7: body7, u8: body8, u9: body9, u10: body10, u11: body11, u12: body12, u13: body13, u14: body14 })) { UNIT[id].body = body; delete UNIT[id].add; }
