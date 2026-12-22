"""YouTube «How to Start Working in P2P Processing in 2027» — montage.
Arnold (Wan 3.0 clips, voice Raj) full frame on 01, 02, 12, 13 and in a circle on 03, 05, 06, 09; the cabinet is shown as a
screen recording of a Chrome window on macOS: tabs, cursor, typing, clicks with sound, scrolling and Screen-Studio-like zooms.
Pages come from the redesigned mock (index.html, fictional demo trader), captured by capture.js.
usage: onb_render.py <dir> out.mp4 [--preview t1,t2,...] [--from t0 --to t1]"""
import sys, os, json, math, re, random, hashlib, subprocess, difflib, functools
import numpy as np, cv2, soundfile as sf
from PIL import Image, ImageDraw, ImageFont, ImageFilter

D = sys.argv[1]; OUT = sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
REC = f"{D}/rec"; os.makedirs(REC, exist_ok=True)
args = sys.argv[3:]
PREVIEW = [float(x) for x in args[args.index("--preview") + 1].split(",")] if "--preview" in args else None
T_FROM = float(args[args.index("--from") + 1]) if "--from" in args else None
T_TO = float(args[args.index("--to") + 1]) if "--to" in args else None
FPS, W, H, SR = 30, 1920, 1080, 48000
A = f"{HERE}/assets"
FONT = lambda w, s: ImageFont.truetype(f"{A}/Manrope-{w}.ttf", s)
Y, Y2, WHITE = (242, 193, 78), (255, 216, 107), (245, 242, 234)            # cabinet (redesigned UI) colours
ONYX, EMER, GOLD, GOLD_HI, CHAMP = (10, 11, 10), (15, 61, 46), (207, 165, 74), (226, 194, 122), (230, 214, 168)   # Ganesha Pay Noir (montage)
CORM = lambda s: ImageFont.truetype(f"{A}/Cormorant-SemiBold.ttf", s)
LOGO = "/home/user/OpenMontage/assets/ganesha_pay_wordmark_noir.png"            # original file, only scaled

# ---------------- geometry (screen space S = 1920x1080) ----------------
WX0, WY0, WW, CHR = 120, 27, 1680, 80
CX0, CY0, CW, CHh = WX0, WY0 + CHR, WW, 945
SC = CW / 1600                                   # css px -> S
TW, TX0 = 236, WX0 + 84                          # chrome tab width / first tab x

# ---------------- parts ----------------
PARTS = [("01", "full", "front"), ("02", "full", "side"), ("03", "circle", "front"), ("04", "screen", None), ("05", "circle", "front"),
         ("06", "circle", "front"), ("07", "screen", None), ("08", "screen", None), ("09", "circle", "front"), ("10", "screen", None),
         ("11", "screen", None), ("12", "full", "side"), ("13", "end", "front")]
MODE = {p: m for p, m, _ in PARTS}; ANGLE = {p: a for p, _, a in PARTS}
DISPLAY = {
 "01": "On exchange P2P, you're on your own. Fake payment screenshots, disputes, and nobody to call when something goes wrong.",
 "02": "Here, you don't start alone. You get step-by-step training and a team on Telegram 24/7. Let me show you the path.",
 "03": "Step one: create your account. Enter your email and name, set a password and accept the terms. It takes about two minutes.",
 "04": "Then connect your Telegram, so our team can reach you, and confirm your email with the code we send.",
 "05": "Now onboarding begins: 12 modules, each a short video on one part of the work, in English or Hindi.",
 "06": "You start with the basics: how the platform works, your dashboard and keeping your account secure. Under every video, you get the key rules in plain words.",
 "07": "After each video comes a short test, 3 or 4 questions. Pass it, and the next module unlocks. No skipping ahead.",
 "08": "After module 12 comes a final test. Pass it, and your trader dashboard opens.",
 "09": "There, a checklist shows what's left. First, your working deposit: minimum 2,000 USDT, in TRC20 or BEP20. It's your working balance, and it sets how much volume you can take.",
 "10": "Then you verify your bank accounts, connect the SMS Forwarder and go online. That's when PayIn and PayOut requests start coming in.",
 "11": "Requests, your commission for every completed operation, and reports are all in one dashboard.",
 "12": "So by your first shift, you know the rules, the dashboard, and who to message if a payment looks wrong.",
 "13": "Link in the description. Sign up and start your first module today."}
LEAD, TAIL = 0.12, 0.30
MINLEN = {"04": 8.6, "08": 7.4, "07": 8.9, "10": 8.9}
ASRW = json.load(open(f"{D}/vo/words.json"))
dur = lambda f: float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))
NUM = {"one": "1", "two": "2", "three": "3", "four": "4", "seven": "7", "twelve": "12"}
norm = lambda w: NUM.get(re.sub(r"[^a-z0-9]", "", w.lower()), re.sub(r"[^a-z0-9]", "", w.lower()))
def align(disp, aw):
    """display tokens -> (s, e) using ASR word times; unmatched tokens are interpolated."""
    toks = disp.split(); a = [norm(x["w"]) for x in aw]; b = [norm(x) for x in toks]
    tm = [None] * len(toks)
    for bl in difflib.SequenceMatcher(None, b, a, autojunk=False).get_matching_blocks():
        for k in range(bl.size): tm[bl.a + k] = (aw[bl.b + k]["s"], aw[bl.b + k]["e"])
    i = 0
    while i < len(toks):
        if tm[i] is None:
            j = i
            while j < len(toks) and tm[j] is None: j += 1
            t0 = tm[i - 1][1] if i > 0 else (aw[0]["s"] if aw else 0)
            t1 = tm[j][0] if j < len(toks) else (aw[-1]["e"] if aw else t0 + .5)
            n = j - i; step = max(t1 - t0, .05) / n
            for k in range(n): tm[i + k] = (t0 + k * step, t0 + (k + 1) * step)
            i = j
        else: i += 1
    return [dict(w=t, s=s, e=e) for t, (s, e) in zip(toks, tm)]
PLEN, PW, PT0 = {}, {}, {}
HAVE = lambda p: os.path.exists(f"{D}/seg/p{p}.json") and os.path.exists(f"{D}/arn/p{p}.mp4")
MISSING = {p for p, m, _ in PARTS if m != "screen" and not HAVE(p)}
if MISSING: print("no Arnold clip yet for", sorted(MISSING), "- grey placeholder")
t = 0.0
for p, m, _ in PARTS:
    if m == "screen" or p in MISSING:
        vl = dur(f"{D}/vo/p{p}.wav"); aw = [dict(w=w, s=s + LEAD, e=e + LEAD) for w, s, e in ASRW[str(int(p))]]
        L = max(LEAD + vl + TAIL, MINLEN.get(p, 0))
    else:
        sg = json.load(open(f"{D}/seg/p{p}.json")); L = sg["len"]; aw = json.load(open(f"{D}/asr_w/p{p}.json"))
    PW[p] = align(DISPLAY[p], aw); PLEN[p] = L; PT0[p] = t; t += L
END_T = t; ENDCARD = 2.6; TOTAL = END_T + ENDCARD
def W_(p, word, k=0):
    hits = [x for x in PW[p] if norm(x["w"]) == norm(word)]
    if len(hits) <= k: raise KeyError(f"{p}: '{word}' not in {[x['w'] for x in PW[p]]}")
    return hits[k]["s"]

# ---------------- action DSL (screen recording) ----------------
STATES, PAGES, CHROME, MOVES, CLICKS, SCROLLS, CAMS, SFX, CURVIS = {}, [], [], [], [], [], [], [], []
def sid(s, **st):
    key = s + json.dumps(st, sort_keys=True); i = "s" + hashlib.md5(key.encode()).hexdigest()[:10]
    STATES[i] = dict(id=i, s=s, st=st); return i
TABSETS = {"A": [("gp", "Sign up · Ganesha Pay"), ("mail", "Inbox")],
           "B": [("gp", "Sign up · Ganesha Pay"), ("tg", "Telegram"), ("mail", "Inbox")],
           "C": [("gp", "Onboarding · Ganesha Pay"), ("tg", "Telegram"), ("mail", "Inbox")],
           "D": [("gp", "Dashboard · Ganesha Pay"), ("tg", "Telegram"), ("mail", "Inbox")]}
class Act:
    def __init__(s, p): s.p, s.T, s.t = p, PT0[p], 0.0
    def w(s, word, k=0, off=0.0): return W_(s.p, word, k) + off
    def at(s, x): s.t = max(s.t, x); return s
    def wait(s, d): s.t += d; return s
    def show(s, i, xf=0.0): PAGES.append((s.T + s.t, i, xf)); return s
    def tabs(s, key, act): CHROME.append((s.T + s.t, (key, act))); return s
    def mv(s, target, d=0.42, shape="arrow"): MOVES.append((s.T + s.t, s.T + s.t + d, target, shape)); s.t += d; return s
    def click(s, pressed=None, then=None, xf=0.0, snd="click"):
        CLICKS.append(s.T + s.t); SFX.append((s.T + s.t, snd))
        if pressed: PAGES.append((s.T + s.t, pressed, 0.0))
        if then: PAGES.append((s.T + s.t + (0.12 if pressed else 0.0), then, xf))
        s.t += 0.16; return s
    def typ(s, screen, base, field, text, cps=16.0, dots=False):
        rnd = random.Random(hash((s.p, field, text)) & 0xffff); tt = s.t
        for i in range(1, len(text) + 1):
            tt += (1 / cps) * rnd.uniform(.7, 1.3)
            st = dict(base); st[field] = (i if dots else text[:i])
            PAGES.append((s.T + tt, sid(screen, **st), 0.0)); SFX.append((s.T + tt, "key"))
        s.t = tt + .08; return s
    def cam(s, z, target, d=0.7, t=None):
        t0 = s.T + (s.t if t is None else t); CAMS.append((t0, t0 + d, z, target)); return s
    def scroll(s, y, d=0.9): SCROLLS.append((s.T + s.t, s.T + s.t + d, y)); return s
    def cursor(s, on): CURVIS.append((s.T + s.t, on)); return s
