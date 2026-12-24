"""Nachtgeschöpfe des Sternenbruchs: Splitter, Schatten und Spiegel."""
import math

from formen import Modell
from gegner import gang, leuchtaugen
from skelett import keys, sin


def sternling():
    """Gefallenes Sternchen: watschelt auf zwei Zacken. Der Schwarm der ersten Nacht."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.42)), ('fussR', 'koerper', (-0.12, 0, 0.28)), ('fussL', 'koerper', (0.12, 0, 0.28))]

    def move(t):
        s = sin(t)
        return {'koerper': {'r': (8, 20 * s, 10 * s), 'p': (0, 0, 0.09 * abs(s))}, 'fussR': (26 * s, 0, 0), 'fussL': (-26 * s, 0, 0)}

    def attack(t):  # Drehung wie ein Kreisel
        return {'koerper': {'r': (10, 0, 360 * t), 'p': (0, 0, 0.18 * math.sin(math.pi * t))}}

    m = Modell('sternling', b, {'move': (0.5, True, move), 'attack': (0.5, False, attack)})
    d, h, g = '#4a3fae', '#a99cff', '#fff3a0'
    m.ball((0, 0, 0.45), (0.2, 0.15, 0.2), d, seg=12, rings=8, bone='koerper', top=h)
    for i, w in enumerate((0, 72, 144, 216, 288)):  # fünf Zacken; die unteren sind die Beine
        bein = {2: 'fussL', 3: 'fussR'}.get(i, 'koerper'); a = math.radians(w)
        m.crystal((0.1 * math.sin(a), 0, 0.45 + 0.1 * math.cos(a)), 0.135, 0.38, d, seg=4, turn=(0, w, 0), tip=0.75, bone=bein, top=h if i in (0, 1, 4) else None)
        m.ball((0.45 * math.sin(a), 0, 0.45 + 0.45 * math.cos(a)), 0.05, g, seg=6, rings=4, bone=bein, glow=1)
    leuchtaugen(m, 'koerper', -0.145, 0.49, 0.075, 0.05, g, 0)
    m.ball((0, -0.155, 0.39), (0.045, 0.015, 0.02), g, seg=7, rings=4, bone='koerper', glow=0.9)
    return m


def blinzler():
    """Blinzelkatze: verschwindet, steht plötzlich hinter dir und kratzt."""
    beine = [('vR', -0.11, -0.2), ('vL', 0.11, -0.2), ('hR', -0.12, 0.24), ('hL', 0.12, 0.24)]
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.45)), ('kopf', 'koerper', (0, -0.3, 0.58)), ('s1', 'koerper', (0, 0.34, 0.52)), ('s2', 's1', (0, 0.5, 0.76))] + [(n, 'koerper', (x, y, 0.42)) for n, x, y in beine]

    def move(t):
        p = {'koerper': {'r': (5 * sin(t, 0.1), 0, 0), 'p': (0, 0, 0.04 * sin(t, 0.3))}, 'kopf': (-4 * sin(t), 0, 0), 's1': (10 * sin(t), 0, 22 * sin(t)), 's2': (14 * sin(t, -0.2), 0, 30 * sin(t, -0.2))}
        for (n, _, _), ph in zip(beine, (0.0, 0.5, 0.55, 0.05)):
            p[n] = (44 * sin(t, ph), 0, 0)
        return p

    def attack(t):  # aus dem Nichts, dann Prankenhieb
        s = keys(t, (0, 0.02), (0.18, 1.0), (1, 1.0)); k = keys(t, (0, 1.0), (0.6, 1.0), (0.72, -1.0), (1, 0.0)); u, f = max(0, k), max(0, -k)
        return {'root': {'s': (s, s, s)}, 'koerper': {'r': (-24 * u + 16 * f, 0, 0), 'p': (0, 0.05 * u - 0.2 * f, 0.05 * u)}, 'kopf': (18 * u, 0, 0), 'vR': (-60 * u - 90 * f, 0, 20 * u), 'vL': (-60 * u - 90 * f, 0, -20 * u), 's1': (-20 * u, 0, 0)}

    def weg(t):
        s = max(0.01, 1 - t * 1.1)
        return {'root': {'s': (s, s, 1 + 0.8 * t if s > 0.02 else 0.01), 'r': (0, 0, 240 * t)}}

    m = Modell('blinzler', b, {'move': (0.5, True, move), 'attack': (0.8, False, attack), 'cast': (0.3, False, weg)})
    d, h, g = '#2d2160', '#7a62d0', '#52ffd6'
    m.ball((0, 0.04, 0.48), (0.15, 0.34, 0.16), d, seg=12, rings=8, bone='koerper', top=h)
    m.ball((0, -0.38, 0.64), (0.17, 0.16, 0.15), d, seg=12, rings=8, bone='kopf', top=h)
    m.ball((0, -0.52, 0.6), (0.075, 0.05, 0.05), h, seg=8, rings=5, bone='kopf')
    leuchtaugen(m, 'kopf', -0.52, 0.68, 0.08, 0.05, g, 26)
    for s in (-1, 1):
        m.crystal((s * 0.11, -0.36, 0.73), 0.08, 0.32, d, seg=4, turn=(-8, s * 22, 0), tip=0.7, bone='kopf', top=h); m.crystal((s * 0.115, -0.395, 0.76), 0.04, 0.22, g, seg=4, turn=(-8, s * 22, 0), tip=0.7, bone='kopf', glow=0.8)
        for y in (-0.08, 0.08, 0.24):
            m.slab((s * 0.142, y, 0.55), (0.02, 0.035, 0.12), g, turn=(0, -s * 20, 0), bone='koerper', glow=0.9)
    m.tube([(0, 0.34, 0.52), (0, 0.5, 0.74), (0, 0.44, 0.98), (0, 0.56, 1.14)], [0.055, 0.045, 0.04, 0.03], d, seg=7, bones=['s1', 's2', 's2', 's2'], top=h)
    m.ball((0, 0.57, 1.16), 0.065, g, seg=8, rings=5, bone='s2', glow=1)
    for n, x, y in beine:
        m.tube([(x, y, 0.44), (x, y + (0.05 if y > 0 else 0), 0.24), (x, y, 0.06)], [0.065, 0.045, 0.04], d, seg=7, bone=n); m.ball((x, y - 0.04, 0.04), (0.05, 0.075, 0.04), g if y < 0 else h, seg=7, rings=4, bone=n, glow=0.7 if y < 0 else 0)
    return m


def qualle():
    """Himmelsqualle: treibt stoßweise heran. Der Schwarm der zweiten Nacht."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.95)), ('schirm', 'koerper', (0, 0, 1.0))] + [k for i in range(5) for k in ((f'a{i}', 'koerper', (0.16 * math.cos(i * 1.2566), 0.16 * math.sin(i * 1.2566), 0.88)), (f'e{i}', f'a{i}', (0.17 * math.cos(i * 1.2566), 0.17 * math.sin(i * 1.2566), 0.58)))]

    def move(t):
        k = sin(t)  # zusammenziehen, dann gleiten
        p = {'koerper': {'p': (0, 0, 0.13 * sin(t, -0.2)), 'r': (10, 0, 0)}, 'schirm': {'s': (1 - 0.14 * k, 1 - 0.14 * k, 1 + 0.16 * k)}}
        for i in range(5):
            w = i * 1.2566; q = 16 * sin(t, -0.15)
            p[f'a{i}'] = (18 + q * math.sin(w), -q * math.cos(w), 0); p[f'e{i}'] = (14 + 20 * sin(t, -0.3 + 0.1 * i), 12 * sin(t, 0.15 * i), 0)
        return p

    m = Modell('qualle', b, {'move': (1.1, True, move), 'attack': (1.1, True, move)})
    d, h, g = '#2b4fa8', '#9adcff', '#6ff0ff'
    m.lathe([(0, 1.3), (0.14, 1.27), (0.27, 1.16), (0.33, 1.0), (0.33, 0.92)], (0, 0, 0), d, seg=16, bone='schirm', top=h, wave=lambda a, i: 1 + (0.06 * math.cos(8 * a) if i >= 3 else 0))
    m.lathe([(0.33, 0.92), (0.2, 0.95), (0, 0.97)], (0, 0, 0), g, seg=16, bone='schirm', glow=0.8)
    m.lathe([(0.345, 0.95), (0.355, 0.92), (0.33, 0.895)], (0, 0, 0), '#e8faff', seg=16, bone='schirm', glow=0.9, wave=lambda a, i: 1 + 0.06 * math.cos(8 * a))
    for i in range(5):
        w = i * 1.2566 + 0.6; m.ball((0.235 * math.cos(w), 0.235 * math.sin(w), 1.185), (0.05, 0.05, 0.035), g, seg=7, rings=4, bone='schirm', glow=1)
        w = i * 1.2566; x, y = math.cos(w), math.sin(w)
        m.tube([(0.16 * x, 0.16 * y, 0.94), (0.18 * x, 0.18 * y, 0.74), (0.16 * x, 0.16 * y, 0.56), (0.19 * x, 0.19 * y, 0.3)], [0.04, 0.034, 0.028, 0.008], d, seg=5, bones=[f'a{i}', f'a{i}', f'e{i}', f'e{i}'], top=h); m.ball((0.19 * x, 0.19 * y, 0.28), 0.035, g, seg=6, rings=4, bone=f'e{i}', glow=1)
    leuchtaugen(m, 'schirm', -0.315, 1.06, 0.1, 0.045, '#ffffff', 0)
    return m


