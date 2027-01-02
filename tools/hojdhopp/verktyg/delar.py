"""Delar hojarna fran garaget i kaross och tva hjul. Kors: python3 verktyg/delar.py ../../docs/mc2/hojar"""
import sys, json
sys.path.insert(0, sys.argv[1]); sys.dont_write_bytecode = True
import hojar, rita
from PIL import Image
real = rita.Bike.wheel
caught = []; inside = False
def catch(orig, method=False):
    def f(b, *a, **k):
        global inside
        if inside: return orig(b, *a, **k)
        inside = True
        w = rita.Bike(); orig(w, *a, **k); inside = False
        x = a[0]; y = 50 if orig.__name__ == 'star_wheel' else a[1]
        outer = a[1] if orig.__name__ == 'star_wheel' else a[2]
        caught.append((x, y, outer, w.pixels))
    return f
rita.Bike.wheel = catch(real); hojar.star_wheel = catch(hojar.star_wheel); hojar.knobbly = catch(hojar.knobbly)
# SMC:n och GSX-R:en ritar ekrarna for sig, sa de maste flyttas over till hjulen.
def route(orig, spoke):
    def f(b, pts, *a, **k):
        if not inside and spoke(a) and caught:
            x, y, r, p = min(caught, key=lambda c: abs(c[0]-pts[0][0]))
            w = rita.Bike(); w.pixels = p; w.depths = {q: 0 for q in p}; return orig(w, pts, *a, **k)
        return orig(b, pts, *a, **k)
    return f
rita.Bike.line = route(rita.Bike.line, lambda a: a[0] == '#e0642a')
rita.Bike.tube = route(rita.Bike.tube, lambda a: len(a) > 2 and a[0] == 1.5 and a[1] == '#30384a' and a[2] == 3)
def pack(im):
    """Farglista och par av [antal, farg]. 0 ar genomskinligt. Inga bildadresser, sa inget kan blockeras."""
    pal, runs = {}, []
    for r, g, b, a in im.getdata():
        k = 0 if not a else pal.setdefault('%02x%02x%02x' % (r, g, b), len(pal) + 1)
        if runs and runs[-1][1] == k: runs[-1][0] += 1
        else: runs.append([1, k])
    return dict(w=im.width, h=im.height, p=' '.join(pal), d=' '.join(f'{n} {k}' for n, k in runs))
def png(pix, w, h, ox=0, oy=0):
    im = Image.new('RGBA', (w, h))
    for (x, y), c in pix.items():
        if 0 <= x-ox < w and 0 <= y-oy < h: im.putpixel((x-ox, y-oy), (*c, 255))
    return im, pack(im)
B = dict(smc=hojar.ktm, bandit=lambda: hojar.bandit('#2f4fd0', '#1e3390', '#c9d6ff'), chopper=hojar.chopper, cafe=hojar.cafe, gs1000=hojar.gs_1000, exc=hojar.exc, crf=hojar.crf, gsxr=hojar.gsxr, moped=hojar.crescent)
out = {}; sheet = Image.new('RGB', (3*480, 3*256), (120, 140, 160))
for n, (k, f) in enumerate(B.items()):
    caught.clear(); b = f(); im, body = png(b.pixels, 120, 64)
    ws = []
    for x, y, r, p in sorted(caught, key=lambda c: c[0]):
        wi, d = png(p, 41, 41, x-20, y-20); ws.append(dict(x=x, y=y, r=r, img=d))
    assert len(ws) == 2, (k, len(ws))
    out[k] = dict(body=body, wheels=ws); print(k, [(w['x'], w['y'], w['r']) for w in ws])
    s = im.resize((480, 256), 0); sheet.paste(s, ((n%3)*480, n//3*256), s)
sheet.save('/tmp/body.png')
open('src/sprites.js', 'w').write('// Skapad av verktyg/delar.py. Andra inte for hand.\nexport const SPRITES = '+json.dumps(out)+'\n')