K = lambda key, dx=0, dy=0: ("k", key, dx, dy)
LESSON = f"{D}/lesson/lesson.mp4"; HAS_LESSON = os.path.exists(LESSON); LESSON_OFF = float(os.environ.get("LESSON_OFF", "6"))
VID = {"vid": True} if HAS_LESSON else {}
TAB = lambda i: ("tab", i)
XY = lambda x, y: ("xy", x, y)

def script():
    U = dict(email="vikram.demo@example.com", name="Vikram Nair", tg="gp_demo_trader")
    # 03 — sign-up (Arnold in the circle)
    a = Act("03"); su = dict(email="", name="", pw=0, pw2=0, chk=False, focus=None)
    a.tabs("A", 0).show(sid("signup", **su)); a.cursor(True)
    MOVES.append((a.T, a.T + .01, XY(1350, 860), "arrow"))
    a.at(max(.5, a.w("Enter", off=-.5))).cam(1.55, K("email", 160, 60), d=.8).mv(K("email", -40), .5, "ibeam")
    su["focus"] = "email"; a.click(then=sid("signup", **su)).typ("signup", su, "email", U["email"], cps=24); su["email"] = U["email"]
    su["focus"] = "name"; a.mv(K("name", -30), .3, "ibeam").click(then=sid("signup", **su)).typ("signup", su, "name", U["name"], cps=20); su["name"] = U["name"]
    a.at(a.w("password", off=-.3)).cam(1.55, K("pw", 160, 40), d=.6)
    su["focus"] = "pw"; a.mv(K("pw", -40), .3, "ibeam").click(then=sid("signup", **su)).typ("signup", su, "pw", "x" * 10, cps=26, dots=True); su["pw"] = 10
    su["focus"] = "pw2"; a.mv(K("pw2", -40), .3, "ibeam").click(then=sid("signup", **su)).typ("signup", su, "pw2", "x" * 10, cps=26, dots=True); su["pw2"] = 10
    su["focus"] = None; su["chk"] = True
    a.at(a.w("terms", off=-.45)).mv(K("chk", -300), .4, "hand").click(then=sid("signup", **su))
    a.cam(1.25, K("pw", 160, 10), d=.6).at(a.w("two", off=-.2)).mv(K("cont"), .45, "hand")
    a.click(pressed=sid("signup", **su, down="cont"), then=sid("telegram", focus="tg", tg="", conn=False), xf=.15)
    # 04 — Telegram bot, email code (screen only)
    a = Act("04"); tgs = dict(focus="tg", tg="", conn=False)
    a.cam(1.45, K("tg", 150, 50), d=.5).at(.15).typ("telegram", tgs, "tg", U["tg"], cps=26); tgs["tg"] = U["tg"]; tgs["focus"] = None
    a.mv(K("openBot"), .35, "hand").click(pressed=sid("telegram", **tgs, down="bot"))
    a.wait(.05).tabs("B", 1).show(sid("tgweb", chat=0), .12).cam(1.0, XY(960, 540), d=.45)
    a.wait(.25).mv(K("start"), .4, "hand").click(then=sid("tgweb", chat=1), xf=.1)
    a.wait(.2).cam(1.35, K("confirm", 0, -120), d=.5).mv(K("confirm"), .4, "hand").click(pressed=sid("tgweb", chat=1, down="confirm"), then=sid("tgweb", chat=2))
    a.at(a.w("email", off=-.75)).cam(1.0, XY(960, 540), d=.45).mv(TAB(0), .4, "hand").click().tabs("B", 0)
    tgs["conn"] = True; a.show(sid("telegram", **tgs), .1).cam(1.45, K("cont", 0, -110), d=.45)
    a.mv(K("cont"), .4, "hand").click(pressed=sid("telegram", **tgs, down="cont"), then=sid("code", code=""), xf=.12)
    a.cam(1.0, XY(960, 540), d=.4).wait(.15).mv(TAB(2), .4, "hand").click().tabs("B", 2).show(sid("mail", open=False, full=True), .1)
    a.mv(K("row0"), .38, "hand").click(then=sid("mail", open=True, full=True), xf=.1).cam(1.6, K("code", 40, 30), d=.5).wait(.55)
    a.cam(1.0, XY(960, 540), d=.4).mv(TAB(0), .4, "hand").click().tabs("B", 0).show(sid("code", code=""), .08)
    a.cam(1.5, K("digits", 0, 40), d=.45).mv(K("digits", 0, 70), .35, "ibeam").typ("code", {"code": ""}, "code", "482913", cps=11)
    a.mv(K("create"), .35, "hand").click(pressed=sid("code", code="482913", down="create"))
    # 05 — onboarding: 12 modules, EN / Hindi (circle)
    a = Act("05"); ob = dict(cur=3, lang="en")
    a.tabs("C", 0).show(sid("onboarding", **ob), .15).cam(1.0, XY(960, 540), d=.5)
    a.at(a.w("12", off=-.25)).cam(1.28, K("m2", 0, 60), d=.8)
    for n in (1, 2, 3, 4):
        a.mv(K(f"m{n}", 30, 10), .28, "hand").show(sid("onboarding", **ob, hov=n)).wait(.12)
    a.at(a.w("short", off=-.3)).show(sid("onboarding", **ob)).scroll(160, 1.1).mv(K("m10", 40, 10), .6, "arrow").cam(1.2, K("m10", -260, -40), d=1.1).wait(.6)
    a.at(a.w("English", off=-.55)).cam(1.5, K("langEn", 70, -10), d=.6).mv(K("langHi"), .45, "hand")
    a.at(a.w("Hindi", off=-.05)).click(then=sid("onboarding", **dict(ob, lang="hi")))
    a.wait(.45).mv(K("langEn"), .3, "hand").click(then=sid("onboarding", **ob))
    # 06 — basics, module page, key rules (circle)
    a = Act("06")
    a.scroll(0, .7).cam(1.3, K("m2", 0, 40), d=.7)
    for word, n in (("platform", 1), ("dashboard", 2), ("secure", 3)):
        a.at(a.w(word, off=-.35)).mv(K(f"m{n}", 20, 20), .32, "hand").show(sid("onboarding", **ob, hov=n))
    a.wait(.2).cam(1.0, XY(960, 540), d=.5).mv(K("cont"), .45, "hand").click(pressed=sid("onboarding", **ob, down="cont"), then=sid("module", play=False), xf=.15)
    a.wait(.2).mv(K("play"), .45, "hand").click(then=sid("module", play=True, prog=31, time="1:54", **VID))
    a.at(a.w("rules", off=-1.2)).cam(1.55, K("rule1", 40, 30), d=.8)
    secs = 0
    for i in range(4):
        a.at(a.w("rules", off=-.6 + i * .45)).mv(K(f"rule{i}", 90, 0), .3, "arrow")
        secs += 1; a.show(sid("module", play=True, prog=31 + secs, time=f"1:{54 + secs}", hr=i, **VID))
    # 07 — module test, next module unlocks (screen)
    a = Act("07")
    a.cam(1.0, XY(960, 540), d=.5).mv(K("startTest"), .5, "hand").click(pressed=sid("module", play=True, prog=36, time="1:59", down="start", **VID), then=sid("test", sel=-1), xf=.15)
    a.at(a.w("3", off=-.2)).cam(1.35, K("opt3", -200, -60), d=.6)
    for i in (0, 1, 3):
        a.mv(K(f"opt{i}", -60), .32, "hand").show(sid("test", sel=-1, ho=i)).wait(.1)
    a.click(then=sid("test", sel=3)).wait(.15).mv(K("next"), .4, "hand").click(pressed=sid("test", sel=3, down="next"))
    ob4 = dict(cur=4, lang="en")
    a.at(a.w("next", off=-.35)).show(sid("onboarding", **ob4, toast="Module 3 passed. Module 4 unlocked"), .15).cam(1.25, K("m4", 160, -10), d=.7)
    a.mv(K("m4", 30, 20), .45, "hand").show(sid("onboarding", **ob4, toast="Module 3 passed. Module 4 unlocked", hov=4))
    a.at(a.w("skipping", off=-.45)).mv(K("m7", 10, 10), .5, "no").cam(1.25, K("m6", 0, 0), d=.6).show(sid("onboarding", **ob4))
    a.wait(.35).click(snd="nope").wait(.2)
    # 08 — final test, dashboard opens (screen)
    a = Act("08"); ob13 = dict(cur=13, lang="en")
    a.show(sid("onboarding", **ob13), .3).cam(1.0, XY(960, 540), d=.4).scroll(160, .8).wait(.3).mv(K("finalBtn", 0, -40), .5, "arrow")
    a.at(max(a.t, 1.0)).cam(1.3, K("finalBtn", -500, -60), d=.6).mv(K("finalBtn"), .4, "hand")
    a.click(pressed=sid("onboarding", **ob13, down="final"), then=sid("final", sel=-1), xf=.15)
    a.cam(1.25, K("fopt1", -200, -40), d=.5).mv(K("fopt1", -80), .45, "hand").click(then=sid("final", sel=1)).wait(.1)
    a.mv(K("fnext"), .4, "hand").click(pressed=sid("final", sel=1, down="next"), then=sid("final", passed=True), xf=.15)
    a.at(a.w("dashboard", off=-.55)).cam(1.0, XY(960, 540), d=.4).mv(K("goDash"), .4, "hand")
    a.click(pressed=sid("final", passed=True, down="dash"), then=sid("home", done=1, modal=False), xf=.15).tabs("D", 0)
    # 09 — checklist, deposit (circle)
    a = Act("09"); hm = dict(modal=False, done=1)
    a.at(a.w("checklist", off=-.3)).cam(1.6, K("ck2", 60, 0), d=.8)
    for i in range(3): a.mv(K(f"ck{i}", 30), .3, "arrow").wait(.12)
    a.at(a.w("deposit", off=-.7)).cam(1.35, K("heroBtn", -330, 60), d=.6).mv(K("heroBtn"), .4, "hand")
    dp = dict(done=1, modal=True, amount="", fa=False, net=None)
    a.click(pressed=sid("home", **hm, down="hero"), then=sid("home", **dp), xf=.12).cam(1.45, K("amt", 0, 90), d=.5)
    dp["fa"] = True; a.wait(.1).mv(K("amt", -150), .35, "ibeam").click(then=sid("home", **dp)).typ("home", dp, "amount", "2000", cps=7); dp["amount"] = "2000"; dp["fa"] = False
    a.at(a.w("TRC20", off=-.4)).mv(K("trc"), .35, "hand"); dp["net"] = "trc"; a.click(then=sid("home", **dp))
    a.at(a.w("BEP20", off=-.25)).mv(K("bep"), .3, "hand")
    a.at(a.w("balance", off=-.3)).mv(K("proceed"), .4, "hand")
    a.at(a.w("volume", off=-.2)).click(pressed=sid("home", **dp, down="proceed"), then=sid("home", done=2, modal=False, toast="Deposit received: 2,000 USDT"), xf=.12)
    a.cam(1.0, XY(960, 540), d=.6)
    # 10 — verify accounts, Forwarder, go online (screen)
    a = Act("10")
    a.cam(1.15, XY(905, 440), d=.6).mv(K("heroBtn"), .45, "hand").click(then=sid("home", done=3, modal=False), xf=.1)
    a.at(a.w("verify", off=-.1)).click(then=sid("home", done=4, modal=False), xf=.1)
    a.at(a.w("Forwarder", off=-.2)).click(then=sid("home", done=5, modal=False), xf=.1)
    a.at(a.w("online", off=-.2)).click(then=sid("online"), xf=.15).cam(1.0, XY(960, 540), d=.5)
    a.wait(.4).cam(1.55, K("tab4", -80, 40), d=.6)
    a.at(a.w("PayIn", off=-.15)).mv(K("tab3"), .35, "hand").show(sid("online", tabHov=3))
    a.at(a.w("PayOut", off=-.15)).mv(K("tab4"), .3, "hand").show(sid("online", tabHov=4))
    # 11 — everything in one dashboard (screen)
    a = Act("11")
    a.show(sid("online")).cam(1.35, K("it1", -360, 60), d=.6).mv(K("requests", -200, -150), .45, "arrow")
    a.at(a.w("commission", off=-.3)).mv(K("it1", -60), .4, "arrow")
    a.at(a.w("reports", off=-.35)).cam(1.5, K("tab5", -120, 60), d=.5).mv(K("tab5"), .4, "hand").show(sid("online", tabHov=5))
    a.at(a.w("dashboard", off=-.6)).cam(1.0, XY(960, 540), d=.9).show(sid("online")).mv(XY(1250, 700), .6, "arrow")

