# 使っている文字だけを抜き出して、フォントを小さくする
# 使い方: python3 tools/fonts.py <DelaGothicOne.ttf> <MPLUSRounded1c-ExtraBold.ttf>
import sys, glob, os
from fontTools import subset
from fontTools.ttLib import TTFont

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
txt = "".join(open(f, encoding="utf8").read() for f in glob.glob(root + "/src/**/*", recursive=True) if f.endswith((".js", ".css", ".html")))
base = "".join(chr(c) for c in range(0x20, 0x7F)) + "".join(chr(c) for c in range(0x3041, 0x3097)) + "".join(chr(c) for c in range(0x30A1, 0x30FD)) + "、。「」（）・ー！？×／：％0123456789"
chars = "".join(sorted(set(txt + base)))
for src, out in ((sys.argv[1], "display.woff2"), (sys.argv[2], "body.woff2")):
    f = TTFont(src)
    o = subset.Options()
    o.flavor = "woff2"
    o.layout_features = ["kern", "palt", "vert", "vrt2", "calt", "liga"]
    o.hinting = False
    o.name_IDs = [0, 1, 2, 13, 14]
    s = subset.Subsetter(o)
    s.populate(text=chars)
    s.subset(f)
    f.flavor = "woff2"
    p = f"{root}/assets/fonts/{out}"
    f.save(p)
    cmap = TTFont(p).getBestCmap()
    miss = [c for c in chars if ord(c) not in cmap and ord(c) > 0x2FF]
    print(out, os.path.getsize(p), "bytes, missing:", "".join(miss)[:80])
