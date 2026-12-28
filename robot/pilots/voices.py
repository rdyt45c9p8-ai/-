# せりふの声を作る（Qwen3-TTS、Apache-2.0。手元のCPUで動く）
#   1. ref  声の設計：1人ずつ、説明の文から見本の声を作る
#   2. say  見本と同じ声で、全部のせりふを読む
# 使い方: python voices.py ref|say <モデルの置き場所> <書き出し先> [人の番号...]
import json, os, sys, time, torch, soundfile as sf
from qwen_tts import Qwen3TTSModel
mode, models, out, *who = sys.argv[1:]; here = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(os.path.join(here, 'lines.json'))); who = who or list(D); os.makedirs(out, exist_ok=True); torch.manual_seed(int(os.environ.get('SEED', 7)))
load = lambda n: Qwen3TTSModel.from_pretrained(os.path.join(models, n), device_map='cpu', dtype=torch.bfloat16); t = time.time()
if mode == 'ref':
    m = load('1.7B-VoiceDesign'); N = int(os.environ.get('N', 1))
    for i in range(0, len(who), 5):
        W = [w for w in who[i:i + 5] for _ in range(N)]; A, sr = m.generate_voice_design(text=[D[w]['ref'] for w in W], language=['Japanese'] * len(W), instruct=[D[w]['v'] for w in W], max_new_tokens=300)
        for j, (w, a) in enumerate(zip(W, A)): sf.write(f'{out}/ref_{w}_{j % N}.wav', a, sr)
        print(W[::N], round(time.time() - t), flush=True)
else:
    m = load('1.7B-Base')
    for w in who:
        ref = f'{out}/ref_{w}.wav'; p = m.create_voice_clone_prompt(ref_audio=ref, ref_text=D[w]['ref']); L = [k for k in D[w]['l'] if not os.path.exists(f'{out}/{w}_{k}.wav')]
        for i in range(0, len(L), 14):
            B = L[i:i + 14]; A, sr = m.generate_voice_clone(text=[D[w]['l'][k][1] for k in B], language=['Japanese'] * len(B), voice_clone_prompt=p, max_new_tokens=140)
            for k, a in zip(B, A): sf.write(f'{out}/{w}_{k}.wav', a, sr)
        print(w, len(L), round(time.time() - t), flush=True)