# ---------------- capture ----------------
script()
json.dump(list(STATES.values()), open(f"{REC}/states.json", "w"))
subprocess.run(["node", f"{HERE}/capture.js", f"{REC}/states.json", REC], check=True, env=dict(os.environ, NODE_PATH=subprocess.check_output(["npm", "root", "-g"]).decode().strip()))
BOX = json.load(open(f"{REC}/boxes.json"))
for L in (PAGES, CHROME, MOVES, SCROLLS, CAMS, SFX, CURVIS, CLICKS): L.sort(key=lambda x: x[0] if isinstance(x, tuple) else x)

def page_at(t):
    cur, prev, a = PAGES[0][1], None, 1.0
    for t0, i, xf in PAGES:
        if t0 > t: break
        prev, cur = (cur, i)
        a = 1.0 if xf <= 0 else min(1.0, (t - t0) / xf)
    return cur, prev, a
def chrome_at(t):
    c = ("A", 0)
    for t0, k in CHROME:
        if t0 > t: break
        c = k
    return c
ease = lambda u: u * u * (3 - 2 * u)
ease2 = lambda u: 1 - (1 - u) ** 3
def scroll_at(t):
    y = 0.0
    for t0, t1, y1 in SCROLLS:
        if t < t0: break
        u = 1.0 if t >= t1 else ease((t - t0) / max(t1 - t0, 1e-3)); y = y + (y1 - y) * u
    return y
def css2S(x, y, scroll): return CX0 + x * SC, CY0 + (y - scroll) * SC
def resolve(target, t):
    if target[0] == "xy": return target[1], target[2]
    if target[0] == "tab": return TX0 + target[1] * TW + TW / 2, WY0 + 25
    _, key, dx, dy = target; i, _, _ = page_at(t)
    b = BOX[i]["k"].get(key)
    if b is None:                                   # element missing in this state: look in the latest state that has it
        for t0, j, _ in reversed(PAGES):
            if t0 <= t and key in BOX[j]["k"]: b = BOX[j]["k"][key]; break
    if b is None: print("WARN no box", key, round(t, 2)); return 960.0, 540.0
    x, y = b[0] + b[2] / 2 + dx, b[1] + b[3] / 2 + dy
    return css2S(x, y, min(scroll_at(t), BOX[i]["h"] - 900))
@functools.lru_cache(None)
def cam_keys():
    out, z, cx, cy = [], 1.0, 960.0, 540.0
    for t0, t1, z1, tg in CAMS:
        x1, y1 = resolve(tg, t1)
        out.append((t0, t1, (z, cx, cy), (z1, x1, y1))); z, cx, cy = z1, x1, y1
    return out
def cam_at(t):
    z, cx, cy = 1.0, 960.0, 540.0
    for t0, t1, a0, a1 in cam_keys():
        if t < t0: break
        u = 1.0 if t >= t1 else ease((t - t0) / (t1 - t0))
        z = a0[0] + (a1[0] - a0[0]) * u; cx = a0[1] + (a1[1] - a0[1]) * u; cy = a0[2] + (a1[2] - a0[2]) * u
    cx = min(max(cx, 960 / z), 1920 - 960 / z); cy = min(max(cy, 540 / z), 1080 - 540 / z)
    return z, cx, cy
@functools.lru_cache(None)
def move_keys():
    out, pos, shape = [], (1350.0, 860.0), "arrow"
    for t0, t1, tg, sh in MOVES:
        p1 = resolve(tg, t1); out.append((t0, t1, pos, p1, shape, sh)); pos, shape = p1, sh
    return out
def cursor_at(t):
    pos, shape = (1350.0, 860.0), "arrow"
    for t0, t1, p0, p1, s0, s1 in move_keys():
        if t < t0: break
        if t >= t1: pos, shape = p1, s1; continue
        u = ease((t - t0) / (t1 - t0)); dx, dy = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(dx, dy) + 1e-6
        arc = math.sin(math.pi * u) * min(40, L * .08)
        pos = (p0[0] + dx * u - dy / L * arc, p0[1] + dy * u + dx / L * arc)
        shape = s0 if (t - t0) < .06 else ("arrow" if s1 != "no" else "no") if u < .85 else s1
        return pos, shape
    return pos, shape
def cursor_visible(t):
    v = False
    for t0, on in CURVIS:
        if t0 > t: break
        v = on
    return v

# ---------------- images ----------------
def rgba(im): return np.asarray(im.convert("RGBA"), np.float32)
def over(img, L, x, y, a=1.0):
    """alpha-composite float RGBA layer L onto float RGB img at (x, y)."""
    h, w = L.shape[:2]; x0, y0 = max(0, x), max(0, y); x1, y1 = min(img.shape[1], x + w), min(img.shape[0], y + h)
    if x1 <= x0 or y1 <= y0 or a <= 0: return
    l = L[y0 - y:y1 - y, x0 - x:x1 - x]; al = l[..., 3:4] / 255 * a
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - al) + l[..., :3] * al
def rr(d, box, r, **kw): d.rounded_rectangle(box, r, **kw)

def favicon(d, kind, x, y, s):
    if kind == "gp": rr(d, (x, y, x + s, y + s), s * .22, fill=Y)
    elif kind == "tg":
        d.ellipse((x, y, x + s, y + s), fill=(42, 163, 222)); c = s / 2
        d.polygon([(x + s * .22, y + c), (x + s * .78, y + s * .28), (x + s * .62, y + s * .76), (x + s * .48, y + s * .58)], fill=(255, 255, 255))
    else:
        rr(d, (x, y + s * .15, x + s, y + s * .85), s * .12, fill=(232, 234, 237)); d.line([(x, y + s * .18), (x + s / 2, y + s * .55), (x + s, y + s * .18)], fill=(95, 99, 104), width=max(2, int(s * .1)))
