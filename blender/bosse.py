"""Die drei Nachtfürsten. Jeder hat: move, idle, slam (Schlag), cast (Beschwörung), roar (Auftritt), death."""
import math

from formen import Modell
from gegner import leuchtaugen
from skelett import sin, keys


def grimmwurz():
    """Wandernder Baumkoloss mit Geweih aus Ästen."""
    b = [('root', None, (0, 0, 0)), ('huefte', 'root', (0, 0, 1.3)), ('brust', 'huefte', (0, 0, 1.7)), ('kopf', 'brust', (0, -0.55, 2.9)), ('kiefer', 'kopf', (0, -0.6, 2.75)),
         ('oarmR', 'brust', (-1.0, 0, 2.8)), ('uarmR', 'oarmR', (-1.35, 0, 1.85)), ('oarmL', 'brust', (1.0, 0, 2.8)), ('uarmL', 'oarmL', (1.35, 0, 1.85)),
         ('obeinR', 'huefte', (-0.5, 0, 1.3)), ('ubeinR', 'obeinR', (-0.58, 0, 0.7)), ('obeinL', 'huefte', (0.5, 0, 1.3)), ('ubeinL', 'obeinL', (0.58, 0, 0.7))]

    def idle(t):
        s = sin(t)
        return {'huefte': {'p': (0, 0, -0.05 + 0.04 * s)}, 'brust': (10 + 2 * s, 0, 0), 'kopf': (-6 + 3 * s, 0, 5 * sin(t, .3)), 'oarmR': (-16 + 3 * s, 12, 0), 'uarmR': (-26, 0, 0), 'oarmL': (-16 - 3 * s, -12, 0), 'uarmL': (-26, 0, 0), 'obeinR': (-8, 0, 0), 'ubeinR': (14, 0, 0), 'obeinL': (-8, 0, 0), 'ubeinL': (14, 0, 0)}

    def move(t):
        s, c = sin(t), math.cos(2 * math.pi * t)
        return {'huefte': {'r': (0, 5 * s, 8 * c), 'p': (0, 0, -0.08 + 0.12 * abs(s))}, 'brust': (14, 4 * s, -16 * c), 'kopf': (-10, 0, 8 * c),
                'oarmR': (-16 - 30 * c, 12, 0), 'uarmR': (-30, 0, 0), 'oarmL': (-16 + 30 * c, -12, 0), 'uarmL': (-30, 0, 0),
                'obeinR': (-8 + 34 * c, 0, 0), 'ubeinR': (14 + 34 * max(0, -s), 0, 0), 'obeinL': (-8 - 34 * c, 0, 0), 'ubeinL': (14 + 34 * max(0, s), 0, 0)}

    def slam(t):
        a = keys(t, (0, 0.0), (0.48, 1.0), (0.58, 1.0), (0.68, -1.0), (0.86, -1.0), (1, 0.0))
        u, d = max(0, a), max(0, -a)
        p = idle(0)
        p.update({'huefte': {'p': (0, -0.3 * d, 0.1 * u - 0.45 * d)}, 'brust': (10 - 34 * u + 40 * d, 0, 0), 'kopf': (-6 - 20 * d, 0, 0), 'kiefer': (30 * (u + d), 0, 0),
                  'oarmR': (-160 * u - 62 * d, 8, 0), 'uarmR': (-26, 0, 0), 'oarmL': (-160 * u - 62 * d, -8, 0), 'uarmL': (-26, 0, 0), 'obeinR': (-8 - 34 * d, 0, 0), 'ubeinR': (14 + 52 * d, 0, 0), 'obeinL': (-8 - 30 * d, 0, 0), 'ubeinL': (14 + 50 * d, 0, 0)})
        return p

    def cast(t):
        k = keys(t, (0, 0.0), (0.35, 1.0), (0.8, 1.0), (1, 0.0)); z = k * sin(8 * t)
        p = idle(0)
        p.update({'brust': (10 - 24 * k, 0, 2 * z), 'kopf': (-6 - 22 * k, 0, 0), 'kiefer': (34 * k, 0, 0), 'oarmR': (-16 - 60 * k, 12 + 62 * k, 0), 'uarmR': (-26 - 30 * k, 0, 3 * z), 'oarmL': (-16 - 60 * k, -12 - 62 * k, 0), 'uarmL': (-26 - 30 * k, 0, 3 * z)})
        return p

    def death(t):
        k = keys(t, (0, 0.0), (0.3, -0.12), (0.85, 1.0), (1, 1.0))
        p = idle(0)
        p.update({'root': (86 * max(0, k) - 10 * max(0, -k), 0, 0), 'oarmR': (-90 * k, 30 * k, 0), 'oarmL': (-70 * k, -40 * k, 0), 'kiefer': (30, 0, 0)})
        return p

    m = Modell('grimmwurz', b, {'idle': (2.4, True, idle), 'move': (1.5, True, move), 'slam': (1.5, False, slam), 'cast': (1.8, False, cast), 'roar': (1.8, False, cast), 'death': (1.8, False, death)})
    ri, he, dk, g, moos = '#5a4030', '#8f6a48', '#38271f', '#a6ff5e', '#4f8a3e'
    rille = lambda a, i: 1 + 0.09 * math.sin(a * 9) + 0.05 * math.sin(a * 4 + i)  # noqa: E731
    m.lathe([(0, 3.42), (0.4, 3.38), (0.75, 3.2), (1.02, 2.75), (0.98, 2.2), (0.75, 1.7), (0.7, 1.3), (0.45, 1.1), (0, 1.05)], (0, 0, 0), ri, seg=26, squash=(1, 0.8), wave=rille, top=he,
            bone=lambda p: [('brust', min(1.0, max(1e-6, (p[2] - 1.35) * 2))), ('huefte', max(1e-6, 1 - (p[2] - 1.35) * 2))])
    m.ball((0, -0.76, 2.1), (0.27, 0.14, 0.36), dk, seg=14, rings=9, bone='brust')                               # hohles Herz
    m.ball((0, -0.8, 2.1), (0.17, 0.12, 0.25), g, seg=12, rings=8, bone='brust', glow=1)
    for i in range(7):
        a = 2 * math.pi * i / 7
        m.tube([(0.24 * math.cos(a), -0.78, 2.1 + 0.33 * math.sin(a)), (0.36 * math.cos(a), -0.86, 2.1 + 0.46 * math.sin(a))], [0.05, 0.02], ri, seg=5, bone='brust')
    for i in range(11):                                                                                       # Moos auf den Schultern
        a = 2 * math.pi * i / 11
        m.ball((0.72 * math.cos(a), 0.5 * math.sin(a) + 0.05, 3.14 + 0.06 * math.sin(i * 5)), (0.32, 0.28, 0.17), moos if i % 2 else '#7bb553', seg=9, rings=6, bone='brust')
    # Kopf: Hirschschädel aus Holz
    m.ball((0, -0.72, 2.98), (0.4, 0.42, 0.34), he, seg=14, rings=10, box=0.85, bone='kopf', top='#c79a68')
    m.ball((0, -1.12, 2.84), (0.24, 0.34, 0.2), he, seg=12, rings=8, box=0.8, bone='kopf')
    m.ball((0, -1.02, 2.62), (0.2, 0.32, 0.08), dk, seg=10, rings=5, bone='kiefer')
    for i in range(4):
        for s in (-1, 1):
            m.crystal((s * 0.15, -1.32 + 0.13 * i, 2.72), 0.035, 0.12, '#f0e2c0', seg=4, turn=(180, 0, 0), bone='kopf')
    leuchtaugen(m, 'kopf', -1.06, 3.06, 0.22, 0.09, g, 26)
    for s in (-1, 1):                                                                                          # Geweih
        ast = lambda pts, r: m.tube([(s * x, y, z) for x, y, z in pts], r, he, seg=7, bone='kopf')  # noqa: E731, B023
        ast([(0.22, -0.6, 3.2), (0.55, -0.45, 3.6), (0.72, -0.4, 4.1), (1.1, -0.45, 4.5)], [0.12, 0.10, 0.07, 0.02])
        ast([(0.55, -0.45, 3.6), (0.95, -0.55, 3.75), (1.3, -0.7, 3.98)], [0.08, 0.06, 0.015])
        ast([(0.72, -0.4, 4.1), (0.6, -0.5, 4.45), (0.66, -0.6, 4.75)], [0.06, 0.045, 0.012])
        ast([(0.4, -0.52, 3.42), (0.36, -0.85, 3.6), (0.42, -1.05, 3.85)], [0.06, 0.045, 0.012])
        for x, y, z in ((1.12, -0.46, 4.52), (1.32, -0.7, 4.0), (0.66, -0.6, 4.78), (0.42, -1.06, 3.88)):
            m.ball((s * x, y, z), 0.075, g, seg=7, rings=5, bone='kopf', glow=1)
    for s, side in ((-1, 'R'), (1, 'L')):
        o, u = 'oarm' + side, 'uarm' + side
        m.tube([(s * 0.85, 0, 2.85), (s * 1.28, 0, 2.4), (s * 1.38, 0, 1.85), (s * 1.42, -0.05, 1.2), (s * 1.42, -0.1, 0.85)], [0.34, 0.27, 0.24, 0.32, 0.38], ri, seg=11, bones=[o, o, u, u, u], top=he)
        for k in range(4):
            a = -1.0 + 0.65 * k
            m.tube([(s * (1.42 + 0.2 * math.sin(a)), -0.1 - 0.2 * math.cos(a), 0.8), (s * (1.42 + 0.42 * math.sin(a)), -0.1 - 0.4 * math.cos(a), 0.55), (s * (1.42 + 0.34 * math.sin(a)), -0.1 - 0.36 * math.cos(a), 0.22)], [0.13, 0.10, 0.025], dk, seg=7, bone=u)
        m.tube([(s * 1.46, -0.28, 1.6), (s * 1.6, -0.3, 1.25), (s * 1.42, -0.42, 1.0)], [0.05, 0.05, 0.04], g, seg=6, bone=u, glow=0.95)
        ob, ub = 'obein' + side, 'ubein' + side
        m.tube([(s * 0.45, 0, 1.45), (s * 0.58, -0.03, 0.72), (s * 0.6, 0, 0.18)], [0.36, 0.28, 0.34], ri, seg=11, bones=[ob, ub, ub], top=he)
        for k in range(5):
            a = -math.pi / 2 + (k - 2) * 0.8
            m.tube([(s * 0.6, 0, 0.26), (s * 0.6 + 0.4 * math.cos(a), 0.4 * math.sin(a), 0.12), (s * 0.6 + 0.66 * math.cos(a), 0.62 * math.sin(a), 0.02)], [0.17, 0.12, 0.03], dk, seg=6, bone=ub)
    for x, y, z, r in ((-0.6, 0.5, 2.5, 0.2), (-0.35, 0.66, 2.1, 0.15), (0.55, 0.55, 2.3, 0.17)):                     # Baumpilze am Rücken
        m.lathe([(0, 0.6 * r), (0.7 * r, 0.45 * r), (r, 0), (0.6 * r, -0.1 * r), (0, 0)], (x, y, z), '#d9823c', seg=10, bone='brust', top='#ffd27a')
    return m


