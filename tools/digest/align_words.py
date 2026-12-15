import sys, json, re, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
sys.path.insert(0, "/home/user/OpenMontage/projects/digest_2026_12_16")
D = "/tmp/claude-0/s/164325057938/scratchpad/digest/"
x, sr = sf.read(D + "voice_full.wav"); x = resample_poly(x, 1, 3).astype(np.float32)
m = WhisperModel("small.en", device="cpu", compute_type="int8")
segs, _ = m.transcribe(x, word_timestamps=True, beam_size=5, language="en")
words = [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]
json.dump(words, open(D + "work/words.json", "w"))
print(len(words), words[:5], words[-3:])
