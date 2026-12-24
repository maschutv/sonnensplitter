"""Nachtgeschöpfe: dunkle Körper mit je einer eigenen Leuchtfarbe, damit man sie im Getümmel unterscheidet."""
import math

from formen import Modell
from skelett import sin, keys


def leuchtaugen(m, bone, y, z, dx, r, farbe, neig=20):
    for s in (-1, 1):
        m.ball((s * dx, y, z), (r * 1.25, r * 0.6, r), farbe, seg=8, rings=5, turn=(0, s * neig, 0), bone=bone, glow=1)


def tintling():
    """Kleiner hüpfender Tintenkobold: der Schwarm."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.3)), ('fussR', 'root', (-0.13, 0, 0.18)), ('fussL', 'root', (0.13, 0, 0.18)),
         ('armR', 'koerper', (-0.27, 0, 0.45)), ('armL', 'koerper', (0.27, 0, 0.45)), ('zipfel', 'koerper', (0, 0.05, 0.75))]

    def move(t):
        s = sin(t); h = abs(sin(t, 0.0))
        return {'koerper': {'r': (10, 9 * s, 8 * s), 'p': (0, 0, 0.10 * h), 's': (1 - 0.05 * h, 1 - 0.05 * h, 1 + 0.09 * h)},
                'fussR': {'r': (-50 * s, 0, 0), 'p': (0, -0.16 * s, 0.10 * max(0, math.cos(2 * math.pi * t)))}, 'fussL': {'r': (50 * s, 0, 0), 'p': (0, 0.16 * s, 0.10 * max(0, -math.cos(2 * math.pi * t)))},
                'armR': (-70 + 40 * s, 24, 0), 'armL': (-70 - 40 * s, -24, 0), 'zipfel': (24 + 16 * sin(2 * t), 0, 0)}

    def attack(t):
        k = keys(t, (0, 0.0), (0.35, -1.0), (0.55, 1.0), (1, 0.0))
        return {'koerper': {'r': (30 * k, 0, 0), 'p': (0, -0.22 * max(0, k), 0.08 * abs(k))}, 'armR': (-80 - 60 * k, 10, 0), 'armL': (-80 - 60 * k, -10, 0), 'zipfel': (-30 * k, 0, 0)}

    m = Modell('tintling', b, {'move': (0.5, True, move), 'attack': (0.5, False, attack)})
    d, h, g = '#4a3f86', '#7d6fd0', '#7ef0ff'
    m.lathe([(0, 0.86), (0.05, 0.82), (0.13, 0.7), (0.24, 0.52), (0.28, 0.36), (0.24, 0.2), (0.12, 0.12), (0, 0.11)], (0, 0, 0), d, seg=14, bone='koerper', top=h)
    m.tube([(0, 0.02, 0.78), (0, 0.08, 0.92), (0, 0.2, 0.98)], [0.075, 0.05, 0.015], h, seg=7, bone='zipfel')
    m.ball((0, 0.24, 0.97), 0.055, g, seg=7, rings=5, bone='zipfel', glow=0.9)
    leuchtaugen(m, 'koerper', -0.235, 0.5, 0.1, 0.055, g)
    m.sheet([(-0.13, 0.0), (-0.08, -0.05), (-0.04, -0.01), (0.0, -0.06), (0.04, -0.01), (0.08, -0.05), (0.13, 0.0), (0.0, 0.03)], (0, -0.262, 0.36), g, thick=0.02, bone='koerper', glow=0.8)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.ball((s * 0.13, -0.03, 0.07), (0.09, 0.13, 0.07), '#2f2861', seg=8, rings=5, bone='fuss' + side)
        m.tube([(s * 0.25, 0, 0.45), (s * 0.3, 0, 0.28)], [0.05, 0.06], d, seg=6, bone='arm' + side)
        m.crystal((s * 0.17, 0, 0.68), 0.05, 0.17, '#e8e2ff', seg=4, turn=(0, s * 34, 0), bone='koerper')
    return m


def flitterer():
    """Nachtfalter: schnell, fliegt in Bögen."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.95)), ('flR', 'koerper', (-0.08, 0, 1.0)), ('flL', 'koerper', (0.08, 0, 1.0)),
         ('hfR', 'koerper', (-0.06, 0.12, 0.96)), ('hfL', 'koerper', (0.06, 0.12, 0.96)), ('leib', 'koerper', (0, 0.12, 0.92))]

    def move(t):
        a = 52 * sin(t); q = 46 * sin(t, -0.12)
        return {'koerper': {'p': (0, 0, -0.07 * sin(t, -0.1)), 'r': (12, 0, 0)}, 'flR': (0, a, 0), 'flL': (0, -a, 0), 'hfR': (0, q, 0), 'hfL': (0, -q, 0), 'leib': (20 + 14 * sin(t, 0.2), 0, 0)}

    m = Modell('flitterer', b, {'move': (0.26, True, move), 'attack': (0.26, True, move)})
    g = '#ff6fd0'
    m.ball((0, -0.04, 0.98), (0.12, 0.16, 0.12), '#6d4a72', seg=9, rings=7, bone='koerper', top='#c08ab8')
    m.ball((0, -0.17, 0.97), 0.1, '#3a2748', seg=9, rings=6, bone='koerper')
    m.tube([(0, 0.08, 0.94), (0, 0.24, 0.88), (0, 0.4, 0.84)], [0.09, 0.08, 0.02], '#4e3560', seg=7, bone='leib', top='#8a5a94')
    m.ball((0, 0.27, 0.905), (0.075, 0.05, 0.05), g, seg=7, rings=5, bone='leib', glow=0.9)
    leuchtaugen(m, 'koerper', -0.245, 0.99, 0.055, 0.04, g, 10)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.tube([(s * 0.04, -0.22, 1.05), (s * 0.1, -0.32, 1.17), (s * 0.17, -0.36, 1.19)], [0.014, 0.012, 0.02], '#c08ab8', seg=5, bone='koerper')
        o = [(0, -0.03), (0.2, -0.3), (0.56, -0.36), (0.6, -0.12), (0.42, 0.1), (0.05, 0.1)]
        u = [(0, 0), (0.36, 0.06), (0.4, 0.24), (0.2, 0.38), (0.04, 0.16)]
        for umriss, bone, z, farbe, fleck in ((o, 'fl', 1.0, '#7c4a94', (0.42, -0.2)), (u, 'hf', 0.97, '#55356f', (0.25, 0.2))):
            m.sheet([(s * x, -y) for x, y in umriss], (s * 0.06, 0 if bone == 'fl' else 0.12, z), farbe, thick=0.02, turn=(90, 0, 0), bone=bone + side)
            for dz in (0.016, -0.016):
                m.ball((s * (0.06 + fleck[0]), (0 if bone == 'fl' else 0.12) + fleck[1], z + dz), (0.085, 0.085, 0.012), g, seg=9, rings=4, bone=bone + side, glow=0.9)
    return m


