# 切り抜きから、輪郭・幅・車輪を取り出す
from common import *
import json
from scipy import ndimage as nd
S4 = 4
def clean(m, k=11):
    b = (m > 128).astype(np.uint8)
    e = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    o = cv2.morphologyEx(b, cv2.MORPH_OPEN, e)
    n, lab, st, _ = cv2.connectedComponentsWithStats(o, connectivity=4)
    if n <= 1: return o
    best = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); o = (lab == best).astype(np.uint8)
    return nd.binary_fill_holes(o).astype(np.uint8)
def circle_fit(xs, ys):
    A = np.c_[xs, ys, np.ones_like(xs)]; b = -(xs**2 + ys**2)
    D, E, F = np.linalg.lstsq(A, b, rcond=None)[0]
    xc, yc = -D/2, -E/2
    return xc, yc, float(np.sqrt(max(1, xc*xc + yc*yc - F)))
def wheels(m, x0, x1):
    # 下の輪郭のふくらみから車輪の円を求める
    H = m.shape[0]; ys = np.where(m.any(0), H - 1 - np.argmax(m[::-1], axis=0), 0).astype(float)
    L = x1 - x0; g = np.percentile(ys[x0:x1], 99.5)
    out = []
    for a, b in ((x0, x0 + 0.42*L), (x0 + 0.58*L, x1)):
        a, b = int(a), int(b); seg = ys[a:b]; r = 0.075 * L; xc = a + np.argmax(cv2.blur(seg.reshape(1,-1).astype(np.float32), (41,1))[0]); yc = g - r
        for it in range(12):
            xs = np.arange(max(a, int(xc - 0.72*r)), min(b, int(xc + 0.72*r))); y = ys[xs]
            ok = y > yc + 0.55*r
            if ok.sum() < 20: break
            xs, y = xs[ok].astype(float), y[ok]
            nx, ny, nr = circle_fit(xs, y)
            nr = np.clip(nr, 0.055*L, 0.105*L)
            xc, r = 0.5*xc + 0.5*nx, 0.5*r + 0.5*nr; yc = np.percentile(y, 98) - r
        out.append((float(xc), float(yc), float(r)))
    return out, float(g)
def rims(gray, ws, g):
    # ホイールの縁の円を探して、中心と半径を正確にする
    out = []
    for xc, yc, r in ws:
        R = int(r*1.25); x0, y0 = int(xc-R), int(yc-R)
        c = gray[max(0,y0):int(yc+R), max(0,x0):int(xc+R)]
        k = 0.5; c2 = cv2.GaussianBlur(cv2.resize(c, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), (0,0), 1.6)
        gx = cv2.Sobel(c2, cv2.CV_32F, 1, 0); gy = cv2.Sobel(c2, cv2.CV_32F, 0, 1)
        best = None
        th = np.linspace(0, 2*np.pi, 90, endpoint=False); ct, st = np.cos(th), np.sin(th)
        cx0, cy0 = (xc-max(0,x0))*k, (yc-max(0,y0))*k
        for rr in np.arange(0.56*r*k, 0.86*r*k, 1.0):
            for dx in np.arange(-0.16*r*k, 0.17*r*k, 2.0):
                for dy in np.arange(-0.10*r*k, 0.22*r*k, 2.0):
                    X = cx0+dx+rr*ct; Y = cy0+dy+rr*st; xi = np.clip(X.astype(int), 0, c2.shape[1]-1); yi = np.clip(Y.astype(int), 0, c2.shape[0]-1)
                    s = -(gx[yi,xi]*ct + gy[yi,xi]*st)  # 外へ向かって暗くなる縁
                    v = np.minimum(s, 60).mean() + 0.6*np.percentile(s, 25)
                    if best is None or v > best[0]: best = (v, cx0+dx, cy0+dy, rr)
        _, a, b, rr = best
        out.append((a/k+max(0,x0), b/k+max(0,y0), rr/k))
    return out
def side(n):
    m = clean(cv2.imread(f"out/{n}_left_isnet.png", 0)); xs = np.where(m.any(0))[0]
    return m, int(xs[0]), int(xs[-1])
def sidewheels(n):
    m, x0, x1 = side(n); ws, g = wheels(m, x0, x1); ri = rims(cv2.imread(f"out/{n}_left.png", 0), ws, g)
    return m, x0, x1, g, ri
if __name__ == "__main__":
    for n in ([int(a) for a in sys.argv[1].split(",")] if len(sys.argv) > 1 else range(1, 24)):
        m, x0, x1, g, ri = sidewheels(n); L = x1-x0
        print(n, "L", L, "wheels", [(round((a-x0)/L,4), round((g-b)/L,4), round(c/L,4)) for a,b,c in ri], flush=True)
