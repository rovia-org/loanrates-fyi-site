"""Draws the hero scenes for the search ad landing pages into source/landing/ (needs numpy and Pillow).
Run: python3 tools/landing-scenes.py. Every scene is drawn from scratch, so there is no photo licence to track.
Each page gets <slug>.webp (1920x1200) and <slug>-m.webp (a 900x1300 crop around the subject, for phones)."""
import os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'source', 'landing')
W, H, HZ = 1920, 1200, 850  # HZ: the horizon


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def ramp(stops, n):
    ys = np.linspace(0, 1, n)
    xs = [s[0] for s in stops]
    return np.stack([np.interp(ys, xs, [rgb(s[1])[c] for s in stops]) for c in range(3)], 1)


def noise1(rng, n, base, octs, rough=0.5):
    x, out = np.arange(n), np.zeros(n)
    for o in range(octs):
        k = base * 2 ** o + 2
        pts = rng.uniform(-1, 1, k + 1)
        t = x / n * k
        i = t.astype(int)
        f = t - i
        f = f * f * (3 - 2 * f)
        out += (pts[i] * (1 - f) + pts[np.minimum(i + 1, k)] * f) * rough ** o
    return out


def clouds(rng):
    out = np.zeros((HZ, W), np.float32)
    for w, h, a in ((5, 9, 1), (11, 20, .5), (26, 44, .25), (60, 90, .1)):
        g = Image.fromarray((rng.random((h, w)) * 255).astype('uint8')).resize((W, HZ), Image.BICUBIC)
        out += (np.asarray(g, np.float32) / 255 - .5) * a
    return out


def scene(slug, p):
    rng = np.random.default_rng(p['seed'])
    im = np.zeros((H, W, 3), np.float32)
    im[:HZ] = ramp(p['sky'], HZ)[:, None]
    yy, xx = np.mgrid[0:HZ, 0:W].astype(np.float32)
    sx, sy = p['sun']
    d = np.hypot((xx - sx) * .75, yy - sy)
    glow = np.exp(-d / 330)[..., None] * p.get('glow', .7)
    im[:HZ] = im[:HZ] * (1 - glow) + rgb(p['light']) * glow
    c = np.clip(clouds(rng) * 2.1 - .12, 0, 1)[..., None] * np.clip((yy - 220) / 400, 0, 1)[..., None] * .5
    im[:HZ] = im[:HZ] * (1 - c) + rgb(p['cloud']) * c
    if p.get('disc'):
        m = np.clip(p['disc'] - np.hypot(xx - sx, yy - sy), 0, 1.5)[..., None] / 1.5
        im[:HZ] = im[:HZ] * (1 - m) + rgb(p['disc_c']) * m
    # Far ranges to near: each darker and lower, with mist gathering at the water.
    for k in range(4):
        far = k / 3
        top = HZ - (205 - 48 * k) * p.get('hill', 1) - noise1(rng, W, 3 + k, 7, .47) * (62 - 9 * k)
        side = np.linspace(-1, 1, W) * (1 if k % 2 else -1)
        top += (30 + 55 * far) * (1 - side) * .9 * far
        col = rgb(p['hills'][0]) * (1 - far) + rgb(p['hills'][1]) * far
        cover = np.clip(yy - top[None], 0, 1.4)[..., None] / 1.4
        mist = np.clip((yy - top[None]) / (HZ - top[None] + 1), 0, 1)[..., None] ** 1.5 * .78
        hill = col * (1 - mist) + rgb(p['mist']) * mist
        im[:HZ] = im[:HZ] * (1 - cover) + hill * cover
    # Water mirrors the sky, darkens toward the viewer, and is broken up by ripples that grow with nearness.
    n = H - HZ
    dep = np.linspace(0, 1, n)
    src = np.clip(HZ - 1 - (np.arange(n) * 1.25).astype(int), 0, HZ - 1)
    blur = np.asarray(Image.fromarray(np.clip(im[:HZ], 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)), np.float32)
    ref = blur[src]
    wat = ref * (.62 - .3 * dep[:, None, None]) + rgb(p['sea'])[None, None] * (.38 + .3 * dep[:, None, None])
    rip = np.zeros((n, W), np.float32)
    for i, (rw, rh) in enumerate(((90, 100), (190, 175), (420, 300))):
        g = Image.fromarray((rng.random((rh, rw)) * 255).astype('uint8')).resize((W, n), Image.BICUBIC)
        rip += (np.asarray(g, np.float32) / 255 - .5) / (i + 1)
    wat += rip[..., None] * (10 + 26 * dep[:, None, None])
    wx = np.arange(W)[None] - sx
    path = np.exp(-(wx / (70 + 200 * dep[:, None])) ** 2) * np.clip(rip * 1.7 + .5, 0, 1) * p.get('path', .55)
    wat = wat * (1 - path[..., None]) + rgb(p['light']) * path[..., None]
    im[HZ:] = wat
    im[HZ - 1:HZ + 2] = im[HZ - 1:HZ + 2] * .6 + rgb(p['mist']) * .4
    img = Image.fromarray(np.clip(im, 0, 255).astype('uint8'))
    img = SUBJECTS[p['subject']](img, p)
    a = np.asarray(img, np.float32) + rng.normal(0, 3.2, (H, W, 1))
    img = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    img.save(f'{OUT}/{slug}.webp', quality=80, method=5)
    cx = int(np.clip(p['at'], 415, W - 415))
    img.crop((cx - 415, 0, cx + 415, H)).resize((900, 1301), Image.LANCZOS).save(f'{OUT}/{slug}-m.webp', quality=78, method=5)
    return slug


