"""Nachtgeschöpfe des Aschegrunds: Kohle, Schlacke, Knochen und Eisen."""
import math

from formen import Modell
from gegner import RIESE, gang, leuchtaugen, riese_geht, riese_schlaegt
from skelett import keys, sin

VIER = (('vR', 0.0), ('vL', 0.5), ('hR', 0.5), ('hL', 0.0))  # Kreuzgang


def russling():
    """Rußkobold mit brennendem Schopf: der Schwarm der ersten Nacht."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.36)), ('flamme', 'koerper', (0, 0.02, 0.72)), ('armR', 'koerper', (-0.25, 0, 0.5)), ('armL', 'koerper', (0.25, 0, 0.5)), ('beinR', 'root', (-0.12, 0, 0.3)), ('beinL', 'root', (0.12, 0, 0.3))]

    def move(t):
        s = sin(t)
        return {'koerper': {'r': (14, 6 * s, 10 * s), 'p': (0, 0, 0.06 * abs(sin(t, 0.25)))}, 'flamme': {'r': (22 + 9 * sin(2 * t), 0, 12 * sin(t, 0.2)), 's': (1, 1, 1 + 0.16 * sin(2 * t, 0.2))}, 'armR': (-130 + 22 * s, 24, 0), 'armL': (-130 - 22 * s, -24, 0), **gang([('beinR', 0), ('beinL', 0.5)], 56, 0.08)(t)}

    def attack(t):
        k = keys(t, (0, 0.0), (0.35, -1.0), (0.55, 1.0), (1, 0.0))
        return {'koerper': (26 * k, 0, 0), 'armR': (-110 + 60 * k, 16, 0), 'armL': (-110 + 60 * k, -16, 0), 'flamme': {'s': (1, 1, 1 + 0.4 * max(0, k))}}

    m = Modell('russling', b, {'move': (0.44, True, move), 'attack': (0.5, False, attack)})
    d, h, g = '#2c2530', '#6e5862', '#ffb13d'
    m.rock((0, 0, 0.54), (0.28, 0.25, 0.27), d, seed=2, seg=9, rings=6, rough=0.09, bone='koerper', top=h)
    for x, z, w, r in ((0.13, 0.42, 0.13, 30), (-0.1, 0.38, 0.1, -50), (0.02, 0.33, 0.08, 10)):
        m.slab((x, -0.215, z), (w, 0.05, 0.028), g, turn=(0, r, 0), bone='koerper', glow=1)
    leuchtaugen(m, 'koerper', -0.24, 0.59, 0.1, 0.06, '#fff0b0', 22)
    for x, y, l, w in ((0, 0.02, 0.42, 0), (-0.1, 0.03, 0.3, -20), (0.1, 0.03, 0.3, 20), (0, 0.13, 0.32, 0), (0, -0.09, 0.24, 0)):
        m.crystal((x, y, 0.7), 0.085, l, g, seg=5, turn=(-10 if y > 0.1 else 0, w, 0), tip=0.7, bone='flamme', glow=0.92, top='#ff5a2a', flat=False)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.tube([(s * 0.23, 0, 0.5), (s * 0.31, -0.01, 0.34)], [0.045, 0.035], d, seg=6, bone='arm' + side)
        m.ball((s * 0.32, -0.01, 0.3), 0.065, h, seg=7, rings=5, bone='arm' + side)
        m.tube([(s * 0.12, 0, 0.32), (s * 0.13, 0, 0.1)], [0.05, 0.04], d, seg=6, bone='bein' + side)
        m.ball((s * 0.13, -0.05, 0.045), (0.07, 0.12, 0.045), h, seg=8, rings=5, bone='bein' + side)
    return m


def glutechse():
    """Glutechse: flink und flach, wo sie läuft, brennt der Boden."""
    beine = [('vR', -0.2, -0.28), ('vL', 0.2, -0.28), ('hR', -0.2, 0.26), ('hL', 0.2, 0.26)]
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.28)), ('kopf', 'koerper', (0, -0.4, 0.32)), ('s1', 'koerper', (0, 0.4, 0.28)), ('s2', 's1', (0, 0.72, 0.24))] + [(n, 'koerper', (x, y, 0.26)) for n, x, y in beine]

    def lauf(k):
        def fn(t):
            p = {'koerper': (0, 0, 13 * k * sin(t)), 'kopf': (0, 0, -20 * k * sin(t)), 's1': (0, 0, -26 * k * sin(t, -0.1)), 's2': (0, 0, -34 * k * sin(t, -0.25))}
            for (n, ph), (_, x, _) in zip(VIER, beine):
                p[n] = (0, -26 * (1 if x > 0 else -1) * max(0, sin(t, ph + 0.25)), 38 * k * sin(t, ph) * (1 if x < 0 else -1))
            return p
        return fn

    m = Modell('glutechse', b, {'move': (0.4, True, lauf(1.0)), 'attack': (0.3, True, lauf(1.3))})
    d, h, g = '#5c1f22', '#c0523a', '#ff5a24'
    m.tube([(0, -0.36, 0.3), (0, -0.12, 0.31), (0, 0.16, 0.31), (0, 0.42, 0.28)], [0.14, 0.21, 0.2, 0.12], d, seg=10, flatten=0.8, bone='koerper', top=h)
    m.tube([(0, 0.4, 0.28), (0, 0.72, 0.24), (0, 1.06, 0.2), (0, 1.24, 0.26)], [0.12, 0.085, 0.045, 0.01], d, seg=8, bones=['s1', 's2', 's2', 's2'], top=h)
    m.ball((0, -0.54, 0.35), (0.16, 0.2, 0.115), d, seg=11, rings=7, bone='kopf', top=h)
    m.ball((0, -0.7, 0.32), (0.11, 0.12, 0.07), h, box=0.8, seg=10, rings=6, bone='kopf')
    leuchtaugen(m, 'kopf', -0.62, 0.445, 0.1, 0.04, '#ffe066', 10)
    for i, (y, z, l) in enumerate(((-0.24, 0.45, 0.24), (-0.05, 0.47, 0.34), (0.14, 0.46, 0.3), (0.32, 0.41, 0.22))):
        for s in (-1, 1):
            m.crystal((s * 0.07, y, z), 0.065, l, g, seg=4, turn=(-24, s * 24, 0), bone='koerper', glow=0.9, top='#ffc04a')
    m.crystal((0, 0.62, 0.3), 0.045, 0.18, g, seg=4, turn=(-36, 0, 0), bone='s1', glow=0.9); m.crystal((0, 0.86, 0.26), 0.04, 0.15, g, seg=4, turn=(-36, 0, 0), bone='s2', glow=0.9)
    for n, x, y in beine:
        s = 1 if x > 0 else -1
        m.tube([(s * 0.14, y, 0.27), (s * 0.36, y - 0.04, 0.26), (s * 0.4, y - 0.08, 0.05)], [0.075, 0.055, 0.04], d, seg=7, bone=n, top=h)
        for j in (-1, 0, 1):
            m.tube([(s * 0.4, y - 0.08, 0.035), (s * 0.4 + j * 0.07, y - 0.2, 0.02)], [0.03, 0.01], '#2b1218', seg=5, bone=n)
    return m


def knochenhund():
    """Knochenhund: umkreist sein Opfer im Rudel und schnellt dann vor."""
    beine = [('vR', -0.13, -0.24), ('vL', 0.13, -0.24), ('hR', -0.12, 0.3), ('hL', 0.12, 0.3)]
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.55)), ('kopf', 'koerper', (0, -0.36, 0.68)), ('kiefer', 'kopf', (0, -0.42, 0.62)), ('schwanz', 'koerper', (0, 0.4, 0.62))] + [(n, 'koerper', (x, y, 0.52)) for n, x, y in beine]

    def lauf(k, maul):
        def fn(t):  # Galopp: Vorder- und Hinterläufe fast paarweise
            p = {'koerper': {'r': (10 * k * sin(t), 0, 0), 'p': (0, 0, 0.08 * k * sin(t, 0.2))}, 'kopf': (-8 * k * sin(t, -0.1), 0, 0), 'kiefer': (maul + 6 * sin(2 * t), 0, 0), 'schwanz': (-20, 0, 26 * sin(t))}
            for (n, _, _), ph in zip(beine, (0.0, 0.1, 0.55, 0.65)):
                p[n] = (54 * k * sin(t, ph), 0, 0)
            return p
        return fn

    m = Modell('knochenhund', b, {'move': (0.42, True, lauf(1.0, 10)), 'attack': (0.34, True, lauf(1.3, 34))})
    d, h, g = '#a8977c', '#f2e8d0', '#ff3b30'
    m.tube([(0, -0.34, 0.68), (0, -0.1, 0.68), (0, 0.18, 0.65), (0, 0.4, 0.62)], [0.05, 0.045, 0.045, 0.05], h, seg=7, bone='koerper')
    for i, y in enumerate((-0.26, -0.13, 0.0, 0.13)):
        r = (0.17, 0.18, 0.16, 0.13)[i]
        for s in (-1, 1):
            m.tube([(0, y, 0.68), (s * r, y - 0.01, 0.6), (s * r * 0.85, y - 0.04, 0.44), (s * 0.03, y - 0.05, 0.4)], [0.026, 0.028, 0.024, 0.02], h, seg=5, bone='koerper')
    m.ball((0, -0.08, 0.54), (0.09, 0.17, 0.08), g, seg=9, rings=6, bone='koerper', glow=0.85)
    m.ball((0, 0.36, 0.58), (0.12, 0.1, 0.09), d, seg=9, rings=6, bone='koerper', top=h)
    m.ball((0, -0.46, 0.74), (0.13, 0.15, 0.115), d, seg=11, rings=7, bone='kopf', top=h)
    m.slab((0, -0.63, 0.7), (0.13, 0.2, 0.08), h, taper=0.8, bone='kopf')
    m.slab((0, -0.6, 0.61), (0.11, 0.2, 0.035), d, bone='kiefer')
    leuchtaugen(m, 'kopf', -0.565, 0.79, 0.065, 0.034, g, 26)
    for s in (-1, 1):
        m.crystal((s * 0.09, -0.4, 0.8), 0.045, 0.17, h, seg=4, turn=(-20, s * 24, 0), bone='kopf')
        for j in range(3):
            m.crystal((s * 0.05, -0.55 - 0.07 * j, 0.665), 0.014, 0.055, '#ffffff', seg=4, turn=(180, 0, 0), bone='kopf')
    for n, x, y in beine:
        k = -0.07 if y < 0 else 0.1
        m.tube([(x, y, 0.56), (x, y + k, 0.32), (x, y - 0.02, 0.05)], [0.036, 0.028, 0.026], h, seg=6, bone=n)
        m.ball((x, y + k, 0.32), 0.042, d, seg=6, rings=4, bone=n); m.ball((x, y - 0.06, 0.035), (0.045, 0.08, 0.035), d, seg=7, rings=4, bone=n)
    m.tube([(0, 0.42, 0.62), (0, 0.6, 0.72), (0, 0.74, 0.7)], [0.03, 0.022, 0.008], h, seg=6, bone='schwanz')
    return m


def schlackling():
    """Schlacketropfen mit erstarrter Kruste: zerfällt beim Platzen in kleinere."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.0)), ('kruste', 'koerper', (0, 0, 0.55))]

    def move(t):  # hüpft und wabbelt
        h = max(0, sin(t)); q = 0.16 * sin(t, 0.3)
        return {'koerper': {'p': (0, 0, 0.26 * h), 's': (1 - q, 1 - q, 1 + q)}, 'kruste': (5 * sin(t, 0.1), 5 * sin(t, 0.4), 0)}

    m = Modell('schlackling', b, {'move': (0.62, True, move), 'attack': (0.62, True, move)})
    g = '#ff9c1e'
    m.lathe([(0, 0.86), (0.18, 0.82), (0.36, 0.66), (0.47, 0.42), (0.5, 0.2), (0.42, 0.04), (0, 0.0)], (0, 0, 0), g, seg=16, bone='koerper', glow=0.72, top='#ffd860', wave=lambda a, i: 1 + 0.05 * math.sin(3 * a + i))
    rng = [(0, 0.86, 0.2), (60, 0.74, 0.19), (130, 0.76, 0.18), (200, 0.72, 0.2), (300, 0.75, 0.17), (20, 0.46, 0.2), (95, 0.42, 0.21), (170, 0.48, 0.19), (235, 0.4, 0.17), (330, 0.38, 0.16)]
    for i, (w, z, r) in enumerate(rng):
        a = math.radians(w); q = 0.0 if i == 0 else math.sqrt(max(0, 1 - ((z - 0.3) / 0.6) ** 2)) * 0.47
        m.rock((q * math.cos(a), q * math.sin(a), z), (r, r, r * 0.55), '#3a2a30', seed=30 + i, seg=7, rings=4, rough=0.2, bone='kruste', top='#7c5a58')
    leuchtaugen(m, 'koerper', -0.475, 0.5, 0.13, 0.075, '#35100a', 18)
    m.ball((0, -0.5, 0.28), (0.15, 0.04, 0.05), '#35100a', seg=9, rings=5, bone='koerper')
    return m


