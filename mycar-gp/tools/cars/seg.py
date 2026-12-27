# 画像を4倍に細かくして、車だけを切り抜く。使い方: python3 seg.py 1,2,3
from common import *
import onnxruntime as ort, time
so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get("NT", "2"))
nets = {}
def net(k):
    if k not in nets: nets[k] = ort.InferenceSession(os.path.join(MODELS, f"{k}.onnx"), so, providers=["CPUExecutionProvider"])
    return nets[k]
def matte(bgr, kind="birefnet_tiny"):
    s = net(kind); inp = s.get_inputs()[0]; h, w = bgr.shape[:2]
    im = cv2.resize(bgr, (1024, 1024), interpolation=cv2.INTER_CUBIC)[:, :, ::-1].astype(np.float32) / 255
    if kind == "isnet": im = im - 0.5
    else: im = (im - np.array([.485,.456,.406], np.float32)) / np.array([.229,.224,.225], np.float32)
    o = s.run(None, {inp.name: im.transpose(2,0,1)[None].astype(np.float32)})
    o = o[0] if kind == "isnet" else o[-1]
    a = o[0,0]
    if kind != "isnet": a = 1/(1+np.exp(-a))
    else: a = (a - a.min())/(a.max()-a.min()+1e-6)
    return a.astype(np.float32)
def up4(bgr):
    s = net("realesr"); x = (bgr[:, :, ::-1].astype(np.float32)/255).transpose(2,0,1)[None]
    o = s.run(None, {"x": x})[0][0].transpose(1,2,0)[:, :, ::-1]
    return np.clip(o*255, 0, 255).astype(np.uint8)
if __name__ == "__main__":
    os.makedirs(os.path.join(WORK, "out"), exist_ok=True)
    ids = [int(a) for a in sys.argv[1].split(",")]
    kinds = sys.argv[2].split(",") if len(sys.argv) > 2 else ["birefnet_tiny"]
    for n in ids:
        im = load(n)
        for v, (x0,y0,x1,y1) in boxes(n).items():
            if v == "right" and n not in (17,): continue
            t = time.time(); c = im[y0:y1, x0:x1]; b = up4(c); t1 = time.time()
            cv2.imwrite(os.path.join(WORK, f"out/{n}_{v}.png"), b)
            for k in kinds:
                a = matte(b, k); a = cv2.resize(a, (b.shape[1], b.shape[0]), interpolation=cv2.INTER_CUBIC)
                cv2.imwrite(os.path.join(WORK, f"out/{n}_{v}_{k}.png"), np.clip(a*255, 0, 255).astype(np.uint8))
            print(n, v, b.shape, "sr %.1f seg %.1f" % (t1-t, time.time()-t1), flush=True)