def lay(img, draw, base, strength=.5, below=230):
    """Draw a subject on a 2x layer, then add its broken reflection in the water below `base`."""
    s = 2
    layer = Image.new('RGBA', (W * s, H * s))
    draw(ImageDraw.Draw(layer), s, layer)
    layer = layer.resize((W, H), Image.LANCZOS)
    a = np.asarray(layer).copy()
    refl = np.zeros_like(a)
    rows = np.arange(base, min(H, base + below))
    refl[rows] = a[np.clip(base - (rows - base) - 1, 0, H - 1)]
    rng = np.random.default_rng(4)
    for r in rows:
        refl[r] = np.roll(refl[r], int(rng.normal(0, 1 + (r - base) * .035)), 0)
        refl[r, :, 3] = refl[r, :, 3] * strength * (1 - (r - base) / below)
    out = img.convert('RGBA')
    out.alpha_composite(Image.fromarray(refl).filter(ImageFilter.GaussianBlur(1.6)))
    out.alpha_composite(layer)
    return out.convert('RGB')


def shaded(layer, poly, c0, c1, s, vertical=False):
    """Fill a polygon with a soft gradient from c0 to c1."""
    xs, ys = [p[0] * s for p in poly], [p[1] * s for p in poly]
    x0, y0, x1, y1 = int(min(xs)), int(min(ys)), int(max(xs)) + 1, int(max(ys)) + 1
    m = Image.new('L', (x1 - x0, y1 - y0))
    ImageDraw.Draw(m).polygon([(x - x0, y - y0) for x, y in zip(xs, ys)], fill=255)
    n = (y1 - y0) if vertical else (x1 - x0)
    g = ramp([(0, c0), (1, c1)], n).astype('uint8')
    g = np.repeat(g[:, None], x1 - x0, 1) if vertical else np.repeat(g[None], y1 - y0, 0)
    layer.paste(Image.fromarray(g), (x0, y0), m)


def curve(a, b, bulge, n=40):
    t = np.linspace(0, 1, n)
    dx, dy = b[0] - a[0], b[1] - a[1]
    ln = np.hypot(dx, dy)
    k = np.sin(t * np.pi) * bulge
    return [(a[0] + dx * u - dy / ln * v, a[1] + dy * u + dx / ln * v) for u, v in zip(t, k)]


