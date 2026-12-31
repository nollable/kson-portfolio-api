"""Ritar alla hojar i garaget. Kör: python3 hojar.py (kräver Pillow).

Nav, fälgar och strålkastare måste ligga där databasen säger att de är (V20 och V22), annars hamnar ljuset och ekrarna fel.
"""
import math

from rita import BLACK, CHROME, IRON, RUBBER, SHINE, STEEL, Bike, both


def bars(b, stem, grip, height=0, color=CHROME, mirror=None):
    """Styret från sidan: ett rör från styrstången bakåt till handtaget."""
    if mirror:
        x, y = mirror
        b.line([(grip[0] + 5, grip[1]), (x + 2.5, y + 3)], CHROME, both(7))
        b.shape([(x, y), (x + 4, y), (x + 4, y + 3), (x, y + 3)], BLACK, both(7), curved=False)
        b.rect(x, y + 1, 1, 2, CHROME, both(7))
    b.tube([stem, ((stem[0] + grip[0]) / 2 + 1.5, min(stem[1], grip[1]) - height), (grip[0] + 4, grip[1] + 0.5)], 1.3, color, both(7), curved=True)
    b.tube([(grip[0] + 4, grip[1] + 0.5), (grip[0], grip[1] + 1)], 2, BLACK, both(7))


def four(b, metal, case, fins=SHINE):
    """Den luftkylda radfyran i Suzukihojarna."""
    b.shape([(42, 30), (52, 30), (52, 37), (42, 38)], IRON, 5, curved=False)  # Förgasarna.
    b.disc(47.5, 34, 2.6, STEEL, 5)
    b.shape([(52, 43), (52, 31), (55, 28), (67, 28), (70, 31), (69, 43)], metal, 6, curved=False)
    b.rect(54, 28, 14, 3, metal, 6)
    b.line([(54, 28.5), (68, 28.5)], fins, 6)
    for y in range(32, 43, 2):
        b.line([(52, y + 0.5), (69, y + 0.5)], fins, 6)
        b.line([(52, y + 1.5), (69, y + 1.5)], '#59657a', 6)
    b.shape([(42, 43), (69, 43), (71, 47), (69, 54), (64, 56), (46, 56), (41, 52)], case, 6, curved=False)
    b.disc(50, 49.5, 4.6, metal, 6)
    b.disc(50, 49.5, 2, case, 6)
    b.disc(63.5, 50, 4.2, metal, 6)
    b.disc(63.5, 50, 2.4, case, 6)
    b.paint([(63, 49), (49, 47)], SHINE)


def cradle(b, color=BLACK, end=16):
    """Ramen: balken under tanken, framröret och vaggan under motorn."""
    b.tube([(74, 20), (72, 34), (72, 52), (67, 57.5), (45, 57.5), (39, 50), (38, 30)], 1.6, color, both(5))
    b.tube([(74, 21), (56, 25), (max(30, end), 27), (end, 26)], 2, color, 5)


def shock(b, top, bottom, spring=CHROME):
    b.tube([top, bottom], 2.8, BLACK, both(6))
    steps = round(bottom[1] - top[1]) - 3
    for i in range(0, steps, 2):
        t = (i + 2) / (bottom[1] - top[1])
        x = top[0] + (bottom[0] - top[0]) * t
        b.rect(int(x - 1), int(top[1] + 2 + i), 3, 1, spring, both(6))


def gs(b, metal, case, color):
    """Det som alla tre GS har gemensamt, bakifrån och fram."""
    cradle(b, color)
    b.tube([(42, 49.5), (22.5, 50.5)], 2.2, color, both(5))
    four(b, metal, case)


