"""Life-stage art for the home page: each person cut out of their photo, set in black and white,
on a pastel purple watercolour wash, and the plain cut-out for the purple-circle portraits.

Needs rembg (pip install "rembg[cpu]"). Run from the repo root:
    python scripts/make-stages.py
Sources: assets-src/photos/st-*.jpg and the photos named in CUTOUTS (Unsplash, Unsplash License).
"""
import os
import numpy as np
from PIL import Image, ImageFilter, ImageOps
from rembg import new_session, remove

SRC = 'assets-src/photos/'
OUT_STAGE = 'public/img/stages-v2/'
OUT_CUT = 'public/img/cutouts/'
CACHE = 'assets-src/cutouts/'
for d in (OUT_STAGE, OUT_CUT, CACHE):
    os.makedirs(d, exist_ok=True)

STAGES = ['teen', 'family', 'pregnancy', 'birth', 'newmother', 'midlife', 'tool-card-cycle', 'tool-card-pregnancy']
# stage art normally comes from st-<name>.jpg; the tools cards keep their own file names
STAGE_FILE = {'tool-card-cycle': 'tool-card-cycle.jpg', 'tool-card-pregnancy': 'tool-card-pregnancy.jpg'}
# close-ups do not cut out cleanly: these are cropped (fractions of the frame) and vignetted instead
OVAL = {'birth': (0.0, 0.0, 1.0, 1.0), 'midlife': (0.0, 0.0, 0.74, 1.0)}
# photos shown as a black-and-white cut-out over a purple circle
CUTOUTS = {
    'consult-doctor': 'in-consult-doctor.jpg',
    'tool-cycle': 'tool-cycle.jpg',
    'tool-pregnancy': 'tool-pregnancy.jpg',
}

session = new_session('isnet-general-use')


def cutout(name, file):
    cached = CACHE + name + '.png'
    if os.path.exists(cached):
        return Image.open(cached)
    im = Image.open(SRC + file).convert('RGB')
    im.thumbnail((1800, 1800))
    cut = remove(im, session=session, alpha_matting=True, alpha_matting_erode_size=8)
    cut.save(cached)
    return cut


def bw(cut):
    """realistic black and white, a touch of contrast, the alpha kept"""
    a = cut.getchannel('A')
    g = ImageOps.autocontrast(ImageOps.grayscale(cut.convert('RGB')), cutoff=0.5)
    g = g.point(lambda v: int(255 * ((v / 255) ** 0.95)))
    out = Image.merge('RGBA', (g, g, g, a))
    return out.crop(a.getbbox())


def noise(h, w, rng, octaves=5):
    acc = np.zeros((h, w))
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        s = 2 ** (o + 2)
        small = rng.random((s, s))
        acc += amp * np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)) / 255
        tot += amp
        amp *= 0.55
    return acc / tot


LILACS = [(214, 196, 245), (196, 172, 238), (232, 216, 248), (183, 158, 232), (222, 205, 250)]


def watercolour(w, h, seed):
    """layered pastel washes with darker pooled edges and paper grain"""
    rng = np.random.default_rng(seed)
    canvas = np.ones((h, w, 3)) * np.array([252, 250, 252]) / 255
    yy, xx = np.mgrid[0:h, 0:w]
    for k in range(5):
        cx, cy = w * rng.uniform(0.25, 0.75), h * rng.uniform(0.25, 0.7)
        r = min(w, h) * rng.uniform(0.32, 0.5)
        d = np.sqrt(((xx - cx) / r) ** 2 + ((yy - cy) / (r * rng.uniform(0.8, 1.2))) ** 2)
        n = noise(h, w, rng)
        field = 1 - d + (n - 0.5) * 0.9
        m = np.clip((field - 0.05) / 0.25, 0, 1)
        m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))) / 255
        edge = np.clip(m * (1 - m) * 4, 0, 1) ** 2  # pigment pools at the rim
        col = np.array(LILACS[(seed + k) % len(LILACS)]) / 255
        a = (m * 0.42 + edge * 0.22)[..., None] * (0.75 + 0.5 * noise(h, w, rng, 4)[..., None])
        canvas = canvas * (1 - a) + (canvas * col) * a  # multiply, like layered glazes
    grain = noise(h, w, rng, 6)[..., None]
    canvas *= 0.97 + 0.03 * grain
    # on a transparent ground, not a sheet of paper: the wash is the only thing there, and it thins
    # out well inside the frame, so it melts into whatever page it lies on with no edge anywhere
    canvas = np.clip(canvas, 0, 1)
    paper = np.array([252, 250, 252]) / 255
    pigment = np.clip((paper - canvas).max(axis=2) / 0.32, 0, 1) ** 0.85
    yy, xx = np.mgrid[0:h, 0:w]
    edge = np.sqrt(((xx - w / 2) / (w * 0.5)) ** 2 + ((yy - h / 2) / (h * 0.5)) ** 2)
    alpha = pigment * np.clip((1 - edge) / 0.3, 0, 1)
    page = np.array([251, 250, 248]) / 255
    colour = np.clip((canvas - page * (1 - pigment[..., None])) / np.maximum(pigment[..., None], 1e-3), 0, 1)
    rgba = np.dstack([colour, alpha])
    return Image.fromarray((rgba * 255).astype(np.uint8), 'RGBA')