def moerser():
    """Mörserkröte: trägt einen Schmelztiegel auf dem Rücken und feuert im hohen Bogen."""
    beine = [('vR', -0.36, -0.3), ('vL', 0.36, -0.3), ('hR', -0.36, 0.32), ('hL', 0.36, 0.32)]
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.4)), ('kopf', 'koerper', (0, -0.5, 0.45)), ('rohr', 'koerper', (0, 0.08, 0.7))] + [(n, 'root', (x, y, 0.34)) for n, x, y in beine]

    def move(t):
        return {'koerper': {'r': (0, 4 * sin(t), 0), 'p': (0, 0, 0.03 * abs(sin(t)))}, 'kopf': (5 * sin(2 * t), 0, 6 * sin(t)), 'rohr': (3 * sin(t, 0.2), 0, 0), **gang(VIER, 30, 0.09)(t)}

    def attack(t):  # ducken, aufblähen, Rückstoß
        a = keys(t, (0, 0.0), (0.45, 1.0), (0.52, -1.0), (1, 0.0)); u, f = max(0, a), max(0, -a)
        return {'koerper': {'p': (0, 0.05 * f, -0.06 * u - 0.12 * f), 'r': (-6 * u, 0, 0)}, 'kopf': (12 * f, 0, 0), 'rohr': {'s': (1 + 0.12 * u, 1 + 0.12 * u, 1 - 0.14 * u + 0.16 * f), 'r': (-8 * f, 0, 0)}}

    m = Modell('moerser', b, {'move': (0.9, True, move), 'attack': (1.0, False, attack)})
    d, h, g = '#4d3a44', '#94707a', '#ff8a2a'
    m.ball((0, 0.02, 0.42), (0.46, 0.56, 0.28), d, seg=15, rings=9, bone='koerper', top=h)
    m.ball((0, -0.56, 0.44), (0.3, 0.2, 0.17), d, seg=12, rings=7, bone='kopf', top=h)
    m.tube([(-0.2, -0.7, 0.4), (0, -0.765, 0.375), (0.2, -0.7, 0.4)], 0.022, '#2b1a20', seg=5, bone='kopf')
    for s in (-1, 1):
        m.ball((s * 0.18, -0.58, 0.61), 0.085, h, seg=9, rings=6, bone='kopf'); m.ball((s * 0.18, -0.645, 0.625), (0.05, 0.035, 0.05), '#ffe066', seg=8, rings=5, bone='kopf', glow=1)
        for j in range(3):
            m.rock((s * (0.36 - 0.03 * j), -0.18 + 0.24 * j, 0.62), 0.085, '#2f242c', seed=j + 5, seg=6, rings=4, bone='koerper')
    m.lathe([(0.27, 1.22), (0.34, 1.18), (0.31, 1.05), (0.36, 0.86), (0.37, 0.7), (0.24, 0.54)], (0, 0.1, 0), '#34303c', seg=14, turn=(0, 0, 0), bone='rohr', top='#7c7888')
    m.lathe([(0, 1.12), (0.26, 1.14), (0.27, 1.22)], (0, 0.1, 0), g, seg=14, bone='rohr', glow=1)
    for w in range(6):
        a = w * math.pi / 3; m.ball((0.375 * math.cos(a), 0.1 + 0.375 * math.sin(a), 0.82), 0.035, g, seg=6, rings=4, bone='rohr', glow=0.9)
    for n, x, y in beine:
        s = 1 if x > 0 else -1
        m.tube([(s * 0.32, y, 0.38), (s * 0.46, y - 0.03, 0.24), (s * 0.45, y - 0.06, 0.08)], [0.14, 0.11, 0.1], d, seg=8, bone=n, top=h)
        m.ball((s * 0.45, y - 0.12, 0.055), (0.13, 0.17, 0.055), h, seg=9, rings=5, bone=n)
    return m