def gs_1980():
    b = Bike()
    b.wheel(22, 50, 13.2, 9, CHROME, depth=4, cast=5, disc=0)
    b.wheel(90, 50, 13.2, 9, CHROME, depth=3, cast=5, disc=5)
    b.tube([(9, 43), (14, 36.5), (22, 34.8), (31, 37.5)], 2, CHROME, 4, curved=True)
    gs(b, STEEL, '#5d6a81', BLACK)
    b.tube([(69, 32), (74, 35), (74.5, 46), (70, 54.5), (60, 56.5), (44, 56.5)], 2, CHROME, both(5), curved=True)
    b.shape([(46, 55), (14, 50.5), (12, 52), (13, 54.5), (46, 58.5)], CHROME, both(6), curved=False)
    b.line([(14, 51.5), (45, 56)], SHINE, both(6))
    shock(b, (28, 28), (23.5, 49))
    b.shape([(34, 27), (48, 27), (46, 38), (38, 38)], BLACK, 5, curved=False)
    b.paint([(x, 30) for x in range(38, 45)], CHROME)
    seat(b)
    b.shape([(50, 25.5), (51, 20), (56, 15.5), (64, 14), (71, 15), (74, 19), (73, 26), (52, 26.5)], '#2c3346', 5, light=1.9)
    b.shape([(53, 24), (55.5, 19.5), (59, 18), (71, 17.5), (71, 24)], '#f2c23a', 5, curved=False, light=1, dark=1)
    b.shape([(55, 23), (57, 20), (59.5, 19), (70, 18.6), (70, 23)], '#2257c4', 5, curved=False, light=1.2, dark=0.85)
    b.paint([(x, 21) for x in (60, 61, 63, 64, 66, 67)], SHINE)
    tail(b, 10, 20)
    front(b, (75.5, 14), (90.5, 50.5), CHROME)
    fender(b, CHROME)
    b.lamp(84, 15, 3, 7, BLACK, length=6)
    b.rect(79, 23, 3, 2, '#f59a23', both(7))
    clocks(b)
    bars(b, (75, 12), (62, 9), 1, mirror=(67, 1))
    return b


def seat(b, end=14, color='#343d52'):
    b.shape([(end, 21), (end + 3, 18.5), (30, 18.5), (36, 21), (50, 22), (52, 26), (40, 27), (end + 2, 26)], color, 5, curved=False, light=1.45)
    b.line([(end + 2, 25.5), (50, 26.5)], CHROME, 5)


def tail(b, x, y):
    """Bakljuset från sidan: en låg kåpa med det röda glaset ytterst, och en blinkers på pinne."""
    b.shape([(x + 2, y), (x + 8, y - 1), (x + 8, y + 5), (x + 2, y + 5)], BLACK, 4, curved=False)
    b.rect(x, y + 1, 2, 4, '#d8263c', 4)
    b.rect(x + 1, y, 1, 1, '#ff6b78', 4)
    b.rect(x + 3, y + 6, 3, 2, '#f59a23', both(7))


def front(b, top, axle, color, width=2.6, gaiter=None):
    b.fork(top, axle, width, color, 6)
    if gaiter:
        for i in range(5):
            t = 0.2 + i * 0.075
            x, y = top[0] + (axle[0] - top[0]) * t, top[1] + (axle[1] - top[1]) * t
            b.tube([(x - 1, y), (x + 1.4, y - 0.5)], 1.5, gaiter, both(6))
    b.disc(axle[0], axle[1], 1.7, SHINE, both(6))


def fender(b, color, x=0, y=0):
    b.tube([(78 + x, 41 + y), (82 + x, 37 + y), (89 + x, 35 + y), (97 + x, 37 + y), (102 + x, 42 + y)], 2, color, 5, curved=True)


def clocks(b, x=77, y=10):
    b.shape([(x - 1, y), (x + 3, y + 1), (x + 3, y + 4), (x - 1, y + 4)], BLACK, 5, curved=False)
    b.rect(x - 1, y + 1, 1, 3, CHROME, 5)


