"""Ritar alla hojar i garaget. Kör: python3 hojar.py (kräver Pillow).

Nav, fälgar och strålkastare måste ligga där databasen säger att de är (V20 och V22), annars hamnar ljuset och ekrarna fel.
"""
import math

from rita import BLACK, CHROME, IRON, SHINE, STEEL, Bike, both


def bars(b, stem, grip, height=0, color=CHROME, mirror=None):
    """Styret från sidan: ett rör från styrstången bakåt till handtaget."""
    if mirror:
        x, y = mirror
        b.line([(grip[0] + 5, grip[1]), (x + 2.5, y + 3)], CHROME, both(5))
        b.shape([(x, y), (x + 4, y), (x + 4, y + 3), (x, y + 3)], BLACK, both(5), curved=False)
        b.rect(x, y + 1, 1, 2, CHROME, both(5))
    b.tube([stem, ((stem[0] + grip[0]) / 2 + 1.5, min(stem[1], grip[1]) - height), (grip[0] + 4, grip[1] + 0.5)], 1.3, color, both(5), curved=True)
    b.tube([(grip[0] + 4, grip[1] + 0.5), (grip[0], grip[1] + 1)], 2, BLACK, both(5))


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
    b.tube([(74, 20), (72, 34), (72, 52), (67, 57.5), (45, 57.5), (39, 50), (38, 30)], 1.6, color, both(3))
    b.tube([(74, 21), (56, 25), (max(30, end), 27), (end, 26)], 2, color, 5)


def shock(b, top, bottom, spring=CHROME):
    b.tube([top, bottom], 2.8, BLACK, both(4))
    steps = round(bottom[1] - top[1]) - 3
    for i in range(0, steps, 2):
        t = (i + 2) / (bottom[1] - top[1])
        x = top[0] + (bottom[0] - top[0]) * t
        b.rect(int(x - 1), int(top[1] + 2 + i), 3, 1, spring, both(4))


def gs(b, metal, case, color):
    """Det som alla tre GS har gemensamt, bakifrån och fram."""
    cradle(b, color)
    b.tube([(42, 49.5), (22.5, 50.5)], 2.2, color, both(3))
    four(b, metal, case)


def gs_1980():
    """Svart med blå tankpanel och gul linje, femekrade gjutna hjul och mycket krom. Efter foto."""
    b = Bike()
    silver, warm = '#aab4c3', '#c9c3b4'
    b.wheel(22, 50, 13.4, 9, silver, depth=6, band=1.4, disc=5)
    b.wheel(90, 50, 13.4, 9, silver, depth=4, band=1.4, disc=6.4)
    for hub in (22.5, 90.5):
        for k in range(5):
            # Varje eker delar sig i två ut mot fälgen.
            a = 2 * math.pi * k / 5 - math.pi / 2
            fork = (hub + math.cos(a) * 5, 50.5 + math.sin(a) * 5)
            b.tube([(hub, 50.5), fork], 1.6, silver, 2)
            for side in (-0.27, 0.27):
                b.line([fork, (hub + math.cos(a + side) * 9, 50.5 + math.sin(a + side) * 9)], silver, 2)
        b.disc(hub, 50.5, 2, '#59657a', 5)
    # Bakskärmen i svart plast och hållaren för skylten.
    b.arc(22, 50, 14.6, 70, 150, 1.8, '#2b3245', 6)
    b.shape([(8.5, 30), (13, 29.5), (12, 40), (8, 39)], '#252b3a', 4, curved=False)
    # Ramen.
    b.tube([(74, 26), (69, 44), (66, 56), (59, 58), (42, 57)], 1.8, '#2b3245', both(4))
    b.tube([(31, 30), (42, 49)], 2, '#2b3245', both(4))
    b.tube([(42, 50), (22.5, 51)], 2, '#2f3547', both(3))
    # Motorn: förgasare, dubbla kamaxlar, kylflänsar och de två runda locken.
    b.shape([(44, 32), (48, 31), (48, 38), (44, 38)], '#59657a', 6, curved=False)
    b.disc(50, 33, 2.2, silver, 7)
    b.disc(50.5, 36, 1.7, '#8390a6', 7)
    b.shape([(54.5, 29.5), (66, 29.5), (67, 34), (55, 34)], silver, 8, curved=False)
    for x in (56.5, 64):
        b.disc(x, 31.3, 2, '#d7dfe9', 8)
        b.disc(x, 31.3, 0.8, '#7f8ba0', 8)
    b.shape([(55, 34), (66.5, 34), (64.5, 43), (54.5, 43)], '#77839a', 8, curved=False)
    for y in range(34, 43, 2):
        b.line([(55, y + 0.5), (66.4 - (y - 34) * 0.2, y + 0.5)], '#dbe3ed', 9)
    b.shape([(43.5, 45), (47, 42), (64, 42.5), (65.5, 48), (64, 54), (58, 56), (46, 55.5), (43, 51)], '#8e9aae', 8, curved=False)
    b.disc(50.7, 48.8, 5, silver, 9)
    b.disc(50.7, 48.8, 3.4, '#c3cddb', 9, light=1.12, dark=0.9)
    b.disc(59.8, 50.2, 3.2, '#d7dfe9', 9)
    b.disc(59.8, 50.2, 2.1, '#262d3d', 9, light=1.3)
    b.paint([(59, 49), (60, 49), (49, 46)], SHINE)
    # Grenröret ner framför motorn och den raka ljuddämparen bakåt.
    b.tube([(65.5, 36.5), (69.5, 39), (70, 47), (66, 54.5), (58, 56.8), (52, 57)], 2, warm, both(5), curved=True)
    b.shape([(54, 55), (22, 49), (20.5, 51), (22, 53.3), (46, 58), (54, 58.6)], warm, both(6), curved=False, light=1.25)
    b.line([(23, 50.5), (52, 56)], SHINE, both(6))
    b.shape([(46, 54), (54, 55.3), (54, 58.6), (46, 57.8)], '#a89f8c', both(6), curved=False)
    b.tube([(40, 52), (36, 51.5)], 1.6, '#252b3a', both(6))  # Fotpinnen.
    shock(b, (26.5, 31), (23.5, 48.5), CHROME)
    # Sidokåpan med märket.
    b.shape([(32.5, 29.5), (46, 29.5), (45, 36), (43.5, 39.5), (38, 39)], '#262d3e', 7, curved=False, light=1.9)
    b.paint([(x, 33) for x in (37, 38, 40, 43)], SHINE)
    b.paint([(x, 33) for x in (41, 42)], '#5b8df0')
    # Bakdelen, sadeln med söm och kromade räcket.
    cowl = b.shape([(6, 22.5), (14, 22), (15, 29), (6.5, 28.5)], '#262d3e', 5, curved=False, light=1.8)
    b.round(cowl, 2.8, top=0.6)
    lamp = b.shape([(3.4, 23.4), (6.4, 23), (6.6, 28.4), (3.8, 27.8)], '#cf2338', 4, curved=False, light=1.5)
    b.paint([p for p in lamp if p[0] == 5], '#ff6b78')
    saddle = b.shape([(12.5, 23), (15, 20.2), (20, 19.8), (28, 21.5), (33, 23.6), (46, 25), (46.5, 30.4), (34, 29.6), (15, 29.4), (12.5, 27)], '#30384a', 7, curved=False, light=1.7)
    b.round(saddle, 3.8, top=0.5, bottom=0.95)
    b.line([(28.5, 22.5), (29.5, 29)], '#1f2533', 7)
    b.line([(15, 26.5), (28, 25), (45, 27)], '#454f66', 7.5)
    b.tube([(15, 20), (11, 20.5), (11, 23), (13.5, 30), (27, 31)], 1.2, CHROME, both(4))
    b.tube([(13.5, 30), (14.5, 42)], 1, '#8b98ae', both(4))
    # Tanken: svart, med blå droppformad panel och gul kant.
    tank = b.shape([(45.5, 30.5), (46, 26.5), (49, 23.5), (56, 19.5), (63, 17), (71, 16.6), (74, 19), (74.5, 26), (72, 30)], '#262d3e', 7, curved=False, light=2)
    b.round(tank, 4, top=0.3, bottom=0.8)
    b.patch([(50, 28.8), (50.6, 25.4), (55, 22.4), (61, 20.4), (70, 20.3), (71.8, 22.5), (71, 26.6), (69, 28.8)], '#f0d23c', light=1, dark=1)
    b.patch([(51, 27.8), (51.6, 26), (55.5, 23.3), (61.5, 21.4), (69.4, 21.3), (70.6, 23), (70, 26), (68.4, 27.8)], '#1f55c8', light=1.25, dark=0.8)
    b.paint([(x, 25) for x in (58, 59, 61, 62, 64, 65, 67, 68)], SHINE)
    b.paint([(x, 24) for x in (59, 62, 65, 68)], '#c9d6ea')
    b.rect(60, 16, 4, 1, '#59657a', 2)
    # Framskärmen, gaffeln med gummidamask och instrumenten.
    b.arc(90, 50, 14.8, 48, 172, 1.9, CHROME, 5, light=1.35, dark=0.6)
    b.line([(76.5, 49), (90, 50.5)], '#8b98ae', both(3))
    b.fork((75, 15), (84.5, 38), 2.2, CHROME, 4)
    b.fork((83.5, 35.5), (90.5, 50.5), 3.2, '#9aa6b8', 4)
    b.tube([(82, 34), (84, 34.6)], 2.2, '#252b3a', both(4))
    b.disc(78, 26.4, 1.7, '#252b3a', both(4))  # Reflexen på gaffeln.
    b.disc(90.5, 50.5, 1.7, SHINE, both(4))
    b.shape([(76.5, 8.5), (80, 9.5), (81, 14), (77, 14)], '#252b3a', 7, curved=False, light=1.7)
    b.rect(80, 10, 1, 4, CHROME, 7)
    b.lamp(84, 15, 3, 7, '#262d3e', length=6, ring=4.7)
    b.tube([(79, 21.5), (81, 21.5)], 1.6, CHROME, both(6))
    b.rect(81, 20, 2, 3, '#f59a23', both(6))
    b.tube([(13, 32), (9, 32.5)], 1.2, CHROME, both(5))
    b.rect(6, 31, 2, 3, '#f59a23', both(5))
    b.rect(8, 31, 1, 3, CHROME, both(5))
    # Styret med handtag och runda speglar.
    b.tube([(75, 13), (73.5, 10.5), (70, 12)], 1.3, CHROME, both(6))
    b.rect(74, 11, 2, 1, CHROME, 12)
    b.tube([(70, 12), (65, 14.5)], 2.1, '#252b3a', both(8))
    b.paint([(64, 14), (64, 15)], CHROME)
    b.line([(71, 10.5), (73, 7)], CHROME, both(7))
    b.disc(73.5, 4.5, 2.5, CHROME, both(7))
    b.disc(73.8, 4.5, 1.4, '#93a4bd', both(7), light=1.2, dark=1)
    return b