def flammgeist():
    """Flammgeist: schwebende Fackel, die einen Feuerkegel speit."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.9)), ('schweif', 'koerper', (0, 0, 0.75)), ('haupt', 'koerper', (0, 0, 1.3)), ('armR', 'koerper', (-0.22, 0, 1.12)), ('armL', 'koerper', (0.22, 0, 1.12))]

    def move(t):
        return {'koerper': {'p': (0.03 * sin(t), 0, 0.08 * sin(t)), 'r': (12, 0, 0)}, 'schweif': {'r': (22 + 8 * sin(2 * t), 0, 12 * sin(t)), 's': (1, 1, 1 + 0.12 * sin(3 * t))}, 'haupt': {'s': (1, 1, 1 + 0.12 * sin(4 * t))}, 'armR': (-20 + 14 * sin(t), 20, 0), 'armL': (-20 - 14 * sin(t), -20, 0)}

    def attack(t):
        k = keys(t, (0, 0.0), (0.55, -1.0), (0.66, 1.0), (0.9, 1.0), (1, 0.0)); u, f = max(0, -k), max(0, k)
        return {'koerper': {'p': (0, 0.12 * u - 0.1 * f, 0.1 * u), 'r': (-20 * u + 24 * f, 0, 0), 's': 1 + 0.18 * u}, 'schweif': (30 * f, 0, 0), 'haupt': {'s': (1 + 0.1 * u, 1 + 0.1 * u, 1 + 0.4 * u)}, 'armR': (-70 * u - 100 * f, 40 * u, 0), 'armL': (-70 * u - 100 * f, -40 * u, 0)}

    m = Modell('flammgeist', b, {'move': (1.1, True, move), 'attack': (1.0, False, attack)})
    g, k = '#ff4f1c', '#ffc846'
    m.lathe([(0.12, 1.3), (0.22, 1.16), (0.24, 0.98), (0.17, 0.74), (0.1, 0.5), (0.04, 0.3), (0, 0.18)], (0, 0, 0), g, seg=12, glow=0.75, top=k, wave=lambda a, i: 1 + 0.12 * math.sin(4 * a + i * 0.9),
            bone=lambda p: [('schweif', max(1e-6, min(1.0, (0.95 - p[2]) * 2.4))), ('koerper', max(1e-6, 1 - (0.95 - p[2]) * 2.4))])
    m.ball((0, -0.02, 1.36), (0.19, 0.18, 0.2), '#3a1a1e', seg=12, rings=8, bone='haupt', top='#7a3428')
    leuchtaugen(m, 'haupt', -0.195, 1.39, 0.075, 0.045, '#fff2b8', 24)
    m.ball((0, -0.195, 1.27), (0.06, 0.03, 0.035), k, seg=8, rings=5, bone='haupt', glow=1)
    for i in range(7):
        a = i * 2 * math.pi / 7; m.crystal((0.13 * math.cos(a), 0.12 * math.sin(a), 1.44), 0.075, 0.34 + 0.08 * (i % 2), g, seg=5, turn=(-18 * math.sin(a), 18 * math.cos(a), 0), tip=0.7, bone='haupt', glow=0.9, top=k, flat=False)
    m.crystal((0, 0.0, 1.48), 0.1, 0.56, g, seg=6, tip=0.7, bone='haupt', glow=0.9, top=k, flat=False)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.tube([(s * 0.2, 0, 1.12), (s * 0.34, -0.06, 0.96), (s * 0.4, -0.16, 0.86)], [0.06, 0.055, 0.075], g, seg=7, bone='arm' + side, glow=0.7, top=k)
        m.lathe([(0.075, 0.05), (0.095, 0.0), (0.075, -0.05)], (s * 0.3, -0.035, 1.01), '#4a3a44', seg=9, turn=(0, s * 50, 0), bone='arm' + side)
    return m


def eisenwicht():
    """Eisenwicht: kleiner Schmiedegeist im zu großen Helm, marschiert in Reihen. Der Schwarm der dritten Nacht."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 0.3)), ('helm', 'koerper', (0, 0, 0.5)), ('armR', 'koerper', (-0.24, 0, 0.46)), ('armL', 'koerper', (0.24, 0, 0.46)), ('fussR', 'root', (-0.12, 0, 0.22)), ('fussL', 'root', (0.12, 0, 0.22))]

    def move(t):
        s = sin(t)
        return {'koerper': {'r': (6, 8 * s, 0), 'p': (0, 0, 0.04 * abs(s))}, 'helm': (4 * sin(2 * t), -6 * s, 0), 'armR': (-60 + 16 * s, 0, 0), 'armL': (-30 - 24 * s, 0, 0), **gang([('fussR', 0.5), ('fussL', 0)], 42, 0.09)(t)}

    def attack(t):
        k = keys(t, (0, 0.0), (0.45, 1.0), (0.6, -1.0), (1, 0.0))
        return {'koerper': (-14 * k, 0, 0), 'helm': (-8 * k, 0, 0), 'armR': (-60 - 100 * max(0, k) + 40 * min(0, -k), 0, 0)}

    m = Modell('eisenwicht', b, {'move': (0.6, True, move), 'attack': (0.5, False, attack)})
    d, h, g = '#454a5c', '#b4bdd2', '#ff7a33'
    m.lathe([(0.17, 0.52), (0.23, 0.42), (0.25, 0.26), (0.2, 0.17), (0, 0.15)], (0, 0, 0), '#6a3a30', seg=12, bone='koerper', top='#a8604a')
    m.lathe([(0.255, 0.33), (0.265, 0.29), (0.25, 0.25)], (0, 0, 0), '#d8a24a', seg=12, bone='koerper')
    m.lathe([(0, 1.0), (0.13, 0.98), (0.26, 0.88), (0.32, 0.7), (0.32, 0.52), (0.35, 0.47), (0.3, 0.46)], (0, 0, 0), d, seg=16, bone='helm', top=h)
    m.slab((0, -0.315, 0.66), (0.4, 0.05, 0.075), '#1c1018', bone='helm'); leuchtaugen(m, 'helm', -0.335, 0.66, 0.09, 0.035, g, 0)
    m.slab((0, -0.33, 0.55), (0.05, 0.04, 0.2), h, bone='helm')
    m.lathe([(0.05, 0.08), (0.06, 0.0)], (0, 0, 0.98), '#d8a24a', seg=8, bone='helm'); m.crystal((0, 0.02, 1.02), 0.06, 0.26, g, seg=5, turn=(-14, 0, 0), tip=0.7, bone='helm', glow=0.9, top='#ffd05a', flat=False)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.ball((s * 0.27, 0, 0.47), (0.09, 0.1, 0.08), d, seg=8, rings=5, bone='arm' + side, top=h)
        m.tube([(s * 0.27, 0, 0.44), (s * 0.29, -0.02, 0.29)], [0.05, 0.06], '#6a3a30', seg=6, bone='arm' + side)
        m.ball((s * 0.12, -0.04, 0.08), (0.095, 0.14, 0.08), d, seg=8, rings=5, bone='fuss' + side, top=h)
    m.tube([(-0.29, 0.1, 0.27), (-0.29, -0.34, 0.27)], 0.022, '#7a5a3a', seg=6, bone='armR'); m.slab((-0.29, -0.36, 0.27), (0.13, 0.12, 0.24), d, bone='armR', taper=0.9); m.slab((-0.29, -0.425, 0.27), (0.09, 0.02, 0.17), g, bone='armR', glow=0.8)
    return m


