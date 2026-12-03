"""Склейка озвучки: 9 сцен ElevenLabs (audio/vo/s*.mp3 + тайминги слов s*.json)
→ audio/vo_raw.wav (48 кГц, моно) и timing.json (старт каждой сцены и время каждого слова в ролике).
Темп речи ускоряем на TEMPO без изменения высоты (ffmpeg atempo)."""
import json, subprocess, os
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.abspath(__file__))
TEMPO = 1.06
SR = 48000
START = 0.45                      # голос стартует почти сразу: хук
GAP = [0.85, 0.8, 0.95, 0.9, 0.75, 0.8, 0.85, 0.95]   # паузы между сценами (переезды камеры)
TAIL = 5.2                        # финальная заставка после последней фразы
IDS = ['hook', 'domer', 'market', 'pope', 'vance', 'life', 'losses', 'rules', 'finale']


def load(i):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/vo/s{i}.mp3', '-af', f'atempo={TEMPO}',
                          '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def main():
    scenes, parts, t = [], [], START
    for i in range(1, 10):
        a = load(i)
        words = [[w, round(t + s / TEMPO, 3), round(t + e / TEMPO, 3)] for w, s, e in json.load(open(f'{ROOT}/vo/s{i}.json'))]
        dur = len(a) / SR
        scenes.append({'id': IDS[i - 1], 'start': round(t, 3), 'end': round(t + dur, 3), 'words': words})
        parts.append((t, a))
        t += dur + (GAP[i - 1] if i < 9 else 0)
    total = scenes[-1]['words'][-1][2] + TAIL
    out = np.zeros(int(total * SR) + SR, dtype=np.float32)
    for t0, a in parts:
        k = int(round(t0 * SR)); out[k:k + len(a)] += a
    out = out[:int(total * SR)]
    sf.write(f'{ROOT}/vo_raw.wav', out, SR, subtype='FLOAT')
    json.dump({'total': round(total, 3), 'fps': 30, 'scenes': scenes}, open(f'{ROOT}/../timing.json', 'w'), ensure_ascii=False, indent=1)
    for s in scenes:
        print(f"{s['id']:7s} {s['start']:7.2f} → {s['end']:7.2f}")
    print(f'total {total:.2f}s = {int(total // 60)}:{total % 60:04.1f}')


if __name__ == '__main__':
    main()
