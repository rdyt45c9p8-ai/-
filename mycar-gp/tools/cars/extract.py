# 画像から、車1台分の「形のデータ」と「1枚にまとめた絵」を作る
#   使い方: python3 extract.py 1,2,3   結果: assets/cars/<id>.webp と <id>.json
import sys, os, json
W = os.environ.get("CARWORK", "work")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from views import *            # 切り抜き、輪郭、車輪をさがす道具
from spec import CARS as SPEC
from PIL import Image, ImageDraw, ImageFont
import scipy.sparse as sp, scipy.sparse.linalg as spl
OUT = os.environ.get("CAROUT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/cars"))
PX = 262  # 1mあたりの画素
STEP = 0.0125

def warp(img, x0, y0, sx, sy, w, h):
    # 出力(i,j) → 元の画像 (x0+i*sx, y0+j*sy)。縮めるときはぼかしてから
    k = max(abs(sx), abs(sy))
    if k > 1.2: img = cv2.GaussianBlur(img, (0, 0), 0.42 * k)
    M = np.array([[sx, 0, x0], [0, sy, y0]], np.float32)
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)

def spread(img, ok, soft=9):
    # 車の色を、輪郭の外まで広げる
    _, (iy, ix) = nd.distance_transform_edt(~ok, return_indices=True)
    f = img[iy, ix]; b = cv2.GaussianBlur(f, (0, 0), soft)
    d = nd.distance_transform_edt(~ok); a = np.clip(d / (soft * 2), 0, 1)[..., None]
    return np.where(ok[..., None], img, f * (1 - a) + b * a)

def membrane(img, mask):
    # まわりの色だけから、なめらかに埋める（ロゴや文字を消す）
    ys, xs = np.where(mask); n = len(ys)
    if n == 0: return img
    idx = -np.ones(mask.shape, int); idx[ys, xs] = np.arange(n); H, Wd = mask.shape
    A = sp.lil_matrix((n, n)); B = np.zeros((n, 3))
    for k, (y, x) in enumerate(zip(ys, xs)):
        c = 0
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < Wd:
                c += 1
                if idx[yy, xx] >= 0: A[k, idx[yy, xx]] = -1
                else: B[k] += img[yy, xx]
        A[k, k] = c
    lu = spl.splu(A.tocsc()); o = img.copy(); o[ys, xs] = np.stack([lu.solve(B[:, c]) for c in range(3)], 1)
    g = np.random.default_rng(1).normal(0, 1.2, (n, 1)); o[ys, xs] += g
    return o

def feather(w, h, e):
    a = np.minimum(np.minimum(np.arange(w) + 1, w - np.arange(w))[None, :], np.minimum(np.arange(h) + 1, h - np.arange(h))[:, None])
    return np.clip(a / e, 0, 1)[..., None]