def sail(img, p):
    x, b, z = p['at'], HZ + 62, p.get('size', 1)
    P = lambda dx, dy: (x + dx * z, b + dy * z)
    c = p['sail']

    def draw(d, s, layer):
        main = curve(P(-6, -372), P(-112, -44), 13) + [P(-6, -40)]
        jib = curve(P(8, -340), P(118, -30), -15) + [P(14, -34)]
        shaded(layer, main, c[1], c[0], s)
        shaded(layer, jib, c[0], c[2], s)
        shaded(layer, [P(-2.4, -388), P(2.4, -388), P(3, -14), P(-3, -14)], '#C9A66B', '#7E6238', s)
        shaded(layer, [P(-114, -42), P(-4, -38), P(-4, -33), P(-114, -38)], '#A98A55', '#8A6D3E', s)
        shaded(layer, [P(-52, -30), P(34, -30), P(48, -16), P(-62, -16)], '#F7F3EA', '#C9CCD6', s)
        hull = curve(P(-140, -18), P(152, -24), 5) + curve(P(152, -24), P(104, 3), -5) + [P(-112, 3)]
        shaded(layer, hull, '#FBF8F1', '#B7BCCB', s)
        shaded(layer, [P(-123, -5), P(118, -5), P(104, 3), P(-112, 3)], '#3C5288', '#26365E', s)
    return lay(img, draw, int(b + 3), .55, 250)


def villa(img, p):
    x, b, z = p['at'], HZ + 88, p.get('size', 1)
    wall, lit = p['wall'], p['lit']

    def draw(d, s, layer):
        R = lambda x0, y0, x1, y1: [(x + x0 * z, b + y0 * z), (x + x1 * z, b + y0 * z), (x + x1 * z, b + y1 * z), (x + x0 * z, b + y1 * z)]

        def arch(cx, w, h):
            t = np.linspace(np.pi, 0, 40)
            top = [(x + (cx + w / 2 * np.cos(u)) * z, b + (-h + w / 2 - w / 2 * np.sin(u)) * z) for u in t]
            return top + [(x + (cx + w / 2) * z, b - 12 * z), (x + (cx - w / 2) * z, b - 12 * z)]
        shaded(layer, R(-420, -178, -160, -12), wall[1], wall[0], s)
        shaded(layer, R(160, -178, 420, -12), wall[1], wall[2], s)
        shaded(layer, R(-190, -262, 190, -12), wall[0], wall[1], s)
        for r in (R(-428, -186, -190, -178), R(190, -186, 428, -178), R(-198, -271, 198, -262)):
            shaded(layer, r, '#FFFDF6', wall[1], s)
        for cx, w, h in ((-110, 82, 196), (0, 92, 214), (110, 82, 196), (-300, 62, 138), (300, 62, 138)):
            shaded(layer, arch(cx, w + 12, h + 6), wall[2], wall[1], s)
            shaded(layer, arch(cx, w, h), lit[1], lit[0], s, True)
            for f in (-.18, .18):
                shaded(layer, R(cx + w * f - 1.2, -h + w * .12, cx + w * f + 1.2, -12), '#6B4E2C', '#6B4E2C', s)
            shaded(layer, R(cx - w / 2, -h + w / 2 - 1.2, cx + w / 2, -h + w / 2 + 1.2), '#6B4E2C', '#6B4E2C', s)
        shaded(layer, R(-520, -12, 520, 4), '#F6F0E3', wall[2], s, True)
        for cx, h in ((-478, 150), (-450, 190), (456, 182), (486, 140)):  # cypresses
            pts = [(x + (cx + 13 * np.sin(u * np.pi) ** .8 * sg) * z, b + (-12 - h * (1 - u)) * z) for sg, us in ((1, np.linspace(0, 1, 24)), (-1, np.linspace(1, 0, 24))) for u in us]
            shaded(layer, pts, p['tree'], '#1E2C3E', s)
    return lay(img, draw, int(b + 4), .6, 240)