def strahlauge():
    """Strahlauge: schwebendes Auge im Splitterkranz, brennt eine gerade Linie."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 1.0)), ('auge', 'koerper', (0, 0, 1.0)), ('lidO', 'koerper', (0, 0, 1.0)), ('lidU', 'koerper', (0, 0, 1.0)), ('kranz', 'koerper', (0, 0, 1.0))]

    def move(t):
        z = 30 * max(0, 1 - abs(t - 0.8) / 0.06)  # ab und zu ein Blinzeln
        return {'koerper': {'p': (0, 0, 0.09 * sin(t))}, 'auge': (5 * sin(2 * t), 0, 9 * sin(t)), 'lidO': (z, 0, 0), 'lidU': (-z, 0, 0), 'kranz': {'r': (12 * sin(t), 72 * t, 0)}}

    def attack(t):  # Lider auf, Kranz dreht hoch
        k = keys(t, (0, 0.0), (0.6, 1.0), (0.8, 1.0), (1, 0.0)); r = 0.3 if 0.66 < t < 0.8 else 0
        return {'koerper': {'p': (0.02 * sin(12 * t) * k, 0.14 * r, 0)}, 'auge': {'s': 1 + 0.12 * k}, 'lidO': (-26 * k, 0, 0), 'lidU': (26 * k, 0, 0), 'kranz': {'r': (0, 360 * t, 0), 's': 1 - 0.2 * k + r}}

    m = Modell('strahlauge', b, {'move': (2.2, True, move), 'attack': (1.5, False, attack)})
    d, h, g = '#33286e', '#8e7ae0', '#ff4fa3'
    m.ball((0, 0, 1.0), 0.34, '#d8d0f0', seg=16, rings=11, bone='auge', top='#ffffff')
    m.ball((0, -0.25, 1.0), (0.2, 0.13, 0.2), g, seg=14, rings=8, bone='auge', glow=0.95); m.ball((0, -0.34, 1.0), (0.075, 0.06, 0.13), '#1a0820', seg=10, rings=7, bone='auge'); m.ball((-0.07, -0.37, 1.09), 0.035, '#ffffff', seg=6, rings=4, bone='auge', glow=1)
    halb = lambda oben: (lambda q: q if (q[2] > 0.09) == oben or not oben and q[2] < -0.09 else np_flach(q, 0.09 if oben else -0.09))  # noqa: E731
    m.ball((0, 0.02, 1.0), 0.385, d, seg=16, rings=10, warp=halb(True), bone='lidO', top=h); m.ball((0, 0.02, 1.0), 0.385, d, seg=16, rings=10, warp=halb(False), bone='lidU')
    for i in range(8):
        w = i * math.pi / 4; r = 0.6; gross = i % 2 == 0
        m.crystal((r * math.cos(w), 0.04, 1.0 + r * math.sin(w)), 0.075 if gross else 0.05, 0.34 if gross else 0.22, h if gross else g, seg=4, turn=(0, 90 - math.degrees(w), 0), bone='kranz', glow=0 if gross else 0.85, tip=0.6)
    for s in (-1, 0, 1):
        m.tube([(s * 0.12, 0.28, 0.86), (s * 0.18, 0.4, 0.64), (s * 0.14, 0.46, 0.44)], [0.045, 0.032, 0.008], d, seg=6, bone='koerper', top=h)
    return m


def np_flach(q, z):
    """Punkt auf die Ebene z drücken: macht aus einer Kugel eine geschlossene Kappe."""
    q = q.copy(); q[2] = z
    return q


def spiegelwacht():
    """Spiegelwacht: hinter dem großen Schild kaum zu verletzen; nach dem Stoß steht sie offen."""
    b = [('root', None, (0, 0, 0)), ('huefte', 'root', (0, 0, 0.6)), ('brust', 'huefte', (0, 0, 0.75)), ('kopf', 'brust', (0, 0, 1.3)), ('schild', 'brust', (0.1, -0.35, 0.95)), ('speer', 'brust', (-0.36, 0, 1.1)), ('beinR', 'root', (-0.15, 0, 0.58)), ('beinL', 'root', (0.15, 0, 0.58))]

    def move(t):
        s = sin(t)
        return {'huefte': {'p': (0, 0, 0.03 * abs(s))}, 'brust': (6, 0, 4 * s), 'kopf': (0, 0, -4 * s), 'schild': (0, 0, -3 * s), 'speer': (4 * s, 0, 0), **gang([('beinR', 0), ('beinL', 0.5)], 26, 0.07)(t)}

    def attack(t):  # Stoß, danach hängt der Schild
        k = keys(t, (0, 0.0), (0.26, -1.0), (0.34, 1.0), (0.45, 0.6), (1, 0.0)); o = keys(t, (0, 0.0), (0.3, 0.2), (0.42, 1.0), (0.85, 1.0), (1, 0.0))
        return {'huefte': {'p': (0, -0.16 * max(0, k), -0.05 * o)}, 'brust': (6 + 12 * o, 0, 24 * k), 'kopf': (12 * o, 0, -16 * k), 'schild': {'r': (0, 34 * o, 66 * o), 'p': (0.3 * o, 0.12 * o, -0.12 * o)}, 'speer': {'p': (0, -0.5 * k, 0), 'r': (0, 0, 0)}, 'beinR': (-18 * max(0, k), 0, 0), 'beinL': (16 * max(0, k), 0, 0)}

    m = Modell('spiegelwacht', b, {'move': (0.9, True, move), 'attack': (1.9, False, attack)})
    d, h, g = '#4d4a8c', '#c2c8ff', '#8affea'
    m.lathe([(0.12, 1.24), (0.27, 1.16), (0.29, 1.0), (0.19, 0.78), (0.24, 0.62)], (0, 0, 0), d, seg=8, squash=(1, 0.75), bone='brust', flat=True, top=h)
    m.crystal((0, -0.2, 0.94), 0.07, 0.2, g, seg=4, bone='brust', glow=0.95)
    m.lathe([(0.24, 0.72), (0.31, 0.44)], (0, 0, 0), '#372f74', seg=10, squash=(1, 0.8), bone='huefte', wave=lambda a, i: 1 + 0.08 * math.cos(5 * a))
    m.lathe([(0, 1.72), (0.09, 1.62), (0.155, 1.46), (0.15, 1.32), (0.09, 1.24)], (0, 0, 0), d, seg=8, bone='kopf', flat=True, top=h); m.slab((0, -0.14, 1.44), (0.2, 0.05, 0.035), g, bone='kopf', glow=1)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.crystal((s * 0.12, 0, 1.5), 0.045, 0.34, h, seg=4, turn=(0, s * 40, 0), bone='kopf'); m.rock((s * 0.32, 0, 1.13), (0.15, 0.15, 0.12), d, seed=3 + s, seg=7, rings=4, rough=0.08, bone='brust', top=h)
        m.tube([(s * 0.15, 0, 0.6), (s * 0.15, -0.02, 0.32), (s * 0.15, 0, 0.08)], [0.1, 0.085, 0.075], d, seg=7, bone='bein' + side, top=h); m.slab((s * 0.15, -0.05, 0.05), (0.17, 0.3, 0.1), h, taper=0.75, bone='bein' + side)
    umriss = [(-0.36, 0.42), (0, 0.6), (0.36, 0.42), (0.38, -0.12), (0, -0.62), (-0.38, -0.12)]
    m.sheet(umriss, (0.08, -0.42, 0.88), h, thick=0.07, bend=0.18, bone='schild'); m.sheet([(x * 0.8, z * 0.8) for x, z in umriss], (0.08, -0.475, 0.88), '#dff6ff', thick=0.03, bend=0.18, bone='schild', glow=0.35)
    m.sheet([(-0.06, 0.3), (0.02, 0.36), (-0.1, -0.34), (-0.18, -0.26)], (0.08, -0.51, 0.88), '#ffffff', thick=0.012, bend=0.1, bone='schild', glow=0.9); m.crystal((0.08, -0.5, 0.8), 0.075, 0.2, g, seg=4, bone='schild', glow=0.95)
    m.tube([(0.32, 0, 1.08), (0.26, -0.24, 0.95), (0.12, -0.36, 0.9)], [0.07, 0.06, 0.055], d, seg=6, bone='brust')
    m.tube([(-0.33, 0, 1.08), (-0.4, -0.12, 0.92)], [0.07, 0.06], d, seg=6, bone='speer'); m.tube([(-0.41, 0.5, 0.98), (-0.41, -0.55, 0.86)], 0.024, '#d8a24a', seg=6, bone='speer'); m.crystal((-0.41, -0.52, 0.865), 0.07, 0.42, g, seg=4, turn=(97, 0, 0), tip=0.7, bone='speer', glow=0.8)
    return m


def leerling():
    """Leerling: gesichtsloser kleiner Schemen mit Maske. Der Schwarm der dritten Nacht."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.45)), ('saum', 'koerper', (0, 0.02, 0.36)), ('kopf', 'koerper', (0, -0.02, 0.62)), ('armR', 'koerper', (-0.17, 0, 0.55)), ('armL', 'koerper', (0.17, 0, 0.55))]

    def move(t):
        s = sin(t)
        return {'koerper': {'r': (20, 5 * s, 0), 'p': (0, 0, 0.05 + 0.05 * s)}, 'saum': (28 + 12 * sin(t, -0.2), 0, 12 * s), 'kopf': (-12, 8 * s, 0), 'armR': (-86 + 14 * s, 12, 0), 'armL': (-86 - 14 * s, -12, 0)}

    def attack(t):
        k = keys(t, (0, 0.0), (0.4, 1.0), (0.6, -1.0), (1, 0.0))
        return {'koerper': {'r': (20 - 24 * k, 0, 0), 'p': (0, -0.15 * max(0, -k), 0.08)}, 'saum': (28, 0, 0), 'armR': (-90 - 60 * k, 20 * k, 0), 'armL': (-90 - 60 * k, -20 * k, 0)}

    m = Modell('leerling', b, {'move': (0.6, True, move), 'attack': (0.5, False, attack)})
    d, h, g = '#1d1538', '#5a4596', '#ff9cf0'
    m.lathe([(0.08, 0.66), (0.17, 0.54), (0.2, 0.38), (0.25, 0.2), (0.27, 0.08), (0.12, 0.24)], (0, 0, 0), d, seg=14, top=h, wave=lambda a, i: 1 + (0.2 * math.cos(5 * a) if i >= 3 else 0),
            bone=lambda p: [('saum', max(1e-6, min(1.0, (0.44 - p[2]) * 5))), ('koerper', max(1e-6, 1 - (0.44 - p[2]) * 5))])
    m.ball((0, 0.02, 0.72), (0.185, 0.185, 0.19), d, seg=12, rings=8, bone='kopf', top=h)
    for s in (-1, 1):
        m.tube([(s * 0.09, 0.03, 0.86), (s * 0.18, 0.06, 1.0), (s * 0.13, 0.08, 1.14)], [0.055, 0.04, 0.008], d, seg=6, bone='kopf', top=h)
    m.ball((0, -0.13, 0.71), (0.125, 0.07, 0.15), '#efe8ff', seg=11, rings=8, bone='kopf', glow=0.45)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.ball((s * 0.05, -0.195, 0.74), (0.03, 0.02, 0.045), '#1a0a28', seg=7, rings=5, bone='kopf')
        m.tube([(s * 0.15, 0, 0.55), (s * 0.25, -0.02, 0.38), (s * 0.24, -0.04, 0.24)], [0.045, 0.04, 0.03], d, seg=6, bone='arm' + side, top=h)
        for j in (-1, 0, 1):
            m.crystal((s * 0.24 + j * 0.03, -0.04, 0.24), 0.014, 0.12, g, seg=4, turn=(180, j * 14, 0), bone='arm' + side, glow=0.9)
    m.crystal((0, -0.2, 0.78), 0.022, 0.08, g, seg=4, bone='kopf', glow=1)
    return m