@functools.lru_cache(None)
def base_img(key):
    """desktop + window + Chrome toolbar for a tab set, at 2x (3840x2160)."""
    tabs_key, active = key; tabs = TABSETS[tabs_key]; Z = 2
    yy, xx = np.mgrid[0:H * Z:4, 0:W * Z:4].astype(np.float32)
    r_ = np.sqrt(((xx - W * Z * .55) / (W * Z * .62)) ** 2 + ((yy - H * Z * .45) / (H * Z * .8)) ** 2); gl = np.clip(1 - r_, 0, 1) ** 1.8
    on = np.array(ONYX, np.float32); bg = on + gl[..., None] * (np.array(EMER, np.float32) * 1.5 - on)
    bg = cv2.resize(bg, (W * Z, H * Z), interpolation=cv2.INTER_CUBIC)
    im = Image.fromarray(bg.clip(0, 255).astype(np.uint8)).convert("RGBA")
    ln = Image.new("L", im.size, 0); dl = ImageDraw.Draw(ln)
    for i in range(9): dl.line([(0, (160 + i * 100) * Z), (W * Z, (160 + i * 100) * Z)], fill=12, width=2)
    im = Image.composite(Image.new("RGBA", im.size, GOLD + (255,)), im, ln)
    sh = Image.new("L", im.size, 0); rr(ImageDraw.Draw(sh), (WX0 * Z, (WY0 + 26) * Z, (WX0 + WW) * Z, (CY0 + CHh + 26) * Z), 24, fill=200)
    sh = sh.filter(ImageFilter.GaussianBlur(70)); im = Image.composite(Image.new("RGBA", im.size, (0, 0, 0, 255)), im, sh)
    d = ImageDraw.Draw(im); X0, Y0 = WX0 * Z, WY0 * Z
    rr(d, (X0 - 2, Y0 - 2, (WX0 + WW) * Z + 2, (CY0 + CHh) * Z + 2), 22, fill=(70, 70, 74))
    rr(d, (X0, Y0, (WX0 + WW) * Z, (CY0 + CHh) * Z), 20, fill=(31, 32, 35))
    d.rectangle((X0, (WY0 + 42) * Z, (WX0 + WW) * Z, (WY0 + CHR) * Z), fill=(53, 54, 58))
    for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
        cx, cy = (WX0 + 22 + i * 20) * Z, (WY0 + 22) * Z; d.ellipse((cx - 13, cy - 13, cx + 13, cy + 13), fill=c)
    f = FONT("SemiBold", 26)
    for i, (kind, title) in enumerate(tabs):
        tx = (TX0 + i * TW) * Z; ty = (WY0 + 8) * Z
        if i == active:
            rr(d, (tx, ty, tx + TW * Z, (WY0 + 46) * Z), 18, fill=(53, 54, 58))
        elif i != active - 1 and i < len(tabs) - 1:
            d.line([((TX0 + (i + 1) * TW) * Z, ty + 16), ((TX0 + (i + 1) * TW) * Z, ty + 52)], fill=(80, 82, 86), width=2)
        favicon(d, kind, tx + 24, ty + 20, 30)
        d.text((tx + 68, ty + 16), title, font=f, fill=(232, 234, 237) if i == active else (154, 160, 166))
        d.text((tx + TW * Z - 44, ty + 12), "×", font=FONT("SemiBold", 30), fill=(154, 160, 166))
    d.text(((TX0 + len(tabs) * TW + 14) * Z, (WY0 + 11) * Z), "+", font=FONT("SemiBold", 40), fill=(154, 160, 166))
    ty = (WY0 + 61) * Z; ic = (200, 203, 207)
    for k, x in enumerate((20, 50, 80)):
        cx = (WX0 + x) * Z
        if k == 0: d.line([(cx + 12, ty), (cx - 12, ty)], fill=ic, width=4); d.line([(cx - 12, ty), (cx - 2, ty - 10)], fill=ic, width=4); d.line([(cx - 12, ty), (cx - 2, ty + 10)], fill=ic, width=4)
        if k == 1: c2 = (110, 112, 116); d.line([(cx - 12, ty), (cx + 12, ty)], fill=c2, width=4); d.line([(cx + 12, ty), (cx + 2, ty - 10)], fill=c2, width=4); d.line([(cx + 12, ty), (cx + 2, ty + 10)], fill=c2, width=4)
        if k == 2: d.arc((cx - 13, ty - 13, cx + 13, ty + 13), 40, 340, fill=ic, width=4); d.polygon([(cx + 14, ty - 16), (cx + 14, ty - 2), (cx + 2, ty - 6)], fill=ic)
    ox0, ox1 = (WX0 + 108) * Z, (WX0 + WW - 120) * Z
    rr(d, (ox0, (WY0 + 48) * Z, ox1, (WY0 + 74) * Z), 26, fill=(32, 33, 36))
    lx = ox0 + 30; d.rounded_rectangle((lx, ty - 4, lx + 18, ty + 12), 3, fill=ic); d.arc((lx + 2, ty - 16, lx + 16, ty + 4), 180, 360, fill=ic, width=3)
    blur = Image.new("RGBA", im.size, (0, 0, 0, 0)); bd = ImageDraw.Draw(blur)       # the address is blurred, as in a real recording
    for x0, w in ((lx + 40, 150), (lx + 200, 120), (lx + 330, 180)): rr(bd, (x0, ty - 9, x0 + w, ty + 9), 9, fill=(170, 174, 180, 255))
    im = Image.alpha_composite(im, blur.filter(ImageFilter.GaussianBlur(9))); d = ImageDraw.Draw(im)
    d.text((ox1 - 50, ty - 18), "☆", font=FONT("SemiBold", 32), fill=ic)
    pcx = (WX0 + WW - 70) * Z; d.ellipse((pcx - 15, ty - 15, pcx + 15, ty + 15), fill=(95, 99, 104))
    for k in range(3): d.ellipse(((WX0 + WW - 30) * Z - 3, ty - 12 + k * 12 - 3, (WX0 + WW - 30) * Z + 3, ty - 12 + k * 12 + 3), fill=ic)
    big = np.asarray(im.convert("RGB"), np.uint8)
    return big, cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA)
@functools.lru_cache(maxsize=24)
def page_img(i):
    im = cv2.cvtColor(cv2.imread(f"{REC}/{i}.png"), cv2.COLOR_BGR2RGB)
    return im, cv2.resize(im, (CW, int(round(im.shape[0] * CW / im.shape[1]))), interpolation=cv2.INTER_AREA)
def warp(src_pair, s2x, ox, oy, z, cx, cy):
    """src pixel (u, v) -> S: (ox + u*s, oy + v*s) -> out: z*(S - c) + centre. Picks the 1x or 2x source by the final scale."""
    big, small = src_pair; use_small = z * s2x * (big.shape[1] / small.shape[1]) < 1.12
    src, s = (small, s2x * big.shape[1] / small.shape[1]) if use_small else (big, s2x)
    M = np.float32([[z * s, 0, z * (ox - cx) + W / 2], [0, z * s, z * (oy - cy) + H / 2]])
    if abs(z * s - 1) < 1e-4 and abs(M[0, 2] - round(M[0, 2])) < 1e-3 and abs(M[1, 2] - round(M[1, 2])) < 1e-3:
        out = np.zeros((H, W, 3), np.uint8); x, y = int(round(M[0, 2])), int(round(M[1, 2]))
        sx0, sy0 = max(0, -x), max(0, -y); dx0, dy0 = max(0, x), max(0, y); w = min(W - dx0, src.shape[1] - sx0); h = min(H - dy0, src.shape[0] - sy0)
        if w > 0 and h > 0: out[dy0:dy0 + h, dx0:dx0 + w] = src[sy0:sy0 + h, sx0:sx0 + w]
        return out
    return cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
CUR = {k: np.asarray(Image.open(f"{REC}/cursor_{k}.png").convert("RGBA"), np.float32) for k in ("arrow", "hand", "ibeam", "no")}
HOT = {"arrow": (3, 2, 44), "hand": (14.5, 2.5, 44), "ibeam": (8, 18, 36), "no": (3, 2, 44)}
def draw_cursor(img, x, y, shape, z, press):
    spr = CUR[shape]; hx, hy, _ = HOT[shape]; f = (30 / 44) * (0.8 + 0.2 * z) * (0.86 if press else 1.0)
    h = max(6, int(spr.shape[0] * f / 3)); w = max(4, int(spr.shape[1] * f / 3))
    L = cv2.resize(spr, (w, h), interpolation=cv2.INTER_AREA)
    sh = L.copy(); sh[..., :3] = 0; sh[..., 3] *= .35; sh = cv2.GaussianBlur(sh, (0, 0), 2.5)
    over(img, sh, int(x - hx * f + 2), int(y - hy * f + 3)); over(img, L, int(x - hx * f), int(y - hy * f))

