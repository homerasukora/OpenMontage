"""Ganesha Pay News #1 — 16:9 teaser for the P2P Advent Calendar (+15 points).
Hook (Siya's voice + 3D "+15" coin) → the strongest moments of the episode (rendered by news_render_v2 without the ticker)
→ CTA: watch the full episode in the Advent Calendar, complete the task, get 15 points, link below. Music: ElevenLabs Music v2.5.
usage: teaser.py video OUT.mp4 [--range f0,f1] | preview OUTDIR t1,t2,... | audio OUT.wav | info"""
import sys, os, math, subprocess, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import news_render_v2 as nr
from PIL import Image

SP = "/tmp/claude-0/s/164325057938/scratchpad"; TZ = f"{SP}/teaser"; PTS = f"{SP}/three/out/points"
W, H, FPS = nr.W, nr.H, nr.FPS
TVO = f"{TZ}/teaser_vo.wav"; VO = nr.VO
HOOK_VO, CTA_VO = (0.0, 3.80), (3.98, 7.27)
CLIPS = [  # (voice a, voice b, episode timeline start for the picture); flashes are picture only (music)
    (0.00, 5.30, 0.00),                     # news hook: trade deal + rupee reacting
    (0, .3, 31.4), (0, .3, 56.5), (0, .3, 89.2), (0, .3, 99.6)]   # flashes: $500 BN, coins, donut, Vizag pin
HOOK = 4.0; CTA_PRE = .15; CTA_POST = 1.5
SEG = []; t = 0.0
SEG.append(dict(kind="hook", t0=0.0, t1=HOOK)); t = HOOK
for i, (a, b, T) in enumerate(CLIPS): SEG.append(dict(kind="clip", i=i, a=a, b=b, T=T, t0=t, t1=t + (b - a))); t += b - a
CTA0 = t; SEG.append(dict(kind="cta", t0=t, t1=t + CTA_PRE + (CTA_VO[1] - CTA_VO[0]) + CTA_POST)); TOTAL = SEG[-1]["t1"]; NF = int(round(TOTAL * FPS))
CUTS = [SEG[1]["t0"], SEG[2]["t0"], CTA0]                          # glint + whoosh
FLASH = [s["t0"] for s in SEG[3:-1]]                              # quick flash + tick between the short shots
GOLD, WHITE, CHAMP, ONYX = nr.GOLD, nr.WHITE, nr.CHAMP, nr.ONYX
put, text_el, pill, cached, over = nr.put, nr.text_el, nr.pill, nr.cached, nr.over
XB, SB = nr.XB, nr.SB