def schmiedegolem():
    """Schmiedegolem: Ambosskopf und Hammerfaust, reißt glühende Furchen in den Boden."""
    m = Modell('schmiedegolem', RIESE, {'move': (1.05, True, riese_geht), 'attack': (1.1, False, riese_schlaegt)})
    d, h, g, r = '#3e4152', '#8c93ab', '#ff6a1a', '#8a4a34'
    m.lathe([(0.3, 1.62), (0.58, 1.5), (0.62, 1.22), (0.5, 0.92), (0.3, 0.8)], (0, 0, 0), d, seg=8, squash=(1, 0.78), bone='brust', flat=True, top=h)
    m.lathe([(0, 0.0), (0.2, -0.02), (0.24, -0.1)], (0, -0.56, 1.24), g, seg=10, turn=(90, 0, 0), bone='brust', glow=1); m.lathe([(0.24, 0.02), (0.3, 0.0), (0.3, -0.12)], (0, -0.54, 1.24), '#d09a48', seg=10, turn=(90, 0, 0), bone='brust')
    for x in (-0.1, 0, 0.1):
        m.slab((x, -0.58, 1.24), (0.035, 0.05, 0.42), '#2a2430', bone='brust')
    m.slab((0, 0.02, 0.7), (0.56, 0.42, 0.28), '#2f3140', bone='huefte', taper=1.15)
    m.slab((0, -0.36, 1.66), (0.46, 0.34, 0.16), d, bone='kopf', top=h); m.slab((0, -0.36, 1.5), (0.3, 0.26, 0.2), d, taper=1.2, bone='kopf'); m.crystal((0, -0.5, 1.67), 0.09, 0.4, h, seg=6, turn=(94, 0, 0), bone='kopf', tip=0.7)
    leuchtaugen(m, 'kopf', -0.5, 1.51, 0.09, 0.045, g, 0)
    for s in (-1, 1):
        m.tube([(s * 0.26, 0.3, 1.45), (s * 0.27, 0.36, 1.86)], [0.1, 0.12], '#2f3140', seg=8, bone='brust'); m.ball((s * 0.27, 0.365, 1.95), (0.1, 0.1, 0.05), g, seg=8, rings=5, bone='brust', glow=1)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.ball((s * 0.66, 0, 1.44), (0.26, 0.25, 0.24), d, box=0.7, seg=12, rings=8, bone='oarm' + side, top=h)
        m.tube([(s * 0.68, 0, 1.3), (s * 0.74, 0, 0.94)], [0.13, 0.12], r, seg=8, bone='oarm' + side)
        m.lathe([(0.15, 0.16), (0.2, 0.06), (0.2, -0.12), (0.14, -0.2)], (s * 0.76, 0, 0.76), d, seg=8, bone='uarm' + side, flat=True, top=h)
        m.tube([(s * 0.25, 0, 0.6), (s * 0.27, 0, 0.26)], [0.15, 0.16], r, seg=8, bone='bein' + side)
        m.slab((s * 0.27, -0.06, 0.12), (0.4, 0.5, 0.25), d, taper=0.75, bone='bein' + side, top=h)
    m.slab((-0.79, -0.06, 0.42), (0.42, 0.62, 0.36), d, bone='uarmR', top=h); m.slab((-0.79, -0.38, 0.42), (0.34, 0.04, 0.28), g, bone='uarmR', glow=0.95)
    m.slab((0.79, -0.04, 0.46), (0.3, 0.3, 0.28), d, bone='uarmL', top=h, taper=0.85)
    for j in (-1, 1):
        m.slab((0.79 + j * 0.1, -0.12, 0.26), (0.08, 0.1, 0.2), h, turn=(-20, 0, 0), bone='uarmL')
    return m


ALLE = [russling, glutechse, knochenhund, schlackling, moerser, flammgeist, eisenwicht, schmiedegolem]