def seat(b, end=14, color='#343d52'):
    b.shape([(end, 21), (end + 3, 18.5), (30, 18.5), (36, 21), (50, 22), (52, 26), (40, 27), (end + 2, 26)], color, 5, curved=False, light=1.45)
    b.line([(end + 2, 25.5), (50, 26.5)], CHROME, 5)


def tail(b, x, y):
    """Bakljuset från sidan: en låg kåpa med det röda glaset ytterst, och en blinkers på pinne."""
    b.shape([(x + 2, y), (x + 8, y - 1), (x + 8, y + 5), (x + 2, y + 5)], BLACK, 4, curved=False)
    b.rect(x, y + 1, 2, 4, '#d8263c', 4)
    b.rect(x + 1, y, 1, 1, '#ff6b78', 4)
    b.rect(x + 3, y + 6, 3, 2, '#f59a23', both(5))


def front(b, top, axle, color, width=2.6, gaiter=None):
    b.fork(top, axle, width, color, 4)
    if gaiter:
        for i in range(5):
            t = 0.2 + i * 0.075
            x, y = top[0] + (axle[0] - top[0]) * t, top[1] + (axle[1] - top[1]) * t
            b.tube([(x - 1, y), (x + 1.4, y - 0.5)], 1.5, gaiter, both(4))
    b.disc(axle[0], axle[1], 1.7, SHINE, both(4))


def fender(b, color, x=0, y=0):
    b.tube([(78 + x, 41 + y), (82 + x, 37 + y), (89 + x, 35 + y), (97 + x, 37 + y), (102 + x, 42 + y)], 2, color, 5, curved=True)


def clocks(b, x=77, y=10):
    b.shape([(x - 1, y), (x + 3, y + 1), (x + 3, y + 4), (x - 1, y + 4)], BLACK, 5, curved=False)
    b.rect(x - 1, y + 1, 1, 3, CHROME, 5)


def star_wheel(b, x, outer, depth, rim='#a8a598', inside='#30384a', disc=6):
    """Suzukis gjutna fälg: fem ekrar som delar sig i två ut mot fälgen, svarta med ljus kant."""
    b.wheel(x, 50, outer, 9, rim, depth=depth, band=1.3, disc=disc)
    for k in range(5):
        a = 2 * math.pi * k / 5 - math.pi / 2
        fork = (x + 0.5 + math.cos(a) * 5, 50.5 + math.sin(a) * 5)
        b.tube([(x + 0.5, 50.5), fork], 1.8, inside, 2, light=1.6)
        for side in (-0.27, 0.27):
            b.line([fork, (x + 0.5 + math.cos(a + side) * 9, 50.5 + math.sin(a + side) * 9)], inside, 2)
    b.disc(x + 0.5, 50.5, 2.2, STEEL, depth + 1)


def gs_1000():
    """Helt gul: tank, sidokåpa, bakdel och framskärm i samma kulör. Röda luftfilter och krom. Efter foto, nymålad."""
    b = Bike()
    yellow, silver = '#f6c515', '#aab4c3'
    soft = {'light': 1.08, 'dark': 0.9}  # Samma kulör överallt, bara en antydan till form.
    star_wheel(b, 22, 13.4, 8, disc=4.5)
    star_wheel(b, 90, 13.4, 5)
    # Skylthållaren och bakskärmen i svart plast.
    b.shape([(8, 27), (20, 30), (15, 36), (10, 40), (7, 39)], '#252b3a', 4, curved=False)
    b.tube([(74, 26), (69, 44), (66, 56), (59, 58), (42, 57)], 1.8, '#2b3245', both(4))
    b.tube([(31, 31), (42, 49)], 2, '#2b3245', both(4))
    b.tube([(44, 50), (22.5, 51)], 2.4, '#8b98ae', both(3))
    # Förgasarna med röda konfilter.
    b.shape([(44, 32), (49, 31.4), (49, 37.4), (44, 36.6)], '#d23a2c', 8, curved=False, light=1.3)
    for x in (45, 47):
        b.paint([(x, y) for y in range(32, 37)], '#8e1f1a')
    b.rect(49, 32, 1, 5, CHROME, 8)
    b.disc(52, 34, 2.2, silver, 7)
    b.disc(52, 37, 1.5, '#8390a6', 7)
    b.shape([(54.5, 29.5), (66, 29.5), (67, 34), (55, 34)], silver, 8, curved=False)
    for x in (56.5, 64):
        b.disc(x, 31.3, 2, '#d7dfe9', 8)
        b.disc(x, 31.3, 0.8, '#7f8ba0', 8)
    b.shape([(55, 34), (67.5, 34), (65.5, 43), (54.5, 43)], '#69758c', 8, curved=False)
    for y in range(34, 43, 2):
        b.line([(55, y + 0.5), (67.4 - (y - 34) * 0.2, y + 0.5)], '#dbe3ed', 9)
    b.shape([(43.5, 45), (47, 42), (64, 42.5), (66, 48), (64, 54), (58, 56), (46, 55.5), (43, 51)], '#97a3b7', 8, curved=False)
    b.shape([(45, 45), (54, 45), (55, 49), (53, 53), (46, 52)], silver, 9, curved=False)
    b.disc(61, 49, 4.4, silver, 9)
    b.disc(61, 49, 2.8, '#c9d2de', 9, light=1.1, dark=0.9)
    b.paint([(59, 49), (60, 49), (62, 49), (63, 49)], '#77839a')
    # Avgassystemet: krom hela vägen, och en ljuddämpare som vidgar sig bakåt.
    b.tube([(66.5, 36.5), (70.5, 39), (71, 47), (67, 54.5), (59, 56.8), (50, 56.5)], 2.1, CHROME, both(5), curved=True)
    b.shape([(52, 55), (24, 47.6), (22, 49.4), (22, 53), (24, 54), (50, 58.4)], CHROME, both(6), curved=False, light=1.25)
    b.line([(25, 49.5), (50, 55.8)], SHINE, both(6))
    b.shape([(22, 48.6), (24, 47.6), (24, 54), (22, 53)], '#59657a', both(6), curved=False)
    b.tube([(40, 52), (36, 51.5)], 1.6, '#252b3a', both(6))
    shock(b, (28.5, 31), (25, 47), CHROME)
    # Sidokåpan, bakdelen och tanken.
    b.shape([(29, 30.5), (48, 30), (48.5, 33), (46, 39), (38, 39.4)], yellow, 8, curved=False, **soft)
    tail = b.shape([(38, 28.5), (24, 26), (14, 22), (13.5, 17.6), (7, 18), (5.6, 19.6), (5.6, 25), (8, 26.8), (24, 29.6), (38, 32)], yellow, 7, curved=False, **soft)
    b.round(tail, 3.6, top=0.7, bottom=0.9)
    b.shape([(3.2, 19.4), (5.8, 19), (5.8, 25.4), (3.6, 25)], '#d3233a', 6, curved=False, light=1.45)
    b.paint([(7, 20), (8, 20), (9, 20), (7, 21), (8, 21), (9, 21), (8, 22)], '#2a45b8')  # Sköldmärket med älgen.
    b.paint([(7, 24), (8, 24), (9, 24)], '#252b3a')
    saddle = b.shape([(46.5, 29), (47.5, 24.6), (38, 25.4), (31, 21.6), (23, 18), (15.5, 16.8), (13.8, 18.4), (14.4, 22.6), (24, 26.6), (38, 30)], '#30384a', 7, curved=False, light=1.7)
    b.round(saddle, 3.8, top=0.5, bottom=0.95)
    b.line([(31.5, 22.5), (29.5, 27)], '#1f2533', 7)
    b.tube([(26, 25), (20, 23.6), (15, 16), (11, 15.4), (10, 17.5)], 1.3, CHROME, both(4), curved=True)
    tank = b.shape([(46, 29.5), (47, 24.6), (51, 20), (58, 16.8), (66, 15.4), (72, 15.8), (75, 19), (75.4, 25), (72.5, 30), (58, 30.6)], yellow, 8, **soft)
    b.round(tank, 4.6, top=0.3, bottom=0.8)
    b.line([(54, 20.5), (60, 18), (67, 17)], '#ffe27a', 7)
    for x in (62, 64, 66, 68, 70):
        b.paint([(x, 22), (x + 1, 22), (x, 23)], '#eef2f8')
    b.paint([(x, 24) for x in range(62, 72)], '#b98f0a')
    b.rect(61, 15, 4, 1, '#59657a', 2)
    # Den gula framskärmen och gaffeln.
    guard = b.arc(90, 50, 14.9, 42, 178, 2.4, yellow, 7, **soft)
    b.round(guard, 3.6, top=0.8, bottom=1)
    b.fork((75, 15), (84.5, 38), 2.2, CHROME, 4)
    b.fork((83.5, 35.5), (90.5, 50.5), 3, '#9aa6b8', 4)
    b.tube([(82, 34), (84, 34.6)], 2.2, '#252b3a', both(4))
    b.disc(90.5, 50.5, 1.7, SHINE, both(4))
    b.shape([(76, 8.5), (79.5, 9.5), (80.5, 14), (76.5, 14)], '#252b3a', 7, curved=False, light=1.7)
    b.rect(79, 10, 1, 4, CHROME, 7)
    b.lamp(83, 15, 4, 7, '#262d3e', length=6, ring=4.7)
    b.tube([(78, 21.5), (80, 21.5)], 1.6, CHROME, both(6))
    b.rect(80, 20, 2, 3, '#f59a23', both(6))
    # Kromat styre, svarta handtag och svarta speglar.
    b.tube([(75, 13), (73.5, 10.5), (70, 11.5)], 1.3, CHROME, both(6))
    b.rect(74, 11, 2, 1, CHROME, 12)
    b.tube([(70, 11.6), (64.5, 13.5)], 2.1, '#252b3a', both(8))
    b.rect(69, 11, 1, 2, '#3a6fe0', both(8))
    b.line([(71, 10.5), (72, 6)], '#252b3a', both(7))
    b.shape([(69, 1.5), (74.4, 1), (74, 5), (69.6, 5.4)], '#30384a', both(7), curved=False, light=1.7)
    b.line([(70, 3.4), (72, 3.2)], '#93a4bd', both(7))
    return b