def gs_1000():
    b = Bike()
    b.wheel(22, 50, 13.2, 9, CHROME, depth=4, spokes=12)
    b.wheel(90, 50, 13.2, 9, CHROME, depth=3, spokes=12, disc=5)
    b.tube([(9, 42), (14, 36.5), (22, 34.8), (31, 37.5)], 2, BLACK, 4, curved=True)
    gs(b, '#a2aec1', STEEL, BLACK)
    b.tube([(69, 32), (74, 35), (74.5, 46), (70, 54.5), (58, 56.5)], 2, IRON, both(5), curved=True)  # Slutröret är av.
    shock(b, (28, 28), (23.5, 49), '#f2c23a')
    b.rect(38, 31, 1, 2, '#e23a22', 5)
    b.rect(39, 33, 1, 3, '#f2c23a', 5)  # Kablarna hänger ute.
    seat(b, 15)
    tank = b.shape([(49, 26), (49.5, 20), (54, 15.5), (62, 14), (70, 14.5), (74, 18), (73.5, 24), (71, 27)], '#f5bd17', 5, light=1.25)
    b.paint([p for p in tank if p[1] >= 24], '#c98d08')
    b.line([(55, 19.5), (62, 19.5)], '#fff6cf', 5)
    tail(b, 11, 20)
    front(b, (75.5, 14), (90.5, 50.5), CHROME)
    fender(b, BLACK)
    b.lamp(83, 15, 4, 7, CHROME, length=6)
    clocks(b)
    bars(b, (75, 12), (62, 9), 1, mirror=(67, 1))
    return b


def cafe():
    b = Bike()
    b.wheel(22, 50, 13.2, 9, IRON, depth=4, spokes=12, disc=4, disc_color='#c9a987')
    b.wheel(90, 50, 13.2, 9, IRON, depth=4, spokes=12, disc=5, disc_color='#c9a987')
    gs(b, '#5b677e', '#39445a', BLACK)
    b.tube([(69, 32), (74, 35), (74.5, 46), (70, 55), (58, 57), (40, 57)], 2.2, '#77839a', both(5), curved=True)
    b.shape([(42, 55), (20, 52.5), (17, 54.5), (18, 57), (42, 59)], '#59657b', both(6), curved=False)
    b.tube([(38, 46), (28, 27)], 1.6, BLACK, both(5))
    shock(b, (29, 28), (23.5, 49), STEEL)
    # Batterilådan i den öppna ramtriangeln.
    b.shape([(37, 29), (45, 29), (43, 38), (38, 38)], '#465268', 4, curved=False)
    b.shape([(17, 20.5), (20, 18), (26, 18.5), (30, 21.5), (49, 22.5), (50, 26), (20, 25.5)], '#333c50', 5, curved=False, light=1.6)
    for x in range(31, 48, 4):
        b.rect(x, 23, 1, 3, '#262d3d', 5)  # Sömmarna.
    b.rect(16, 21, 1, 3, '#d8263c', 3)
    tank = b.shape([(48, 26), (49, 21), (54, 15.5), (61, 13.5), (69, 14), (73.5, 18), (73, 26)], '#7c4526', 5, light=1.5)
    b.paint([p for p in tank if p[1] >= 24], '#53290f')
    b.line([(54, 18.5), (59, 16.5), (66, 16.5)], '#b9774a', 5)
    front(b, (75.5, 15), (90.5, 50.5), '#59657b', gaiter=BLACK)
    b.lamp(82, 16, 3, 6, BLACK, length=6)
    b.disc(77.5, 12.5, 1.9, CHROME, 4)
    b.tube([(76, 14.5), (71, 12.5), (66, 13)], 1.3, STEEL, both(7))
    b.tube([(68, 12.7), (63.5, 13.2)], 2, BLACK, both(7))
    return b


