"""Verktyg för pixelhojarna: ritar mjuka former i åtta gångers storlek och gör hela pixlar av dem.

Varje del får också ett djup, som blir en egen bild. Rummet snett uppifrån läser den (room/thick.ts).
Djupet räknas i pixlar, och delen ligger alltid mitt på hojen:
  6            delen är solid och sex pixlar bred
  both(6)      ett rör på var sida om hojen, sex pixlar från mitten
round() gör en del rund, så att den är tunnare upptill än på mitten.
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

W, H, SCALE = 120, 64, 8
OUT = Path(__file__).resolve().parents[3] / 'frontend/public/sprites/mc'

TYRE, RUBBER, BLACK, IRON = '#262d3d', '#333c50', '#2f384c', '#4a566d'
STEEL, CHROME, SHINE, LENS = '#8b98ae', '#bcc7d7', '#f1f6fc', '#ffe9a8'


def rgb(color):
    return tuple(int(color[i:i + 2], 16) for i in (1, 3, 5))


def shade(color, factor):
    return tuple(min(255, int(c * factor)) for c in rgb(color))


def both(depth):
    """Ett rör på var sida om hojen, så här långt från mitten."""
    return (depth, depth - 1)


def smooth(points, closed=True, steps=10):
    """En mjuk kurva genom punkterna."""
    n = len(points)
    result = []
    for i in range(n if closed else n - 1):
        p = [points[(i + k) % n] if closed else points[max(0, min(n - 1, i + k))] for k in (-1, 0, 1, 2)]
        for s in range(steps):
            t = s / steps
            result.append(tuple(
                0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t ** 2
                       + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t ** 3) for a in (0, 1)))
    return result if closed else [*result, points[-1]]


class Bike:
    def __init__(self):
        self.pixels, self.depths = {}, {}

    def _mask(self, draw, share=0.5):
        big = Image.new('L', (W * SCALE, H * SCALE))
        draw(ImageDraw.Draw(big))
        small = big.resize((W, H), Image.BOX)
        return {(x, y) for y in range(H) for x in range(W) if small.getpixel((x, y)) >= 255 * share}

    def round(self, mask, half, top=0.35, bottom=0.75):
        """Buktar delen. half är halva bredden på mitten, top och bottom hur stor del av den som är kvar vid kanterna."""
        for x in {x for x, _ in mask}:
            rows = [y for i, y in mask if i == x]
            low, high = min(rows), max(rows)
            for y in rows:
                t = (y - low + 0.5) / (high - low + 1) * 2 - 1
                edge = top if t < 0 else bottom
                self.depths[x, y] = 2 * max(0.5, half * (edge + (1 - edge) * math.sqrt(1 - t * t)))

    def fill(self, mask, color, depth, light=1.28, dark=0.72):
        """Ljus överkant och mörk underkant, så att formen blir rund."""
        for x, y in mask:
            factor = light if (x, y - 1) not in mask else dark if (x, y + 1) not in mask else 1
            self.pixels[x, y] = shade(color, factor)
            self.depths[x, y] = depth

    def shape(self, points, color, depth=5, curved=True, **shading):
        outline = [(x * SCALE, y * SCALE) for x, y in (smooth(points) if curved else points)]
        mask = self._mask(lambda d: d.polygon(outline, fill=255))
        self.fill(mask, color, depth, **shading)
        return mask

    def disc(self, x, y, radius, color, depth=5, **shading):
        box = [(x - radius) * SCALE, (y - radius) * SCALE, (x + radius) * SCALE, (y + radius) * SCALE]
        mask = self._mask(lambda d: d.ellipse(box, fill=255))
        self.fill(mask, color, depth, **shading)
        return mask

    def rect(self, x, y, width, height, color, depth=5):
        for j in range(height):
            for i in range(width):
                self.pixels[x + i, y + j] = rgb(color)
                self.depths[x + i, y + j] = depth

    def paint(self, points, color):
        """Färg på det som redan finns, utan att ändra formen eller djupet."""
        for point in points:
            if point in self.pixels:
                self.pixels[point] = rgb(color)

    def patch(self, points, color, light=1.2, dark=0.85):
        """Ett lackerat fält. Det följer formen under och får samma djup."""
        outline = [(x * SCALE, y * SCALE) for x, y in points]
        mask = {p for p in self._mask(lambda d: d.polygon(outline, fill=255)) if p in self.pixels}
        for x, y in mask:
            self.pixels[x, y] = shade(color, light if (x, y - 1) not in mask else dark if (x, y + 1) not in mask else 1)
        return mask

    def line(self, points, color, depth=0, curved=False):
        """En pixel bred, utan trappsteg som är dubbla."""
        points = smooth(points, closed=False) if curved else points
        done = []
        for (x0, y0), (x1, y1) in zip(points, points[1:]):
            n = max(1, math.ceil(max(abs(x1 - x0), abs(y1 - y0)) * 2))
            for i in range(n + 1):
                pixel = (math.floor(x0 + (x1 - x0) * i / n), math.floor(y0 + (y1 - y0) * i / n))
                if not done or done[-1] != pixel:
                    done.append(pixel)
        clean = [p for i, p in enumerate(done) if not (
            0 < i < len(done) - 1 and abs(done[i - 1][0] - done[i + 1][0]) == 1 and abs(done[i - 1][1] - done[i + 1][1]) == 1)]
        for x, y in clean:
            if 0 <= x < W and 0 <= y < H:
                self.pixels[x, y] = rgb(color)
                self.depths[x, y] = depth
        return clean

    def tube(self, points, width, color, depth=0, curved=False, light=1.35, dark=0.7):
        points = smooth(points, closed=False) if curved else points
        big = [(x * SCALE, y * SCALE) for x, y in points]
        radius = width * SCALE / 2

        def draw(d):
            d.line(big, fill=255, width=round(width * SCALE), joint='curve')
            for x, y in (big[0], big[-1]):
                d.ellipse([x - radius, y - radius, x + radius, y + radius], fill=255)
        mask = self._mask(draw, 0.45)
        self.fill(mask, color, depth, light, dark)
        return mask

    def fork(self, top, axle, width, color, depth=5):
        """Ett gaffelben. Ljuset ligger längs framkanten hela vägen, inte bara på trappstegen."""
        mask = self.tube([top, axle], width, color, both(depth), light=1, dark=1)
        for x, y in mask:
            if (x + 1, y) not in mask:
                self.pixels[x, y] = shade(color, 0.72)
            elif (x - 1, y) not in mask:
                self.pixels[x, y] = shade(color, 1.4)

    def arc(self, x, y, radius, start, end, width, color, depth, **shading):
        """En båge runt navet, till exempel en skärm. Vinklarna är grader, 0 framåt och 90 uppåt."""
        points = [(x + 0.5 + math.cos(math.radians(a)) * radius, y + 0.5 - math.sin(math.radians(a)) * radius)
                  for a in range(start, end + 1, 3)]
        return self.tube(points, width, color, depth, **shading)

    def wheel(self, x, y, outer, rim, color, depth=4, band=1, spokes=0, spoke='#6f7c94', cast=0, arm=None, disc=0, disc_color=STEEL):
        """x och y är pixeln i navets mitt. rim är fälgens insida och band dess bredd. Mellan ekrarna är det tomt."""
        x, y = x + 0.5, y + 0.5
        if disc:
            ring = self.disc(x, y, disc, disc_color, 1, light=1.1, dark=0.85)
            self.paint([p for p in ring if (p[0] * 2 + p[1] * 3) % 7 == 0], '#59657a')
        for k in range(spokes):
            a = 2 * math.pi * k / spokes + 0.13
            self.line([(x + math.cos(a) * 1.5, y + math.sin(a) * 1.5), (x + math.cos(a) * (rim - 0.4), y + math.sin(a) * (rim - 0.4))], spoke, 1)
        for k in range(cast):
            a = 2 * math.pi * k / cast - math.pi / 2
            self.tube([(x, y), (x + math.cos(a) * rim, y + math.sin(a) * rim)], 1.9, arm or color, 2, light=1.15, dark=0.85)
        for j in range(H):
            for i in range(W):
                far = math.hypot(i + 0.5 - x, j + 0.5 - y)
                if not rim + 0.02 < far <= outer:
                    continue
                up = (y - j - 0.5) / far
                if far <= rim + band + 0.02:
                    inner = band > 1 and far < rim + 1
                    self.pixels[i, j] = shade(color, 0.72 if inner else 1.22 if up > 0.3 else 1)
                    self.depths[i, j] = max(0.5, depth * 0.6)
                    continue
                # Däcksidan är ljusast ute vid kanten, så att cirkeln syns mot mönstret.
                t = (far - rim - band) / (outer - rim - band)
                self.pixels[i, j] = shade(TYRE, 1.5 if t > 0.72 else 1.12 if t < 0.35 else 0.95)
                self.depths[i, j] = depth * (0.72 if t > 0.72 else 1)
        self.disc(x, y, 1.9, CHROME, depth + 1)

    def lamp(self, x, y, width, height, shell, length=5, ring=0, metal=CHROME):
        """Rund strålkastare från sidan: en kupa som smalnar av bakåt, en blank ring och ett buktigt glas.

        ring är ringens radie. Allt får det djup en rund sak har, så i rummet blir lyktan rund på riktigt.
        """
        middle, ring = y + height / 2, ring or height / 2 + 0.5

        def slab(i, radius, color, light=1.3, dark=0.7):
            rows = [j for j in range(H) if abs(j + 0.5 - middle) < radius]
            for j in rows:
                self.pixels[i, j] = shade(color, light if j == rows[0] else dark if j == rows[-1] else 1)
                self.depths[i, j] = 2 * max(0.5, math.sqrt(max(0, radius ** 2 - (j + 0.5 - middle) ** 2)))
        for k in range(length, 0, -1):
            slab(x - 1 - k, ring * math.sqrt(1 - (k / (length + 0.7)) ** 2), shell)
        slab(x - 1, ring + 0.3, metal, 1.4)
        for i in range(width):
            slab(x + i, (ring - 0.6) * math.sqrt(1 - (i / width) ** 2), LENS, 1.08, 0.86)

    def stickers(self, mask, colors, seed, size=5):
        """Klistermärken huller om buller: fläckar i olika färger med ljusa kanter."""
        dice = random.Random(seed)
        points = sorted(mask)
        spots = [(*dice.choice(points), dice.choice(colors)) for _ in range(max(1, len(points) // size))]
        for x, y in points:
            near = sorted(((x - i) ** 2 + ((y - j) * 1.2) ** 2, color) for i, j, color in spots)
            edge = len(near) > 1 and near[1][0] - near[0][0] < 0.9 and near[0][1] != near[1][1]
            self.pixels[x, y] = rgb('#eef2f8') if edge and dice.random() < 0.5 else rgb(near[0][1])

    def save(self, name, recolor=None):
        picture, depth = Image.new('RGBA', (W, H)), Image.new('RGB', (W, H))
        for (x, y), color in self.pixels.items():
            if 0 <= x < W and 0 <= y < H:
                picture.putpixel((x, y), (*(recolor(color) if recolor else color), 255))
                own = self.depths[x, y]
                outer, inner = own if isinstance(own, tuple) else (own / 2, 0)
                depth.putpixel((x, y), (round(outer * 10), round(inner * 10), 0))
        picture.save(OUT / f'{name}.png', optimize=True)
        (OUT / 'djup').mkdir(exist_ok=True)
        depth.save(OUT / 'djup' / f'{name}.png', optimize=True)