def suzuki_motor(b, silver='#aab4c3'):
    """Radfyran från höger: konfilter, förgasare, kamaxellock, flänsar, kopplingskåpan och det svarta DOHC-locket."""
    b.shape([(43.4, 32.4), (47.6, 31.4), (47.6, 37.6), (43.4, 36.8)], '#4a556c', 8, curved=False, light=1.6)
    b.paint([(x, y) for x in (44, 46) for y in range(33, 37)], '#7f8ba0')
    b.rect(48, 32, 1, 5, CHROME, 8)
    b.disc(51.5, 33.4, 2.2, silver, 7)
    b.disc(52, 36.6, 1.7, '#8390a6', 7)
    b.shape([(54.5, 29.5), (66, 29.5), (67, 34), (55, 34)], '#8e9aae', 8, curved=False)
    for x in (56.5, 64):
        b.disc(x, 31.3, 2, '#d7dfe9', 8)
        b.disc(x, 31.3, 0.8, '#59657a', 8)
    b.shape([(55, 34), (66.5, 34), (64.5, 43), (54.5, 43)], '#4a556c', 8, curved=False)
    for y in range(34, 43, 2):
        b.line([(55, y + 0.5), (66.4 - (y - 34) * 0.2, y + 0.5)], '#a9b4c5', 9)
    b.shape([(43.5, 45), (47, 42), (64, 42.5), (65.5, 48), (64, 54), (58, 56), (46, 55.5), (43, 51)], '#7f8ba0', 8, curved=False)
    b.disc(50.7, 48.8, 5, silver, 9)
    b.disc(50.7, 48.8, 3.4, '#c3cddb', 9, light=1.12, dark=0.9)
    b.disc(59.8, 50.2, 3.2, '#d7dfe9', 9)
    b.disc(59.8, 50.2, 2.1, '#262d3d', 9, light=1.3)
    b.paint([(59, 49), (60, 49), (49, 46)], SHINE)


def cafe():
    """Café racer: vinröd tank, svart sadel med rullar och uppvikt bakkant, silverfälgar och guldstötdämpare bak. Efter foto."""
    b = Bike()
    wine, black, gold = '#631d2a', '#262d3e', '#d0a04a'
    b.wheel(22, 50, 13.6, 9.6, CHROME, depth=7, band=1.1, spokes=16, spoke='#4a556c', disc=0)
    b.wheel(90, 50, 13.6, 9.6, CHROME, depth=4, band=1.1, spokes=16, spoke='#8b98ae', disc=5)
    b.disc(22.5, 50.5, 5.4, '#a3afc1', 5, light=1.25, dark=0.75)  # Trumbromsen.
    b.disc(22.5, 50.5, 3.4, '#8b98ae', 6, light=1.15)
    b.disc(22.5, 50.5, 1.4, SHINE, 7)
    b.line([(22, 50), (16, 53)], CHROME, 6)
    b.tube([(74, 26), (69, 44), (66, 56), (59, 58), (42, 57)], 1.8, '#2b3245', both(4))
    b.tube([(29, 28), (42, 49)], 2, '#2b3245', both(4))
    b.tube([(17, 28.4), (34, 29.4), (48, 29.6)], 1.8, '#2b3245', both(3))
    b.tube([(42, 50), (22.5, 51)], 2.2, '#2f3547', both(3))
    suzuki_motor(b)
    # Avgassystemet i krom, med en ljuddämpare som vidgar sig bakåt.
    b.tube([(65.5, 36.5), (70, 39), (70.6, 47), (66.5, 54.5), (58, 57), (49, 56.8)], 2.2, CHROME, both(5), curved=True)
    b.shape([(51, 55.2), (25, 49), (23.4, 51), (24.4, 54.6), (49, 58.6)], CHROME, both(6), curved=False, light=1.25)
    b.line([(26, 50.8), (49, 56)], SHINE, both(6))
    b.shape([(23.4, 49.6), (25.4, 49), (26, 55), (24, 54.4)], '#59657a', both(6), curved=False)
    b.tube([(40, 52), (36, 51.5)], 1.6, '#252b3a', both(6))
    # Stötdämparen: svart fjäder, guld upptill och guldbehållare bredvid.
    b.tube([(29.5, 31), (24.5, 47)], 2.8, '#30384a', both(5))
    for i in range(0, 12, 2):
        b.rect(int(27.4 - i * 0.31), 34 + i, 3, 1, '#59657a', both(5))
    b.rect(28, 30, 3, 2, gold, both(5))
    b.shape([(24.4, 29.6), (27, 29), (26.4, 35), (23.6, 35)], gold, both(6), curved=False, light=1.3)
    # Sidokåpan med den röda linjen.
    b.shape([(32, 30), (47.4, 30), (46.4, 37), (43.4, 39.6), (38, 39)], black, 7, curved=False, light=1.8)
    b.line([(34.4, 32), (39, 37.6), (43, 38)], '#c4323f', 7)
    saddle = b.shape([(16.6, 24), (18.4, 20.4), (22, 19.2), (28, 20.8), (33, 23), (47, 24.4), (47.4, 29), (33, 28.6), (22, 28), (17.4, 27)], '#2d3547', 7, curved=False, light=1.8)
    b.round(saddle, 3.8, top=0.55, bottom=0.9)
    for x in range(31, 47, 3):  # Rullarna.
        b.paint([(x, y) for y in range(22, 28)], '#1d2331')
        b.paint([(x + 1, y) for y in range(24, 26)], '#465268')
    b.line([(18, 26), (30, 26.6)], '#465268', 7)
    b.rect(15, 26, 2, 2, '#d8263c', 3)
    tank = b.shape([(46, 29.4), (46.6, 25), (50, 21), (57, 17.6), (65, 16), (71, 16.6), (74.4, 19.4), (74.6, 26), (71, 30), (58, 30.6)], wine, 7, light=1.7)
    b.round(tank, 4.2, top=0.3, bottom=0.8)
    b.line([(54, 21), (60, 18.8), (67, 17.8)], '#b85a68', 6)
    b.paint([p for p in tank if p[1] >= 29], '#4a1520')
    b.paint([(x, 23) for x in (60, 61, 63, 64, 66, 67, 69, 70)] + [(x, 24) for x in (60, 63, 66, 69)], '#e9eef5')
    b.rect(60, 15, 4, 1, '#59657a', 2)
    # Kromskärmen fram, gaffeln och reflexen.
    b.arc(90, 50, 14.9, 60, 172, 2, CHROME, 5, light=1.35, dark=0.6)
    b.line([(76.5, 49), (90, 50.5)], '#8b98ae', both(3))
    b.fork((75, 15), (84.5, 38), 2.2, CHROME, 4)
    b.fork((83.5, 35.5), (90.5, 50.5), 3, '#77839a', 4)
    b.tube([(82, 34), (84, 34.6)], 2.2, '#252b3a', both(4))
    b.disc(79.6, 25.4, 1.4, '#e0762a', both(4))
    b.disc(90.5, 50.5, 1.7, SHINE, both(4))
    b.shape([(75.5, 8.8), (79, 9.6), (80, 14), (76, 14)], '#252b3a', 7, curved=False, light=1.7)
    b.rect(78, 10, 1, 3, CHROME, 7)
    b.lamp(82, 16, 3, 6, black, length=6, ring=4.4)
    b.tube([(75, 13.4), (74, 9.4), (70, 9.6)], 1.4, CHROME, both(6))
    b.rect(74, 10, 2, 1, CHROME, 12)
    b.tube([(70, 9.8), (64, 12)], 2.2, '#252b3a', both(8), light=1.7)
    b.line([(71, 11.5), (66, 14)], CHROME, both(7))
    return b


