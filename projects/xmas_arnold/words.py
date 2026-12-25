"""Word times for the subtitles: ElevenLabs word timings of our takes carried through the placement of happy_fit.py; checked against ASR."""
import json, sys, os, difflib, re
S = sys.argv[1]; sys.argv = [sys.argv[0]]; os.chdir(S); sys.path.insert(0, S)
import happy_fit as h                                                    # re-runs the placement, same result
T2 = "Merry .36 .64|Christmas .80 1.32|everyone! 1.36 2.04|Look 2.32 2.48|at 2.56 2.64|this 2.76 2.88|tree! 2.96 3.56|And 8.08 8.16|at 8.24 8.32|Ganesha 8.40 8.72|Pay 8.96 9.25|we 9.31 9.36|work 9.44 9.60|on 9.68 9.76|that 9.92 10.08|every 10.16 10.40|day 10.48 11.00|even 11.04 11.28|today 11.64 12.00|But 12.08 12.40|family 12.48 12.80|comes 12.88 13.12|first 13.48 13.92|Sit 16.24 16.32|with 16.40 16.48|your 16.56 16.64|parents 16.72 17.40|call 17.44 17.60|the 17.68 17.76|ones 17.84 18.00|who 18.04 18.08|live 18.16 18.32|far 18.40 18.48|away 18.56 19.16|Good 19.39 19.44|health 19.56 19.68|and 19.76 19.84|happiness 19.92 20.32|to 20.36 20.40|your 20.48 20.72|whole 20.80 21.04|family 21.12 21.84|Merry 21.92 22.16|Christmas! 22.24 23.04"
R3 = "I .16 .20|wish .24 .40|you .48 .64|steady .72 1.04|traffic 1.12 1.68|and 1.84 2.08|no 2.16 2.24|disputes 2.32 3.20"
P = lambda s: [(w, float(a), float(b)) for w, a, b in (x.split() for x in s.split("|"))]
out, ON, K0 = [], {}, []
for n, src, a, b, ca, cb in h.items:
    _, e, m, t, v, at = h.W[0] if n == "wish" else h.fitone(src, a, b, ca, cb); s = h.rd(src); a0, _ = h.trim(s, a, min(b, len(s) / h.SR), .04); s0 = max(a, a0 - .04)
    K0.append(len(out))
    out += [dict(w=w, s=round(at + (x - s0) / t, 3), e=round(at + (y - s0) / t, 3)) for w, x, y in P(R3 if n == "wish" else T2) if a - .15 <= x and y <= b + .2 and (n == "wish" or x < b)]
    ON[len(ON)] = round(at + (a0 - s0) / t, 3)                           # voice onset of the phrase
out.sort(key=lambda q: q["s"])
asr = json.load(open(f"{S}/note4_w.json")); nm = lambda w: re.sub(r"[^a-z]", "", w.lower())
for bl in difflib.SequenceMatcher(None, [nm(q["w"]) for q in out], [nm(x[0]) for x in asr], autojunk=False).get_matching_blocks():      # where the two timings disagree, meet in the middle
    for k in range(bl.size):
        q, w = out[bl.a + k], asr[bl.b + k][1] + .1
        if bl.a + k and abs(q["s"] - w) > .10: q["s"] = round((q["s"] + w) / 2, 3)
FIRST = K0                                                              # first word of every phrase starts exactly on the voice
for i, k in zip(FIRST, ON): out[i]["s"] = min(out[i]["s"], ON[k])
for a, b in zip(out[:-1], out[1:]):
    if b["s"] - a["s"] < .125: b["s"] = round(a["s"] + .125, 3)          # at least three frames per word
assert all(b["s"] - a["s"] > .07 for a, b in zip(out[:-1], out[1:])), [(a["w"], b["w"], round(b["s"] - a["s"], 3)) for a, b in zip(out[:-1], out[1:]) if b["s"] - a["s"] <= .07]
json.dump(out, open(f"{S}/subs.json", "w")); print(len(out), " ".join(q["w"] for q in out))
d = []
for bl in difflib.SequenceMatcher(None, [nm(q["w"]) for q in out], [nm(x[0]) for x in asr], autojunk=False).get_matching_blocks(): d += [(out[bl.a + k]["w"], round(out[bl.a + k]["s"] - asr[bl.b + k][1], 2)) for k in range(bl.size)]
print("vs ASR start, s:", d)
