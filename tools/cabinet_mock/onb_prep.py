"""Onboarding video prep: ASR of the voice parts and of the Wan clips, clean voice laid over each clip (place_voice.py),
and an aligned Arnold video per part (Wan clip with its glitches cut out, exactly the part length).
usage: onb_prep.py <dir> 01,02,...   (dir holds vo/pXX.wav, vo/words.json, wan/pXX.mp4)"""
import sys, os, json, subprocess, numpy as np, soundfile as sf
from scipy.signal import resample_poly
D, PARTS = sys.argv[1], sys.argv[2].split(",")
for d in ("asr", "casr", "arn"): os.makedirs(f"{D}/{d}", exist_ok=True)
words = json.load(open(f"{D}/vo/words.json"))
_m = None
def asr(path):
    global _m
    if _m is None:
        from faster_whisper import WhisperModel
        _m = WhisperModel("small.en", device="cpu", compute_type="int8")
    a, sr = sf.read(path, dtype="float32")
    if a.ndim > 1: a = a.mean(1)
    a = resample_poly(a, 16000, sr).astype(np.float32)
    segs, _ = _m.transcribe(a, word_timestamps=True, beam_size=5)
    return [dict(w=w.word.strip(), s=round(w.start, 3), e=round(w.end, 3)) for s in segs for w in s.words]
for p in PARTS:
    json.dump([dict(w=w, s=s, e=e) for w, s, e in words[str(int(p))]], open(f"{D}/asr/p{p}.json", "w"))
    cw = f"{D}/casr/p{p}.json"
    if not os.path.exists(cw):
        tmp = f"{D}/casr/p{p}.wav"
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", f"{D}/wan/p{p}.mp4", "-vn", "-ac", "1", "-ar", "48000", tmp], check=True)
        json.dump(asr(tmp), open(cw, "w"))
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "..", "ganesha_affiliate", "place_voice.py"), D, ",".join(PARTS)], check=True)
for p in PARTS:
    sg = json.load(open(f"{D}/seg/p{p}.json"))
    fc = "".join(f"[0:v]trim={a:.4f}:{b:.4f},setpts=PTS-STARTPTS[v{i}];" for i, (a, b) in enumerate(sg["segs"]))
    fc += "".join(f"[v{i}]" for i in range(len(sg["segs"]))) + f"concat=n={len(sg['segs'])}:v=1:a=0,fps=30,scale=1920:1080:flags=lanczos[o]"
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", f"{D}/wan/p{p}.mp4", "-filter_complex", fc, "-map", "[o]",
                    "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-pix_fmt", "yuv420p", f"{D}/arn/p{p}.mp4"], check=True)
    print(p, "len", round(sg["len"], 2), "segs", sg["segs"], "jumps", sg.get("jumps"))