def bandit(paint, low, high):
    b = Bike()
    b.wheel(22, 50, 13.2, 9, STEEL, depth=5, cast=3, arm='#7d8aa0', disc=3)
    b.wheel(90, 50, 13.2, 9, STEEL, depth=4, cast=3, arm='#7d8aa0', disc=5.4, disc_color='#a3afc1')
    b.tube([(41, 50), (22.5, 50.5)], 3, STEEL, both(3))
    cradle(b, '#39445a', 40)
    four(b, '#69768e', '#39445a', '#a3afc1')
    b.tube([(70, 34), (74.5, 37), (74.5, 48), (70, 55.5), (58, 57), (44, 56)], 2, '#a9755a', both(3), curved=True)
    b.shape([(45, 54.5), (17, 45), (14, 46), (15, 50), (44, 58.5)], CHROME, 3, curved=False)
    b.line([(17, 46.5), (44, 55.5)], SHINE, 3)
    b.shape([(34, 27), (48, 27), (44, 40), (40, 42)], '#39445a', 5, curved=False)
    # Bakdelen och sadeln.
    b.shape([(11, 17.5), (30, 21), (50, 26), (50, 31), (42, 32), (30, 27), (13, 20.5)], paint, 5, curved=False)
    b.shape([(10, 15.5), (24, 15.5), (30, 20), (50, 23.5), (50, 26.5), (38, 26), (26, 21), (11, 18)], '#2f384c', 5, curved=False, light=1.5)
    b.shape([(9, 18), (14, 19), (16, 21.5), (12, 21)], '#d8263c', 4, curved=False)
    b.shape([(49, 26.5), (50, 20), (55, 15), (62, 13.6), (69, 15), (74, 19), (74, 27), (58, 28)], paint, 5, light=1.35)
    b.line([(56, 18.5), (64, 17.5)], high, 5)
    b.fork((77, 20), (90.5, 50.5), 2.8, STEEL, 4)
    b.disc(90.5, 50.5, 1.8, '#d5a637', both(4))
    # Halvkåpan och rutan.
    b.shape([(73, 16), (75, 10), (78, 9), (86, 17.5), (84, 19)], '#6d8fa3', 4, curved=False, light=1.7, dark=1)
    fairing = b.shape([(66, 24), (72, 17.5), (80, 16.5), (87, 18.5), (90.5, 22), (89, 26), (83, 32), (77, 36), (70, 33)], paint, 6, light=1.35)
    b.paint([p for p in fairing if p[1] > 30], low)
    b.line([(72, 27.5), (84, 24.5)], high, 6)
    fender(b, paint, 0, 0)
    b.fork((87, 41), (90.5, 50.5), 2.8, STEEL, 4)
    b.disc(90.5, 50.5, 1.8, '#d5a637', both(4))
    # Lyktan ligger inne i kåpan, så från sidan syns bara glasets kant.
    for i, (top, tall) in enumerate(((20, 5), (20, 5), (21, 4), (22, 2))):
        b.rect(86 + i, top, 1, tall, '#ffe9a8', 5)
        b.paint([(86 + i, top)], '#fff8e0')
    b.rect(80, 21, 3, 2, '#f59a23', both(5))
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
    """Smalt och högt framhjul, brett bakdäck, kopparbrun tank och bakskärm, svart solosadel. Efter foto."""
    b = Bike()
    frame, copper = '#2b3245', '#7d4123'
    b.wheel(19, 47, 16.4, 10, CHROME, depth=9, band=1.8, spokes=20, spoke='#97a4b8', disc=6.5, disc_color='#6b778c')
    b.wheel(97, 47, 16.4, 12.4, CHROME, depth=4, band=1.3, spokes=20, spoke='#97a4b8', disc=5.6, disc_color='#6b778c')
    # Den stela ramen.
    b.tube([(71.5, 20), (67.5, 34), (67.5, 53), (62, 58.6), (38, 58.6), (20, 48)], 1.9, frame, both(3))
    b.tube([(71, 19), (50, 30), (37, 34.5), (20, 47)], 1.9, frame, both(3))
    b.disc(41.5, 41.5, 5, '#262d3e', 8, light=1.8)  # Den runda oljetanken.
    b.paint([(39, 38), (40, 38), (38, 39)], '#8b98ae')
    # V-tvåan: svarta cylindrar med ljusa flänsar och blanka kåpor.
    for lean, foot, top in ((-1, 52.5, 46.5), (1, 60.5, 66)):
        across = 4.2
        b.shape([(foot - across, 46), (foot + across, 46), (top + across, 33), (top - across, 33)], '#4a566d', 7, curved=False, light=1, dark=1)
        for i in range(0, 13, 2):
            x = foot + (top - foot) * i / 13
            b.line([(x - across, 45.5 - i), (x + across, 45.5 - i)], '#c3cddb', 8)
        b.shape([(top - 4.6, 33), (top - 4, 30.4), (top + 4, 30.4), (top + 4.6, 33)], '#a3afc1', 6, curved=False)
    b.line([(55, 45), (50.5, 33)], SHINE, 8)
    b.line([(58, 45), (62, 33)], SHINE, 8)
    case = b.shape([(45, 48), (48, 45), (64, 45), (67, 49), (64, 55), (48, 55.5)], '#98a5b9', 8, curved=False)
    b.round(case, 4.5, top=0.8, bottom=0.7)
    b.disc(59, 49.8, 4, CHROME, 9)
    b.disc(59, 49.8, 2.2, '#8b98ae', 9)
    b.disc(48, 50.5, 3, '#77839a', 9)
    b.disc(56, 38.5, 3.7, CHROME, 11)  # Luftrenaren.
    b.disc(56, 38.5, 2, '#262d3e', 11)
    b.paint([(54, 36), (55, 36)], SHINE)
    # Raka rör från båda cylindrarna.
    b.tube([(46, 35.5), (43.5, 40), (46, 49), (42, 53), (27, 53.5)], 2, CHROME, both(5), curved=True)
    b.tube([(69, 35.5), (71, 41), (69, 52), (63, 56.3), (27, 56.5)], 2, CHROME, both(6), curved=True)
    b.line([(27, 52.8), (42, 52.5)], SHINE, both(5))
    b.line([(27, 55.8), (62, 55.8)], SHINE, both(6))
    b.tube([(67, 52), (73, 49)], 1.2, STEEL, both(5))
    b.tube([(72, 47.5), (74, 51)], 1.9, CHROME, both(7))  # Fotpinnen långt fram.
    # Bakskärmen är brun och följer däcket.
    guard = b.arc(19, 47, 18.4, 28, 140, 3.4, '#6f3a20', 9, light=1.3, dark=0.6)
    b.round(guard, 5, top=0.75, bottom=1)
    b.arc(19, 47, 18.8, 60, 105, 0.9, '#a9623a', 9, light=1, dark=1)
    # Skyltplåten med hål vid navet, och bakljuset.
    b.shape([(9, 43), (14, 43), (14, 53), (9, 53)], '#2f374a', both(5), curved=False)
    for y in (45, 48, 51):
        b.paint([(11, y), (12, y)], '#8b98ae')
    b.rect(8, 41, 2, 2, '#d8263c', 4)
    # Sissybaren: två rör som böjer ihop sig längst upp.
    bar = b.tube([(18, 47), (15, 34), (8, 9)], 1.4, CHROME, both(5), light=1.3, dark=0.8)
    top = min(y for _, y in bar)
    for x, y in bar:
        # Bågen: ju högre upp, desto närmare varandra, och överst går de ihop.
        b.depths[x, y] = {top: 6.4, top + 1: both(3.8), top + 2: both(4.5)}.get(y, both(5))
    # Svart solosadel med uppvikt bakkant.
    saddle = b.shape([(31.5, 31), (32.5, 26.6), (34.5, 26.2), (37.5, 30), (43, 31), (48.5, 27.5), (51.5, 27.5), (50, 32), (44, 35), (36, 34.5)], '#2b3245', 8, curved=False, light=1.9)
    b.round(saddle, 4.4, top=0.6, bottom=0.9)
    b.line([(35, 31.5), (42, 33), (48, 30.5)], '#434d63', 9)
    tank = b.shape([(47.5, 28.5), (51, 23.5), (57, 18.6), (64, 15.6), (69.5, 15.4), (72.5, 18.5), (71.5, 23.5), (66, 27.5), (56, 29.8)], copper, 7, light=1.7)
    b.round(tank, 4.2, top=0.25, bottom=0.7)
    b.paint([p for p in tank if p[1] - 18 > (72 - p[0]) * 0.33 + 4], '#5b2a13')
    b.line([(53, 24), (58, 20.5), (65, 18)], '#e0a070', 6)
    b.line([(54, 25), (59, 21.5), (64, 19.5)], '#b9693a', 7)
    b.rect(63, 14, 3, 1, CHROME, 2)
    # Den breda gaffeln: krom upptill och ett tjockare ben nertill.
    b.fork((70.5, 12), (86, 32.5), 2.6, CHROME, 4)
    b.fork((85, 31), (97.5, 47.5), 3.8, '#c3cddb', 4)
    b.disc(97.5, 47.5, 1.9, SHINE, both(5))
    b.shape([(69, 13), (73.5, 11), (74.8, 13), (70, 15)], '#8b98ae', 8, curved=False)
    b.shape([(73, 18.5), (77, 16.5), (78, 18.5), (74, 20.5)], '#8b98ae', 8, curved=False)
    b.lamp(77, 17, 3, 4, CHROME, length=4, ring=4.2)
    b.rect(75, 21, 2, 1, '#f59a23', both(6))
    # Dragbar: ett lågt, brett och nästan rakt styre med fyrkantiga kromspeglar.
    b.tube([(71, 12), (70, 9)], 1.8, CHROME, both(2))
    b.rect(69, 8, 2, 2, CHROME, 17)
    b.tube([(69.5, 9), (67, 9.6)], 1.6, CHROME, both(9))
    b.tube([(67, 9.8), (61, 11.3)], 2.2, '#252b3a', both(9))
    b.paint([(60, 11), (60, 12)], CHROME)
    b.line([(67, 8.5), (65.5, 5)], CHROME, both(8))
    b.shape([(61, 1.5), (67, 1), (67, 4.5), (61, 5)], CHROME, both(8), curved=False)
    b.line([(62, 3.5), (65, 3.2)], '#8fa3bf', both(8))
    return b