def dornling():
    """Stacheliger Keiler: nimmt Anlauf und stürmt."""
    beine = [('vR', -0.18, -0.26), ('vL', 0.18, -0.26), ('hR', -0.17, 0.3), ('hL', 0.17, 0.3)]
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.55)), ('kopf', 'koerper', (0, -0.4, 0.55)), ('schwanz', 'koerper', (0, 0.5, 0.65))]
    b += [(n, 'root', (x, y, 0.42)) for n, x, y in beine]

    def lauf(k):
        def fn(t):
            p = {'koerper': {'r': (6 * sin(t, 0.1), 0, 0), 'p': (0, 0, 0.06 * k * sin(t, 0.3))}, 'kopf': (8 * sin(t, 0.4), 0, 0), 'schwanz': (20 * sin(t), 0, 30 * sin(t, 0.2))}
            for (n, x, y), ph in zip(beine, (0.0, 0.12, 0.5, 0.62)):
                p[n] = {'r': (46 * k * sin(t, ph), 0, 0), 'p': (0, 0, 0.09 * k * max(0, sin(t, ph + 0.25)))}
            return p
        return fn

    def attack(t):  # Scharren, dann Sturm mit gesenktem Kopf
        p = lauf(1.25)(t * 2 % 1)
        p['kopf'] = (34, 0, 0); p['koerper']['r'] = (12, 0, 0)
        return p

    m = Modell('dornling', b, {'move': (0.46, True, lauf(1.0)), 'attack': (0.5, True, attack)})
    d, h, g = '#5e2f3c', '#a8505a', '#ffa03d'
    m.ball((0, 0.08, 0.6), (0.31, 0.5, 0.31), d, seg=14, rings=10, bone='koerper', top=h)
    m.ball((0, -0.42, 0.55), (0.21, 0.25, 0.2), d, seg=12, rings=8, bone='kopf', top=h)
    m.ball((0, -0.64, 0.49), (0.12, 0.1, 0.095), '#c98078', box=0.8, seg=10, rings=6, bone='kopf')
    for s in (-1, 1):
        m.ball((s * 0.04, -0.735, 0.5), 0.02, '#2b1218', seg=6, rings=4, bone='kopf')
        m.tube([(s * 0.12, -0.58, 0.45), (s * 0.21, -0.72, 0.47), (s * 0.2, -0.8, 0.62)], [0.045, 0.036, 0.006], '#f4ead2', seg=6, bone='kopf')
        m.crystal((s * 0.15, -0.3, 0.68), 0.06, 0.17, h, seg=4, turn=(-14, s * 34, 0), bone='kopf')
    leuchtaugen(m, 'kopf', -0.575, 0.63, 0.1, 0.038, g)
    for i, (y, z, r, h2) in enumerate(((-0.2, 0.84, 0.075, 0.3), (0.0, 0.89, 0.09, 0.38), (0.2, 0.87, 0.085, 0.34), (0.38, 0.78, 0.07, 0.26))):
        for s in (-1, 0, 1):
            m.crystal((s * 0.15, y + 0.02 * abs(s), z - 0.07 * abs(s) - 0.04), r * (0.8 if s else 1), h2 * (0.8 if s else 1), '#3a1c28', seg=5, turn=(-26, s * 30, 0), bone='koerper')
            m.crystal((s * 0.15, y + 0.02 * abs(s) + 0.055, z - 0.07 * abs(s) + 0.035), r * 0.55, h2 * 0.75, g, seg=4, turn=(-26, s * 30, 0), bone='koerper', glow=0.9)
    for n, x, y in beine:
        m.tube([(x, y, 0.46), (x, y, 0.1)], [0.105, 0.065], d, seg=7, bone=n)
        m.lathe([(0.065, 0.12), (0.085, 0.0)], (x, y, 0), '#2b1218', seg=7, bone=n)
    m.tube([(0, 0.54, 0.66), (0, 0.72, 0.74), (0, 0.8, 0.66)], [0.035, 0.025, 0.04], h, seg=6, bone='schwanz')
    return m