def coin(f, u):
    d = PTS; fs = cached(("pts",), lambda: sorted(os.listdir(d))); k = int(min(max(0, round(u * FPS)), len(fs) - 1))
    o = cv2.cvtColor(cv2.imread(f"{d}/{fs[k]}", cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA).astype(np.float32)
    a = o[..., 3:] / 255; f[:] = f * (1 - a) + o[..., :3] * a
def card_bg():
    still = cached(("still",), lambda: cv2.GaussianBlur(nr.render(24.6).astype(np.float32), (0, 0), 36))
    return (still * .16 + nr.BG * .88) * nr.VIG

def r_hook(t):
    f = card_bg(); v0 = .25
    put(f, t, "h_k", lambda: text_el([(XB, 34, "WATCH TODAY'S NEWS IN THE", GOLD, 46)]), 130, 300, v0, 1e9, anim="left")
    put(f, t, "h_t", lambda: text_el([(XB, 104, "P2P ADVENT", WHITE, 118), (XB, 104, "CALENDAR", WHITE, 118)]), 124, 356, v0 + 1.3, 1e9, anim="up", dist=40)
    put(f, t, "h_p", lambda: pill("GET +15 POINTS", 44, h=86, padx=40), 130, 620, v0 + 2.55, 1e9, anim="scale")
    coin(f, t)
    over(f, nr.BUG, 40, 34, nr.ease(t / .4))
    return f
def r_cta(t):
    u = t - CTA0; f = card_bg(); v0 = CTA_PRE - CTA_VO[0]           # word time in the VO file + v0 = time in the CTA
    put(f, u, "c_1", lambda: text_el([(XB, 86, "Watch the full episode", WHITE, 100)]), 124, 230, v0 + 4.08, 1e9, anim="up", dist=36)
    put(f, u, "c_2", lambda: text_el([(XB, 62, "in the P2P Advent Calendar", GOLD, 80)]), 128, 336, v0 + 5.76, 1e9, anim="up")
    put(f, u, "c_3", lambda: text_el([(SB, 44, "Complete the task and get", CHAMP, 60)]), 130, 470, v0 + 6.9, 1e9, anim="up")
    put(f, u, "c_4", lambda: pill("+15 POINTS", 44, h=86, padx=40), 130, 548, v0 + 7.15, 1e9, anim="scale")
    if u >= v0 + 7.45:
        el = cached("c_link", lambda: pill("LINK BELOW", 52, h=104, padx=48, arrow=True)); p = nr.eback((u - v0 - 7.45) / .4)
        bob = 8 * math.sin(max(0, u - v0 - 7.85) * 7); sc = .6 + .4 * p
        e2 = cv2.resize(el, (max(2, int(el.shape[1] * sc)), max(2, int(el.shape[0] * sc))), interpolation=cv2.INTER_LINEAR)
        over(f, e2, 130 + (el.shape[1] - e2.shape[1]) / 2, 720 + (el.shape[0] - e2.shape[0]) / 2 + bob, min(1, (u - v0 - 7.45) / .15))
    coin(f, u); over(f, nr.BUG, 40, 34)
    return f
def r_clip(s, t):
    f = nr.render(s["T"] + (t - s["t0"])).astype(np.float32)
    put(f, t, "badge", lambda: pill("WATCH FULL IN ADVENT  +15", 24, h=48, padx=22), W - 40 - cached("badge_w", lambda: pill("WATCH FULL IN ADVENT  +15", 24, h=48, padx=22).shape[1]), 38, HOOK + .3, CTA0 - .2, anim="none")
    return f
def render(t):
    s = next((x for x in SEG if x["t0"] <= t < x["t1"]), SEG[-1])
    f = r_hook(t) if s["kind"] == "hook" else r_cta(t) if s["kind"] == "cta" else r_clip(s, t)
    for c in CUTS:                                                    # flash + glint on every cut
        if abs(t - c) < .2:
            nr.glint(f, (t - c + .2) / .4, .6); f *= 1 + .45 * math.exp(-((t - c) / .05) ** 2)
    for c in FLASH:
        if abs(t - c) < .07: f *= 1 + .5 * math.exp(-((t - c) / .035) ** 2)
    return np.clip(f, 0, 255).astype(np.uint8)

def build_audio(out):
    import soundfile as sf
    SR = 48000; n = int(TOTAL * SR) + SR; vo = np.zeros(n, np.float32)
    def load(f): return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    def place(x, a, b, at):
        s_ = x[int(a * SR):int(b * SR)].copy(); m = min(len(s_), int(.008 * SR)); s_[:m] *= np.linspace(0, 1, m); s_[-m:] *= np.linspace(1, 0, m)
        A = int(at * SR); vo[A:A + len(s_)] += s_
    tv, v = load(TVO), load(VO)
    place(tv, *HOOK_VO, .25)
    for s in SEG:
        if s["kind"] == "clip" and s["i"] == 0: place(v, s["a"], s["b"], s["t0"])
    place(tv, *CTA_VO, CTA0 + CTA_PRE)
    vo /= max(1e-6, np.abs(vo).max()) / .7
    # music: stretched so its tail ends with the video, levelled, ducked under the voice
    fac = max(0.0, 37.2 - (TOTAL - .3))     # music start offset: its tail ends with the video
    mus = np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-ss", f"{fac:.3f}", "-i", f"{TZ}/music.wav", "-af", "dynaudnorm=f=400:g=21:p=.9",
                                        "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).reshape(-1, 2)
    m = np.zeros((n, 2), np.float32); L = min(n, len(mus)); m[:L] = mus[:L]
    win = int(.05 * SR); env = np.sqrt(np.convolve(vo ** 2, np.ones(win) / win, "same"))
    env = np.convolve(env, np.ones(int(.25 * SR)) / int(.25 * SR), "same"); duck = 1 - .62 * np.clip(env / .05, 0, 1)
    mix = np.stack([vo, vo], 1) * 1.0 + m * (.30 * duck)[:, None]
    sfx = {k: sf.read(f"{nr.DG}/work/sfx/{k}.wav", dtype="float32")[0] for k in ("whoosh", "hit", "tick")}
    def add(k, at, g): x = sfx[k]; A = int(max(0, at) * SR); mix[A:A + len(x)] += (x * g)[:len(mix) - A, None]
    for c in CUTS: add("whoosh", c - .3, .25)
    for c in FLASH: add("tick", c, .3)
    add("hit", .12, .3); add("hit", CTA0 + .05, .3)
    mix = mix[:int(TOTAL * SR)]; tail = int(.6 * SR); mix[-tail:] *= np.linspace(1, 0, tail)[:, None]
    pk = np.abs(mix).max(); sf.write(out, mix / max(1.0, pk / .89), SR, subtype="FLOAT"); print("peak", pk, "music from", round(fac, 2))

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "info":
        for s in SEG: print(s["kind"], round(s["t0"], 2), round(s["t1"], 2), s.get("T", ""))
        print("TOTAL", round(TOTAL, 2)); sys.exit()
    if cmd == "audio": build_audio(sys.argv[2]); sys.exit()
    nr.init_static(); nr.TFRAME[..., 3] = 0; nr.TSTRIP[..., 3] = 0      # no ticker in the teaser
    if cmd == "preview":
        od = sys.argv[2]; os.makedirs(od, exist_ok=True)
        for x in sys.argv[3].split(","): Image.fromarray(render(float(x))).save(f"{od}/p_{float(x):06.2f}.jpg", quality=88)
        sys.exit()
    out = sys.argv[2]; f0, f1 = 0, NF
    if "--range" in sys.argv: f0, f1 = [int(v) for v in sys.argv[sys.argv.index("--range") + 1].split(",")]
    enc = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                            "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-g", "60", out], stdin=subprocess.PIPE)
    for i in range(f0, f1): enc.stdin.write(render(i / FPS).tobytes())
    enc.stdin.close(); enc.wait()