def night_train():
    """Night Train: svart rakt igenom, eldflammor på tanken, plåtfälgar och två raka kromrör. Måtten kommer från fotot."""
    b = Bike()

    def n(*points):
        """Från fotots pixlar till hojens."""
        return [((x - 55) * 0.119 + 6, 63.6 - (522 - y) * 0.119) for x, y in points]
    black, metal = '#252b3b', '#c3cad4'
    for x, y, outer, rim, depth, face in ((27, 48, 15.4, 7.4, 9, '#77839a'), (101, 48, 14.4, 6.6, 7, '#272e3f')):
        b.wheel(x, y, outer, rim, metal, depth=depth, band=3.4)
        b.disc(x + 0.5, y + 0.5, rim + 0.2, face, 5, light=1.25, dark=0.8)
        for k in range(16):  # Nitarna runt fälgen.
            a = math.pi * k / 8
            b.paint([(math.floor(x + 0.5 + math.cos(a) * (rim + 1.4)), math.floor(y + 0.5 + math.sin(a) * (rim + 1.4)))], '#77839a')
        b.disc(x + 0.5, y + 0.5, 2.6, CHROME, 7)
    b.disc(27.5, 48.5, 4.6, '#59657a', 7, light=1.1)
    b.disc(27.5, 48.5, 2, '#272e3f', 8)
    # Ramen och svingen.
    b.tube(n((400, 320), (430, 400), (420, 470), (640, 470), (700, 380), (718, 250)), 1.9, black, both(4), light=1.7)
    b.tube(n((240, 402), (330, 420), (420, 440)), 2.2, black, both(4), light=1.8)
    b.tube(n((280, 385), (400, 340)), 2, '#30384a', both(4))
    # Motorn: svart med blanka kanter på flänsarna.
    for foot, top in ((575, 545), (640, 690)):
        for i in range(0, 10):
            x, y = foot + (top - foot) * i / 10, 372 - i * 9
            b.tube(n((x - 34, y), (x + 34, y)), 1, '#8390a6' if i % 2 else '#30384a', 8, light=1, dark=1)
        b.shape(n((top - 42, 286), (top - 32, 262), (top + 32, 262), (top + 42, 286)), '#30384a', 7, curved=False, light=1.8)
    b.line(n((570, 375), (556, 300)), CHROME, 9)
    b.line(n((640, 372), (676, 300)), CHROME, 9)
    b.shape(n((478, 392), (560, 380), (660, 370), (684, 400), (660, 446), (480, 444)), '#2b3245', 8, curved=False, light=1.7)
    b.shape(n((478, 392), (536, 388), (538, 432), (482, 436)), '#30384a', 9, curved=False, light=1.9)
    for y in (402, 414, 426):
        b.line(n((486, y), (530, y)), '#59657a', 9)
    b.disc(*n((620, 401))[0], 4.4, '#30384a', 9, light=1.9)
    for y in (396, 404, 412):
        b.line(n((610, y), (636, y)), CHROME, 9)
    b.shape(n((588, 288), (604, 272), (640, 270), (668, 284), (664, 314), (642, 336), (612, 326)), '#262d3e', 11, light=2.2)
    b.shape(n((430, 318), (495, 296), (530, 330), (510, 360), (436, 364)), '#2b3245', 8, curved=False, light=1.8)  # Oljetanken.
    b.disc(*n((490, 292))[0], 1, CHROME, 8)
    # De två raka kromrören.
    for pipe, near in (((528, 318), (528, 356), (506, 376), (175, 377)), 5), (((688, 326), (654, 432), (634, 448), (324, 459)), 6):
        b.tube(n(*pipe), 2.9, CHROME, both(near), light=1.3, dark=0.62)
        (x0, y0), (x1, y1) = n(*pipe[-2:])
        b.line([(x0, y0 - 0.6), (x1, y1 - 0.6)], SHINE, both(near))
    b.tube(n((668, 440), (712, 428)), 1.6, black, both(6), light=1.8)
    b.line(n((712, 424), (748, 378)), CHROME, both(6))
    b.tube(n((404, 310), (400, 366)), 1.6, '#59657a', both(4))
    # Bakskärmen med det svarta beslaget och bultarna.
    guard = b.shape(n((55, 390), (90, 392), (104, 340), (140, 300), (200, 282), (270, 284), (330, 312), (362, 330), (404, 306), (372, 262),
                       (330, 226), (250, 208), (170, 226), (104, 266), (76, 320)), black, 10, curved=False, light=2.1)
    b.round(guard, 5, top=0.6, bottom=1)
    b.shape(n((134, 254), (350, 254), (400, 316), (384, 328), (334, 276), (134, 272)), '#30384a', 11, curved=False, light=1.7)
    b.paint([(int(x), int(y)) for x, y in n((146, 264), (276, 264), (346, 266))], CHROME)
    b.shape(n((82, 262), (106, 262), (106, 306), (84, 306)), '#c92338', 5, curved=False, light=1.5)
    b.shape(n((100, 246), (146, 206), (158, 210), (120, 250)), '#30384a', 5, curved=False, light=1.8)
    b.rect(12, 32, 2, 1, '#f59a23', both(5))
    b.tube(n((250, 250), (232, 180), (188, 40)), 1.5, '#30384a', both(5), light=1.8)
    for x, y in [p for p in b.pixels if p[1] < 8 and p[0] < 40]:
        b.depths[x, y] = {6: both(4.4), 7: both(5)}.get(y, 8)
    saddle = b.shape(n((244, 204), (330, 206), (372, 226), (404, 262), (440, 272), (490, 246), (526, 236), (532, 262), (480, 298), (430, 306), (392, 296),
                       (350, 244), (300, 226), (250, 222)), '#2b3245', 9, curved=False, light=1.9)
    b.round(saddle, 4.6, top=0.6, bottom=0.9)
    b.line(n((262, 214), (340, 220), (384, 262), (430, 288)), '#46526a', 9)
    # Tanken: flammorna börjar i en röd front och slickar bakåt, med blålila kant.
    tank = b.shape(n((536, 250), (548, 220), (596, 192), (650, 178), (700, 176), (728, 194), (732, 236), (712, 260), (620, 264)), '#1f2433', 8, light=2.4)
    b.round(tank, 4.6, top=0.3, bottom=0.75)
    # Rad för rad: hur långt bak det röda når. De långa raderna är tungorna, med blålila spets.
    for y, back, tip in ((23, 80, 0), (24, 76, 2), (25, 71, 3), (26, 78, 2), (27, 75, 2), (28, 69, 4), (29, 74, 2), (30, 79, 1), (31, 74, 3), (32, 80, 0)):
        row = [x for x, i in tank if i == y]
        b.paint([(x, y) for x in row if x >= back], '#ef4a2c')
        b.paint([(x, y) for x in row if x >= 83], '#ff7248')
        b.paint([(x, y) for x in row if back - tip <= x < back], '#7d7fe8')
    b.tube(n((612, 180), (690, 166)), 1.2, CHROME, 3)
    # Framskärmen, gaffeln med svarta bälgar och kromlyktan.
    front_guard = b.shape(n((734, 410), (764, 330), (800, 292), (862, 276), (926, 302), (884, 304), (836, 318), (806, 350), (790, 412)), black, 9, curved=False, light=2.1)
    b.round(front_guard, 4.6, top=0.7, bottom=1)
    b.fork(*n((768, 160), (838, 300)), 2.4, CHROME, 4)
    b.fork(*n((836, 296), (890, 396)), 2.9, '#b4bdc9', 4)
    for i in range(7):
        x, y = n((795 + i * 6, 226 + i * 11))[0]
        b.tube([(x - 1.5, y + 0.4), (x + 1.7, y - 0.8)], 1, '#30384a' if i % 2 else '#1f2433', both(5), light=1, dark=1)
    b.disc(*n((886, 392))[0], 1.8, SHINE, both(5))
    b.shape(n((744, 172), (776, 160), (784, 178), (750, 192)), '#8b98ae', 9, curved=False)
    b.lamp(94, 17, 3, 7, CHROME, length=6, ring=4.4)
    b.rect(95, 26, 2, 1, '#f59a23', both(6))
    # Styret böjer sig bakåt mot föraren.
    b.tube(n((752, 168), (735, 110)), 1.4, CHROME, both(3))
    b.rect(86, 13, 2, 1, CHROME, 14)
    b.tube(n((735, 116), (700, 92), (662, 96)), 1.5, CHROME, both(7), curved=True)
    b.tube(n((664, 96), (612, 118)), 2.2, '#aab4c3', both(8), light=1.4)
    b.line(n((676, 92), (668, 56)), CHROME, both(7))
    b.disc(*n((664, 46))[0], 2.3, '#30384a', both(7), light=1.9)
    b.shape(n((716, 128), (738, 100), (752, 112), (734, 142)), '#30384a', 5, curved=False, light=1.8)
    return b


def gsxr():
    """GSX-R 1000 från 2003: mörkblå och blå med vita svep, rött R, svart buk, guldgaffel och en kort stubbe till ljuddämpare."""
    b = Bike()
    navy, blue, white, black = '#26327f', '#2a4fd0', '#eef2f8', '#232939'
    for x, depth, disc in ((24, 9, 4), (92, 6, 7)):
        b.wheel(x, 50, 13.4, 9.2, '#3f97e6', depth=depth, band=0.9, disc=disc, disc_color='#a3afc1')
        for k in range(3):
            a = 2 * math.pi * k / 3 - math.pi / 2 + 0.3
            for side in (-0.16, 0.16):
                b.tube([(x + 0.5, 50.5), (x + 0.5 + math.cos(a + side) * 9.2, 50.5 + math.sin(a + side) * 9.2)], 1.5, '#30384a', 3, light=1.6)
        b.disc(x + 0.5, 50.5, 1.9, '#59657a', depth + 1)
    # Svingen med RK-märket, kedjan och fjädern.
    b.line([(26, 47.5), (46, 46)], '#8b98ae', 3)
    b.shape([(23, 48.6), (44, 42.5), (47, 47), (44, 50), (24, 52.6)], black, both(4), curved=False, light=1.9)
    b.rect(34, 46, 4, 2, white, both(4))
    b.paint([(35, 46), (36, 47), (37, 46)], '#d8263c')
    b.tube([(43, 32), (41, 44)], 2, '#d5a637', 2)
    # Hjulhuset, hållaren för skylten och fotpinnarna.
    b.shape([(14, 18), (24, 23), (21, 27), (13, 30), (10, 29)], black, 3, curved=False)
    b.line([(34, 29), (39, 40)], CHROME, both(4))
    b.shape([(38, 38), (42, 37), (43, 43), (39, 42)], '#aab4c3', both(5), curved=False)
    b.rect(37, 42, 3, 1, STEEL, both(6))
    # Ramen och motorn bakom kåpan.
    b.shape([(43, 40), (56, 36), (62, 52), (46, 55)], '#39445a', 7, curved=False, light=1.4)
    b.disc(50, 49, 3.2, '#59657a', 9)
    b.shape([(40, 40), (46, 32), (60, 28), (76, 26), (76, 30), (60, 33.5), (50, 39), (45, 46), (41, 45)], '#2b3245', 9, curved=False, light=1.7)
    # Stubben: kort och tjock, strax bakom foten.
    can = b.shape([(33, 47.6), (46.5, 51.4), (45.4, 56.4), (31.6, 52.8)], '#c3cddb', both(6), curved=False, light=1.3, dark=0.65)
    b.paint([p for p in can if p[0] < 33 or p[0] == 45], '#59657a')
    b.line([(34, 49.5), (45, 52.6)], SHINE, both(6))
    b.tube([(46, 54), (56, 56.5)], 2, STEEL, both(5))
    # Den vita bakdelen med grå sida och rött 1000.
    tail = b.shape([(47, 30), (45, 24.5), (36, 21), (26, 14.4), (12, 11), (9.6, 13), (18, 18), (28, 23.6), (38, 31), (46, 33)], white, 7, curved=False, light=1.05, dark=0.8)
    b.round(tail, 3.6, top=0.7, bottom=0.8)
    b.patch([(14, 13.4), (26, 17.4), (33, 23), (24, 20)], '#77839a', light=1, dark=0.85)
    b.paint([(23, 18), (24, 18), (26, 19), (27, 20), (28, 20)], '#d8263c')
    b.shape([(8.4, 11.8), (11.6, 11), (13, 14.4), (10, 14)], '#d8263c', 5, curved=False, light=1.4)
    pad = b.shape([(13, 10.6), (16, 8.8), (26, 11.6), (30, 15.6), (28, 17), (22, 13.6)], '#2b3245', 6, curved=False, light=1.9)
    b.round(pad, 3.2, top=0.7)
    saddle = b.shape([(31, 19.4), (34, 18.6), (40, 23), (50, 24), (50, 27.4), (42, 27.6), (35, 23.6)], '#2b3245', 8, curved=False, light=1.9)
    b.round(saddle, 4, top=0.7)
    # Tanken: mörkblå ovansida, vita och blå kilar ner mot sätet.
    tank = b.shape([(48, 28.5), (49.4, 22.4), (53, 17.4), (59, 14.4), (66, 14.6), (71, 18.4), (73, 25), (64, 29), (52, 31)], navy, 8, light=1.7)
    b.round(tank, 4.6, top=0.3, bottom=0.8)
    b.patch([(48, 31), (50, 25), (58, 21.5), (69, 25.6), (60, 30)], white, light=1, dark=0.85)
    b.patch([(52, 30), (56, 24.5), (65, 26.4), (58, 29.6)], blue, light=1, dark=0.85)
    b.paint([(x, 19) for x in (58, 59, 61, 62, 64, 65)], white)
    # Guldgaffeln, och benen i mörkt nertill.
    b.fork((80, 24), (87, 39), 2.6, '#d9a733', 4)
    b.fork((86, 37), (92.5, 50.5), 2.9, '#39445a', 4)
    b.shape([(84, 44), (88, 43), (89, 48), (85.5, 49)], '#d9a733', both(4), curved=False)
    b.disc(92.5, 50.5, 1.7, STEEL, both(4))
    guard = b.arc(92, 50, 14.8, 38, 160, 2.4, '#272f58', 7, light=1.7)
    b.round(guard, 3.6, top=0.8, bottom=1)
    # Den svarta buken och sidokåpan med svep.
    belly = b.shape([(45, 53), (54, 46), (76, 46), (72, 55), (62, 60), (45, 60), (42, 57)], black, 8, curved=False, light=1.7)
    b.round(belly, 4.2, top=1, bottom=0.6)
    side = b.shape([(53, 36.4), (62, 32.6), (74, 31), (84, 32), (87, 35), (80, 43), (72, 50.6), (60, 54), (48, 54.6), (49, 46)], blue, 9, curved=False, light=1.25, dark=0.8)
    b.round(side, 4.8, top=0.9, bottom=0.7)
    b.patch([(47, 55), (48.5, 50.6), (60, 50.6), (72, 46), (79, 40.6), (74, 48.6), (62, 53.4)], white, light=1, dark=0.85)
    b.patch([(53, 36.4), (58, 34.4), (64, 38), (70, 44), (60, 40)], white, light=1, dark=0.9)
    b.patch([(74, 31), (86, 33), (84.6, 36.4), (76, 34.4), (68, 33.4)], white, light=1, dark=0.9)
    # Det röda R:et.
    for j, row in enumerate(('..rrrrrr', '.rr...rr', '.rrrrrr.', 'rr..rr..', 'rr...rrr')):
        b.paint([(69 + i, 37 + j) for i, c in enumerate(row) if c == 'r'], '#e8303a')
    b.paint([(x, 43) for x in (66, 67, 69, 70, 72, 73)], '#9aa6b8')
    b.shape([(57, 41), (61, 40), (63, 43.4), (59, 44.6)], black, 10, curved=False)
    # Rutan, kåpan och lyktan i nosen.
    b.shape([(74, 17), (78, 8.6), (81.5, 7.4), (89, 14), (93.6, 20.6), (84, 20)], '#53617a', 4, curved=False, light=1.7, dark=1)
    b.line([(78, 15), (83, 11)], '#a9bcd4', 4)
    nose = b.shape([(69, 24), (74, 17), (82, 15.6), (91, 18.4), (97, 24.4), (98.6, 29), (93, 31.6), (84, 33), (72, 31)], navy, 9, curved=False, light=1.6)
    b.round(nose, 4.8, top=0.6, bottom=0.6)
    b.patch([(82, 16), (87, 17), (92, 24), (90, 26), (86, 21)], white, light=1, dark=0.9)
    b.patch([(74, 28.4), (90, 28.6), (92, 31.4), (84, 32.6), (74, 31)], '#1f2433', light=1, dark=1)
    for i, (top, tall) in enumerate(((22, 5), (22, 6), (23, 6), (24, 4), (26, 2))):
        b.rect(93 + i, top, 1, tall, '#dfe8f2', 6 - i)
        b.paint([(93 + i, top), (93 + i, top + tall - 1)], '#ffe9a8')
    b.shape([(72, 10), (78, 8.6), (79, 11.4), (74, 13)], '#262d3e', both(8), curved=False, light=1.8)
    b.line([(78, 12), (81, 16)], '#262d3e', both(6))
    b.tube([(76, 19), (71, 20.4)], 2, '#262d3e', both(6), light=1.7)
    return b