def spucker():
    """Wandelnde Kannenpflanze: spuckt aus der Ferne."""
    b = [('root', None, (0, 0, 0)), ('stiel', 'root', (0, 0, 0.3)), ('kopf', 'stiel', (0, 0, 0.8)), ('deckel', 'kopf', (0, 0.16, 1.22)), ('w0', 'root', (0, -0.1, 0.3)), ('w1', 'root', (-0.1, 0.08, 0.3)), ('w2', 'root', (0.1, 0.08, 0.3))]

    def move(t):
        p = {'stiel': (6, 10 * sin(t), 0), 'kopf': {'r': (4, -14 * sin(t), 0), 'p': (0, 0, 0.03 * sin(2 * t))}, 'deckel': (8 * sin(2 * t), 0, 0)}
        for i in range(3):
            p[f'w{i}'] = {'r': (30 * sin(t, i / 3), 0, 0), 'p': (0, 0, 0.1 * max(0, sin(t, i / 3 + 0.25)))}
        return p

    def attack(t):
        a = keys(t, (0, 0.0), (0.45, -1.0), (0.62, 1.0), (1, 0.0))
        k = max(0, -a)
        return {'stiel': (18 * a, 0, 0), 'kopf': {'r': (30 * a, 0, 0), 's': (1 + 0.22 * k, 1 + 0.22 * k, 1 - 0.06 * k)}, 'deckel': (-60 * max(0, a), 0, 0)}

    m = Modell('spucker', b, {'move': (0.9, True, move), 'attack': (0.8, False, attack)})
    d, h, g = '#2f6b4a', '#7fc46a', '#d6ff4a'
    for i in range(3):
        a = -math.pi / 2 + 2 * math.pi * i / 3 * (-1)
        cx, cy = math.cos(a), math.sin(a)
        m.tube([(0.05 * cx, 0.05 * cy, 0.42), (0.26 * cx, 0.26 * cy, 0.34), (0.38 * cx, 0.38 * cy, 0.05)], [0.075, 0.065, 0.045], '#4a3a4a', seg=7, bone=f'w{i}')
    m.tube([(0, 0.02, 0.36), (0, 0.05, 0.6), (0, 0, 0.84)], [0.11, 0.085, 0.1], d, seg=9, bones=['stiel', 'stiel', 'kopf'])
    m.lathe([(0.1, 0.5), (0.2, 0.52), (0.25, 0.46), (0.23, 0.4), (0.3, 0.2), (0.28, 0.06), (0.14, -0.04), (0, -0.06)], (0, 0, 0.78), d, seg=16, turn=(14, 0, 0), bone='kopf', top=h)
    m.lathe([(0, 0.4), (0.19, 0.42), (0.21, 0.5)], (0, 0, 0.78), g, seg=14, turn=(14, 0, 0), bone='kopf', glow=0.95)
    leuchtaugen(m, 'kopf', -0.315, 1.0, 0.11, 0.045, g, -18)
    for i in range(5):
        a = math.radians(-150 + 30 * i)
        m.ball((0.29 * math.cos(a), 0.29 * math.sin(a) - 0.02, 0.88 + 0.03 * (i % 2)), 0.032, g, seg=6, rings=4, bone='kopf', glow=0.7)
    m.ball((0, 0.05, 1.42), (0.23, 0.26, 0.05), '#b0476a', seg=12, rings=6, turn=(-34, 0, 0), bone='deckel', top='#e87a94')
    for s in (-1, 1):
        m.ball((s * 0.24, 0.03, 0.55), (0.2, 0.09, 0.03), h, seg=9, rings=5, turn=(0, -s * 24, s * 10), bone='stiel')
    return m