def schlackmaul():
    """Riesige Glutkröte mit Vulkanrücken."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0.1, 0.9)), ('kiefer', 'koerper', (0, 0.1, 1.05)), ('ruecken', 'koerper', (0, 0.5, 1.7)),
         ('vR', 'root', (-1.0, -0.5, 0.9)), ('vL', 'root', (1.0, -0.5, 0.9)), ('hR', 'root', (-1.05, 0.8, 0.8)), ('hL', 'root', (1.05, 0.8, 0.8))]

    def idle(t):
        s = sin(t)
        return {'koerper': {'s': (1 + 0.02 * s, 1 + 0.02 * s, 1 - 0.02 * s)}, 'kiefer': (4 + 4 * s, 0, 0), 'ruecken': {'s': 1 + 0.05 * sin(t, 0.3)}}

    def move(t):  # schwerfälliges Hüpfen
        h = max(0.0, math.sin(math.pi * min(1, t / 0.62))) if t < 0.62 else 0.0
        q = max(0.0, math.sin(math.pi * (t - 0.62) / 0.38)) if t >= 0.62 else 0.0
        return {'root': {'p': (0, 0, 0.75 * h)}, 'koerper': {'r': (-14 * math.cos(math.pi * min(1, t / 0.62)) * (h > 0), 0, 0), 's': (1 + 0.10 * q, 1 + 0.10 * q, 1 - 0.16 * q + 0.05 * h)}, 'kiefer': (12 * h, 0, 0),
                'vR': (-40 * h, 0, 0), 'vL': (-40 * h, 0, 0), 'hR': (62 * h, 0, 0), 'hL': (62 * h, 0, 0)}

    def slam(t):
        a = keys(t, (0, 0.0), (0.4, -1.0), (0.56, 2.0), (0.68, 0.0), (0.76, -0.8), (1, 0.0))
        u, d = max(0, a) / 2, max(0, -a)
        return {'root': {'p': (0, 0, 1.7 * u)}, 'koerper': {'r': (-10 * u, 0, 0), 's': (1 + 0.14 * d, 1 + 0.14 * d, 1 - 0.24 * d + 0.12 * u)}, 'kiefer': (26 * u, 0, 0), 'vR': (-60 * u, 0, 0), 'vL': (-60 * u, 0, 0), 'hR': (80 * u, 0, 0), 'hL': (80 * u, 0, 0)}

    def cast(t):
        k = keys(t, (0, 0.0), (0.3, 1.0), (0.85, 1.0), (1, 0.0)); z = sin(9 * t) * k
        return {'koerper': {'r': (-16 * k, 0, 0), 's': (1 + 0.04 * z, 1 + 0.04 * z, 1)}, 'kiefer': (44 * k, 0, 0), 'ruecken': {'s': 1 + 0.22 * k + 0.05 * z}, 'vR': (0, 0, 0)}

    def death(t):
        k = keys(t, (0, 0.0), (0.7, 1.0), (1, 1.0))
        return {'koerper': {'s': (1 + 0.25 * k, 1 + 0.2 * k, 1 - 0.55 * k), 'p': (0, 0, -0.25 * k)}, 'kiefer': (20 * k, 0, 0), 'vR': (0, 40 * k, 0), 'vL': (0, -40 * k, 0), 'hR': (0, 40 * k, 0), 'hL': (0, -40 * k, 0)}

    m = Modell('schlackmaul', b, {'idle': (1.8, True, idle), 'move': (1.1, True, move), 'slam': (1.5, False, slam), 'cast': (1.8, False, cast), 'roar': (1.8, False, cast), 'death': (1.6, False, death)})
    d, h, bau, g = '#4d2f38', '#95525a', '#d9956a', '#ff8126'
    m.ball((0, 0.25, 1.25), (1.35, 1.5, 0.92), d, seg=22, rings=14, bone='koerper', top=h)
    m.ball((0, -0.15, 0.78), (1.22, 1.35, 0.55), bau, seg=20, rings=9, bone='kiefer')                          # Kehle und Unterkiefer
    m.lathe([(1.18, 0.06), (1.26, 0.0), (1.18, -0.06)], (0, -0.2, 1.10), '#6d3b42', seg=24, squash=(1, 1.08), bone='koerper')
    m.lathe([(0, 0.0), (1.16, 0.0)], (0, -0.2, 1.06), g, seg=24, squash=(1, 1.08), bone='kiefer', glow=1)            # Glut im Maul
    for i in range(9):
        a = math.radians(-160 + 17.5 * i)
        m.crystal((1.2 * math.cos(a), -0.2 + 1.28 * math.sin(a), 1.1), 0.075, 0.24, '#f4e4c8', seg=4, turn=(180, 0, 0), bone='koerper')
    for s in (-1, 1):
        m.ball((s * 0.68, -0.62, 1.95), (0.36, 0.36, 0.36), h, seg=14, rings=9, bone='koerper')
        m.ball((s * 0.72, -0.86, 2.0), (0.24, 0.2, 0.25), '#ffd25a', seg=12, rings=8, bone='koerper', glow=0.95)
        m.ball((s * 0.74, -1.04, 2.01), (0.045, 0.045, 0.17), '#240d10', seg=8, rings=6, bone='koerper')
        m.ball((s * 0.68, -0.68, 2.16), (0.37, 0.36, 0.17), d, seg=12, rings=6, turn=(10, s * 18, 0), bone='koerper')
        m.ball((s * 0.16, -1.2, 1.5), (0.05, 0.04, 0.04), '#240d10', seg=6, rings=4, bone='koerper')
    rng = [(-0.5, 0.35, 0.36), (0.45, 0.3, 0.33), (0.0, 0.75, 0.46), (-0.65, 0.95, 0.3), (0.6, 0.95, 0.32), (0.0, 0.05, 0.27)]
    for x, y, r in rng:                                                                                       # Vulkankegel
        z = 1.25 + 0.92 * math.sqrt(max(0.05, 1 - (x / 1.35) ** 2 - ((y - 0.25) / 1.5) ** 2)) - 0.1
        m.lathe([(r * 0.42, r * 1.25), (r * 0.62, r * 1.2), (r * 0.85, r * 0.5), (r * 1.15, 0)], (x, y, z), '#33222b', seg=9, bone='ruecken', flat=True)
        m.lathe([(0, r * 1.12), (r * 0.46, r * 1.12)], (x, y, z), g, seg=9, bone='ruecken', glow=1)
        for k in range(3):
            a = 2.1 * k + x
            m.tube([(x + r * 0.55 * math.cos(a), y + r * 0.55 * math.sin(a), z + r * 1.2), (x + r * 0.86 * math.cos(a), y + r * 0.86 * math.sin(a), z + r * 0.55), (x + r * 1.15 * math.cos(a), y + r * 1.15 * math.sin(a), z + 0.02)], [0.05, 0.06, 0.03], g, seg=5, bone='ruecken', glow=1)
    for n, s, y in (('vR', -1, -0.6), ('vL', 1, -0.6)):
        m.tube([(s * 0.95, y, 1.0), (s * 1.38, y - 0.1, 0.6), (s * 1.3, y - 0.3, 0.12)], [0.36, 0.27, 0.2], d, seg=9, bone=n, top=h)
        for k in (-1, 0, 1):
            m.tube([(s * 1.3, y - 0.35, 0.14), (s * (1.3 + 0.25 * k), y - 0.72 + 0.1 * abs(k), 0.09)], [0.13, 0.1], '#6d3b42', seg=7, bone=n)
    for n, s, y in (('hR', -1, 0.9), ('hL', 1, 0.9)):
        m.ball((s * 1.12, y, 0.72), (0.46, 0.72, 0.6), d, seg=12, rings=8, bone=n, top=h)
        m.ball((s * 1.34, y - 0.4, 0.12), (0.26, 0.62, 0.13), '#6d3b42', seg=10, rings=5, bone=n)
    return m


def vesper():
    """Mottenkönigin mit Mondkrone; schwebt."""
    b = [('root', None, (0, 0, 0)), ('koerper', 'root', (0, 0, 2.0)), ('kleid', 'koerper', (0, 0.05, 1.8)), ('kleid2', 'kleid', (0, 0.15, 1.1)), ('kopf', 'koerper', (0, 0, 2.75)),
         ('armR', 'koerper', (-0.32, 0, 2.6)), ('uarmR', 'armR', (-0.42, 0, 2.15)), ('armL', 'koerper', (0.32, 0, 2.6)), ('uarmL', 'armL', (0.42, 0, 2.15)),
         ('flR', 'koerper', (-0.12, 0.2, 2.5)), ('flL', 'koerper', (0.12, 0.2, 2.5)), ('hfR', 'koerper', (-0.12, 0.2, 2.2)), ('hfL', 'koerper', (0.12, 0.2, 2.2)), ('krone', 'kopf', (0, 0.1, 3.35))]

    def idle(t):
        s = sin(t); f = 22 * sin(2 * t)
        return {'koerper': {'p': (0, 0, 0.12 * s), 'r': (5, 0, 0)}, 'kleid': (8 + 5 * sin(t, -0.15), 0, 3 * s), 'kleid2': (12 + 8 * sin(t, -0.3), 0, 0), 'kopf': (-4, 0, 5 * sin(t, 0.2)),
                'armR': (-24, 26, 0), 'uarmR': (-62, 0, 0), 'armL': (-24, -26, 0), 'uarmL': (-62, 0, 0), 'flR': (0, 0, 14 + f), 'flL': (0, 0, -14 - f), 'hfR': (0, 0, 10 + 0.8 * f), 'hfL': (0, 0, -10 - 0.8 * f), 'krone': (0, 0, 0)}

    def move(t):
        p = idle(t); p['koerper']['r'] = (20, 0, 0); p['kleid'] = (28 + 5 * sin(t), 0, 0); p['kopf'] = (-16, 0, 0)
        return p

    def slam(t):  # Flügelschlag nach vorn
        a = keys(t, (0, 0.0), (0.5, -1.0), (0.66, 1.0), (0.82, 1.0), (1, 0.0)); u, d = max(0, -a), max(0, a)
        p = idle(0)
        p.update({'koerper': {'p': (0, -0.3 * d, 0.7 * u - 0.2 * d), 'r': (5 - 20 * u + 26 * d, 0, 0)}, 'flR': (0, 0, 14 + 46 * u - 62 * d), 'flL': (0, 0, -14 - 46 * u + 62 * d), 'hfR': (0, 0, 10 + 36 * u - 50 * d), 'hfL': (0, 0, -10 - 36 * u + 50 * d),
                  'armR': (-24 - 100 * u - 40 * d, 30, 0), 'armL': (-24 - 100 * u - 40 * d, -30, 0), 'uarmR': (-20, 0, 0), 'uarmL': (-20, 0, 0)})
        return p

    def cast(t):
        k = keys(t, (0, 0.0), (0.3, 1.0), (0.85, 1.0), (1, 0.0)); f = 14 * sin(6 * t) * k
        p = idle(0)
        p.update({'koerper': {'p': (0, 0, 0.6 * k), 'r': (5 - 14 * k, 0, 0)}, 'kopf': (-4 - 16 * k, 0, 0), 'armR': (-24 - 70 * k, 26 + 60 * k, 0), 'uarmR': (-62 + 50 * k, 0, 0), 'armL': (-24 - 70 * k, -26 - 60 * k, 0), 'uarmL': (-62 + 50 * k, 0, 0),
                  'flR': (0, 0, 14 + 18 * k + f), 'flL': (0, 0, -14 - 18 * k - f), 'krone': {'s': 1 + 0.25 * k}})
        return p

    def death(t):
        k = keys(t, (0, 0.0), (0.75, 1.0), (1, 1.0))
        p = idle(0)
        p.update({'root': {'p': (0, 0, -1.3 * k)}, 'koerper': {'r': (40 * k, 0, 0)}, 'kopf': (30 * k, 0, 0), 'flR': (0, 0, 14 - 50 * k), 'flL': (0, 0, -14 + 50 * k), 'hfR': (0, 0, -40 * k), 'hfL': (0, 0, 40 * k)})
        return p

    m = Modell('vesper', b, {'idle': (1.6, True, idle), 'move': (1.2, True, move), 'slam': (1.4, False, slam), 'cast': (1.8, False, cast), 'roar': (1.8, False, cast), 'death': (1.8, False, death)})
    ha, kl, he, g, gold = '#c9b6e6', '#41305f', '#8d6cc0', '#ff86e0', '#f2d58a'
    zack = lambda a, i: 1 + (0.1 * math.cos(a * 9) if i >= 4 else 0)  # noqa: E731
    m.lathe([(0.2, 1.95), (0.3, 1.7), (0.42, 1.3), (0.58, 0.85), (0.78, 0.35), (0.7, 0.32), (0.3, 0.8)], (0, 0.05, 0), kl, seg=28, wave=zack, top=he,
            bone=lambda p: [('kleid', min(1.0, max(1e-6, (p[2] - 0.6) * 1.4))), ('kleid2', max(1e-6, 1 - (p[2] - 0.6) * 1.4))])
    for i in range(9):
        a = 2 * math.pi * i / 9
        m.ball((0.6 * math.cos(a), 0.05 + 0.6 * math.sin(a), 0.82), (0.06, 0.06, 0.11), g, seg=7, rings=5, bone='kleid2', glow=0.9)
    m.tube([(0, 0, 1.85), (0, 0, 2.15), (0, -0.02, 2.5), (0, 0, 2.72)], [0.2, 0.17, 0.27, 0.11], kl, seg=14, bone='koerper', flatten=0.75, top=he)
    m.ball((0, -0.2, 2.42), (0.09, 0.05, 0.12), g, seg=9, rings=6, bone='koerper', glow=1)
    for i in range(10):                                                                                       # Pelzkragen
        a = 2 * math.pi * i / 10
        m.ball((0.26 * math.cos(a), 0.2 * math.sin(a), 2.67), (0.14, 0.13, 0.11), '#f1e7ff', seg=8, rings=6, bone='koerper')
    m.ball((0, -0.03, 2.98), (0.23, 0.23, 0.27), ha, seg=16, rings=11, bone='kopf')
    m.ball((0, 0.06, 3.04), (0.27, 0.26, 0.28), '#2a1f42', seg=16, rings=10, bone='kopf', top='#5a4585')
    for s in (-1, 1):
        m.ball((s * 0.1, -0.225, 2.99), (0.07, 0.045, 0.095), g, seg=10, rings=7, turn=(0, s * 24, s * 16), bone='kopf', glow=1)
        pts = [(s * 0.1, -0.12, 3.25), (s * 0.3, -0.24, 3.6), (s * 0.62, -0.28, 3.72)]
        m.tube(pts, [0.03, 0.026, 0.015], he, seg=6, bone='kopf')
        for k in range(6):
            f = k / 5
            p = [pts[1][q] * (1 - f) + pts[2][q] * f for q in range(3)]
            m.crystal((p[0], p[1], p[2]), 0.022, 0.16, '#d9b8ff', seg=3, turn=(0, s * -10, 0), bone='kopf')
    n = 15                                                                                                     # Mondkrone
    m.tube([(0.42 * math.cos(math.radians(-60 + 300 * i / (n - 1) - 60)), 0.14, 3.45 + 0.42 * math.sin(math.radians(-60 + 300 * i / (n - 1) - 60))) for i in range(n)], [0.012 + 0.05 * math.sin(math.pi * i / (n - 1)) for i in range(n)], gold, seg=7, bone='krone', glow=0.8)
    for s, side in ((-1, 'R'), (1, 'L')):
        m.tube([(s * 0.3, 0, 2.6), (s * 0.42, 0, 2.15), (s * 0.44, -0.03, 1.75)], [0.085, 0.07, 0.055], ha, seg=8, bones=['arm' + side, 'uarm' + side, 'uarm' + side])
        m.lathe([(0.07, 0.3), (0.11, 0.1), (0.15, -0.06), (0.1, 0.05)], (s * 0.435, -0.02, 1.88), kl, seg=10, bone='uarm' + side, top=he)
        for k in (-1, 0, 1):
            m.tube([(s * 0.44 + 0.03 * k, -0.04, 1.72), (s * 0.44 + 0.07 * k, -0.07, 1.54)], [0.022, 0.006], ha, seg=5, bone='uarm' + side)
        gross = [(0, -0.1), (0.35, 0.65), (1.15, 1.25), (1.95, 1.2), (2.05, 0.7), (1.7, 0.05), (1.05, -0.35), (0.2, -0.35)]
        klein = [(0, 0.1), (0.8, -0.05), (1.35, -0.55), (1.25, -1.15), (0.85, -1.55), (0.6, -1.0), (0.15, -0.5)]
        for umriss, bone, z, farbe, rand, augef, ar in ((gross, 'fl', 2.5, '#5d458a', '#a98be0', (1.35, 0.62), 0.3), (klein, 'hf', 2.2, '#46356d', '#8d6cc0', (0.92, -0.68), 0.22)):
            m.sheet([(s * x, y2) for x, y2 in umriss], (s * 0.1, 0.24, z), farbe, thick=0.04, bend=0.05, bone=bone + side, top=rand)
            for r, col, gl in ((ar, g, 0.9), (ar * 0.62, '#241737', 0.0), (ar * 0.3, gold, 1.0)):
                y0 = 0.24 + 0.05 * (augef[0] ** 2 + augef[1] ** 2)
                m.ball((s * (0.1 + augef[0]), y0, z + augef[1]), (r, 0.055 + 0.03 * (ar / r - 1), r), col, seg=14, rings=5, bone=bone + side, glow=gl)
    return m


ALLE = [grimmwurz, schlackmaul, vesper]
