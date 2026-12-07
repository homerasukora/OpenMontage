import sys, cv2, numpy as np, json
vid, start, quad, out = sys.argv[1], sys.argv[2], np.array(json.loads(sys.argv[3]), np.float32), sys.argv[4]
cap = cv2.VideoCapture(vid); ok, f0 = cap.read(); H, W = f0.shape[:2]
st = cv2.imread(start); sh, sw = st.shape[:2]
# map the start image onto frame 0: scale to cover, then refine with ECC (affine) around the lid
s = max(W / sw, H / sh); ox, oy = (sw * s - W) / 2, (sh * s - H) / 2
Q = quad * s - [ox, oy]
st_r = cv2.warpAffine(st, np.array([[s, 0, -ox], [0, s, -oy]], np.float32), (W, H))
x0, y0 = int(Q[:, 0].min() - 40), int(Q[:, 1].min() - 40); x1, y1 = int(Q[:, 0].max() + 40), int(Q[:, 1].max() + 20)
g = lambda im: cv2.GaussianBlur(cv2.cvtColor(im[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.5)
crit = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-5)
M0 = np.eye(2, 3, dtype=np.float32)
try: _, M0 = cv2.findTransformECC(g(st_r), g(f0), M0, cv2.MOTION_AFFINE, crit, None, 5)
except cv2.error as e: print("ecc0 failed", e)
def apply(M, P):  # M maps template coords -> frame coords (ECC: warp from input to template), handle as inverse
    Mi = cv2.invertAffineTransform(M); P2 = P - [x0, y0]; P2 = P2 @ Mi[:, :2].T + Mi[:, 2]; return P2 + [x0, y0]
Q0 = apply(M0, Q)
ref = g(f0); quads = [Q0.tolist()]; Mprev = np.eye(2, 3, dtype=np.float32)
while True:
    ok, fr = cap.read()
    if not ok: break
    try: _, Mprev = cv2.findTransformECC(ref, g(fr), Mprev, cv2.MOTION_TRANSLATION, crit, None, 5)
    except cv2.error: pass
    quads.append(apply(Mprev, Q0).tolist())
json.dump({"W": W, "H": H, "quads": quads}, open(out, "w"))
d = np.array(quads); print("frames", len(quads), "quad0", np.round(d[0]).tolist(), "max drift px", float(np.abs(d - d[0]).max()))