def bandit(paint, low, high):
    b = Bike()
    b.wheel(22, 50, 13.2, 9, STEEL, depth=5, cast=3, arm='#7d8aa0', disc=3)
    b.wheel(90, 50, 13.2, 9, STEEL, depth=4, cast=3, arm='#7d8aa0', disc=5.4, disc_color='#a3afc1')
    b.tube([(41, 50), (22.5, 50.5)], 3, STEEL, both(5))
    cradle(b, '#39445a', 40)
    four(b, '#69768e', '#39445a', '#a3afc1')
    b.tube([(70, 34), (74.5, 37), (74.5, 48), (70, 55.5), (58, 57), (44, 56)], 2, '#a9755a', both(5), curved=True)
    b.shape([(45, 54.5), (17, 45), (14, 46), (15, 50), (44, 58.5)], CHROME, 3, curved=False)
    b.line([(17, 46.5), (44, 55.5)], SHINE, 3)
    b.shape([(34, 27), (48, 27), (44, 40), (40, 42)], '#39445a', 5, curved=False)
    # Bakdelen och sadeln.
    b.shape([(11, 17.5), (30, 21), (50, 26), (50, 31), (42, 32), (30, 27), (13, 20.5)], paint, 5, curved=False)
    b.shape([(10, 15.5), (24, 15.5), (30, 20), (50, 23.5), (50, 26.5), (38, 26), (26, 21), (11, 18)], '#2f384c', 5, curved=False, light=1.5)
    b.shape([(9, 18), (14, 19), (16, 21.5), (12, 21)], '#d8263c', 4, curved=False)
    b.shape([(49, 26.5), (50, 20), (55, 15), (62, 13.6), (69, 15), (74, 19), (74, 27), (58, 28)], paint, 5, light=1.35)
    b.line([(56, 18.5), (64, 17.5)], high, 5)
    b.fork((77, 20), (90.5, 50.5), 2.8, STEEL, 6)
    b.disc(90.5, 50.5, 1.8, '#d5a637', both(6))
    # Halvkåpan och rutan.
    b.shape([(73, 16), (75, 10), (78, 9), (86, 17.5), (84, 19)], '#6d8fa3', 4, curved=False, light=1.7, dark=1)
    fairing = b.shape([(66, 24), (72, 17.5), (80, 16.5), (87, 18.5), (90.5, 22), (89, 26), (83, 32), (77, 36), (70, 33)], paint, 6, light=1.35)
    b.paint([p for p in fairing if p[1] > 30], low)
    b.line([(72, 27.5), (84, 24.5)], high, 6)
    fender(b, paint, 0, 0)
    b.fork((87, 41), (90.5, 50.5), 2.8, STEEL, 6)
    b.disc(90.5, 50.5, 1.8, '#d5a637', both(6))
    # Lyktan ligger inne i kåpan, så från sidan syns bara glasets kant.
    for i, (top, tall) in enumerate(((20, 5), (20, 5), (21, 4), (22, 2))):
        b.rect(86 + i, top, 1, tall, '#ffe9a8', 5)
        b.paint([(86 + i, top)], '#fff8e0')
    b.rect(80, 21, 3, 2, '#f59a23', both(7))
    bars(b, (74, 14), (64, 12), 0, color='#59657b', mirror=(70, 7))
    return b


def twin(b, x, y, metal, dark):
    """V-tvåan: två cylindrar med kylflänsar i 45 grader ovanpå ett runt vevhus."""
    for lean in (-1, 1):
        for i in range(12):
            cx = x + lean * (3.5 + i * 0.62)
            b.line([(cx - 4.5, y - 4.5 - i), (cx + 4.5, y - 4.5 - i)], metal if i % 2 else dark, 5)
        top = x + lean * 11.4
        b.shape([(top - 5, y - 19), (top + 5, y - 19), (top + 5, y - 15.6), (top - 5, y - 15.6)], CHROME, 5, curved=False)
    b.shape([(x - 9, y - 4), (x + 9, y - 4), (x + 11, y + 1), (x + 8, y + 6), (x - 9, y + 6), (x - 12, y + 1)], metal, 6)
    b.disc(x + 3.5, y + 0.5, 4.3, CHROME, 6)
    b.disc(x + 3.5, y + 0.5, 2, dark, 6)


