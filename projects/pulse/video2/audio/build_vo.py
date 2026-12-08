"""Склейка озвучки: 12 сцен ElevenLabs (audio/vo/s*.mp3 + тайминги слов s*.json)
→ audio/vo_raw.wav (48 кГц, моно) и timing.json (начало/конец сцены и время каждого слова в ролике).
Темп чуть ускоряем (atempo, без смены высоты)."""
import json, subprocess, os
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.abspath(__file__))
TEMPO = 1.0
SR = 48000
START = 0.5
IDS = ['hook', 'who', 'common', 'login', 'deposit', 'screener', 'analytics', 'tpsl', 'caveats', 'fit', 'choose', 'risk']
GAP = [1.0, 1.0, 1.1, 0.8, 0.8, 0.8, 0.8, 1.1, 1.0, 1.0, 1.1]
TAIL = 5.0                        # финальная заставка с логотипом


def load(i):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/vo/s{i}.mp3', '-af', f'atempo={TEMPO}',
                          '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def main():
    scenes, parts, t = [], [], START
    n = len(IDS)
    for i in range(1, n + 1):
        a = load(i)
        words = [[w, round(t + s / TEMPO, 3), round(t + e / TEMPO, 3)] for w, s, e in json.load(open(f'{ROOT}/vo/s{i}.json'))]
        dur = len(a) / SR
        scenes.append({'id': IDS[i - 1], 'start': round(t, 3), 'end': round(t + dur, 3), 'words': words})
        parts.append((t, a))
        t += dur + (GAP[i - 1] if i < n else 0)
    total = scenes[-1]['words'][-1][2] + TAIL
    out = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for t0, a in parts:
        k = int(round(t0 * SR)); out[k:k + len(a)] += a
    out = out[:int(total * SR)]
    sf.write(f'{ROOT}/vo_raw.wav', out, SR, subtype='FLOAT')
    json.dump({'total': round(total, 3), 'fps': 30, 'scenes': scenes}, open(f'{ROOT}/../timing.json', 'w'), ensure_ascii=False, indent=1)
    for s in scenes:
        print(f"{s['id']:9s} {s['start']:7.2f} → {s['end']:7.2f}")
    print(f'total {total:.2f}s = {int(total // 60)}:{total % 60:04.1f}')


if __name__ == '__main__':
    main()
