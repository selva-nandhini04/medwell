# Cuts the six developmental stages out of the reference strip (assets-src/reference/stages.jpg):
# for each, a transparent PNG (public/img/stages/<n>.png) and its outline (art/stages-outline.json),
# which the thread follows so that it draws the same shape the picture then fills.
#   python scripts/cut-stages.py [--preview out.png]
import cv2, json, sys, os
import numpy as np

SRC = 'assets-src/reference/stages.jpg'
OUT = 'public/img/stages/'
# panel edges along the strip (x), and the threshold that parts each subject from its dark ground
# (x0, x1, box around the subject within the panel: x, y, w, h)
PANELS = [(0, 122, (4, 150, 114, 135)), (122, 244, (6, 145, 112, 140)), (244, 368, (6, 145, 114, 140)),
          (368, 492, (2, 140, 116, 145)), (492, 612, (0, 135, 118, 150)), (612, 736, (0, 45, 122, 300))]

# each stage's inner design, which the thread draws before its picture takes its place
# ('c', cx, cy, r): a ring (r in widths); ('l', points): a line
DETAILS = [
    [('c', 0.52, 0.50, 0.17)],
    [('c', 0.46, 0.46, 0.27), ('l', [(0.5, 0.04), (0.5, 0.17)]), ('l', [(0.5, 0.96), (0.5, 0.80)])],
    [('l', [(0.5, 0.05), (0.49, 0.5), (0.5, 0.95)]), ('l', [(0.04, 0.53), (0.5, 0.5), (0.96, 0.53)]),
     ('c', 0.27, 0.24, 0.1), ('c', 0.25, 0.70, 0.1)],
    [('c', 0.49, 0.37, 0.028), ('c', 0.48, 0.62, 0.08)],
    [('c', 0.43, 0.39, 0.03), ('l', [(0.47, 0.47), (0.60, 0.50), (0.66, 0.47)])],
    [('c', 0.55, 0.21, 0.27), ('l', [(0.20, 0.50), (0.42, 0.53), (0.60, 0.48)])],
]
# the two most detailed stages are cut along a hand-drawn guide (panel pixels) rather than a box:
# the 6-week embryo without the dark hollow under its chin or the stalk leaving the frame, and the
# 20-week baby by itself, without its sac
GUIDE = {
    3: [(25, 190), (40, 155), (65, 152), (90, 170), (104, 205), (103, 240), (90, 267), (68, 281),
        (43, 278), (33, 263), (37, 240), (47, 232), (46, 217), (33, 210), (25, 205)],
    5: [(16, 150), (25, 124), (45, 112), (70, 110), (93, 121), (105, 145), (110, 180), (118, 225),
        (119, 262), (115, 290), (100, 305), (70, 311), (40, 316), (14, 313), (8, 299), (15, 287),
        (28, 280), (27, 264), (30, 248), (33, 232), (28, 222), (29, 214), (40, 208), (38, 196),
        (36, 188), (33, 178), (24, 170)],
}


def guided(tile, poly, S):
    # GrabCut at full size, seeded by the guide: sure inside it (shrunk), sure outside (grown)
    tu = cv2.resize(tile, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
    g = np.zeros(tu.shape[:2], np.uint8)
    cv2.fillPoly(g, [(np.array(poly) * S).astype(np.int32)], 255)
    near = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r, r))
    gm = np.full(g.shape, cv2.GC_BGD, np.uint8)
    gm[cv2.dilate(g, near(4 * S)) > 0] = cv2.GC_PR_BGD
    gm[g > 0] = cv2.GC_PR_FGD
    gm[cv2.erode(g, near(8 * S)) > 0] = cv2.GC_FGD
    bg, fg = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(tu, gm, None, bg, fg, 10, cv2.GC_INIT_WITH_MASK)
    m = np.where((gm == 1) | (gm == 3), 255, 0).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, near(9))
    k, lab, st, _ = cv2.connectedComponentsWithStats(m)
    m = np.where(lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])), 255, 0).astype(np.uint8)
    m = cv2.GaussianBlur(m, (0, 0), 2.5)
    return np.where(m > 127, 255, 0).astype(np.uint8)