class View:
    # X = ox + a*S, Y = oy - b*S （出力の画素で）
    def __init__(s, img, ox, oy, S): s.img, s.ox, s.oy, s.S = img, ox, oy, S
    def box(s, a0, b0, a1, b1):
        x0, x1 = sorted((s.ox + a0 * s.S, s.ox + a1 * s.S)); y0, y1 = sorted((s.oy - b0 * s.S, s.oy - b1 * s.S))
        h, w = s.img.shape[:2]
        return max(1, int(round(x0))), max(1, int(round(y0))), min(w - 1, int(round(x1))), min(h - 1, int(round(y1)))
    def erase(s, *b):
        x0, y0, x1, y1 = s.box(*b); m = np.zeros(s.img.shape[:2], bool); m[y0:y1, x0:x1] = True; s.img = membrane(s.img, m)
    def copy(s, a0, b0, a1, b1, d):
        x0, y0, x1, y1 = s.box(a0, b0, a1, b1); k = int(round(d * s.S)); w = x1 - x0; h = y1 - y0; c = x0 + w // 2
        src = np.empty((h, w, 3)); hw = c - x0
        # 左半分は左から、右半分は右から持ってくる
        src[:, :hw] = s.img[y0:y1, x0 - k:x0 - k + hw]; src[:, hw:] = s.img[y0:y1, c + k:c + k + (w - hw)]
        z = min(10, hw // 3)
        for i in range(-z, z):
            t = (i + z) / (2 * z); src[:, hw + i] = s.img[y0:y1, c - k + i] * (1 - t) + s.img[y0:y1, c + k + i] * t
        f = feather(w, h, 7); s.img[y0:y1, x0:x1] = s.img[y0:y1, x0:x1] * (1 - f) + src * f
    def flip(s, a0, b0, a1, b1):
        x0, y0, x1, y1 = s.box(a0, b0, a1, b1); X0, _, X1, _ = s.box(-a1, b0, -a0, b1); w = min(x1 - x0, X1 - X0)
        src = s.img[y0:y1, X0:X0 + w][:, ::-1]; f = feather(w, y1 - y0, 5); s.img[y0:y1, x0:x0 + w] = s.img[y0:y1, x0:x0 + w] * (1 - f) + src * f
    def badge(s, a, b, rx, ry):
        # 無地のしるし
        k = 4; X, Y = s.ox + a * s.S, s.oy - b * s.S; rx *= s.S; ry *= s.S; R = int(max(rx, ry) + 6); x0, y0 = int(X) - R, int(Y) - R
        x0 = max(0, x0); y0 = max(0, y0); c = s.img[y0:y0 + 2 * R, x0:x0 + 2 * R]; h, w = c.shape[:2]
        yy, xx = np.mgrid[0:h * k, 0:w * k] / k; q = lambda e: ((xx - (X - x0)) / (rx - e)) ** 2 + ((yy - (Y - y0)) / (ry - e)) ** 2 <= 1
        g = np.clip(((yy - (Y - y0)) / ry + 1) / 2, 0, 1)[..., None]
        ring = (225 - 120 * g) * np.ones(3); core = np.array([52, 47, 44]) * (1.35 - 0.7 * g)
        e = max(1.6, ry * 0.16); o = np.where(q(e)[..., None], core, ring); a_ = q(0).astype(np.float64)[..., None]
        D = lambda t: t.reshape(h, k, w, k, -1).mean((1, 3))
        s.img[y0:y0 + h, x0:x0 + w] = c * (1 - D(a_)) + D(o * a_)
    def poly(s, pts, col):
        k = 8; m = np.zeros(s.img.shape[:2], np.uint8)
        cv2.fillPoly(m, [np.array([[(s.ox + a * s.S) * k, (s.oy - b * s.S) * k] for a, b in pts], np.int32)], 255, cv2.LINE_AA, 3)
        a = m[..., None] / 255.0; s.img = s.img * (1 - a) + np.array(col[::-1], float) * a

def halfwidth(n, view):
    m = clean(cv2.imread(f"{W}/out/{n}_{view}_isnet.png", 0)); r = np.where(m.any(1))[0]; y0, y1 = r[0], r[-1]; H = y1 - y0
    xs = np.where(m[int(y1 - 0.35 * H):y1].any(0))[0]; xc = (xs[0] + xs[-1]) / 2
    return m, y0, y1, H, xc

def frontview(n, view, c, Hm):
    b = cv2.imread(f"{W}/out/{n}_{view}.png").astype(np.float32); m, y0, y1, H, xc = halfwidth(n, view)
    S = PX * 1.12 * Hm   # H が何画素になるか
    pm = c["_pm"]; w = int(round(2 * pm * S)); h = int(round(S * 1.0)) + 2; k = H / S
    img = warp(b, xc - pm * H, y0 - 0.5 * k, k, k, w, h); mm = warp(m.astype(np.float32) * 255, xc - pm * H, y0 - 0.5 * k, k, k, w, h) > 200
    ok = nd.binary_erosion(mm, iterations=5)
    if c.get("W") and n != 20:  # 白い車は輪郭が欠けるので、決めた幅の内がわを使う
        qs = (h - 1 - np.arange(h)) / S; hw = np.interp(qs, [a[0] for a in c["W"]], [a[1] for a in c["W"]]); X = np.abs((np.arange(w) - w / 2) / S)
        ok = X[None, :] < (hw - 0.012)[:, None]
    return View(spread(img.astype(np.float64), ok), w / 2, h - 1, S)

def silhouette(n, c, Hm):
    q = np.arange(0, 1 + 1e-9, STEP); o = []
    if c.get("W"): return np.interp(q, [a[0] for a in c["W"]], [a[1] for a in c["W"]])
    for v in ("front", "rear"):
        m, y0, y1, H, xc = halfwidth(n, v); r = []
        for a in q:
            y = min(y1, max(y0 + 1, int(round(y1 - a * H)))); xs = np.where(m[y])[0]
            if len(xs) == 0: r.append(np.nan); continue
            r.append(min(xs[-1] - xc, xc - xs[0]) / H)
        r = np.array(r); ok = ~np.isnan(r); r = np.interp(q, q[ok], r[ok]); a, b = c["mirQ"]; ia = int(a / STEP); ib = min(len(q) - 6, int(b / STEP) + 2)
        # ミラーの高さは、下は車体、上は屋根の線をのばして、せまいほうを使う
        kb = min(0, (r[ia] - r[ia - 4]) / 4); kc = min(-.0005, (r[ib + 4] - r[ib]) / 4)
        for i in range(ia + 1, ib): r[i] = min(r[ia] + kb * (i - ia), r[ib] + kc * (i - ib))
        o.append(r)
    r = np.mean(o, 0) if n != 20 else o[1]
    r = cv2.GaussianBlur(cv2.copyMakeBorder(r.reshape(1, -1).astype(np.float32), 0, 0, 6, 6, cv2.BORDER_REPLICATE), (0, 0), 1.0)[0, 6:-6]
    return r

def car(n):
    c = SPEC[n]; L = c["L"]; m, x0, x1 = side(n); ws, g = wheels(m, x0, x1); P = x1 - x0
    T = np.array(c["top"]); vt = T[:, 1].max(); rq = c.get("roofq", 1.0); Hm = vt * L / rq   # 前後の画像の高さ（看板もふくむ）
    # 横の絵
    b = cv2.imread(f"{W}/out/{n}_left.png").astype(np.float32); S = PX * L; pad = 6; w = int(S) + 2 * pad; vh = vt + 0.012 + (0.03 if n == 17 else 0); h = int(vh * S)
    k = P / S; img = warp(b, x0 - pad * k, g - (h - 1) * k, k, k, w, h).astype(np.float64)
    mm = warp(m.astype(np.float32) * 255, x0 - pad * k, g - (h - 1) * k, k, k, w, h) > 200; V = View(img, pad, h - 1, S)
    X = (np.arange(w) - pad) / S; Y = (h - 1 - np.arange(h)) / S
    top = np.interp(X, T[:, 0], T[:, 1]); inside = Y[:, None] < (top - 0.004)[None, :]
    ok = nd.binary_erosion(mm, iterations=4)
    if n in (7, 10, 22, 23): ok = nd.binary_erosion(inside & (X > .008)[None, :] & (X < .985)[None, :] & (Y > .05)[:, None], iterations=2) & (mm | (Y[:, None] > .2))
    ok &= inside
    r = c["wheel"][2]; rr = c.get("wheelR", r); arch = {}
    for i, (u, q) in enumerate(((c["wheel"][0], r), (c["wheel"][1], rr))):
        cap = c.get("cap", (9, 9))[i]; ok &= ((X[None, :] - u) ** 2 + (Y[:, None] - q) ** 2 > (q * 1.02) ** 2) | (Y[:, None] > cap)
    ok &= (Y > c["bottom"][1] + .004)[:, None] | (X < c["wheel"][0] - r)[None, :] | (X > c["wheel"][1] + rr)[None, :]
    V.img = spread(img, ok)
    if n == 20:
        d_ = np.hypot(X[None, :] - c["wheel"][1], Y[:, None] - rr); a_ = np.clip((rr * 1.1 - d_) / .012, 0, 1)[..., None] * (Y > .03)[:, None, None]; V.img = V.img * (1 - a_) + np.array([30, 28, 28.]) * a_
    V.S = S
    # ホイールの絵（前と後ろ）
    raw = cv2.imread(f"{W}/out/{n}_left.png").astype(np.float32); found = rims(cv2.imread(f"{W}/out/{n}_left.png", 0), ws, g); wheelimg = []
    for i, (u, q) in enumerate(((c["wheel"][0], r), (c["wheel"][1], rr))):
        fx, fy, fr = found[i]; cx, cy, R = x0 + u * P, g - q * P, c["wheel"][3] * P
        if i == 1 and c.get("samewheel"): wheelimg.append(wheelimg[0]); continue
        if abs(fx - cx) < .006 * P and abs(fy - cy) < .008 * P and abs(fr - R) < .09 * R and n not in (7, 17): cx, cy, R = fx, fy, fr
        z = 148; R *= 1.03; a = warp(raw, cx - R, cy - R, 2 * R / z, 2 * R / z, z, z).astype(np.float64)
        yy, xx = np.mgrid[0:z, 0:z]; d = np.hypot(xx - z / 2 + .5, yy - z / 2 + .5) / (z / 2)
        # 真ん中のしるしを消す
        cap = .15 if n not in (16, 18, 20, 23) else .1
        core = np.median(a[d < cap], 0); t = np.clip((cap + .03 - d) / .04, 0, 1)[..., None]; sh = (1.12 - .3 * (yy / z))[..., None]
        a = a * (1 - t) + np.clip(core * sh * (1 - .35 * (d / cap)[..., None] ** 6), 0, 255) * t
        wheelimg.append(a)
    c["_pm"] = 0
    sil = silhouette(n, c, Hm); c["_pm"] = float(sil[8:].max() + .03)
    F, R_ = frontview(n, "front", c, Hm), frontview(n, "rear", c, Hm); views = {"left": V, "front": F, "rear": R_}
    for v, *bx in c.get("erase", []): views[v].erase(*bx)
    for v, *bx in c.get("copy", []): views[v].copy(*bx)
    for v, *bx in c.get("flip", []): views[v].flip(*bx)
    for v, pts, col in c.get("poly", []): views[v].poly(pts, col)
    for v, *bx in c.get("badge", []): views[v].badge(*bx)
    # 塗装の色: ドアのあたりのまんなかの色。ボンネットだけ、はしの明るさを少しまぜる
    kd = c["keys"]; ux = X; bv = float(np.interp(.5, [p_[0] for p_ in c["belt"]], [p_[1] for p_ in c["belt"]]))
    def patch(u, v, du, dv):
        q_ = V.img[int(h - 1 - (v + dv) * S):int(h - 1 - (v - dv) * S), int(pad + (u - du) * S):int(pad + (u + du) * S)].reshape(-1, 3); return np.median(q_, 0)
    if "paint" in c: door = patch(c["paint"][0], c["paint"][1], .02, .004)
    else: door = np.median([patch(u_, bv * f_, .012, .006) for u_ in (.38, .45, .55, .62) for f_ in (.62, .72, .82)], 0)
    cols = np.array([np.median(V.img[max(0, int(h - 1 - (top[i] - .013) * S) - 3):int(h - 1 - (top[i] - .013) * S) + 4, i], 0) for i in range(w)])
    s_ = (ux > max(.06, T[0, 0] + .04)) & (ux < kd[0] - .03) if n != 20 else (ux > .33) & (ux < .39)
    edge = np.median(cols[s_], 0); hood = door * .5 + edge * .5; roof = tail = door * .55 + edge * .45
    base = np.where((ux < kd[1])[:, None], hood, np.where((ux < (kd[2] + kd[3]) / 2)[:, None], roof, tail)).astype(np.float32)
    base = cv2.GaussianBlur(base.reshape(1, -1, 3), (0, 0), 6)[0].astype(np.float64)
    # 上から見た絵（半分だけ。たて = 中心からの横の長さ）
    TW, TH, XM = w, 132, c["_pm"] * Hm; tp = np.repeat(base[None], TH, 0); xm = (np.arange(TH) + .5) / TH * XM
    def line(u0, x0_, u1, x1_, col, th=1.3):
        k_ = 4; o = np.zeros((TH * k_, TW), np.float32); a = (int((pad + u0 * S)), int(x0_ / XM * TH * k_)); b_ = (int(pad + u1 * S), int(x1_ / XM * TH * k_))
        big = np.zeros((TH * k_, TW * 2), np.uint8); cv2.line(big, (a[0] * 2, a[1]), (b_[0] * 2, b_[1]), 255, max(1, int(th * 2)), cv2.LINE_AA)
        a_ = cv2.resize(big.astype(np.float32) / 255, (TW, TH), interpolation=cv2.INTER_AREA)[..., None] * .8; tp[:] = tp * (1 - a_) + np.array(col) * a_
    wid = lambda v: float(np.interp(v / vt * rq, np.arange(0, 1 + 1e-9, STEP), sil)) * Hm
    if n != 20:
        hw = wid(kd and np.interp(kd[0], T[:, 0], T[:, 1])) * .9; ink = hood * .18
        line(T[0, 0] + .02, hw * .72, kd[0] - .008, hw * .93, ink); line(kd[0] - .008, 0, kd[0] - .006, hw * .95, ink * .6, 5)
        if kd[3] < .93 and c["kind"] != "pickup": hw = wid(np.interp(.93, T[:, 0], T[:, 1])) * .8; line(kd[3] + .004, hw * .9, .955, hw * .86, tail * .2)
    if "stripe" in c:
        a, b_, col = c["stripe"]; col = np.array([int(col[i:i + 2], 16) for i in (5, 3, 1)], float); s_ = (xm > a * Hm) & (xm < b_ * Hm); tp[s_] = tp[s_] * .12 + col * .88
    if "roof" in c:
        a, b_, hw = c["roof"]; s_ = (xm < hw * Hm)[:, None] & ((ux > a) & (ux < b_))[None]; tp[s_] = np.array([30, 27, 25.])
    for a, b_, hw, col in c.get("tops", []):
        s_ = (xm < hw * Hm)[:, None] & ((ux > a) & (ux < b_))[None]; tp[s_] = np.array([int(col[i:i + 2], 16) for i in (5, 3, 1)], float)
    # 1枚にまとめる
    side_ = V.img; imgs = [("side", side_)]
    if n == 17: imgs = taxi(V, S, pad, h)
    fw = F.img.shape[1]; AW = max(w, fw * 2 + 8, 148 * 2 + 200); rects = {}; y = 0; parts = []
    for k_, im in imgs: parts.append((k_, im, 0, y)); y += im.shape[0] + 4
    parts.append(("front", F.img, 0, y)); parts.append(("rear", R_.img, fw + 8, y)); y += max(F.img.shape[0], R_.img.shape[0]) + 4
    parts.append(("top", tp, 0, y)); y += TH + 4
    parts.append(("wheelF", wheelimg[0], 0, y)); parts.append(("wheelR", wheelimg[1], 152, y)); y += 148
    AH = (y + 7) // 8 * 8; AW = (AW + 7) // 8 * 8; atlas = np.zeros((AH, AW, 3)); atlas[:] = base[w // 2]
    for k_, im, X0, Y0 in parts:
        hh, ww = im.shape[:2]; atlas[Y0:Y0 + hh, X0:X0 + ww] = im; rects[k_] = [X0, Y0, ww, hh]
        if hh + Y0 < AH: atlas[Y0 + hh:min(AH, Y0 + hh + 4), X0:X0 + ww] = im[-1:]
    a = Image.fromarray(np.clip(atlas, 0, 255).astype(np.uint8)[..., ::-1]); a.save(f"{OUT}/{c['id']}.webp", quality=86, method=6)
    hexc = lambda v: "#%02x%02x%02x" % tuple(int(np.clip(q, 0, 255)) for q in v[::-1])
    keep = {k_: v for k_, v in c.items() if k_ in ("id", "name", "kind", "L", "top", "front", "rear", "keys", "wheel", "wheelR", "bottom", "belt", "mir", "nose", "tail", "tuck", "track", "cap", "noarch", "floor", "dual", "rails", "spoiler", "sign", "pushbar", "rollbar", "lamps")}
    # ガラスの上のはしを、前後の画像に合わせる
    f_ = np.linspace(0, 1, 4001); tv = np.interp(f_, T[:, 0], T[:, 1]); kd = list(kd)
    if "qf" in c: i = (f_ > kd[0]) & (f_ < .6) & (tv >= c["qf"] * Hm / L); kd[1] = round(float(min(kd[1], f_[i][0])), 4)
    if "qr" in c: i = (f_ > .45) & (f_ < kd[3]) & (tv >= c["qr"] * Hm / L); kd[2] = round(float(max(kd[2], f_[i][-1])), 4)
    keep["keys"] = kd
    keep.update(n=n, H=round(Hm, 4), roofq=rq, W=[round(float(v), 4) for v in sil], step=STEP, size=[AW, AH], rects=rects, pad=pad, S=round(S, 2), SF=round(F.S, 2), XM=round(XM, 4), hood=hexc(hood), roofc=hexc(roof), tailc=hexc(tail))
    json.dump(keep, open(f"{OUT}/{c['id']}.json", "w"), ensure_ascii=False, separators=(",", ":"))
    print(n, c["id"], AW, AH, os.path.getsize(f"{OUT}/{c['id']}.webp") // 1024, "KB", keep["hood"], keep["roofc"], keep["tailc"], flush=True)

def taxi(V, S, pad, h):
    # 横の文字は自分で書き直す。右がわは、うら返しにしても読めるようにする
    f = ImageFont.truetype(os.environ["CARFONT"], int(.052 * S)); o = []
    for k in ("side", "sideR"):
        t = Image.new("L", (int(.3 * S), int(.07 * S)), 0); d = ImageDraw.Draw(t); d.text((t.width / 2, t.height / 2), "TAXI", font=f, fill=255, anchor="mm"); a = np.array(t).astype(float) / 255
        if k == "sideR": a = a[:, ::-1]
        im = V.img.copy(); x0 = int(pad + .425 * S - a.shape[1] / 2); y0 = int(h - 1 - .14 * S - a.shape[0] / 2)
        im[y0:y0 + a.shape[0], x0:x0 + a.shape[1]] = im[y0:y0 + a.shape[0], x0:x0 + a.shape[1]] * (1 - a[..., None]) + np.array([26, 24, 22]) * a[..., None]
        o.append((k, im))
    return o

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); os.chdir(W)
    for a in sys.argv[1].split(","): car(int(a))