def screen_frame(t):
    z, cx, cy = cam_at(t); img = warp(base_img(chrome_at(t)), .5, 0, 0, z, cx, cy).astype(np.float32)
    i, prev, a = page_at(t); sc = scroll_at(t)
    def pg(j):
        pair = page_img(j); big = pair[0]; sj = min(sc, BOX[j]["h"] - 900)
        return warp(pair, CW / big.shape[1], CX0, CY0 - sj * SC, z, cx, cy).astype(np.float32)
    P = pg(i)
    if a < 1 and prev: P = pg(prev) * (1 - a) + P * a
    x0 = int(max(0, math.floor(z * (CX0 - cx) + W / 2))); x1 = int(min(W, math.ceil(z * (CX0 + CW - cx) + W / 2)))
    y0 = int(max(0, math.floor(z * (CY0 - cy) + H / 2))); y1 = int(min(H, math.ceil(z * (CY0 + CHh - cy) + H / 2)))
    img[y0:y1, x0:x1] = P[y0:y1, x0:x1]
    st_ = STATES[i]
    if HAS_LESSON and st_["s"] == "module" and st_["st"].get("play"):           # the lesson plays muted inside the player
        bx, by, bw, bh = BOX[i]["k"]["player"]; vh_ = bh - 44; vw = min(bw, vh_ * 16 / 9); vh = vw * 9 / 16
        X0, Y0 = CX0 + (bx + (bw - vw) / 2) * SC, CY0 + (by + (vh_ - vh) / 2) * SC
        ox0, oy0 = z * (X0 - cx) + W / 2, z * (Y0 - cy) + H / 2; ow, oh = int(z * vw * SC), int(z * vh * SC)
        fr = lesson_frame(t)
        if fr is not None and ow > 8 and oh > 8:
            L = cv2.resize(fr, (ow, oh), interpolation=cv2.INTER_AREA).astype(np.float32); xa, ya = int(ox0), int(oy0)
            xs0, ys0 = max(xa, x0), max(ya, y0); xs1, ys1 = min(xa + ow, x1), min(ya + oh, y1)
            if xs1 > xs0 and ys1 > ys0: img[ys0:ys1, xs0:xs1] = img[ys0:ys1, xs0:xs1] * (1 - a) + L[ys0 - ya:ys1 - ya, xs0 - xa:xs1 - xa] * a if (a < 1 and prev and STATES[prev]["s"] != "module") else L[ys0 - ya:ys1 - ya, xs0 - xa:xs1 - xa]
    for tc in CLICKS:                                                     # click ripple
        u = (t - tc) / .38
        if 0 <= u < 1:
            (px, py), _ = cursor_at(tc); ox, oy = z * (px - cx) + W / 2, z * (py - cy) + H / 2; r = int((8 + 26 * ease2(u)) * z)
            x_0, y_0 = int(ox - r - 4), int(oy - r - 4); roi = img[max(0, y_0):y_0 + 2 * r + 8, max(0, x_0):x_0 + 2 * r + 8]
            if roi.size:
                tmp = roi.copy(); cv2.circle(tmp, (int(ox) - max(0, x_0), int(oy) - max(0, y_0)), r, GOLD_HI, max(2, int(3 * z)), cv2.LINE_AA)
                roi[:] = roi * (1 - (1 - u) * .8) + tmp * ((1 - u) * .8)
    if cursor_visible(t):
        (px, py), shape = cursor_at(t); press = any(0 <= t - tc < .1 for tc in CLICKS)
        draw_cursor(img, z * (px - cx) + W / 2, z * (py - cy) + H / 2, shape, z, press)
    return img

# ---------------- Arnold ----------------
class Reader:
    def __init__(self, src):
        self.p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        self.i, self.last = -1, np.zeros((H, W, 3), np.uint8)
    def get(self, fi):
        while self.i < fi:
            b = self.p.stdout.read(W * H * 3)
            if len(b) == W * H * 3: self.last = np.frombuffer(b, np.uint8).reshape(H, W, 3)
            self.i += 1
        return self.last
READERS = {}
_LR = {}
def lesson_frame(t):
    if "t0" not in _LR:
        _LR["t0"] = next(t0 for t0, i, _ in PAGES if STATES[i]["s"] == "module" and STATES[i]["st"].get("play"))
        _LR["p"] = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{LESSON_OFF:.2f}", "-i", LESSON, "-vf", "fps=30,scale=1280:720", "-an", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        _LR["i"], _LR["last"] = -1, None
    k = int((t - _LR["t0"]) * FPS)
    while _LR["i"] < k:
        b = _LR["p"].stdout.read(1280 * 720 * 3)
        if len(b) == 1280 * 720 * 3: _LR["last"] = np.frombuffer(b, np.uint8).reshape(720, 1280, 3)
        _LR["i"] += 1
    return _LR["last"]
def arnold(p, tp):
    if p in MISSING: return np.full((H, W, 3), 40, np.uint8)
    if p not in READERS:
        for q in list(READERS):
            if q != p: READERS.pop(q).p.kill()
        READERS[p] = Reader(f"{D}/arn/p{p}.mp4")
    return READERS[p].get(int(round(tp * FPS)))