def stones(img, p):
    x, b, z = p['at'], HZ + 150, p.get('size', 1)
    rows = [(150, 62, 0), (122, 52, 6), (98, 44, -5), (74, 36, 4), (54, 28, -3), (36, 20, 2)]
    cols = p['stone']

    def draw(d, s, layer):
        y = b + 8
        for i, (w, h, off) in enumerate(rows):
            w, h, off = w * z, h * z, off * z
            n = int(2 * w * s)
            hh = int(2 * h * s * .5)
            yy, xx = np.mgrid[0:hh, 0:n].astype(np.float32)
            u, v = (xx / n * 2 - 1), (yy / hh * 2 - 1)
            r = np.abs(u) ** 2.35 + np.abs(v) ** 2.2
            nz = np.sqrt(np.clip(1 - np.clip(r, 0, 1), 0, 1))
            lit = np.clip(.42 + .5 * (-u * .5 - v * .72 + nz * .45), .16, 1.12)
            base = rgb(cols[i % len(cols)])
            tex = np.asarray(Image.fromarray((np.random.default_rng(i).random((hh // 5 + 2, n // 5 + 2)) * 255).astype('uint8')).resize((n, hh), Image.BICUBIC), np.float32) / 255
            col = np.clip(base[None, None] * lit[..., None] * (.93 + .14 * tex[..., None]), 0, 255)
            alpha = np.clip((1 - r) * hh * .3, 0, 1) * 255
            tile = Image.fromarray(np.dstack([col, alpha]).astype('uint8'), 'RGBA')
            layer.alpha_composite(tile, (int((x + off - w) * s), int(y * s - hh)))
            y -= h * .93
    return lay(img, draw, int(b), .42, 190)


SUBJECTS = {'sail': sail, 'villa': villa, 'stones': stones}
DAWN = dict(sky=[(0, '#FBF7EE'), (.45, '#F0ECE8'), (.75, '#D5DAEA'), (1, '#B9C6E4')], light='#FFF0D2', cloud='#FFF9EE', hills=('#AEBCDC', '#7A8DBD'), mist='#E3E3EC', sea='#5C78B8')
BLUE = dict(sky=[(0, '#F7F7F5'), (.45, '#DFE7F3'), (.8, '#B7CAE9'), (1, '#A3BBE3')], light='#FFFBEF', cloud='#FFFFFF', hills=('#A2B7DD', '#5F7AB5'), mist='#D9E3F2', sea='#4568AE')
GOLD = dict(sky=[(0, '#F9F6F0'), (.4, '#EDE4DE'), (.72, '#EBCFB2'), (1, '#F2C48C')], light='#FFE0A0', cloud='#FBEBD2', hills=('#B5A9BE', '#6F75A0'), mist='#EBCDB0', sea='#6377AD')
DUSK = dict(sky=[(0, '#F4F2F2'), (.4, '#DAD9E8'), (.75, '#B4B4D8'), (1, '#D9BCC6')], light='#FFDDBB', cloud='#EFE0E4', hills=('#9FA2CB', '#575F98'), mist='#CDBFD3', sea='#48599A')
SAIL_B, SAIL_W = ('#8FA3D4', '#6079B6', '#B9C5E4'), ('#FFFFFF', '#D3DAEA', '#EEF0F6')
WALL, LIT = ('#F3EBDC', '#DDD2C2', '#B3A9A6'), ('#FFD88C', '#DE9A48')
STONE = ['#F0E6D2', '#E4DACA', '#EFE7D8', '#A7B4D2', '#D9D5D0', '#7C90BE']
SCENES = {
    'loan-against-equity': dict(DAWN, seed=11, sun=(620, 640), subject='sail', at=1500, sail=SAIL_B, size=.8),
    'portfolio-line-of-credit': dict(DUSK, seed=23, sun=(520, 700), subject='villa', at=1480, wall=WALL, lit=LIT, tree='#3C4E63', size=.86),
    'margin-loans': dict(BLUE, seed=31, sun=(760, 560), subject='stones', at=1500, stone=STONE, path=.35, size=1),
    'loan-against-portfolio': dict(GOLD, seed=47, sun=(640, 742), subject='sail', at=1490, sail=SAIL_B, disc=30, disc_c='#FFF6DC', size=.8),
    'loan-against-investments': dict(DAWN, seed=59, sun=(560, 610), subject='villa', at=1480, wall=WALL, lit=LIT, tree='#5B7188', size=.86),
    'box-spread-lending': dict(BLUE, seed=67, sun=(700, 520), subject='sail', at=1505, sail=SAIL_W, path=.4, size=.8),
    'box-spread-loan': dict(DUSK, seed=83, sun=(680, 720), subject='stones', at=1500, stone=STONE, size=1),
}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    pick = sys.argv[1:] or list(SCENES)
    with ProcessPoolExecutor(3) as ex:
        print(*ex.map(scene, pick, [SCENES[k] for k in pick]))
