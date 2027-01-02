"""Ritar bilderna till KONtrollförlust och Luftslangen i konsolens meny. Kör: python3 verktyg/rutor.py (kräver Pillow).

Bilden till Hojdhopp är en skärmdump av spelet.
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

PUBLIC = Path(__file__).resolve().parents[3] / 'frontend/public/sprites'
W, H = 240, 135


def cones():
    im = Image.new('RGB', (W, H), '#6fc3ee')
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 40], fill='#9ad8f5')
    for i in range(9):
        d.rectangle([i * 30 - 8, 62 - i * 7 % 17, i * 30 + 18, 100], fill='#3f7f8a')
    d.rectangle([0, 96, W, H], fill='#4a566e')
    d.rectangle([0, 96, W, 97], fill='#8b98ae')
    for i in range(6):
        d.rectangle([i * 46 + 6, 118, i * 46 + 28, 120], fill='#ffffff')
    for x in (34, 186, 204):
        for j in range(22):
            w = 1 + j * 0.3
            d.rectangle([x - w, 86 + j, x + w, 86 + j], fill='#ffffff' if 8 < j < 13 else '#f47b20')
        d.rectangle([x - 9, 107, x + 9, 109], fill='#d9541c')
    bike = Image.open(PUBLIC / 'mc/suzuki-gs-550-1978.png').convert('RGBA').rotate(9, Image.NEAREST, expand=True)
    im.paste(bike, (58, 12), bike)
    return im


def snake():
    im = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(im)
    size = 15
    for y in range(9):
        for x in range(16):
            d.rectangle([x * size, y * size, x * size + 14, y * size + 14], fill='#26324a' if (x + y) % 2 else '#2b3853')
    body = [(10, 4), (9, 4), (8, 4), (7, 4), (7, 5), (7, 6), (6, 6), (5, 6), (4, 6), (4, 5), (4, 4), (4, 3), (3, 3), (2, 3)]
    for i, (x, y) in enumerate(body):
        d.rectangle([x * size + 1, y * size + 1, x * size + 13, y * size + 13], fill='#c93a32' if i else '#f0644a')
        d.rectangle([x * size + 4, y * size + 3, x * size + 10, y * size + 5], fill='#e8685a' if i else '#ffd2c8')
    x, y = 13 * size + 7, 4 * size + 7
    d.polygon([(x + math.cos(a * math.pi / 3) * 7, y + math.sin(a * math.pi / 3) * 7) for a in range(6)], fill='#aab6c6')
    d.ellipse([x - 3, y - 3, x + 3, y + 3], fill='#26324a')
    return im


if __name__ == '__main__':
    out = PUBLIC / 'konsol'
    out.mkdir(exist_ok=True)
    for name, draw in (('kontrollforlust', cones), ('luftslangen', snake)):
        draw().quantize(64).save(out / f'{name}.png', optimize=True)