W, H = 1000, 1150
for i, name in enumerate(STAGES):
    if name in OVAL:
        im = Image.open(SRC + 'st-' + name + '.jpg').convert('RGB')
        l, t, r, b = OVAL[name]
        im = im.crop((int(im.width * l), int(im.height * t), int(im.width * r), int(im.height * b)))
        im.thumbnail((1400, 1400))
        yy, xx = np.mgrid[0:im.height, 0:im.width]
        d = np.sqrt(((xx - im.width / 2) / (im.width * 0.5)) ** 2 + ((yy - im.height / 2) / (im.height * 0.5)) ** 2)
        a = (np.clip((1 - d) / 0.35, 0, 1) * 255).astype(np.uint8)
        im.putalpha(Image.fromarray(a))
        person = bw(im)
    else:
        person = bw(cutout('st-' + name, STAGE_FILE.get(name, 'st-' + name + '.jpg')))
    bg = watercolour(W, H, seed=11 + i * 7)
    s = min(W * 0.92 / person.width, H * 0.9 / person.height)
    person = person.resize((int(person.width * s), int(person.height * s)), Image.LANCZOS)
    # the figure rises out of the wash: its lower edge fades into the paper
    a = np.asarray(person.getchannel('A')).astype(float)
    fade = np.clip((person.height - np.arange(person.height)) / (person.height * 0.14), 0, 1)[:, None]
    person.putalpha(Image.fromarray((a * fade).astype(np.uint8)))
    bg.alpha_composite(person, ((W - person.width) // 2, H - person.height))
    bg.save(OUT_STAGE + name + '.webp', quality=84)
    print('stage', name)

for name, file in CUTOUTS.items():
    p = bw(cutout(name, file))
    p.thumbnail((1400, 1400))
    p.save(OUT_CUT + name + '.webp', quality=86)
    print('cutout', name)

# the hero's first three milestones: the realistic early stages, in their own colour, on the wash
FETUS = {'beginning': 'public/img/stages/1.webp', 'heartbeat': 'public/img/stages/4.webp', 'growth': 'public/img/stages/6.webp'}
for i, (name, file) in enumerate(FETUS.items()):
    f = Image.open(file).convert('RGBA')
    bg = watercolour(W, H, seed=101 + i * 13)
    s = min(W * 0.62 / f.width, H * 0.6 / f.height)
    f = f.resize((int(f.width * s), int(f.height * s)), Image.LANCZOS)
    # a soft glow of the wash behind it, so it floats rather than sits
    glow = Image.new('RGBA', bg.size, (0, 0, 0, 0))
    a = f.getchannel('A').filter(ImageFilter.GaussianBlur(40)).point(lambda v: int(v * 0.35))
    tint = Image.new('RGBA', f.size, (150, 110, 220, 255))
    tint.putalpha(a)
    x, y = (W - f.width) // 2, (H - f.height) // 2
    glow.paste(tint, (x, y + 20), tint)
    out = Image.alpha_composite(bg, glow)
    out.alpha_composite(f, (x, y))
    out.save(OUT_STAGE + 'hero-' + name + '.webp', quality=86)
    print('fetus', name)
