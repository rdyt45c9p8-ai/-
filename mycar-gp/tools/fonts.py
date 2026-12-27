# 使っている文字だけを抜き出して、フォントを小さくする
# 使い方: python3 tools/fonts.py <MPLUS1p_800> <MPLUS1p_900> <Overpass_800> <Overpass_900>
import sys, glob, os
from fontTools import subset
from fontTools.ttLib import TTFont

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
txt = "".join(open(f, encoding="utf8").read() for f in glob.glob(root + "/src/**/*", recursive=True) if f.endswith((".js", ".css", ".html")))
base = "".join(chr(c) for c in range(0x20, 0x7F)) + "".join(chr(c) for c in range(0x3041, 0x3097)) + "".join(chr(c) for c in range(0x30A1, 0x30FD)) + "、。「」（）・ー！？×／：％−＋◀▶←→↑↓"
os.makedirs(f"{root}/assets/fonts", exist_ok=True)
for src, out, full in ((sys.argv[1], "sign-800", True), (sys.argv[2], "sign-900", True), (sys.argv[3], "num-800", False), (sys.argv[4], "num-900", False)):
    chars = "".join(sorted(set(txt + base))) if full else "".join(chr(c) for c in range(0x20, 0x7F)) + "−"
    f = TTFont(src)
    o = subset.Options()
    o.flavor = "woff2"
    o.layout_features = ["kern", "palt", "tnum", "calt", "liga"]
    o.hinting = False
    o.name_IDs = [0, 1, 2, 13, 14]
    s = subset.Subsetter(o)
    s.populate(text=chars)
    s.subset(f)
    f.flavor = "woff2"
    p = f"{root}/assets/fonts/{out}.woff2"
    f.save(p)
    cmap = TTFont(p).getBestCmap()
    print(out, os.path.getsize(p), "bytes, missing:", "".join(c for c in chars if ord(c) not in cmap and ord(c) > 0x7F)[:80])