def chopper():
    b = Bike()
    b.wheel(19, 47, 16.2, 11, CHROME, depth=6, spokes=16)
    b.wheel(97, 47, 15.6, 11, CHROME, depth=3, spokes=16)
    # Den stela ramen.
    b.tube([(71.5, 20), (69.5, 52), (65, 58), (40, 58), (19.5, 47.5)], 2, '#39445a', both(5))
    b.tube([(72, 19), (50, 29), (35, 33), (19.5, 47)], 2, '#39445a', both(5))
    b.shape([(34, 34), (46, 32), (46, 46), (36, 47)], '#2f384c', 5, curved=False)  # Oljetanken.
    b.paint([(37, 36), (38, 36), (37, 37)], STEEL)
    twin(b, 57, 48, '#a2aec1', '#59657a')
    # Den runda luftrenaren.
    b.disc(58.5, 34.5, 4.8, CHROME, 7)
    b.disc(58.5, 34.5, 2.4, '#39445a', 7)
    b.paint([(56, 31), (57, 31)], SHINE)
    # Rören går ner från cylindrarna och raka vägen bak.
    b.tube([(48, 33), (52, 42), (49, 52), (31, 52)], 2, CHROME, 6, curved=True)
    b.tube([(68, 33), (69.5, 42), (66, 54.5), (31, 55.5)], 2, CHROME, 6, curved=True)
    b.line([(31, 51.5), (47, 51.5)], SHINE, 6)
    b.line([(31, 54.5), (62, 54.5)], SHINE, 6)
    b.tube([(67, 55), (73, 53)], 1.8, STEEL, both(7))
    # Bakskärmen följer däcket.
    b.tube([(7, 36), (12, 31.5), (20, 30), (28, 32.5), (33, 38)], 2.2, '#39445a', 7, curved=True)
    b.tube([(16.5, 46), (13, 29), (6.5, 13), (8.5, 12.5), (17, 30), (19.5, 46)], 1.3, CHROME, both(6))
    b.shape([(14, 29), (15, 26.5), (22, 26), (28, 28.5), (37, 30.5), (46, 28), (47, 31), (36, 34), (27, 32), (16, 31)], '#8a4a26', 6, curved=False, light=1.45)
    tank = b.shape([(45, 29), (52, 24), (61, 18.5), (68, 17), (71, 19), (70.5, 27), (62, 29.5)], '#6e3416', 5, light=1.7)
    b.paint([p for p in tank if p[1] >= 27], '#4a210c')
    b.line([(54, 25.5), (61, 21.5), (67, 19.5)], '#b5693a', 5)
    b.rect(5, 37, 2, 3, '#d8263c', 3)
    # Den långa gaffeln.
    b.fork((71.5, 15), (97.5, 47.5), 2.8, CHROME, 6)
    b.disc(97.5, 47.5, 2, SHINE, both(6))
    b.shape([(69, 14), (74, 13.5), (76, 19), (72, 21)], '#39445a', 6, curved=False)
    b.lamp(77, 17, 3, 4, CHROME, depth=3, length=4)
    b.tube([(71.5, 15), (70, 8), (64, 8.5)], 1.3, CHROME, both(8))
    b.tube([(65.5, 8.5), (61, 9.5)], 2, BLACK, both(8))
    return b


def night_train():
    b = Bike()
    b.wheel(21, 49, 13.6, 9.5, STEEL, depth=6, disc=7, disc_color='#4a566d')
    b.wheel(98, 49, 14, 10, CHROME, depth=4, spokes=14, disc=5)
    b.tube([(74, 20), (74, 52), (69, 57), (40, 57), (34, 48), (36, 33)], 2.2, BLACK, both(5))
    b.shape([(38, 32), (51, 31), (50, 46), (41, 47)], '#2f384c', 5, curved=False)
    b.tube([(41, 49), (21.5, 49.5)], 2.6, BLACK, both(5))
    twin(b, 61, 48, '#8390a6', '#465268')
    b.disc(62, 34, 4.6, '#39445a', 7)
    b.disc(62, 34, 2.7, CHROME, 7)
    b.disc(62, 34, 1.5, '#39445a', 7)
    b.tube([(52, 33), (55, 41), (51, 47.5), (19, 47.5)], 2.4, CHROME, 6, curved=True)
    b.tube([(72, 33), (73.5, 42), (69, 54), (31, 54.5)], 2.4, CHROME, 6, curved=True)
    b.line([(19, 46.5), (50, 46.5)], SHINE, 6)
    b.line([(32, 53.5), (66, 53.5)], SHINE, 6)
    b.shape([(5, 47), (6, 40), (11, 34.5), (20, 32), (29, 33.5), (35, 38), (33, 40), (26, 36.5), (18, 36), (11, 39), (8, 47)], '#39445a', 6, curved=False, light=1.5)
    b.rect(4, 43, 2, 4, '#d8263c', 4)
    b.tube([(24, 34), (18, 27), (13, 12)], 1.4, '#39445a', both(6))
    b.shape([(23, 32), (25, 27.5), (33, 27), (40, 29.5), (47, 28.5), (52, 24), (54, 29), (46, 33), (32, 34)], '#2b3347', 6, curved=False, light=1.8)
    b.shape([(50, 28), (54, 21), (61, 16.5), (70, 16), (76, 19), (75, 27), (64, 30)], '#2b3347', 5, light=1.8)
    # Flammorna.
    b.shape([(76, 18), (68, 17.5), (59, 21), (66, 21), (56, 25), (67, 24), (62, 28), (75, 26.5)], '#e5381f', 5, curved=False, light=1.2, dark=0.85)
    b.shape([(76, 20), (69, 20), (65, 22.5), (70, 22.5), (68, 25), (75, 24)], '#ff8a3c', 5, curved=False, light=1.1, dark=1)
    b.fork((79, 15), (98.5, 49.5), 3, CHROME, 6)
    b.tube([(80, 17), (87, 29)], 3.4, '#39445a', both(6))
    b.disc(98.5, 49.5, 2, SHINE, both(6))
    b.tube([(86, 39), (90, 35.5), (98, 33.5), (106, 35.5), (111, 40)], 2.2, '#39445a', 5, curved=True)
    b.lamp(85, 13, 3, 6, CHROME, length=7)
    bars(b, (78, 14), (62, 10), 3, mirror=(66, 1))
    return b