def ktm():
    """Supermoton med breda däck, orange fälgar och ram, och klistermärken överallt. Måtten kommer från fotot."""
    b = Bike()

    def k(*points):
        """Från fotots pixlar till hojens."""
        return [((x - 12) * 0.1 + 7, 63.8 - (668 - y) * 0.1) for x, y in points]
    orange, black = '#f26a1b', '#272e3f'
    bomb = ['#e9edf3', '#cfd6e0', '#d8263c', '#3aa0d8', '#39445a', '#eef2f8', '#f2c23a', '#e0457f', '#3fae72', '#39445a']
    b.wheel(25, 47, 16.2, 10.4, orange, depth=9, band=2, spokes=16, spoke='#30384a', disc=6.6, disc_color='#a9b4c4')
    b.wheel(96, 49, 14.6, 9.2, orange, depth=6, band=1.9, spokes=16, spoke='#30384a', disc=7, disc_color='#8b98ae')
    for x, y, r in ((25.5, 47.5, 10), (96.5, 49.5, 9)):
        for a in (40, 130, 220, 310):  # Några av ekrarna är orange.
            c, d = math.cos(math.radians(a)), math.sin(math.radians(a))
            b.line([(x + c * 3, y + d * 3), (x + c * r, y + d * r)], '#e0642a', 1)
    # Skylthållaren och ljuddämparen under bakdelen.
    b.shape(k((12, 205), (98, 158), (114, 182), (58, 228)), '#30384a', 5, curved=False, light=1.7)
    b.tube(k((100, 168), (150, 162), (210, 182)), 1.6, black, 3, light=1.8)
    can = b.shape(k((176, 218), (212, 192), (430, 385), (392, 408), (286, 330)), '#453c3c', 5, curved=False, light=1.4)
    b.round(can, 2.6)
    b.shape(k((176, 218), (212, 192), (228, 207), (192, 236)), '#2b2628', 5, curved=False)
    # Svingen i aluminium, kedjan och kedjeskyddet.
    b.line(k((350, 432), (440, 425)), '#59657a', 2)
    b.tube(k((330, 412), (425, 432)), 1.6, black, 2)
    arm = b.shape(k((172, 492), (215, 470), (430, 446), (500, 446), (500, 486), (430, 490), (240, 518), (185, 516)), CHROME, both(4), curved=False, light=1.25)
    b.paint([p for p in arm if p[1] >= 49], '#8794a9')
    b.disc(25.5, 47.5, 1.9, '#30384a', both(5))
    # Motorn: mörka kåpor, cylindern lutar framåt.
    b.shape(k((505, 330), (560, 305), (680, 330), (690, 440), (668, 490), (630, 530), (495, 530), (470, 450)), '#363f52', 6, curved=False, light=1.4)
    for y in (322, 338, 354, 370):
        b.line(k((585, y), (672, y + 6)), '#59657a', 7)
    b.shape(k((590, 385), (672, 380), (680, 445), (640, 470), (600, 440)), '#465268', 7, curved=False, light=1.35)
    b.disc(68.5, 45.5, 1.7, '#59657a', 7)
    b.shape(k((494, 498), (640, 486), (668, 478), (632, 534), (495, 532)), '#232939', 7, curved=False, light=1.5)
    b.line(k((512, 518), (548, 518)), '#c3cddb', 7)
    b.tube(k((665, 350), (690, 372), (684, 400), (640, 420)), 2.6, '#2b3347', 7, curved=True, light=1.8)
    # Gallerramen, som syns tydligt mot den mörka motorn.
    for path in (((422, 400), (500, 332), (590, 318)), ((480, 345), (508, 402), (482, 438)), ((425, 402), (478, 438)), ((478, 402), (640, 352)),
                 ((585, 320), (582, 372)), ((500, 335), (585, 372))):
        b.tube(k(*path), 1.7, orange, both(3), light=1.2, dark=0.75)
    b.shape(k((412, 430), (440, 420), (478, 450), (470, 490), (440, 480)), black, both(5), curved=False, light=1.7)
    # Kopplingskåpan med ögat, och det orange oljefilterlocket.
    cover = b.disc(56.5, 41.1, 5.2, '#eef2f8', 8, light=1, dark=0.85)
    b.paint([p for p in cover if p[0] < 55 and p[1] < 41], '#2f8f5b')
    b.paint([p for p in cover if p[0] > 57 and p[1] > 40], '#d8263c')
    b.paint([p for p in cover if p[0] < 55 and p[1] > 43], '#d8263c')
    b.disc(56.7, 41, 2.7, '#f4f7fb', 9, light=1, dark=0.9)
    b.disc(56.9, 41, 1.4, '#3a9fe0', 9, light=1, dark=1)
    b.paint([(56, 40)], '#10151f')
    b.paint([(54, 40), (55, 43)], '#e5788a')
    b.disc(67, 40.7, 1.6, orange, 8)
    b.tube(k((468, 520), (506, 598)), 1.3, black, 1, light=1.8)
    # Bakdelen: svart upptill med rosa rand och ett hjärta, klistermärken nertill.
    low = b.shape(k((212, 212), (292, 318), (400, 392), (432, 392), (505, 328), (498, 298), (400, 330), (300, 268)), '#e9edf3', 5, curved=False)
    b.stickers(low, bomb, 7, 4)
    b.shape(k((205, 168), (270, 178), (335, 215), (430, 252), (485, 300), (402, 334), (292, 270), (214, 210)), black, 5, curved=False, light=1.8)
    b.line(k((222, 172), (300, 200), (345, 240), (392, 318)), '#ee4f9b', 6)
    b.line(k((222, 200), (236, 226)), '#8f86e8', 6)
    b.rect(35, 21, 3, 1, orange, 6)
    b.rect(36, 22, 1, 1, orange, 6)
    b.paint([(46, 24), (49, 26), (44, 25)], orange)
    b.paint([(47, 26), (48, 28)], '#eef2f8')
    # Tanksidan med grafiken.
    side = b.shape(k((478, 258), (600, 248), (740, 262), (826, 284), (806, 312), (732, 380), (690, 346), (640, 322), (505, 304)), '#8390a6', 7, curved=False)
    b.stickers(side, ['#cfd6e0', '#77839a', '#39445a', '#e9edf3', '#4aa3d8', '#39445a', '#d8504a', '#9aa6b8'], 11, 5)
    b.shape(k((700, 318), (775, 292), (790, 312), (735, 352)), '#f2a52a', 7, curved=False, light=1.2)
    b.line(k((712, 344), (748, 328)), '#d8263c', 7)
    b.shape(k((700, 350), (745, 352), (730, 376)), '#ee4f9b', 7, curved=False, light=1, dark=1)
    b.disc(76.8, 26.6, 1.1, '#9ad13c', 7)
    saddle = b.shape(k((268, 176), (330, 205), (440, 218), (560, 205), (640, 188), (694, 192), (605, 245), (500, 254), (400, 248), (330, 216)), '#30384a', 6, curved=False, light=1.6)
    b.round(saddle, 3, top=0.7)
    wing = b.shape(k((600, 246), (645, 210), (694, 190), (765, 214), (828, 276), (740, 266)), '#262d3e', 8, curved=False, light=1.9)
    b.round(wing, 4, top=0.7, bottom=1)
    b.paint([(70, 21), (71, 20), (72, 21), (73, 21)], SHINE)
    # Framskärmen: orange, grafik och svart spets.
    guard = b.shape(k((798, 240), (880, 238), (985, 290), (942, 298), (862, 274), (806, 264)), '#8390a6', 6, curved=False)
    b.stickers(guard, ['#e9edf3', '#39445a', '#ee4f9b', '#f2a52a', '#39445a'], 3, 5)
    b.paint([p for p in guard if p[0] < 88], orange)
    b.paint([p for p in guard if p[0] > 99 or (p[0] > 92 and (p[0], p[1] + 1) not in guard)], '#262d3e')
    # Upp och ner-gaffeln: tjocka svarta rör, kromade ben och de rosa skydden.
    b.fork(*k((768, 118), (852, 392)), 3.2, '#2b3347', 4)
    b.fork(*k((850, 388), (912, 528)), 2.6, CHROME, 4)
    b.tube(k((880, 372), (938, 530)), 2.4, '#262d3e', both(4), light=1.7)
    b.line(k((892, 420), (930, 496)), '#ee4f9b', both(5))
    b.paint([p for p in ((95, 39), (94, 37), (97, 43))], '#e9edf3')
    b.disc(97, 49.6, 1.9, '#30384a', both(5))
    b.shape(k((722, 150), (762, 136), (770, 152), (730, 168)), orange, 8, curved=False)
    # Lyktmasken, svart med orange och rosa kant, och glaset ytterst.
    mask = b.shape(k((752, 118), (778, 104), (802, 118), (832, 190), (842, 232), (798, 236), (770, 200)), '#262d3e', 6, curved=False, light=1.8)
    b.round(mask, 3.2, top=0.5, bottom=0.8)
    b.line(k((802, 124), (832, 196)), '#465268', 4)
    b.line(k((800, 160), (822, 226)), '#ee4f9b', 5)
    b.rect(84, 13, 2, 2, orange, 6)
    for i, (top, tall) in enumerate(((19, 4), (19, 4), (20, 2))):
        b.rect(88 + i, top, 1, tall, '#ffe9a8', 5 - i)
        b.paint([(88 + i, top)], '#fff8e0')
    # Styret med svarta handtag och orange detaljer.
    b.tube(k((748, 140), (742, 104)), 1.5, black, both(2))
    b.rect(79, 10, 2, 1, orange, 13)
    b.tube([(79.5, 10.5), (77.5, 8.5)], 1.6, black, both(7), light=1.7)
    b.tube([(77.5, 8.5), (72.5, 7)], 2.3, '#30384a', both(9), light=1.6)
    b.rect(77, 7, 1, 3, orange, both(9))
    b.rect(79, 8, 3, 1, '#d8504a', both(8))
    return b