CD, CCX, CCY = 300, 1738, 868
_yy, _xx = np.mgrid[0:CD + 80, 0:CD + 80].astype(np.float32); _r = np.hypot(_xx - (CD + 80) / 2, _yy - (CD + 80) / 2)
CMASK = np.clip(CD / 2 - _r + .5, 0, 1)[..., None]
RING = np.zeros((CD + 80, CD + 80, 4), np.float32); RING[..., :3] = GOLD
RING[..., 3] = np.clip(1.2 - np.abs(_r - (CD / 2 + 2)) / 1.9, 0, 1) * 255
SHADOW = np.zeros((CD + 80, CD + 80, 4), np.float32); SHADOW[..., 3] = cv2.GaussianBlur(CMASK[..., 0] * 255, (0, 0), 16) * .75
RING[..., 3] = np.clip(RING[..., 3], 0, 255)
def draw_circle(img, frame, a, s):
    if a <= 0: return
    hx, hy, side = 970, 330, 600
    crop = cv2.resize(np.ascontiguousarray(frame[hy - side // 2:hy + side // 2, hx - side // 2:hx + side // 2]), (CD, CD), interpolation=cv2.INTER_AREA).astype(np.float32)
    FACE = np.zeros((CD + 80, CD + 80, 4), np.float32); FACE[40:40 + CD, 40:40 + CD, :3] = crop; FACE[..., 3] = CMASK[..., 0] * 255
    for L, dy in ((SHADOW, 10), (FACE, 0), (RING, 0)):
        if s != 1: n = max(4, int((CD + 80) * s)); L = cv2.resize(L, (n, n), interpolation=cv2.INTER_LINEAR)
        n = L.shape[0]; over(img, L, int(CCX - n / 2), int(CCY - n / 2) + dy, a)

# ---------------- overlays ----------------
@functools.lru_cache(None)
def chip(text, kind):
    f = FONT("Bold", 34); tw = int(f.getlength(text)); w, h = tw + 120, 76
    im = Image.new("RGBA", (w + 40, h + 40), (0, 0, 0, 0)); sh = Image.new("L", im.size, 0); rr(ImageDraw.Draw(sh), (20, 26, 20 + w, 26 + h), 16, fill=170)
    im.putalpha(sh.filter(ImageFilter.GaussianBlur(10))); d = ImageDraw.Draw(im)
    rr(d, (20, 20, 20 + w, 20 + h), 16, fill=(10, 10, 10, 225), outline=Y + (255,), width=2)
    rr(d, (34, 34, 34 + 48, 34 + 48), 10, fill=Y + (255,) if kind == "ok" else (40, 34, 20, 255), outline=Y + (255,), width=2)
    if kind == "ok": d.line([(46, 58), (55, 67), (71, 47)], fill=(0, 0, 0, 255), width=5)
    else: d.line([(48, 46), (68, 68)], fill=Y + (255,), width=5); d.line([(68, 46), (48, 68)], fill=Y + (255,), width=5)
    d.text((100, 20 + (h - 46) / 2), text, font=f, fill=WHITE + (255,))
    return rgba(im)
@functools.lru_cache(None)
def tag(text):
    f = FONT("ExtraBold", 22); w = int(f.getlength(text)) + 40
    im = Image.new("RGBA", (w + 10, 50), (0, 0, 0, 0)); d = ImageDraw.Draw(im); rr(d, (0, 4, w, 44), 8, fill=Y + (255,))
    d.text((20, 10), text, font=f, fill=(0, 0, 0, 255)); return rgba(im)
CHIPS = {"01": dict(x=70, y0=330, tag=("EXCHANGE P2P", "exchange"), items=[("Fake payment screenshots", "Fake", "x"), ("Disputes", "disputes,", "x"), ("Nobody to call", "nobody", "x")]),
         "02": dict(x=70, y0=380, tag=("GANESHA PAY", "Here,"), items=[("Step-by-step training", "training", "ok"), ("Team on Telegram 24/7", "Telegram", "ok")]),
         "12": dict(x=70, y0=330, tag=("BY YOUR FIRST SHIFT", "So"), items=[("The rules", "rules,", "ok"), ("The dashboard", "dashboard,", "ok"), ("Who to message", "message", "ok")])}
def wt(p, word):
    for x in PW[p]:
        if x["w"] == word: return x["s"]
    return W_(p, word)
def draw_chips(img, p, tp):
    c = CHIPS.get(p)
    if not c: return
    L = PLEN[p]; fade = min(1, (L - tp) / .3)
    tg, tw_ = c["tag"]; t0 = wt(p, tw_) - .1
    if tp >= t0:
        u = min(1, (tp - t0) / .25); over(img, tag(tg), c["x"] + 22, int(c["y0"] - 64 + 12 * (1 - ease2(u))), u * fade)
    for k, (text, word, kind) in enumerate(c["items"]):
        t0 = wt(p, word) - .12
        if tp < t0: continue
        u = min(1, (tp - t0) / .28); Lr = chip(text, kind)
        over(img, Lr, int(c["x"] - 30 * (1 - ease2(u))), c["y0"] + k * 96, u * fade)
@functools.lru_cache(None)
def lower_third():
    """Noir card: «Arnold» in Cormorant gold, role in Manrope champagne."""
    w, h = 480, 150; im = Image.new("RGBA", (w * 2, h * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    rr(d, (0, 0, w * 2 - 1, h * 2 - 1), 52, fill=ONYX + (228,), outline=GOLD + (240,), width=4)
    d.text((w, int(h * 2 * .38)), "Arnold", font=CORM(128), fill=GOLD + (255,), anchor="mm", features=["lnum"])
    d.text((w, int(h * 2 * .74)), "Manager · Ganesha Pay", font=FONT("SemiBold", 60), fill=CHAMP + (255,), anchor="mm")
    return rgba(im.resize((w, h), Image.LANCZOS))
_gy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
GRAD = np.clip((_gy - .62) / .38, 0, 1) ** 1.5 * .5                          # darker bottom on Arnold shots, for the subtitles
_yy2, _xx2 = np.mgrid[0:H, 0:W].astype(np.float32)
_gl = np.clip(1 - np.sqrt(((_xx2 - W * .55) / (W * .62)) ** 2 + ((_yy2 - H * .45) / (H * .8)) ** 2), 0, 1) ** 1.8
FS_BG = np.array(ONYX, np.float32) + _gl[..., None] * (np.array(EMER, np.float32) * 1.5 - np.array(ONYX, np.float32))
_ln = Image.new("L", (W, H), 0); _dl = ImageDraw.Draw(_ln)
for _i in range(9): _dl.line([(0, 160 + _i * 100), (W, 160 + _i * 100)], fill=10)
FS_BG = FS_BG + np.asarray(_ln, np.float32)[..., None] / 255 * np.array(GOLD, np.float32) * .5
OVD = f"{D}/ovl"                                                               # three.js overlays (transparent PNG, 30 fps)
def overlay3d(img, key, tp, a=1.0):
    f = f"{OVD}/{key}/f_{int(tp * FPS):04d}.png"
    if os.path.exists(f): over(img, rgba(Image.open(f)), 0, 0, a)
CUE3D = {"01": [.25, 1.69], "02": [0.0, 2.5, 6.88]}

# ---------------- Ganesha Pay Noir UI for the video graphics (separate from the cabinet look) ----------------
NS = 2
def nfont(name, size, weight="Bold"):
    if name == "Cormorant": return ImageFont.truetype(f"{A}/Cormorant-SemiBold.ttf", size * NS)
    return ImageFont.truetype(f"{A}/Manrope-{ {'Medium': 'SemiBold'}.get(weight, weight) }.ttf", size * NS)
ndown = lambda im: im.resize((im.width // NS, im.height // NS), Image.LANCZOS)
def nicon(kind, px, col=GOLD):
    im = Image.new("RGBA", (px * NS, px * NS), (0, 0, 0, 0)); d = ImageDraw.Draw(im); p = px * NS; lw = max(3, p // 11)
    if kind == "ok":
        d.ellipse([lw, lw, p - lw, p - lw], outline=col, width=lw); d.line([(p * .3, p * .52), (p * .45, p * .67), (p * .72, p * .36)], fill=col, width=lw, joint="curve")
    elif kind == "x":
        d.ellipse([lw, lw, p - lw, p - lw], outline=col, width=lw); d.line([(p * .34, p * .34), (p * .66, p * .66)], fill=col, width=lw); d.line([(p * .66, p * .34), (p * .34, p * .66)], fill=col, width=lw)
    elif kind == "down":
        d.line([(p * .5, p * .18), (p * .5, p * .8)], fill=col, width=lw); d.line([(p * .27, p * .56), (p * .5, p * .8), (p * .73, p * .56)], fill=col, width=lw, joint="curve")
    elif kind == "plane":
        d.polygon([(p * .12, p * .48), (p * .88, p * .18), (p * .66, p * .86), (p * .46, p * .62)], outline=col, width=lw); d.line([(p * .46, p * .62), (p * .88, p * .18)], fill=col, width=lw)
    elif kind == "cap":
        d.polygon([(p * .08, p * .40), (p * .5, p * .2), (p * .92, p * .40), (p * .5, p * .6)], outline=col, width=lw)
        d.line([(p * .26, p * .5), (p * .26, p * .72)], fill=col, width=lw); d.line([(p * .74, p * .5), (p * .74, p * .72)], fill=col, width=lw); d.arc([p * .26, p * .56, p * .74, p * .86], 0, 180, fill=col, width=lw)
    elif kind == "people":
        for cx in (.32, .68):
            d.ellipse([p * (cx - .12), p * .16, p * (cx + .12), p * .40], outline=col, width=lw); d.arc([p * (cx - .22), p * .48, p * (cx + .22), p * 1.05], 180, 360, fill=col, width=lw)
    elif kind == "chat":
        d.rounded_rectangle([p * .1, p * .16, p * .9, p * .7], radius=p * .14, outline=col, width=lw); d.polygon([(p * .28, p * .7), (p * .26, p * .9), (p * .46, p * .7)], fill=col)
    return ndown(im)
@functools.lru_cache(None)
def npill(text, ic=None, fill=EMER + (215,), border=GOLD, fg=CHAMP, size=31, h=76, padx=28, weight="SemiBold"):
    fs = nfont("Manrope", size, weight); tw = int(fs.getlength(text) / NS); icw = int(h * .68) if ic else 0; w = tw + 2 * padx + icw
    im = Image.new("RGBA", (w * NS, h * NS), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * NS - 1, h * NS - 1], radius=h * NS // 2, fill=fill, outline=border + (240,), width=2 * NS)
    if ic: q = int(h * .53); im.alpha_composite(nicon(ic, q, fg if fill[:3] == GOLD else GOLD).resize((q * NS, q * NS)), (padx * NS, (h - q) // 2 * NS))
    d.text(((padx + icw) * NS, (h // 2) * NS), text, font=fs, fill=fg, anchor="lm")
    return rgba(ndown(im))
@functools.lru_cache(None)
def nglass(w, h, r=30, fill=ONYX + (205,), border=GOLD + (200,)):
    im = Image.new("RGBA", (w * NS, h * NS), (0, 0, 0, 0)); ImageDraw.Draw(im).rounded_rectangle([0, 0, w * NS - 1, h * NS - 1], radius=r * NS, fill=fill, outline=border, width=2 * NS)
    return rgba(ndown(im))
@functools.lru_cache(None)
def ntxt(s_, size=32, wt="Bold", col=CHAMP):
    f = nfont("Manrope", size, wt); w = int(f.getlength(s_)) + 8 * NS; im = Image.new("RGBA", (w, int(size * 1.5) * NS), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((0, int(size * .75) * NS), s_, font=f, fill=col + (255,), anchor="lm"); return rgba(ndown(im))
@functools.lru_cache(None)
def nicon_l(kind, px): return rgba(nicon(kind, px))
@functools.lru_cache(None)
def npanel_bg(title, n_rows, width, title_icon):
    pad, row_h, gap, th = 34, 88, 14, 76; hgt = pad + th + 10 + n_rows * (row_h + gap) + pad - gap
    im = Image.new("RGBA", (width * NS, hgt * NS), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, width * NS - 1, hgt * NS - 1], radius=28 * NS, fill=ONYX + (214,), outline=GOLD + (230,), width=2 * NS); x = pad
    if title_icon: im.alpha_composite(nicon(title_icon, 54).resize((54 * NS, 54 * NS)), (pad * NS, (pad + 8) * NS)); x += 70
    d.text((x * NS, (pad + 4) * NS), title, font=nfont("Cormorant", 54), fill=CHAMP); return rgba(ndown(im)), pad + th + 10
@functools.lru_cache(None)
def npanel_row(ic, text, width):
    pad, row_h = 34, 88; im = Image.new("RGBA", ((width - 2 * pad) * NS, row_h * NS), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, (width - 2 * pad) * NS - 1, row_h * NS - 1], radius=18 * NS, fill=EMER + (150,), outline=GOLD + (90,), width=NS)
    im.alpha_composite(nicon(ic, 46).resize((46 * NS, 46 * NS)), (20 * NS, 21 * NS)); d.text((84 * NS, 44 * NS), text, font=nfont("Manrope", 37, "SemiBold"), fill=CHAMP, anchor="lm")
    return rgba(ndown(im))
@functools.lru_cache(None)
def ncard(kicker, title, w, h, ic):
    im = Image.new("RGBA", (w * NS, h * NS), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * NS - 1, h * NS - 1], radius=26 * NS, fill=EMER + (235,), outline=GOLD + (240,), width=2 * NS)
    d.text((w * NS // 2, int(h * NS * .30)), kicker, font=nfont("Manrope", 30, "Bold"), fill=GOLD, anchor="mm")
    d.text((w * NS // 2, int(h * NS * .64)), title, font=nfont("Manrope", 52, "Bold"), fill=CHAMP, anchor="mm")
    if ic: im.alpha_composite(nicon(ic, 64).resize((64 * NS, 64 * NS)), (44 * NS, 63 * NS))
    return rgba(ndown(im))
@functools.lru_cache(None)
def nperson(px, col=GOLD):
    im = Image.new("RGBA", (px * NS, px * NS), (0, 0, 0, 0)); d = ImageDraw.Draw(im); q = px * NS
    d.ellipse([q * .31, q * .06, q * .69, q * .44], fill=col); d.chord([q * .12, q * .52, q * .88, q * 1.28], 180, 360, fill=col); return rgba(ndown(im))
life = lambda t, a, b, di=.5, do=.35: ease(min(1, max(0, (t - a) / di))) * (1 - ease(min(1, max(0, (t - b) / do))))
_wm = Image.open(LOGO).convert("RGBA"); _wm = _wm.resize((250, round(_wm.height * 250 / _wm.width)), Image.LANCZOS); NLOGO = rgba(_wm)
_pl = Image.new("RGBA", ((250 + 48) * NS, (_wm.height + 36) * NS), (0, 0, 0, 0)); ImageDraw.Draw(_pl).rounded_rectangle([0, 0, _pl.width - 1, _pl.height - 1], radius=20 * NS, fill=ONYX + (205,))
NLOGO_PLATE = rgba(ndown(_pl))
_lb = Image.open(LOGO).convert("RGBA"); END_LOGO = rgba(_lb.resize((440, round(_lb.height * 440 / _lb.width)), Image.LANCZOS))
def draw_logo(img, fullscreen):
    if not fullscreen: over(img, NLOGO_PLATE, 40, 36)
    over(img, NLOGO, 64, 54)
def wt(p, word):
    for x in PW[p]:
        if x["w"] == word: return x["s"]
    return W_(p, word)
def graphics(img, p, tp):
    """video graphics beside Arnold (Noir: onyx glass, gold, emerald pills)."""
    L = PLEN[p]
    if p == "01":
        a = life(tp, wt(p, "Fake") - .35, L - .3)
        if a > 0:
            over(img, nglass(640, 400), 1200, 150, a)
            over(img, nicon_l("chat", 46), 1232, 182, a); over(img, ntxt("On exchange P2P", 32), 1290, 181, a)
            for k, (m, w_) in enumerate(zip(["Fake payment screenshots", "Disputes", "Nobody to call"], ["Fake", "disputes,", "nobody"])):
                q = ease(min(1, max(0, (tp - wt(p, w_) + .1) / .45))); b = npill(m, size=31, h=86, padx=28)
                over(img, nicon_l("x", 40), 1232, 271 + k * 104, a * q); over(img, b, 1286 + int(30 * (1 - q)), 248 + k * 104, a * q)
    elif p == "02":
        for k, (m, ic, w_) in enumerate([("You don't start alone", "people", "Here,"), ("Step-by-step training", "cap", "training"), ("Team on Telegram 24/7", "plane", "Telegram")]):
            q = life(tp, wt(p, w_) + .05, L - .3, .45); over(img, npill(m, ic), int(70 - 30 * (1 - q)), 690 + k * 90, q)
    elif p == "12":
        a = life(tp, .1, L - .3, .5, .4)
        if a > 0:
            bg, top = npanel_bg("By your first shift", 3, 600, "ok"); dx = int(-36 * (1 - ease(min(1, tp / .55))))
            over(img, bg, 60 + dx, 160, a)
            for k, (m, w_) in enumerate([("The rules", "rules,"), ("The dashboard", "dashboard,"), ("Who to message", "message")]):
                q = ease(min(1, max(0, (tp - wt(p, w_) + .1) / .5))); over(img, npanel_row("ok", m, 600), 60 + dx + 34 + int(40 * (1 - q)), 160 + top + k * 102, a * q)
CD2 = 400
_y2, _x2 = np.mgrid[0:CD2, 0:CD2].astype(np.float32); CMASK2 = np.clip(CD2 / 2 - np.hypot(_x2 - CD2 / 2 + .5, _y2 - CD2 / 2 + .5) + .5, 0, 1)[..., None]
_rg = Image.new("RGBA", ((CD2 + 16) * NS, (CD2 + 16) * NS), (0, 0, 0, 0)); ImageDraw.Draw(_rg).ellipse([2 * NS, 2 * NS, (CD2 + 14) * NS, (CD2 + 14) * NS], outline=GOLD, width=4 * NS); RING2 = rgba(ndown(_rg))
def draw_circle2(img, frame, cx, cy, a=1.0):
    """Arnold in a circle on the emerald background (end slide), as in the agent video."""
    side = 680; x0, y0 = 960 - side // 2, 0
    crop = cv2.resize(np.ascontiguousarray(frame[y0:y0 + side, x0:x0 + side]), (CD2, CD2), interpolation=cv2.INTER_AREA).astype(np.float32)
    x, y = cx - CD2 // 2, cy - CD2 // 2; reg = img[y:y + CD2, x:x + CD2]; m = CMASK2 * a; img[y:y + CD2, x:x + CD2] = reg * (1 - m) + crop * m
    over(img, RING2, x - 8, y - 8, a)
END_B = ncard("QUESTIONS BEFORE YOUR FIRST SHIFT?", "Message our manager", 860, 190, "plane")
END_LINK = npill("Link in the description", "down", fill=GOLD + (255,), border=GOLD, fg=ONYX, size=44, h=100, padx=46, weight="Bold")
def end_slide(t):
    tp = t - PT0["13"]; L13 = PLEN["13"]; img = FS_BG.copy()
    ca = ease(min(1, max(0, tp / .4))) * (1 - ease(min(1, max(0, (tp - L13) / .45))))
    if ca > 0: draw_circle2(img, arnold("13", min(tp, L13 - .02)), 330, 560, ca)
    m = ease(min(1, max(0, (tp - L13 - .1) / .9))); gx = int(round(1180 + (W // 2 - 1180) * m))
    a = ease(min(1, max(0, (tp - .1) / .5))); over(img, END_LOGO, gx - END_LOGO.shape[1] // 2, 180, a)
    b = ease(min(1, max(0, (tp - wt("13", "Sign")) / .45))); over(img, END_B, gx - END_B.shape[1] // 2, 370 + int(20 * (1 - b)), b)
    k = ease(min(1, max(0, (tp - .15) / .45))); over(img, END_LINK, gx - END_LINK.shape[1] // 2, 610 + int(16 * (1 - k)), k)
    draw_logo(img, True)
    return img
@functools.lru_cache(None)
def logo(wd):
    im = Image.open(LOGO).convert("RGBA"); return rgba(im.resize((wd, int(im.height * wd / im.width)), Image.LANCZOS))
@functools.lru_cache(None)
def cta():
    im = Image.new("RGBA", (640, 330), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    rr(d, (0, 0, 620, 310), 22, fill=(6, 6, 6, 230), outline=Y + (255,), width=3)
    lg = Image.open(LOGO).convert("RGBA"); lg = lg.resize((300, int(lg.height * 300 / lg.width)), Image.LANCZOS); im.alpha_composite(lg, (40, 40))
    d = ImageDraw.Draw(im); y = 60 + lg.height
    d.text((40, y), "Link in the description", font=FONT("ExtraBold", 44), fill=WHITE + (255,))
    d.text((40, y + 64), "Sign up · Start module 1", font=FONT("SemiBold", 30), fill=Y2 + (255,))
    ax, ay = 560, y + 20; d.line([(ax, ay), (ax, ay + 60)], fill=Y + (255,), width=7); d.polygon([(ax - 20, ay + 44), (ax + 20, ay + 44), (ax, ay + 72)], fill=Y + (255,))
    return rgba(im)

# subtitles: 1–3 words per chunk, key words in yellow; a dark plate over the screen recording
KEY = re.compile(r"^(P2P|Telegram|24/7|onboarding|12|modules?|test|dashboard|deposit|2,000|USDT|TRC20|BEP20|PayIn|PayOut|SMS|Forwarder|commission|rules|training|"
                 r"description|account|password|email|code|Hindi|English|basics|online|balance)$", re.I)
SMALL = {"a", "an", "the", "and", "or", "to", "of", "in", "on", "your", "you", "with", "for", "it", "is", "that's", "it's", "who", "if"}
def chunks(ws):
    out, cur = [], []
    for x in ws:
        cur.append(x); txt = " ".join(y["w"] for y in cur)
        if len(cur) >= 3 or len(txt) >= 18 or re.search(r"[.,:;?!]$", x["w"]):
            carry = []
            while len(cur) > 1 and cur[-1]["w"].lower().strip(".,:;") in SMALL and not re.search(r"[.,:;?!]$", cur[-1]["w"]): carry.insert(0, cur.pop())
            out.append(cur); cur = carry
    if cur: out.append(cur)
    res = []
    for i, c in enumerate(out):
        s0 = c[0]["s"]; nx = out[i + 1][0]["s"] if i + 1 < len(out) else 1e9
        res.append((s0, min(max(c[-1]["e"] + .25, s0 + .45), nx), [re.sub(r"[.,:;]+$", "", y["w"]) for y in c]))
    return res
SUBS = [(PT0[p] + s0, PT0[p] + s1, ws, MODE[p]) for p in PW for s0, s1, ws in chunks(PW[p])]
@functools.lru_cache(None)
def sub_layer(key, plate):
    ws = key.split("\x01"); f = FONT("Bold", 56); sp = f.getlength(" "); wd = [f.getlength(w) for w in ws]; tw = int(sum(wd) + sp * (len(ws) - 1))
    pad = 40; im = Image.new("RGBA", (tw + 2 * pad, 56 + 2 * pad + 10), (0, 0, 0, 0))
    m = Image.new("L", im.size, 0); dm = ImageDraw.Draw(m); x = pad
    for w, d_ in zip(ws, wd): dm.text((x, pad - 6), w, font=f, fill=255); x += d_ + sp
    if plate: sh = m.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(13)).point(lambda v: min(255, int(v * 1.35)))
    else: sh = m.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .85))
    im.putalpha(sh); im = Image.composite(Image.new("RGBA", im.size, (0, 0, 0, 255)), Image.new("RGBA", im.size, (0, 0, 0, 0)), sh)
    tl = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(tl); x = pad
    for w, d_ in zip(ws, wd):
        d.text((x, pad - 6), w, font=f, fill=(GOLD if KEY.match(w.strip("?!")) else CHAMP) + (255,)); x += d_ + sp
    return rgba(Image.alpha_composite(im, tl))
def draw_subs(img, t):
    for s0, s1, ws, mode in SUBS:
        if s0 <= t < s1:
            L = sub_layer("\x01".join(ws), mode != "full"); h, w = L.shape[:2]
            over(img, L, (W - w) // 2, 1000 - h // 2, min(1, (t - s0) / .08 + .4)); return

# ---------------- frame ----------------
def part_at(t):
    for p, _, _ in PARTS:
        if PT0[p] <= t < PT0[p] + PLEN[p]: return p
    return None
def full_frame(p, tp):
    fr = arnold(p, tp).astype(np.float32); z = 1.0 + .035 * tp / PLEN[p]
    if abs(z - 1) > 1e-3:
        M = np.float32([[z, 0, (1 - z) * W / 2], [0, z, (1 - z) * H * .42]]); fr = cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_LINEAR)
    return fr
def frame(t):
    p = part_at(t)
    if p is None or MODE[p] == "end":                                # end slide: Arnold in a circle, wordmark, manager card, link pill
        img = end_slide(t)
        if t < END_T: draw_subs(img, t)
        if t > TOTAL - .45: img *= max(0, (TOTAL - t) / .45)
        return img
    tp = t - PT0[p]; m = MODE[p]
    if m == "full":
        img = full_frame(p, tp) * (1 - GRAD); overlay3d(img, p, tp); graphics(img, p, tp); draw_logo(img, False)
        if p == "01" and .4 <= tp < 2.95:
            u = min(1, (tp - .4) / .35) * min(1, (2.95 - tp) / .35); over(img, lower_third(), int(80 - 40 * (1 - u)), 770, u)
        nxt = PARTS[[q for q, _, _ in PARTS].index(p) + 1][0] if p != "13" else None
        if nxt and MODE[nxt] == "end" and tp > PLEN[p] - .4:            # full -> end slide: crossfade
            u = ease((tp - (PLEN[p] - .4)) / .4); img = img * (1 - u) + end_slide(PT0[nxt]) * u
        elif nxt and MODE[nxt] not in ("full", "end") and tp > PLEN[p] - .45:          # full -> screen: the window scales in
            u = ease((tp - (PLEN[p] - .45)) / .45); s = screen_frame(t)
            s2 = cv2.warpAffine(s, np.float32([[.9 + .1 * u, 0, (1 - (.9 + .1 * u)) * W / 2], [0, .9 + .1 * u, (1 - (.9 + .1 * u)) * H / 2]]), (W, H))
            img = img * (1 - u) + s2 * u
    else:
        img = screen_frame(t)
        if m == "circle":
            prv = PARTS[[q for q, _, _ in PARTS].index(p) - 1][0]; nxt = PARTS[[q for q, _, _ in PARTS].index(p) + 1][0]
            a_in = 1.0 if MODE[prv] == "circle" else min(1, tp / .3); a_out = 1.0 if MODE[nxt] == "circle" else min(1, (PLEN[p] - tp) / .3)
            s = .7 + .3 * ease2(min(1, tp / .35)) if MODE[prv] != "circle" else 1.0
            draw_circle(img, arnold(p, tp), min(a_in, a_out), s)
        prv = PARTS[[q for q, _, _ in PARTS].index(p) - 1][0]
        nxt = PARTS[[q for q, _, _ in PARTS].index(p) + 1][0]
        if MODE[nxt] == "full" and tp > PLEN[p] - .35:                 # screen -> full: crossfade
            u = ease((tp - (PLEN[p] - .35)) / .35); img = img * (1 - u) + full_frame(nxt, 0) * (1 - GRAD) * u
    draw_subs(img, t)
    if t > TOTAL - .45: img *= max(0, (TOTAL - t) / .45)
    return img

# ---------------- audio ----------------
def synth():
    rng = np.random.default_rng(7); n = lambda s: int(s * SR)
    def burst(dur_, tau, lo, hi, g):
        x = rng.standard_normal(n(dur_)) * np.exp(-np.arange(n(dur_)) / (tau * SR))
        X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, len(x)); return y / (np.abs(y).max() + 1e-9) * g
    click = np.zeros(n(.09)); a1 = burst(.012, .0012, 1800, 7000, .13); a2 = burst(.01, .001, 2200, 8000, .08)
    th = np.sin(2 * np.pi * 140 * np.arange(n(.012)) / SR) * np.exp(-np.arange(n(.012)) / (.003 * SR)) * .07
    click[:len(a1)] += a1; click[:len(th)] += th; click[n(.05):n(.05) + len(a2)] += a2
    keys = [burst(.018, .0018 * rng.uniform(.8, 1.3), 1500, 6500, .065 * rng.uniform(.7, 1.0)) for _ in range(8)]
    wh = rng.standard_normal(n(.5)); env = np.sin(np.linspace(0, np.pi, len(wh))) ** 2
    X = np.fft.rfft(wh * env); f = np.fft.rfftfreq(len(wh), 1 / SR); X *= np.exp(-((f - 900) / 900) ** 2); whoosh = np.fft.irfft(X, len(wh)); whoosh = whoosh / np.abs(whoosh).max() * .09
    pop = np.sin(2 * np.pi * np.cumsum(np.linspace(900, 620, n(.07))) / SR) * np.exp(-np.arange(n(.07)) / (.02 * SR)) * .07
    nope = np.sin(2 * np.pi * 180 * np.arange(n(.12)) / SR) * np.exp(-np.arange(n(.12)) / (.04 * SR)) * .09
    return dict(click=click, keys=keys, whoosh=whoosh, pop=pop, nope=nope)
def mix(path):
    N = int(TOTAL * SR) + SR; voice = np.zeros(N, np.float32); fx = np.zeros(N, np.float32); S_ = synth(); rk = random.Random(3)
    for p, m, _ in PARTS:
        if m == "screen" or p in MISSING: a, _ = sf.read(f"{D}/vo/p{p}.wav", dtype="float32"); st = PT0[p] + LEAD
        else: a, _ = sf.read(f"{D}/vo_w/p{p}.wav", dtype="float32"); st = PT0[p]
        i = int(st * SR); voice[i:i + len(a)] += a[:N - i]
    def put(t0, x):
        i = int(t0 * SR)
        if 0 <= i < N: fx[i:i + len(x)] += x[:N - i]
    for t0, k in SFX: put(t0, rk.choice(S_["keys"]) if k == "key" else S_["click"] if k == "click" else S_[k])
    for p, m, _ in PARTS:                                            # whoosh on Arnold <-> screen changes, pops on chips
        if m == "full":
            j = [q for q, _, _ in PARTS].index(p)
            if j + 1 < len(PARTS) and MODE[PARTS[j + 1][0]] != "full": put(PT0[p] + PLEN[p] - .45, S_["whoosh"])
            for c_ in CUE3D.get(p, []): put(PT0[p] + c_ + .05, S_["pop"])
    music = np.zeros(N, np.float32)
    mf = [f for f in os.listdir(f"{D}/music") if f.startswith("bed.")] if os.path.isdir(f"{D}/music") else []
    if mf:
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", f"{D}/music/{mf[0]}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"])
        mu = np.frombuffer(raw, np.float32).copy(); L = min(len(mu), N); music[:L] = mu[:L]
        music /= (np.sqrt(np.mean(music[:L] ** 2)) + 1e-9)
        env = np.convolve(np.abs(voice), np.ones(int(.25 * SR)) / int(.25 * SR), "same"); act = np.clip(env / (env.max() * .08 + 1e-9), 0, 1)
        act = np.convolve(act, np.ones(int(.4 * SR)) / int(.4 * SR), "same")
        gain = 10 ** ((-19 + 6 * (1 - act)) / 20)                       # -19 dB under the voice, -13 dB in the gaps
        fade = np.ones(N); fi, fo = int(1.0 * SR), int(2.5 * SR); end = int(TOTAL * SR)
        fade[:fi] = np.linspace(0, 1, fi); fade[end - fo:end] = np.linspace(1, 0, fo); fade[end:] = 0
        vr = np.sqrt(np.mean(voice[np.abs(voice) > 1e-4] ** 2)); music *= gain * fade * vr
    out = voice + fx + music
    out = out[:int(TOTAL * SR)]; raw = path.replace(".wav", "_raw.wav"); sf.write(raw, np.stack([out, out], 1), SR)
    # loudness: -15 LUFS integrated, true peak -1.5 dB (two-pass loudnorm)
    j = subprocess.run(["ffmpeg", "-nostdin", "-i", raw, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(j[j.rindex("{"):j.rindex("}") + 1])
    flt = (f"loudnorm=I=-15:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
           f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", raw, "-af", flt, "-ar", str(SR), path], check=True)

# ---------------- run ----------------
if PREVIEW:
    os.makedirs(OUT, exist_ok=True)
    for tt in PREVIEW:
        cv2.imwrite(f"{OUT}/f_{tt:07.2f}.jpg", cv2.cvtColor(frame(tt).clip(0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 90])
    print("parts", {p: (round(PT0[p], 2), round(PLEN[p], 2)) for p in PT0}, "total", round(TOTAL, 2)); sys.exit()
wav = OUT.replace(".mp4", ".wav"); mix(wav)
t0 = T_FROM or 0.0; t1 = T_TO or TOTAL; nf = int(round((t1 - t0) * FPS))
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                        "-ss", f"{t0:.3f}", "-t", f"{t1 - t0:.3f}", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", OUT], stdin=subprocess.PIPE)
for k in range(nf):
    enc.stdin.write(frame(t0 + k / FPS).clip(0, 255).astype(np.uint8).tobytes())
    if k % 300 == 0: print(f"{k}/{nf}", flush=True)
enc.stdin.close(); enc.wait(); print("done", OUT, round(TOTAL, 2))