def sternweber():
    """Sternweberin: steht auf hohen Beinen und spinnt aus ihrem Kokon neue Leerlinge."""
    fuesse = [(-0.62, -0.5), (0.62, -0.5), (-0.78, 0.05), (0.78, 0.05), (-0.6, 0.6), (0.6, 0.6)]
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 1.15)), ('kopf', 'koerper', (0, -0.22, 1.4)), ('kokon', 'koerper', (0, 0.3, 1.15))] + [(f'b{i}', 'koerper', (0.22 * x, 0.22 * y, 1.2)) for i, (x, y) in enumerate(fuesse)]

    def move(t):
        p = {'koerper': {'p': (0, 0, 0.05 * sin(2 * t))}, 'kopf': (4 * sin(2 * t), 0, 6 * sin(t)), 'kokon': {'s': 1 + 0.04 * sin(2 * t), 'r': (6 * sin(t), 0, 0)}}
        for i, (x, _) in enumerate(fuesse):
            ph = 0.5 * ((i // 2 + i) % 2); p[f'b{i}'] = (18 * sin(t, ph), -math.copysign(10, x) * max(0, sin(t, ph + 0.25)), 0)
        return p

    def attack(t):
        k = keys(t, (0, 0.0), (0.55, 1.0), (0.7, 1.0), (1, 0.0)); z = 0.05 * sin(6 * t) * k
        return {'koerper': {'p': (0, 0, 0.16 * k), 'r': (-14 * k, 0, 0)}, 'kopf': (-18 * k, 0, 0), 'kokon': {'s': 1 + 0.34 * k + z, 'r': (22 * k, 0, 0)}, 'b0': (-70 * k, 14 * k, 0), 'b1': (-70 * k, -14 * k, 0)}

    m = Modell('sternweber', b, {'move': (1.2, True, move), 'attack': (1.3, False, attack)})
    d, h, g = '#3a2a6e', '#a08ae8', '#7fffe0'
    m.lathe([(0.06, 1.42), (0.17, 1.34), (0.2, 1.2), (0.12, 1.04), (0, 0.98)], (0, 0, 0), d, seg=12, bone='koerper', top=h)
    m.ball((0, -0.24, 1.5), (0.15, 0.14, 0.18), d, seg=12, rings=8, bone='kopf', top=h); m.ball((0, -0.35, 1.48), (0.1, 0.05, 0.13), '#efe8ff', seg=10, rings=7, bone='kopf', glow=0.4)
    leuchtaugen(m, 'kopf', -0.395, 1.52, 0.045, 0.026, '#7a1fd0', 20)
    for i in range(5):
        w = math.radians(-60 + 30 * i); m.crystal((0.12 * math.sin(w), -0.2, 1.62 + 0.04 * math.cos(w)), 0.035, 0.24 + 0.1 * (i == 2), g, seg=4, turn=(0, math.degrees(w) * 0.8, 0), bone='kopf', glow=0.85)
    m.ball((0, 0.46, 1.16), (0.33, 0.38, 0.31), d, seg=14, rings=10, bone='kokon', top=h); m.ball((0, 0.52, 1.13), (0.345, 0.3, 0.2), g, seg=14, rings=7, bone='kokon', glow=0.7)
    for i in range(6):
        w = i * math.pi / 3; m.tube([(0.27 * math.cos(w), 0.2, 1.16 + 0.25 * math.sin(w)), (0.36 * math.cos(w), 0.48, 1.15 + 0.33 * math.sin(w)), (0.1 * math.cos(w), 0.83, 1.13 + 0.1 * math.sin(w))], [0.02, 0.026, 0.02], '#efe8ff', seg=5, bone='kokon')
    for i, (x, y) in enumerate(fuesse):
        m.tube([(0.2 * x, 0.2 * y, 1.2), (0.66 * x, 0.66 * y, 1.62), (0.94 * x, 0.94 * y, 0.8), (x, y, 0.02)], [0.06, 0.05, 0.038, 0.01], d, seg=6, bone=f'b{i}', top=h); m.ball((0.66 * x, 0.66 * y, 1.63), 0.062, g, seg=7, rings=5, bone=f'b{i}', glow=0.8)
    return m


def mondsense():
    """Mondsense: schwebender Schnitter, dessen Sichel einen weiten Bogen zieht."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 1.0)), ('saum', 'koerper', (0, 0.05, 0.75)), ('kopf', 'koerper', (0, -0.05, 1.5)), ('arme', 'koerper', (0, 0, 1.3))]

    def move(t):
        s = sin(t)
        return {'koerper': {'r': (16, 0, 3 * s), 'p': (0, 0, 0.1 + 0.07 * s)}, 'saum': (22 + 9 * sin(t, -0.2), 0, 7 * sin(t, 0.3)), 'kopf': (-10 + 3 * s, 0, 0), 'arme': (4 * s, 0, 5 * s)}

    def attack(t):
        k = keys(t, (0, 0.0), (0.5, 1.0), (0.6, 1.0), (0.76, -1.0), (0.88, -1.0), (1, 0.0))
        return {'koerper': {'r': (16 - 8 * k, 0, 34 * k), 'p': (0, -0.2 * max(0, -k), 0.1 + 0.1 * max(0, k))}, 'saum': (24, 0, -24 * k), 'kopf': (-10, 0, -30 * k), 'arme': (-14 * abs(k), 0, 74 * k)}

    m = Modell('mondsense', b, {'move': (1.5, True, move), 'attack': (1.05, False, attack)})
    d, h, g = '#232a55', '#6478c4', '#9cc8ff'
    m.lathe([(0.12, 1.5), (0.26, 1.4), (0.27, 1.15), (0.25, 0.85), (0.33, 0.55), (0.42, 0.28), (0.24, 0.6)], (0, 0, 0), d, seg=18, top=h, wave=lambda a, i: 1 + (0.17 * math.cos(7 * a) if i >= 4 else 0),
            bone=lambda p: [('saum', max(1e-6, min(1.0, (0.9 - p[2]) * 2.2))), ('koerper', max(1e-6, 1 - (0.9 - p[2]) * 2.2))])
    m.lathe([(0, 0.42), (0.08, 0.36), (0.2, 0.2), (0.25, 0.0), (0.22, -0.14), (0.12, -0.2)], (0, 0.0, 1.62), d, seg=14, turn=(-16, 0, 0), bone='kopf', top=h); m.ball((0, -0.17, 1.6), (0.17, 0.09, 0.2), '#0d0c1e', seg=12, rings=8, bone='kopf')
    m.ball((0, -0.225, 1.6), (0.095, 0.05, 0.125), '#e4ecff', seg=10, rings=7, bone='kopf', glow=0.35); leuchtaugen(m, 'kopf', -0.27, 1.62, 0.045, 0.028, '#2a4cff', 24)
    for s in (-1, 1):
        m.tube([(s * 0.22, 0, 1.34), (s * 0.36, -0.18, 1.16), (s * 0.22, -0.4, 1.12)], [0.09, 0.1, 0.075], d, seg=8, bone='arme', top=h); m.ball((s * 0.2, -0.42, 1.12), 0.05, '#e4ecff', seg=7, rings=5, bone='arme')
        m.crystal((s * 0.24, 0.02, 1.38), 0.08, 0.26, g, seg=5, turn=(0, s * 48, 0), bone='koerper', glow=0.8)
    m.tube([(0.62, -0.4, 0.96), (0, -0.43, 1.12), (-0.74, -0.46, 1.3)], [0.026, 0.028, 0.03], '#8a6a4a', seg=6, bone='arme')
    def rand(w, r):  # Punkt auf dem Sichelbogen; er beginnt am Stielende und läuft nach vorn
        return -0.2 + r * math.cos(math.radians(w)), 0.45 + r * math.sin(math.radians(w))
    dick = lambda w: 0.2 * min(1, (w - 95) / 70)  # noqa: E731
    for w in range(220, 95, -15):
        v = max(96, w - 15); m.sheet([rand(w, 0.72), rand(v, 0.72), rand(v, 0.72 - dick(v)), rand(w, 0.72 - dick(w))], (0, -0.46, 1.3), g, thick=0.04, turn=(90, 0, 0), bone='arme', glow=0.7)
    m.ball((-0.74, -0.46, 1.3), 0.07, h, seg=8, rings=5, bone='arme')
    return m


ALLE = [sternling, blinzler, qualle, strahlauge, spiegelwacht, leerling, sternweber, mondsense]
