"""Verktyg för pixelhojarna: ritar mjuka former i åtta gångers storlek och gör hela pixlar av dem.

Varje del får också ett djup, som blir en egen bild. Rummet snett uppifrån läser den (room/thick.ts):
  1-8     delen är solid och går så många pixlar in i bilden
  101-108 delen är ett rör som finns på båda sidor, med det bortre så många pixlar in
  0       bara det som syns från sidan, till exempel ekrar
"""
import math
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
    """Ett rör på var sida om hojen."""
    return 100 + depth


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

    def wheel(self, x, y, outer, rim, color, depth=4, spokes=0, cast=0, arm=None, disc=0, disc_color=STEEL):
        """x och y är pixeln i navets mitt. Mellan ekrarna är det tomt."""
        x, y = x + 0.5, y + 0.5
        for j in range(H):
            for i in range(W):
                far = math.hypot(i + 0.5 - x, j + 0.5 - y)
                if far > outer:
                    continue
                angle = math.atan2(j + 0.5 - y, i + 0.5 - x)
                if far > rim + 1:
                    up = -math.sin(angle + 0.5)
                    tone = 1.45 if far > outer - 1.1 and up > 0.35 else 1.18 if far < rim + 2 and up < -0.3 else 1
                    self.pixels[i, j], self.depths[i, j] = shade(TYRE, tone), depth
                elif far > rim + 0.02:
                    self.pixels[i, j], self.depths[i, j] = shade(color, 1.25 if math.sin(angle - 0.6) < -0.2 else 0.9), 0
        for k in range(spokes):
            a = 2 * math.pi * k / spokes + 0.13
            self.line([(x + math.cos(a) * 2, y + math.sin(a) * 2), (x + math.cos(a) * (rim - 0.6), y + math.sin(a) * (rim - 0.6))], '#6f7c94')
        for k in range(cast):
            a = 2 * math.pi * k / cast - math.pi / 2
            self.tube([(x, y), (x + math.cos(a) * rim, y + math.sin(a) * rim)], 1.9, arm or color, 0, light=1.15, dark=0.85)
        if disc:
            ring = self.disc(x, y, disc, disc_color, 0, light=1.15, dark=0.8)
            self.paint([p for p in ring if (p[0] * 2 + p[1]) % 5 == 0], '#59657a')
        self.disc(x, y, 1.9, CHROME, 0)

    def lamp(self, x, y, width, height, shell, depth=4, length=5):
        """Strålkastaren från sidan: en kupa som smalnar av bakåt, en blank ring och ett buktigt glas."""
        middle = y + height / 2
        half = height / 2 + 0.4
        self.shape([(x, middle - half), (x, middle + half), (x - length * 0.6, middle + half * 0.75), (x - length, middle + half * 0.2),
                    (x - length, middle - half * 0.2), (x - length * 0.6, middle - half * 0.8)], shell, depth, curved=False)
        self.rect(x - 1, y, 1, height, CHROME, depth)
        self.paint([(x - 1, y)], SHINE)
        for i in range(width):
            size = max(1, math.floor(height / 2 * math.sqrt(1 - (i / width) ** 2) + 0.5))
            top = y + height // 2 - size if height % 2 == 0 else y + (height - 2 * size + 1) // 2
            tall = 2 * size if height % 2 == 0 else 2 * size - 1
            self.rect(x + i, top, 1, tall, LENS, depth)
            self.paint([(x + i, top)], '#fff8e0')
            if tall > 2:
                self.paint([(x + i, top + tall - 1)], '#dcbf78')

    def save(self, name, recolor=None):
        picture, depth = Image.new('RGBA', (W, H)), Image.new('L', (W, H))
        for (x, y), color in self.pixels.items():
            if 0 <= x < W and 0 <= y < H:
                picture.putpixel((x, y), (*(recolor(color) if recolor else color), 255))
                depth.putpixel((x, y), self.depths[x, y])
        picture.save(OUT / f'{name}.png', optimize=True)
        (OUT / 'djup').mkdir(exist_ok=True)
        depth.save(OUT / 'djup' / f'{name}.png', optimize=True)