def crescent():
    """Farfars moped: lågt insteg, snedställd tank, högt styre, stor rund lykta och Sachsmotor. Efter foto."""
    b = Bike()
    red, tank_red, grey = '#c42a35', '#e0502c', '#9da7b5'
    for x, wide in ((36, 5), (83, 5)):
        b.wheel(x, 53, 10.4, 6, '#c3cad4', depth=wide, band=1)
        plate = b.disc(x + 0.5, 53.5, 6, '#b4bdc9', 3, light=1.1, dark=0.85)
        # De små fönstren i plåtfälgen.
        for k in range(8):
            a = math.pi * k / 4 + 0.39
            i, j = math.floor(x + 0.5 + math.cos(a) * 4.4), math.floor(53.5 + math.sin(a) * 4.4)
            if (i, j) in plate:
                b.paint([(i, j)], '#39445a')
        b.disc(x + 0.5, 53.5, 2.4, '#d8dee8', 5)
        b.disc(x + 0.5, 53.5, 1, '#77839a', 6)
    # Kromskärmarna med stag.
    b.arc(36, 53, 11.7, 32, 190, 1.8, CHROME, 6, light=1.35, dark=0.65)
    b.arc(83, 53, 11.7, 25, 195, 1.8, CHROME, 6, light=1.35, dark=0.65)
    b.line([(26.5, 47), (36, 53)], grey, both(3))
    b.line([(89.5, 44), (84, 53)], grey, both(3))
    b.line([(73, 50), (83, 53.5)], grey, both(3))
    b.rect(23, 43, 2, 3, '#d8263c', 3)
    b.paint([(23, 43)], '#ff6b78')
    # Bakramen, kedjeskyddet och den kromade stötdämparen.
    b.shape([(39, 50.5), (55, 48.5), (57, 53.5), (41, 54.5)], '#272e3f', 4, curved=False, light=1.7)
    b.tube([(37, 54.5), (47, 53.8)], 1.5, red, both(3))
    b.line([(40, 56.5), (56, 56.5)], '#59657a', 1)
    # Sachsmotorn: rund kåpa och liggande cylinder med flänsar.
    b.shape([(60, 48), (66, 47.5), (68.5, 49), (68, 55), (61, 55)], '#6f7b90', 6, curved=False)
    for y in (49, 51, 53):
        b.line([(62, y + 0.5), (69, y + 0.5)], '#d0d8e2', 7)
    b.disc(58, 52.2, 3.6, '#c3cad4', 7)
    b.paint([(56, 52), (57, 52), (59, 52), (60, 52)], '#8b98ae')
    b.tube([(67, 55), (62, 58), (48, 58.5), (40, 58.5)], 1.5, '#8b98ae', 4, curved=True)
    # Pedalen och stödet.
    b.tube([(52, 52.5), (53.5, 58)], 1.3, CHROME, both(4))
    b.shape([(51, 58), (56, 58), (56, 60.4), (51, 60.4)], '#272e3f', both(5), curved=False, light=1.8)
    b.tube([(56.5, 55), (59.5, 62.5)], 1.3, grey, 3)
    # Ramen: från sadelstolpen ner till det låga insteget med fotplattorna.
    b.tube([(46.5, 31), (52, 42), (57, 45.5), (65, 44.5)], 3, red, 3, curved=True, light=1.4)
    b.tube([(46.5, 32), (43.5, 26)], 1.4, CHROME, 2)
    boards = b.shape([(49.5, 45.6), (53, 44.6), (66, 44), (68, 46), (66.5, 49), (62, 49), (58, 46.8), (52, 47)], red, 9, curved=False, light=1.5)
    b.paint([p for p in boards if p[1] == 45 and p[0] % 2], '#e86a70')
    # Pakethållaren är en smal öppen båge. Ingen dyna där.
    b.shape([(38, 38.5), (47, 35.5), (52, 41.5), (50, 42.5), (40, 41.5)], red, 3, curved=False, light=1.4)
    b.line([(47, 35.5), (36, 36.5), (27, 38.5)], '#d8505a', both(2))
    b.line([(27, 39.5), (40, 40.5)], red, both(2))
    b.rect(27, 38, 1, 2, red, 4)
    b.line([(35, 37), (37, 40)], red, 4)
    b.tube([(41, 41), (39, 46.5)], 2.4, grey, both(4))
    b.tube([(39, 46.5), (37, 53)], 1.7, CHROME, both(4))
    # Den svarta sadeln med söm.
    saddle = b.shape([(36, 27.4), (37.5, 23.6), (41.5, 21.6), (45.5, 23), (51.5, 23.8), (52, 27), (46, 28.6), (40, 29)], '#272e3f', 7, light=2)
    b.round(saddle, 3.8, top=0.6, bottom=0.8)
    b.line([(37, 26.5), (44, 26.6), (51, 25.8)], '#4a556c', 7.6)
    # Tanken hänger snett för sig själv, mer orange än ramen.
    tank = b.shape([(68, 26), (72, 26.5), (74.6, 30), (73.6, 34.5), (65.5, 44), (60, 43.4), (60.6, 38)], tank_red, 5, light=1.3)
    b.round(tank, 3, top=0.5, bottom=0.6)
    b.line([(63.5, 38), (69, 29)], '#ff9a76', 5)
    b.shape([(68, 23.6), (71.5, 24.4), (71, 26.6), (67.4, 25.8)], CHROME, 4, curved=False)
    # Gaffeln: två röda ben upptill, grå nertill.
    b.fork((75.5, 23), (80.8, 42), 3, red, 4)
    b.fork((80.5, 41.5), (83.5, 53.5), 2, '#aab4c3', 4)
    b.tube([(80, 41), (81.6, 40.6)], 1.8, '#59657a', both(4))
    b.disc(83.5, 53.5, 1.6, SHINE, both(4))
    b.shape([(74, 21), (77.5, 20.5), (78.5, 24), (75, 24.5)], red, 8, curved=False)
    b.shape([(77, 24), (84, 25), (84, 27.6), (79.5, 29)], red, both(5), curved=False)
    b.lamp(88, 24, 3, 5, '#272e3f', length=8, ring=4.8)
    # Kupan är svart bak och krom fram.
    for x in (84, 85, 86):
        rows = [y for y in range(64) if (x, y) in b.pixels and 21 <= y <= 31]
        b.paint([(x, y) for y in rows], CHROME)
        b.paint([(x, rows[1])], SHINE)
        b.paint([(x, y) for y in rows[-3:]], '#77839a')
    # Det höga styret sveper bakåt.
    b.rect(74, 19, 2, 2, CHROME, 5)
    b.tube([(75, 19.5), (71, 18.5), (66, 11.5), (62, 8.5), (58.5, 9.5)], 1.5, CHROME, both(6), curved=True, light=1.3)
    b.tube([(59, 9.2), (53.5, 15.5)], 2.1, '#272e3f', both(6), light=1.7)
    b.line([(62, 10), (69, 13), (75, 20)], '#77839a', both(4), curved=True)  # Vajern.
    return b