def sprenger():
    """Käfer mit prallem Glutleib: rennt heran und platzt."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.3)), ('blase', 'koerper', (0, 0.12, 0.45))] + [(f'b{i}', 'root', ((-1 if i < 3 else 1) * 0.2, (-0.16, 0.04, 0.24)[i % 3], 0.24)) for i in range(6)]

    def move(t):
        p = {'koerper': {'r': (0, 5 * sin(t), 0), 'p': (0, 0, 0.03 * abs(sin(t)))}, 'blase': {'s': 1 + 0.06 * sin(2 * t)}}
        for i in range(6):
            p[f'b{i}'] = (0, 0, 32 * sin(t, 0.5 * ((i % 3 + (i > 2)) % 2)))
        return p

    def attack(t):
        k = t
        return {'koerper': {'p': (0.02 * sin(9 * t), 0, 0)}, 'blase': {'s': 1 + 0.55 * k + 0.12 * k * sin(6 * t)}}

    m = Modell('sprenger', b, {'move': (0.3, True, move), 'attack': (0.7, False, attack)})
    g = '#ff7a2a'
    m.ball((0, -0.1, 0.32), (0.21, 0.24, 0.15), '#3b2a3a', seg=12, rings=7, bone='koerper', top='#7c5666')
    m.ball((0, -0.32, 0.32), (0.14, 0.12, 0.11), '#2b1e2c', seg=10, rings=6, bone='koerper', top='#7c5666')
    leuchtaugen(m, 'koerper', -0.42, 0.35, 0.065, 0.032, '#ffe066', 12)
    m.ball((0, 0.14, 0.52), (0.29, 0.31, 0.27), g, seg=14, rings=9, bone='blase', glow=0.85, top='#ffd05a')
    for i in range(5):
        a = 2 * math.pi * i / 5
        m.tube([(0.3 * math.cos(a) * 0.95, 0.14 + 0.32 * math.sin(a) * 0.95, 0.42), (0.25 * math.cos(a), 0.14 + 0.27 * math.sin(a), 0.64), (0.06 * math.cos(a), 0.14 + 0.06 * math.sin(a), 0.795)], [0.04, 0.035, 0.03], '#3b2a3a', seg=5, bone='blase')
    for i in range(6):
        s = -1 if i < 3 else 1
        y = (-0.16, 0.04, 0.24)[i % 3]
        m.tube([(s * 0.16, y, 0.28), (s * 0.34, y * 1.2, 0.32), (s * 0.44, y * 1.4, 0.02)], [0.035, 0.03, 0.012], '#2b1e2c', seg=5, bone=f'b{i}')
    for s in (-1, 1):
        m.tube([(s * 0.05, -0.4, 0.4), (s * 0.12, -0.5, 0.52)], [0.014, 0.01], '#7c5666', seg=5, bone='koerper')
        m.ball((s * 0.12, -0.51, 0.53), 0.026, g, seg=6, rings=4, bone='koerper', glow=1)
    return m


RIESE = [('root', None, (0, 0, 0)), ('huefte', 'root', (0, 0, 0.62)), ('brust', 'huefte', (0, 0, 0.8)), ('kopf', 'brust', (0, -0.3, 1.45)),
         ('oarmR', 'brust', (-0.62, 0, 1.4)), ('uarmR', 'oarmR', (-0.74, 0, 0.92)), ('oarmL', 'brust', (0.62, 0, 1.4)), ('uarmL', 'oarmL', (0.74, 0, 0.92)),
         ('beinR', 'root', (-0.27, 0, 0.62)), ('beinL', 'root', (0.27, 0, 0.62))]


def riese_geht(t):
    s, c = sin(t), math.cos(2 * math.pi * t)
    return {'huefte': {'r': (0, 7 * s, 7 * c), 'p': (0, 0, 0.05 * abs(s))}, 'brust': (14, 3 * s, -14 * c), 'kopf': (-10, 0, 8 * c),
            'oarmR': (-14 - 26 * c, 8, 0), 'uarmR': (-24, 0, 0), 'oarmL': (-14 + 26 * c, -8, 0), 'uarmL': (-24, 0, 0),
            'beinR': {'r': (34 * c, 0, 0), 'p': (0, 0, 0.12 * max(0, -s))}, 'beinL': {'r': (-34 * c, 0, 0), 'p': (0, 0, 0.12 * max(0, s))}}


def riese_schlaegt(t):
    a = keys(t, (0, 0.0), (0.5, 1.0), (0.58, 1.0), (0.68, -1.0), (0.85, -1.0), (1, 0.0))
    u, d = max(0, a), max(0, -a)
    return {'huefte': {'p': (0, -0.1 * d, 0.06 * u - 0.14 * d)}, 'brust': (14 - 34 * u + 34 * d, 0, 0), 'kopf': (-8 - 14 * d, 0, 0),
            'oarmR': (-150 * u - 66 * d, 10 * u, 0), 'uarmR': (-20 - 20 * u, 0, 0), 'oarmL': (-150 * u - 66 * d, -10 * u, 0), 'uarmL': (-20 - 20 * u, 0, 0),
            'beinR': (12 * d, 0, 0), 'beinL': (-16 * d, 0, 0)}


def brocken():
    """Steinriese: langsam, hält viel aus, schlägt mit beiden Fäusten auf den Boden."""
    m = Modell('brocken', RIESE, {'move': (1.0, True, riese_geht), 'attack': (1.1, False, riese_schlaegt)})
    st, he, g = '#56607e', '#93a2c4', '#59e6ff'
    m.rock((0, 0, 1.12), (0.62, 0.46, 0.52), st, seed=3, seg=9, rings=6, rough=0.1, bone='brust', top=he)
    m.rock((0, 0.02, 0.66), (0.4, 0.33, 0.24), '#454d69', seed=5, seg=8, rings=4, rough=0.1, bone='huefte')
    m.rock((0, -0.42, 1.42), (0.23, 0.22, 0.2), st, seed=8, seg=8, rings=5, rough=0.08, bone='kopf', top=he)
    m.slab((0, -0.6, 1.5), (0.4, 0.12, 0.1), '#454d69', turn=(16, 0, 0), bone='kopf')
    leuchtaugen(m, 'kopf', -0.62, 1.42, 0.09, 0.045, g, 12)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.rock((s * 0.64, 0, 1.42), (0.28, 0.27, 0.25), st, seed=11 + s, seg=8, rings=5, rough=0.12, bone='oarm' + side, top=he)
        m.rock((s * 0.7, 0, 1.08), (0.17, 0.17, 0.22), '#454d69', seed=14 + s, seg=7, rings=4, rough=0.1, bone='oarm' + side)
        m.rock((s * 0.78, -0.02, 0.62), (0.27, 0.28, 0.33), st, seed=17 + s, seg=8, rings=6, rough=0.13, bone='uarm' + side, top=he)
        m.rock((s * 0.27, 0, 0.3), (0.2, 0.22, 0.32), '#454d69', seed=21 + s, seg=8, rings=5, rough=0.1, bone='bein' + side)
        m.slab((s * 0.27, -0.06, 0.07), (0.38, 0.46, 0.15), st, taper=0.8, bone='bein' + side)
        m.crystal((s * 0.34, 0.24, 1.45), 0.11, 0.5, g, seg=5, turn=(-30, s * 24, 0), bone='brust', glow=0.75)
        m.slab((s * 0.78, -0.3, 0.64), (0.05, 0.03, 0.3), g, turn=(0, s * 24, 0), bone='uarm' + side, glow=1)
    m.crystal((0, 0.3, 1.48), 0.14, 0.62, g, seg=5, turn=(-32, 0, 0), bone='brust', glow=0.75)
    for x, z, w, h, r in ((0.05, 1.12, 0.05, 0.34, 18), (-0.08, 1.0, 0.045, 0.22, -40), (0.16, 1.0, 0.04, 0.2, 50)):
        m.slab((x, -0.47, z), (w, 0.04, h), g, turn=(8, r, 0), bone='brust', glow=1)
    return m


def nebler():
    """Schwebender Nebelmönch: wirft Ringe aus Lichtkugeln."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.7)), ('saum', 'koerper', (0, 0.05, 0.6)), ('kopf', 'koerper', (0, 0, 1.25)), ('armR', 'koerper', (-0.24, 0, 1.12)), ('armL', 'koerper', (0.24, 0, 1.12)), ('ring', 'koerper', (0, 0.12, 1.5))]

    def move(t):
        s = sin(t)
        return {'koerper': {'r': (12, 0, 4 * s), 'p': (0, 0, 0.14 + 0.07 * s)}, 'saum': (18 + 8 * sin(t, -0.2), 0, 6 * sin(t, 0.3)), 'kopf': (-4 + 3 * s, 0, 0), 'armR': (-34 + 6 * s, 10, 0), 'armL': (-34 - 6 * s, -10, 0), 'ring': (0, 120 * t, 0)}

    def attack(t):
        k = keys(t, (0, 0.0), (0.5, 1.0), (0.7, 1.0), (1, 0.0))
        return {'koerper': {'r': (12 - 20 * k, 0, 0), 'p': (0, 0, 0.14 + 0.2 * k)}, 'saum': (18, 0, 0), 'kopf': (-14 * k, 0, 0), 'armR': (-34 - 90 * k, 34 * k, 0), 'armL': (-34 - 90 * k, -34 * k, 0), 'ring': {'r': (0, 240 * t, 0), 's': 1 + 0.35 * k}}

    m = Modell('nebler', b, {'move': (1.6, True, move), 'attack': (1.0, False, attack)})
    d, h, g = '#37466f', '#7f95cf', '#b68cff'
    zack = lambda a, i: 1 + (0.13 * math.cos(a * 6) if i >= 5 else 0)  # noqa: E731
    m.lathe([(0.1, 1.28), (0.2, 1.16), (0.24, 0.95), (0.27, 0.7), (0.35, 0.42), (0.4, 0.16), (0.3, 0.2), (0.1, 0.5)], (0, 0, 0), d, seg=18, wave=zack, top=h,
            bone=lambda p: [('saum', max(1e-6, min(1.0, (0.75 - p[2]) * 2))), ('koerper', max(1e-6, 1 - (0.75 - p[2]) * 2))])
    m.lathe([(0, 0.36), (0.07, 0.33), (0.18, 0.2), (0.24, 0.02), (0.22, -0.12), (0.12, -0.2)], (0, 0.02, 1.38), d, seg=14, turn=(-12, 0, 0), bone='kopf', top=h)
    m.ball((0, -0.12, 1.36), (0.16, 0.12, 0.17), '#120f24', seg=12, rings=8, bone='kopf')
    leuchtaugen(m, 'kopf', -0.235, 1.38, 0.065, 0.035, g, 16)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.tube([(s * 0.2, 0, 1.12), (s * 0.29, -0.05, 0.92), (s * 0.3, -0.12, 0.72)], [0.075, 0.09, 0.13], d, seg=8, bone='arm' + side, top=h)
        m.ball((s * 0.3, -0.13, 0.67), 0.06, g, seg=8, rings=5, bone='arm' + side, glow=0.9)
    n = 16
    m.tube([(0.36 * math.cos(2 * math.pi * i / n), 0.2, 1.5 + 0.36 * math.sin(2 * math.pi * i / n)) for i in range(n + 1)], 0.02, g, seg=5, bone='ring', glow=0.95)
    for i in range(4):
        a = math.pi / 2 * i
        m.crystal((0.36 * math.cos(a), 0.2, 1.5 + 0.36 * math.sin(a) - 0.06), 0.035, 0.13, '#e6d5ff', seg=4, bone='ring', glow=0.9)
    return m


def gang(beine, weite=40, hub=0.09):
    """Laufende Beine: beine = [(knochen, phase), ...]. Liefert die Pose zur Zeit t."""
    return lambda t: {n: {'r': (weite * sin(t, ph), 0, 0), 'p': (0, 0, hub * max(0, sin(t, ph + 0.25)))} for n, ph in beine}


ALLE = [tintling, flitterer, dornling, spucker, sprenger, brocken, nebler]
