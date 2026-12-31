"""Hero milestones: the six original fetus stages (public/img/stages/1-6), enlarged, in their own
colour, on the same three-purple watercolour as the care cards. Run from the repo root:
    python scripts/make-fetus.py"""
import numpy as np
from PIL import Image, ImageFilter, ImageOps
ns = {}
exec(open('scripts/make-care.py', encoding='utf8').read().split('W, H = 1400, 1000')[0], ns)
wash, remove, session = ns['wash'], ns['remove'], ns['session']
IDS = ['beginning', 'heartbeat', 'growth', 'movement', 'birth', 'motherhood']
W = H = 1100
for i, name in enumerate(IDS):
    im = Image.open(f'public/img/stages/{i + 1}.webp').convert('RGBA')
    if np.asarray(im.getchannel('A')).min() > 250:  # no transparency: cut it out
        im = remove(im.convert('RGB'), session=session)
    a = im.getchannel('A').filter(ImageFilter.GaussianBlur(0.6))
    c = ImageOps.autocontrast(im.convert('RGB'), cutoff=0.4)  # in their own colour
    p = Image.merge('RGBA', (*c.split(), a))
    p = p.crop(a.getbbox())
    s = min(W * 0.62 / p.width, H * 0.66 / p.height)
    p = p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS)
    rgb = p.convert('RGB').filter(ImageFilter.UnsharpMask(radius=2.2, percent=90, threshold=2))
    p = Image.merge('RGBA', (*rgb.split(), p.getchannel('A')))
    bg = ns['ns']['watercolour'](W, H, 61 + i * 5)  # soft, cloudy lilac blooms, like the reference
    bg.alpha_composite(p, ((W - p.width) // 2 + 40, (H - p.height) // 2))
    bg.save(f'public/img/stages-v2/hero-{name}.webp', quality=90)
    print(name, p.size)
