"""Care-card art: the person cut out of an HD photo, in black and white, in front of a pastel
watercolour in three purples (a sweeping brush ring and soft blooms), on a transparent ground.
Run from the repo root with rembg installed: python scripts/make-care.py
Also the hero milestones (hero-*.jpg -> stages-v2/). Sources: assets-src/photos/care-*.jpg, hero-*.jpg (Unsplash, Unsplash License)."""
import os, numpy as np
from PIL import Image, ImageFilter
ns = {}
exec(open('scripts/make-stages.py', encoding='utf8').read().split('W, H = 1000, 1150')[0], ns)
noise, bw, remove, session = ns['noise'], ns['bw'], ns['remove'], ns['session']
PURPLES = [(65, 32, 169), (139, 92, 246), (196, 167, 255)]  # brand, violet, lilac
OUT = 'public/img/services/'

def wash(w, h, seed):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w]
    rgb = np.ones((h, w, 3)); a = np.zeros((h, w))
    def lay(mask, col, k):
        nonlocal rgb, a
        m = np.asarray(Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))) / 255
        edge = np.clip(m * (1 - m) * 4, 0, 1) ** 2  # pigment pools at the rim
        aa = np.clip(m * k * 0.8 + edge * k * 1.1, 0, 1) * (0.7 + 0.6 * noise(h, w, rng, 4))
        c = np.array(col) / 255
        tint = 1 - (1 - c) * 0.3  # pastel: the purple let down with water
        rgb = rgb * (1 - aa[..., None]) + (rgb * tint) * aa[..., None]
        a = 1 - (1 - a) * (1 - aa)
    # a sweeping brush ring, left of centre, like a ribbon of paint
    cx, cy, R = w * 0.4, h * 0.5, min(w, h) * 0.36
    th = np.arctan2(yy - cy, (xx - cx) / 1.15); d = np.hypot((xx - cx) / 1.15, yy - cy)
    band = 1 - np.abs(d - R * (1 + 0.08 * np.sin(th * 2 + 1))) / (R * (0.16 + 0.1 * (1 + np.sin(th - 0.6))))
    band *= np.clip((np.sin(th + 2.2) + 1.35) / 0.9, 0, 1)  # the stroke thins out and breaks
    for i, col in enumerate(PURPLES):
        n = noise(h, w, rng)
        lay(band * (0.55 + 0.9 * n) - 0.08 * i, col, 0.6 - 0.1 * i)
    # soft blooms behind where the figure stands
    for i, col in enumerate(PURPLES[::-1]):
        bx, by, br = w * rng.uniform(0.55, 0.8), h * rng.uniform(0.3, 0.7), min(w, h) * rng.uniform(0.3, 0.42)
        dd = np.hypot(xx - bx, yy - by) / br
        lay((1 - dd + (noise(h, w, rng) - 0.5) * 0.9) * 1.3, col, 0.5)
    fade = np.clip((1 - np.hypot((xx - w / 2) / (w * 0.5), (yy - h / 2) / (h * 0.5))) / 0.25, 0, 1)
    return Image.fromarray((np.dstack([np.clip(rgb, 0, 1), a * fade]) * 255).astype(np.uint8), 'RGBA')

# photos with busy backgrounds cut out better with the people model
PEOPLE = {'care-postnatal', 'hero-heartbeat'}
HUMAN = ns['new_session']('u2net_human_seg')

W, H = 1400, 1000
JOBS = sorted(x[:-4] for x in os.listdir('assets-src/photos') if x.startswith('care-'))
for i, key in enumerate(JOBS):
    f = key + '.jpg'
    name = key.split('-', 1)[1]
    cache = 'assets-src/cutouts/' + key + '.png'
    if os.path.exists(cache): cut = Image.open(cache)
    else:
        im = Image.open('assets-src/photos/' + f).convert('RGB'); im.thumbnail((2000, 2000))
        cut = remove(im, session=HUMAN if key in PEOPLE else session); cut.save(cache)
    p = bw(cut)
    s = H * 0.98 / p.height
    p = p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS)
    a = np.asarray(p.getchannel('A')).astype(float)
    fade = np.clip((p.height - np.arange(p.height)) / (p.height * 0.16), 0, 1)[:, None]
    # where the photo's frame cut the person off, the cut melts away too
    xs = np.arange(p.width)
    side = np.clip(np.minimum(xs, p.width - 1 - xs) / (p.width * 0.07), 0, 1)[None, :]
    p.putalpha(Image.fromarray((a * fade * side).astype(np.uint8)))
    bg = ns['watercolour'](W, H, 5 + i * 9)  # the same cloudy lilac wash as the hero
    bg.alpha_composite(p, (int(W * 0.5 - p.width / 2), H - p.height))
    bg.save((OUT + name if key.startswith('care-') else 'public/img/stages-v2/' + key) + '.webp', quality=88)
    print(name)