def ktm():
    b = Bike()
    b.wheel(30, 49, 13.6, 10.5, '#f47b20', depth=4, spokes=12, disc=3.5)
    b.wheel(96, 49, 13.6, 10.5, '#f47b20', depth=3, spokes=12, disc=6)
    b.tube([(56, 45), (43, 46), (30.5, 49.5)], 3, CHROME, both(5))
    # Gallerramen.
    b.tube([(79, 20), (59, 41)], 2, '#f47b20', both(5))
    b.tube([(80, 25), (70, 45), (57, 45), (52, 28)], 2, '#f47b20', both(5))
    b.tube([(78, 21), (52, 28)], 2, '#f47b20', both(5))
    b.shape([(60, 31), (70, 29), (74, 39), (64, 42)], '#8390a6', 5, curved=False)  # Cylindern lutar framåt.
    for i in range(0, 9, 2):
        b.line([(61 + i * 0.4, 33.5 + i), (70 + i * 0.4, 30.5 + i)], '#465268', 5)
    b.shape([(54, 42), (60, 39), (72, 40), (75, 45), (72, 51), (57, 52), (53, 48)], '#465268', 5, curved=False)
    b.disc(66, 46, 4, STEEL, 5)
    b.disc(66, 46, 1.9, '#39445a', 5)
    b.disc(57.5, 47, 2, '#8390a6', 5)
    b.tube([(53, 27), (57, 47)], 2, '#f47b20', both(5))
    b.tube([(78, 24), (60, 40)], 1.6, '#f47b20', both(5))
    b.tube([(72, 34), (77, 40), (73, 52.5), (55, 54)], 1.8, STEEL, 4, curved=True)
    # Bakdelen, sadeln och ljuddämparen.
    b.shape([(52, 33), (33, 21), (30, 24), (35, 29), (50, 37)], STEEL, both(6), curved=False)
    b.shape([(14, 19), (24, 17), (34, 18.5), (46, 23), (45, 26), (32, 23), (24, 20), (16, 21)], '#2f384c', 5, curved=False, light=1.5)
    b.shape([(34, 21), (48, 23.5), (62, 22), (58, 31), (50, 31), (40, 26)], '#eef2f8', 5, curved=False)
    b.shape([(40, 23), (50, 25), (60, 23.5), (58, 27), (48, 28.5)], '#f47b20', 5, curved=False, light=1.1)
    b.shape([(32, 18.5), (46, 21.5), (60, 20.5), (68, 18), (69, 20.5), (60, 23.5), (46, 24)], '#2b3347', 5, curved=False, light=1.7)
    b.shape([(61, 22), (70, 18), (78, 17), (84, 25), (81, 33), (74, 34), (68, 28)], '#f47b20', 6, curved=False)
    b.shape([(66, 24), (76, 21), (80, 26), (77, 31), (72, 30)], '#2b3347', 6, curved=False)
    b.rect(71, 25, 6, 2, SHINE, 6)  # Tanksidans dekal.
    # Klistermärkena.
    for x, y, color in ((52, 26, '#4f8fe0'), (54, 29, '#e0457f'), (46, 25, '#5fbf7a'), (78, 29, '#5fbf7a'), (64, 20, '#e0457f')):
        b.rect(x, y, 2, 1, color, 5)
    b.fork((81, 15), (96.5, 49.5), 2.8, '#465268', 6)
    b.fork((89.5, 34), (96.5, 49.5), 2.8, CHROME, 6)
    b.disc(96.5, 49.5, 1.8, SHINE, both(6))
    # Den höga framskärmen och lampkåpan.
    b.shape([(78, 26), (86, 25), (97, 26), (106, 29.5), (97, 28.5), (86, 29.5), (80, 31)], '#2f384c', 4, curved=False, light=1.5)
    b.shape([(82, 13), (86, 12.5), (89, 17), (91, 24), (84, 25), (81, 19)], '#f47b20', 5, curved=False)
    for i, (top, tall) in enumerate(((19, 4), (19, 4), (20, 2))):
        b.rect(88 + i, top, 1, tall, '#ffe9a8', 5)
        b.paint([(88 + i, top)], '#fff8e0')
    bars(b, (82, 13), (68, 11), 0, color='#59657b')
    b.shape([(74, 9.5), (78, 8.5), (77, 13), (73, 13)], '#f47b20', both(7), curved=False)  # Handskydden.
    b.tube([(56, 51), (52, 60)], 1.3, IRON, 1)
    return b


