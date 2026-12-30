# 収録した声（wav）の前後の無音を切り、音量をそろえて、小さな mp3 にする
# 使い方: python encode.py <wav の置き場所> [人の番号...]   → pilots/voice/ に書き出す
import json, os, subprocess, sys, tempfile
import numpy as np, soundfile as sf
src, *who = sys.argv[1:]; here = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(os.path.join(here, 'lines.json'))); out = os.path.join(here, 'voice'); os.makedirs(out, exist_ok=True); n = size = 0
LOUD = {'p12': 0.085, 'p6': 0.115, 'p10': 0.115}
for w in who or D:
    for k in D[w]['l']:
        f = f'{src}/{w}_{k}.wav'
        if not os.path.exists(f): print('ない', w, k); continue
        x, sr = sf.read(f); x = x.astype(np.float64); h = int(sr * .01); e = np.sqrt(np.array([(x[i:i + h] ** 2).mean() for i in range(0, len(x) - h, h)])); on = np.where(e > e.max() * .02)[0]
        x = x[max(0, (on[0] - 4) * h):(on[-1] + 13) * h]; e = e[on[0]:on[-1] + 1]; loud = np.sqrt((e[e > e.max() * .1] ** 2).mean()); x = x * LOUD.get(w, .11) / loud
        p = np.abs(x); x = np.where(p > .7, np.sign(x) * (.7 + .27 * np.tanh((p - .7) / .27)), x); a = int(sr * .008); x[:a] *= np.linspace(0, 1, a); b = int(sr * .06); x[-b:] *= np.linspace(1, 0, b)
        with tempfile.NamedTemporaryFile(suffix='.wav') as t:
            sf.write(t.name, x, sr); m = f'{out}/{w}_{k}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t.name, '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', m], check=True); n += 1; size += os.path.getsize(m)
print(n, 'こ', round(size / 1024), 'KB')