im = cv2.imread(SRC)
os.makedirs(OUT, exist_ok=True)
outlines = []
prev = []
for n, (x0, x1, th) in enumerate(PANELS):
    tile = im[:, x0:x1].copy()
    gm = np.zeros(tile.shape[:2], np.uint8)
    bg, fg = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(tile, gm, th, bg, fg, 8, cv2.GC_INIT_WITH_RECT)
    m = np.where((gm == 1) | (gm == 3), 255, 0).astype(np.uint8)
    # no stray filaments: open, then close the gaps
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    k, lab, st, _ = cv2.connectedComponentsWithStats(m)
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    m = np.where(lab == big, 255, 0).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    m = np.zeros_like(m)
    cv2.drawContours(m, [c], -1, 255, -1)
    # the first cell and the baby in its sac are round: their edge is the ellipse they fill (the
    # sac is cut straight by the strip's panel edge, which this rounds off)
    if n == 0:
        (ex, ey), (ew, eh), ang = cv2.fitEllipse(c)
        e = np.zeros_like(m)
        if n == 0:
            cv2.ellipse(e, ((ex, ey), (ew, eh), ang), 255, -1)
        else:  # clear of the straight cut on the left
            cv2.ellipse(e, ((ex + 0.07 * ew, ey), (ew * 0.84, eh * 0.97), ang), 255, -1)
        m = cv2.bitwise_and(m, e) if n == 5 else e
    # three times the size, the edge smoothed there, and pulled in a little off the dark rim
    S = 3
    tu = cv2.resize(tile, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
    mu = cv2.GaussianBlur(cv2.resize(m, None, fx=S, fy=S, interpolation=cv2.INTER_LINEAR), (0, 0), 5)
    mu = np.where(mu > 127, 255, 0).astype(np.uint8)
    mu = cv2.erode(mu, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    if n in GUIDE:
        mu = cv2.erode(guided(tile, GUIDE[n], S), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    cs, _ = cv2.findContours(mu, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    a = cv2.GaussianBlur(mu, (0, 0), 1.4).astype(np.float32) / 255
    x, y, w, h = cv2.boundingRect(c)
    pad = 6
    xa, ya = max(0, x - pad), max(0, y - pad)
    xb, yb = min(tu.shape[1], x + w + pad), min(tu.shape[0], y + h + pad)
    big2 = np.dstack([tu, (a * 255).astype(np.uint8)])[ya:yb, xa:xb]
    # one family of colour: each picture's mean tone and brightness moved most of the way to a common
    # warm rose (in Lab), its contrast evened, so the dark early cells sit with the glowing later ones
    lab = cv2.cvtColor(big2[:, :, :3], cv2.COLOR_BGR2LAB).astype(np.float32)
    inside = big2[:, :, 3] > 200
    mu_, sd_ = lab[inside].mean(0), lab[inside].std(0)
    target, tsd = np.array([150, 146, 150]), np.array([42, 9, 13])
    gain = 1 + 0.6 * (tsd / np.maximum(sd_, 1) - 1)
    lab = (lab - mu_) * gain + mu_ + 0.75 * (target - mu_)
    big2[:, :, :3] = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    cv2.imwrite(f'{OUT}{n + 1}.webp', big2, [cv2.IMWRITE_WEBP_QUALITY, 90])
    # the outline in the picture's own frame, clockwise as seen (y down), from its lowest point
    pts = (c[:, 0, :] - [xa, ya]).astype(float)
    h2, w2 = big2.shape[:2]
    if cv2.contourArea(pts.astype(np.float32), oriented=True) < 0:
        pts = pts[::-1]
    pts = np.roll(pts, -int(np.argmax(pts[:, 1])), axis=0)
    pts = pts[:: max(1, len(pts) // 200)]
    per = cv2.arcLength(c, True)
    # the lines inside it, drawn over the picture by hand (fractions of its width and height):
    # the thread goes out along each from the nearest point of the outline, and back
    details = []
    for d in DETAILS[n]:
        if d[0] == 'c':
            _, cx, cy, r = d
            t = np.linspace(0, 2 * np.pi, 40)
            q = np.c_[cx * w2 + r * w2 * np.cos(t - np.pi / 2), cy * h2 + r * w2 * np.sin(t - np.pi / 2)]
        else:
            q = np.array(d[1], float) * [w2, h2]
            u = np.linspace(0, len(q) - 1, 12 * len(q))
            q = np.c_[np.interp(u, range(len(q)), q[:, 0]), np.interp(u, range(len(q)), q[:, 1])]
        details.append(q)
    route = list(pts)
    for q in details:
        d = np.hypot(*(np.array(route) - q[0]).T)
        i = int(np.argmin(d[1:])) + 1  # never the first point: the cord meets the outline there
        route = route[: i + 1] + list(q) + list(q[::-1]) + route[i:]
    route = np.array(route)
    outlines.append({'w': big2.shape[1], 'h': big2.shape[0], 'outline': [round(v, 1) for v in route.ravel()]})
    prev.append(big2)
    print(n + 1, big2.shape[1], 'x', big2.shape[0], len(pts), 'outline points,', len(details), 'inner lines')

os.makedirs('scripts/art', exist_ok=True)
json.dump(outlines, open('scripts/art/stages-outline.json', 'w'))
if '--preview' in sys.argv:
    H = max(p.shape[0] for p in prev)
    sheet = np.full((H, sum(p.shape[1] for p in prev), 3), 251, np.uint8)
    x = 0
    for p, o in zip(prev, outlines):
        al = p[:, :, 3:4] / 255
        sheet[: p.shape[0], x : x + p.shape[1]] = (p[:, :, :3] * al + 251 * (1 - al)).astype(np.uint8)
        q = np.array(o['outline']).reshape(-1, 2).astype(np.int32) + [x, 0]
        cv2.polylines(sheet, [q], True, (169, 32, 65), 2)
        x += p.shape[1]
    cv2.imwrite(sys.argv[sys.argv.index('--preview') + 1], sheet)

# ---- src/lib/thread/stages.ts: each outline in thousandths of its own height, y up negative,
# from the foot of its cord on the line (0, 0); the cord rises straight to the outline's lowest point
LABELS = [('Day 1', 'a first cell'), ('Day 2', 'four cells'), ('Day 3', 'eight cells'),
          ('Week 6', 'a heartbeat'), ('Week 9', 'growing every day'), ('Week 20', 'first movements')]
SCALE = [0.5, 0.5, 0.52, 0.72, 0.82, 1.0]
rows = []
for n, o in enumerate(outlines):
    P = np.array(o['outline']).reshape(-1, 2)
    # smooth the traced pixel edge (circular moving average), then even spacing
    K = 2
    P = np.array([P[np.arange(i - K, i + K + 1) % len(P)].mean(0) for i in range(len(P))])
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.vstack([P, P[:1]]), axis=0).T))]
    t = np.linspace(0, seg[-1], 300, endpoint=False)
    Q = np.c_[np.interp(t, seg, np.r_[P[:, 0], P[0, 0]]), np.interp(t, seg, np.r_[P[:, 1], P[0, 1]])]
    y0, y1 = Q[:, 1].min(), Q[:, 1].max()
    k = 1000 / (y1 - y0)
    ax, ay = Q[0, 0], y1 + 0.09 * (y1 - y0)
    U = (Q - [ax, ay]) * k
    cord = [(0.0, -90.0 * j / 11) for j in range(12)]
    cord[-1] = tuple(U[0])
    img = [-ax * k, -ay * k, o['w'] * k, o['h'] * k]
    rows.append((n, U, cord, img))
with open('src/lib/thread/stages.ts', 'w', encoding='utf8', newline='\n') as f:
    f.write('// Generated by scripts/cut-stages.py from the stages picture: do not edit by hand.\n')
    f.write('/** One stage of the hero: `outline`, traced from its picture, goes round clockwise from its lowest\n')
    f.write(' * point, where `cord` rises to it from its foot on the line, at (0, 0); `img` (x, y, w, h) is where\n')
    f.write(' * the picture lies. Units: thousandths of the outline\'s height, y down (so the shape is at negative y). */\n')
    f.write('export interface Stage { when: string; label: string; src: string; scale: number; twists: number; cord: number[]; outline: number[]; img: number[] }\n')
    f.write('export const STAGES: Stage[] = [\n')
    for n, U, cord, img in rows:
        fl = lambda a: ','.join(f'{v:.0f}' for v in np.ravel(a))
        f.write(f"  {{ when: '{LABELS[n][0]}', label: '{LABELS[n][1]}', src: '/img/stages/{n + 1}.webp', scale: {SCALE[n]}, twists: 2, cord: [{fl(cord)}], outline: [{fl(U)}], img: [{fl(img)}] }},\n")
    f.write(']\n')
print('wrote src/lib/thread/stages.ts')