def crescent():
    b = Bike()
    red = '#d8341f'
    b.wheel(36, 53, 10.3, 6, CHROME, depth=3, cast=6)
    b.wheel(83, 53, 10.3, 6, CHROME, depth=3, cast=6)
    for x in (36.5, 83.5):
        b.tube([(x - 11, 50), (x - 8, 44.5), (x, 41.8), (x + 8, 44.5), (x + 11, 49)], 1.8, CHROME, 4, curved=True)
    # Motorn, kedjekåpan och pedalerna.
    b.shape([(52, 45), (66, 45), (69, 50), (64, 55), (54, 55)], STEEL, 5)
    for y in (46, 48, 50):
        b.line([(63, y + 0.5), (72, y + 0.5)], '#59657a', 5)
    b.shape([(35, 48.5), (54, 47.5), (60, 51), (57, 56), (36, 55)], red, 4)
    b.disc(61, 51, 3.7, CHROME, 5)
    b.disc(61, 51, 1.5, STEEL, 5)
    b.tube([(56, 57), (38, 58.5)], 1.5, CHROME, 4)
    b.tube([(61, 51), (59, 59)], 1.3, STEEL, 5)
    b.shape([(56, 59), (63, 59), (63, 61), (56, 61)], BLACK, 6, curved=False)
    # Ramen i ett stycke: låg insteg och tank i det sneda röret.
    b.shape([(32, 34), (45, 35), (55, 40), (62, 42), (70, 37), (77, 25), (81, 24), (81, 30), (74, 43), (66, 48), (56, 47), (46, 41), (33, 37)], red, 5, curved=False)
    b.line([(66, 40), (76, 28)], '#ffb3a3', 5)
    b.line([(67, 40), (77, 28)], SHINE, 5)
    b.tube([(53, 40), (50.5, 25)], 2.2, red, 3)
    b.tube([(42, 38), (37, 52)], 2.2, CHROME, both(5))
    b.shape([(29, 32.5), (32, 31), (48, 31), (49, 33), (32, 34)], BLACK, 5, curved=False)  # Pakethållaren.
    b.shape([(41, 17.5), (44, 15.5), (56, 16), (60, 18.5), (59, 22), (52, 23), (43, 21.5)], '#2f384c', 6, light=1.7)
    b.line([(28, 38.5), (34, 36.5)], BLACK, 3)
    b.rect(26, 37, 3, 3, '#d8263c', 3)
    b.paint([(26, 37)], '#ff6b78')
    b.fork((79, 21), (83.5, 53.5), 2.6, CHROME, 5)
    b.shape([(77, 23), (81.5, 23), (84.5, 40), (81, 41)], red, 5, curved=False)
    b.disc(83.5, 53.5, 1.7, SHINE, both(5))
    b.lamp(88, 24, 3, 5, BLACK, length=6)
    # Det höga styret.
    b.tube([(79, 22), (76.5, 13), (77, 8.5), (72, 8.5)], 1.4, CHROME, both(8))
    b.tube([(72.5, 8.5), (66, 9)], 2.2, BLACK, both(8))
    return b