def knobbly(b, x, y, outer, rim, depth, color, spokes, spoke):
    """Ett crosshjul med klossar runt däcket."""
    b.wheel(x, y, outer, rim, color, depth=depth, band=1.4, spokes=spokes, spoke=spoke, disc=5, disc_color='#8b98ae')
    for k in range(26):
        a = 2 * math.pi * k / 26
        i, j = math.floor(x + 0.5 + math.cos(a) * (outer + 0.5)), math.floor(y + 0.5 + math.sin(a) * (outer + 0.5))
        if (i, j) not in b.pixels and 0 <= i < 120 and 0 <= j < 64:
            b.rect(i, j, 1, 1, '#333c50', depth * 0.8)


def dirt_bike(plastic, light, seat, tubes, upper_fork, lower_fork, rims, enduro):
    """En fyrtaktare på knoppdäck. Crossaren har aluminiumram och nummerplåt fram, enduron rörram och lykta."""
    b = Bike()
    alu = '#bcc5d1'
    knobbly(b, 24, 47, 15.4, 10.6, 8, rims, 18, '#a9b4c4')
    knobbly(b, 96, 47, 15.8, 12, 5, rims, 18, '#a9b4c4')
    # Kedjan i guld, drevet och svingen.
    b.disc(24.5, 47.5, 5.2, '#c9a24a', 1, light=1.2, dark=0.8)
    b.disc(24.5, 47.5, 4.4, '#c3cad4', 1, light=1.1, dark=0.85)
    for a in range(0, 360, 60):
        b.paint([(math.floor(24.5 + math.cos(math.radians(a)) * 3.2), math.floor(47.5 + math.sin(math.radians(a)) * 3.2))], '#39445a')
    b.line([(25, 42.4), (53, 43.4)], '#c9a24a', 1)
    b.line([(25, 52.6), (53, 48.6)], '#c9a24a', 1)
    b.shape([(23, 46), (40, 44.2), (54, 43), (56, 47.6), (40, 48.4), (24, 49.6)], alu, both(4), curved=False, light=1.25, dark=0.7)
    b.disc(24.5, 47.5, 1.8, '#59657a', both(4))
    b.tube([(51, 32), (47, 43)], 2.4, '#59657a', 3)  # Fjädern.
    # Ljuddämparen sticker ut under bakskärmen.
    b.tube([(48, 34), (38, 32)], 2.2, '#a08a68', both(4))
    can = b.tube([(38, 31.4), (17, 24.6)], 5.4, '#2b3245' if not enduro else '#b4bdc9', both(5), light=1.7, dark=0.7)
    b.paint([p for p in can if p[0] in (36, 20)], '#aab4c3')
    b.paint([p for p in can if p[0] < 17], '#1d2331')
    # Motorn och avgasröret fram.
    b.shape([(57, 32), (68, 30), (70, 38), (68, 42), (58, 42)], '#7f8ba0', 6, curved=False)
    for y in (33, 35, 37):
        b.line([(58, y + 0.5), (68, y - 0.5)], '#a9b4c5', 6)
    b.shape([(54, 41), (68, 40), (72, 45), (68, 51), (56, 51.4), (53, 47)], '#8e9aae', 8, curved=False)
    b.disc(66, 45.6, 3, '#aab4c3', 9)
    b.disc(66, 45.6, 1.5, '#c3cddb', 9)
    b.disc(59.5, 46.6, 3, '#77839a', 9)
    b.paint([(65, 44), (58, 45)], SHINE)
    b.tube([(69, 32), (74.6, 35), (74, 41), (68, 45.4)], 2, '#a08a68' if not enduro else '#aab4c3', 7, curved=True, light=1.35)
    # Ramen.
    if enduro:
        b.tube([(79, 17), (74, 34), (73, 48), (69, 52), (56, 52), (53, 46)], 1.8, tubes, both(4), light=1.25)
        b.tube([(78, 19), (62, 28), (53, 36), (53, 47)], 1.8, tubes, both(4), light=1.25)
    else:
        b.tube([(79, 18), (74, 32), (73, 47), (69, 51.6), (56, 52)], 1.8, alu, both(4))
        b.tube([(77, 19), (66, 27), (57, 35), (54, 43), (55, 51)], 3.6, alu, both(4), curved=True, light=1.25, dark=0.75)
    b.tube([(56, 53), (62, 54)], 1.7, '#59657a', both(6))  # Fotpinnen.
    # Plasten: sidokåpan, bakskärmen och kylarvingen.
    side = b.shape([(56, 30), (46, 26.4), (36, 24), (31, 25), (37, 32.6), (50, 37.6), (55.4, 37)], plastic, 6, curved=False, light=light)
    b.round(side, 3.4, top=0.8, bottom=0.8)
    tail = b.shape([(44, 22.4), (34, 18.6), (20, 14.6), (8, 13), (6.4, 14.4), (18, 18.6), (28, 23), (36, 28), (44, 27)], plastic, 6, curved=False, light=light)
    b.round(tail, 3.4, top=0.7, bottom=1)
    wing = b.shape([(54, 28.4), (62, 24), (71, 18.4), (75, 20.4), (83.4, 29.6), (77.6, 38), (73.6, 36), (68, 31.6), (58, 32)], plastic, 9, curved=False, light=light)
    b.round(wing, 4.8, top=0.7, bottom=0.8)
    saddle = b.shape([(33, 19), (44, 19.6), (56, 22.6), (64, 20.8), (72, 16.4), (74.4, 17.4), (68, 23), (57, 28), (44, 25), (34, 21.4)], seat, 6, curved=False, light=1.6)
    b.round(saddle, 3.2, top=0.65)
    # Den höga framskärmen.
    guard = b.shape([(83, 26.4), (91, 22.6), (101, 23.6), (110.6, 29.4), (111, 31), (101, 27.4), (92, 26.6), (86, 29.4)], plastic, 6, curved=False, light=light)
    b.round(guard, 3.4, top=0.8, bottom=1)
    # Upp och ner-gaffeln med skydd nertill.
    b.fork((78.6, 10), (88, 30.6), 3, upper_fork, 4)
    b.fork((87.4, 29.4), (92, 39), 2.2, CHROME, 4)
    b.tube([(91, 35.4), (96.4, 47.4)], 2.6, lower_fork, both(4), light=1.5)
    b.disc(96.5, 47.5, 1.8, '#c3cad4', both(5))
    b.shape([(76, 11.6), (81, 9.6), (82.4, 12), (77.4, 14)], '#aab4c3', 8, curved=False)
    b.shape([(82, 24), (86, 22.4), (87.2, 24.8), (83, 26.4)], '#aab4c3', 8, curved=False)
    # Styret med skumrulle och handtag.
    b.tube([(78.6, 10.4), (77, 5.6), (73.6, 5)], 1.5, '#59657a', both(5), light=1.5)
    b.rect(77, 7, 2, 2, '#262d3e', 9)
    b.tube([(74, 5), (67.4, 6.4)], 2.2, '#262d3e', both(8), light=1.7)
    return b


def crf():
    """Honda CRF450R 2009, helt svart, med guldgaffel, aluminiumram och svart ljuddämpare. Efter foto."""
    b = dirt_bike('#262d3d', 2.1, '#3f4759', None, '#cdb277', '#262d3d', '#c9d0da', enduro=False)
    b.shape([(83, 9.4), (86, 9), (90, 20), (87, 22.6), (84.4, 20.4)], '#262d3d', 6, curved=False, light=1.9)  # Nummerplåten.
    b.paint([(x, 23) for x in range(46, 52)], '#c9a94e')  # Märket på sadeln.
    b.line([(62, 27), (73, 23)], '#465268', 9)
    b.line([(39, 27.6), (52, 32.6)], '#465268', 7)
    b.line([(74, 32), (79, 30)], '#465268', 9)
    b.rect(66, 6, 1, 2, '#e8c23a', both(8))
    b.line([(74, 7), (79, 8.4)], '#d23a55', both(7))
    return b


def exc():
    """KTM 450 EXC i standardutförande: orange och svart, orange rörram, lykta i masken och bakljus."""
    orange = '#f2701f'
    b = dirt_bike(orange, 1.3, '#2b3245', orange, '#e8a24a', '#30384a', '#aab4c3', enduro=True)
    b.patch([(33, 25), (44, 27), (55, 31.6), (55, 36.8), (48, 36), (38, 32)], '#262d3d', light=1.5)
    b.patch([(40, 28), (50, 31.6), (51, 34), (44, 32.4)], '#eef2f8', light=1, dark=0.9)
    b.patch([(66, 29.6), (74, 27.6), (80, 30), (77, 36), (73, 34)], '#262d3d', light=1.4)
    b.patch([(66, 26), (73, 23), (76, 25), (70, 28)], '#eef2f8', light=1, dark=0.9)
    mask = b.shape([(83, 9.6), (87, 9.2), (91, 15), (91.6, 21), (87, 23.4), (83.6, 20)], orange, 7, curved=False)
    b.round(mask, 3.8, top=0.6, bottom=0.7)
    b.patch([(85, 10), (87, 9.8), (88, 13), (86, 13)], '#262d3d', light=1.4)
    for i, (top, tall) in enumerate(((15, 5), (15, 5), (16, 3))):
        b.rect(89 + i, top, 1, tall, '#ffe9a8', 5 - i)
        b.paint([(89 + i, top)], '#fff8e0')
    b.rect(7, 14, 3, 2, '#d8263c', 4)
    b.shape([(8, 16), (14, 17.6), (13, 25), (9, 24)], '#262d3d', 3, curved=False, light=1.6)
    b.shape([(66, 3.6), (69, 2.6), (71, 8.4), (67.4, 9)], '#f2701f', both(9), curved=False)  # Handskydden.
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
    b.tube([(75.5, 15), (77, 11.5), (74, 10.5)], 1.5, '#39445a', both(6))
    b.tube([(75, 10.5), (69, 9.5)], 2, '#262d3d', both(6))
    return b


def grey(color):
    """Reservhojarna är målade i en enda blågrå ton."""
    level = min(1, (color[0] * 0.35 + color[1] * 0.45 + color[2] * 0.2) / 255)
    return tuple(int(40 + (c - 40) * level) for c in (196, 214, 246))


if __name__ == '__main__':
    chopper().save('harley-chopper')
    gsxr().save('suzuki-gsx-r-1000-2003')
    crf().save('honda-crf450r-2009')
    exc().save('ktm-450-exc')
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