def mtb():
    b = Bike()
    frame = '#647696'
    for x in (27, 87):
        b.wheel(x, 46, 17.2, 14, '#59657a', depth=2, spokes=16)
        # Knopparna på däcken.
        for k in range(24):
            a = k * math.pi / 12
            i, j = int(x + 0.5 + math.cos(a) * 17.6), int(46.5 + math.sin(a) * 17.2)
            if (i, j) not in b.pixels and 0 <= j < 64:
                b.rect(i, j, 1, 1, '#262d3d', 2)
    b.disc(27.5, 46.5, 3, STEEL, 0)
    b.disc(87.5, 46.5, 4, STEEL, 0, dark=0.85)
    b.disc(87.5, 46.5, 2.2, '#59657a', 0)
    b.tube([(48, 27), (27.5, 46.5)], 1.7, frame, both(3))
    b.tube([(54, 46), (27.5, 46.5)], 1.7, frame, both(3))
    b.line([(54, 48.5), (28, 48.5)], STEEL)  # Kedjan.
    b.tube([(54, 46), (47, 25)], 2.2, frame, 2)
    b.tube([(48, 27), (75, 20)], 2.4, frame, 2)
    # Det tjocka röret med batteriet.
    b.tube([(76, 21), (55, 45)], 4.6, frame, 3)
    b.line([(74.5, 25), (59.5, 42)], '#4ade80', 3)
    b.disc(54.5, 46.5, 5, '#2f384c', 4)  # Motorn.
    b.disc(54.5, 46.5, 2.8, STEEL, 4)
    b.disc(54.5, 46.5, 1.2, SHINE, 4)
    b.tube([(54.5, 46.5), (57, 55)], 1.7, CHROME, 3)
    b.shape([(54, 55), (61, 55), (61, 57), (54, 57)], '#262d3d', 5, curved=False)
    b.tube([(47, 25), (44.5, 15)], 1.6, CHROME, 1)
    b.shape([(35, 12.5), (39, 12), (46, 13), (52, 13.5), (52, 15), (45, 16.5), (38, 15.5)], '#2b3347', 4, light=1.8)
    b.tube([(77, 24), (75.5, 15)], 3, frame, 2)
    b.fork((77.5, 23), (82, 34), 3, '#2b3347', 4)
    b.fork((81.5, 33), (87.5, 46.5), 2.4, CHROME, 4)
    b.tube([(75.5, 15), (77, 11.5), (74, 10.5)], 1.5, '#39445a', both(8))
    b.tube([(75, 10.5), (69, 9.5)], 2, '#262d3d', both(8))
    return b


def grey(color):
    """Reservhojarna är målade i en enda blågrå ton."""
    level = min(1, (color[0] * 0.35 + color[1] * 0.45 + color[2] * 0.2) / 255)
    return tuple(int(40 + (c - 40) * level) for c in (196, 214, 246))


if __name__ == '__main__':
    chopper().save('harley-chopper')
    night_train().save('harley-night-train-1999')
    gs_1000().save('suzuki-gs-1000-1982')
    gs_1980().save('suzuki-gs-550-1980')
    cafe().save('suzuki-gs-550-1978')
    bandit('#2f4fd0', '#1e3390', '#c9d6ff').save('suzuki-bandit-1200s-2002')
    bandit('#a9b5c6', '#7d8aa0', '#ffffff').save('suzuki-bandit-1200s-silver')
    ktm().save('ktm-690-smc')
    crescent().save('crescent-1260')
    mtb().save('el-mtb')
    chopper().save('reserv-chopper', grey)
    gs_1980().save('reserv-naked', grey)
    bandit('#a9b5c6', '#7d8aa0', '#ffffff').save('reserv-sport', grey)
